import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  fetchModelMetrics,
  fetchStatistics,
  formatTimestamp,
  retrainModel,
} from '../lib/api';
import type { ModelMetrics, StatisticsResponse } from '../types';
import { StatusIndicator } from './StatusIndicator';

Chart.register(
  DoughnutController,
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
);

interface DashboardPageProps {
  onNavigate: (path: string) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [stats, setStats] = useState<StatisticsResponse | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retraining, setRetraining] = useState(false);
  const [retrainNotice, setRetrainNotice] = useState<string | null>(null);

  const distCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const riskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const importanceCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, m] = await Promise.all([fetchStatistics(), fetchModelMetrics()]);
      setStats(s);
      setMetrics(m);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  // Doughnut chart: Classification distribution from SQLite
  useEffect(() => {
    if (!distCanvasRef.current || !stats || stats.total_scans === 0) return;
    const chart = new Chart(distCanvasRef.current, {
      type: 'doughnut',
      data: {
        labels: ['Safe', 'Suspicious', 'Phishing'],
        datasets: [
          {
            data: [stats.safe_count, stats.suspicious_count, stats.phishing_count],
            backgroundColor: ['#10B981', '#F59E0B', '#EF4444'],
            borderColor: '#0C1425',
            borderWidth: 3,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#CBD7E8',
              font: { family: 'DM Sans, sans-serif', size: 12 },
              padding: 16,
              usePointStyle: true,
              pointStyle: 'rectRounded',
            },
          },
          tooltip: {
            backgroundColor: '#060B16',
            borderColor: '#1B2A46',
            borderWidth: 1,
            titleColor: '#EDF2F9',
            bodyColor: '#CBD7E8',
          },
        },
      },
    });
    return () => chart.destroy();
  }, [stats]);

  // Bar chart: Risk score buckets from SQLite
  useEffect(() => {
    if (!riskCanvasRef.current || !stats || stats.total_scans === 0) return;
    const chart = new Chart(riskCanvasRef.current, {
      type: 'bar',
      data: {
        labels: stats.risk_buckets.map((b) => b.label),
        datasets: [
          {
            label: 'Scanned URLs',
            data: stats.risk_buckets.map((b) => b.count),
            backgroundColor: ['#10B981', '#34D399', '#F59E0B', '#F97316', '#EF4444'],
            borderRadius: 6,
            maxBarThickness: 48,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#060B16',
            borderColor: '#1B2A46',
            borderWidth: 1,
            titleColor: '#EDF2F9',
            bodyColor: '#CBD7E8',
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#8FA4C2', font: { family: 'JetBrains Mono, monospace', size: 11 } },
            title: {
              display: true,
              text: 'Risk Score Range',
              color: '#6F86A8',
              font: { family: 'DM Sans, sans-serif', size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: '#8FA4C2',
              precision: 0,
              font: { family: 'JetBrains Mono, monospace', size: 11 },
            },
            grid: { color: '#1B2A46' },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [stats]);

  // Horizontal bar chart: Random Forest feature importances
  useEffect(() => {
    if (!importanceCanvasRef.current || !metrics) return;
    const top = metrics.feature_importances.slice(0, 8);
    const chart = new Chart(importanceCanvasRef.current, {
      type: 'bar',
      data: {
        labels: top.map((f) => f.label),
        datasets: [
          {
            label: 'Importance (%)',
            data: top.map((f) => f.importance),
            backgroundColor: '#22D3EE',
            borderRadius: 4,
            barThickness: 18,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#060B16',
            borderColor: '#1B2A46',
            borderWidth: 1,
            titleColor: '#EDF2F9',
            bodyColor: '#CBD7E8',
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              color: '#8FA4C2',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback: (v) => `${v}%`,
            },
            grid: { color: '#1B2A46' },
          },
          y: {
            grid: { display: false },
            ticks: { color: '#CBD7E8', font: { family: 'DM Sans, sans-serif', size: 12 } },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [metrics]);

  const handleRetrain = async () => {
    setRetraining(true);
    setRetrainNotice(null);
    try {
      const res = await retrainModel();
      setMetrics(res.metrics);
      setRetrainNotice(`Model retrained (${res.metrics.accuracy.toFixed(1)}% hold-out accuracy).`);
    } catch (err) {
      setRetrainNotice(err instanceof Error ? err.message : 'Retraining failed.');
    } finally {
      setRetraining(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-56 rounded bg-[#111C33]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-[#0C1425]" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-80 rounded-xl bg-[#0C1425]" />
            <div className="h-80 rounded-xl bg-[#0C1425]" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#EDF2F9]">Dashboard Error</h1>
        <p className="mt-2 text-sm text-[#8FA4C2]">{error}</p>
        <button
          type="button"
          onClick={() => void loadData()}
          className="mt-6 rounded-md bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#060B16] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const cm = metrics?.confusion_matrix;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[#22D3EE]">Analytics &amp; Evaluation</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#EDF2F9]">
            Security Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#8FA4C2]">
            All scan metrics and charts are queried live from SQLite. Model evaluation metrics reflect the Random Forest hold-out test split.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void handleRetrain()}
            disabled={retraining}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#1B2A46] bg-[#0C1425] px-4 py-2 text-xs font-semibold text-[#EDF2F9] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${retraining ? 'animate-spin' : ''}`} />
            <span>{retraining ? 'Retraining...' : 'Retrain Model'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/scanner')}
            className="inline-flex min-h-[40px] items-center rounded-md bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#060B16] hover:bg-[#06B6D4] whitespace-nowrap cursor-pointer"
          >
            New Scan
          </button>
        </div>
      </div>

      {retrainNotice && (
        <p className="mt-4 text-xs text-[#22D3EE]" role="status">
          {retrainNotice}
        </p>
      )}

      {/* KPI Strip from SQLite */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
          <p className="text-xs font-medium text-[#8FA4C2]">Total URLs Scanned</p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#EDF2F9] tabular-nums">
            {stats?.total_scans ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6F86A8] tabular-nums">
            Avg risk score: {stats?.average_risk_score.toFixed(1) ?? '0.0'}
          </p>
        </div>

        <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
          <p className="text-xs font-medium text-emerald-400">Safe URLs Detected</p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#EDF2F9] tabular-nums">
            {stats?.safe_count ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6F86A8] tabular-nums">
            {stats && stats.total_scans > 0
              ? `${((stats.safe_count / stats.total_scans) * 100).toFixed(1)}% of total`
              : 'No scans yet'}
          </p>
        </div>

        <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
          <p className="text-xs font-medium text-amber-400">Suspicious URLs Detected</p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#EDF2F9] tabular-nums">
            {stats?.suspicious_count ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6F86A8] tabular-nums">
            {stats && stats.total_scans > 0
              ? `${((stats.suspicious_count / stats.total_scans) * 100).toFixed(1)}% of total`
              : 'No scans yet'}
          </p>
        </div>

        <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
          <p className="text-xs font-medium text-red-400">Phishing URLs Detected</p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#EDF2F9] tabular-nums">
            {stats?.phishing_count ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6F86A8] tabular-nums">
            {stats && stats.total_scans > 0
              ? `${((stats.phishing_count / stats.total_scans) * 100).toFixed(1)}% of total`
              : 'No scans yet'}
          </p>
        </div>
      </div>

      {/* Live Scan Charts OR Empty State */}
      {stats && stats.total_scans === 0 ? (
        <section className="mt-8 rounded-xl border border-[#1B2A46] bg-[#0C1425] p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-[#EDF2F9]">
            No URLs Scanned Yet
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#8FA4C2]">
            This dashboard displays real database records only. Run your first URL scan to populate the classification distribution, risk score buckets, and recent activity table.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/scanner')}
            className="mt-6 inline-flex min-h-[44px] items-center rounded-md bg-[#22D3EE] px-6 py-2.5 text-sm font-semibold text-[#060B16] hover:bg-[#06B6D4] cursor-pointer"
          >
            Scan Your First URL
          </button>
        </section>
      ) : (
        <>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
              <h2 className="font-display text-base font-semibold text-[#EDF2F9]">
                Detection Status Distribution
              </h2>
              <p className="mt-1 text-xs text-[#8FA4C2]">
                Breakdown of all saved SQLite scans by classification.
              </p>
              <div className="mt-6 h-64">
                <canvas ref={distCanvasRef} />
              </div>
            </div>

            <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
              <h2 className="font-display text-base font-semibold text-[#EDF2F9]">
                Risk Score Distribution
              </h2>
              <p className="mt-1 text-xs text-[#8FA4C2]">
                Number of scanned URLs grouped into 20-point risk intervals.
              </p>
              <div className="mt-6 h-64">
                <canvas ref={riskCanvasRef} />
              </div>
            </div>
          </div>

          {/* Recent Activity Table */}
          <section className="mt-8 rounded-xl border border-[#1B2A46] bg-[#0C1425]">
            <div className="flex items-center justify-between border-b border-[#1B2A46] px-6 py-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#EDF2F9]">
                  Recent Scan Activity
                </h2>
                <p className="mt-1 text-xs text-[#8FA4C2]">
                  Latest URL scans recorded in the SQLite database.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/history')}
                className="text-xs font-semibold text-[#22D3EE] hover:text-cyan-300 cursor-pointer"
              >
                View All History
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1B2A46] text-xs font-medium text-[#8FA4C2]">
                    <th className="px-6 py-3">Hostname</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Risk Score</th>
                    <th className="px-6 py-3 text-right">Confidence</th>
                    <th className="px-6 py-3 text-right">Scanned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2A46]/70">
                  {stats?.recent_scans.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => onNavigate(`/results/${item.id}`)}
                      className="cursor-pointer transition-colors hover:bg-[#111C33]/60"
                    >
                      <td className="max-w-[280px] truncate px-6 py-3.5 font-mono text-xs text-[#EDF2F9]">
                        {item.hostname}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusIndicator status={item.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-[#EDF2F9] tabular-nums">
                        {item.risk_score}/100
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-[#8FA4C2] tabular-nums">
                        {item.confidence.toFixed(1)}%
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs text-[#8FA4C2] tabular-nums whitespace-nowrap">
                        {formatTimestamp(item.scanned_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Random Forest Model Evaluation Section */}
      {metrics && (
        <section className="mt-10 grid gap-6 lg:grid-cols-5">
          <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 lg:col-span-3">
            <h2 className="font-display text-base font-semibold text-[#EDF2F9]">
              Top Random Forest Feature Importances
            </h2>
            <p className="mt-1 text-xs text-[#8FA4C2]">
              Mean decrease in Gini impurity across {metrics.num_trees} trees trained on {metrics.dataset_size} labeled URLs.
            </p>
            <div className="mt-6 h-72">
              <canvas ref={importanceCanvasRef} />
            </div>
          </div>

          <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 lg:col-span-2 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#EDF2F9]">
                Model Evaluation Metrics
              </h2>
              <p className="mt-1 text-xs text-[#8FA4C2]">
                Stratified {metrics.train_size}/{metrics.test_size} hold-out validation split.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#8FA4C2]">Accuracy</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#EDF2F9] tabular-nums">
                    {metrics.accuracy.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#8FA4C2]">Precision</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#EDF2F9] tabular-nums">
                    {metrics.precision.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#8FA4C2]">Recall</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#EDF2F9] tabular-nums">
                    {metrics.recall.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#8FA4C2]">F1-Score</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#EDF2F9] tabular-nums">
                    {metrics.f1_score.toFixed(1)}%
                  </p>
                </div>
              </div>

              {cm && (
                <div className="mt-6 border-t border-[#1B2A46] pt-5">
                  <p className="text-xs font-medium text-[#8FA4C2]">Confusion Matrix (Test Set)</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center font-mono text-xs tabular-nums">
                    <div className="rounded-md bg-[#060B16] p-3">
                      <span className="block text-lg font-bold text-emerald-400">
                        {cm.true_negative}
                      </span>
                      <span className="text-[11px] font-sans text-[#8FA4C2]">True Safe</span>
                    </div>
                    <div className="rounded-md bg-[#060B16] p-3">
                      <span className="block text-lg font-bold text-amber-400">
                        {cm.false_positive}
                      </span>
                      <span className="text-[11px] font-sans text-[#8FA4C2]">False Phish</span>
                    </div>
                    <div className="rounded-md bg-[#060B16] p-3">
                      <span className="block text-lg font-bold text-amber-400">
                        {cm.false_negative}
                      </span>
                      <span className="text-[11px] font-sans text-[#8FA4C2]">Missed Phish</span>
                    </div>
                    <div className="rounded-md bg-[#060B16] p-3">
                      <span className="block text-lg font-bold text-[#22D3EE]">
                        {cm.true_positive}
                      </span>
                      <span className="text-[11px] font-sans text-[#8FA4C2]">True Phish</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-5 text-[11px] leading-relaxed text-[#6F86A8]">
              Evaluated on the bundled 265-URL sample dataset. For production threat feeds, retrain with a larger labeled corpus such as PhishTank or UCI Phishing datasets.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
