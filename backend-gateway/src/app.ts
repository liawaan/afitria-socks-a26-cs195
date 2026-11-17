import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from './config';
import { apiRouter } from './routes';
import { answer } from './services/aiClient';
import type { Deps } from './types';

export function createApp(overrides: Partial<Deps> = {}) {
  const deps: Deps = { now: () => new Date(), rand: Math.random, answer, ...overrides };
  const app = express();

  app.use(cors({ origin: config.allowedOrigins }));
  app.use(express.json({ limit: '16kb' }));

  app.use('/api/v1', apiRouter(deps));

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' } });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[error]', err.message);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'Terjadi kesalahan di server. Coba lagi.' } });
  });

  return app;
}
