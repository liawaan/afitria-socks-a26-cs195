import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { createClient, type Client } from '@libsql/client';

/** Read lazily so tests and serverless boots can configure env before first query. */
function databaseUrl(): string {
  return process.env.DATABASE_URL ?? 'file:./data/app.db';
}

function databaseAuthToken(): string | undefined {
  return process.env.DATABASE_AUTH_TOKEN || undefined;
}

let instance: Client | null = null;
let migratedPromise: Promise<void> | null = null;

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
    instance = createClient({ url, authToken: databaseAuthToken() });
  }
  return instance;
}

/** Close the underlying connection (tests use this; production never does). */
export function closeDb(): void {
  instance?.close();
  instance = null;
  migratedPromise = null;
}

async function addColumnIfMissing(client: Client, sql: string): Promise<void> {
  try {
    await client.execute(sql);
  } catch (err) {
    const message = (err as Error).message.toLowerCase();
    if (!message.includes('duplicate column')) throw err;
  }
}

/** Create tables & apply idempotent column migrations. Safe to call on every boot. */
export async function migrate(): Promise<void> {
  const client = db();
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS leads (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         ref TEXT NOT NULL,
         name TEXT NOT NULL,
         variant_id TEXT NOT NULL,
         dozens INTEGER NOT NULL,
         lead_score INTEGER,
         lead_tier TEXT,
         consent_at TEXT,
         created_at TEXT NOT NULL DEFAULT (datetime('now'))
       )`,
      `CREATE TABLE IF NOT EXISTS assistant_logs (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         query TEXT NOT NULL,
         intent TEXT NOT NULL,
         action TEXT,
         confidence REAL NOT NULL,
         source TEXT NOT NULL,
         degraded INTEGER NOT NULL DEFAULT 0,
         created_at TEXT NOT NULL DEFAULT (datetime('now'))
       )`,
      `CREATE INDEX IF NOT EXISTS assistant_logs_intent ON assistant_logs (intent)`,
      `CREATE INDEX IF NOT EXISTS leads_ref ON leads (ref)`,
    ],
    'write',
  );

  await addColumnIfMissing(client, 'ALTER TABLE leads ADD COLUMN lead_score INTEGER');
  await addColumnIfMissing(client, 'ALTER TABLE leads ADD COLUMN lead_tier TEXT');
  await addColumnIfMissing(client, 'ALTER TABLE leads ADD COLUMN consent_at TEXT');
  await addColumnIfMissing(client, 'ALTER TABLE assistant_logs ADD COLUMN action TEXT');
}

/** Lazily runs migrate() once per DB lifecycle; resets on failure so later writes can retry. */
export async function ensureMigrated(): Promise<void> {
  if (!migratedPromise) {
    migratedPromise = migrate().catch((err) => {
      migratedPromise = null;
      throw err;
    });
  }
  await migratedPromise;
}

export type LeadRow = {
  ref: string;
  name: string;
  variantId: string;
  dozens: number;
  leadScore?: number | null;
  leadTier?: string | null;
  consentAt?: string | null;
  createdAt?: string;
};

export type QueryLogRow = {
  query: string;
  intent: string;
  action?: string | null;
  confidence: number;
  source: string;
  degraded?: boolean;
};

export async function insertLead(lead: LeadRow): Promise<LeadRow> {
  await ensureMigrated();
  await db().execute({
    sql: 'INSERT INTO leads (ref, name, variant_id, dozens, lead_score, lead_tier, consent_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    args: [
      lead.ref,
      lead.name,
      lead.variantId,
      lead.dozens,
      lead.leadScore ?? null,
      lead.leadTier ?? null,
      lead.consentAt ?? null,
    ],
  });
  return lead;
}

export async function listLeads(): Promise<LeadRow[]> {
  await ensureMigrated();
  const res = await db().execute(
    `SELECT ref, name, variant_id AS variantId, dozens,
            lead_score AS leadScore, lead_tier AS leadTier, consent_at AS consentAt,
            created_at AS createdAt
     FROM leads ORDER BY id DESC`,
  );
  return res.rows as unknown as LeadRow[];
}

export async function logAssistantQuery(entry: QueryLogRow): Promise<void> {
  await ensureMigrated();
  await db().execute({
    sql: 'INSERT INTO assistant_logs (query, intent, action, confidence, source, degraded) VALUES (?, ?, ?, ?, ?, ?)',
    args: [
      entry.query,
      entry.intent,
      entry.action ?? null,
      entry.confidence,
      entry.source,
      entry.degraded ? 1 : 0,
    ],
  });
}

export async function assistantStats(): Promise<{ total: number; byIntent: Record<string, number> }> {
  await ensureMigrated();
  const total = await db().execute('SELECT COUNT(*) AS n FROM assistant_logs');
  const byIntent = await db().execute('SELECT intent, COUNT(*) AS n FROM assistant_logs GROUP BY intent');
  const groups = byIntent.rows as unknown as Array<{ intent: string; n: number }>;
  return {
    total: Number(total.rows[0]?.n ?? 0),
    byIntent: Object.fromEntries(groups.map((r) => [String(r.intent), Number(r.n)])),
  };
}
