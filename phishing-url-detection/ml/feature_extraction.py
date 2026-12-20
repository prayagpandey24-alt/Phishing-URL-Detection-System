"""Feature extraction and URL validation utilities for Phishing URL Detection."""

from __future__ import annotations

import ipaddress
import math
import re
from collections import Counter
from typing import Dict, List, Tuple
from urllib.parse import urlparse

FEATURE_ORDER: List[str] = [
    "url_length",
    "domain_length",
    "path_length",
    "num_dots",
    "num_hyphens",
    "num_special_chars",
    "num_digits",
    "digit_ratio",
    "has_ip_address",
    "uses_https",
    "has_at_symbol",
    "has_double_slash_redirect",
    "subdomain_count",
    "suspicious_keyword_count",
    "is_url_shortener",
    "has_suspicious_tld",
    "has_punycode_or_non_ascii",
    "hostname_entropy",
    "has_brand_impersonation",
]

SUSPICIOUS_KEYWORDS = [
    "login", "verify", "secure", "account", "update", "banking", "signin",
    "sign-in", "password", "confirm", "wallet", "paypal", "amazon", "support",
    "billing", "suspended", "unlock", "auth", "webscr", "ebay", "apple",
    "appleid", "microsoft", "office365", "netflix", "credential", "bonus",
    "claim", "urgent", "prize", "alert", "refund", "kyc", "otp", "recovery",
    "dispute", "appeal", "expired", "locked", "winner", "seed", "2fa",
]

URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
    "rebrand.ly", "cutt.ly", "rb.gy", "shorturl.at", "tiny.cc", "bl.ink", "lnkd.in",
}

SUSPICIOUS_TLDS = {
    "tk", "ml", "ga", "cf", "gq", "xyz", "top", "click", "zip", "work",
    "buzz", "rest", "loan", "support", "icu", "vip", "shop", "info", "cam",
}

MAJOR_BRANDS = {
    "paypal": ["paypal.com"],
    "apple": ["apple.com", "icloud.com"],
    "microsoft": ["microsoft.com", "live.com", "microsoftonline.com", "office.com"],
    "google": ["google.com", "youtube.com"],
    "amazon": ["amazon.com", "aws.amazon.com"],
    "netflix": ["netflix.com"],
    "chase": ["chase.com"],
    "wellsfargo": ["wellsfargo.com"],
    "bankofamerica": ["bankofamerica.com"],
    "github": ["github.com"],
    "stripe": ["stripe.com"],
    "dropbox": ["dropbox.com"],
    "linkedin": ["linkedin.com"],
    "facebook": ["facebook.com"],
    "instagram": ["instagram.com"],
}


def shannon_entropy(text: str) -> float:
    if not text:
        return 0.0
    counts = Counter(text)
    length = len(text)
    return round(-sum((c / length) * math.log2(c / length) for c in counts.values()), 3)


def is_ip_hostname(hostname: str) -> bool:
    cleaned = hostname.strip("[]")
    try:
        ipaddress.ip_address(cleaned)
        return True
    except ValueError:
        pass
    if re.fullmatch(r"0x[0-9a-f]+(\.0x[0-9a-f]+){3}", cleaned, re.IGNORECASE):
        return True
    if re.search(r"\d{1,3}-\d{1,3}-\d{1,3}-\d{1,3}", cleaned):
        return True
    return False


def get_registrable_domain(hostname: str) -> str:
    parts = [p for p in hostname.lower().split(".") if p]
    if len(parts) <= 2:
        return ".".join(parts)
    if ".".join(parts[-2:]) in {"co.uk", "org.uk", "co.in", "com.au", "co.jp"} and len(parts) >= 3:
        return ".".join(parts[-3:])
    return ".".join(parts[-2:])


def validate_url(raw_url: str, max_length: int = 2048) -> Tuple[bool, str | None, str | None]:
    trimmed = raw_url.strip()
    if not trimmed:
        return False, None, "Please enter a website URL to scan."
    if len(trimmed) > max_length:
        return False, None, f"URL exceeds maximum length of {max_length} characters."
    if re.search(r"\s", trimmed):
        return False, None, "URL must not contain whitespace characters."

    lower = trimmed.lower()
    if lower.startswith(("javascript:", "data:", "vbscript:", "file:")):
        return False, None, "Only http:// and https:// URLs are permitted."

    candidate = trimmed if re.match(r"^https?://", trimmed, re.IGNORECASE) else f"https://{trimmed}"
    parsed = urlparse(candidate)
    if parsed.scheme not in {"http", "https"}:
        return False, None, "Only HTTP and HTTPS protocols are supported."
    if not parsed.hostname or ("." not in parsed.hostname and not is_ip_hostname(parsed.hostname)):
        return False, None, "Please provide a valid domain name or IP address."

    normalized = trimmed if re.match(r"^https?://", trimmed, re.IGNORECASE) else candidate
    return True, normalized, None


def extract_features(url: str) -> Tuple[Dict[str, float], List[str], str | None]:
    normalized = url if re.match(r"^https?://", url, re.IGNORECASE) else f"https://{url}"
    parsed = urlparse(normalized)
    hostname = (parsed.hostname or "").lower()
    reg_domain = hostname if is_ip_hostname(hostname) else get_registrable_domain(hostname)
    path_query = f"{parsed.path}{('?' + parsed.query) if parsed.query else ''}"
    url_lower = normalized.lower()
    authority = normalized.split("://", 1)[1].split("/", 1)[0]

    num_digits = sum(c.isdigit() for c in normalized)
    url_len = len(normalized)
    has_ip = 1 if is_ip_hostname(hostname) else 0
    uses_https = 1 if parsed.scheme == "https" else 0
    has_at = 1 if "@" in url else 0
    has_redirect = 1 if normalized.find("//", 8) != -1 else 0

    subdomain_count = 0
    if not has_ip:
        clean_host = hostname.removeprefix("www.")
        reg = get_registrable_domain(clean_host)
        if len(clean_host) > len(reg):
            subdomain_count = len([p for p in clean_host[: -(len(reg) + 1)].split(".") if p])

    matched_keywords = [kw for kw in SUSPICIOUS_KEYWORDS if kw in url_lower]
    is_shortener = 1 if hostname.removeprefix("www.") in URL_SHORTENERS else 0
    tld = hostname.split(".")[-1] if "." in hostname else ""
    has_sus_tld = 1 if (not has_ip and tld in SUSPICIOUS_TLDS) else 0
    has_punycode = 1 if ("xn--" in hostname or any(ord(c) > 127 for c in authority)) else 0

    impersonated_brand = None
    has_brand_spoof = 0
    for brand, official_domains in MAJOR_BRANDS.items():
        if brand in authority.lower() or brand in hostname:
            if not any(reg_domain == d or reg_domain.endswith(f".{d}") for d in official_domains):
                has_brand_spoof = 1
                impersonated_brand = brand
                break

    features: Dict[str, float] = {
        "url_length": float(url_len),
        "domain_length": float(len(hostname)),
        "path_length": float(len(path_query)),
        "num_dots": float(normalized.count(".")),
        "num_hyphens": float(hostname.count("-")),
        "num_special_chars": float(len(re.findall(r"[?=&%_~!$*;]", normalized))),
        "num_digits": float(num_digits),
        "digit_ratio": round(num_digits / max(url_len, 1), 3),
        "has_ip_address": float(has_ip),
        "uses_https": float(uses_https),
        "has_at_symbol": float(has_at),
        "has_double_slash_redirect": float(has_redirect),
        "subdomain_count": float(subdomain_count),
        "suspicious_keyword_count": float(len(matched_keywords)),
        "is_url_shortener": float(is_shortener),
        "has_suspicious_tld": float(has_sus_tld),
        "has_punycode_or_non_ascii": float(has_punycode),
        "hostname_entropy": shannon_entropy(hostname.removeprefix("www.")),
        "has_brand_impersonation": float(has_brand_spoof),
    }
    return features, matched_keywords, impersonated_brand


def features_to_vector(features: Dict[str, float]) -> List[float]:
    return [features[name] for name in FEATURE_ORDER]
