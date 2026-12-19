from dotenv import load_dotenv

load_dotenv()
import os
import re
import uuid
import datetime
from datetime import datetime as DateTime
from math import ceil
from io import BytesIO
from functools import wraps

import mysql.connector
import razorpay

from flask import Flask, request, jsonify, session, send_file
from flask.json.provider import DefaultJSONProvider
from flask_cors import CORS
from flask_bcrypt import Bcrypt
from werkzeug.utils import secure_filename
from werkzeug.middleware.proxy_fix import ProxyFix
from cmail import send_mail
from otp import genotp
from stoken import endata, dndata

# ==================================================
# 0. INDIAN STANDARD TIME (IST) SUPPORT
# ==================================================
# Every date/time in DriveEasy is stored and shown as Indian time (UTC+05:30).
# India has no daylight saving, so a fixed offset is always correct.

IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))


def now_ist():
    """Current Indian time as a naive datetime (matches MySQL DATETIME values)."""
    return datetime.datetime.now(IST).replace(tzinfo=None)


class ISTJSONProvider(DefaultJSONProvider):
    """Send datetimes to the browser as plain IST text: 'YYYY-MM-DD HH:MM:SS'.

    The default Flask format ('Mon, 16 Dec 2026 10:00:00 GMT') makes browsers
    shift the time by 5h30m. A plain IST string is displayed exactly as stored.
    """

    @staticmethod
    def default(o):
        if isinstance(o, datetime.datetime):
            return o.strftime("%Y-%m-%d %H:%M:%S")
        if isinstance(o, datetime.date):
            return o.strftime("%Y-%m-%d")
        if isinstance(o, datetime.timedelta):
            return int(o.total_seconds())
        return DefaultJSONProvider.default(o)


# ==================================================
# 1. APPLICATION CONFIGURATION
# ==================================================

app = Flask(__name__)
app.wsgi_app=ProxyFix(app.wsgi_app,x_for=1,x_proto=1,x_host=1,x_prefix=1)
app.json = ISTJSONProvider(app)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "CHANGE_ME_FOR_LOCAL_DEVELOPMENT")

app.config["SESSION_PERMANENT"] = False
app.config["SESSION_USE_SIGNER"] = True
app.config["SESSION_COOKIE_HTTPONLY"] = True

app.config["SESSION_COOKIE_SAMESITE"] = os.getenv(
    "SESSION_COOKIE_SAMESITE", "None"
)

app.config["SESSION_COOKIE_SECURE"] = (
    os.getenv("SESSION_COOKIE_SECURE", "true").lower() == "true"
)

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
app.config["PREFERRED_URL_SCHEME"] = "https"

# This project uses Flask's signed cookie session. Do not use filesystem sessions
# on serverless/ephemeral hosts.
allowed_origins = [
    origin.strip()
    for origin in os.environ.get("FRONTEND_ORIGINS", "https://driveeasy-frontend-7fa6.onrender.com").split(",")
    if origin.strip()
]
CORS(app, supports_credentials=True, origins=allowed_origins)
bcrypt = Bcrypt(app)

# ==================================================
# 2. DATABASE CONFIGURATION
# ==================================================

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "driveeasy037")

def get_db_connection():
    return mysql.connector.connect(
        host=DB_HOST,
        port=DB_PORT,
        user=DB_USER,
        password=DB_PASSWORD,
        database=DB_NAME,
        time_zone="+05:30"
    )


# ==================================================
# 2A. AUTOMATIC SCHEMA UPDATE (adds columns older databases are missing)
# ==================================================

REQUIRED_COLUMNS = [
    ("cars", "location", "VARCHAR(150) NOT NULL DEFAULT 'Vijayawada'"),
    ("cars", "is_deleted", "TINYINT(1) NOT NULL DEFAULT 0"),
    ("bookings", "pickup_location", "VARCHAR(150) NOT NULL DEFAULT 'Vijayawada'"),
    ("bookings", "self_drive_license_no", "VARCHAR(50) NULL"),
    ("bookings", "late_days", "INT NOT NULL DEFAULT 0"),
    ("bookings", "late_penalty", "DECIMAL(10,2) NOT NULL DEFAULT 0"),
]


def ensure_schema():
    """Add any missing columns so the app works on an older database too.

    Safe to run on every start: a column is only added when it does not exist.
    """
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        for table, column, definition in REQUIRED_COLUMNS:
            cursor.execute(
                """
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_schema = DATABASE()
                  AND table_name = %s AND column_name = %s
                """,
                (table, column)
            )

            if cursor.fetchone()[0] == 0:
                cursor.execute(
                    f"ALTER TABLE `{table}` ADD COLUMN `{column}` {definition}"
                )
                print(f"[schema] added {table}.{column}")

        # Heal drivers left "assigned" by old cancelled/completed bookings.
        cursor.execute(
            """
            UPDATE drivers d
            SET d.availability = 'available'
            WHERE d.availability = 'assigned'
              AND NOT EXISTS (
                SELECT 1 FROM bookings b
                LEFT JOIN rental_records rr ON rr.bookingid = b.bookingid
                WHERE b.driverid = d.driverid
                  AND b.booking_status IN ('pending', 'confirmed')
                  AND (rr.trip_status IS NULL OR rr.trip_status <> 'completed')
              )
            """
        )

        connection.commit()
        cursor.close()
        connection.close()

    except Exception as error:
        # Never stop the server because of this check (e.g. DB not ready yet).
        print("[schema] automatic schema check skipped:", error)


ensure_schema()


# ==================================================
# 3. OTHER CONFIGURATION
# ==================================================

RAZORPAY_KEY_ID = os.environ.get("RAZORPAY_KEY_ID", "")
RAZORPAY_KEY_SECRET = os.environ.get("RAZORPAY_KEY_SECRET", "")
API_BASE_URL = os.environ.get("API_BASE_URL", "").rstrip("/")
FRONTEND_BASE_URL = os.environ.get("FRONTEND_BASE_URL", "https://driveeasy-frontend-7fa6.onrender.com").rstrip("/")

# Business rules
MAX_BOOKINGS_PER_MONTH = 2          # a customer may book at most 2 cars per month
LATE_PENALTY_MULTIPLIER = float(os.environ.get("LATE_PENALTY_MULTIPLIER", "1.5"))
LATE_GRACE_MINUTES = int(os.environ.get("LATE_GRACE_MINUTES", "0"))

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static", "uploads")
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp", "gif"}
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

# ==================================================
# 4. ROLE TABLE CONFIGURATION
# ==================================================

ROLE_TABLES = {
    "user": {
        "table": "users",
        "id_column": "userid",
        "name_column": "username",
        "email_column": "useremail",
        "phone_column": "userphone",
        "address_column": "useraddress",
        "password_column": "userpassword"
    },

    "admin": {
        "table": "admins",
        "id_column": "adminid",
        "name_column": "adminname",
        "email_column": "adminemail",
        "phone_column": "adminphone",
        "address_column": "adminaddress",
        "password_column": "adminpassword"
    },

    "driver": {
        "table": "drivers",
        "id_column": "driverid",
        "name_column": "drivername",
        "email_column": "driveremail",
        "phone_column": "driverphone",
        "address_column": "driveraddress",
        "password_column": "driverpassword"
    }
}


# ==================================================
# 5. COMMON FUNCTIONS
# ==================================================

def get_data():

    if request.is_json:
        return request.get_json() or {}

    return request.form.to_dict()


def success(message, **kwargs):

    result = {
        "status": True,
        "message": message
    }

    result.update(kwargs)

    return jsonify(result)


def failure(message, code=400):

    return jsonify({
        "status": False,
        "message": message
    }), code


def valid_email(email):

    return (
        isinstance(email, str)
        and "@" in email
        and "." in email
    )


def get_current_user():

    return session.get("user")


def get_user_uuid():

    user = get_current_user()

    if user:
        return user["userid"]

    return None


def login_required(role=None):

    def decorator(function):

        @wraps(function)
        def wrapper(*args, **kwargs):

            user = get_current_user()

            if not user:
                return failure("Please login first", 401)

            if role and user.get("role") != role:
                return failure("You are not authorized", 403)

            return function(*args, **kwargs)

        return wrapper

    return decorator


def allowed_file(filename):

    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


def save_car_image(file):

    if not file or file.filename == "":
        return None

    if not allowed_file(file.filename):
        return None

    filename = secure_filename(file.filename)

    extension = filename.rsplit(".", 1)[1].lower()

    new_filename = str(uuid.uuid4()) + "." + extension

    filepath = os.path.join(
        app.config["UPLOAD_FOLDER"],
        new_filename
    )

    file.save(filepath)

    return new_filename


def image_url(filename):

    if filename:
        return f"{API_BASE_URL}/static/uploads/{filename}" if API_BASE_URL else f"/static/uploads/{filename}"

    return None


def get_razorpay_client():

    return razorpay.Client(
        auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)
    )


def send_otp_email(email, subject, otp):

    result = send_mail(
        email,
        subject,
        f"Your DriveEasy OTP is {otp}. It is valid for 5 minutes."
    )

    if result is False:
        return False

    return True


def get_role_data(role, email):

    config = ROLE_TABLES.get(role)

    if not config:
        return None

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        query = f"""
            SELECT
                BIN_TO_UUID({config['id_column']}) AS account_id,
                {config['name_column']} AS account_name,
                {config['email_column']} AS account_email,
                {config['password_column']} AS account_password,
                otp,
                expiry,
                status
            FROM {config['table']}
            WHERE {config['email_column']}=%s
        """

        cursor.execute(query, (email,))

        return cursor.fetchone()

    finally:

        cursor.close()
        connection.close()


def check_duplicate_email_phone(email, phone, current_role=None):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        for role, config in ROLE_TABLES.items():

            table = config["table"]
            email_column = config["email_column"]
            phone_column = config["phone_column"]

            cursor.execute(
                f"SELECT {config['id_column']} FROM {table} "
                f"WHERE {email_column}=%s",
                (email,)
            )

            if cursor.fetchone():
                return "Email already registered"

            if phone:

                cursor.execute(
                    f"SELECT {config['id_column']} FROM {table} "
                    f"WHERE {phone_column}=%s",
                    (phone,)
                )

                if cursor.fetchone():
                    return "Phone number already registered"

        return None

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 6. HOME PAGE
# ==================================================

@app.route("/")
def home():

    return success("Welcome to DriveEasy Backend")


# ==================================================
# 7. CHECK SESSION
# ==================================================

@app.route("/checksession", methods=["GET"])
def check_session():

    user = get_current_user()

    if not user:
        return success("No active session", user=None)

    return success("Session active", user=user)


# ==================================================
# 8. LOGOUT
# ==================================================

@app.route("/logout", methods=["POST", "GET"])
def logout():

    session.clear()

    return success("Logged out successfully")


# ==================================================
# 9. COMMON REGISTRATION FUNCTION
# ==================================================

def register_account(role):

    data = get_data()

    config = ROLE_TABLES[role]

    name = data.get("name") or data.get("username")
    email = data.get("email") or data.get("useremail")
    phone = data.get("phone") or data.get("userphone")
    address = data.get("address") or data.get("useraddress")
    password = data.get("password") or data.get("userpassword")

    if role == "driver":
        name = data.get("name") or data.get("drivername")
        email = data.get("email") or data.get("driveremail")
        phone = data.get("phone") or data.get("driverphone")
        address = data.get("address") or data.get("driveraddress")
        password = data.get("password") or data.get("driverpassword")

    if not all([name, email, password]):
        return failure("Please enter name, email and password")

    if not valid_email(email):
        return failure("Enter a valid email address")

    if len(password) < 6:
        return failure("Password must contain at least 6 characters")

    license_no = None
    experience = 0

    if role == "driver":

        license_no = data.get("license_no")
        experience = data.get("experience", 0)

        if not license_no:
            return failure("Driver license number is required")

        try:
            experience = int(experience)

            if experience < 0:
                return failure("Experience cannot be negative")

        except ValueError:
            return failure("Invalid experience value")

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        # Check email and phone across all three account tables.

        for account_role, account_config in ROLE_TABLES.items():

            table = account_config["table"]
            email_column = account_config["email_column"]
            phone_column = account_config["phone_column"]

            cursor.execute(
                f"SELECT {account_config['id_column']} FROM {table} "
                f"WHERE {email_column}=%s",
                (email,)
            )

            if cursor.fetchone():
                return failure("Email already registered")

            if phone:

                cursor.execute(
                    f"SELECT {account_config['id_column']} FROM {table} "
                    f"WHERE {phone_column}=%s",
                    (phone,)
                )

                if cursor.fetchone():
                    return failure("Phone number already registered")

        if role == "driver":

            cursor.execute(
                "SELECT driverid FROM drivers WHERE license_no=%s",
                (license_no,)
            )

            if cursor.fetchone():
                return failure("License number already registered")

        otp = genotp()

        expiry = now_ist() + datetime.timedelta(minutes=5)

        hashed_password = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

        account_id = str(uuid.uuid4())

        if role == "driver":

            cursor.execute(
                """
                INSERT INTO drivers
                (
                    driverid,
                    drivername,
                    driveremail,
                    driverphone,
                    driveraddress,
                    driverpassword,
                    license_no,
                    experience,
                    otp,
                    expiry,
                    status,
                    availability
                )
                VALUES
                (
                    UUID_TO_BIN(%s),
                    %s, %s, %s, %s, %s,
                    %s, %s, %s, %s,
                    'inactive', 'inactive'
                )
                """,
                (
                    account_id,
                    name,
                    email,
                    phone,
                    address,
                    hashed_password,
                    license_no,
                    experience,
                    otp,
                    expiry
                )
            )

        elif role == "admin":

            cursor.execute(
                """
                INSERT INTO admins
                (
                    adminid,
                    adminname,
                    adminemail,
                    adminphone,
                    adminaddress,
                    adminpassword,
                    otp,
                    expiry,
                    status
                )
                VALUES
                (
                    UUID_TO_BIN(%s),
                    %s, %s, %s, %s, %s,
                    %s, %s, 'inactive'
                )
                """,
                (
                    account_id,
                    name,
                    email,
                    phone,
                    address,
                    hashed_password,
                    otp,
                    expiry
                )
            )

        else:

            cursor.execute(
                f"""
                INSERT INTO {config['table']}
                (
                    {config['id_column']},
                    {config['name_column']},
                    {config['email_column']},
                    {config['phone_column']},
                    {config['address_column']},
                    {config['password_column']},
                    otp,
                    expiry,
                    status
                )
                VALUES
                (
                    UUID_TO_BIN(%s),
                    %s, %s, %s, %s, %s,
                    %s, %s, 'inactive'
                )
                """,
                (
                    account_id,
                    name,
                    email,
                    phone,
                    address,
                    hashed_password,
                    otp,
                    expiry
                )
            )

        connection.commit()

        if not send_otp_email(
            email,
            f"DriveEasy {role.title()} OTP Verification",
            otp
        ):

            return failure(
                "Account saved, but OTP email could not be sent. Please use Resend OTP.",
                500
            )

        return success(
            f"{role.title()} registration successful. Please verify your OTP."
        )

    except mysql.connector.Error as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 10. USER REGISTRATION
# ==================================================

@app.route("/user/register", methods=["POST"])
@app.route("/user/create", methods=["POST"])
def user_register():

    return register_account("user")


# ==================================================
# 11. ADMIN REGISTRATION
# ==================================================

@app.route("/admin/register", methods=["POST"])
@app.route("/admin/create", methods=["POST"])
def admin_register():

    return register_account("admin")


# ==================================================
# 12. DRIVER SELF REGISTRATION
# ==================================================

@app.route("/driver/register", methods=["POST"])
@app.route("/driver/create", methods=["POST"])
def driver_register():

    return register_account("driver")


# ==================================================
# 13. COMMON OTP VERIFICATION
# ==================================================

def verify_account_otp(role):

    data = get_data()

    email = data.get("email")
    entered_otp = str(data.get("otp", ""))

    if not email or not entered_otp:
        return failure("Email and OTP are required")

    config = ROLE_TABLES[role]

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            f"""
            SELECT otp, expiry, status
            FROM {config['table']}
            WHERE {config['email_column']}=%s
            """,
            (email,)
        )

        account = cursor.fetchone()

        if not account:
            return failure("Account not found", 404)

        if account["status"] == "active":
            return failure("Account is already verified")

        if not account["otp"] or account["otp"] != entered_otp:
            return failure("Invalid OTP")

        if (
            not account["expiry"]
            or account["expiry"] < now_ist()
        ):
            return failure("OTP expired. Please request a new OTP")

        cursor.execute(
            f"""
            UPDATE {config['table']}
            SET status='active', otp=NULL, expiry=NULL
            WHERE {config['email_column']}=%s
            """,
            (email,)
        )

        if role == "driver":

            cursor.execute(
                """
                UPDATE drivers
                SET availability='available'
                WHERE driveremail=%s
                """,
                (email,)
            )

        connection.commit()

        return success("OTP verified successfully")

    except mysql.connector.Error as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


@app.route("/user/otpverify", methods=["POST"])
def user_otp_verify():

    return verify_account_otp("user")


@app.route("/admin/otpverify", methods=["POST"])
def admin_otp_verify():

    return verify_account_otp("admin")


@app.route("/driver/otpverify", methods=["POST"])
def driver_otp_verify():

    return verify_account_otp("driver")


# ==================================================
# 14. COMMON RESEND OTP
# ==================================================

def resend_account_otp(role):

    data = get_data()

    email = data.get("email")

    if not email:
        return failure("Email is required")

    config = ROLE_TABLES[role]

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            f"""
            SELECT status
            FROM {config['table']}
            WHERE {config['email_column']}=%s
            """,
            (email,)
        )

        account = cursor.fetchone()

        if not account:
            return failure("Account not found", 404)

        if account["status"] == "active":
            return failure("Account is already verified")

        otp = genotp()

        expiry = now_ist() + datetime.timedelta(minutes=5)

        cursor.execute(
            f"""
            UPDATE {config['table']}
            SET otp=%s, expiry=%s
            WHERE {config['email_column']}=%s
            """,
            (otp, expiry, email)
        )

        connection.commit()

        if not send_otp_email(
            email,
            "DriveEasy New OTP",
            otp
        ):
            return failure("Unable to send OTP email. Please try again.", 500)

        return success("New OTP sent successfully")

    except mysql.connector.Error as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


@app.route("/user/resendotp", methods=["POST"])
def user_resend_otp():

    return resend_account_otp("user")


@app.route("/admin/resendotp", methods=["POST"])
def admin_resend_otp():

    return resend_account_otp("admin")


@app.route("/driver/resendotp", methods=["POST"])
def driver_resend_otp():

    return resend_account_otp("driver")


# ==================================================
# 15. COMMON LOGIN FUNCTION
# ==================================================

def login_account(role):

    data = get_data()

    email = data.get("email") or data.get("useremail")
    password = data.get("password") or data.get("userpassword")

    if not email or not password:
        return failure("Email and password are required")

    config = ROLE_TABLES[role]

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            f"""
            SELECT
                BIN_TO_UUID({config['id_column']}) AS account_id,
                {config['name_column']} AS account_name,
                {config['email_column']} AS account_email,
                {config['password_column']} AS account_password,
                status
            FROM {config['table']}
            WHERE {config['email_column']}=%s
            """,
            (email,)
        )

        account = cursor.fetchone()

        if not account:
            return failure("Invalid email or password", 401)

        if account["status"] != "active":
            return failure("Please verify your account first", 403)

        if not bcrypt.check_password_hash(
            account["account_password"],
            password
        ):
            return failure("Invalid email or password", 401)

        session.clear()

        session["user"] = {
            "userid": account["account_id"],
            "name": account["account_name"],
            "email": account["account_email"],
            "role": role
        }

        return success(
            "Login successful",
            user=session["user"]
        )

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


@app.route("/user/login", methods=["POST"])
def user_login():

    return login_account("user")


@app.route("/admin/login", methods=["POST"])
def admin_login():

    return login_account("admin")


@app.route("/driver/login", methods=["POST"])
def driver_login():

    return login_account("driver")


# ==================================================
# 16. FORGOT PASSWORD
# ==================================================

@app.route("/user/forgotpassword", methods=["POST"])
@app.route("/admin/forgotpassword", methods=["POST"])
@app.route("/driver/forgotpassword", methods=["POST"])
def forgot_password():

    data = get_data()

    email = data.get("email")

    if not email:
        return failure("Email is required")

    path = request.path

    if path.startswith("/admin/"):
        role = "admin"
    elif path.startswith("/driver/"):
        role = "driver"
    else:
        role = "user"

    config = ROLE_TABLES[role]

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            f"""
            SELECT status
            FROM {config['table']}
            WHERE {config['email_column']}=%s
            """,
            (email,)
        )

        account = cursor.fetchone()

        if not account:
            return failure("Email not found", 404)

        if account["status"] != "active":
            return failure("Please verify your account first")

        token = endata({
            "email": email,
            "role": role
        })

        reset_link = (
            f"{FRONTEND_BASE_URL}/resetpassword/{token}"
        )

        result = send_mail(
            email,
            "DriveEasy Password Reset",
            f"Click this link to reset your password:\n\n{reset_link}"
        )

        if result is False:
            return failure("Unable to send password reset email", 500)

        return success("Password reset link sent to your email")

    except Exception as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 17. RESET PASSWORD
# ==================================================

@app.route("/resetpassword/<token>", methods=["POST"])
@app.route("/user/newpassword/<token>", methods=["POST"])
@app.route("/admin/newpassword/<token>", methods=["POST"])
@app.route("/driver/newpassword/<token>", methods=["POST"])
@app.route("/newpassword/<token>", methods=["POST"])
def reset_password(token):

    data = get_data()

    password = data.get("password") or data.get("newpassword")

    if not password:
        return failure("New password is required")

    if len(password) < 6:
        return failure("Password must contain at least 6 characters")

    try:

        token_data = dndata(token)

        if not isinstance(token_data, dict):
            return failure("Invalid reset token")

        email = token_data.get("email")
        role = token_data.get("role")

        if not email or role not in ROLE_TABLES:
            return failure("Invalid reset token")

    except Exception:

        return failure("Invalid or expired reset link", 400)

    config = ROLE_TABLES[role]

    connection = get_db_connection()
    cursor = connection.cursor()

    try:

        hashed_password = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

        cursor.execute(
            f"""
            UPDATE {config['table']}
            SET {config['password_column']}=%s
            WHERE {config['email_column']}=%s
            """,
            (hashed_password, email)
        )

        if cursor.rowcount == 0:
            return failure("Account not found", 404)

        connection.commit()

        return success("Password updated successfully")

    except mysql.connector.Error as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 18. PUBLIC CAR LIST
# ==================================================

@app.route("/cars", methods=["GET"])
def get_cars():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                BIN_TO_UUID(carid) AS carid,
                carname, brand, model, registration_no,
                carcategory, fueltype, transmission,
                seats, price_per_day, driver_charge,
                carimage, cardescription, availability, location
            FROM cars
            WHERE availability='available'
              AND is_deleted = 0
            ORDER BY created_at DESC
            """
        )

        cars = cursor.fetchall()

        # Optional filters: ?location=Vijayawada&pickup=2026-12-20T10:00&return=2026-12-22T10:00
        location_filter = normalize_location(request.args.get("location"))
        if location_filter:
            cars = [
                car for car in cars
                if location_filter in normalize_location(car["location"])
            ]

        pickup_filter = parse_booking_datetime(request.args.get("pickup"))
        return_filter = parse_booking_datetime(request.args.get("return"))
        if pickup_filter and return_filter and return_filter > pickup_filter:
            cursor.execute(
                """
                SELECT DISTINCT BIN_TO_UUID(carid) AS carid
                FROM bookings
                WHERE booking_status IN ('pending', 'confirmed')
                  AND pickup_date < %s AND return_date > %s
                """,
                (return_filter, pickup_filter)
            )
            busy = {row["carid"] for row in cursor.fetchall()}
            cars = [car for car in cars if car["carid"] not in busy]

        for car in cars:
            car["carimage"] = image_url(car["carimage"])

        return success("Cars fetched successfully", cars=cars)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 19. PUBLIC CAR DETAILS
# ==================================================

@app.route("/cars/<carid>", methods=["GET"])
def get_car_details(carid):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                BIN_TO_UUID(carid) AS carid,
                carname, brand, model, registration_no,
                carcategory, fueltype, transmission,
                seats, price_per_day, driver_charge,
                carimage, cardescription, availability, location
            FROM cars
            WHERE carid=UUID_TO_BIN(%s)
              AND is_deleted = 0
            """,
            (carid,)
        )

        car = cursor.fetchone()

        if not car:
            return failure("Car not found", 404)

        car["carimage"] = image_url(car["carimage"])

        return success("Car details fetched", car=car)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()



# ==================================================
# 20. ADMIN ADD CAR
# ==================================================

@app.route("/admin/cars", methods=["POST"])
@app.route("/admin/cars/add", methods=["POST"])
@login_required("admin")
def add_car():

    data = request.form

    carname = data.get("carname")
    brand = data.get("brand")
    model = data.get("model")
    registration_no = data.get("registration_no")
    carcategory = data.get("carcategory")
    fueltype = data.get("fueltype")
    transmission = data.get("transmission")
    seats = data.get("seats")
    price_per_day = data.get("price_per_day")
    driver_charge = data.get("driver_charge") or 0
    cardescription = data.get("cardescription")
    location = (data.get("location") or "").strip()

    # Get selected availability
    availability = (
        data.get("availability") or "available"
    ).strip().lower()

    if not all([
        carname,
        brand,
        registration_no,
        seats,
        price_per_day,
        location
    ]):
        return failure("Please enter all required car details")

    # Validate availability
    if availability not in [
        "available",
        "unavailable",
        "maintenance"
    ]:
        return failure("Invalid car availability")

    try:
        seats = int(seats)
        price_per_day = float(price_per_day)
        driver_charge = float(driver_charge)

        if seats <= 0 or price_per_day <= 0 or driver_charge < 0:
            return failure("Enter valid seat and price values")

    except (ValueError, TypeError):
        return failure("Invalid number entered")

    # Handle car image
    file = request.files.get("carimage") or request.files.get("file")
    filename = save_car_image(file)

    if file and file.filename and not filename:
        return failure("Invalid image format")

    carid = str(uuid.uuid4())

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO cars
            (
                carid,
                carname,
                brand,
                model,
                registration_no,
                carcategory,
                fueltype,
                transmission,
                seats,
                price_per_day,
                driver_charge,
                carimage,
                cardescription,
                availability,
                location
            )
            VALUES
            (
                UUID_TO_BIN(%s),
                %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s, %s, %s
            )
            """,
            (
                carid,
                carname,
                brand,
                model,
                registration_no,
                carcategory,
                fueltype,
                transmission,
                seats,
                price_per_day,
                driver_charge,
                filename,
                cardescription,
                availability,
                location
            )
        )

        connection.commit()

        return success(
            "Car added successfully",
            carid=carid,
            availability=availability
        )

    except mysql.connector.Error as error:
        connection.rollback()
        return failure(str(error), 500)

    finally:
        cursor.close()
        connection.close()



# ==================================================
# 21. ADMIN VIEW ALL CARS
# ==================================================

@app.route("/admin/cars", methods=["GET"])
@login_required("admin")
def admin_get_cars():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                BIN_TO_UUID(carid) AS carid,
                carname, brand, model, registration_no,
                carcategory, fueltype, transmission, seats,
                price_per_day, driver_charge, carimage,
                cardescription, availability, location
            FROM cars
            WHERE is_deleted = 0
            ORDER BY created_at DESC
            """
        )

        cars = cursor.fetchall()

        for car in cars:
            car["carimage"] = image_url(car["carimage"])

        return success("Cars fetched successfully", cars=cars)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 22. ADMIN UPDATE CAR
# ==================================================

@app.route("/admin/cars/<carid>", methods=["PUT"])
@app.route("/admin/cars/update/<carid>", methods=["PUT"])
@login_required("admin")
def update_car(carid):

    data = request.form

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            "SELECT * FROM cars WHERE carid=UUID_TO_BIN(%s) AND is_deleted=0",
            (carid,)
        )

        old_car = cursor.fetchone()

        if not old_car:
            return failure("Car not found", 404)

        carname = data.get("carname", old_car["carname"])
        brand = data.get("brand", old_car["brand"])
        model = data.get("model", old_car["model"])
        registration_no = data.get("registration_no", old_car["registration_no"])
        carcategory = data.get("carcategory", old_car["carcategory"])
        fueltype = data.get("fueltype", old_car["fueltype"])
        transmission = data.get("transmission", old_car["transmission"])
        seats = data.get("seats", old_car["seats"])
        price_per_day = data.get("price_per_day", old_car["price_per_day"])
        driver_charge = data.get("driver_charge") or old_car["driver_charge"] or 0
        cardescription = data.get("cardescription", old_car["cardescription"])
        availability = data.get("availability", old_car["availability"])
        location = (data.get("location", old_car.get("location") or "") or "").strip()
        if not location:
            return failure("Car location is required")

        try:

            seats = int(seats)
            price_per_day = float(price_per_day)
            driver_charge = float(driver_charge)

            if seats <= 0 or price_per_day <= 0 or driver_charge < 0:
                return failure("Enter valid seat and price values")

        except ValueError:

            return failure("Invalid number entered")

        if availability not in ["available", "unavailable", "maintenance"]:
            return failure("Invalid car availability")

        file = request.files.get("carimage") or request.files.get("file")
        filename = old_car["carimage"]

        if file and file.filename:

            new_filename = save_car_image(file)

            if not new_filename:
                return failure("Invalid image format")

            filename = new_filename

        cursor.execute(
            """
            UPDATE cars
            SET
                carname=%s, brand=%s, model=%s,
                registration_no=%s, carcategory=%s,
                fueltype=%s, transmission=%s, seats=%s,
                price_per_day=%s, driver_charge=%s,
                carimage=%s, cardescription=%s, availability=%s,
                location=%s
            WHERE carid=UUID_TO_BIN(%s)
            """,
            (
                carname, brand, model, registration_no,
                carcategory, fueltype, transmission, seats,
                price_per_day, driver_charge, filename,
                cardescription, availability, location, carid
            )
        )

        connection.commit()

        return success("Car updated successfully")

    except mysql.connector.Error as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()



# ==================================================
# 23. ADMIN DELETE CAR (SOFT DELETE)
# ==================================================

@app.route("/admin/cars/<carid>", methods=["DELETE"])
@app.route("/admin/cars/delete/<carid>", methods=["DELETE"])
@login_required("admin")
def delete_car(carid):

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            UPDATE cars
            SET
                is_deleted = 1,
                availability = 'unavailable'
            WHERE carid = UUID_TO_BIN(%s)
              AND is_deleted = 0
            """,
            (carid,)
        )

        if cursor.rowcount == 0:
            connection.rollback()
            return failure("Car not found or already deleted", 404)

        connection.commit()

        return success("Car deleted successfully. Booking history has been preserved.")

    except mysql.connector.Error as error:
        connection.rollback()
        print("DELETE CAR ERROR:", str(error))
        return failure(str(error), 500)

    finally:
        cursor.close()
        connection.close()




# ==================================================
# 24. BOOKING HELPERS (all times are Indian time)
# ==================================================

LICENSE_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 \-/]{6,24}$")


def clean_license(value):
    """Return a cleaned licence number, or None when it is empty."""
    value = " ".join(str(value or "").split())
    return value or None


def license_error(value):
    if not value:
        return "Driving license number is required for Self-Drive bookings"
    if not LICENSE_PATTERN.match(value):
        return (
            "Please enter a valid driving license number "
            "(7-25 letters, numbers, spaces or hyphens)"
        )
    return None


def parse_ist_datetime(date_value=None, time_value=None, combined=None):
    """Build a naive IST datetime from either 'date' + 'time' or one value."""
    if combined:
        return parse_booking_datetime(combined)

    if date_value and time_value:
        return parse_booking_datetime(
            f"{str(date_value).strip()[:10]} {str(time_value).strip()[:5]}"
        )

    return None


def parse_booking_datetime(value):
    if not value:
        return None

    value = str(value).strip()

    for date_format in (
        "%Y-%m-%dT%H:%M",
        "%Y-%m-%d %H:%M",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%d %H:%M:%S",
    ):
        try:
            return datetime.datetime.strptime(value, date_format)
        except ValueError:
            continue

    return None


def normalize_location(value):
    return " ".join(str(value or "").casefold().split()).strip(" ,.-")


def validate_window(pickup_dt, return_dt, check_past=True):
    """Pickup may be right now, later today or any future time (IST)."""
    if not pickup_dt or not return_dt:
        return "Invalid pickup or return date/time"

    if return_dt <= pickup_dt:
        return "Return date and time must be after pickup date and time"

    if check_past:
        current_minute = now_ist().replace(second=0, microsecond=0)

        if pickup_dt < current_minute:
            return (
                "Pickup date and time cannot be in the past "
                "(current Indian time is "
                + current_minute.strftime("%d %b %Y, %I:%M %p") + ")"
            )

    return None


def calculate_rental_days(pickup_dt, return_dt):
    seconds = (return_dt - pickup_dt).total_seconds()
    return max(1, int(ceil(seconds / 86400)))


def calculate_amounts(car, rental_type, rental_days):
    car_amount = float(car["price_per_day"] or 0) * rental_days
    driver_amount = (
        float(car["driver_charge"] or 0) * rental_days
        if rental_type == "with_driver" else 0.0
    )
    return round(car_amount, 2), round(driver_amount, 2), round(car_amount + driver_amount, 2)




def check_booking_restrictions(
    cursor, userid, carid, pickup_dt, exclude_bookingid=None
):
    """
    Maximum 2 bookings for the SAME car per customer
    per calendar month.

    Different cars have independent limits.
    Cancelled bookings do not count.
    """

    query = """
        SELECT COUNT(*) AS total
        FROM bookings
        WHERE userid = UUID_TO_BIN(%s)
          AND carid = UUID_TO_BIN(%s)
          AND MONTH(pickup_date) = %s
          AND YEAR(pickup_date) = %s
          AND booking_status IN ('pending', 'confirmed', 'completed')
    """

    params = [
        userid,
        carid,
        pickup_dt.month,
        pickup_dt.year
    ]

    if exclude_bookingid is not None:
        query += " AND bookingid <> %s"
        params.append(exclude_bookingid)

    cursor.execute(query, tuple(params))

    result = cursor.fetchone()
    total = result["total"] if result else 0

    if total >= 2:
        return (
            f"You have already booked this car 2 times in "
            f"{pickup_dt.strftime('%B %Y')}. "
            "You can book this car again next month."
        )

    return None




def check_car_overlap(cursor, carid, pickup_dt, return_dt, exclude_bookingid=None):
    cursor.execute(
        """
        SELECT bookingid
        FROM bookings
        WHERE carid = UUID_TO_BIN(%s)
          AND booking_status IN ('pending', 'confirmed')
          AND pickup_date < %s
          AND return_date > %s
          AND (%s IS NULL OR bookingid <> %s)
        LIMIT 1
        """,
        (carid, return_dt, pickup_dt, exclude_bookingid, exclude_bookingid)
    )

    if cursor.fetchone():
        return "This car is already booked for the selected dates and times"

    return None


def check_pickup_location(car, requested):
    """A car can only be picked up at the location where it is available."""
    car_location = str(car["location"] or "").strip()
    requested = (requested or "").strip() or car_location

    if not requested:
        return None, "Pickup location is required"

    if normalize_location(requested) != normalize_location(car_location):
        return None, (
            "This car is not available at the selected pickup location. "
            "Available location: " + car_location
        )

    return car_location, None


def release_driver_if_idle(cursor, driverid):
    """Make a driver available again when no unfinished booking remains."""
    if not driverid:
        return

    cursor.execute(
        """
        SELECT COUNT(*) AS active_trips
        FROM bookings b
        LEFT JOIN rental_records rr ON rr.bookingid = b.bookingid
        WHERE b.driverid = UUID_TO_BIN(%s)
          AND b.booking_status IN ('pending', 'confirmed')
          AND (rr.trip_status IS NULL OR rr.trip_status <> 'completed')
        """,
        (driverid,)
    )

    if cursor.fetchone()["active_trips"] == 0:
        cursor.execute(
            "UPDATE drivers SET availability = 'available' "
            "WHERE driverid = UUID_TO_BIN(%s) AND availability = 'assigned'",
            (driverid,)
        )


def compute_late_charges(return_dt, actual_return, daily_rate):
    """No penalty when the car is returned on/before the return time."""
    late_seconds = (
        (actual_return - return_dt).total_seconds() - LATE_GRACE_MINUTES * 60
    )

    if late_seconds <= 0:
        return 0, 0.0

    late_days = int(ceil(late_seconds / 86400))
    penalty = round(late_days * daily_rate * LATE_PENALTY_MULTIPLIER, 2)

    return late_days, penalty


def finish_booking(cursor, bookingid, return_dt, rental_type, price_per_day, driver_charge, remarks=None):
    """Mark a booking/trip completed at the current IST time and apply any late penalty."""
    actual_return = now_ist()

    daily_rate = float(price_per_day or 0)
    if rental_type == "with_driver":
        daily_rate += float(driver_charge or 0)

    late_days, late_penalty = compute_late_charges(return_dt, actual_return, daily_rate)

    cursor.execute(
        "SELECT recordid FROM rental_records WHERE bookingid = %s FOR UPDATE",
        (bookingid,)
    )

    if cursor.fetchone():
        cursor.execute(
            """
            UPDATE rental_records
            SET trip_status = 'completed',
                actual_return = %s,
                remarks = COALESCE(%s, remarks)
            WHERE bookingid = %s
            """,
            (actual_return, remarks, bookingid)
        )
    else:
        cursor.execute(
            """
            INSERT INTO rental_records (bookingid, actual_return, trip_status, remarks)
            VALUES (%s, %s, 'completed', %s)
            """,
            (bookingid, actual_return, remarks)
        )

    cursor.execute(
        """
        UPDATE bookings
        SET booking_status = 'completed',
            late_days = %s,
            late_penalty = %s
        WHERE bookingid = %s
        """,
        (late_days, late_penalty, bookingid)
    )

    return actual_return, late_days, late_penalty


# ==================================================
# 24A. USER BOOK CAR
# ==================================================

@app.route("/user/bookcar", methods=["POST"])
@login_required("user")
def create_booking():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        data = request.get_json(silent=True) or {}
        userid = get_user_uuid()
        carid = data.get("carid")

        rental_type = (
            data.get("booking_type") or data.get("rental_type") or "self_drive"
        )

        pickup_dt = parse_ist_datetime(
            data.get("pickup_date"), data.get("pickup_time"),
            data.get("pickup_datetime")
        )
        return_dt = parse_ist_datetime(
            data.get("return_date"), data.get("return_time"),
            data.get("return_datetime")
        )

        if not all([userid, carid]) or not pickup_dt or not return_dt:
            return failure("Please provide all booking details")

        if rental_type not in ("self_drive", "with_driver"):
            return failure("Invalid rental type")

        license_no = None
        if rental_type == "self_drive":
            license_no = clean_license(
                data.get("self_drive_license_no") or data.get("license_no")
            )
            error = license_error(license_no)
            if error:
                return failure(error)

        error = validate_window(pickup_dt, return_dt)
        if error:
            return failure(error)

        connection.start_transaction()

        # Lock the customer row so two quick requests cannot bypass the limit.
        cursor.execute(
            "SELECT userid FROM users WHERE userid = UUID_TO_BIN(%s) FOR UPDATE",
            (userid,)
        )
        if not cursor.fetchone():
            connection.rollback()
            return failure("User account not found", 404)

        cursor.execute(
            """
            SELECT carid, carname, price_per_day, driver_charge,
                   location, availability
            FROM cars
            WHERE carid = UUID_TO_BIN(%s) AND is_deleted = 0
            FOR UPDATE
            """,
            (carid,)
        )
        car = cursor.fetchone()

        if not car:
            connection.rollback()
            return failure("Car not found", 404)

        if str(car["availability"]).lower() != "available":
            connection.rollback()
            return failure("This car is currently unavailable")

        pickup_location, error = check_pickup_location(
            car, data.get("pickup_location")
        )
        if error:
            connection.rollback()
            return failure(error)

        error = check_booking_restrictions(cursor, userid, carid, pickup_dt)
        if error:
            connection.rollback()
            return failure(error)

        error = check_car_overlap(cursor, carid, pickup_dt, return_dt)
        if error:
            connection.rollback()
            return failure(error)

        rental_days = calculate_rental_days(pickup_dt, return_dt)
        car_amount, driver_amount, total_amount = calculate_amounts(
            car, rental_type, rental_days
        )

        cursor.execute(
            """
            INSERT INTO bookings (
                userid, carid, rental_type, pickup_date, return_date,
                pickup_location, self_drive_license_no, rental_days,
                car_amount, driver_amount, total_amount, booking_status
            )
            VALUES (
                UUID_TO_BIN(%s), UUID_TO_BIN(%s), %s, %s, %s,
                %s, %s, %s, %s, %s, %s, 'pending'
            )
            """,
            (
                userid, carid, rental_type, pickup_dt, return_dt,
                pickup_location, license_no, rental_days,
                car_amount, driver_amount, total_amount
            )
        )

        bookingid = cursor.lastrowid

        cursor.execute(
            "INSERT INTO rental_records (bookingid, trip_status) "
            "VALUES (%s, 'not_started')",
            (bookingid,)
        )

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Booking created successfully",
            "bookingid": bookingid,
            "total_days": rental_days,
            "rental_days": rental_days,
            "car_amount": car_amount,
            "driver_amount": driver_amount,
            "total_amount": total_amount,
            "pickup_date": pickup_dt,
            "return_date": return_dt
        }), 201

    except Exception as error:
        connection.rollback()
        print("BOOKING ERROR:", str(error))
        return failure("Unable to create booking: " + str(error), 500)

    finally:
        cursor.close()
        connection.close()


# ==================================================
# 24B. USER UPDATE BOOKING
# ==================================================

@app.route("/user/booking/<int:bookingid>/update", methods=["PUT"])
@app.route("/user/bookings/update/<int:bookingid>", methods=["PUT"])
@login_required("user")
def update_booking(bookingid):
    """Change dates/times, rental type, licence number or pickup location."""

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        data = request.get_json(silent=True) or {}
        userid = get_user_uuid()

        connection.start_transaction()

        cursor.execute(
            """
            SELECT
                b.bookingid, BIN_TO_UUID(b.carid) AS carid,
                BIN_TO_UUID(b.driverid) AS driverid,
                b.pickup_date, b.return_date, b.rental_type,
                b.self_drive_license_no, b.pickup_location,
                b.booking_status,
                c.price_per_day, c.driver_charge, c.location,
                c.availability, c.is_deleted,
                p.payment_status, p.payment_amount,
                rr.trip_status
            FROM bookings b
            JOIN cars c ON c.carid = b.carid
            LEFT JOIN payments p ON p.bookingid = b.bookingid
            LEFT JOIN rental_records rr ON rr.bookingid = b.bookingid
            WHERE b.bookingid = %s AND b.userid = UUID_TO_BIN(%s)
            FOR UPDATE
            """,
            (bookingid, userid)
        )
        booking = cursor.fetchone()

        if not booking:
            connection.rollback()
            return failure("Booking not found", 404)

        now = now_ist()

        if booking["booking_status"] not in ("pending", "confirmed"):
            connection.rollback()
            return failure(
                f"A {booking['booking_status']} booking cannot be updated"
            )

        if booking["trip_status"] in ("ongoing", "completed"):
            connection.rollback()
            return failure("This trip has already started and cannot be updated")

        if booking["booking_status"] == "confirmed" and booking["pickup_date"] <= now:
            connection.rollback()
            return failure("The pickup time has passed, so this booking can no longer be updated")

        paid = booking["payment_status"] == "success"

        # ---------------- merge old and new values ----------------
        new_pickup = parse_ist_datetime(
            data.get("pickup_date"), data.get("pickup_time"),
            data.get("pickup_datetime")
        )
        new_return = parse_ist_datetime(
            data.get("return_date"), data.get("return_time"),
            data.get("return_datetime")
        )

        if (
            (data.get("pickup_datetime") or data.get("pickup_date")) and not new_pickup
        ) or (
            (data.get("return_datetime") or data.get("return_date")) and not new_return
        ):
            connection.rollback()
            return failure("Invalid pickup or return date/time")

        pickup_dt = new_pickup or booking["pickup_date"]
        return_dt = new_return or booking["return_date"]
        pickup_changed = pickup_dt != booking["pickup_date"]
        dates_changed = pickup_changed or return_dt != booking["return_date"]

        rental_type = (
            data.get("rental_type") or data.get("booking_type") or booking["rental_type"]
        )
        if rental_type not in ("self_drive", "with_driver"):
            connection.rollback()
            return failure("Invalid rental type")

        # Licence number: added / modified for self-drive, removed for driver.
        if rental_type == "self_drive":
            if "self_drive_license_no" in data or "license_no" in data:
                license_no = clean_license(
                    data.get("self_drive_license_no", data.get("license_no"))
                )
            else:
                license_no = clean_license(booking["self_drive_license_no"])

            error = license_error(license_no)
            if error:
                connection.rollback()
                return failure(error)
        else:
            license_no = None

        error = validate_window(pickup_dt, return_dt, check_past=pickup_changed)
        if error:
            connection.rollback()
            return failure(error)

        if booking["is_deleted"] or str(booking["availability"]).lower() != "available":
            connection.rollback()
            return failure("This car is no longer available, so the booking cannot be changed")

        pickup_location, error = check_pickup_location(
            booking, data.get("pickup_location") or booking["pickup_location"]
        )
        if error:
            connection.rollback()
            return failure(error)

        # ---------------- booking restrictions ----------------
        cursor.execute(
            "SELECT userid FROM users WHERE userid = UUID_TO_BIN(%s) FOR UPDATE",
            (userid,)
        )
        cursor.fetchone()

        error = check_booking_restrictions(
            cursor, userid, booking["carid"], pickup_dt, exclude_bookingid=bookingid
        )
        if error:
            connection.rollback()
            return failure(error)

        if dates_changed:
            error = check_car_overlap(
                cursor, booking["carid"], pickup_dt, return_dt,
                exclude_bookingid=bookingid
            )
            if error:
                connection.rollback()
                return failure(error)

        rental_days = calculate_rental_days(pickup_dt, return_dt)
        car_amount, driver_amount, total_amount = calculate_amounts(
            booking, rental_type, rental_days
        )

        if paid and abs(total_amount - float(booking["payment_amount"] or 0)) > 0.009:
            connection.rollback()
            return failure(
                "This booking is already paid, so changes that alter the price "
                f"(new total Rs. {total_amount:.2f} vs paid Rs. "
                f"{float(booking['payment_amount']):.2f}) are not allowed. "
                "Please keep the same duration/type, or cancel through the administrator and rebook."
            )

        # ---------------- driver handling ----------------
        old_driver = booking["driverid"]
        driver_note = ""
        new_driver_value = old_driver

        if old_driver and (rental_type == "self_drive" or dates_changed):
            new_driver_value = None
            driver_note = (
                " The assigned driver was released; the administrator will assign a driver again."
                if rental_type == "with_driver" else ""
            )

        cursor.execute(
            """
            UPDATE bookings
            SET pickup_date = %s,
                return_date = %s,
                rental_type = %s,
                self_drive_license_no = %s,
                pickup_location = %s,
                rental_days = %s,
                car_amount = %s,
                driver_amount = %s,
                total_amount = %s,
                driverid = IF(%s IS NULL, NULL, UUID_TO_BIN(%s))
            WHERE bookingid = %s
            """,
            (
                pickup_dt, return_dt, rental_type, license_no, pickup_location,
                rental_days, car_amount, driver_amount, total_amount,
                new_driver_value, new_driver_value, bookingid
            )
        )

        if old_driver and new_driver_value is None:
            release_driver_if_idle(cursor, old_driver)

        if booking["payment_status"] == "pending":
            cursor.execute(
                "UPDATE payments SET payment_amount = %s WHERE bookingid = %s",
                (total_amount, bookingid)
            )

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Booking updated successfully." + driver_note,
            "bookingid": bookingid,
            "rental_type": rental_type,
            "pickup_date": pickup_dt,
            "return_date": return_dt,
            "rental_days": rental_days,
            "car_amount": car_amount,
            "driver_amount": driver_amount,
            "total_amount": total_amount,
            "self_drive_license_no": license_no,
            "needs_payment": booking["booking_status"] == "pending"
        })

    except Exception as error:
        connection.rollback()
        print("UPDATE BOOKING ERROR:", str(error))
        return failure("Unable to update booking: " + str(error), 500)

    finally:
        cursor.close()
        connection.close()


# ==================================================
# 24C. USER COMPLETE SELF-DRIVE TRIP
# ==================================================

@app.route("/user/booking/<int:bookingid>/complete", methods=["PUT"])
@login_required("user")
def complete_self_drive_booking(bookingid):
    """The customer presses 'Completed' after returning a self-drive car."""

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        userid = get_user_uuid()
        connection.start_transaction()

        cursor.execute(
            """
            SELECT b.bookingid, b.rental_type, b.booking_status,
                   b.pickup_date, b.return_date,
                   c.price_per_day, c.driver_charge,
                   rr.trip_status
            FROM bookings b
            JOIN cars c ON c.carid = b.carid
            LEFT JOIN rental_records rr ON rr.bookingid = b.bookingid
            WHERE b.bookingid = %s AND b.userid = UUID_TO_BIN(%s)
            FOR UPDATE
            """,
            (bookingid, userid)
        )
        booking = cursor.fetchone()

        def refuse(message, code=400):
            connection.rollback()
            return jsonify({
                "status": False, "success": False, "message": message
            }), code

        if not booking:
            return refuse("Booking not found.", 404)

        if booking["rental_type"] != "self_drive":
            return refuse("Only Self-Drive bookings can be completed by the customer.", 403)

        if booking["booking_status"] == "completed" or booking["trip_status"] == "completed":
            return refuse("This booking is already completed.")

        if booking["booking_status"] != "confirmed":
            return refuse("Only confirmed (paid) bookings can be completed.")

        if booking["pickup_date"] > now_ist():
            return refuse(
                "This trip has not started yet. You can complete it after the pickup time ("
                + booking["pickup_date"].strftime("%d %b %Y, %I:%M %p") + " IST)."
            )

        actual_return, late_days, late_penalty = finish_booking(
            cursor, bookingid, booking["return_date"], "self_drive",
            booking["price_per_day"], booking["driver_charge"]
        )

        connection.commit()

        message = "Self-Drive booking marked as completed."
        if late_penalty > 0:
            message += (
                f" Returned {late_days} day(s) late - a late return penalty of "
                f"Rs. {late_penalty:.2f} applies."
            )
        else:
            message += " Returned on time - no penalty."

        return jsonify({
            "status": True, "success": True, "message": message,
            "late_days": late_days, "late_penalty": late_penalty,
            "actual_return": actual_return
        })

    except Exception as error:
        connection.rollback()
        print("SELF DRIVE COMPLETION ERROR:", str(error))
        return jsonify({
            "status": False, "success": False,
            "message": "Unable to complete booking."
        }), 500

    finally:
        cursor.close()
        connection.close()




# ==================================================
# 25. CREATE RAZORPAY ORDER
# ==================================================

@app.route("/user/payment/order/<int:bookingid>", methods=["POST"])
@app.route("/payment/<int:bookingid>", methods=["POST"])
@login_required("user")
def create_payment_order(bookingid):

    connection = None
    cursor = None

    try:
        print("========== RAZORPAY ORDER STARTED ==========")
        print("Booking ID:", bookingid)

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # 1. Get booking details
        cursor.execute(
            """
            SELECT bookingid, total_amount, booking_status
            FROM bookings
            WHERE bookingid=%s AND userid=UUID_TO_BIN(%s)
            """,
            (bookingid, get_user_uuid())
        )

        booking = cursor.fetchone()

        if not booking:
            print("ERROR: Booking not found")
            return failure("Booking not found", 404)

        print("Booking found:", booking)

        if booking["booking_status"] != "pending":
            print("ERROR: Booking is not pending")
            return failure("This booking cannot be paid")

        # 2. Check existing payment
        cursor.execute(
            """
            SELECT paymentid, payment_status
            FROM payments
            WHERE bookingid=%s
            """,
            (bookingid,)
        )

        existing_payment = cursor.fetchone()

        if existing_payment and existing_payment["payment_status"] == "success":
            return failure("Payment is already completed")

        # 3. Calculate amount
        amount = int(round(float(booking["total_amount"]) * 100))

        if amount <= 0:
            print("ERROR: Invalid payment amount:", amount)
            return failure("Invalid payment amount", 400)

        print("Payment amount in paise:", amount)

        # 4. Create Razorpay order
        print("Connecting to Razorpay...")

        client = get_razorpay_client()

        order = client.order.create({
            "amount": amount,
            "currency": "INR",
            "receipt": f"driveeasy_{bookingid}"
        })

        print("Razorpay order created:", order["id"])

        # 5. Save payment details
        if existing_payment:

            cursor.execute(
                """
                UPDATE payments
                SET razorpay_order_id=%s,
                    payment_amount=%s,
                    payment_status='pending'
                WHERE bookingid=%s
                """,
                (order["id"], booking["total_amount"], bookingid)
            )

        else:

            cursor.execute(
                """
                INSERT INTO payments
                (
                    bookingid,
                    razorpay_order_id,
                    payment_amount,
                    payment_status
                )
                VALUES (%s, %s, %s, 'pending')
                """,
                (bookingid, order["id"], booking["total_amount"])
            )

        connection.commit()

        print("Payment details saved successfully")
        print("========== RAZORPAY ORDER COMPLETED ==========")

        return success(
            "Payment order created",
            key_id=RAZORPAY_KEY_ID,
            order_id=order["id"],
            amount=amount,
            currency="INR",
            bookingid=bookingid
        )

    except Exception as error:

        if connection:
            connection.rollback()

        import traceback

        print("========== RAZORPAY PAYMENT ERROR ==========")
        print("ERROR:", repr(error))
        traceback.print_exc()
        print("=============================================")

        return failure("Payment order creation failed", 500)

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ==================================================
# 26. VERIFY RAZORPAY PAYMENT
# ==================================================

@app.route("/user/payment/verify", methods=["POST"])
@app.route("/payment/verify", methods=["POST"])
@login_required("user")
def verify_payment():

    data = get_data()

    bookingid = data.get("bookingid")
    order_id = data.get("razorpay_order_id")
    payment_id = data.get("razorpay_payment_id")
    signature = data.get("razorpay_signature")

    if not all([bookingid, order_id, payment_id, signature]):
        return failure("Payment verification details are missing")

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT p.razorpay_order_id, p.payment_status
            FROM payments p
            JOIN bookings b ON p.bookingid=b.bookingid
            WHERE p.bookingid=%s AND b.userid=UUID_TO_BIN(%s)
            """,
            (bookingid, get_user_uuid())
        )

        payment = cursor.fetchone()

        if not payment:
            return failure("Payment record not found", 404)

        if payment["razorpay_order_id"] != order_id:
            return failure("Invalid payment order")

        if payment["payment_status"] == "success":
            return failure("Payment is already verified")

        client = get_razorpay_client()

        client.utility.verify_payment_signature({
            "razorpay_order_id": order_id,
            "razorpay_payment_id": payment_id,
            "razorpay_signature": signature
        })

        cursor.execute(
            """
            UPDATE payments
            SET razorpay_payment_id=%s,
                payment_status='success',
                payment_date=NOW()
            WHERE bookingid=%s
            """,
            (payment_id, bookingid)
        )

        cursor.execute(
            """
            UPDATE bookings
            SET booking_status='confirmed'
            WHERE bookingid=%s
            """,
            (bookingid,)
        )

        connection.commit()

        return success("Payment verified successfully")

    except razorpay.errors.SignatureVerificationError:

        connection.rollback()

        return failure("Payment signature verification failed", 400)

    except Exception as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 27. USER BOOKING HISTORY
# ==================================================

@app.route("/user/bookings", methods=["GET"])
@login_required("user")
def user_bookings():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                b.bookingid,
                BIN_TO_UUID(b.carid) AS carid,
                c.carname, c.brand, c.model, c.carimage,
                b.pickup_date, b.return_date, b.rental_days,
                b.rental_type, b.car_amount, b.driver_amount,
                b.total_amount, b.booking_status,
                b.pickup_location, b.self_drive_license_no,
                b.late_days, b.late_penalty,
                c.registration_no, c.location AS car_location,
                p.payment_status, rr.trip_status, rr.actual_return,
                b.created_at
            FROM bookings b
            JOIN cars c ON b.carid=c.carid
            LEFT JOIN payments p ON b.bookingid=p.bookingid
            LEFT JOIN rental_records rr ON b.bookingid=rr.bookingid
            WHERE b.userid=UUID_TO_BIN(%s)
            ORDER BY b.created_at DESC
            """,
            (get_user_uuid(),)
        )

        bookings = cursor.fetchall()

        for booking in bookings:
            booking["carimage"] = image_url(booking["carimage"])

        return success("Bookings fetched successfully", bookings=bookings)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 28. USER BOOKING DETAILS
# ==================================================

@app.route("/user/booking/<int:bookingid>", methods=["GET"])
@app.route("/user/bookings/<int:bookingid>", methods=["GET"])
@login_required("user")
def user_booking_details(bookingid):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                b.bookingid,
                BIN_TO_UUID(b.carid) AS carid,
                b.pickup_date, b.return_date, b.rental_days,
                b.rental_type, b.car_amount, b.driver_amount,
                b.total_amount, b.booking_status,
                b.pickup_location, b.self_drive_license_no,
                b.late_days, b.late_penalty,
                c.carname, c.brand, c.model, c.registration_no,
                c.carimage, c.fueltype, c.transmission, c.seats,
                c.price_per_day, c.driver_charge,
                c.location AS car_location,
                u.username AS customer_name,
                u.useremail AS customer_email,
                u.userphone AS customer_phone,
                p.payment_status, p.razorpay_payment_id,
                rr.trip_status, rr.actual_pickup, rr.actual_return,
                b.created_at,
                BIN_TO_UUID(b.driverid) AS driverid,
                d.drivername AS driver_name,
                d.driverphone AS driver_phone,
                d.driveremail AS driver_email
            FROM bookings b
            JOIN cars c ON b.carid=c.carid
            JOIN users u ON b.userid=u.userid
            LEFT JOIN payments p ON b.bookingid=p.bookingid
            LEFT JOIN rental_records rr ON b.bookingid=rr.bookingid
            LEFT JOIN drivers d ON b.driverid=d.driverid
            WHERE b.bookingid=%s
              AND b.userid=UUID_TO_BIN(%s)
            """,
            (bookingid, get_user_uuid())
        )

        booking = cursor.fetchone()

        if not booking:
            return failure("Booking not found", 404)

        booking["carimage"] = image_url(booking["carimage"])

        return success("Booking details fetched", booking=booking)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 29. CANCEL BOOKING
# ==================================================

@app.route("/user/booking/cancel/<int:bookingid>", methods=["PUT"])
@app.route("/user/bookings/cancel/<int:bookingid>", methods=["PUT"])
@login_required("user")
def cancel_booking(bookingid):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        connection.start_transaction()

        cursor.execute(
            """
            SELECT b.booking_status, BIN_TO_UUID(b.driverid) AS driverid,
                   p.payment_status, rr.trip_status
            FROM bookings b
            LEFT JOIN payments p ON b.bookingid = p.bookingid
            LEFT JOIN rental_records rr ON b.bookingid = rr.bookingid
            WHERE b.bookingid = %s AND b.userid = UUID_TO_BIN(%s)
            FOR UPDATE
            """,
            (bookingid, get_user_uuid())
        )
        booking = cursor.fetchone()

        if not booking:
            connection.rollback()
            return failure("Booking not found", 404)

        if booking["booking_status"] in ("cancelled", "completed"):
            connection.rollback()
            return failure("This booking cannot be cancelled")

        if booking["trip_status"] in ("ongoing", "completed"):
            connection.rollback()
            return failure("This trip has already started and cannot be cancelled")

        if booking["payment_status"] == "success":
            connection.rollback()
            return failure(
                "This booking has already been paid. "
                "Please contact the administrator for cancellation."
            )

        cursor.execute(
            "UPDATE bookings SET booking_status = 'cancelled' WHERE bookingid = %s",
            (bookingid,)
        )

        # A cancelled trip must not keep a driver busy.
        release_driver_if_idle(cursor, booking["driverid"])

        connection.commit()

        return success("Booking cancelled successfully")

    except mysql.connector.Error as error:
        connection.rollback()
        return failure(str(error), 500)

    finally:
        cursor.close()
        connection.close()



# ==================================================
# 30. ADMIN DASHBOARD
# ==================================================

@app.route("/admin/dashboard", methods=["GET"])
@login_required("admin")
def admin_dashboard():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute("SELECT COUNT(*) AS total_cars FROM cars")
        total_cars = cursor.fetchone()["total_cars"]

        cursor.execute("SELECT COUNT(*) AS total_customers FROM users")
        total_customers = cursor.fetchone()["total_customers"]

        cursor.execute("SELECT COUNT(*) AS total_drivers FROM drivers")
        total_drivers = cursor.fetchone()["total_drivers"]

        cursor.execute("SELECT COUNT(*) AS total_bookings FROM bookings")
        total_bookings = cursor.fetchone()["total_bookings"]

        cursor.execute(
            """
            SELECT COUNT(*) AS confirmed_bookings
            FROM bookings WHERE booking_status='confirmed'
            """
        )
        confirmed_bookings = cursor.fetchone()["confirmed_bookings"]

        cursor.execute(
            """
            SELECT COALESCE(SUM(payment_amount), 0) AS successful_payments
            FROM payments WHERE payment_status='success'
            """
        )
        successful_payments = cursor.fetchone()["successful_payments"]

        return success(
            "Dashboard details fetched",
            total_cars=total_cars,
            total_customers=total_customers,
            total_drivers=total_drivers,
            total_bookings=total_bookings,
            confirmed_bookings=confirmed_bookings,
            successful_payments=float(successful_payments)
        )

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()



# ==================================================
# 31. ADMIN CUSTOMERS
# ==================================================

@app.route("/admin/customers", methods=["GET"])
@login_required("admin")
def admin_customers():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                BIN_TO_UUID(userid) AS customer_id,
                username AS name,
                useremail AS email,
                userphone AS phone,
                useraddress AS address,
                status,
                created_at,
                (SELECT COUNT(*) FROM bookings b
                  WHERE b.userid = users.userid) AS total_bookings
            FROM users
            ORDER BY created_at DESC
            """
        )

        customers = cursor.fetchall()

        return success(
            "Customers fetched successfully",
            customers=customers
        )

    except mysql.connector.Error as error:

        print("ADMIN CUSTOMERS ERROR:", error)

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()



# ==================================================
# 32. ADMIN ADD DRIVER
# ==================================================

@app.route("/admin/drivers/add", methods=["POST"])
@app.route("/admin/drivers", methods=["POST"])
@login_required("admin")
def add_driver():

    data = get_data()

    name = data.get("name")
    email = data.get("email")
    phone = data.get("phone")
    address = data.get("address")
    password = data.get("password")
    license_no = data.get("license_no")
    experience = data.get("experience", 0)

    if not all([name, email, password, license_no]):
        return failure("Please enter all required driver details")

    if not valid_email(email):
        return failure("Enter a valid email address")

    try:

        experience = int(experience)

        if experience < 0:
            return failure("Experience cannot be negative")

    except ValueError:

        return failure("Invalid experience value")

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        for role, config in ROLE_TABLES.items():

            cursor.execute(
                f"SELECT {config['id_column']} FROM {config['table']} "
                f"WHERE {config['email_column']}=%s",
                (email,)
            )

            if cursor.fetchone():
                return failure("Email already registered")

            if phone:

                cursor.execute(
                    f"SELECT {config['id_column']} FROM {config['table']} "
                    f"WHERE {config['phone_column']}=%s",
                    (phone,)
                )

                if cursor.fetchone():
                    return failure("Phone number already registered")

        cursor.execute(
            "SELECT driverid FROM drivers WHERE license_no=%s",
            (license_no,)
        )

        if cursor.fetchone():
            return failure("License number already registered")

        driverid = str(uuid.uuid4())

        hashed_password = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

        cursor.execute(
            """
            INSERT INTO drivers
            (
                driverid, drivername, driveremail,
                driverphone, driveraddress, driverpassword,
                license_no, experience, status, availability
            )
            VALUES
            (
                UUID_TO_BIN(%s),
                %s, %s, %s, %s, %s,
                %s, %s, 'active', 'available'
            )
            """,
            (
                driverid, name, email, phone, address,
                hashed_password, license_no, experience
            )
        )

        connection.commit()

        return success("Driver added successfully", driverid=driverid)

    except mysql.connector.Error as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 33. ADMIN VIEW DRIVERS
# ==================================================

@app.route("/admin/drivers", methods=["GET"])
@login_required("admin")
def admin_get_drivers():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                BIN_TO_UUID(driverid) AS driverid,
                drivername, driveremail, driverphone,
                license_no, experience, availability, status
            FROM drivers
            ORDER BY drivername
            """
        )

        drivers = cursor.fetchall()

        return success("Drivers fetched successfully", drivers=drivers)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 34. ADMIN UPDATE DRIVER
# ==================================================

@app.route("/admin/drivers/<driverid>", methods=["PUT"])
@login_required("admin")
def update_driver(driverid):

    data = get_data()

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT license_no, experience, availability
            FROM drivers
            WHERE driverid=UUID_TO_BIN(%s)
            """,
            (driverid,)
        )

        driver = cursor.fetchone()

        if not driver:
            return failure("Driver not found", 404)

        license_no = data.get("license_no", driver["license_no"])
        experience = data.get("experience", driver["experience"])
        availability = data.get("availability", driver["availability"])

        try:

            experience = int(experience)

            if experience < 0:
                return failure("Experience cannot be negative")

        except ValueError:

            return failure("Invalid experience value")

        if availability not in ["available", "assigned", "inactive"]:
            return failure("Invalid driver availability")

        cursor.execute(
            """
            UPDATE drivers
            SET license_no=%s, experience=%s, availability=%s
            WHERE driverid=UUID_TO_BIN(%s)
            """,
            (license_no, experience, availability, driverid)
        )

        connection.commit()

        return success("Driver updated successfully")

    except mysql.connector.Error as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()




# ==================================================
# 35. ADMIN BOOKINGS
# ==================================================

@app.route("/admin/bookings", methods=["GET"])
@login_required("admin")
def admin_bookings():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                b.bookingid,

                u.username AS customer_name,
                u.useremail AS customer_email,
                u.userphone AS customer_phone,

                c.carname,
                c.brand,
                c.is_deleted AS car_deleted,

                b.pickup_date,
                b.return_date,
                b.rental_days,

                b.rental_type,
                b.car_amount,
                b.driver_amount,
                b.total_amount,
                b.booking_status,
                b.pickup_location,
                b.self_drive_license_no,
                b.late_days,
                b.late_penalty,

                d.drivername AS driver_name,
                d.driveremail AS driver_email,

                p.payment_status,

                b.created_at

            FROM bookings b

            JOIN users u
                ON b.userid = u.userid

            LEFT JOIN cars c
                ON b.carid = c.carid

            LEFT JOIN drivers d
                ON b.driverid = d.driverid

            LEFT JOIN payments p
                ON b.bookingid = p.bookingid

            ORDER BY b.created_at DESC
            """
        )

        bookings = cursor.fetchall()

        return success(
            "Bookings fetched successfully",
            bookings=bookings
        )

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()



# ==================================================
# 36. ADMIN ASSIGN DRIVER
# ==================================================

@app.route("/admin/booking/<int:bookingid>/assign-driver", methods=["PUT"])
@app.route("/admin/bookings/assign-driver", methods=["PUT"])
@login_required("admin")
def assign_driver(bookingid=None):

    data = get_data()

    if not bookingid:
        bookingid = data.get("bookingid")

    driverid = data.get("driverid")

    if not bookingid or not driverid:
        return failure("Booking ID and driver ID are required")

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        connection.start_transaction()

        # ------------------------------------------
        # 1. GET BOOKING DETAILS
        # ------------------------------------------

        cursor.execute(
            """
            SELECT
                bookingid,
                rental_type,
                booking_status,
                pickup_date,
                return_date,
                BIN_TO_UUID(driverid) AS driverid
            FROM bookings
            WHERE bookingid = %s
            FOR UPDATE
            """,
            (bookingid,)
        )

        booking = cursor.fetchone()

        if not booking:
            connection.rollback()
            return failure("Booking not found", 404)

        if booking["rental_type"] != "with_driver":
            connection.rollback()
            return failure("This booking does not require a driver")

        if booking["booking_status"] not in ("pending", "confirmed"):
            connection.rollback()
            return failure("Driver cannot be assigned to this booking")

        if booking["driverid"] == driverid:
            connection.rollback()
            return failure("This driver is already assigned to this booking")

        # ------------------------------------------
        # 2. LOCK AND CHECK DRIVER
        # ------------------------------------------

        cursor.execute(
            """
            SELECT
                drivername,
                availability,
                status
            FROM drivers
            WHERE driverid = UUID_TO_BIN(%s)
            FOR UPDATE
            """,
            (driverid,)
        )

        driver = cursor.fetchone()

        if not driver:
            connection.rollback()
            return failure("Driver not found", 404)

        if str(driver["status"]).lower() != "active":
            connection.rollback()
            return failure("This driver account is not active")

        # ------------------------------------------
        # 3. CHECK UNFINISHED TRIPS
        # ------------------------------------------

        cursor.execute(
            """
            SELECT
                b.bookingid,
                rr.trip_status
            FROM bookings b
            LEFT JOIN rental_records rr
                ON rr.bookingid = b.bookingid
            WHERE b.driverid = UUID_TO_BIN(%s)
              AND b.bookingid <> %s
              AND b.booking_status IN ('pending', 'confirmed')
              AND (
                    rr.trip_status IS NULL
                    OR rr.trip_status <> 'completed'
                  )
            LIMIT 1
            FOR UPDATE
            """,
            (driverid, bookingid)
        )

        unfinished = cursor.fetchone()

        if unfinished:
            connection.rollback()
            return failure(
                f"{driver['drivername']} already has an unfinished trip "
                f"(Booking #{unfinished['bookingid']}). "
                "Complete that trip before assigning another car."
            )

        # ------------------------------------------
        # 4. CHECK OVERLAPPING BOOKING DATES
        # ------------------------------------------

        cursor.execute(
            """
            SELECT bookingid
            FROM bookings
            WHERE driverid = UUID_TO_BIN(%s)
              AND bookingid <> %s
              AND rental_type = 'with_driver'
              AND booking_status IN ('pending', 'confirmed')
              AND pickup_date < %s
              AND return_date > %s
            LIMIT 1
            FOR UPDATE
            """,
            (
                driverid,
                bookingid,
                booking["return_date"],
                booking["pickup_date"]
            )
        )

        overlapping = cursor.fetchone()

        if overlapping:
            connection.rollback()
            return failure(
                f"{driver['drivername']} already has another booking "
                f"(Booking #{overlapping['bookingid']}) during these dates."
            )

        # ------------------------------------------
        # 5. CHECK DRIVER AVAILABILITY
        # ------------------------------------------

        if str(driver["availability"]).lower() != "available":
            connection.rollback()
            return failure(
                f"{driver['drivername']} is currently unavailable."
            )

        # ------------------------------------------
        # 6. ASSIGN DRIVER
        # ------------------------------------------

        old_driver = booking["driverid"]

        cursor.execute(
            """
            UPDATE bookings
            SET driverid = UUID_TO_BIN(%s)
            WHERE bookingid = %s
            """,
            (driverid, bookingid)
        )

        cursor.execute(
            """
            UPDATE drivers
            SET availability = 'assigned'
            WHERE driverid = UUID_TO_BIN(%s)
            """,
            (driverid,)
        )

        # ------------------------------------------
        # 7. RELEASE PREVIOUS DRIVER IF REPLACED
        # ------------------------------------------

        if old_driver:
            release_driver_if_idle(cursor, old_driver)

        connection.commit()

        return success(
            f"{driver['drivername']} assigned successfully."
        )

    except Exception as error:
        connection.rollback()
        print("ASSIGN DRIVER ERROR:", str(error))
        return failure("Unable to assign driver: " + str(error), 500)

    finally:
        cursor.close()
        connection.close()


# ==================================================
# 36A. ADMIN CANCEL ASSIGNED DRIVER
# ==================================================

@app.route(
    "/admin/booking/<int:bookingid>/cancel-driver",
    methods=["PUT"]
)
@login_required("admin")
def cancel_assigned_driver(bookingid):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        connection.start_transaction()

        # 1. Get booking details
        cursor.execute(
            """
            SELECT
                b.bookingid,
                b.rental_type,
                b.booking_status,
                BIN_TO_UUID(b.driverid) AS driverid,
                rr.trip_status
            FROM bookings b
            LEFT JOIN rental_records rr
                ON rr.bookingid = b.bookingid
            WHERE b.bookingid = %s
            FOR UPDATE
            """,
            (bookingid,)
        )

        booking = cursor.fetchone()

        if not booking:
            connection.rollback()
            return failure("Booking not found", 404)

        # 2. Validate booking
        if booking["rental_type"] != "with_driver":
            connection.rollback()
            return failure("This booking does not require a driver")

        if booking["booking_status"] not in ("pending", "confirmed"):
            connection.rollback()
            return failure("Driver cannot be removed from this booking")

        if not booking["driverid"]:
            connection.rollback()
            return failure("No driver is currently assigned")

        if booking["trip_status"] == "ongoing":
            connection.rollback()
            return failure(
                "Cannot remove the driver because the trip is ongoing."
            )

        # 3. Store the previous driver ID
        old_driver = booking["driverid"]

        # 4. Remove only the driver assignment
        cursor.execute(
            """
            UPDATE bookings
            SET driverid = NULL
            WHERE bookingid = %s
            """,
            (bookingid,)
        )

        # 5. Release driver only if they have no other
        # unfinished bookings
        release_driver_if_idle(cursor, old_driver)

        connection.commit()

        return success(
            "Driver removed successfully. "
            "Customer booking remains unchanged."
        )

    except Exception as error:
        connection.rollback()
        print("CANCEL DRIVER ERROR:", str(error))

        return failure(
            "Unable to remove driver: " + str(error),
            500
        )

    finally:
        cursor.close()
        connection.close()


# ==================================================
# 37. ADMIN PAYMENTS
# ==================================================

@app.route("/admin/payments", methods=["GET"])
@login_required("admin")
def admin_payments():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                p.paymentid, p.bookingid,
                p.razorpay_order_id, p.razorpay_payment_id,
                p.payment_amount, p.payment_status, p.payment_date,
                u.username, u.useremail, c.carname
            FROM payments p
            JOIN bookings b ON p.bookingid=b.bookingid
            JOIN users u ON b.userid=u.userid
            JOIN cars c ON b.carid=c.carid
            ORDER BY p.payment_date DESC
            """
        )

        payments = cursor.fetchall()

        return success("Payments fetched successfully", payments=payments)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()



# ==================================================
# 38. DRIVER PROFILE - VIEW AND UPDATE
# ==================================================

@app.route("/driver/profile", methods=["GET"])
@login_required("driver")
def driver_profile():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                BIN_TO_UUID(driverid) AS driverid,
                drivername,
                driveremail,
                driverphone,
                driveraddress,
                license_no,
                experience,
                availability,
                status
            FROM drivers
            WHERE driverid=UUID_TO_BIN(%s)
            """,
            (get_user_uuid(),)
        )

        driver = cursor.fetchone()

        if not driver:
            return failure("Driver profile not found", 404)

        return success(
            "Driver profile fetched successfully",
            driver=driver
        )

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 38A. DRIVER UPDATE OWN PROFILE
# ==================================================

@app.route("/driver/profile", methods=["PUT"])
@login_required("driver")
def update_driver_profile():

    data = get_data()

    drivername = (data.get("drivername") or "").strip()
    driveremail = (data.get("driveremail") or "").strip()
    driverphone = (data.get("driverphone") or "").strip()
    driveraddress = (data.get("driveraddress") or "").strip()
    license_no = (data.get("license_no") or "").strip()

    experience = data.get("experience")

    # Validate required fields
    if not all([
        drivername,
        driveremail,
        driverphone,
        driveraddress,
        license_no
    ]):
        return failure("Please fill in all required fields")

    # Validate email
    if not valid_email(driveremail):
        return failure("Please enter a valid email address")

    # Validate experience
    try:
        experience = int(experience)

        if experience < 0:
            return failure("Experience cannot be negative")

    except (ValueError, TypeError):
        return failure("Please enter a valid driving experience")

    current_driver_id = get_user_uuid()

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        # Check whether the current driver exists
        cursor.execute(
            """
            SELECT driverid
            FROM drivers
            WHERE driverid=UUID_TO_BIN(%s)
            """,
            (current_driver_id,)
        )

        driver = cursor.fetchone()

        if not driver:
            return failure("Driver profile not found", 404)

        # Check email and phone against all account types.
        # Exclude the currently logged-in driver from duplicate checks.

        for role, config in ROLE_TABLES.items():

            table = config["table"]
            id_column = config["id_column"]
            email_column = config["email_column"]
            phone_column = config["phone_column"]

            if role == "driver":

                cursor.execute(
                    f"""
                    SELECT {id_column}
                    FROM {table}
                    WHERE {email_column}=%s
                    AND {id_column} != UUID_TO_BIN(%s)
                    """,
                    (driveremail, current_driver_id)
                )

            else:

                cursor.execute(
                    f"""
                    SELECT {id_column}
                    FROM {table}
                    WHERE {email_column}=%s
                    """,
                    (driveremail,)
                )

            if cursor.fetchone():
                return failure("Email already registered with another account")

            if role == "driver":

                cursor.execute(
                    f"""
                    SELECT {id_column}
                    FROM {table}
                    WHERE {phone_column}=%s
                    AND {id_column} != UUID_TO_BIN(%s)
                    """,
                    (driverphone, current_driver_id)
                )

            else:

                cursor.execute(
                    f"""
                    SELECT {id_column}
                    FROM {table}
                    WHERE {phone_column}=%s
                    """,
                    (driverphone,)
                )

            if cursor.fetchone():
                return failure("Phone number already registered with another account")

        # Check license number against other drivers
        cursor.execute(
            """
            SELECT driverid
            FROM drivers
            WHERE license_no=%s
            AND driverid != UUID_TO_BIN(%s)
            """,
            (license_no, current_driver_id)
        )

        if cursor.fetchone():
            return failure("License number already registered")

        # Update driver details
        cursor.execute(
            """
            UPDATE drivers
            SET
                drivername=%s,
                driveremail=%s,
                driverphone=%s,
                driveraddress=%s,
                license_no=%s,
                experience=%s
            WHERE driverid=UUID_TO_BIN(%s)
            """,
            (
                drivername,
                driveremail,
                driverphone,
                driveraddress,
                license_no,
                experience,
                current_driver_id
            )
        )

        connection.commit()

        # Update logged-in session details
        session["user"]["name"] = drivername
        session["user"]["email"] = driveremail
        session.modified = True

        # Fetch updated profile
        cursor.execute(
            """
            SELECT
                BIN_TO_UUID(driverid) AS driverid,
                drivername,
                driveremail,
                driverphone,
                driveraddress,
                license_no,
                experience,
                availability,
                status
            FROM drivers
            WHERE driverid=UUID_TO_BIN(%s)
            """,
            (current_driver_id,)
        )

        updated_driver = cursor.fetchone()

        return success(
            "Driver profile updated successfully",
            driver=updated_driver
        )

    except mysql.connector.Error as error:

        connection.rollback()

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()



# ==================================================
# 39. DRIVER ASSIGNED BOOKINGS
# ==================================================

@app.route("/driver/bookings", methods=["GET"])
@login_required("driver")
def driver_bookings():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                b.bookingid,
                BIN_TO_UUID(b.carid) AS carid,
                c.carname, c.brand, c.model, c.registration_no,
                u.username AS customer_name,
                u.userphone AS customer_phone,
                u.useremail AS customer_email,
                b.pickup_date, b.return_date, b.rental_days,
                b.rental_type, b.total_amount, b.booking_status,
                rr.trip_status, rr.actual_pickup,
                rr.actual_return, rr.remarks
            FROM bookings b
            JOIN drivers d ON b.driverid=d.driverid
            JOIN users u ON b.userid=u.userid
            JOIN cars c ON b.carid=c.carid
            LEFT JOIN rental_records rr ON b.bookingid=rr.bookingid
            WHERE d.driverid=UUID_TO_BIN(%s)
            ORDER BY b.pickup_date DESC
            """,
            (get_user_uuid(),)
        )

        bookings = cursor.fetchall()

        return success("Assigned bookings fetched", bookings=bookings)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 40. DRIVER UPDATE TRIP STATUS
# ==================================================

@app.route("/driver/booking/<int:bookingid>/status", methods=["PUT"])
@app.route("/driver/trip/update/<int:bookingid>", methods=["PUT"])
@login_required("driver")
def update_trip_status(bookingid):

    data = get_data()
    trip_status = data.get("trip_status")
    remarks = data.get("remarks")

    if trip_status not in ("ongoing", "completed"):
        return failure("Invalid trip status")

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        driverid = get_user_uuid()
        connection.start_transaction()

        cursor.execute(
            """
            SELECT b.bookingid, b.booking_status, b.rental_type,
                   b.return_date, c.price_per_day, c.driver_charge,
                   rr.trip_status
            FROM bookings b
            JOIN cars c ON c.carid = b.carid
            JOIN rental_records rr ON b.bookingid = rr.bookingid
            WHERE b.bookingid = %s AND b.driverid = UUID_TO_BIN(%s)
            FOR UPDATE
            """,
            (bookingid, driverid)
        )
        booking = cursor.fetchone()

        if not booking:
            connection.rollback()
            return failure("Assigned booking not found", 404)

        if booking["rental_type"] != "with_driver":
            connection.rollback()
            return failure("Drivers can only update With Driver bookings.")

        if booking["booking_status"] != "confirmed":
            connection.rollback()
            return failure("Only confirmed bookings can be updated.")

        current_status = booking["trip_status"]

        if trip_status == "ongoing":
            if current_status != "not_started":
                connection.rollback()
                return failure("This trip has already been started or completed.")

            cursor.execute(
                """
                UPDATE rental_records
                SET trip_status = 'ongoing', actual_pickup = %s, remarks = %s
                WHERE bookingid = %s
                """,
                (now_ist(), remarks, bookingid)
            )
            connection.commit()
            return success("Trip started successfully.")

        if current_status != "ongoing":
            connection.rollback()
            return failure("Only ongoing trips can be completed.")

        actual_return, late_days, late_penalty = finish_booking(
            cursor, bookingid, booking["return_date"], "with_driver",
            booking["price_per_day"], booking["driver_charge"], remarks
        )

        # The driver becomes free only now that the trip is completed.
        release_driver_if_idle(cursor, driverid)

        connection.commit()

        message = "Trip completed successfully."
        if late_penalty > 0:
            message += f" Late return penalty: Rs. {late_penalty:.2f} ({late_days} day(s))."

        return success(message, late_days=late_days, late_penalty=late_penalty)

    except mysql.connector.Error as error:
        connection.rollback()
        print("DRIVER TRIP STATUS ERROR:", error)
        return failure(str(error), 500)

    finally:
        cursor.close()
        connection.close()



# ==================================================
# 41. USER RENTAL RECORD
# ==================================================

@app.route("/user/rental-record/<int:bookingid>", methods=["GET"])
@login_required("user")
def user_rental_record(bookingid):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT
                rr.recordid, rr.bookingid,
                rr.actual_pickup, rr.actual_return,
                rr.trip_status, rr.remarks
            FROM rental_records rr
            JOIN bookings b ON rr.bookingid=b.bookingid
            WHERE rr.bookingid=%s
              AND b.userid=UUID_TO_BIN(%s)
            """,
            (bookingid, get_user_uuid())
        )

        record = cursor.fetchone()

        if not record:
            return failure("Rental record not found", 404)

        return success("Rental record fetched", record=record)

    except mysql.connector.Error as error:

        return failure(str(error), 500)

    finally:

        cursor.close()
        connection.close()


# ==================================================
# 42. DOWNLOAD INVOICE (structured PDF)
# ==================================================

def fmt_ist(value, with_time=True):
    if not value:
        return "-"
    if isinstance(value, str):
        value = parse_booking_datetime(value) or value
        if isinstance(value, str):
            return value
    return value.strftime("%d %b %Y, %I:%M %p" if with_time else "%d %b %Y")


def fmt_money(value):
    return f"Rs. {float(value or 0):,.2f}"


@app.route("/user/invoice/<int:bookingid>", methods=["GET"])
@login_required("user")
def download_invoice(bookingid):

    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import (
        Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
    )

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT
                b.bookingid, b.pickup_date, b.return_date, b.rental_days,
                b.rental_type, b.car_amount, b.driver_amount, b.total_amount,
                b.late_days, b.late_penalty, b.pickup_location,
                b.self_drive_license_no, b.booking_status, b.created_at,
                c.carname, c.brand, c.model, c.registration_no,
                c.price_per_day, c.driver_charge,
                u.username, u.useremail, u.userphone, u.useraddress,
                d.drivername, d.driverphone,
                p.payment_status, p.razorpay_order_id,
                p.razorpay_payment_id, p.payment_date, p.payment_amount,
                rr.actual_return
            FROM bookings b
            JOIN cars c ON b.carid = c.carid
            JOIN users u ON b.userid = u.userid
            LEFT JOIN drivers d ON b.driverid = d.driverid
            LEFT JOIN payments p ON b.bookingid = p.bookingid
            LEFT JOIN rental_records rr ON b.bookingid = rr.bookingid
            WHERE b.bookingid = %s AND b.userid = UUID_TO_BIN(%s)
            """,
            (bookingid, get_user_uuid())
        )
        booking = cursor.fetchone()

        if not booking:
            return failure("Booking not found", 404)

        if booking["payment_status"] != "success":
            return failure("Invoice is available after successful payment")

        styles = getSampleStyleSheet()
        brand = colors.HexColor("#3674A5")
        light = colors.HexColor("#EEF3F8")
        grid = colors.HexColor("#C9D3DE")

        title_style = ParagraphStyle(
            "Title", parent=styles["Title"], textColor=colors.white,
            alignment=0, fontSize=22, leading=26
        )
        small_white = ParagraphStyle(
            "SmallWhite", parent=styles["Normal"], textColor=colors.white,
            alignment=2, fontSize=9, leading=12
        )
        heading = ParagraphStyle(
            "Heading", parent=styles["Heading3"], textColor=brand,
            fontSize=11, spaceBefore=6, spaceAfter=3
        )
        normal = ParagraphStyle("N", parent=styles["Normal"], fontSize=9, leading=12)
        bold = ParagraphStyle("B", parent=normal, fontName="Helvetica-Bold")
        note = ParagraphStyle("Note", parent=normal, fontSize=8, textColor=colors.HexColor("#555555"))

        def P(text, style=normal):
            return Paragraph(str(text).replace("&", "&amp;"), style)

        def key_value_table(rows, widths):
            table = Table(
                [[P(k, bold), P(v)] for k, v in rows], colWidths=widths
            )
            table.setStyle(TableStyle([
                ("GRID", (0, 0), (-1, -1), 0.5, grid),
                ("BACKGROUND", (0, 0), (0, -1), light),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 3.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
            ]))
            return table

        late_penalty = float(booking["late_penalty"] or 0)
        grand_total = float(booking["total_amount"]) + late_penalty
        car_title = " ".join(
            str(x) for x in (booking["brand"], booking["carname"], booking["model"]) if x
        )
        rental_label = "With Driver" if booking["rental_type"] == "with_driver" else "Self-Drive"

        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm,
            topMargin=10 * mm, bottomMargin=10 * mm,
            title=f"DriveEasy Invoice #{bookingid}", author="DriveEasy"
        )
        usable = A4[0] - 30 * mm
        story = []

        # ----- header band -----
        header = Table(
            [[P("DRIVEEASY", title_style),
              P("PAYMENT INVOICE<br/>Car Rental Services", small_white)]],
            colWidths=[usable * 0.55, usable * 0.45]
        )
        header.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), brand),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("TOPPADDING", (0, 0), (-1, -1), 10),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ]))
        story += [header, Spacer(1, 8)]

        # ----- invoice meta + customer side by side -----
        meta = key_value_table([
            ("Invoice No.", f"DE-INV-{bookingid:06d}"),
            ("Booking ID", f"#{bookingid}"),
            ("Invoice Date", fmt_ist(booking["payment_date"] or now_ist())),
            ("Booking Status", str(booking["booking_status"]).title()),
        ], [usable * 0.17, usable * 0.31])

        customer = key_value_table([
            ("Billed To", booking["username"]),
            ("Email", booking["useremail"]),
            ("Phone", booking["userphone"] or "-"),
            ("Address", booking["useraddress"] or "-"),
        ], [usable * 0.14, usable * 0.34])

        top = Table([[meta, customer]], colWidths=[usable * 0.5, usable * 0.5])
        top.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"),
                                 ("LEFTPADDING", (0, 0), (-1, -1), 0),
                                 ("RIGHTPADDING", (0, 0), (-1, -1), 4)]))
        story += [top]

        # ----- booking details -----
        story.append(Paragraph("Booking Details", heading))

        details = [
            ("Car", car_title),
            ("Registration No.", booking["registration_no"]),
            ("Rental Type", rental_label),
            ("Pickup Location", booking["pickup_location"]),
            ("Pickup (IST)", fmt_ist(booking["pickup_date"])),
            ("Return (IST)", fmt_ist(booking["return_date"])),
            ("Duration", f"{booking['rental_days']} day(s)"),
        ]
        if booking["rental_type"] == "self_drive":
            details.append(("Driving License No.", booking["self_drive_license_no"] or "-"))
        elif booking["drivername"]:
            details.append(("Driver", f"{booking['drivername']} ({booking['driverphone'] or '-'})"))
        else:
            details.append(("Driver", "To be assigned"))
        if booking["actual_return"]:
            details.append(("Actual Return (IST)", fmt_ist(booking["actual_return"])))

        story.append(key_value_table(details, [usable * 0.28, usable * 0.72]))

        # ----- charges -----
        story.append(Paragraph("Charges", heading))

        days = int(booking["rental_days"] or 1)
        rows = [[P("Description", bold), P("Days", bold), P("Rate / day", bold), P("Amount", bold)]]
        rows.append([
            P("Car rental - " + car_title), P(days),
            P(fmt_money(booking["price_per_day"])), P(fmt_money(booking["car_amount"]))
        ])
        if booking["rental_type"] == "with_driver":
            rows.append([
                P("Driver charges"), P(days),
                P(fmt_money(booking["driver_charge"])), P(fmt_money(booking["driver_amount"]))
            ])
        rows.append([P("Rental total (paid)", bold), "", "", P(fmt_money(booking["total_amount"]), bold)])

        if late_penalty > 0:
            rows.append([
                P(f"Late return penalty ({booking['late_days']} day(s) x {LATE_PENALTY_MULTIPLIER:g} rate)"),
                P(booking["late_days"]), "", P(fmt_money(late_penalty))
            ])
        else:
            rows.append([P("Late return penalty"), "", "", P("Rs. 0.00 (returned on time / not applicable)")])

        rows.append([P("GRAND TOTAL", bold), "", "", P(fmt_money(grand_total), bold)])

        charges = Table(rows, colWidths=[usable * 0.46, usable * 0.1, usable * 0.2, usable * 0.24])
        last = len(rows) - 1
        charges.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, grid),
            ("BACKGROUND", (0, 0), (-1, 0), light),
            ("BACKGROUND", (0, last), (-1, last), light),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 3.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
            ("SPAN", (0, last), (2, last)),
        ]))
        story.append(charges)

        # ----- payment -----
        story.append(Paragraph("Payment Information", heading))
        story.append(key_value_table([
            ("Payment Status", str(booking["payment_status"]).title()),
            ("Amount Paid", fmt_money(booking["payment_amount"] or booking["total_amount"])),
            ("Payment Mode", "Online (Razorpay)"),
            ("Order ID", booking["razorpay_order_id"] or "-"),
            ("Payment ID", booking["razorpay_payment_id"] or "-"),
            ("Payment Date (IST)", fmt_ist(booking["payment_date"])),
        ], [usable * 0.28, usable * 0.72]))

        story += [
            Spacer(1, 10),
            Paragraph(
                "Notes: All times are Indian Standard Time (IST). A late-return penalty applies only "
                "if the car is returned after the booked return time; on-time returns carry no penalty. "
                "Any penalty is payable to DriveEasy at the time of return.", note
            ),
            Spacer(1, 12),
            Paragraph("<b>Thank you for choosing DriveEasy!</b>", normal),
            Paragraph(f"Generated on {fmt_ist(now_ist())} IST - this is a computer-generated invoice.", note),
        ]

        doc.build(story)
        buffer.seek(0)

        return send_file(
            buffer, as_attachment=True,
            download_name=f"DriveEasy_Invoice_{bookingid}.pdf",
            mimetype="application/pdf"
        )

    except mysql.connector.Error as error:
        return failure(str(error), 500)

    finally:
        cursor.close()
        connection.close()


# ==================================================
# 43. USER PROFILE (name, phone, address)
# ==================================================

@app.route("/user/profile", methods=["GET"])
@login_required("user")
def user_profile():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT username AS name, useremail AS email,
                   userphone AS phone, useraddress AS address
            FROM users WHERE userid = UUID_TO_BIN(%s)
            """,
            (get_user_uuid(),)
        )
        profile = cursor.fetchone()

        if not profile:
            return failure("User not found", 404)

        return success("Profile fetched", profile=profile)

    finally:
        cursor.close()
        connection.close()


@app.route("/user/profile", methods=["PUT"])
@login_required("user")
def update_user_profile():

    data = get_data()
    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    address = (data.get("address") or "").strip()

    if not name or len(name) > 50:
        return failure("Please enter a valid name (up to 50 characters)")

    if phone and (not phone.isdigit() or not 10 <= len(phone) <= 15):
        return failure("Phone number must contain 10 to 15 digits")

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        userid = get_user_uuid()

        if phone:
            for config in ROLE_TABLES.values():
                cursor.execute(
                    f"SELECT {config['id_column']} AS id FROM {config['table']} "
                    f"WHERE {config['phone_column']} = %s",
                    (phone,)
                )
                other = cursor.fetchone()
                if other and not (
                    config["table"] == "users" and other["id"] == uuid.UUID(userid).bytes
                ):
                    return failure("Phone number already registered")

        cursor.execute(
            """
            UPDATE users
            SET username = %s, userphone = %s, useraddress = %s
            WHERE userid = UUID_TO_BIN(%s)
            """,
            (name, phone or None, address or None, userid)
        )
        connection.commit()

        user = session.get("user") or {}
        user["name"] = name
        session["user"] = user

        return success("Profile updated successfully", name=name, phone=phone, address=address)

    except mysql.connector.Error as error:
        connection.rollback()
        return failure(str(error), 500)

    finally:
        cursor.close()
        connection.close()


# ==================================================
# 43A. ADMIN - ONE CUSTOMER WITH FULL BOOKING DETAILS
# (car details stay visible even when the car was deleted)
# ==================================================

@app.route("/admin/customers/<customerid>", methods=["GET"])
@app.route("/admin/customers/<customerid>/bookings", methods=["GET"])
@login_required("admin")
def admin_customer_details(customerid):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT BIN_TO_UUID(userid) AS customer_id,
                   username AS name, useremail AS email,
                   userphone AS phone, useraddress AS address,
                   status, created_at
            FROM users WHERE userid = UUID_TO_BIN(%s)
            """,
            (customerid,)
        )
        customer = cursor.fetchone()

        if not customer:
            return failure("Customer not found", 404)

        cursor.execute(
            """
            SELECT
                b.bookingid, b.pickup_date, b.return_date, b.rental_days,
                b.rental_type, b.car_amount, b.driver_amount, b.total_amount,
                b.late_days, b.late_penalty, b.booking_status,
                b.pickup_location, b.self_drive_license_no, b.created_at,
                c.carname, c.brand, c.model, c.registration_no,
                c.is_deleted AS car_deleted,
                d.drivername AS driver_name,
                p.payment_status
            FROM bookings b
            LEFT JOIN cars c ON b.carid = c.carid
            LEFT JOIN drivers d ON b.driverid = d.driverid
            LEFT JOIN payments p ON b.bookingid = p.bookingid
            WHERE b.userid = UUID_TO_BIN(%s)
            ORDER BY b.created_at DESC
            """,
            (customerid,)
        )

        return success(
            "Customer details fetched",
            customer=customer,
            bookings=cursor.fetchall()
        )

    except mysql.connector.Error as error:
        return failure(str(error), 500)

    finally:
        cursor.close()
        connection.close()



# ==================================================
# 44. RUN APPLICATION
# ==================================================

if __name__ == "__main__":

    app.run()
