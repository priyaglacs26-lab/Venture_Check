import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';
import {
  AiServiceError,
  generateAssumptionSuggestions,
  generateExperimentSuggestions,
  generateIdeaAnalysis,
  generateIdeaChatResponse,
  generateInterviewQuestions,
  generateNextMoves,
  isAiConfigured,
  validateAndSanitizeContext,
} from './server/aiGuidance.ts';
import type { AiChatTurn } from './server/aiGuidance.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '256kb' }));

  // AI service health/configuration endpoint (never leaks secrets)
  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const configured = isAiConfigured();
    res.json({
      ok: true,
      configured,
      provider: 'gemini',
      model: 'gemini-4-hydrogen',
      message: configured
        ? 'Gemini AI service is connected.'
        : 'Gemini AI API key is not configured. Set GEMINI_API_KEY in Settings > Secrets.',
    });
  });

  app.post('/api/ai/analyze', async (req: Request, res: Response) => {
    try {
      const ctx = validateAndSanitizeContext(req.body, { allowMentor: true });
      const analysis = await generateIdeaAnalysis(ctx);
      res.json({ ok: true, analysis });
    } catch (err) {
      handleAiRouteError(res, err);
    }
  });

  app.post('/api/ai/next-moves', async (req: Request, res: Response) => {
    try {
      const ctx = validateAndSanitizeContext(req.body, { allowMentor: true });
      const moves = await generateNextMoves(ctx);
      res.json({ ok: true, moves });
    } catch (err) {
      handleAiRouteError(res, err);
    }
  });

  app.post('/api/ai/assumptions', async (req: Request, res: Response) => {
    try {
      const ctx = validateAndSanitizeContext(req.body, { allowMentor: false });
      const assumptions = await generateAssumptionSuggestions(ctx);
      res.json({ ok: true, assumptions });
    } catch (err) {
      handleAiRouteError(res, err);
    }
  });

  app.post('/api/ai/interviews', async (req: Request, res: Response) => {
    try {
      const ctx = validateAndSanitizeContext(req.body, { allowMentor: false });
      const rawVariant = (req.body as { variantNote?: unknown })?.variantNote;
      const variantNote =
        typeof rawVariant === 'string' ? rawVariant.trim().slice(0, 160) : undefined;
      const questions = await generateInterviewQuestions(ctx, variantNote);
      res.json({ ok: true, questions });
    } catch (err) {
      handleAiRouteError(res, err);
    }
  });

  app.post('/api/ai/experiments', async (req: Request, res: Response) => {
    try {
      const ctx = validateAndSanitizeContext(req.body, { allowMentor: false });
      const experiments = await generateExperimentSuggestions(ctx);
      res.json({ ok: true, experiments });
    } catch (err) {
      handleAiRouteError(res, err);
    }
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    try {
      const ctx = validateAndSanitizeContext(req.body, { allowMentor: true });
      const body = req.body as { question?: unknown; history?: unknown };
      const question = typeof body?.question === 'string' ? body.question : '';
      const history = Array.isArray(body?.history) ? (body.history as AiChatTurn[]) : [];
      const reply = await generateIdeaChatResponse(ctx, question, history);
      res.json({ ok: true, reply });
    } catch (err) {
      handleAiRouteError(res, err);
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VentureCheck server running on http://0.0.0.0:${PORT}`);
  });
}

function handleAiRouteError(res: Response, err: unknown) {
  if (err instanceof AiServiceError) {
    res.status(err.statusCode).json({
      ok: false,
      code: err.code,
      error: err.message,
    });
    return;
  }
  const fallbackMsg = err instanceof Error ? err.message : 'Unexpected server error.';
  res.status(500).json({
    ok: false,
    code: 'AI_INTERNAL_ERROR',
    error: fallbackMsg,
  });
}

startServer().catch((err) => {
  console.error('Failed to start VentureCheck server:', err);
  process.exit(1);
});
