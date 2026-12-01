import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let app: Express;
let db: typeof import('../src/db/client');

beforeAll(async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'afitria-it-'));
  process.env.DATABASE_URL = `file:${path.join(dir, 'it.db').replace(/\\/g, '/')}`;
  process.env.WA_NUMBER = process.env.WA_NUMBER || '628111111111';
  db = await import('../src/db/client');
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
});

describe('endpoint menulis ke database', () => {
  it('POST /leads/wholesale menyimpan satu baris dan mengembalikan ref yang sama', async () => {
    const res = await request(app)
      .post('/api/v1/leads/wholesale')
      .send({ name: 'Budi', variantId: 'muslimah-polos', dozens: 12 });

    expect(res.status).toBe(201);
    const rows = await db.listLeads();
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('Budi');
    expect(rows[0].dozens).toBe(12);
    expect(rows[0].ref).toBe(res.body.orderRef);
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
    process.env.DATABASE_URL = 'file:Z:/tidak-ada/app.db';

    const res = await request(app)
      .post('/api/v1/leads/wholesale')
      .send({ name: 'Sari', variantId: 'muslimah-polos', dozens: 2 });

    expect(res.status).toBe(201);
    expect(res.body.waUrl).toMatch(/^https:\/\/wa\.me\//);

    process.env.DATABASE_URL = goodUrl;
    db.closeDb();
  });
});
