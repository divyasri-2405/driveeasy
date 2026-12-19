
import os
import requests


def send_mail(to, subject, body):
    api_key = os.getenv("BREVO_API_KEY")
    sender_email = os.getenv("BREVO_SENDER_EMAIL")

    # Check environment variables
    if not api_key:
        print("BREVO ERROR: BREVO_API_KEY is missing")
        return False

    if not sender_email:
        print("BREVO ERROR: BREVO_SENDER_EMAIL is missing")
        return False

    # Brevo API URL
    url = "https://api.brevo.com/v3/smtp/email"

    # Request headers
    headers = {
        "accept": "application/json",
        "api-key": api_key,
        "content-type": "application/json"
    }

    # Email details
    data = {
        "sender": {
            "name": "DriveEasy",
            "email": sender_email
        },
        "to": [
            {
                "email": to
            }
        ],
        "subject": subject,
        "textContent": body
    }

    try:
        print("Connecting to Brevo API...")
        print("Sender email:", sender_email)
        print("Recipient email:", to)

        response = requests.post(
            url,
            headers=headers,
            json=data,
            timeout=20
        )

        # Display exact Brevo error
        if not response.ok:
            print("BREVO STATUS:", response.status_code)
            print("BREVO RESPONSE:", response.text)
            return False

        # Email successfully accepted by Brevo
        print("EMAIL SENT SUCCESSFULLY")
        print("BREVO RESPONSE:", response.text)

        return True

    except requests.exceptions.Timeout:
        print("BREVO ERROR: Request timed out")
        return False

    except requests.exceptions.ConnectionError as exc:
        print("BREVO CONNECTION ERROR:", str(exc))
        return False

    except requests.exceptions.RequestException as exc:
        print("BREVO REQUEST ERROR:", str(exc))
        return False

    except Exception as exc:
        print("BREVO UNEXPECTED ERROR:", repr(exc))
        return False
