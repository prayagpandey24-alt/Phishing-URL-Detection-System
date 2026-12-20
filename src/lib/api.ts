import type {
  HistoryItem,
  ModelMetrics,
  ScanRecord,
  StatisticsResponse,
} from '../types';

export const HERO_IMAGE = '/src/assets/images/hero_cyber_network_1797765736201.jpg';
export const ML_LATTICE_IMAGE = '/src/assets/images/feature_ml_lattice_1797765740062.jpg';
export const SHIELD_VAULT_IMAGE = '/src/assets/images/awareness_shield_vault_1797765739458.jpg';

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}.`;
    throw new Error(message);
  }
  return data as T;
}

export function validateClientUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Please enter a website URL to scan.';
  if (trimmed.length > 2048) return 'URL must be 2,048 characters or fewer.';
  if (/\s/.test(trimmed)) return 'URL must not contain spaces or line breaks.';

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return 'Only http:// and https:// web URLs are accepted.';
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Only HTTP and HTTPS protocols are supported.';
    }
    const host = parsed.hostname;
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':');
    if (!host || (!host.includes('.') && !isIp)) {
      return 'Enter a valid domain name (for example, https://example.com).';
    }
    return null;
  } catch {
    return 'Invalid URL format. Example: https://example.com/path';
  }
}

export async function scanUrl(url: string): Promise<ScanRecord> {
  const res = await fetch('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  return parseJson<ScanRecord>(res);
}

export async function fetchHistory(params?: {
  search?: string;
  status?: string;
  limit?: number;
}): Promise<{ items: HistoryItem[]; total: number }> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.status && params.status !== 'All') qs.set('status', params.status);
  if (params?.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  const res = await fetch(`/api/history${query ? `?${query}` : ''}`);
  return parseJson<{ items: HistoryItem[]; total: number }>(res);
}

export async function fetchScanById(id: number): Promise<ScanRecord> {
  const res = await fetch(`/api/history/${id}`);
  return parseJson<ScanRecord>(res);
}

export async function deleteScan(id: number): Promise<{ deleted: boolean; id: number }> {
  const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
  return parseJson<{ deleted: boolean; id: number }>(res);
}

export async function clearHistory(): Promise<{ cleared: boolean; removed: number }> {
  const res = await fetch('/api/history?confirm=true', { method: 'DELETE' });
  return parseJson<{ cleared: boolean; removed: number }>(res);
}

export async function fetchStatistics(): Promise<StatisticsResponse> {
  const res = await fetch('/api/statistics');
  return parseJson<StatisticsResponse>(res);
}

export async function fetchModelMetrics(): Promise<ModelMetrics> {
  const res = await fetch('/api/model-metrics');
  return parseJson<ModelMetrics>(res);
}

export async function retrainModel(): Promise<{ message: string; metrics: ModelMetrics }> {
  const res = await fetch('/api/model/retrain', { method: 'POST' });
  return parseJson<{ message: string; metrics: ModelMetrics }>(res);
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
