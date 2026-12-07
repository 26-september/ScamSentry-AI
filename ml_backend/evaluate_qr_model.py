
import tensorflow as tf
import numpy as np
from pathlib import Path
from sklearn.metrics import classification_report, confusion_matrix

BASE_DIR = Path(__file__).resolve().parent
DATASET_DIR = BASE_DIR / "datasets" / "qr"
MODEL_PATH = BASE_DIR / "models" / "qr_classifier.keras"

model = tf.keras.models.load_model(MODEL_PATH)

val_ds = tf.keras.utils.image_dataset_from_directory(
    DATASET_DIR,
    validation_split=0.2,
    subset="validation",
    seed=42,
    image_size=(128, 128),
    batch_size=16,
    label_mode="binary",
    shuffle=True
)

class_names = val_ds.class_names

# Predict and collect labels in the SAME pass
y_true = []
y_pred = []

for images, labels in val_ds:
    predictions = model(images, training=False).numpy().flatten()

    y_true.extend(labels.numpy().flatten().astype(int))
    y_pred.extend((predictions >= 0.5).astype(int))

y_true = np.array(y_true)
y_pred = np.array(y_pred)

print("\nCLASSIFICATION REPORT")
print(classification_report(
    y_true,
    y_pred,
    labels=[0, 1],
    target_names=class_names,
    zero_division=0
))

print("\nCONFUSION MATRIX")
print(confusion_matrix(y_true, y_pred, labels=[0, 1]))

print("\nOVERALL ACCURACY:")
print(f"{np.mean(y_true == y_pred) * 100:.2f}%")
