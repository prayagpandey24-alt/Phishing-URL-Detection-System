export type ClassificationStatus = 'Safe' | 'Suspicious' | 'Phishing';

export interface UrlFeatures {
  url_length: number;
  domain_length: number;
  path_length: number;
  num_dots: number;
  num_hyphens: number;
  num_special_chars: number;
  num_digits: number;
  digit_ratio: number;
  has_ip_address: number;
  uses_https: number;
  has_at_symbol: number;
  has_double_slash_redirect: number;
  subdomain_count: number;
  suspicious_keyword_count: number;
  is_url_shortener: number;
  has_suspicious_tld: number;
  has_punycode_or_non_ascii: number;
  hostname_entropy: number;
  has_brand_impersonation: number;
}

export interface FeatureDetail {
  key: keyof UrlFeatures;
  label: string;
  value: string | number;
  raw: number;
  impact: 'safe' | 'neutral' | 'warning' | 'danger';
  explanation: string;
}

export interface SecurityIndicator {
  title: string;
  detail: string;
  severity: 'safe' | 'warning' | 'danger';
}

export interface ScanRecord {
  id: number;
  url: string;
  hostname: string;
  status: ClassificationStatus;
  classification: string;
  risk_score: number;
  confidence: number;
  phishing_probability: number;
  legitimate_probability: number;
  features: UrlFeatures;
  feature_details: FeatureDetail[];
  suspicious_indicators: SecurityIndicator[];
  safe_indicators: SecurityIndicator[];
  scanned_at: string;
  model_name: string;
}

export interface HistoryItem {
  id: number;
  url: string;
  hostname: string;
  status: ClassificationStatus;
  classification: string;
  risk_score: number;
  confidence: number;
  scanned_at: string;
}

export interface StatisticsResponse {
  total_scans: number;
  safe_count: number;
  suspicious_count: number;
  phishing_count: number;
  average_risk_score: number;
  recent_scans: HistoryItem[];
  risk_buckets: {
    label: string;
    count: number;
  }[];
  timeline: {
    date: string;
    safe: number;
    suspicious: number;
    phishing: number;
  }[];
  top_indicators: {
    title: string;
    count: number;
  }[];
}

export interface ModelMetrics {
  model_name: string;
  algorithm: string;
  num_trees: number;
  max_depth: number;
  dataset_size: number;
  train_size: number;
  test_size: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  confusion_matrix: {
    true_negative: number;
    false_positive: number;
    false_negative: number;
    true_positive: number;
  };
  feature_importances: {
    feature: string;
    label: string;
    importance: number;
  }[];
  trained_at: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'scanner' }
  | { page: 'results'; id: number }
  | { page: 'dashboard' }
  | { page: 'history' }
  | { page: 'security-tips' };
