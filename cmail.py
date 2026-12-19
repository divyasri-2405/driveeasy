
import os
import requests

def send_mail(to, subject, body):
    api_key = os.getenv("BREVO_API_KEY")
    sender_email = os.getenv("BREVO_SENDER_EMAIL")

    if not api_key or not sender_email:
        print("Brevo credentials are missing")
        return False

    url = "https://api.brevo.com/v3/smtp/email"

    headers = {
        "accept": "application/json",
        "api-key": api_key,
        "content-type": "application/json"
    }

    data = {
        "sender": {
            "name": "DriveEasy",
            "email": sender_email
        },
        "to": [
            {"email": to}
        ],
        "subject": subject,
        "textContent": body
    }

    try:
        response = requests.post(
            url,
            headers=headers,
            json=data,
            timeout=20
        )

        response.raise_for_status()

        print("EMAIL SENT SUCCESSFULLY:", response.json())
        return True

    except requests.exceptions.RequestException as exc:
        print("BREVO EMAIL ERROR:", str(exc))
        return False
