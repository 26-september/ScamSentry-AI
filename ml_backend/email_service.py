
import os
import smtplib
import secrets
from email.message import EmailMessage
from dotenv import load_dotenv
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def generate_email_otp():
    """Generate a six-digit email verification code."""
    return f"{secrets.randbelow(1000000):06d}"


def send_email_otp(recipient_email: str, otp: str):
    """Send a verification code through Gmail SMTP."""

    sender_email = os.getenv("SMTP_EMAIL")
    app_password = os.getenv("SMTP_APP_PASSWORD")

    if not sender_email or not app_password:
        raise RuntimeError(
            "Gmail SMTP credentials are missing from .env"
        )

    message = EmailMessage()
    message["Subject"] = "ScamSentry AI - Email Verification"
    message["From"] = sender_email
    message["To"] = recipient_email

    message.set_content(
        f"""
Hello,

Your ScamSentry AI email verification code is:

{otp}

This code expires in 5 minutes.

If you did not request this code, please ignore this email.

ScamSentry AI Security Team
"""
    )

    with smtplib.SMTP("smtp.gmail.com", 587, timeout=20) as server:
        server.starttls()
        server.login(sender_email, app_password)
        server.send_message(message)

