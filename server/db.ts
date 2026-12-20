import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  ClassificationStatus,
  FeatureDetail,
  HistoryItem,
  ScanRecord,
  SecurityIndicator,
  StatisticsResponse,
  UrlFeatures,
} from '../src/types.ts';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'phishguard.db');

let dbInstance: DatabaseSync | null = null;

export function getDatabase(): DatabaseSync {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      hostname TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Safe', 'Suspicious', 'Phishing')),
      classification TEXT NOT NULL,
      risk_score INTEGER NOT NULL,
      confidence REAL NOT NULL,
      phishing_probability REAL NOT NULL,
      legitimate_probability REAL NOT NULL,
      features_json TEXT NOT NULL,
      feature_details_json TEXT NOT NULL,
      suspicious_indicators_json TEXT NOT NULL,
      safe_indicators_json TEXT NOT NULL,
      model_name TEXT NOT NULL,
      scanned_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_scans_status ON scans(status);
    CREATE INDEX IF NOT EXISTS idx_scans_scanned_at ON scans(scanned_at DESC);
  `);
  dbInstance = db;
  return db;
}

interface RawScanRow {
  id: number;
  url: string;
  hostname: string;
  status: ClassificationStatus;
  classification: string;
  risk_score: number;
  confidence: number;
  phishing_probability: number;
  legitimate_probability: number;
  features_json: string;
  feature_details_json: string;
  suspicious_indicators_json: string;
  safe_indicators_json: string;
  model_name: string;
  scanned_at: string;
}

function rowToRecord(row: RawScanRow): ScanRecord {
  return {
    id: row.id,
    url: row.url,
    hostname: row.hostname,
    status: row.status,
    classification: row.classification,
    risk_score: row.risk_score,
    confidence: row.confidence,
    phishing_probability: row.phishing_probability,
    legitimate_probability: row.legitimate_probability,
    features: JSON.parse(row.features_json) as UrlFeatures,
    feature_details: JSON.parse(row.feature_details_json) as FeatureDetail[],
    suspicious_indicators: JSON.parse(row.suspicious_indicators_json) as SecurityIndicator[],
    safe_indicators: JSON.parse(row.safe_indicators_json) as SecurityIndicator[],
    model_name: row.model_name,
    scanned_at: row.scanned_at,
  };
}

export function insertScan(record: Omit<ScanRecord, 'id'>): ScanRecord {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO scans (
      url, hostname, status, classification, risk_score, confidence,
      phishing_probability, legitimate_probability, features_json,
      feature_details_json, suspicious_indicators_json, safe_indicators_json,
      model_name, scanned_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    record.url,
    record.hostname,
    record.status,
    record.classification,
    record.risk_score,
    record.confidence,
    record.phishing_probability,
    record.legitimate_probability,
    JSON.stringify(record.features),
    JSON.stringify(record.feature_details),
    JSON.stringify(record.suspicious_indicators),
    JSON.stringify(record.safe_indicators),
    record.model_name,
    record.scanned_at,
  );

  return {
    ...record,
    id: Number(result.lastInsertRowid),
  };
}

export function getScanById(id: number): ScanRecord | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM scans WHERE id = ?');
  const row = stmt.get(id) as unknown as RawScanRow | undefined;
  return row ? rowToRecord(row) : null;
}

export function listScans(options: {
  search?: string;
  status?: string;
  limit?: number;
}): HistoryItem[] {
  const db = getDatabase();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (options.search && options.search.trim().length > 0) {
    const q = `%${options.search.trim()}%`;
    conditions.push('(url LIKE ? OR hostname LIKE ? OR classification LIKE ?)');
    params.push(q, q, q);
  }

  if (
    options.status &&
    ['Safe', 'Suspicious', 'Phishing'].includes(options.status)
  ) {
    conditions.push('status = ?');
    params.push(options.status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = Math.max(1, Math.min(500, options.limit ?? 200));
  params.push(limit);

  const stmt = db.prepare(`
    SELECT id, url, hostname, status, classification, risk_score, confidence, scanned_at
    FROM scans
    ${whereClause}
    ORDER BY id DESC
    LIMIT ?
  `);

  return stmt.all(...params) as unknown as HistoryItem[];
}

export function deleteScanById(id: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM scans WHERE id = ?');
  const result = stmt.run(id);
  return Number(result.changes) > 0;
}

export function clearAllScans(): number {
  const db = getDatabase();
  const result = db.prepare('DELETE FROM scans').run();
  return Number(result.changes);
}

export function getStatistics(): StatisticsResponse {
  const db = getDatabase();

  const summary = db
    .prepare(`
      SELECT
        COUNT(*) as total_scans,
        SUM(CASE WHEN status = 'Safe' THEN 1 ELSE 0 END) as safe_count,
        SUM(CASE WHEN status = 'Suspicious' THEN 1 ELSE 0 END) as suspicious_count,
        SUM(CASE WHEN status = 'Phishing' THEN 1 ELSE 0 END) as phishing_count,
        AVG(risk_score) as avg_risk
      FROM scans
    `)
    .get() as unknown as {
      total_scans: number;
      safe_count: number | null;
      suspicious_count: number | null;
      phishing_count: number | null;
      avg_risk: number | null;
    };

  const recentScans = listScans({ limit: 8 });

  const bucketRows = db
    .prepare(`
      SELECT
        SUM(CASE WHEN risk_score BETWEEN 0 AND 20 THEN 1 ELSE 0 END) as b0,
        SUM(CASE WHEN risk_score BETWEEN 21 AND 40 THEN 1 ELSE 0 END) as b1,
        SUM(CASE WHEN risk_score BETWEEN 41 AND 60 THEN 1 ELSE 0 END) as b2,
        SUM(CASE WHEN risk_score BETWEEN 61 AND 80 THEN 1 ELSE 0 END) as b3,
        SUM(CASE WHEN risk_score BETWEEN 81 AND 100 THEN 1 ELSE 0 END) as b4
      FROM scans
    `)
    .get() as unknown as {
      b0: number | null;
      b1: number | null;
      b2: number | null;
      b3: number | null;
      b4: number | null;
    };

  const timelineRows = db
    .prepare(`
      SELECT
        substr(scanned_at, 1, 10) as day,
        SUM(CASE WHEN status = 'Safe' THEN 1 ELSE 0 END) as safe,
        SUM(CASE WHEN status = 'Suspicious' THEN 1 ELSE 0 END) as suspicious,
        SUM(CASE WHEN status = 'Phishing' THEN 1 ELSE 0 END) as phishing
      FROM scans
      GROUP BY day
      ORDER BY day DESC
      LIMIT 14
    `)
    .all() as unknown as { day: string; safe: number; suspicious: number; phishing: number }[];

  const indicatorRows = db
    .prepare(`
      SELECT suspicious_indicators_json
      FROM scans
      ORDER BY id DESC
      LIMIT 200
    `)
    .all() as unknown as { suspicious_indicators_json: string }[];

  const indicatorCounts = new Map<string, number>();
  for (const row of indicatorRows) {
    try {
      const list = JSON.parse(row.suspicious_indicators_json) as SecurityIndicator[];
      for (const item of list) {
        const key = item.title.replace(/\s*\([^)]*\)\s*/g, '').trim();
        indicatorCounts.set(key, (indicatorCounts.get(key) ?? 0) + 1);
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  const topIndicators = Array.from(indicatorCounts.entries())
    .map(([title, count]) => ({ title, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    total_scans: summary.total_scans ?? 0,
    safe_count: summary.safe_count ?? 0,
    suspicious_count: summary.suspicious_count ?? 0,
    phishing_count: summary.phishing_count ?? 0,
    average_risk_score: Math.round((summary.avg_risk ?? 0) * 10) / 10,
    recent_scans: recentScans,
    risk_buckets: [
      { label: '0–20', count: bucketRows.b0 ?? 0 },
      { label: '21–40', count: bucketRows.b1 ?? 0 },
      { label: '41–60', count: bucketRows.b2 ?? 0 },
      { label: '61–80', count: bucketRows.b3 ?? 0 },
      { label: '81–100', count: bucketRows.b4 ?? 0 },
    ],
    timeline: timelineRows.reverse().map((r) => ({
      date: r.day,
      safe: r.safe,
      suspicious: r.suspicious,
      phishing: r.phishing,
    })),
    top_indicators: topIndicators,
  };
}
