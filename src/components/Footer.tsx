interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#1B2A46] bg-[#060B16]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="font-display text-base font-bold tracking-tight text-[#EDF2F9] hover:text-cyan-300 cursor-pointer"
            >
              PhishGuard
            </button>
            <p className="max-w-sm text-sm leading-relaxed text-[#8FA4C2]">
              Phishing URL Detection System combining 19 structural URL features with a trained Random Forest classifier and persistent SQLite scan history.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#EDF2F9]">Navigation</h3>
            <ul className="space-y-2 text-sm text-[#8FA4C2]">
              <li>
                <button type="button" onClick={() => onNavigate('/')} className="hover:text-[#EDF2F9] cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/scanner')} className="hover:text-[#EDF2F9] cursor-pointer">
                  URL Scanner
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/dashboard')} className="hover:text-[#EDF2F9] cursor-pointer">
                  Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/history')} className="hover:text-[#EDF2F9] cursor-pointer">
                  Scan History
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/security-tips')} className="hover:text-[#EDF2F9] cursor-pointer">
                  Security Awareness
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#EDF2F9]">Safety Notice</h3>
            <p className="text-sm leading-relaxed text-[#8FA4C2]">
              Submitted URLs are never opened or fetched automatically. Machine learning scores are probabilistic estimates and do not guarantee website safety.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#1B2A46]/70 pt-6 text-xs text-[#8FA4C2] sm:flex-row sm:items-center">
          <span>Phishing URL Detection System</span>
          <span>Static Lexical Analysis · Random Forest Classifier · SQLite</span>
        </div>
      </div>
    </footer>
  );
}
