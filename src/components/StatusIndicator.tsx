import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ClassificationStatus } from '../types';

interface StatusIndicatorProps {
  status: ClassificationStatus;
  size?: 'sm' | 'md' | 'lg';
}

export function StatusIndicator({ status, size = 'sm' }: StatusIndicatorProps) {
  const iconSize = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const textSize = size === 'lg' ? 'text-base font-semibold' : size === 'md' ? 'text-sm font-semibold' : 'text-xs font-semibold';

  if (status === 'Safe') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-emerald-400 whitespace-nowrap ${textSize}`}>
        <ShieldCheck className={iconSize} aria-hidden="true" />
        <span>Safe</span>
      </span>
    );
  }

  if (status === 'Suspicious') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-amber-400 whitespace-nowrap ${textSize}`}>
        <AlertTriangle className={iconSize} aria-hidden="true" />
        <span>Suspicious</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-red-400 whitespace-nowrap ${textSize}`}>
      <ShieldAlert className={iconSize} aria-hidden="true" />
      <span>Phishing</span>
    </span>
  );
}
