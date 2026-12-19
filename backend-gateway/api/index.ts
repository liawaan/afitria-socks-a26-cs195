import type { Request, Response } from 'express';
import { createApp } from '../src/app';

// On Vercel's read-only filesystem, fall back to /tmp if DATABASE_URL is not configured,
// and log an explicit warning once so ephemeral storage is never silent.
if (process.env.VERCEL && !process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:/tmp/app.db';
  console.warn(
    '[gateway] DATABASE_URL tidak diset di Vercel — menggunakan /tmp/app.db sementara (ephemeral). Set DATABASE_URL Turso untuk persistensi produksi.',
  );
}

// DB migration runs lazily only inside DB operations (leads & assistant_logs),
// so read-only routes (/health, /catalog, /stats, /recommendations) are never blocked by DB latency.
const app = createApp();

export default function handler(req: Request, res: Response) {
  return app(req, res);
}
