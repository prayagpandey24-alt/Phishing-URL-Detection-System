import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppRoute } from '../types';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS = [
  { label: 'Scanner', path: '/scanner', page: 'scanner' },
  { label: 'Dashboard', path: '/dashboard', page: 'dashboard' },
  { label: 'History', path: '/history', page: 'history' },
  { label: 'Security Tips', path: '/security-tips', page: 'security-tips' },
] as const;

export function Navbar({ route, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1B2A46]/80 bg-[#060B16]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="font-display text-lg font-bold tracking-tight text-[#EDF2F9] transition-colors hover:text-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          PhishGuard
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              route.page === item.page ||
              (item.page === 'scanner' && route.page === 'results');
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#EDF2F9]'
                    : 'text-[#8FA4C2] hover:text-[#EDF2F9]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#22D3EE]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('/scanner')}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#060B16] transition-colors hover:bg-[#06B6D4] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Scan URL
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#1B2A46] text-[#EDF2F9] md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-[#1B2A46] bg-[#0C1425] px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = route.page === item.page;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLink(item.path)}
                  className={`flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111C33] text-[#22D3EE]'
                      : 'text-[#8FA4C2] hover:bg-[#111C33] hover:text-[#EDF2F9]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleLink('/scanner')}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-md bg-[#22D3EE] px-4 text-sm font-semibold text-[#060B16] cursor-pointer"
            >
              Scan URL
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
