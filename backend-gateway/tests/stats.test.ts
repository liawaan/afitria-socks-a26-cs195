import { readFileSync } from 'node:fs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const app = createApp();

describe('statistik toko', () => {
  it('salinan di gateway identik dengan sumber di design/data dan bebas path lokal / hanger', () => {
    const gateway = readFileSync('src/data/store-facts.json', 'utf8').replace(/\r\n/g, '\n');
    const source = readFileSync('../design/data/store-facts.json', 'utf8').replace(/\r\n/g, '\n');
    expect(gateway).toBe(source);
    expect(gateway).not.toMatch(/C:\\Users\\/i);
    expect(gateway).not.toMatch(/hanger/i);
  });

  it('GET /api/v1/stats menyajikan metrik kaos kaki bersih tanpa placeholder unverified', async () => {
    const res = await request(app).get('/api/v1/stats');
    expect(res.status).toBe(200);

    const sold = res.body.metrics.find((m: { key: string }) => m.key === 'sold_total');
    const variants = res.body.metrics.find((m: { key: string }) => m.key === 'variants');
    const priceMin = res.body.metrics.find((m: { key: string }) => m.key === 'price_min');

    expect(sold.value).toBe(71158);
    expect(sold.verified).toBe(true);
    expect(variants.value).toBe(49);
    expect(priceMin.value).toBe(6120);

    expect(res.body.metrics.every((m: { verified: boolean }) => m.verified)).toBe(true);
    expect(res.body.metrics).toHaveLength(12);
    expect(res.body.top).toHaveLength(5);
    expect(res.body.top.every((t: { title: string }) => !/hanger/i.test(t.title))).toBe(true);
    expect(res.body.store.shopee).toContain('shopee.co.id/afitria89');
  });
});
