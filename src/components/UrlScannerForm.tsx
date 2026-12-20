import { AlertCircle, ArrowRight, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { scanUrl, validateClientUrl } from '../lib/api';
import type { ScanRecord } from '../types';

interface UrlScannerFormProps {
  onComplete: (record: ScanRecord) => void;
  initialUrl?: string;
  showSamples?: boolean;
  compact?: boolean;
}

const SAMPLE_URLS = [
  { label: 'Legitimate docs', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP' },
  { label: 'Unencrypted login', url: 'http://example.com/login' },
  { label: 'IP phishing lure', url: 'http://192.168.1.45/paypal/login.php?verify=true' },
  { label: 'Brand spoof TLD', url: 'https://paypal.com.verify-account-update.xyz/signin' },
];

export function UrlScannerForm({
  onComplete,
  initialUrl = '',
  showSamples = true,
  compact = false,
}: UrlScannerFormProps) {
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const runScan = async (value: string) => {
    const validationErr = validateClientUrl(value);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setError(null);
    setIsScanning(true);

    try {
      const [record] = await Promise.all([
        scanUrl(value.trim()),
        new Promise((resolve) => setTimeout(resolve, 420)),
      ]);
      onComplete(record);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan URL. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runScan(urlInput);
  };

  return (
    <div className="w-full space-y-3">
      <form onSubmit={handleSubmit} noValidate className="w-full">
        <label htmlFor={compact ? 'hero-url-input' : 'scanner-url-input'} className="sr-only">
          Website URL to scan
        </label>
        <div
          className={`flex flex-col gap-2 rounded-lg border bg-[#0C1425] p-2 transition-colors sm:flex-row sm:items-center ${
            error
              ? 'border-red-500/70'
              : 'border-[#1B2A46] focus-within:border-[#22D3EE]'
          }`}
        >
          <div className="flex flex-1 items-center gap-3 px-2">
            <Search className="h-4 w-4 shrink-0 text-[#8FA4C2]" aria-hidden="true" />
            <input
              id={compact ? 'hero-url-input' : 'scanner-url-input'}
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter website URL (e.g., https://example.com)"
              disabled={isScanning}
              className="w-full bg-transparent py-2 font-mono text-sm text-[#EDF2F9] placeholder-[#647B9C] focus:outline-none disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={isScanning}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#22D3EE] px-6 py-2.5 text-sm font-semibold text-[#060B16] transition-colors hover:bg-[#06B6D4] disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isScanning ? (
              <span>Analyzing...</span>
            ) : (
              <>
                <span>Scan URL</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {isScanning && (
          <div className="mt-3 space-y-2" role="status" aria-live="polite">
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#111C33]">
              <div className="h-full w-1/3 rounded-full bg-[#22D3EE] animate-scan-sweep" />
            </div>
            <p className="text-xs text-[#8FA4C2]">
              Extracting 19 URL features and running Random Forest classification...
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-2.5 flex items-center gap-2 text-sm text-red-400"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {showSamples && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-[#8FA4C2]">
          <span>Try sample:</span>
          {SAMPLE_URLS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              disabled={isScanning}
              onClick={() => {
                setUrlInput(sample.url);
                setError(null);
              }}
              className="text-[#8FA4C2] underline decoration-[#1B2A46] underline-offset-4 transition-colors hover:text-[#22D3EE] hover:decoration-[#22D3EE] cursor-pointer disabled:opacity-50"
            >
              {sample.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
