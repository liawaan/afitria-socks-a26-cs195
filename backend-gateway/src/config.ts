import 'dotenv/config';

function intFromEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export const config = {
  port: Number(process.env.PORT ?? 8080),
  allowedOrigins: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  ai: {
    mode: (process.env.AI_MODE ?? 'mock') as 'mock' | 'real',
    url: (process.env.AI_SERVICE_URL ?? 'http://localhost:8000').replace(/\/+$/, ''),
    key: process.env.AI_SERVICE_KEY ?? '',
    timeoutMs: intFromEnv('AI_TIMEOUT_MS', 2500, 50, 30_000),
    // Satu percobaan ulang menutup gangguan sesaat tanpa menggandakan anggaran latensi
    // (worst case 2 x timeout). Hanya untuk 5xx/429/galat jaringan, bukan 4xx.
    retries: intFromEnv('AI_RETRIES', 1, 0, 3),
    retryDelayMs: intFromEnv('AI_RETRY_DELAY_MS', 200, 0, 2_000),
  },
  waNumber: (process.env.WA_NUMBER ?? '').replace(/\D/g, ''),
  shopeeUrl: process.env.SHOPEE_URL ?? 'https://shopee.co.id/afitria89',
  rateLimit: {
    windowMs: intFromEnv('RATE_LIMIT_WINDOW_MS', 60_000, 1_000, 3_600_000),
    max: intFromEnv('RATE_LIMIT_MAX', 30, 1, 1_000),
  },
  version: '1.0.0',
};
