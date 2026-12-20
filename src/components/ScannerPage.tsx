import { CheckCircle2, Info } from 'lucide-react';
import type { ScanRecord } from '../types';
import { UrlScannerForm } from './UrlScannerForm';

interface ScannerPageProps {
  onScanComplete: (record: ScanRecord) => void;
  onNavigate: (path: string) => void;
}

const INSPECTION_DIMENSIONS = [
  'URL length, domain length, and path depth',
  'Dot count, hostname hyphens, and digit ratio',
  'Special query characters and redirect markers (//)',
  'Raw IPv4, hexadecimal IP, and IPv6 host detection',
  'HTTPS transport scheme verification',
  'Embedded @ credential-obfuscation symbol',
  'Subdomain nesting levels and entropy score',
  'Phishing lure keywords and brand impersonation',
  'URL shorteners, high-risk TLDs, and punycode',
];

const TEST_PRESETS = [
  {
    category: 'Legitimate example',
    url: 'https://docs.python.org/3/library/urllib.parse.html',
    note: 'Standard HTTPS documentation domain with clean path.',
  },
  {
    category: 'Suspicious example',
    url: 'http://example.com/login',
    note: 'Unencrypted HTTP scheme combined with a login keyword.',
  },
  {
    category: 'Phishing example (IP host)',
    url: 'http://185.234.72.11/secure-bank/account/update.html',
    note: 'Numeric IP host with HTTP and banking lure path.',
  },
  {
    category: 'Phishing example (@ spoof)',
    url: 'https://www.paypal.com@evil-site.tk/webscr',
    note: 'Uses @ symbol to obscure the actual .tk destination host.',
  },
  {
    category: 'Phishing example (subdomain spoof)',
    url: 'https://account-verify.paypal.secure-update.click/signin/confirm?id=48291038',
    note: 'Stacks brand terms inside subdomains on a high-risk TLD.',
  },
  {
    category: 'Phishing example (punycode)',
    url: 'https://xn--pypal-4ve.com/login/security-check',
    note: 'Uses internationalized punycode prefix mimicking a brand.',
  },
];

export function ScannerPage({ onScanComplete, onNavigate }: ScannerPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-[#22D3EE]">URL Security Scanner</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#EDF2F9] sm:text-4xl">
          Inspect a Website URL
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#8FA4C2]">
          Paste any URL below to run static lexical feature extraction and Random Forest classification. The server analyzes the text string directly without opening or connecting to the target website.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        {/* Main scanner input card */}
        <div className="space-y-8 lg:col-span-2">
          <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 sm:p-8">
            <h2 className="font-display text-lg font-semibold text-[#EDF2F9]">
              Target URL
            </h2>
            <p className="mt-1 text-sm text-[#8FA4C2]">
              Supports HTTP and HTTPS addresses up to 2,048 characters.
            </p>

            <div className="mt-6">
              <UrlScannerForm
                onComplete={onScanComplete}
                showSamples={true}
              />
            </div>

            <div className="mt-6 flex items-start gap-3 border-t border-[#1B2A46] pt-5 text-xs leading-relaxed text-[#8FA4C2]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
              <span>
                Never paste passwords, one-time codes (OTPs), API keys, or banking credentials into any scanner. Machine learning verdicts provide probabilistic guidance rather than absolute proof of safety.
              </span>
            </div>
          </div>

          {/* Preset test matrix */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#EDF2F9]">
                Reference Test URLs
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/history')}
                className="text-xs font-medium text-[#22D3EE] hover:text-cyan-300 cursor-pointer"
              >
                View Past Scans
              </button>
            </div>

            <div className="divide-y divide-[#1B2A46] rounded-xl border border-[#1B2A46] bg-[#0C1425]">
              {TEST_PRESETS.map((preset) => (
                <div
                  key={preset.url}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-medium text-[#22D3EE]">{preset.category}</p>
                    <p className="truncate font-mono text-xs text-[#EDF2F9]">
                      {preset.url}
                    </p>
                    <p className="text-xs text-[#8FA4C2]">{preset.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById('scanner-url-input') as HTMLInputElement | null;
                      if (input) {
                        const nativeSetter = Object.getOwnPropertyDescriptor(
                          window.HTMLInputElement.prototype,
                          'value',
                        )?.set;
                        nativeSetter?.call(input, preset.url);
                        input.dispatchEvent(new Event('input', { bubbles: true }));
                        input.focus();
                      }
                    }}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-md border border-[#1B2A46] px-4 py-1.5 text-xs font-semibold text-[#EDF2F9] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Use URL
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Side checklist */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6">
            <h2 className="font-display text-base font-semibold text-[#EDF2F9]">
              What the Scanner Checks
            </h2>
            <p className="mt-1 text-xs text-[#8FA4C2]">
              Every submitted URL is converted into a 19-feature numerical vector evaluated by 80 decision trees.
            </p>
            <ul className="mt-5 space-y-3 text-sm text-[#CBD7E8]">
              {INSPECTION_DIMENSIONS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
