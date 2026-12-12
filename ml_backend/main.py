import os
import joblib
from pathlib import Path
import io
import json


import numpy as np
import tensorflow as tf
import pandas as pd
from pydantic import BaseModel, Field
from PIL import Image, UnidentifiedImageError

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

import ipaddress
import re
from urllib.parse import urlsplit
from auth_otp import router as auth_router



# ---------------- PATHS ----------------

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "qr_classifier.keras"
CLASSES_PATH = BASE_DIR / "models" / "qr_classes.json"


# ---------------- LOAD MODEL ----------------

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"QR model not found: {MODEL_PATH}")

if not CLASSES_PATH.exists():
    raise FileNotFoundError(f"Class labels not found: {CLASSES_PATH}")

model = tf.keras.models.load_model(MODEL_PATH)

with open(CLASSES_PATH, "r", encoding="utf-8") as file:
    class_names = json.load(file)

if class_names != ["benign", "malicious"]:
    raise ValueError(f"Unexpected QR class order: {class_names}")
    


# ---------------- LOAD UPI ID DATABASE ----------------

UPI_DATABASE_PATH = BASE_DIR / "datasets" / "upi_id_database.json"

if not UPI_DATABASE_PATH.exists():
    raise FileNotFoundError(
        f"UPI database not found: {UPI_DATABASE_PATH}"
    )

with open(UPI_DATABASE_PATH, "r", encoding="utf-8") as file:
    upi_id_database = json.load(file)

if not isinstance(upi_id_database, dict):
    raise ValueError("Invalid UPI ID database format.")

# ---------------- TRANSACTION INPUT SCHEMA ----------------


class TransactionInput(BaseModel):
    trans_hour: int = Field(ge=0, le=23)
    trans_day: int = Field(ge=1, le=31)
    trans_month: int = Field(ge=1, le=12)
    trans_amount: float = Field(ge=10, le=100000)
    transaction_frequency: int = Field(ge=0, le=3)


# ---------------- URL CHECKER INPUT SCHEMA ----------------

class URLInput(BaseModel):
    url: str = Field(min_length=1, max_length=2048)




# ---------------- FASTAPI APP ----------------

app = FastAPI(
    title="ScamSentry AI - QR Scanner API",
    version="1.0.0"
)
app.include_router(auth_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://10.238.183.222:5173",
        "https://localhost",
        "capacitor://localhost",
        "http://localhost",
        *[
            origin.strip()
            for origin in os.getenv("FRONTEND_URL", "").split(",")
            if origin.strip()
        ],
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------- HOME ROUTE ----------------

@app.get("/")
def home():
    return {
        "message": "ScamSentry AI QR Detection API is running",
        "model_loaded": True
    }


# ---------------- UPI ID DATABASE LOOKUP ----------------

@app.get("/lookup/upi")
def lookup_upi(upi_id: str):

    cleaned_id = upi_id.strip().lower()

    if not cleaned_id:
        raise HTTPException(
            status_code=400,
            detail="Please provide a UPI ID."
        )

    records = upi_id_database.get(cleaned_id)

    if not records:
        return {
            "success": True,
            "found": False,
            "status": "NOT_FOUND_IN_DATASET",
            "upi_id": cleaned_id,
            "message": "This UPI ID was not found in the local dataset.",
            "record_count": 0,
            "records": [],
            "warning": (
                "Not found does not mean fraudulent or invalid. "
                "This is a simulated transaction dataset, "
                "not a bank verification service."
            )
        }

    successful = sum(
        1 for record in records
        if record.get("status") == "SUCCESS"
    )

    failed = sum(
        1 for record in records
        if record.get("status") == "FAILED"
    )

    return {
        "success": True,
        "found": True,
        "status": "FOUND_IN_DATASET",
        "upi_id": cleaned_id,
        "message": "UPI ID found in the local transaction dataset.",
        "record_count": len(records),
        "transaction_summary": {
            "successful": successful,
            "failed": failed
        },
        "records": records,
        "warning": (
            "Dataset match does not verify bank account existence, "
            "ownership, or account safety. Transaction status "
            "is not a fraud label."
        )
    }

# ---------------- LOAD MESSAGE ANALYZER MODEL ----------------

MESSAGE_MODEL_PATH = BASE_DIR / "models" / "message_spam_model.pkl"

if not MESSAGE_MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Message Analyzer model not found: {MESSAGE_MODEL_PATH}"
    )

message_model = joblib.load(MESSAGE_MODEL_PATH)

print("Message Analyzer model loaded successfully.")

# ---------------- LOAD TRANSACTION FRAUD MODEL ----------------

TRANSACTION_MODEL_PATH = (
    BASE_DIR / "models" / "transaction_fraud_model.pkl"
)

if not TRANSACTION_MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Transaction Fraud model not found: {TRANSACTION_MODEL_PATH}"
    )

transaction_model = joblib.load(TRANSACTION_MODEL_PATH)

print("Transaction Fraud model loaded successfully.")
# ---------------- QR IMAGE PREDICTION ----------------

@app.post("/analyze/qr-image")
async def analyze_qr_image(file: UploadFile = File(...)):

    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, PNG, or WEBP image."
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded image is empty."
        )

    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Image size must be 10 MB or less."
        )

    try:
        image = Image.open(io.BytesIO(image_bytes))
        image.verify()

        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        image = image.resize((128, 128))

    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(
            status_code=400,
            detail="Invalid or unsupported image file."
        )

    image_array = np.array(image, dtype=np.float32)
    image_array = np.expand_dims(image_array, axis=0)

    prediction = model.predict(image_array, verbose=0)

    # Model output is sigmoid probability for class index 1.
    malicious_probability = float(np.asarray(prediction).reshape(-1)[0])
    malicious_probability = max(0.0, min(1.0, malicious_probability))

    benign_probability = 1.0 - malicious_probability

    predicted_class = (
        "malicious" if malicious_probability >= 0.5 else "benign"
    )

    confidence = (
        malicious_probability
        if predicted_class == "malicious"
        else benign_probability
    )

    return {
        "success": True,
        "predicted_class": predicted_class,
        "confidence": round(confidence * 100, 2),
        "malicious_probability": round(malicious_probability * 100, 2),
        "benign_probability": round(benign_probability * 100, 2),
        "risk_level": (
            "HIGH" if predicted_class == "malicious" else "LOW"
        ),
        "warning": (
            "The model predicts a potentially malicious QR image."
            if predicted_class == "malicious"
            else "No malicious image pattern was detected. This does not guarantee that the QR destination or payment is safe."
        ),
        "model": "ScamSentry QR CNN"
    }


# ---------------- MESSAGE ANALYZER ----------------

@app.post("/analyze/message")
def analyze_message(data: dict):

    message = data.get("message", "")

    if not isinstance(message, str) or not message.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide a valid message."
        )

    if len(message) > 10000:
        raise HTTPException(
            status_code=413,
            detail="Message must be 10,000 characters or less."
        )

    cleaned_message = message.strip()

    # Predict message category
    prediction = message_model.predict([cleaned_message])[0]

    probabilities = message_model.predict_proba([cleaned_message])[0]
    classes = message_model.classes_

    probability_map = {
        label: float(probability)
        for label, probability in zip(classes, probabilities)
    }

    spam_probability = probability_map.get("spam", 0.0)
    ham_probability = probability_map.get("ham", 0.0)

    return {
        "success": True,
        "prediction": prediction,
        "spam_probability": round(spam_probability * 100, 2),
        "ham_probability": round(ham_probability * 100, 2),
        "classification": (
            "SPAM" if prediction == "spam" else "HAM"
        ),
        "warning": (
            "This message contains patterns associated with spam in the training dataset. Review it carefully."
            if prediction == "spam"
            else "No spam classification was produced by this model. This does not guarantee that the message is safe."
        ),
        "model": "ScamSentry SMS Classifier"
    }


# ---------------- TRANSACTION FRAUD ANALYZER ----------------
# ---------------- TRANSACTION FRAUD ANALYZER ----------------

@app.post("/analyze/transaction")
def analyze_transaction(data: TransactionInput):

    # Prepare input using the exact training feature names
    input_data = pd.DataFrame([{
        "trans_hour": data.trans_hour,
        "trans_day": data.trans_day,
        "trans_month": data.trans_month,
        "trans_amount": data.trans_amount,
        "transaction_frequency": data.transaction_frequency
    }])

    # Model prediction
    prediction_value = int(transaction_model.predict(input_data)[0])
    probabilities = transaction_model.predict_proba(input_data)[0]

    # Get probabilities by class label
    probability_map = {
        int(label): float(probability)
        for label, probability in zip(
            transaction_model.classes_,
            probabilities
        )
    }

    fraud_probability = round(
        probability_map.get(1, 0.0) * 100, 2
    )

    legitimate_probability = round(
        probability_map.get(0, 0.0) * 100, 2
    )

    prediction = (
        "FRAUD" if prediction_value == 1 else "LEGITIMATE"
    )

    # App-defined risk levels
    if fraud_probability >= 70:
        risk_level = "HIGH"
    elif fraud_probability >= 40:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    # Warning indicators
    indicators = []

    if data.trans_amount >= 10000:
        indicators.append(
            "Transaction amount is relatively high compared with this dataset."
        )

    if data.trans_hour <= 3 or data.trans_hour >= 22:
        indicators.append(
            "Transaction occurred during late-night hours."
        )

    if data.transaction_frequency > 0:
        indicators.append(
            f"{data.transaction_frequency} previous transaction(s) "
            "were recorded for this sender in the last 24 hours."
        )

    if not indicators:
        indicators.append(
            "No additional informational indicators were triggered."
        )

    # Recommendations
    if risk_level == "HIGH":
        recommendations = [
            "Review the transaction carefully before proceeding.",
            "Verify the recipient through a trusted channel.",
            "Contact your bank if you suspect unauthorized activity."
        ]

    elif risk_level == "MEDIUM":
        recommendations = [
            "Double-check the recipient and transaction details.",
            "Review recent transaction activity.",
            "Never share your UPI PIN or OTP."
        ]

    else:
        recommendations = [
            "No major warning was indicated by the model.",
            "Continue following normal payment safety practices."
        ]

    return {
        "success": True,
        "prediction": prediction,
        "fraud_probability": fraud_probability,
        "legitimate_probability": legitimate_probability,
        "risk_level": risk_level,
        "indicators": indicators,
        "recommendations": recommendations,
        "transaction_frequency": data.transaction_frequency,
        "model": "ScamSentry Transaction Fraud Classifier",
        "warning": (
            "Experimental model trained on a synthetic UPI dataset "
            "containing 10,000 transactions. Predictions do not establish "
            "real-world fraud, bank verification, or account safety. "
            "Failed transaction history is not available in this dataset."
        )
    }


# ---------------- URL CHECKER ----------------

@app.post("/analyze/url")
def analyze_url(data: URLInput):

    raw_url = data.url.strip()

    if not raw_url:
        raise HTTPException(
            status_code=400,
            detail="Please enter a URL."
        )

    # Add HTTPS when the user enters a domain without a scheme.
    normalized_url = (
        raw_url if "://" in raw_url
        else "https://" + raw_url
    )

    try:
        parsed = urlsplit(normalized_url)
        hostname = parsed.hostname

        if (
            parsed.scheme not in ["http", "https"]
            or not hostname
            or any(char.isspace() for char in normalized_url)
        ):
            raise ValueError("Invalid URL")

        # Validate port syntax.
        port = parsed.port

    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid HTTP or HTTPS URL."
        )

    hostname = hostname.lower().rstrip(".")
    indicators = []
    recommendations = []
    risk_score = 0

    # 1. IP address instead of a domain name
    try:
        ipaddress.ip_address(hostname)
        indicators.append("The website uses an IP address instead of a domain name.")
        risk_score += 25
    except ValueError:
        pass

    # 2. HTTP instead of HTTPS
    if parsed.scheme == "http":
        indicators.append("The URL uses HTTP instead of encrypted HTTPS.")
        risk_score += 15

    # 3. Username or password embedded in URL
    if parsed.username is not None or parsed.password is not None:
        indicators.append("The URL contains embedded username or password information.")
        risk_score += 30

    # 4. Punycode domain
    if "xn--" in hostname:
        indicators.append("The domain contains encoded international characters (punycode).")
        risk_score += 20

    # 5. Unusually long URL
    if len(normalized_url) > 100:
        indicators.append("The URL is unusually long.")
        risk_score += 10

    # 6. Many subdomains
    if len(hostname.split(".")) > 4:
        indicators.append("The domain contains an unusually large number of subdomains.")
        risk_score += 15

    # 7. Unusual port
    if port is not None and port not in [80, 443]:
        indicators.append(f"The URL uses an unusual network port ({port}).")
        risk_score += 15

    # 8. Suspicious words
    suspicious_words = [
        "login", "verify", "update", "wallet",
        "bank", "upi", "otp", "kyc", "reward",
        "claim", "urgent", "account", "payment"
    ]

    url_text = (hostname + parsed.path + parsed.query).lower()

    matched_words = [
        word for word in suspicious_words
        if re.search(rf"(?<![a-z]){re.escape(word)}(?![a-z])", url_text)
    ]

    if matched_words:
        indicators.append(
            "The URL contains potentially sensitive or urgency-related words: "
            + ", ".join(matched_words)
        )
        risk_score += min(20, len(matched_words) * 5)

    # 9. Known URL-shortening services
    shorteners = [
        "bit.ly", "tinyurl.com", "t.co",
        "is.gd", "cutt.ly", "shorturl.at"
    ]

    if hostname in shorteners:
        indicators.append("The URL uses a shortening service that hides the final destination.")
        risk_score += 20

    # Keep score within 0-100.
    risk_score = min(risk_score, 100)

    if risk_score >= 60:
        risk_level = "HIGH"
        prediction = "SUSPICIOUS"
    elif risk_score >= 30:
        risk_level = "MEDIUM"
        prediction = "REVIEW"
    else:
        risk_level = "LOW"
        prediction = "NO_HIGH_RISK_INDICATORS"

    if risk_level == "HIGH":
        recommendations = [
            "Avoid opening this website.",
            "Do not enter passwords, OTPs, UPI PINs, or banking details.",
            "Verify the domain through the organization's official website."
        ]
    elif risk_level == "MEDIUM":
        recommendations = [
            "Review the website address carefully.",
            "Verify the domain before entering personal information.",
            "Do not make payments unless the recipient is verified."
        ]
    else:
        recommendations = [
            "No major warning indicators were detected by these basic rules.",
            "Check the domain spelling before trusting the website.",
            "Never share your OTP, password, or UPI PIN."
        ]

    if not indicators:
        indicators.append("No suspicious URL structure indicators were detected.")

    return {
        "success": True,
        "url": normalized_url,
        "domain": hostname,
        "prediction": prediction,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "indicators": indicators,
        "recommendations": recommendations,
        "model": "ScamSentry Local URL Heuristic Analyzer",
        "warning": (
            "This analyzer uses basic URL patterns, not a live phishing "
            "database or website reputation service. A low-risk result "
            "does not guarantee that a website is safe."
        )
    }
