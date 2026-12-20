"""Flask backend for the Phishing URL Detection System."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

import joblib
import numpy as np
from flask import Flask, jsonify, render_template, request

from config import Config
from database.db import clear_history, delete_scan, fetch_history, fetch_statistics, init_db, save_scan
from ml.feature_extraction import extract_features, features_to_vector, validate_url

app = Flask(__name__)
app.config.from_object(Config)
init_db()


def load_model():
    model_path = Path(Config.MODEL_PATH)
    if not model_path.exists():
        return None
    return joblib.load(model_path)["model"]


MODEL = load_model()


@app.after_request
def apply_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/scanner")
def scanner():
    return render_template("scanner.html")


@app.get("/dashboard")
def dashboard():
    return render_template("dashboard.html")


@app.get("/history")
def history_page():
    return render_template("history.html")


@app.get("/security-tips")
def security_tips():
    return render_template("security_tips.html")


@app.post("/api/scan")
def api_scan():
    if MODEL is None:
        return jsonify({
            "error": "Model file not loaded. Run `python -m ml.train_model` to train phishing_model.pkl first."
        }), 503

    payload = request.get_json(silent=True) or {}
    raw_url = payload.get("url", "")
    if not isinstance(raw_url, str):
        return jsonify({"error": "URL must be a text string."}), 400

    ok, normalized, err = validate_url(raw_url, Config.MAX_URL_LENGTH)
    if not ok or not normalized:
        return jsonify({"error": err or "Invalid URL."}), 400

    features, matched_keywords, impersonated_brand = extract_features(normalized)
    vector = np.array([features_to_vector(features)], dtype=float)
    probs = MODEL.predict_proba(vector)[0]
    phish_prob = float(probs[1])
    risk_score = max(0, min(100, round(phish_prob * 100)))

    if phish_prob >= 0.65:
        status = "Phishing"
        classification = "High-Risk Phishing / Malicious"
        confidence = round(phish_prob * 100, 1)
    elif phish_prob >= 0.35:
        status = "Suspicious"
        classification = "Suspicious / Needs Caution"
        confidence = round((1 - abs(phish_prob - 0.5) * 2) * 35 + 50, 1)
    else:
        status = "Safe"
        classification = "Safe / Legitimate"
        confidence = round((1 - phish_prob) * 100, 1)

    record = {
        "url": normalized,
        "hostname": (urlparse(normalized).hostname or "").lower(),
        "status": status,
        "classification": classification,
        "risk_score": risk_score,
        "confidence": confidence,
        "phishing_probability": round(phish_prob, 4),
        "features": features,
        "matched_keywords": matched_keywords,
        "impersonated_brand": impersonated_brand,
        "scanned_at": datetime.now(timezone.utc).isoformat(),
    }
    record["id"] = save_scan(record)
    return jsonify(record), 201


@app.get("/api/history")
def api_history():
    search = request.args.get("search", "").strip()
    status = request.args.get("status", "").strip()
    items = fetch_history(search=search, status=status)
    return jsonify({"items": items, "total": len(items)})


@app.delete("/api/history/<int:scan_id>")
def api_delete_history(scan_id: int):
    if not delete_scan(scan_id):
        return jsonify({"error": "Scan record not found."}), 404
    return jsonify({"deleted": True, "id": scan_id})


@app.delete("/api/history")
def api_clear_history():
    if request.args.get("confirm") != "true":
        return jsonify({"error": "Explicit confirmation (?confirm=true) required."}), 400
    removed = clear_history()
    return jsonify({"cleared": True, "removed": removed})


@app.get("/api/statistics")
def api_statistics():
    return jsonify(fetch_statistics())


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=Config.DEBUG)
