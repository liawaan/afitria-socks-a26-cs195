import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeAll } from 'vitest';

// Every test file gets its own throwaway database, so importing the app never touches the
// developer's ./data/app.db and the audit-log writes land somewhere real.
const dir = mkdtempSync(path.join(tmpdir(), 'afitria-vitest-'));
process.env.DATABASE_URL = `file:${path.join(dir, 'test.db').replace(/\\/g, '/')}`;

beforeAll(async () => {
  const { migrate } = await import('../src/db/client');
  await migrate();
});
