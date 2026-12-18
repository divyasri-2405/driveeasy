import os
import resend

def send_mail(to, subject, body):
    api_key = os.getenv("RESEND_API_KEY")

    if not api_key:
        print("RESEND_API_KEY is missing in Render Environment")
        return False

    try:
        resend.api_key = api_key

        params = {
            "from": "DriveEasy <onboarding@resend.dev>",
            "to": [to],
            "subject": subject,
            "text": body
        }

        response = resend.Emails.send(params)

        print("EMAIL SENT SUCCESSFULLY:", response)
        return True

    except Exception as exc:
        print("EMAIL ERROR:", repr(exc))
        return False