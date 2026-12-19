import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from './config';
import { apiRouter } from './routes';
import { answer } from './services/aiClient';
import { maskPhoneNumbers } from './services/privacy';
import type { Deps } from './types';

type HttpBodyError = Error & { status?: number; statusCode?: number; type?: string };

export function createApp(overrides: Partial<Deps> = {}) {
  const deps: Deps = { now: () => new Date(), rand: Math.random, answer, ...overrides };
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(cors({ origin: config.allowedOrigins }));
  app.use(express.json({ limit: '16kb' }));

  app.use('/api/v1', apiRouter(deps));

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' } });
  });

  app.use((err: HttpBodyError, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status ?? err.statusCode;
    if (err.type === 'entity.too.large' || status === 413) {
      return res.status(413).json({
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Ukuran payload melebihi batas 16 KB.' },
      });
    }
    if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && status === 400)) {
      return res.status(400).json({
        error: { code: 'INVALID_JSON', message: 'Format JSON permintaan tidak valid.' },
      });
    }
    console.error('[error]', maskPhoneNumbers(err.message));
    return res
      .status(500)
      .json({ error: { code: 'INTERNAL', message: 'Terjadi kesalahan di server. Coba lagi.' } });
  });

  return app;
}
