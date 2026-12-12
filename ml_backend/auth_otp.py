
import os
import re
import sqlite3
import json
import secrets
import hashlib
from pathlib import Path
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash
from pydantic import BaseModel, Field, EmailStr
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from firebase_config import verify_firebase_token
from email_service import generate_email_otp, send_email_otp


# ---------------- CONFIGURATION ----------------

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

AUTH_DIR = Path(
    os.getenv("SCAMSENTRY_DATA_DIR", str(BASE_DIR / "auth_data"))
)
AUTH_DIR.mkdir(parents=True, exist_ok=True)

DATABASE_PATH = AUTH_DIR / "users_otp.db"
SECRET_PATH = AUTH_DIR / ".secret_key"

if os.getenv("SCAMSENTRY_SECRET_KEY"):
    SECRET_KEY = os.getenv("SCAMSENTRY_SECRET_KEY")
else:
    if not SECRET_PATH.exists():
        SECRET_PATH.write_text(
            secrets.token_urlsafe(48),
            encoding="utf-8"
        )

    SECRET_KEY = SECRET_PATH.read_text(
        encoding="utf-8"
    ).strip()

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5
OTP_RESEND_SECONDS = 60

password_hash = PasswordHash.recommended()
security = HTTPBearer(auto_error=False)

router = APIRouter(
    prefix="/auth",
    tags=["OTP Authentication"]
)


# ---------------- DATABASE ----------------

def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection



def initialize_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS pending_users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                phone TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                email_otp_hash TEXT NOT NULL,
                otp_expires_at TEXT NOT NULL,
                otp_attempts INTEGER DEFAULT 0,
                last_otp_sent_at TEXT NOT NULL,
                email_verified INTEGER DEFAULT 0,
                phone_verified INTEGER DEFAULT 0,
                firebase_uid TEXT,
                created_at TEXT NOT NULL
            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                phone TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                email_verified INTEGER NOT NULL DEFAULT 1,
                phone_verified INTEGER NOT NULL DEFAULT 0,
                firebase_uid TEXT UNIQUE,
                created_at TEXT NOT NULL
            )
        """)

        # Migrate an existing database if firebase_uid is NOT NULL.
        columns = connection.execute(
            "PRAGMA table_info(users)"
        ).fetchall()

        firebase_column = next(
            (column for column in columns
             if column["name"] == "firebase_uid"),
            None
        )

        if firebase_column and firebase_column["notnull"]:
            connection.execute("DROP TABLE IF EXISTS users_new")

            connection.execute("""
                CREATE TABLE users_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    full_name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    phone TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    email_verified INTEGER NOT NULL DEFAULT 1,
                    phone_verified INTEGER NOT NULL DEFAULT 0,
                    firebase_uid TEXT UNIQUE,
                    created_at TEXT NOT NULL
                )
            """)

            connection.execute("""
                INSERT INTO users_new (
                    id, full_name, email, phone, password_hash,
                    email_verified, phone_verified, firebase_uid,
                    created_at
                )
                SELECT
                    id, full_name, email, phone, password_hash,
                    email_verified, phone_verified, firebase_uid,
                    created_at
                FROM users
            """)

            connection.execute("DROP TABLE users")
            connection.execute(
                "ALTER TABLE users_new RENAME TO users"
            )



initialize_database()


# ---------------- REQUEST SCHEMAS ----------------

class RegisterInput(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    phone: str = Field(min_length=8, max_length=16)
    password: str = Field(min_length=8, max_length=128)


class VerifyEmailInput(BaseModel):
    email: EmailStr
    otp: str = Field(pattern=r"^\d{6}$")


class VerifyPhoneInput(BaseModel):
    email: EmailStr
    firebase_id_token: str = Field(min_length=20)


class LoginInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
class UpdateProfileInput(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=8, max_length=16)

class ResendOtpInput(BaseModel):
    email: EmailStr



# ---------------- HELPERS ----------------

def clean_email(email: str) -> str:
    return str(email).strip().lower()


def hash_otp(otp: str) -> str:
    return hashlib.sha256(otp.encode()).hexdigest()


def utc_now():
    return datetime.now(timezone.utc)


def create_otp_expiry():
    return (
        utc_now() + timedelta(minutes=OTP_EXPIRY_MINUTES)
    ).isoformat()


def normalize_phone(phone: str) -> str:
    phone = phone.strip().replace(" ", "").replace("-", "")

    if not re.fullmatch(r"\+[1-9]\d{7,14}", phone):
        raise HTTPException(
            status_code=400,
            detail="Enter a valid phone number with country code."
        )

    return phone


# ---------------- REGISTRATION ----------------

@router.post("/register")
def register(data: RegisterInput):
    full_name = data.full_name.strip()
    email = clean_email(data.email)
    phone = normalize_phone(data.phone)

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter your full name."
        )

    with get_connection() as connection:
        existing_user = connection.execute(
            """
            SELECT id FROM users
            WHERE email = ? OR phone = ?
            """,
            (email, phone)
        ).fetchone()

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="An account with this email or phone already exists."
            )

        existing_pending = connection.execute(
            """
            SELECT * FROM pending_users
            WHERE email = ? OR phone = ?
            """,
            (email, phone)
        ).fetchone()

        if existing_pending:
            if (
                existing_pending["email"] != email
                or existing_pending["phone"] != phone
            ):
                raise HTTPException(
                    status_code=409,
                    detail="This email or phone is already pending verification."
                )

            last_sent = datetime.fromisoformat(
                existing_pending["last_otp_sent_at"]
            )

            if (utc_now() - last_sent).total_seconds() < OTP_RESEND_SECONDS:
                raise HTTPException(
                    status_code=429,
                    detail="Please wait before requesting another OTP."
                )

        otp = generate_email_otp()

        # Send email before storing/updating the pending record.
        try:
            send_email_otp(email, otp)
        except Exception:
            raise HTTPException(
                status_code=503,
                detail="Unable to send verification email. Please try again."
            )

        now = utc_now().isoformat()

        if existing_pending:
            connection.execute(
                """
                UPDATE pending_users
                SET full_name = ?,
                    password_hash = ?,
                    email_otp_hash = ?,
                    otp_expires_at = ?,
                    otp_attempts = 0,
                    last_otp_sent_at = ?,
                    email_verified = 0,
                    phone_verified = 0,
                    firebase_uid = NULL
                WHERE email = ?
                """,
                (
                    full_name,
                    password_hash.hash(data.password),
                    hash_otp(otp),
                    create_otp_expiry(),
                    now,
                    email
                )
            )
        else:
            connection.execute(
                """
                INSERT INTO pending_users (
                    full_name, email, phone, password_hash,
                    email_otp_hash, otp_expires_at,
                    last_otp_sent_at, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    full_name,
                    email,
                    phone,
                    password_hash.hash(data.password),
                    hash_otp(otp),
                    create_otp_expiry(),
                    now,
                    now
                )
            )

    return {
    "success": True,
    "message": "Verification OTP sent to your email.",
    "email": email,
    "email_otp_required": True,
    "phone_verification_required": False
}


@router.post("/verify-email", status_code=201)
def verify_email(data: VerifyEmailInput):
    email = clean_email(data.email)

    with get_connection() as connection:
        pending = connection.execute(
            "SELECT * FROM pending_users WHERE email = ?",
            (email,)
        ).fetchone()

        if not pending:
            raise HTTPException(
                status_code=404,
                detail="No pending registration found."
            )

        if pending["otp_attempts"] >= OTP_MAX_ATTEMPTS:
            raise HTTPException(
                status_code=429,
                detail="Too many incorrect attempts. Request a new OTP."
            )

        expiry = datetime.fromisoformat(pending["otp_expires_at"])

        if utc_now() > expiry:
            raise HTTPException(
                status_code=400,
                detail="OTP expired. Request a new OTP."
            )

        if not secrets.compare_digest(
            hash_otp(data.otp),
            pending["email_otp_hash"]
        ):
            connection.execute(
                """
                UPDATE pending_users
                SET otp_attempts = otp_attempts + 1
                WHERE email = ?
                """,
                (email,)
            )
            connection.commit()

            raise HTTPException(
                status_code=400,
                detail="Incorrect OTP."
            )

        try:
            cursor = connection.execute(
                """
                INSERT INTO users (
                    full_name, email, phone, password_hash,
                    email_verified, phone_verified,
                    firebase_uid, created_at
                )
                VALUES (?, ?, ?, ?, 1, 0, NULL, ?)
                """,
                (
                    pending["full_name"],
                    pending["email"],
                    pending["phone"],
                    pending["password_hash"],
                    utc_now().isoformat()
                )
            )

            user_id = cursor.lastrowid

        except sqlite3.IntegrityError:
            raise HTTPException(
                status_code=409,
                detail="An account with this email or phone already exists."
            )

        connection.execute(
            "DELETE FROM pending_users WHERE email = ?",
            (email,)
        )

    token = create_access_token(user_id, email)

    return {
        "success": True,
        "message": "Email verified and account created successfully.",
        "email_verified": True,
        "phone_verified": False,
        "access_token": token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": {
            "id": user_id,
            "full_name": pending["full_name"],
            "email": email,
            "phone": pending["phone"]
        }
    }


# ---------------- RESEND EMAIL OTP ----------------

@router.post("/resend-otp")
def resend_email_otp(data: ResendOtpInput):
    email = clean_email(data.email)

    with get_connection() as connection:
        pending = connection.execute(
            """
            SELECT * FROM pending_users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        if not pending:
            raise HTTPException(
                status_code=404,
                detail="No pending registration found."
            )

        if pending["email_verified"]:
            raise HTTPException(
                status_code=400,
                detail="Email is already verified."
            )

        last_sent = datetime.fromisoformat(
            pending["last_otp_sent_at"]
        )

        if (utc_now() - last_sent).total_seconds() < OTP_RESEND_SECONDS:
            raise HTTPException(
                status_code=429,
                detail="Please wait 60 seconds before requesting another OTP."
            )

        otp = generate_email_otp()

        try:
            send_email_otp(email, otp)
        except Exception:
            raise HTTPException(
                status_code=503,
                detail="Unable to send OTP. Please try again."
            )

        connection.execute(
            """
            UPDATE pending_users
            SET email_otp_hash = ?,
                otp_expires_at = ?,
                otp_attempts = 0,
                last_otp_sent_at = ?
            WHERE email = ?
            """,
            (
                hash_otp(otp),
                create_otp_expiry(),
                utc_now().isoformat(),
                email
            )
        )

    return {
        "success": True,
        "message": "A new verification OTP has been sent."
    }


# ---------------- PHONE OTP VERIFICATION ----------------

@router.post("/verify-phone")
def verify_phone(data: VerifyPhoneInput):
    email = clean_email(data.email)

    try:
        decoded_token = verify_firebase_token(
            data.firebase_id_token
        )

        verified_phone = decoded_token.get("phone_number")
        firebase_uid = decoded_token.get("uid")

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid Firebase phone verification token."
        )

    if not verified_phone or not firebase_uid:
        raise HTTPException(
            status_code=400,
            detail="Firebase phone verification is incomplete."
        )

    verified_phone = normalize_phone(verified_phone)

    with get_connection() as connection:
        pending = connection.execute(
            """
            SELECT * FROM pending_users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        if not pending:
            raise HTTPException(
                status_code=404,
                detail="No pending registration found."
            )

        if not pending["email_verified"]:
            raise HTTPException(
                status_code=403,
                detail="Please verify your email first."
            )

        if verified_phone != pending["phone"]:
            raise HTTPException(
                status_code=400,
                detail="Verified phone number does not match registration."
            )

        connection.execute(
            """
            UPDATE pending_users
            SET phone_verified = 1,
                firebase_uid = ?
            WHERE email = ?
            """,
            (firebase_uid, email)
        )

    return {
        "success": True,
        "message": "Phone number verified successfully.",
        "phone_verified": True
    }

# ---------------- FINAL ACCOUNT ACTIVATION ----------------

def create_access_token(user_id: int, email: str):
    expires = utc_now() + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": expires
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


@router.post("/complete-registration", status_code=201)
def complete_registration(data: VerifyPhoneInput):
    email = clean_email(data.email)

    with get_connection() as connection:
        pending = connection.execute(
            """
            SELECT * FROM pending_users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        if not pending:
            raise HTTPException(
                status_code=404,
                detail="No pending registration found."
            )

        if not pending["email_verified"]:
            raise HTTPException(
                status_code=403,
                detail="Email verification is required."
            )

        if not pending["phone_verified"]:
            raise HTTPException(
                status_code=403,
                detail="Phone verification is required."
            )

        if not pending["firebase_uid"]:
            raise HTTPException(
                status_code=403,
                detail="Firebase phone verification is missing."
            )

        try:
            firebase_user = verify_firebase_token(
                data.firebase_id_token
            )
        except Exception:
            raise HTTPException(
                status_code=401,
                detail="Firebase session is invalid."
            )

        if (
            firebase_user.get("uid") != pending["firebase_uid"]
            or firebase_user.get("phone_number") != pending["phone"]
        ):
            raise HTTPException(
                status_code=401,
                detail="Firebase identity does not match the verified registration."
            )

        try:
            cursor = connection.execute(
                """
                INSERT INTO users (
                    full_name, email, phone, password_hash,
                    email_verified, phone_verified,
                    firebase_uid, created_at
                )
                VALUES (?, ?, ?, ?, 1, 1, ?, ?)
                """,
                (
                    pending["full_name"],
                    pending["email"],
                    pending["phone"],
                    pending["password_hash"],
                    pending["firebase_uid"],
                    utc_now().isoformat()
                )
            )

            user_id = cursor.lastrowid

        except sqlite3.IntegrityError:
            raise HTTPException(
                status_code=409,
                detail="An account with this email or phone already exists."
            )

        connection.execute(
            "DELETE FROM pending_users WHERE email = ?",
            (email,)
        )

    token = create_access_token(user_id, email)

    return {
        "success": True,
        "message": "Registration completed successfully.",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "full_name": pending["full_name"],
            "email": email,
            "phone": pending["phone"]
        }
    }

# ---------------- USER LOGIN ----------------

@router.post("/login")
def login(data: LoginInput):
    email = clean_email(data.email)

    with get_connection() as connection:
        user = connection.execute(
            """
            SELECT * FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

    if not user or not password_hash.verify(
        data.password,
        user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password."
        )

    if not user["email_verified"]:
        raise HTTPException(
            status_code=403,
            detail="Please verify your email before logging in."
        )

    token = create_access_token(
        user["id"],
        user["email"]
    )

    return {
        "success": True,
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "phone": user["phone"]
        }
    }

# ---------------- AUTHENTICATED USER ----------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required."
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = int(payload.get("sub"))

    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session."
        )

    with get_connection() as connection:
        user = connection.execute(
            """
            SELECT id, full_name, email, phone,
       email_verified, phone_verified, created_at
FROM users
WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User account not found."
        )

    return dict(user)


# ---------------- MY ACCOUNT ----------------

@router.get("/me")
def get_my_account(
    current_user: dict = Depends(get_current_user)
):
    return {
        "success": True,
        "user": current_user
    }
# ---------------- UPDATE MY PROFILE ----------------

@router.put("/me")
def update_my_profile(
    data: UpdateProfileInput,
    current_user: dict = Depends(get_current_user)
):
    full_name = data.full_name.strip()
    phone = normalize_phone(data.phone)

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Full name must contain at least 2 characters."
        )

    with get_connection() as connection:
        existing_user = connection.execute(
            "SELECT phone FROM users WHERE id = ?",
            (current_user["id"],)
        ).fetchone()

        if not existing_user:
            raise HTTPException(
                status_code=404,
                detail="User account not found."
            )

        phone_changed = existing_user["phone"] != phone

        connection.execute(
            """
            UPDATE users
            SET full_name = ?,
                phone = ?,
                phone_verified = CASE WHEN ? THEN 0 ELSE phone_verified END
            WHERE id = ?
            """,
            (full_name, phone, int(phone_changed), current_user["id"])
        )

        updated_user = connection.execute(
            """
            SELECT id, full_name, email, phone,
                   email_verified, phone_verified, created_at
            FROM users
            WHERE id = ?
            """,
            (current_user["id"],)
        ).fetchone()

    return {
        "success": True,
        "message": "Profile updated successfully.",
        "user": dict(updated_user)
    }


# ---------------- USER SCAN HISTORY ----------------

def initialize_scan_history_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS scan_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                scan_data TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_scan_history_user
            ON scan_history(user_id, id)
        """)


initialize_scan_history_database()


@router.post("/scan-history")
def save_user_scan(
    data: dict,
    current_user: dict = Depends(get_current_user)
):
    if not isinstance(data, dict) or not data.get("module"):
        raise HTTPException(
            status_code=400,
            detail="Invalid scan history record."
        )

    created_at = datetime.now(timezone.utc).isoformat()

    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO scan_history (user_id, scan_data, created_at)
            VALUES (?, ?, ?)
            """,
            (
                current_user["id"],
                json.dumps(data),
                created_at
            )
        )

        scan_id = cursor.lastrowid

    return {
        "success": True,
        "scan": {
            **data,
            "id": scan_id,
            "timestamp": created_at
        }
    }


@router.get("/scan-history")
def get_user_scan_history(
    current_user: dict = Depends(get_current_user)
):
    with get_connection() as connection:
        records = connection.execute(
            """
            SELECT id, scan_data, created_at
            FROM scan_history
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT 500
            """,
            (current_user["id"],)
        ).fetchall()

    scans = []

    for record in records:
        scan = json.loads(record["scan_data"])
        scan["id"] = record["id"]
        scan["timestamp"] = record["created_at"]
        scans.append(scan)

    return {
        "success": True,
        "history": scans
    }


@router.delete("/scan-history")
def clear_user_scan_history(
    current_user: dict = Depends(get_current_user)
):
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM scan_history WHERE user_id = ?",
            (current_user["id"],)
        )

    return {
        "success": True,
        "deleted": cursor.rowcount
    }



