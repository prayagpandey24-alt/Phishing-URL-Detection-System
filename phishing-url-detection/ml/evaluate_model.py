"""Evaluate the persisted Joblib Random Forest model on the labeled CSV dataset."""

from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split

from config import Config
from ml.feature_extraction import extract_features, features_to_vector


def evaluate() -> None:
    model_path = Path(Config.MODEL_PATH)
    if not model_path.exists():
        raise FileNotFoundError(
            f"Trained model not found at {model_path}. Run `python -m ml.train_model` first."
        )

    artifact = joblib.load(model_path)
    model = artifact["model"]
    df = pd.read_csv(Config.DATASET_PATH).dropna(subset=["url", "label"])

    X = np.array([features_to_vector(extract_features(str(u))[0]) for u in df["url"]])
    y = df["label"].astype(int).to_numpy()
    _, X_test, _, y_test = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)

    preds = model.predict(X_test)
    print("Classification Report:")
    print(classification_report(y_test, preds, target_names=["Legitimate", "Phishing"]))
    print("Confusion Matrix:")
    print(confusion_matrix(y_test, preds))


if __name__ == "__main__":
    evaluate()
