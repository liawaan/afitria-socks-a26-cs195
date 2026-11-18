import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const app = createApp();

describe('dokumentasi api', () => {
  it('menyajikan openapi.json yang memuat keempat endpoint', async () => {
    const res = await request(app).get('/api/v1/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(Object.keys(res.body.paths).sort()).toEqual([
      '/assistant/query',
      '/catalog',
      '/health',
      '/leads/wholesale',
      '/stats',
    ]);
  });

  it('menyajikan halaman swagger ui', async () => {
    const res = await request(app).get('/api/v1/docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger');
  });
});
