
import pandas as pd
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
import joblib

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "datasets" / "upi_fraud_dataset.csv"
MODEL_DIR = BASE_DIR / "models"
MODEL_DIR.mkdir(exist_ok=True)

df = pd.read_csv(DATA_PATH)

# Features available in the dataset
FEATURES = [
    "trans_hour",
    "trans_day",
    "trans_month",
    "trans_year",
    "category",
    "age",
    "trans_amount",
    "state",
    "zip"
]

X = df[FEATURES]
y = df["fraud_risk"]

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

model = Pipeline([
    ("scaler", StandardScaler()),
    ("classifier", RandomForestClassifier(
        n_estimators=200,
        random_state=42,
        class_weight="balanced"
    ))
])

model.fit(X_train, y_train)

predictions = model.predict(X_test)

print("\n===== CLASSIFICATION REPORT =====")
print(classification_report(y_test, predictions))

print("\n===== CONFUSION MATRIX =====")
print(confusion_matrix(y_test, predictions))

model_path = MODEL_DIR / "upi_transaction_model.joblib"
joblib.dump({
    "model": model,
    "features": FEATURES
}, model_path)

print("\nModel saved to:", model_path)
