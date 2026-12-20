import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { SHIELD_VAULT_IMAGE } from '../lib/api';

interface SecurityTipsPageProps {
  onNavigate: (path: string) => void;
}

const ANATOMY_EXAMPLES = [
  {
    id: 'safe',
    label: 'Legitimate URL',
    verdict: 'Safe pattern',
    verdictColor: 'text-emerald-400',
    segments: [
      { text: 'https://', role: 'Scheme', note: 'Encrypted TLS connection.' },
      { text: 'support.', role: 'Subdomain', note: 'Official Apple support host.' },
      { text: 'apple.com', role: 'Registrable Domain', note: 'True owner of the destination site.' },
      { text: '/en-us/account', role: 'Path', note: 'Clean, human-readable directory path.' },
    ],
  },
  {
    id: 'subdomain',
    label: 'Subdomain Spoof',
    verdict: 'Phishing pattern',
    verdictColor: 'text-red-400',
    segments: [
      { text: 'https://', role: 'Scheme', note: 'Attackers also use HTTPS—do not rely on the padlock alone.' },
      { text: 'paypal.com.', role: 'Deceptive Subdomain', note: 'Fake brand placement meant to fool quick glances.' },
      { text: 'verify-update.xyz', role: 'Registrable Domain', note: 'Actual attacker-controlled low-cost .xyz domain.' },
      { text: '/login?id=9281', role: 'Path & Query', note: 'Lure path targeting user credentials.' },
    ],
  },
  {
    id: 'atsign',
    label: '@ Symbol Trick',
    verdict: 'Phishing pattern',
    verdictColor: 'text-red-400',
    segments: [
      { text: 'https://', role: 'Scheme', note: 'Protocol prefix.' },
      { text: 'www.google.com@', role: 'Userinfo Mask', note: 'Ignored by browsers as username metadata before @.' },
      { text: 'evil-portal.tk', role: 'Real Destination', note: 'Actual server receiving your browser request.' },
      { text: '/signin', role: 'Path', note: 'Credential harvesting endpoint.' },
    ],
  },
];

const PHISHING_TECHNIQUES = [
  {
    title: 'Typosquatting & Look-Alike Domains',
    description:
      'Replacing characters with visually similar digits or letters (for example, "paypa1.com" or "g00gle-verify.net") to mimic trusted organizations.',
  },
  {
    title: 'IDN Homograph (Punycode) Attacks',
    description:
      'Using Cyrillic or accented Unicode characters encoded with an "xn--" prefix so a fake domain renders identically to a legitimate brand in browsers.',
  },
  {
    title: 'Subdomain Stacking',
    description:
      'Placing a real company name on the left side of a long URL while registering the true domain on a disposable TLD immediately before the first slash.',
  },
  {
    title: 'Open Redirects & URL Shorteners',
    description:
      'Masking malicious destinations behind shortened links or legitimate query parameters containing secondary "//" redirection sequences.',
  },
  {
    title: 'Urgency & Social Engineering',
    description:
      'Claiming an account is locked, a tax refund is waiting, or a parcel fee failed to pressure users into skipping careful URL verification.',
  },
  {
    title: 'Raw IP Address Hosting',
    description:
      'Serving fake sign-in forms directly from numeric or hexadecimal IP addresses to bypass domain registration checks and delay takedowns.',
  },
];

const SAFE_PRACTICES = [
  'Check the registrable domain right before the first single "/" before entering any password.',
  'Type official banking, email, and government addresses manually or use saved bookmarks.',
  'Enable hardware-backed or authenticator-app multi-factor authentication (MFA) on critical accounts.',
  'Use a password manager—it will refuse to autofill saved credentials on look-alike phishing domains.',
  'Do not assume an HTTPS padlock proves trustworthiness; modern phishing sites commonly use free TLS certificates.',
  'Report suspicious messages to your organization IT team or official anti-phishing services without clicking links.',
];

export function SecurityTipsPage({ onNavigate }: SecurityTipsPageProps) {
  const [selectedId, setSelectedId] = useState<'safe' | 'subdomain' | 'atsign'>('subdomain');
  const activeExample =
    ANATOMY_EXAMPLES.find((item) => item.id === selectedId) ?? ANATOMY_EXAMPLES[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Intro Split */}
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-5">
          <p className="text-sm font-medium text-[#22D3EE]">Cybersecurity Awareness</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#EDF2F9] sm:text-4xl">
            How to Identify &amp; Avoid Phishing Attacks
          </h1>
          <p className="text-base leading-relaxed text-[#8FA4C2]">
            Phishing is a social engineering attack where adversaries impersonate trusted services via email, SMS, or messaging apps to trick people into revealing passwords, payment cards, or one-time verification codes.
          </p>
          <p className="text-sm leading-relaxed text-[#8FA4C2]">
            Attackers typically follow four steps: selecting a target brand, registering a deceptive URL, sending an urgent lure message, and harvesting submitted credentials on a spoofed login page.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#1B2A46] bg-[#0C1425]">
          <img
            src={SHIELD_VAULT_IMAGE}
            alt="Metallic dark navy security shield"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover sm:h-72"
          />
        </div>
      </div>

      {/* Interactive URL Anatomy Dissector */}
      <section className="mt-16 rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#EDF2F9]">
              Interactive URL Anatomy Inspector
            </h2>
            <p className="mt-1 text-sm text-[#8FA4C2]">
              Switch between examples to see which part of a URL actually controls the destination.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-[#1B2A46] bg-[#060B16] p-1">
            {ANATOMY_EXAMPLES.map((example) => {
              const active = example.id === selectedId;
              return (
                <button
                  key={example.id}
                  type="button"
                  onClick={() => setSelectedId(example.id as 'safe' | 'subdomain' | 'atsign')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#111C33] text-[#22D3EE]'
                      : 'text-[#8FA4C2] hover:text-[#EDF2F9]'
                  }`}
                >
                  {example.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-[#1B2A46] bg-[#060B16] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 text-xs">
            <span className="text-[#8FA4C2]">Deconstructed URL string</span>
            <span className={`font-semibold ${activeExample.verdictColor}`}>
              {activeExample.verdict}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-1 font-mono text-base sm:text-lg">
            {activeExample.segments.map((seg, i) => (
              <span
                key={seg.text}
                className={`rounded px-2 py-1 ${
                  i === 2
                    ? activeExample.id === 'safe'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-red-500/15 text-red-300'
                    : i === 1 && activeExample.id !== 'safe'
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-[#0C1425] text-[#CBD7E8]'
                }`}
              >
                {seg.text}
              </span>
            ))}
          </div>

          <div className="mt-6 grid gap-4 border-t border-[#1B2A46] pt-5 sm:grid-cols-2 lg:grid-cols-4">
            {activeExample.segments.map((seg) => (
              <div key={seg.role} className="space-y-1">
                <p className="font-mono text-xs text-[#22D3EE]">{seg.role}</p>
                <p className="text-xs leading-relaxed text-[#8FA4C2]">{seg.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Common Phishing Techniques */}
      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#EDF2F9]">
          Common Phishing Techniques
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PHISHING_TECHNIQUES.map((tech, idx) => (
            <div
              key={tech.title}
              className="rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6"
            >
              <span className="font-mono text-xs font-semibold text-[#22D3EE] tabular-nums">
                0{idx + 1}.
              </span>
              <h3 className="mt-2 font-display text-base font-semibold text-[#EDF2F9]">
                {tech.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8FA4C2]">
                {tech.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Safe Browsing Checklist */}
      <section className="mt-16 rounded-xl border border-[#1B2A46] bg-[#0C1425] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="max-w-md space-y-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#EDF2F9]">
              Safe Browsing Practices
            </h2>
            <p className="text-sm leading-relaxed text-[#8FA4C2]">
              Combine automated URL scanning with these habits to protect personal data, academic accounts, and financial credentials.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/scanner')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#060B16] hover:bg-[#06B6D4] cursor-pointer"
              >
                <span>Test a Link in Scanner</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <ul className="grid flex-1 gap-4 sm:grid-cols-2">
            {SAFE_PRACTICES.map((tip) => (
              <li key={tip} className="flex items-start gap-2.5 text-sm text-[#CBD7E8]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span className="leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
