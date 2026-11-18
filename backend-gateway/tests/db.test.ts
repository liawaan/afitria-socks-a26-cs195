import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let dir: string;
let db: typeof import('../src/db/client');

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'afitria-db-'));
  process.env.DATABASE_URL = `file:${path.join(dir, 'test.db').replace(/\\/g, '/')}`;
  db = await import('../src/db/client');
  await db.migrate();
});

afterAll(async () => {
  // Windows keeps the sqlite file locked while the client is open: close first, then retry the
  // removal. Housekeeping must never fail the suite, so the last attempt is swallowed.
  db.closeDb();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      rmSync(dir, { recursive: true, force: true });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
});

describe('persistensi', () => {
  it('menyimpan lead grosir dan membacanya kembali', async () => {
    await db.insertLead({
      ref: 'AF-1', name: 'Toko A', variantId: 'v1', dozens: 12,
    });
    const rows = await db.listLeads();
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('Toko A');
    expect(rows[0].ref).toBe('AF-1');
    expect(rows[0].dozens).toBe(12);
  });

  it('mencatat riwayat inferensi dan menghitungnya', async () => {
    await db.logAssistantQuery({ query: 'ada ukuran 40?', intent: 'tanya_produk', confidence: 0.91, source: 'template', degraded: true });
    const stats = await db.assistantStats();
    expect(stats.total).toBe(1);
    expect(stats.byIntent.tanya_produk).toBe(1);
  });
});
