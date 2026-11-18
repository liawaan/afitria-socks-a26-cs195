import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { createClient, type Client } from '@libsql/client';

const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;

/** Read lazily so tests can point DATABASE_URL elsewhere before the first query. */
function databaseUrl(): string {
  return process.env.DATABASE_URL ?? 'file:./data/app.db';
}

let instance: Client | null = null;

/**
 * Open on first use. Importing the app must not require a working database, and a missing
 * directory must not turn into a module-load crash.
 */
function db(): Client {
  if (!instance) {
    const url = databaseUrl();
    if (url.startsWith('file:')) {
      mkdirSync(path.dirname(path.resolve(url.slice('file:'.length))), { recursive: true });
    }
    instance = createClient({ url, authToken });
  }
  return instance;
}

/** Close the underlying connection (tests use this; production never does). */
export function closeDb(): void {
  instance?.close();
  instance = null;
}

/** Create the tables this app owns. Safe to call on every boot. */
export async function migrate(): Promise<void> {
  await db().batch(
    [
      `CREATE TABLE IF NOT EXISTS leads (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         ref TEXT NOT NULL,
         name TEXT NOT NULL,
         variant_id TEXT NOT NULL,
         dozens INTEGER NOT NULL,
         created_at TEXT NOT NULL DEFAULT (datetime('now'))
       )`,
      `CREATE TABLE IF NOT EXISTS assistant_logs (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         query TEXT NOT NULL,
         intent TEXT NOT NULL,
         confidence REAL NOT NULL,
         source TEXT NOT NULL,
         degraded INTEGER NOT NULL DEFAULT 0,
         created_at TEXT NOT NULL DEFAULT (datetime('now'))
       )`,
      `CREATE INDEX IF NOT EXISTS assistant_logs_intent ON assistant_logs (intent)`,
    ],
    'write',
  );
}

export type LeadRow = {
  ref: string;
  name: string;
  variantId: string;
  dozens: number;
  createdAt?: string;
};

export type QueryLogRow = {
  query: string;
  intent: string;
  confidence: number;
  source: string;
  degraded?: boolean;
};

export async function insertLead(lead: LeadRow): Promise<LeadRow> {
  await db().execute({
    sql: 'INSERT INTO leads (ref, name, variant_id, dozens) VALUES (?, ?, ?, ?)',
    args: [lead.ref, lead.name, lead.variantId, lead.dozens],
  });
  return lead;
}

export async function listLeads(): Promise<LeadRow[]> {
  const res = await db().execute(
    `SELECT ref, name, variant_id AS variantId, dozens, created_at AS createdAt
     FROM leads ORDER BY id DESC`,
  );
  return res.rows as unknown as LeadRow[];
}

export async function logAssistantQuery(entry: QueryLogRow): Promise<void> {
  await db().execute({
    sql: 'INSERT INTO assistant_logs (query, intent, confidence, source, degraded) VALUES (?, ?, ?, ?, ?)',
    args: [entry.query, entry.intent, entry.confidence, entry.source, entry.degraded ? 1 : 0],
  });
}

export async function assistantStats(): Promise<{ total: number; byIntent: Record<string, number> }> {
  const total = await db().execute('SELECT COUNT(*) AS n FROM assistant_logs');
  const byIntent = await db().execute('SELECT intent, COUNT(*) AS n FROM assistant_logs GROUP BY intent');
  const groups = byIntent.rows as unknown as Array<{ intent: string; n: number }>;
  return {
    total: Number(total.rows[0]?.n ?? 0),
    byIntent: Object.fromEntries(groups.map((r) => [String(r.intent), Number(r.n)])),
  };
}
