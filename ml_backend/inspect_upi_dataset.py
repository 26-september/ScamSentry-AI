
import pandas as pd
from pathlib import Path

file_path = Path("datasets/upi_fraud_dataset.csv")

df = pd.read_csv(file_path)

print("\n===== DATASET SHAPE =====")
print(df.shape)

print("\n===== COLUMN NAMES =====")
print(df.columns.tolist())

print("\n===== FIRST 10 RECORDS =====")
print(df.head(10).to_string())

print("\n===== DATA TYPES =====")
print(df.dtypes)

print("\n===== MISSING VALUES =====")
print(df.isnull().sum())

print("\n===== FRAUD LABEL COUNTS =====")
if "fraud_risk" in df.columns:
    print(df["fraud_risk"].value_counts(dropna=False))
else:
    print("fraud_risk column not found")

print("\n===== UPI NUMBER ANALYSIS =====")

print("Unique UPI numbers:", df["upi_number"].nunique())
print("Duplicate UPI number records:", df["upi_number"].duplicated().sum())

print("\n===== FRAUD LABELS PER UPI NUMBER =====")

upi_summary = df.groupby("upi_number").agg(
    total_transactions=("fraud_risk", "count"),
    fraud_transactions=("fraud_risk", "sum"),
    unique_labels=("fraud_risk", "nunique")
)

print(upi_summary.head(15).to_string())

print("\n===== NUMBERS WITH BOTH LABELS =====")
print(upi_summary[upi_summary["unique_labels"] > 1].head(15).to_string())

print("\n===== FRAUD PERCENTAGE =====")
print(round(df["fraud_risk"].mean() * 100, 2), "%")

print("\n===== FRAUD BY TRANSACTION CATEGORY =====")
print(
    df.groupby("category")["fraud_risk"]
    .agg(["count", "sum", "mean"])
    .to_string()
)

print("\n===== TRANSACTION AMOUNT STATISTICS =====")
print(
    df.groupby("fraud_risk")["trans_amount"]
    .describe()
    .to_string()
)

print("\n===== FRAUD BY TRANSACTION HOUR =====")
print(
    df.groupby("trans_hour")["fraud_risk"]
    .agg(["count", "sum", "mean"])
    .to_string()
)
