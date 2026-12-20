"""Train and persist the Random Forest phishing URL classifier using Scikit-learn and Joblib."""

from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

from config import Config
from ml.feature_extraction import FEATURE_ORDER, extract_features, features_to_vector


def train_model() -> None:
    dataset_path = Path(Config.DATASET_PATH)
    if not dataset_path.exists():
        raise FileNotFoundError(
            f"Dataset not found at {dataset_path}. Copy phishing_urls_sample.csv into dataset/ first."
        )

    df = pd.read_csv(dataset_path).dropna(subset=["url", "label"])
    X_rows = []
    y_rows = []
    for _, row in df.iterrows():
        feats, _, _ = extract_features(str(row["url"]))
        X_rows.append(features_to_vector(feats))
        y_rows.append(int(row["label"]))

    X = np.array(X_rows, dtype=float)
    y = np.array(y_rows, dtype=int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        min_samples_split=3,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    print(f"Dataset size: {len(y)} URLs ({len(y_train)} train / {len(y_test)} test)")
    print(f"Accuracy : {accuracy_score(y_test, y_pred):.4f}")
    print(f"Precision: {precision_score(y_test, y_pred, zero_division=0):.4f}")
    print(f"Recall   : {recall_score(y_test, y_pred, zero_division=0):.4f}")
    print(f"F1-Score : {f1_score(y_test, y_pred, zero_division=0):.4f}")
    print("Confusion Matrix:")
    print(confusion_matrix(y_test, y_pred))

    model_path = Path(Config.MODEL_PATH)
    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "features": FEATURE_ORDER}, model_path)
    print(f"Saved trained model to {model_path}")


if __name__ == "__main__":
    train_model()
