import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeAll } from 'vitest';

// Isolate unit tests from developer's local .env (e.g. AI_MODE=real) and ./data/app.db.
process.env.AI_MODE = 'mock';
process.env.WA_NUMBER = '6280000000001';
const dir = mkdtempSync(path.join(tmpdir(), 'afitria-vitest-'));
process.env.DATABASE_URL = `file:${path.join(dir, 'test.db').replace(/\\/g, '/')}`;

beforeAll(async () => {
  const { migrate } = await import('../src/db/client');
  await migrate();
});
