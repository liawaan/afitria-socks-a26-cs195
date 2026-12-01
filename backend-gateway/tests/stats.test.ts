import { readFileSync } from 'node:fs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const app = createApp();

describe('statistik toko', () => {
  it('salinan di gateway identik dengan sumber di design/data', () => {
    const gateway = readFileSync('src/data/store-facts.json', 'utf8').replace(/\r\n/g, '\n');
    const source = readFileSync('../design/data/store-facts.json', 'utf8').replace(/\r\n/g, '\n');
    expect(gateway).toBe(source);
  });

  it('GET /api/v1/stats menyajikan 13 metrik terverifikasi dan 3 yang belum', async () => {
    const res = await request(app).get('/api/v1/stats');
    expect(res.status).toBe(200);

    const sold = res.body.metrics.find((m: { key: string }) => m.key === 'sold_total');
    expect(sold.value).toBe(61514);
    expect(sold.verified).toBe(true);

    expect(res.body.metrics.filter((m: { verified: boolean }) => m.verified)).toHaveLength(13);
    expect(res.body.metrics.filter((m: { verified: boolean }) => !m.verified)).toHaveLength(3);

    expect(res.body.store.shopee).toContain('shopee.co.id/afitria89');
    expect(res.body.source).toBe('design/data/store-facts.json');
    expect(res.body.harvestDate).toBe('2026-11-08');
  });
});
