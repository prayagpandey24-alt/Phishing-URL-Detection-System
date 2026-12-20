import type { FeatureDetail, SecurityIndicator, UrlFeatures } from '../../src/types.ts';

export const FEATURE_ORDER: (keyof UrlFeatures)[] = [
  'url_length',
  'domain_length',
  'path_length',
  'num_dots',
  'num_hyphens',
  'num_special_chars',
  'num_digits',
  'digit_ratio',
  'has_ip_address',
  'uses_https',
  'has_at_symbol',
  'has_double_slash_redirect',
  'subdomain_count',
  'suspicious_keyword_count',
  'is_url_shortener',
  'has_suspicious_tld',
  'has_punycode_or_non_ascii',
  'hostname_entropy',
  'has_brand_impersonation',
];

export const FEATURE_LABELS: Record<keyof UrlFeatures, string> = {
  url_length: 'URL Length',
  domain_length: 'Domain Length',
  path_length: 'Path & Query Length',
  num_dots: 'Dot Count',
  num_hyphens: 'Hostname Hyphens',
  num_special_chars: 'Special Characters',
  num_digits: 'Digit Count',
  digit_ratio: 'Digit Ratio',
  has_ip_address: 'IP Address Host',
  uses_https: 'HTTPS Encryption',
  has_at_symbol: '@ Symbol Presence',
  has_double_slash_redirect: 'Redirect Indicator (//)',
  subdomain_count: 'Subdomain Levels',
  suspicious_keyword_count: 'Suspicious Keywords',
  is_url_shortener: 'URL Shortener',
  has_suspicious_tld: 'High-Risk TLD',
  has_punycode_or_non_ascii: 'Punycode / Homograph',
  hostname_entropy: 'Domain Entropy',
  has_brand_impersonation: 'Brand Impersonation',
};

const SUSPICIOUS_KEYWORDS = [
  'login',
  'verify',
  'secure',
  'account',
  'update',
  'banking',
  'signin',
  'sign-in',
  'password',
  'confirm',
  'wallet',
  'paypal',
  'amazon',
  'support',
  'billing',
  'suspended',
  'unlock',
  'auth',
  'webscr',
  'ebay',
  'apple',
  'appleid',
  'microsoft',
  'office365',
  'netflix',
  'credential',
  'bonus',
  'claim',
  'urgent',
  'prize',
  'alert',
  'refund',
  'kyc',
  'otp',
  'recovery',
  'dispute',
  'appeal',
  'expired',
  'locked',
  'winner',
  'free-gift',
  'seed',
  '2fa',
];

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rebrand.ly',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'tiny.cc',
  'bl.ink',
  'lnkd.in',
]);

const SUSPICIOUS_TLDS = new Set([
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'xyz',
  'top',
  'click',
  'zip',
  'work',
  'buzz',
  'rest',
  'loan',
  'support',
  'icu',
  'vip',
  'shop',
  'info',
  'cam',
  'sbs',
  'monster',
]);

const MAJOR_BRANDS: Record<string, string[]> = {
  paypal: ['paypal.com'],
  apple: ['apple.com', 'icloud.com'],
  microsoft: ['microsoft.com', 'live.com', 'microsoftonline.com', 'office.com', 'azure.com'],
  google: ['google.com', 'youtube.com', 'googleapis.com'],
  amazon: ['amazon.com', 'aws.amazon.com'],
  netflix: ['netflix.com'],
  chase: ['chase.com'],
  bankofamerica: ['bankofamerica.com'],
  wellsfargo: ['wellsfargo.com'],
  citibank: ['citibank.com', 'citi.com'],
  hsbc: ['hsbc.com'],
  icici: ['icicibank.com'],
  hdfc: ['hdfcbank.com'],
  sbi: ['onlinesbi.sbi', 'sbi.co.in'],
  instagram: ['instagram.com'],
  facebook: ['facebook.com'],
  linkedin: ['linkedin.com'],
  dropbox: ['dropbox.com'],
  github: ['github.com'],
  stripe: ['stripe.com'],
  coinbase: ['coinbase.com'],
  binance: ['binance.com'],
  kraken: ['kraken.com'],
  metamask: ['metamask.io'],
  docusign: ['docusign.com', 'docusign.net'],
  dhl: ['dhl.com'],
  fedex: ['fedex.com'],
  usps: ['usps.com'],
  ebay: ['ebay.com'],
  spotify: ['spotify.com'],
  adobe: ['adobe.com'],
  zoom: ['zoom.us'],
  uber: ['uber.com'],
  airbnb: ['airbnb.com'],
  shopify: ['shopify.com'],
  discord: ['discord.com'],
  telegram: ['telegram.org'],
  whatsapp: ['whatsapp.com'],
  steam: ['steampowered.com', 'steamcommunity.com'],
};

const MULTI_PART_TLDS = new Set([
  'co.uk',
  'org.uk',
  'ac.uk',
  'gov.uk',
  'co.in',
  'org.in',
  'net.in',
  'gov.in',
  'com.au',
  'org.au',
  'co.jp',
  'com.br',
]);

export function shannonEntropy(input: string): number {
  if (!input) return 0;
  const counts = new Map<string, number>();
  for (const ch of input) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  const len = input.length;
  for (const count of counts.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return Math.round(entropy * 1000) / 1000;
}

export function isIpHostname(host: string): boolean {
  const cleaned = host.replace(/^\[|\]$/g, '');
  // Standard IPv4
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(cleaned)) {
    const parts = cleaned.split('.').map(Number);
    return parts.every((n) => n >= 0 && n <= 255);
  }
  // Hexadecimal IPv4 (e.g., 0x7f.0x0.0x0.0x1)
  if (/^0x[0-9a-f]+(\.0x[0-9a-f]+){3}$/i.test(cleaned)) {
    return true;
  }
  // Decimal integer IP (e.g., 2130706433)
  if (/^\d{8,10}$/.test(cleaned)) {
    return true;
  }
  // IPv6 literal
  if (cleaned.includes(':')) {
    return true;
  }
  return false;
}

export function getRegistrableDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  const lastTwo = parts.slice(-2).join('.');
  if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return lastTwo;
}

export function validateAndNormalizeUrl(rawInput: string): {
  valid: boolean;
  normalized?: string;
  parsed?: URL;
  error?: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a website URL to scan.' };
  }
  if (trimmed.length > 2048) {
    return { valid: false, error: 'URL exceeds the maximum supported length of 2,048 characters.' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'URL must not contain spaces or line breaks.' };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return {
      valid: false,
      error: 'Only http:// and https:// web URLs are accepted for security analysis.',
    };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format. Please enter a valid address such as https://example.com.',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTP and HTTPS URLs are supported.' };
  }

  const host = parsed.hostname;
  if (!host || (!host.includes('.') && !isIpHostname(host))) {
    return {
      valid: false,
      error: 'Please enter a URL with a valid domain name or IP address.',
    };
  }

  return { valid: true, normalized: trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : candidate, parsed };
}

export function extractFeaturesFromUrl(urlStr: string): {
  features: UrlFeatures;
  hostname: string;
  registrableDomain: string;
  matchedKeywords: string[];
  impersonatedBrand: string | null;
} {
  const normalized = /^https?:\/\//i.test(urlStr) ? urlStr : `https://${urlStr}`;
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error('Malformed URL passed to feature extractor');
  }

  // Handle URLs with embedded "@" carefully (e.g., https://www.paypal.com@evil.com/login)
  const hasAt = urlStr.includes('@') ? 1 : 0;
  const rawAfterScheme = normalized.replace(/^https?:\/\//i, '');
  const authorityPart = rawAfterScheme.split('/')[0] ?? '';
  const effectiveHostname = parsed.hostname.toLowerCase();
  const registrableDomain = isIpHostname(effectiveHostname)
    ? effectiveHostname
    : getRegistrableDomain(effectiveHostname);

  const pathAndQuery = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  const urlLower = normalized.toLowerCase();
  const hostLower = effectiveHostname;

  const urlLength = normalized.length;
  const domainLength = effectiveHostname.length;
  const pathLength = pathAndQuery.length;

  const numDots = (normalized.match(/\./g) ?? []).length;
  const numHyphens = (effectiveHostname.match(/-/g) ?? []).length;
  const numSpecialChars = (normalized.match(/[?=&%_~!$*;]/g) ?? []).length;
  const numDigits = (normalized.match(/\d/g) ?? []).length;
  const digitRatio = Math.round((numDigits / Math.max(urlLength, 1)) * 1000) / 1000;

  const hasIp = isIpHostname(effectiveHostname) || /\d{1,3}-\d{1,3}-\d{1,3}-\d{1,3}/.test(effectiveHostname) ? 1 : 0;
  const usesHttps = parsed.protocol === 'https:' ? 1 : 0;

  // Double slash after the protocol separator
  const doubleSlashIdx = normalized.indexOf('//', 8);
  const hasDoubleSlashRedirect = doubleSlashIdx !== -1 ? 1 : 0;

  // Subdomain count (ignoring leading "www")
  let subdomainCount = 0;
  if (!isIpHostname(effectiveHostname)) {
    const cleanHost = effectiveHostname.replace(/^www\./, '');
    const reg = getRegistrableDomain(cleanHost);
    if (cleanHost.length > reg.length) {
      const subPart = cleanHost.slice(0, cleanHost.length - reg.length - 1);
      subdomainCount = subPart.split('.').filter(Boolean).length;
    }
  }

  // Suspicious keywords in hostname + path + query
  const matchedKeywords: string[] = [];
  for (const kw of SUSPICIOUS_KEYWORDS) {
    if (urlLower.includes(kw)) {
      matchedKeywords.push(kw);
    }
  }
  const suspiciousKeywordCount = matchedKeywords.length;

  const isUrlShortener = URL_SHORTENERS.has(effectiveHostname.replace(/^www\./, '')) ? 1 : 0;

  const tldParts = effectiveHostname.split('.');
  const tld = tldParts.length > 1 ? tldParts[tldParts.length - 1] : '';
  const hasSuspiciousTld = !isIpHostname(effectiveHostname) && SUSPICIOUS_TLDS.has(tld) ? 1 : 0;

  const hasPunycodeOrNonAscii =
    hostLower.includes('xn--') || /[^\x00-\x7F]/.test(authorityPart) ? 1 : 0;

  const hostnameEntropy = shannonEntropy(effectiveHostname.replace(/^www\./, ''));

  // Brand impersonation: brand appears in hostname (or before @) while registrable domain does not match official domain
  let hasBrandImpersonation = 0;
  let impersonatedBrand: string | null = null;
  const authorityLower = authorityPart.toLowerCase();
  for (const [brand, officialDomains] of Object.entries(MAJOR_BRANDS)) {
    if (authorityLower.includes(brand) || hostLower.includes(brand)) {
      const isOfficial = officialDomains.some(
        (d) => registrableDomain === d || registrableDomain.endsWith(`.${d}`),
      );
      if (!isOfficial) {
        hasBrandImpersonation = 1;
        impersonatedBrand = brand;
        break;
      }
    }
  }

  const features: UrlFeatures = {
    url_length: urlLength,
    domain_length: domainLength,
    path_length: pathLength,
    num_dots: numDots,
    num_hyphens: numHyphens,
    num_special_chars: numSpecialChars,
    num_digits: numDigits,
    digit_ratio: digitRatio,
    has_ip_address: hasIp,
    uses_https: usesHttps,
    has_at_symbol: hasAt,
    has_double_slash_redirect: hasDoubleSlashRedirect,
    subdomain_count: subdomainCount,
    suspicious_keyword_count: suspiciousKeywordCount,
    is_url_shortener: isUrlShortener,
    has_suspicious_tld: hasSuspiciousTld,
    has_punycode_or_non_ascii: hasPunycodeOrNonAscii,
    hostname_entropy: hostnameEntropy,
    has_brand_impersonation: hasBrandImpersonation,
  };

  return { features, hostname: effectiveHostname, registrableDomain, matchedKeywords, impersonatedBrand };
}

export function featuresToVector(features: UrlFeatures): number[] {
  return FEATURE_ORDER.map((key) => features[key]);
}

export function buildFeatureAnalysis(
  features: UrlFeatures,
  matchedKeywords: string[],
  impersonatedBrand: string | null,
): {
  feature_details: FeatureDetail[];
  suspicious_indicators: SecurityIndicator[];
  safe_indicators: SecurityIndicator[];
} {
  const suspicious: SecurityIndicator[] = [];
  const safe: SecurityIndicator[] = [];

  if (features.uses_https === 1) {
    safe.push({
      title: 'HTTPS Encryption Active',
      detail: 'The URL uses HTTPS, which encrypts data in transit between browser and server.',
      severity: 'safe',
    });
  } else {
    suspicious.push({
      title: 'Unencrypted HTTP Scheme',
      detail: 'The URL uses plain HTTP without TLS encryption, increasing interception and spoofing risk.',
      severity: 'warning',
    });
  }

  if (features.has_ip_address === 1) {
    suspicious.push({
      title: 'IP Address Used as Host',
      detail: 'Legitimate sites rarely serve login or consumer pages directly from a raw IP address.',
      severity: 'danger',
    });
  } else {
    safe.push({
      title: 'Standard Domain Name Host',
      detail: 'Uses a registered domain name instead of a raw numeric or obfuscated IP address.',
      severity: 'safe',
    });
  }

  if (features.has_at_symbol === 1) {
    suspicious.push({
      title: 'Embedded @ Symbol Detected',
      detail: 'Attackers use "@" in URLs to mask the real destination host after the symbol.',
      severity: 'danger',
    });
  }

  if (features.has_brand_impersonation === 1) {
    suspicious.push({
      title: `Possible Brand Impersonation (${impersonatedBrand ?? 'known brand'})`,
      detail: `References "${impersonatedBrand}" inside the host or subdomain while pointing to a different registrable domain.`,
      severity: 'danger',
    });
  }

  if (features.has_punycode_or_non_ascii === 1) {
    suspicious.push({
      title: 'Punycode / Homograph Characters',
      detail: 'Contains internationalized punycode (xn--) or non-ASCII characters commonly used in look-alike domains.',
      severity: 'danger',
    });
  }

  if (features.has_double_slash_redirect === 1) {
    suspicious.push({
      title: 'Embedded Redirection Pattern (//)',
      detail: 'Contains an extra "//" sequence after the protocol, often used to redirect users to external sites.',
      severity: 'danger',
    });
  }

  if (features.has_suspicious_tld === 1) {
    suspicious.push({
      title: 'High-Risk Top-Level Domain',
      detail: 'Uses a TLD frequently associated with low-cost disposable phishing campaigns.',
      severity: 'warning',
    });
  }

  if (features.is_url_shortener === 1) {
    suspicious.push({
      title: 'URL Shortener Service',
      detail: 'Shortened links obscure the final destination domain before you click.',
      severity: 'warning',
    });
  }

  if (features.suspicious_keyword_count >= 2) {
    suspicious.push({
      title: `Multiple Sensitive Keywords (${features.suspicious_keyword_count})`,
      detail: `Detected terms commonly seen in credential lures: ${matchedKeywords.slice(0, 6).join(', ')}.`,
      severity: features.suspicious_keyword_count >= 3 ? 'danger' : 'warning',
    });
  } else if (features.suspicious_keyword_count === 1) {
    suspicious.push({
      title: `Sensitive Keyword Present (${matchedKeywords[0]})`,
      detail: 'Contains one term associated with logins or account actions; verify the domain carefully.',
      severity: 'warning',
    });
  } else {
    safe.push({
      title: 'No High-Risk Keywords Found',
      detail: 'Does not contain urgency, credential-reset, or payment-suspension lure wording.',
      severity: 'safe',
    });
  }

  if (features.subdomain_count >= 3) {
    suspicious.push({
      title: `Excessive Subdomain Depth (${features.subdomain_count} levels)`,
      detail: 'Deeply nested subdomains are often used to mimic trusted domains in the leftmost segment.',
      severity: 'danger',
    });
  } else if (features.subdomain_count === 2) {
    suspicious.push({
      title: 'Elevated Subdomain Count (2 levels)',
      detail: 'Inspect the rightmost registrable domain carefully before entering credentials.',
      severity: 'warning',
    });
  } else {
    safe.push({
      title: 'Clean Subdomain Structure',
      detail: 'Minimal subdomain nesting makes the owning domain straightforward to identify.',
      severity: 'safe',
    });
  }

  if (features.num_hyphens >= 3) {
    suspicious.push({
      title: `Heavy Hyphenation in Hostname (${features.num_hyphens})`,
      detail: 'Multiple hyphens in a domain are commonly used to assemble fake brand-verification phrases.',
      severity: 'danger',
    });
  } else if (features.num_hyphens === 0) {
    safe.push({
      title: 'No Hyphens in Hostname',
      detail: 'Clean domain name without dash-separated deceptive modifiers.',
      severity: 'safe',
    });
  }

  if (features.url_length >= 85) {
    suspicious.push({
      title: `Unusually Long URL (${features.url_length} chars)`,
      detail: 'Long URLs can hide suspicious destination parameters or mimic legitimate paths.',
      severity: 'warning',
    });
  } else {
    safe.push({
      title: 'Normal URL Length',
      detail: `At ${features.url_length} characters, the URL length stays within a typical readable range.`,
      severity: 'safe',
    });
  }

  if (features.hostname_entropy >= 3.7) {
    suspicious.push({
      title: `High Domain Entropy (${features.hostname_entropy})`,
      detail: 'High character randomness can indicate an automatically generated or obfuscated domain.',
      severity: 'warning',
    });
  }

  if (features.num_special_chars >= 5) {
    suspicious.push({
      title: `High Special Character Count (${features.num_special_chars})`,
      detail: 'Heavy query/encoding punctuation can signal obfuscated parameters or redirect payloads.',
      severity: 'warning',
    });
  }

  const feature_details: FeatureDetail[] = [
    {
      key: 'url_length',
      label: FEATURE_LABELS.url_length,
      value: `${features.url_length} chars`,
      raw: features.url_length,
      impact: features.url_length >= 90 ? 'danger' : features.url_length >= 70 ? 'warning' : 'safe',
      explanation: 'Phishing links often use long addresses to obscure the real domain.',
    },
    {
      key: 'domain_length',
      label: FEATURE_LABELS.domain_length,
      value: `${features.domain_length} chars`,
      raw: features.domain_length,
      impact: features.domain_length >= 32 ? 'danger' : features.domain_length >= 24 ? 'warning' : 'safe',
      explanation: 'Extended hostnames frequently combine brand words with deceptive suffixes.',
    },
    {
      key: 'path_length',
      label: FEATURE_LABELS.path_length,
      value: `${features.path_length} chars`,
      raw: features.path_length,
      impact: features.path_length >= 55 ? 'warning' : 'neutral',
      explanation: 'Long paths or query strings may carry encoded tokens or spoofed directories.',
    },
    {
      key: 'uses_https',
      label: FEATURE_LABELS.uses_https,
      value: features.uses_https ? 'Yes (HTTPS)' : 'No (HTTP)',
      raw: features.uses_https,
      impact: features.uses_https ? 'safe' : 'warning',
      explanation: 'HTTPS protects transport privacy, though phishing sites can also obtain TLS certificates.',
    },
    {
      key: 'has_ip_address',
      label: FEATURE_LABELS.has_ip_address,
      value: features.has_ip_address ? 'Detected' : 'Not Detected',
      raw: features.has_ip_address,
      impact: features.has_ip_address ? 'danger' : 'safe',
      explanation: 'Direct IP hosts bypass recognizable domain ownership cues.',
    },
    {
      key: 'has_brand_impersonation',
      label: FEATURE_LABELS.has_brand_impersonation,
      value: features.has_brand_impersonation ? `Detected (${impersonatedBrand ?? 'brand'})` : 'Not Detected',
      raw: features.has_brand_impersonation,
      impact: features.has_brand_impersonation ? 'danger' : 'safe',
      explanation: 'Checks whether a well-known brand appears in the host without owning the registrable domain.',
    },
    {
      key: 'suspicious_keyword_count',
      label: FEATURE_LABELS.suspicious_keyword_count,
      value: matchedKeywords.length > 0 ? `${features.suspicious_keyword_count} (${matchedKeywords.slice(0, 3).join(', ')})` : '0',
      raw: features.suspicious_keyword_count,
      impact:
        features.suspicious_keyword_count >= 3
          ? 'danger'
          : features.suspicious_keyword_count >= 1
            ? 'warning'
            : 'safe',
      explanation: 'Counts security, banking, urgency, and account-action terms.',
    },
    {
      key: 'subdomain_count',
      label: FEATURE_LABELS.subdomain_count,
      value: features.subdomain_count,
      raw: features.subdomain_count,
      impact: features.subdomain_count >= 3 ? 'danger' : features.subdomain_count === 2 ? 'warning' : 'safe',
      explanation: 'Multiple nested subdomains are used to push the true domain out of sight.',
    },
    {
      key: 'has_at_symbol',
      label: FEATURE_LABELS.has_at_symbol,
      value: features.has_at_symbol ? 'Detected' : 'Not Detected',
      raw: features.has_at_symbol,
      impact: features.has_at_symbol ? 'danger' : 'safe',
      explanation: 'Everything before "@" can be ignored as userinfo by browsers.',
    },
    {
      key: 'has_double_slash_redirect',
      label: FEATURE_LABELS.has_double_slash_redirect,
      value: features.has_double_slash_redirect ? 'Detected' : 'Not Detected',
      raw: features.has_double_slash_redirect,
      impact: features.has_double_slash_redirect ? 'danger' : 'safe',
      explanation: 'Extra "//" after the protocol often signals an embedded redirect.',
    },
    {
      key: 'has_suspicious_tld',
      label: FEATURE_LABELS.has_suspicious_tld,
      value: features.has_suspicious_tld ? 'High-Risk TLD' : 'Standard TLD',
      raw: features.has_suspicious_tld,
      impact: features.has_suspicious_tld ? 'warning' : 'safe',
      explanation: 'Flags TLDs disproportionately seen in throwaway phishing infrastructure.',
    },
    {
      key: 'is_url_shortener',
      label: FEATURE_LABELS.is_url_shortener,
      value: features.is_url_shortener ? 'Yes' : 'No',
      raw: features.is_url_shortener,
      impact: features.is_url_shortener ? 'warning' : 'safe',
      explanation: 'Shortened links conceal the real destination website.',
    },
    {
      key: 'has_punycode_or_non_ascii',
      label: FEATURE_LABELS.has_punycode_or_non_ascii,
      value: features.has_punycode_or_non_ascii ? 'Detected' : 'Not Detected',
      raw: features.has_punycode_or_non_ascii,
      impact: features.has_punycode_or_non_ascii ? 'danger' : 'safe',
      explanation: 'Detects xn-- punycode and non-ASCII characters used in homograph attacks.',
    },
    {
      key: 'num_dots',
      label: FEATURE_LABELS.num_dots,
      value: features.num_dots,
      raw: features.num_dots,
      impact: features.num_dots >= 5 ? 'danger' : features.num_dots >= 4 ? 'warning' : 'safe',
      explanation: 'Excessive dot separators correlate with deceptive subdomain stacking.',
    },
    {
      key: 'num_hyphens',
      label: FEATURE_LABELS.num_hyphens,
      value: features.num_hyphens,
      raw: features.num_hyphens,
      impact: features.num_hyphens >= 3 ? 'danger' : features.num_hyphens >= 2 ? 'warning' : 'safe',
      explanation: 'Hyphens are heavily used in spoofed domains such as "paypal-login-check".',
    },
    {
      key: 'num_special_chars',
      label: FEATURE_LABELS.num_special_chars,
      value: features.num_special_chars,
      raw: features.num_special_chars,
      impact: features.num_special_chars >= 6 ? 'danger' : features.num_special_chars >= 3 ? 'warning' : 'safe',
      explanation: 'Counts query and encoding symbols (?, =, &, %, _, ~, !, $, *, ;).',
    },
    {
      key: 'num_digits',
      label: FEATURE_LABELS.num_digits,
      value: features.num_digits,
      raw: features.num_digits,
      impact: features.num_digits >= 12 ? 'danger' : features.num_digits >= 6 ? 'warning' : 'neutral',
      explanation: 'Large numeric runs frequently appear in session lures or IP-based hosts.',
    },
    {
      key: 'digit_ratio',
      label: FEATURE_LABELS.digit_ratio,
      value: `${(features.digit_ratio * 100).toFixed(1)}%`,
      raw: features.digit_ratio,
      impact: features.digit_ratio >= 0.25 ? 'warning' : 'neutral',
      explanation: 'Proportion of numeric characters relative to total URL length.',
    },
    {
      key: 'hostname_entropy',
      label: FEATURE_LABELS.hostname_entropy,
      value: features.hostname_entropy.toFixed(3),
      raw: features.hostname_entropy,
      impact: features.hostname_entropy >= 3.8 ? 'warning' : 'neutral',
      explanation: 'Shannon entropy measures randomness in hostname characters.',
    },
  ];

  return { feature_details, suspicious_indicators: suspicious, safe_indicators: safe };
}
