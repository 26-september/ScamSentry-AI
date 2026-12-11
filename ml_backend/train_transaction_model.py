
from pathlib import Path
from bisect import bisect_left
import json

import joblib
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
    roc_auc_score,
    average_precision_score
)


# ----------------------------------
# PATHS
# ----------------------------------

BASE_DIR = Path(__file__).resolve().parent

DATASET_PATH = BASE_DIR / "datasets" / "upi_behavior_dataset.csv"
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "transaction_fraud_model.pkl"
METADATA_PATH = MODEL_DIR / "transaction_model_metadata.json"

MODEL_DIR.mkdir(parents=True, exist_ok=True)


# ----------------------------------
# LOAD DATASET
# ----------------------------------

print("\nLoading UPI dataset...")

df = pd.read_csv(DATASET_PATH)

required_columns = [
    "timestamp",
    "sender_id",
    "amount",
    "is_fraud"
]

missing = [c for c in required_columns if c not in df.columns]

if missing:
    raise ValueError(f"Missing columns: {missing}")

df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")
df["amount"] = pd.to_numeric(df["amount"], errors="coerce")
df["is_fraud"] = pd.to_numeric(df["is_fraud"], errors="coerce")

df = df.dropna(subset=required_columns).copy()
df["is_fraud"] = df["is_fraud"].astype(int)

if not set(df["is_fraud"].unique()).issubset({0, 1}):
    raise ValueError("is_fraud must contain only 0 and 1.")

print("Dataset shape:", df.shape)


# ----------------------------------
# SORT TRANSACTIONS
# ----------------------------------

df = df.sort_values(
    ["sender_id", "timestamp"]
).reset_index(drop=True)


# ----------------------------------
# CALCULATE PREVIOUS 24-HOUR FREQUENCY
# ----------------------------------

print("\nCalculating actual transaction frequency...")

df["transaction_frequency"] = 0

for sender, group in df.groupby("sender_id", sort=False):

    times = group["timestamp"].tolist()

    counts = []

    for current_time in times:

        start_time = current_time - pd.Timedelta(hours=24)

        left = bisect_left(times, start_time)
        right = bisect_left(times, current_time)

        counts.append(right - left)

    df.loc[group.index, "transaction_frequency"] = counts


# ----------------------------------
# EXTRACT DATE AND TIME
# ----------------------------------

df["trans_hour"] = df["timestamp"].dt.hour
df["trans_day"] = df["timestamp"].dt.day
df["trans_month"] = df["timestamp"].dt.month

df["trans_amount"] = df["amount"]


# ----------------------------------
# FEATURES AND TARGET
# ----------------------------------

features = [
    "trans_hour",
    "trans_day",
    "trans_month",
    "trans_amount",
    "transaction_frequency"
]

X = df[features]
y = df["is_fraud"]

print("\nTraining features:")
print(features)

print("\nFraud distribution:")
print(y.value_counts().to_string())


# ----------------------------------
# CHRONOLOGICAL TRAIN / TEST SPLIT
# ----------------------------------

# Restore chronological order before splitting.
df = df.sort_values("timestamp").reset_index(drop=True)

X = df[features]
y = df["is_fraud"]

split_index = int(len(df) * 0.80)

X_train = X.iloc[:split_index]
X_test = X.iloc[split_index:]

y_train = y.iloc[:split_index]
y_test = y.iloc[split_index:]

print("\nTraining records:", len(X_train))
print("Testing records:", len(X_test))

print(
    "Training dates:",
    df["timestamp"].iloc[0],
    "to",
    df["timestamp"].iloc[split_index - 1]
)

print(
    "Testing dates:",
    df["timestamp"].iloc[split_index],
    "to",
    df["timestamp"].iloc[-1]
)

if y_train.nunique() < 2 or y_test.nunique() < 2:
    raise ValueError(
        "Both training and testing sets must contain fraud "
        "and legitimate transactions."
    )


# ----------------------------------
# RANDOM FOREST MODEL
# ----------------------------------

print("\nTraining Random Forest model...")

model = RandomForestClassifier(
    n_estimators=300,
    max_depth=12,
    min_samples_split=5,
    min_samples_leaf=2,
    class_weight="balanced_subsample",
    random_state=42,
    n_jobs=-1
)

model.fit(X_train, y_train)


# ----------------------------------
# EVALUATION
# ----------------------------------

predictions = model.predict(X_test)
probabilities = model.predict_proba(X_test)[:, 1]

accuracy = accuracy_score(y_test, predictions)
roc_auc = roc_auc_score(y_test, probabilities)
pr_auc = average_precision_score(y_test, probabilities)

print("\n========== MODEL RESULTS ==========")

print(f"Accuracy: {accuracy * 100:.2f}%")
print(f"ROC-AUC: {roc_auc:.4f}")
print(f"PR-AUC: {pr_auc:.4f}")

print("\nClassification Report:")

print(
    classification_report(
        y_test,
        predictions,
        target_names=["Legitimate", "Fraud"],
        zero_division=0
    )
)

print("\nConfusion Matrix:")
print(confusion_matrix(y_test, predictions))


# ----------------------------------
# FEATURE IMPORTANCE
# ----------------------------------

importance = pd.DataFrame({
    "Feature": features,
    "Importance": model.feature_importances_
})

importance = importance.sort_values(
    "Importance",
    ascending=False
)

print("\nFeature Importance:")
print(importance.to_string(index=False))


# ----------------------------------
# SAVE MODEL
# ----------------------------------

joblib.dump(model, MODEL_PATH)

metadata = {
    "model": "Random Forest",
    "dataset": "upi_behavior_dataset.csv",
    "features": features,
    "target": "is_fraud",
    "training_records": len(X_train),
    "testing_records": len(X_test),
    "split_method": "Chronological 80/20",
    "accuracy": round(float(accuracy), 4),
    "roc_auc": round(float(roc_auc), 4),
    "pr_auc": round(float(pr_auc), 4),
    "simulated_features": [],
    "warning": (
        "The dataset is synthetic. Evaluation metrics do not "
        "establish real-world fraud detection accuracy. "
        "Failed transaction history is unavailable."
    )
}

with open(METADATA_PATH, "w", encoding="utf-8") as file:
    json.dump(metadata, file, indent=4)

print("\nMODEL SAVED:", MODEL_PATH)
print("METADATA SAVED:", METADATA_PATH)
print("\nTRAINING COMPLETED")
