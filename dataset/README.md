# Dataset Documentation

## Included Sample Dataset (`phishing_urls_sample.csv`)

This repository includes a balanced, labeled 265-URL sample dataset for reproducible training, testing, and evaluation:

- **Format**: CSV with two columns: `url,label`
  - `0` = Legitimate / benign URL
  - `1` = Phishing / suspicious lure URL
- **Coverage**: Standard HTTPS domains, documentation sites, e-commerce paths, raw IPv4/hex-IP hosts, embedded `@` credential obfuscation, subdomain stacking, punycode (`xn--`), URL shorteners, high-risk TLDs, and brand impersonation lures.

## Recommended Public Datasets for Production Training

For larger-scale evaluation and lower generalization variance, download and merge labeled public corpora into the same `url,label` CSV format:

1. **PhishTank** — https://www.phishtank.com/ (community-verified active phishing URLs)
2. **OpenPhish** — https://openphish.com/ (phishing intelligence feed)
3. **UCI Phishing Websites Dataset** — https://archive.ics.uci.edu/dataset/327/phishing+websites
4. **Tranco Top Sites** — https://tranco-list.eu/ (research-grade list of legitimate domains)

After expanding `dataset/phishing_urls_sample.csv`, retrain the model via:
- Live Node/Express app: click **Retrain Model** on the Dashboard or send `POST /api/model/retrain`.
- Companion Python/Flask app: run `python -m ml.train_model` inside `phishing-url-detection/`.
