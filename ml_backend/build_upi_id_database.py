
import pandas as pd
import json
from pathlib import Path

DATASET_PATH = Path("datasets/upi_id_dataset.csv")
OUTPUT_PATH = Path("datasets/upi_id_database.json")

df = pd.read_csv(DATASET_PATH)

records = {}

for _, row in df.iterrows():

    transaction = {
        "transactionId": row["Transaction ID"],
        "timestamp": str(row["Timestamp"]),
        "amount": float(row["Amount (INR)"]),
        "status": str(row["Status"]).upper()
    }

    sender_id = str(row["Sender UPI ID"]).strip().lower()
    receiver_id = str(row["Receiver UPI ID"]).strip().lower()

    sender_record = {
        "upiId": sender_id,
        "name": str(row["Sender Name"]),
        "role": "SENDER",
        **transaction
    }

    receiver_record = {
        "upiId": receiver_id,
        "name": str(row["Receiver Name"]),
        "role": "RECEIVER",
        **transaction
    }

    records.setdefault(sender_id, []).append(sender_record)
    records.setdefault(receiver_id, []).append(receiver_record)

OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

with open(OUTPUT_PATH, "w", encoding="utf-8") as file:
    json.dump(records, file, indent=2, ensure_ascii=False)

print("UPI database created successfully!")
print("Unique UPI IDs:", len(records))
print("Output:", OUTPUT_PATH)
