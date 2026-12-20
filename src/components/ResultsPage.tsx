import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchScanById, formatTimestamp } from '../lib/api';
import type { ScanRecord } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface ResultsPageProps {
  scanId: number;
  onNavigate: (path: string) => void;
}

export function ResultsPage({ scanId, onNavigate }: ResultsPageProps) {
  const [record, setRecord] = useState<ScanRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchScanById(scanId)
      .then((data) => {
        if (active) setRecord(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load scan result.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scanId]);

  const handleCopySummary = async () => {
    if (!record) return;
    const summary = [
      `Phishing URL Detection Report (#${record.id})`,
      `URL: ${record.url}`,
      `Status: ${record.status} (${record.classification})`,
      `Risk Score: ${record.risk_score}/100`,
      `Confidence: ${record.confidence}%`,
      `Scanned At: ${formatTimestamp(record.scanned_at)}`,
      `Model: ${record.model_name}`,
      `Suspicious Indicators: ${record.suspicious_indicators.length}`,
      ...record.suspicious_indicators.map((i) => `- ${i.title}: ${i.detail}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-6">
          <div className="h-6 w-40 rounded bg-[#111C33]" />
          <div className="h-44 rounded-xl bg-[#0C1425]" />
          <div className="grid gap-6 md:grid-cols-2">
            <div className="h-56 rounded-xl bg-[#0C1425]" />
            <div className="h-56 rounded-xl bg-[#0C1425]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h1 className="font-display text-2xl font-bold text-[#EDF2F9]">
          Scan Report Unavailable
        </h1>
        <p className="mt-3 text-sm text-[#8FA4C2]">
          {error ?? 'The requested scan record could not be found in the database.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('/scanner')}
            className="rounded-md bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#060B16] hover:bg-[#06B6D4] cursor-pointer"
          >
            Scan a New URL
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/history')}
            className="rounded-md border border-[#1B2A46] px-5 py-2.5 text-sm font-semibold text-[#EDF2F9] hover:border-[#22D3EE] cursor-pointer"
          >
            Back to History
          </button>
        </div>
      </div>
    );
  }

  const gaugeColor =
    record.status === 'Phishing'
      ? '#EF4444'
      : record.status === 'Suspicious'
        ? '#F59E0B'
        : '#10B981';

  const statusTextColor =
    record.status === 'Phishing'
      ? 'text-red-400'
      : record.status === 'Suspicious'
        ? 'text-amber-400'
        : 'text-emerald-400';

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (record.risk_score / 100) * circumference;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Breadcrumb actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/scanner')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#8FA4C2] transition-colors hover:text-[#EDF2F9] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Scan Another URL</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#1B2A46] bg-[#0C1425] px-4 py-2 text-xs font-semibold text-[#EDF2F9] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE] cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied Report' : 'Copy Report'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="inline-flex min-h-[40px] items-center rounded-md bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#060B16] transition-colors hover:bg-[#06B6D4] cursor-pointer"
          >
            View Dashboard
          </button>
        </div>
      </div>

      {/* Summary Verdict Banner */}
      <section className="mt-6 rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#8FA4C2]">
              <StatusIndicator status={record.status} size="lg" />
              <span aria-hidden="true">·</span>
              <span>Report #{record.id}</span>
              <span aria-hidden="true">·</span>
              <span>{formatTimestamp(record.scanned_at)}</span>
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-[#EDF2F9] sm:text-3xl">
              {record.classification}
            </h1>

            {/* Safe plain-text URL rendering (never clickable) */}
            <div className="overflow-x-auto rounded-md border border-[#1B2A46] bg-[#060B16] px-4 py-3">
              <p className="font-mono text-sm text-[#EDF2F9] break-all">
                {record.url}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 pt-2 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#8FA4C2]">Parsed Hostname</p>
                <p className="mt-1 truncate font-mono text-sm text-[#EDF2F9]">
                  {record.hostname}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8FA4C2]">Detection Confidence</p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#EDF2F9] tabular-nums">
                  {record.confidence.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8FA4C2]">Model Used</p>
                <p className="mt-1 text-sm text-[#EDF2F9]">
                  {record.model_name}
                </p>
              </div>
            </div>
          </div>

          {/* Radial Risk Score Gauge */}
          <div className="flex flex-col items-center justify-center rounded-lg border border-[#1B2A46] bg-[#060B16] px-8 py-6">
            <div className="relative flex h-32 w-32 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  stroke="#1B2A46"
                  strokeWidth="10"
                  fill="none"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  stroke={gaugeColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  fill="none"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`font-mono text-3xl font-bold tabular-nums ${statusTextColor}`}>
                  {record.risk_score}
                </span>
                <span className="text-[11px] text-[#8FA4C2]">of 100</span>
              </div>
            </div>
            <p className="mt-3 text-xs font-medium text-[#8FA4C2]">Risk Score</p>
            <p className="mt-1 font-mono text-[11px] text-[#6F86A8] tabular-nums">
              P(phish) {(record.phishing_probability * 100).toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Mandatory probabilistic disclaimer */}
        <div className="mt-6 flex items-start gap-3 border-t border-[#1B2A46] pt-5 text-xs leading-relaxed text-[#8FA4C2]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
          <span>
            Machine learning predictions are probabilistic estimates based on structural URL patterns and are not guaranteed proof of website safety. Newly created phishing domains or compromised legitimate sites can evade lexical analysis—always verify unexpected login or payment requests independently.
          </span>
        </div>
      </section>

      {/* Indicators Split */}
      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
          <div className="flex items-center justify-between border-b border-[#1B2A46] pb-4">
            <h2 className="font-display text-lg font-semibold text-[#EDF2F9]">
              Suspicious Indicators
            </h2>
            <span className="font-mono text-xs text-[#8FA4C2] tabular-nums">
              {record.suspicious_indicators.length} flagged
            </span>
          </div>

          {record.suspicious_indicators.length === 0 ? (
            <p className="py-6 text-sm text-[#8FA4C2]">
              No suspicious lexical indicators were triggered by this URL.
            </p>
          ) : (
            <ul className="divide-y divide-[#1B2A46]">
              {record.suspicious_indicators.map((indicator, idx) => (
                <li key={`${indicator.title}-${idx}`} className="flex items-start gap-3 py-4">
                  {indicator.severity === 'danger' ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  )}
                  <div className="space-y-1">
                    <p
                      className={`text-sm font-semibold ${
                        indicator.severity === 'danger' ? 'text-red-300' : 'text-amber-300'
                      }`}
                    >
                      {indicator.title}
                    </p>
                    <p className="text-xs leading-relaxed text-[#8FA4C2]">
                      {indicator.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
          <div className="flex items-center justify-between border-b border-[#1B2A46] pb-4">
            <h2 className="font-display text-lg font-semibold text-[#EDF2F9]">
              Safe Indicators
            </h2>
            <span className="font-mono text-xs text-[#8FA4C2] tabular-nums">
              {record.safe_indicators.length} verified
            </span>
          </div>

          {record.safe_indicators.length === 0 ? (
            <p className="py-6 text-sm text-[#8FA4C2]">
              No strong benign indicators were observed for this URL.
            </p>
          ) : (
            <ul className="divide-y divide-[#1B2A46]">
              {record.safe_indicators.map((indicator, idx) => (
                <li key={`${indicator.title}-${idx}`} className="flex items-start gap-3 py-4">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-emerald-300">
                      {indicator.title}
                    </p>
                    <p className="text-xs leading-relaxed text-[#8FA4C2]">
                      {indicator.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Complete 19-Feature Table */}
      <section className="mt-8 rounded-xl border border-[#1B2A46] bg-[#0C1425]">
        <div className="border-b border-[#1B2A46] px-6 py-5">
          <h2 className="font-display text-lg font-semibold text-[#EDF2F9]">
            Extracted URL Feature Analysis
          </h2>
          <p className="mt-1 text-xs text-[#8FA4C2]">
            All 19 lexical and structural attributes supplied to the Random Forest model.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#1B2A46] text-xs font-medium text-[#8FA4C2]">
                <th className="px-6 py-3">Feature</th>
                <th className="px-6 py-3">Observed Value</th>
                <th className="px-6 py-3">Signal</th>
                <th className="px-6 py-3">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B2A46]/70">
              {record.feature_details.map((detail) => {
                const signalLabel =
                  detail.impact === 'danger'
                    ? 'High risk'
                    : detail.impact === 'warning'
                      ? 'Caution'
                      : detail.impact === 'safe'
                        ? 'Normal'
                        : 'Informational';
                const signalColor =
                  detail.impact === 'danger'
                    ? 'text-red-400'
                    : detail.impact === 'warning'
                      ? 'text-amber-400'
                      : detail.impact === 'safe'
                        ? 'text-emerald-400'
                        : 'text-[#8FA4C2]';

                return (
                  <tr key={detail.key} className="hover:bg-[#111C33]/50">
                    <td className="px-6 py-3 font-medium text-[#EDF2F9] whitespace-nowrap">
                      {detail.label}
                    </td>
                    <td className="px-6 py-3 font-mono text-xs text-[#EDF2F9] tabular-nums whitespace-nowrap">
                      {detail.value}
                    </td>
                    <td className={`px-6 py-3 text-xs font-semibold whitespace-nowrap ${signalColor}`}>
                      {signalLabel}
                    </td>
                    <td className="px-6 py-3 text-xs text-[#8FA4C2]">
                      {detail.explanation}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
