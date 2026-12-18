import { Router } from 'express';
import { config } from '../config';

async function aiServiceState(): Promise<'up' | 'down' | 'unknown'> {
  if (config.ai.mode === 'mock') return 'unknown';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.ai.healthTimeoutMs);
  try {
    const res = await fetch(`${config.ai.url}/health`, { signal: controller.signal });
    return res.ok ? 'up' : 'down';
  } catch {
    return 'down';
  } finally {
    clearTimeout(timer);
  }
}

export function healthRouter(): Router {
  const router = Router();
  router.get('/health', async (_req, res) => {
    res.json({ status: 'ok', aiService: await aiServiceState(), version: config.version });
  });
  return router;
}
