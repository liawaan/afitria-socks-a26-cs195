import { readFileSync } from 'node:fs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const app = createApp();

describe('dokumentasi api', () => {
  it('menyajikan openapi.json v1.1.0 yang sinkron dan memuat keenam endpoint', async () => {
    const rootSpec = readFileSync('openapi.json', 'utf8').replace(/\r\n/g, '\n');
    const bundledSpec = readFileSync('src/data/openapi.json', 'utf8').replace(/\r\n/g, '\n');
    expect(bundledSpec).toBe(rootSpec);

    const res = await request(app).get('/api/v1/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(res.body.info.version).toBe('1.1.0');
    expect(Object.keys(res.body.paths).sort()).toEqual([
      '/assistant/query',
      '/catalog',
      '/health',
      '/leads/wholesale',
      '/recommendations',
      '/stats',
    ]);
  });

  it('menyajikan halaman swagger ui', async () => {
    const res = await request(app).get('/api/v1/docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger');
  });
});
