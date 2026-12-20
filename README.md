# Phishing URL Detection System

A full-stack cybersecurity web application that analyzes website URLs using a trained **Random Forest Classifier**, 19 structural/lexical URL features, and persistent **SQLite** scan history.

## Runtime Architecture

This repository ships two complete, aligned implementations sharing the exact same 19-feature extraction specification and labeled dataset:

1. **Live Web Preview (Root Directory — React + Vite + Express + TypeScript + `node:sqlite` + Chart.js)**
   - Runs directly in Node.js v22+ with zero external database setup.
   - Trains and persists a pure TypeScript Random Forest ensemble (`server/models/phishing_model.json`) using Gini impurity splitting, bootstrap aggregation, and stratified hold-out evaluation.
   - Persists every scan in SQLite (`data/phishguard.db`) using parameterized queries.

2. **Companion Python / Flask Portfolio Edition (`phishing-url-detection/`)**
   - Uses **Python 3.10+**, **Flask**, **Scikit-learn**, **Pandas**, **NumPy**, **Joblib**, and **SQLite** (`phishing-url-detection/app.py`, `ml/train_model.py`, `ml/evaluate_model.py`, `ml/feature_extraction.py`, `database/db.py`).

## Key Features

- **Home Page (`/`)**: Hero scanner, hold-out model evaluation metrics, how-it-works sequence, feature overview, and security awareness callout.
- **URL Scanner (`/scanner`)**: Client- and server-side URL validation, sample test presets, and static parsing (submitted URLs are never visited or fetched).
- **Scan Results (`/results/:id`)**: Radial risk score gauge (0–100), Safe / Suspicious / Phishing verdict, detection confidence, plain-text URL display, safe & suspicious indicators, complete 19-feature breakdown table, and probabilistic disclaimer.
- **Dashboard (`/dashboard`)**: Live SQLite KPI counts, **Chart.js** classification doughnut chart, risk score distribution bar chart, Random Forest feature importance chart, confusion matrix, recent activity table, and model retrain button.
- **Scan History (`/history`)**: Searchable, filterable SQLite log with individual record deletion and in-app clear-history confirmation modal.
- **Security Awareness (`/security-tips`)**: Interactive URL Anatomy Inspector, common phishing techniques, and safe browsing checklist.

## Extracted URL Features (19)

`url_length`, `domain_length`, `path_length`, `num_dots`, `num_hyphens`, `num_special_chars`, `num_digits`, `digit_ratio`, `has_ip_address`, `uses_https`, `has_at_symbol`, `has_double_slash_redirect`, `subdomain_count`, `suspicious_keyword_count`, `is_url_shortener`, `has_suspicious_tld`, `has_punycode_or_non_ascii`, `hostname_entropy`, and `has_brand_impersonation`.

## Running Locally

### Option A: Live Full-Stack App (Node.js + Express + React)

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

### Option B: Python + Flask + Scikit-learn Edition

```bash
cd phishing-url-detection
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
mkdir -p dataset
cp ../dataset/phishing_urls_sample.csv dataset/phishing_urls_sample.csv
python -m ml.train_model
python -m ml.evaluate_model
python app.py
```

Visit `http://127.0.0.1:5000`.

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/scan` | Validates URL, runs Random Forest classifier, stores record in SQLite |
| `GET` | `/api/history` | Lists scans with optional `search`, `status`, and `limit` query params |
| `GET` | `/api/history/:id` | Retrieves full analysis record by ID |
| `DELETE` | `/api/history/:id` | Deletes a single scan record |
| `DELETE` | `/api/history?confirm=true` | Clears all scan history after confirmation |
| `GET` | `/api/statistics` | Returns live SQLite counts, risk buckets, timeline, and recent scans |
| `GET` | `/api/model-metrics` | Returns accuracy, precision, recall, F1, confusion matrix, and importances |
| `POST` | `/api/model/retrain` | Retrains the Random Forest model from `dataset/phishing_urls_sample.csv` |

## Limitations

- Predictions are based solely on static URL structure and do not inspect live HTML content, DNS records, WHOIS domain age, or SSL certificate chains.
- The bundled 265-URL sample dataset is designed for educational demonstration; retrain on a larger labeled corpus (such as PhishTank + Tranco) for production deployment.
- A low risk score does not guarantee a website is safe, especially on compromised legitimate domains.

## License

MIT License
