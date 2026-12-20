import { Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  clearHistory,
  deleteScan,
  fetchHistory,
  formatTimestamp,
} from '../lib/api';
import type { HistoryItem } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface HistoryPageProps {
  onNavigate: (path: string) => void;
}

const FILTER_OPTIONS = ['All', 'Safe', 'Suspicious', 'Phishing'] as const;

export function HistoryPage({ onNavigate }: HistoryPageProps) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof FILTER_OPTIONS)[number]>('All');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHistory({
        search: search.trim() || undefined,
        status: statusFilter,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load scan history.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadHistory();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await deleteScan(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete record.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await clearHistory();
      setItems([]);
      setConfirmClearOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear scan history.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[#22D3EE]">SQLite Audit Log</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#EDF2F9]">
            Scan History
          </h1>
          <p className="mt-2 text-sm text-[#8FA4C2]">
            Search, filter, inspect, or remove previously analyzed URL records stored in SQLite.
          </p>
        </div>

        <button
          type="button"
          disabled={items.length === 0 || clearing}
          onClick={() => setConfirmClearOpen(true)}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-red-500/40 bg-[#0C1425] px-4 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear History</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="history-search" className="sr-only">
            Search scanned URLs
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8FA4C2]"
            aria-hidden="true"
          />
          <input
            id="history-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search URL or hostname..."
            className="w-full rounded-md border border-[#1B2A46] bg-[#0C1425] py-2.5 pl-10 pr-9 text-sm text-[#EDF2F9] placeholder-[#647B9C] focus:border-[#22D3EE] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8FA4C2] hover:text-[#EDF2F9] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Interactive segmented filter control */}
        <div
          role="group"
          aria-label="Filter scans by classification"
          className="inline-flex items-center gap-1 self-start rounded-lg border border-[#1B2A46] bg-[#0C1425] p-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = statusFilter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setStatusFilter(option)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#111C33] text-[#22D3EE]'
                    : 'text-[#8FA4C2] hover:text-[#EDF2F9]'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="mt-4 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      {/* History Table */}
      <div className="mt-6 rounded-xl border border-[#1B2A46] bg-[#0C1425]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-[#111C33]/60" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <h2 className="font-display text-lg font-semibold text-[#EDF2F9]">
              {search || statusFilter !== 'All'
                ? 'No matching scan records'
                : 'Scan history is empty'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#8FA4C2]">
              {search || statusFilter !== 'All'
                ? 'Try adjusting your search query or switching the status filter.'
                : 'Run a URL scan to save detailed analysis reports in SQLite.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/scanner')}
              className="mt-6 inline-flex min-h-[42px] items-center rounded-md bg-[#22D3EE] px-5 py-2 text-sm font-semibold text-[#060B16] hover:bg-[#06B6D4] cursor-pointer"
            >
              Scan a URL
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#1B2A46] text-xs font-medium text-[#8FA4C2]">
                  <th className="px-6 py-3.5">URL</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Risk Score</th>
                  <th className="px-6 py-3.5 text-right">Confidence</th>
                  <th className="px-6 py-3.5 text-right">Scanned At</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2A46]/70">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-[#111C33]/50"
                  >
                    <td className="max-w-[340px] px-6 py-4">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/results/${item.id}`)}
                        className="block w-full truncate text-left font-mono text-xs text-[#EDF2F9] hover:text-[#22D3EE] cursor-pointer"
                        title={item.url}
                      >
                        {item.url}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <StatusIndicator status={item.status} />
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-xs text-[#EDF2F9] tabular-nums">
                      {item.risk_score}/100
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-xs text-[#8FA4C2] tabular-nums">
                      {item.confidence.toFixed(1)}%
                    </td>
                    <td className="px-6 py-4 text-right text-xs text-[#8FA4C2] tabular-nums whitespace-nowrap">
                      {formatTimestamp(item.scanned_at)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/results/${item.id}`)}
                          className="text-xs font-semibold text-[#22D3EE] hover:text-cyan-300 cursor-pointer"
                        >
                          Report
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => void handleDelete(item.id)}
                          aria-label={`Delete scan record ${item.id}`}
                          className="text-[#8FA4C2] transition-colors hover:text-red-400 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal (no window.confirm) */}
      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
            <h2 id="clear-history-title" className="font-display text-lg font-semibold text-[#EDF2F9]">
              Clear all scan history?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8FA4C2]">
              This permanently removes all saved URL scan records from the SQLite database. Dashboard totals will reset to zero. This action cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={clearing}
                onClick={() => setConfirmClearOpen(false)}
                className="min-h-[40px] rounded-md border border-[#1B2A46] px-4 py-2 text-xs font-semibold text-[#EDF2F9] hover:border-[#8FA4C2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={() => void handleClearAll()}
                className="min-h-[40px] rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-60 cursor-pointer"
              >
                {clearing ? 'Clearing...' : 'Confirm Clear'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
