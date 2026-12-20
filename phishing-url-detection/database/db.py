"""Parameterized SQLite persistence helpers for scan history and dashboard metrics."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

from config import Config


def get_connection() -> sqlite3.Connection:
    db_path = Path(Config.DATABASE_PATH)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                url TEXT NOT NULL,
                hostname TEXT NOT NULL,
                status TEXT NOT NULL CHECK(status IN ('Safe', 'Suspicious', 'Phishing')),
                classification TEXT NOT NULL,
                risk_score INTEGER NOT NULL,
                confidence REAL NOT NULL,
                features_json TEXT NOT NULL,
                scanned_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def save_scan(record: Dict[str, Any]) -> int:
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO scans (
                url, hostname, status, classification, risk_score,
                confidence, features_json, scanned_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["url"],
                record["hostname"],
                record["status"],
                record["classification"],
                record["risk_score"],
                record["confidence"],
                json.dumps(record["features"]),
                record["scanned_at"],
            ),
        )
        conn.commit()
        return int(cur.lastrowid)


def fetch_history(search: str = "", status: str = "") -> List[Dict[str, Any]]:
    clauses: List[str] = []
    params: List[Any] = []
    if search:
        clauses.append("(url LIKE ? OR hostname LIKE ?)")
        like = f"%{search}%"
        params.extend([like, like])
    if status in {"Safe", "Suspicious", "Phishing"}:
        clauses.append("status = ?")
        params.append(status)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT id, url, hostname, status, classification, risk_score, confidence, scanned_at
            FROM scans
            {where_sql}
            ORDER BY id DESC
            LIMIT 200
            """,
            params,
        ).fetchall()
    return [dict(r) for r in rows]


def delete_scan(scan_id: int) -> bool:
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM scans WHERE id = ?", (scan_id,))
        conn.commit()
        return cur.rowcount > 0


def clear_history() -> int:
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM scans")
        conn.commit()
        return cur.rowcount


def fetch_statistics() -> Dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_scans,
                COALESCE(SUM(CASE WHEN status = 'Safe' THEN 1 ELSE 0 END), 0) AS safe_count,
                COALESCE(SUM(CASE WHEN status = 'Suspicious' THEN 1 ELSE 0 END), 0) AS suspicious_count,
                COALESCE(SUM(CASE WHEN status = 'Phishing' THEN 1 ELSE 0 END), 0) AS phishing_count,
                COALESCE(ROUND(AVG(risk_score), 1), 0) AS average_risk_score
            FROM scans
            """
        ).fetchone()
    return dict(row) if row else {
        "total_scans": 0,
        "safe_count": 0,
        "suspicious_count": 0,
        "phishing_count": 0,
        "average_risk_score": 0,
    }
