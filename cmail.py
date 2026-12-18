import os
import smtplib
import ssl
from email.message import EmailMessage

def send_mail(to, subject, body):
    sender = os.getenv("SMTP_EMAIL") or os.getenv("MAIL_USERNAME")
    password = os.getenv("SMTP_APP_PASSWORD") or os.getenv("MAIL_PASSWORD")

    if not sender or not password:
        print("SMTP credentials are missing in .env")
        return False

    server = None

    try:
        msg = EmailMessage()
        msg["From"] = sender
        msg["To"] = to
        msg["Subject"] = subject
        msg.set_content(body)

        context = ssl.create_default_context()

        server = smtplib.SMTP_SSL(
            os.getenv("SMTP_HOST", "smtp.gmail.com"),
            int(os.getenv("SMTP_PORT", "465")),
            context=context,
            timeout=30
        )

        server.login(sender, password)
        server.send_message(msg)

        print("EMAIL SENT SUCCESSFULLY")
        return True

    except Exception as exc:
        print("EMAIL ERROR:", repr(exc))
        return False

    finally:
        if server:
            try:
                server.quit()
            except Exception:
                pass