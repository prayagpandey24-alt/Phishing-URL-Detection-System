import { ArrowRight, BarChart3, Database, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  HERO_IMAGE,
  ML_LATTICE_IMAGE,
  SHIELD_VAULT_IMAGE,
  fetchModelMetrics,
} from '../lib/api';
import type { ModelMetrics, ScanRecord } from '../types';
import { UrlScannerForm } from './UrlScannerForm';

interface HomePageProps {
  onScanComplete: (record: ScanRecord) => void;
  onNavigate: (path: string) => void;
}

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Submit a URL safely',
    description:
      'Enter any http:// or https:// web address. PhishGuard validates format strictly without visiting or executing the destination site.',
  },
  {
    step: '02',
    title: 'Extract 19 structural signals',
    description:
      'The analyzer parses host length, subdomains, IP literals, HTTPS usage, suspicious keywords, entropy, punycode, redirects, and brand spoofing.',
  },
  {
    step: '03',
    title: 'Run Random Forest ensemble',
    description:
      '80 trained decision trees vote on the extracted feature vector to estimate phishing probability, risk score (0–100), and classification confidence.',
  },
  {
    step: '04',
    title: 'Review & persist to SQLite',
    description:
      'Inspect every safe and suspicious indicator in plain language. Every scan is saved to SQLite for live dashboard trends and searchable history.',
  },
];

export function HomePage({ onScanComplete, onNavigate }: HomePageProps) {
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);

  useEffect(() => {
    let active = true;
    fetchModelMetrics()
      .then((data) => {
        if (active) setMetrics(data);
      })
      .catch(() => {
        // Keep section graceful if model metadata fails
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#060B16]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#1B2A46]">
        <div className="pointer-events-none absolute inset-0">
          <img
            src={HERO_IMAGE}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-right opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060B16] via-[#060B16]/90 to-[#060B16]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060B16] via-transparent to-[#060B16]/40" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="max-w-3xl space-y-6">
            <p className="text-sm font-medium text-[#22D3EE]">
              Machine Learning URL Security Scanner
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[#EDF2F9]">
              Protect Yourself from Phishing Attacks
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#B2C2DA] sm:text-lg">
              Analyze suspicious links before you click. PhishGuard inspects 19 structural URL characteristics with a trained Random Forest classifier to estimate risk, surface deceptive patterns, and log every scan locally in SQLite.
            </p>

            <div className="pt-4">
              <UrlScannerForm
                onComplete={onScanComplete}
                showSamples={true}
                compact={true}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-xs text-[#8FA4C2]">
              <span>Never visits submitted URLs</span>
              <span aria-hidden="true">·</span>
              <span>19 URL security features</span>
              <span aria-hidden="true">·</span>
              <span>Persistent SQLite scan history</span>
            </div>
          </div>
        </div>
      </section>

      {/* Model Proof Strip (directly adjacent to Hero claims) */}
      <section className="border-b border-[#1B2A46] bg-[#0C1425]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-[#1B2A46] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-6 py-7">
            <p className="text-xs text-[#8FA4C2]">Hold-Out Accuracy</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#EDF2F9] tabular-nums sm:text-3xl">
              {metrics ? `${metrics.accuracy.toFixed(1)}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-[#6F86A8]">
              {metrics ? `${metrics.test_size}-URL test split` : 'Evaluating model'}
            </p>
          </div>
          <div className="px-6 py-7">
            <p className="text-xs text-[#8FA4C2]">F1-Score</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#EDF2F9] tabular-nums sm:text-3xl">
              {metrics ? `${metrics.f1_score.toFixed(1)}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-[#6F86A8]">
              Precision &amp; recall balance
            </p>
          </div>
          <div className="px-6 py-7">
            <p className="text-xs text-[#8FA4C2]">Ensemble Trees</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#EDF2F9] tabular-nums sm:text-3xl">
              {metrics ? metrics.num_trees : '80'}
            </p>
            <p className="mt-1 text-xs text-[#6F86A8]">
              Max depth {metrics?.max_depth ?? 8} · Gini split
            </p>
          </div>
          <div className="px-6 py-7">
            <p className="text-xs text-[#8FA4C2]">Training Corpus</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#EDF2F9] tabular-nums sm:text-3xl">
              {metrics ? metrics.dataset_size : '—'}
            </p>
            <p className="mt-1 text-xs text-[#6F86A8]">
              Labeled sample dataset
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#EDF2F9] sm:text-3xl">
            How URL Analysis Works
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#8FA4C2]">
            No single rule can reliably separate phishing pages from legitimate services. PhishGuard evaluates structural signals together through a four-stage static pipeline.
          </p>
        </div>

        <div className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="border-t border-[#1B2A46] pt-6">
              <span className="font-mono text-sm font-semibold text-[#22D3EE] tabular-nums">
                {item.step}.
              </span>
              <h3 className="mt-3 font-display text-lg font-semibold text-[#EDF2F9]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8FA4C2]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Asymmetric Key Features Bento */}
      <section className="border-y border-[#1B2A46] bg-[#0C1425]/50">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#EDF2F9] sm:text-3xl">
                Key Security Capabilities
              </h2>
              <p className="mt-3 text-base text-[#8FA4C2]">
                Built for transparent inspection, accurate classification metrics, and safe client-server handling.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#22D3EE] hover:text-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explore Live Dashboard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {/* Marquee ML Card spanning 2 cols */}
            <div className="overflow-hidden rounded-xl border border-[#1B2A46] bg-[#0C1425] lg:col-span-2 grid md:grid-cols-2 items-stretch">
              <div className="flex flex-col justify-between p-6 sm:p-8">
                <div>
                  <ShieldCheck className="h-6 w-6 text-[#22D3EE]" aria-hidden="true" />
                  <h3 className="mt-5 font-display text-xl font-semibold text-[#EDF2F9]">
                    Trained Random Forest Detection Engine
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#8FA4C2]">
                    Rather than relying on hardcoded blocklists or a single red flag, the classifier combines bootstrapped decision trees across 19 features—catching IP literals, @ obfuscation, punycode homographs, deep subdomains, high-risk TLDs, and brand impersonation.
                  </p>
                </div>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => onNavigate('/scanner')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#22D3EE] hover:text-cyan-300 cursor-pointer"
                  >
                    <span>Open URL Scanner</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="relative min-h-[240px] bg-[#080E1C]">
                <img
                  src={ML_LATTICE_IMAGE}
                  alt="Isometric visualization of a Random Forest decision tree ensemble"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Secondary feature card */}
            <div className="flex flex-col justify-between rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 sm:p-8">
              <div>
                <Lock className="h-6 w-6 text-[#22D3EE]" aria-hidden="true" />
                <h3 className="mt-5 font-display text-xl font-semibold text-[#EDF2F9]">
                  Zero-Navigation Safety Design
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#8FA4C2]">
                  Submitted URLs are never visited, fetched, or rendered as active hyperlinks. Inputs are strictly validated against dangerous schemes such as javascript: or data:, and database queries are fully parameterized.
                </p>
              </div>
              <p className="mt-6 text-xs text-[#8FA4C2]">
                Static parsing · Parameterized SQLite · Safe plain-text display
              </p>
            </div>

            {/* Bottom row split */}
            <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 sm:p-8">
              <BarChart3 className="h-6 w-6 text-[#22D3EE]" aria-hidden="true" />
              <h3 className="mt-5 font-display text-lg font-semibold text-[#EDF2F9]">
                Interactive Analytics Dashboard
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8FA4C2]">
                Monitor Safe, Suspicious, and Phishing counts, risk score distributions, scan activity timelines, and the model confusion matrix using Chart.js backed by live SQLite queries.
              </p>
            </div>

            <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 sm:p-8 lg:col-span-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div className="max-w-xl">
                <Database className="h-6 w-6 text-[#22D3EE]" aria-hidden="true" />
                <h3 className="mt-5 font-display text-lg font-semibold text-[#EDF2F9]">
                  Searchable SQLite Scan History
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8FA4C2]">
                  Every URL scan persists automatically in SQLite with full feature snapshots, timestamps, risk scores, and indicator explanations. Filter by verdict, search by hostname, delete individual records, or clear history cleanly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/history')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#1B2A46] bg-[#111C33] px-5 py-2.5 text-sm font-semibold text-[#EDF2F9] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE] whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Scan History
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Cybersecurity Awareness Preview */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-10 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-[#1B2A46] bg-[#0C1425]">
            <img
              src={SHIELD_VAULT_IMAGE}
              alt="Dark anodized metallic shield symbolizing cybersecurity awareness"
              referrerPolicy="no-referrer"
              className="h-full max-h-[380px] w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-center space-y-6">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#EDF2F9] sm:text-3xl">
              Learn to Spot Fake Websites Before Clicking
            </h2>
            <p className="text-base leading-relaxed text-[#8FA4C2]">
              Automated classifiers reduce exposure, but strong personal habits remain your best defense. Explore how phishing attacks construct deceptive domains, why HTTPS alone does not prove legitimacy, and how to inspect links safely.
            </p>
            <ul className="space-y-3 text-sm text-[#CBD7E8]">
              <li className="border-t border-[#1B2A46] pt-3">
                Always read the registrable domain immediately before the first single slash.
              </li>
              <li className="border-t border-[#1B2A46] pt-3">
                Treat urgent account-suspension or password-reset links with skepticism.
              </li>
              <li className="border-t border-[#1B2A46] pt-3">
                Verify banking or cloud requests by typing the official address manually.
              </li>
            </ul>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/security-tips')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#22D3EE] px-6 py-2.5 text-sm font-semibold text-[#060B16] transition-colors hover:bg-[#06B6D4] cursor-pointer"
              >
                <span>Read Security Guide</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
