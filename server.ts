import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  clearAllScans,
  deleteScanById,
  getDatabase,
  getScanById,
  getStatistics,
  insertScan,
  listScans,
} from './server/db.ts';
import {
  buildFeatureAnalysis,
  extractFeaturesFromUrl,
  featuresToVector,
  validateAndNormalizeUrl,
} from './server/ml/featureExtraction.ts';
import {
  classifyUrlProbabilities,
  loadOrTrainModel,
  trainAndPersistModel,
} from './server/ml/trainModel.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

// Initialize SQLite database and trained Random Forest model
getDatabase();
let modelBundle = loadOrTrainModel();

console.log(
  `[PhishGuard] Loaded ${modelBundle.metrics.model_name} (${modelBundle.metrics.num_trees} trees, accuracy: ${modelBundle.metrics.accuracy}%, dataset: ${modelBundle.metrics.dataset_size} URLs)`,
);

// Security response headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Simple API routes
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    model_loaded: Boolean(modelBundle?.forest?.trees?.length),
    model_name: modelBundle.metrics.model_name,
  });
});

app.get('/api/model-metrics', (_req: Request, res: Response) => {
  res.json(modelBundle.metrics);
});

app.post('/api/model/retrain', (_req: Request, res: Response) => {
  try {
    modelBundle = trainAndPersistModel();
    res.json({
      message: 'Random Forest model retrained successfully.',
      metrics: modelBundle.metrics,
    });
  } catch (err) {
    console.error('[PhishGuard] Model retrain error:', err);
    res.status(500).json({ error: 'Unable to retrain the model at this time.' });
  }
});

app.post('/api/scan', (req: Request, res: Response) => {
  try {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const validation = validateAndNormalizeUrl(rawUrl);

    if (!validation.valid || !validation.normalized) {
      res.status(400).json({
        error: validation.error ?? 'Invalid URL provided.',
      });
      return;
    }

    const urlToAnalyze = validation.normalized;
    const { features, hostname, matchedKeywords, impersonatedBrand } =
      extractFeaturesFromUrl(urlToAnalyze);
    const vector = featuresToVector(features);
    const prediction = classifyUrlProbabilities(modelBundle.forest, vector);
    const analysis = buildFeatureAnalysis(features, matchedKeywords, impersonatedBrand);

    const saved = insertScan({
      url: urlToAnalyze,
      hostname,
      status: prediction.status,
      classification: prediction.classification,
      risk_score: prediction.riskScore,
      confidence: prediction.confidence,
      phishing_probability: prediction.phishingProbability,
      legitimate_probability: prediction.legitimateProbability,
      features,
      feature_details: analysis.feature_details,
      suspicious_indicators: analysis.suspicious_indicators,
      safe_indicators: analysis.safe_indicators,
      model_name: modelBundle.metrics.model_name,
      scanned_at: new Date().toISOString(),
    });

    res.status(201).json(saved);
  } catch (err) {
    console.error('[PhishGuard] Scan error:', err);
    res.status(500).json({ error: 'Failed to analyze URL. Please verify the input and try again.' });
  }
});

app.get('/api/history', (req: Request, res: Response) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : 200;
    const limit = Number.isFinite(limitRaw) ? limitRaw : 200;

    const items = listScans({ search, status, limit });
    res.json({ items, total: items.length });
  } catch (err) {
    console.error('[PhishGuard] History list error:', err);
    res.status(500).json({ error: 'Unable to load scan history.' });
  }
});

app.get('/api/history/:id', (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid scan record ID.' });
      return;
    }

    const record = getScanById(id);
    if (!record) {
      res.status(404).json({ error: 'Scan record not found.' });
      return;
    }

    res.json(record);
  } catch (err) {
    console.error('[PhishGuard] History detail error:', err);
    res.status(500).json({ error: 'Unable to load scan details.' });
  }
});

app.delete('/api/history/:id', (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid scan record ID.' });
      return;
    }

    const deleted = deleteScanById(id);
    if (!deleted) {
      res.status(404).json({ error: 'Scan record not found.' });
      return;
    }

    res.json({ deleted: true, id });
  } catch (err) {
    console.error('[PhishGuard] History delete error:', err);
    res.status(500).json({ error: 'Unable to delete scan record.' });
  }
});

app.delete('/api/history', (req: Request, res: Response) => {
  try {
    const confirmed = req.query.confirm === 'true' || req.body?.confirm === true;
    if (!confirmed) {
      res.status(400).json({ error: 'Explicit confirmation is required to clear all scan history.' });
      return;
    }

    const removed = clearAllScans();
    res.json({ cleared: true, removed });
  } catch (err) {
    console.error('[PhishGuard] History clear error:', err);
    res.status(500).json({ error: 'Unable to clear scan history.' });
  }
});

app.get('/api/statistics', (_req: Request, res: Response) => {
  try {
    const stats = getStatistics();
    res.json(stats);
  } catch (err) {
    console.error('[PhishGuard] Statistics error:', err);
    res.status(500).json({ error: 'Unable to load dashboard statistics.' });
  }
});

// Unknown API routes return JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[PhishGuard] Unhandled server error:', err);
    res.status(500).json({ error: 'An internal server error occurred.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[PhishGuard] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[PhishGuard] Fatal startup error:', err);
  process.exit(1);
});
