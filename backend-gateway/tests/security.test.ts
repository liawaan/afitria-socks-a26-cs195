import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { createRateLimiter } from '../src/middleware/rateLimit';
import express from 'express';

describe('Keamanan HTTP Gateway', () => {
  it('menyembunyikan X-Powered-By dan memasang header keamanan dasar', async () => {
    const res = await request(createApp()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
  });

  it('membatasi permintaan berlebih dengan 429 RATE_LIMITED dan Retry-After', async () => {
    let nowMs = 1_700_000_000_000;
    const app = express();
    app.post(
      '/test',
      createRateLimiter({ windowMs: 60_000, max: 2, now: () => new Date(nowMs) }),
      (_req, res) => res.json({ ok: true }),
    );

    expect((await request(app).post('/test')).status).toBe(200);
    expect((await request(app).post('/test')).status).toBe(200);

    const blocked = await request(app).post('/test');
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBe('60');
    expect(blocked.body.error.code).toBe('RATE_LIMITED');

    // Setelah jendela waktu berlalu, kuota kembali terbuka.
    nowMs += 60_001;
    expect((await request(app).post('/test')).status).toBe(200);
  });
});
