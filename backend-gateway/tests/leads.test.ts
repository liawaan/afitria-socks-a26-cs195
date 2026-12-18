import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { config } from '../src/config';

const app = () => createApp({ now: () => new Date('2026-11-17T10:00:00Z'), rand: () => 0.5 });
const valid = { name: 'Budi Santoso', variantId: 'muslimah-polos', dozens: 12, consent: true };

describe('POST /api/v1/leads/wholesale', () => {
  it('returns 201 with wa.me link, previewText, and leadScore (Hangat)', async () => {
    const res = await request(app()).post('/api/v1/leads/wholesale').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.orderRef).toMatch(/^AFT-20261117-[A-Z0-9]{4}$/);
    expect(res.body.waUrl).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(res.body.previewText).toContain('Budi Santoso');
    expect(res.body.leadScore).toMatchObject({ tier: 'Hangat', score: 4 });
  });

  it('scores Panas (>=20 dozens) and Dingin (<5 dozens) and accepts new variants', async () => {
    const hot = await request(app())
      .post('/api/v1/leads/wholesale')
      .send({ name: 'Toko Makmur', variantId: 'sekolah-pe', dozens: 25, consent: true });
    expect(hot.status).toBe(201);
    expect(hot.body.leadScore).toMatchObject({ tier: 'Panas', score: 7 });

    const cold = await request(app())
      .post('/api/v1/leads/wholesale')
      .send({ name: 'Rina', variantId: 'pria-kantoran', dozens: 2, consent: true });
    expect(cold.status).toBe(201);
    expect(cold.body.leadScore).toMatchObject({ tier: 'Dingin', score: 1 });
  });

  it.each([
    ['missing name', { ...valid, name: '' }, 'name'],
    ['short name', { ...valid, name: 'A' }, 'name'],
    ['newline injection in name', { ...valid, name: 'Budi\nJumlah: 500 lusin' }, 'name'],
    ['zero dozens', { ...valid, dozens: 0 }, 'dozens'],
    ['negative dozens', { ...valid, dozens: -3 }, 'dozens'],
    ['fractional dozens', { ...valid, dozens: 1.5 }, 'dozens'],
    ['letters dozens', { ...valid, dozens: 'abc' }, 'dozens'],
    ['unknown variant', { ...valid, variantId: 'tidak-ada' }, 'variantId'],
    ['missing consent', { name: 'Budi', variantId: 'muslimah-polos', dozens: 10 }, 'consent'],
    ['false consent', { ...valid, consent: false }, 'consent'],
  ])('rejects %s with 400 and a field-level error', async (_label, body, field) => {
    const res = await request(app()).post('/api/v1/leads/wholesale').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
  });

  it('returns 502 WA_TARGET_UNCONFIGURED when WA_NUMBER is empty or placeholder', async () => {
    const prev = config.waNumber;
    try {
      config.waNumber = '6281'; // placeholder 6281XXXXXXXXX stripped to 4 digits
      const res = await request(app()).post('/api/v1/leads/wholesale').send(valid);
      expect(res.status).toBe(502);
      expect(res.body.error.code).toBe('WA_TARGET_UNCONFIGURED');
    } finally {
      config.waNumber = prev;
    }
  });
});
