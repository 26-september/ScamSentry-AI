
import os
import re
import sqlite3
import secrets
from pathlib import Path
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials


# ---------------- CONFIGURATION ----------------

BASE_DIR = Path(__file__).resolve().parent
AUTH_DIR = BASE_DIR / "auth_data"
AUTH_DIR.mkdir(exist_ok=True)

DATABASE_PATH = AUTH_DIR / "users.db"
SECRET_PATH = AUTH_DIR / ".secret_key"

if os.getenv("SCAMSENTRY_SECRET_KEY"):
    SECRET_KEY = os.getenv("SCAMSENTRY_SECRET_KEY")
else:
    if not SECRET_PATH.exists():
        SECRET_PATH.write_text(
            secrets.token_urlsafe(48),
            encoding="utf-8"
        )

    SECRET_KEY = SECRET_PATH.read_text(encoding="utf-8").strip()

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

password_hash = PasswordHash.recommended()
security = HTTPBearer(auto_error=False)

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ---------------- DATABASE ----------------

def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)


initialize_database()


# ---------------- REQUEST SCHEMAS ----------------

class RegisterInput(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class LoginInput(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)


# ---------------- HELPERS ----------------

def clean_email(email: str) -> str:
    email = email.strip().lower()

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    return email


def create_access_token(user_id: int, email: str):
    expires = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": expires
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


# ---------------- REGISTER ----------------

@router.post("/register", status_code=201)
def register(data: RegisterInput):
    email = clean_email(data.email)
    full_name = data.full_name.strip()

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter your full name."
        )

    hashed_password = password_hash.hash(data.password)

    try:
        with get_connection() as connection:
            cursor = connection.execute(
                """
                INSERT INTO users
                (full_name, email, password_hash, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (
                    full_name,
                    email,
                    hashed_password,
                    datetime.now(timezone.utc).isoformat()
                )
            )

            user_id = cursor.lastrowid

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    return {
        "success": True,
        "message": "Account created successfully.",
        "user": {
            "id": user_id,
            "full_name": full_name,
            "email": email
        }
    }


# ---------------- LOGIN ----------------

@router.post("/login")
def login(data: LoginInput):
    email = clean_email(data.email)

    with get_connection() as connection:
        user = connection.execute(
            "SELECT * FROM users WHERE email = ?",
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

    token = create_access_token(user["id"], user["email"])

    return {
        "success": True,
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"]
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
            SELECT id, full_name, email, created_at
            FROM users WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User account not found."
        )

    return dict(user)


@router.get("/me")
def get_my_account(
    current_user: dict = Depends(get_current_user)
):
    return {
        "success": True,
        "user": current_user
    }
