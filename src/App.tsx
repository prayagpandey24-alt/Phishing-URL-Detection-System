/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { DashboardPage } from './components/DashboardPage';
import { Footer } from './components/Footer';
import { HistoryPage } from './components/HistoryPage';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ResultsPage } from './components/ResultsPage';
import { ScannerPage } from './components/ScannerPage';
import { SecurityTipsPage } from './components/SecurityTipsPage';
import type { AppRoute, ScanRecord } from './types';

function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/scanner') return { page: 'scanner' };
  if (clean === '/dashboard') return { page: 'dashboard' };
  if (clean === '/history') return { page: 'history' };
  if (clean === '/security-tips') return { page: 'security-tips' };
  const resultMatch = clean.match(/^\/results\/(\d+)$/);
  if (resultMatch) {
    return { page: 'results', id: Number(resultMatch[1]) };
  }
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.pathname),
  );

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parseRoute(path));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleScanComplete = useCallback(
    (record: ScanRecord) => {
      navigate(`/results/${record.id}`);
    },
    [navigate],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#060B16] text-[#EDF2F9]">
      <Navbar route={route} onNavigate={navigate} />

      <main className="flex-1">
        {route.page === 'home' && (
          <HomePage
            onScanComplete={handleScanComplete}
            onNavigate={navigate}
          />
        )}
        {route.page === 'scanner' && (
          <ScannerPage
            onScanComplete={handleScanComplete}
            onNavigate={navigate}
          />
        )}
        {route.page === 'results' && (
          <ResultsPage scanId={route.id} onNavigate={navigate} />
        )}
        {route.page === 'dashboard' && (
          <DashboardPage onNavigate={navigate} />
        )}
        {route.page === 'history' && <HistoryPage onNavigate={navigate} />}
        {route.page === 'security-tips' && (
          <SecurityTipsPage onNavigate={navigate} />
        )}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
