import 'dotenv/config';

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
    timeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 2500),
  },
  waNumber: (process.env.WA_NUMBER ?? '').replace(/\D/g, ''),
  shopeeUrl: process.env.SHOPEE_URL ?? 'https://shopee.co.id/afitria89',
  version: '1.0.0',
};
