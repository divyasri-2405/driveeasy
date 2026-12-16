# DriveEasy — AWS backend + Vercel frontend deployment

## Updated features in this package
- Self-drive bookings require the customer's driving licence number.
- The customer (not the driver or admin) confirms trip completion.
- A customer can create at most two non-cancelled bookings for each pickup calendar month.
- A booking is accepted only when its pickup location exactly matches the car's registered service location.
- Late returns record a penalty: one car-rental day rate for each started 24-hour period after the scheduled return.
- Driver assignment checks both the driver's availability flag and active bookings.
- Driver profile editing is available through the driver profile page/API.
- Admin registration no longer asks for an admin registration code.
- Deleting a car is a soft delete (`availability='unavailable'`); booking/payment/rental records remain in the database as proof.
- DriveEasy logo and browser favicon use the project SVG logo.

## Important database migration
Back up your MySQL database first. For an existing database, run `database/migration_features.sql` once in MySQL Workbench or the MySQL CLI. It adds car location, booking pickup location, self-drive licence, and late penalty fields, and removes the old admin registration-code column/table.

For a brand-new database, run `database/schema.sql`. Then verify `cars.location` and the new `bookings` columns exist. Existing cars receive the default location `Vijayawada`; edit each car in Admin → Cars and set its actual service location before accepting bookings.

## Local development
1. Install Python 3.11+ and MySQL 8.
2. Create a virtual environment and install backend dependencies: `pip install -r requirements.txt`.
3. Copy `.env.example` to `.env` and fill in your MySQL, SMTP, Razorpay and secret values.
4. Run the SQL schema/migration.
5. Start Flask with `python app.py` (or the configured Flask entry point).
6. In `frontend/`, run `npm install`, create `.env` with `VITE_API_URL=http://localhost:5000`, then `npm run dev`.

## AWS backend
Recommended beginner-friendly setup:
1. Create an AWS RDS MySQL database. Restrict its security group to the backend EC2 security group only; do not expose MySQL to `0.0.0.0/0`.
2. Create an EC2 Linux instance and allow inbound HTTPS (443) and SSH only from your IP. Put Nginx in front of Flask/Gunicorn.
3. Upload the backend source (the project root, excluding `frontend`, `.env`, virtual environments and caches) to EC2.
4. Create a Python virtual environment on EC2, install `requirements.txt`, and run the app with Gunicorn, for example: `gunicorn --workers 2 --bind 127.0.0.1:5000 app:app`.
5. Configure Nginx + an SSL certificate (for example, Let's Encrypt) to proxy HTTPS traffic to `127.0.0.1:5000`.
6. Set environment variables on EC2 (prefer AWS Systems Manager Parameter Store or Secrets Manager): `FLASK_SECRET_KEY`, `TOKEN_SECRET_KEY`, `DB_HOST` (RDS endpoint), `DB_PORT=3306`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `FRONTEND_ORIGINS`, `FRONTEND_BASE_URL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and SMTP variables.
7. Set `FRONTEND_ORIGINS` to your exact Vercel production URL (and preview URLs only if required). Set `SESSION_COOKIE_SECURE=true` and `SESSION_COOKIE_SAMESITE=None` when frontend and API are on separate HTTPS sites.
8. For production car image storage, use a private S3 bucket and serve images through controlled URLs/CDN. The current upload handler stores files on local disk; local EC2 storage is not automatically durable if the instance is replaced.

## Vercel frontend
1. Import the Git repository into Vercel.
2. Set the project Root Directory to `frontend`.
3. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
4. Add environment variable `VITE_API_URL=https://YOUR-API-DOMAIN` (no trailing slash).
5. Deploy. Copy the Vercel domain and add it to backend `FRONTEND_ORIGINS` and `FRONTEND_BASE_URL`, then restart/redeploy the backend.
6. Test registration/OTP, login, booking, payment, file uploads, cookies and logout from the deployed Vercel domain.

## Security before production
- The original uploaded archive contained live-looking Razorpay test credentials and a Flask secret. They have been removed from this updated archive. Rotate/revoke those credentials in the provider dashboards before deploying; do not reuse them.
- Never commit `.env`, database passwords, Razorpay secrets, SMTP app passwords or private keys.
- Use a strong random `FLASK_SECRET_KEY` and a separate `TOKEN_SECRET_KEY`.
- Public admin registration is now open because you requested no admin registration code. For a real production deployment, restrict admin creation to a controlled invitation or manual database provisioning process.
- Configure Razorpay live keys only after completing payment verification and webhook testing. Late-return penalties are recorded in `bookings.late_penalty`; this update does not automatically charge the customer's saved payment method. Collect the recorded amount using a separate payment flow/invoice before treating it as paid.

## Important business-rule notes
- Monthly cap is based on the booking pickup month and counts pending, confirmed and completed bookings; cancelled bookings do not count.
- Location matching is exact after trimming and case-folding. Use consistent city/location names in car setup and customer booking.
- Penalty is calculated when the customer clicks **Mark Trip Completed**. Each started 24-hour period late is charged at the car's daily rental rate.
- Car deletion is intentionally archival (soft delete). Do not run SQL `DELETE` against cars if you need historical proof.
