import type { Request, Response } from 'express';
import { createApp } from '../src/app';
import { migrate } from '../src/db/client';

// On Vercel's read-only filesystem, fall back to /tmp if DATABASE_URL is not configured.
if (process.env.VERCEL && !process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:/tmp/app.db';
}

const app = createApp();
let migrated: Promise<void> | null = null;

function ensureMigrated(): Promise<void> {
  if (!migrated) {
    migrated = migrate().catch((err: Error) => {
      console.warn('[gateway] migration warning:', err.message);
      migrated = null;
    });
  }
  return migrated;
}

export default async function handler(req: Request, res: Response) {
  await ensureMigrated();
  return app(req, res);
}
