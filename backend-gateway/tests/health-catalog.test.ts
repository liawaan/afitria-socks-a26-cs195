import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

describe('GET /api/v1/health', () => {
  it('reports ok with app version 1.1.0', async () => {
    const res = await request(createApp()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.version).toBe('1.1.0');
    expect(['up', 'down', 'unknown']).toContain(res.body.aiService);
  });
});

describe('GET /api/v1/catalog', () => {
  it('serves 49 sock-only catalog items and 5 wholesale variants', async () => {
    const res = await request(createApp()).get('/api/v1/catalog');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBe(49);
    expect(res.body.variants.map((v: { id: string }) => v.id)).toEqual([
      'muslimah-polos',
      'muslimah-motif',
      'anak-motif',
      'sekolah-pe',
      'pria-kantoran',
    ]);
  });
});

describe('GET /api/v1/recommendations', () => {
  it('serves the 12 curated DS recommendations and 3 catalog insights', async () => {
    const res = await request(createApp()).get('/api/v1/recommendations');
    expect(res.status).toBe(200);
    expect(res.body.generatedAt).toBe('2026-12-07');
    expect(res.body.insights).toHaveLength(3);
    expect(res.body.recommendations).toHaveLength(12);
    expect(res.body.recommendations[0]).toMatchObject({
      id: expect.any(String),
      name: expect.any(String),
      category: expect.any(String),
      price: expect.any(String),
    });
  });
});

describe('HTTP error envelopes', () => {
  it('returns a JSON 404 envelope for unknown routes', async () => {
    const res = await request(createApp()).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 INVALID_JSON for malformed JSON bodies', async () => {
    const res = await request(createApp())
      .post('/api/v1/assistant/query')
      .set('Content-Type', 'application/json')
      .send('{"message":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('returns 413 PAYLOAD_TOO_LARGE for oversized JSON payloads', async () => {
    const res = await request(createApp())
      .post('/api/v1/assistant/query')
      .send({ message: 'a'.repeat(20_000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
