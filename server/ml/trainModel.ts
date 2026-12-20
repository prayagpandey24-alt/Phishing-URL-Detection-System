import fs from 'node:fs';
import path from 'node:path';
import type { ModelMetrics } from '../../src/types.ts';
import { FEATURE_LABELS, FEATURE_ORDER, extractFeaturesFromUrl, featuresToVector } from './featureExtraction.ts';
import {
  predictPhishingProbability,
  stratifiedSplit,
  trainRandomForest,
  type SerializedForest,
} from './randomForest.ts';

export interface LoadedModelBundle {
  forest: SerializedForest;
  metrics: ModelMetrics;
}

const DATASET_PATH = path.resolve(process.cwd(), 'dataset', 'phishing_urls_sample.csv');
const MODEL_DIR = path.resolve(process.cwd(), 'server', 'models');
const MODEL_PATH = path.join(MODEL_DIR, 'phishing_model.json');

function loadCsvDataset(filePath: string): { urls: string[]; labels: number[] } {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const urls: string[] = [];
  const labels: number[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const lastComma = line.lastIndexOf(',');
    if (lastComma === -1) continue;
    const url = line.slice(0, lastComma).trim();
    const labelStr = line.slice(lastComma + 1).trim();
    const label = Number(labelStr);
    if (!url || (label !== 0 && label !== 1)) continue;
    urls.push(url);
    labels.push(label);
  }
  return { urls, labels };
}

export function trainAndPersistModel(): LoadedModelBundle {
  if (!fs.existsSync(DATASET_PATH)) {
    throw new Error(`Training dataset not found at ${DATASET_PATH}`);
  }

  const { urls, labels } = loadCsvDataset(DATASET_PATH);
  if (urls.length < 40) {
    throw new Error('Insufficient training samples in phishing URL dataset.');
  }

  const X: number[][] = [];
  const y: number[] = [];

  for (let i = 0; i < urls.length; i++) {
    try {
      const { features } = extractFeaturesFromUrl(urls[i]);
      X.push(featuresToVector(features));
      y.push(labels[i]);
    } catch {
      // Skip malformed rows cleanly during preprocessing
    }
  }

  // Stratified 75/25 hold-out split for honest evaluation
  const { XTrain, yTrain, XTest, yTest } = stratifiedSplit(X, y, 0.25, 2026);
  const evalForest = trainRandomForest(XTrain, yTrain, {
    numTrees: 80,
    maxDepth: 8,
    minSamplesSplit: 3,
    seed: 2026,
  });

  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;

  for (let i = 0; i < XTest.length; i++) {
    const prob = predictPhishingProbability(evalForest, XTest[i]);
    const pred = prob >= 0.5 ? 1 : 0;
    const actual = yTest[i];
    if (pred === 1 && actual === 1) tp++;
    else if (pred === 0 && actual === 0) tn++;
    else if (pred === 1 && actual === 0) fp++;
    else fn++;
  }

  const totalEval = tp + tn + fp + fn || 1;
  const accuracy = (tp + tn) / totalEval;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  // Train final model on full dataset for serving predictions
  const finalForest = trainRandomForest(X, y, {
    numTrees: 80,
    maxDepth: 8,
    minSamplesSplit: 3,
    seed: 42,
  });

  const featureImportances = FEATURE_ORDER.map((key, idx) => ({
    feature: key,
    label: FEATURE_LABELS[key],
    importance: Math.round(finalForest.featureImportances[idx] * 1000) / 10,
  })).sort((a, b) => b.importance - a.importance);

  const metrics: ModelMetrics = {
    model_name: 'PhishGuard Random Forest',
    algorithm: 'Random Forest Classifier (Gini Impurity, Bootstrap Ensemble)',
    num_trees: finalForest.numTrees,
    max_depth: finalForest.maxDepth,
    dataset_size: X.length,
    train_size: XTrain.length,
    test_size: XTest.length,
    accuracy: Math.round(accuracy * 1000) / 10,
    precision: Math.round(precision * 1000) / 10,
    recall: Math.round(recall * 1000) / 10,
    f1_score: Math.round(f1Score * 1000) / 10,
    confusion_matrix: {
      true_negative: tn,
      false_positive: fp,
      false_negative: fn,
      true_positive: tp,
    },
    feature_importances: featureImportances,
    trained_at: new Date().toISOString(),
  };

  const bundle: LoadedModelBundle = { forest: finalForest, metrics };
  fs.mkdirSync(MODEL_DIR, { recursive: true });
  fs.writeFileSync(MODEL_PATH, JSON.stringify(bundle), 'utf-8');
  return bundle;
}

export function loadOrTrainModel(): LoadedModelBundle {
  try {
    if (fs.existsSync(MODEL_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf-8')) as LoadedModelBundle;
      if (parsed?.forest?.trees?.length > 0 && parsed?.metrics?.dataset_size > 0) {
        return parsed;
      }
    }
  } catch {
    // Re-train cleanly if serialized model file is corrupted
  }
  return trainAndPersistModel();
}

export function classifyUrlProbabilities(
  forest: SerializedForest,
  featureVector: number[],
): {
  phishingProbability: number;
  legitimateProbability: number;
  riskScore: number;
  confidence: number;
  status: 'Safe' | 'Suspicious' | 'Phishing';
  classification: string;
} {
  const phishingProbability = predictPhishingProbability(forest, featureVector);
  const legitimateProbability = 1 - phishingProbability;
  const riskScore = Math.max(0, Math.min(100, Math.round(phishingProbability * 100)));

  let status: 'Safe' | 'Suspicious' | 'Phishing';
  let classification: string;
  let confidence: number;

  if (riskScore >= 65) {
    status = 'Phishing';
    classification = 'High-Risk Phishing / Malicious';
    confidence = Math.round(phishingProbability * 1000) / 10;
  } else if (riskScore >= 35) {
    status = 'Suspicious';
    classification = 'Suspicious / Needs Caution';
    confidence = Math.round((1 - Math.abs(phishingProbability - 0.5) * 2) * 35 + 50);
  } else {
    status = 'Safe';
    classification = 'Safe / Legitimate';
    confidence = Math.round(legitimateProbability * 1000) / 10;
  }

  return {
    phishingProbability: Math.round(phishingProbability * 10000) / 10000,
    legitimateProbability: Math.round(legitimateProbability * 10000) / 10000,
    riskScore,
    confidence: Math.min(99.9, Math.max(50, confidence)),
    status,
    classification,
  };
}
