
import os
from pathlib import Path

import firebase_admin
from firebase_admin import credentials, auth
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

# Load backend environment variables
load_dotenv(BASE_DIR / ".env")

# Locate Firebase service account file
service_account_path = os.getenv(
    "FIREBASE_SERVICE_ACCOUNT_PATH"
)

if not service_account_path:
    raise RuntimeError(
        "Firebase service account path is missing."
    )

service_account_path = Path(service_account_path)

if not service_account_path.is_absolute():
    service_account_path = BASE_DIR / service_account_path

if not service_account_path.exists():
    raise FileNotFoundError(
        f"Firebase service account file not found: {service_account_path}"
    )

# Initialize Firebase Admin SDK once
if not firebase_admin._apps:
    credential = credentials.Certificate(
        str(service_account_path)
    )
    firebase_admin.initialize_app(credential)


def verify_firebase_token(id_token: str):
    """Verify a Firebase ID token and return its claims."""
    return auth.verify_id_token(id_token)
