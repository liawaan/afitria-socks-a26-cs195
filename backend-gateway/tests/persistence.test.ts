import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let app: Express;
let db: typeof import('../src/db/client');
let tempDir: string;

beforeAll(async () => {
  tempDir = mkdtempSync(path.join(tmpdir(), 'afitria-it-'));
  db = await import('../src/db/client');
  db.closeDb();
  process.env.DATABASE_URL = `file:${path.join(tempDir, 'it.db').replace(/\\/g, '/')}`;
  process.env.WA_NUMBER = '6280000000001';
  await db.migrate();
  const { createApp } = await import('../src/app');
  app = createApp({ now: () => new Date('2026-11-17T10:00:00Z'), rand: () => 0.5 });
});

afterAll(() => {
  try {
    db.closeDb();
  } catch {
    // already closed by the last test
  }
  try {
    rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // best-effort cleanup
  }
});

describe('endpoint menulis ke database', () => {
  it('POST /leads/wholesale menyimpan lead, skor prioritas, dan consent_at', async () => {
    const res = await request(app)
      .post('/api/v1/leads/wholesale')
      .send({ name: 'Budi', variantId: 'muslimah-polos', dozens: 12, consent: true });

    expect(res.status).toBe(201);
    const rows = await db.listLeads();
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('Budi');
    expect(rows[0].dozens).toBe(12);
    expect(rows[0].ref).toBe(res.body.orderRef);
    expect(rows[0].leadScore).toBe(4);
    expect(rows[0].leadTier).toBe('Hangat');
    expect(rows[0].consentAt).toBe('2026-11-17T10:00:00.000Z');
  });

  it('POST /assistant/query mencatat riwayat inferensi', async () => {
    const res = await request(app)
      .post('/api/v1/assistant/query')
      .send({ message: 'apakah ada ukuran 40?' });

    expect(res.status).toBe(200);
    const stats = await db.assistantStats();
    expect(stats.total).toBe(1);
  });

  it('tetap 201 ketika database tidak bisa ditulis (order tidak boleh hilang)', async () => {
    const goodUrl = process.env.DATABASE_URL;
    db.closeDb();
    // Pointing SQLite at a directory fails deterministically on both Windows and Linux.
    process.env.DATABASE_URL = `file:${tempDir.replace(/\\/g, '/')}`;

    const res = await request(app)
      .post('/api/v1/leads/wholesale')
      .send({ name: 'Sari', variantId: 'muslimah-polos', dozens: 2, consent: true });

    expect(res.status).toBe(201);
    expect(res.body.waUrl).toMatch(/^https:\/\/wa\.me\//);

    process.env.DATABASE_URL = goodUrl;
    db.closeDb();
  });
});
