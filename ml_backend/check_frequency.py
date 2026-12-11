
import pandas as pd

df = pd.read_csv("datasets/upi_behavior_dataset.csv")
df["timestamp"] = pd.to_datetime(df["timestamp"])
df = df.sort_values(["sender_id", "timestamp"]).copy()

df["previous_24h_transactions"] = 0

for sender, group in df.groupby("sender_id"):
    times = group["timestamp"].tolist()
    counts = []

    for current_time in times:
        count = sum(
            current_time - pd.Timedelta(hours=24) <= t < current_time
            for t in times
        )
        counts.append(count)

    df.loc[group.index, "previous_24h_transactions"] = counts

print("\nFraud by previous 24-hour transaction frequency:")
result = df.groupby("previous_24h_transactions")["is_fraud"].agg(
    transaction_count="count",
    fraud_count="sum",
    fraud_rate="mean"
)

result["fraud_rate"] = (result["fraud_rate"] * 100).round(2)

print(result.to_string())
