
from pathlib import Path
import io
import json

import numpy as np
import tensorflow as tf
from PIL import Image, UnidentifiedImageError

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware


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


# ---------------- FASTAPI APP ----------------

app = FastAPI(
    title="ScamSentry AI - QR Scanner API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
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
