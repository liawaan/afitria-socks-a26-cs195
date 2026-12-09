import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = () => createApp({ now: () => new Date('2026-11-17T10:00:00Z'), rand: () => 0.5 });
const valid = { name: 'Budi Santoso', variantId: 'muslimah-polos', dozens: 12 };

describe('POST /api/v1/leads/wholesale', () => {
  it('returns 201 with a wa.me link and the message preview', async () => {
    const res = await request(app()).post('/api/v1/leads/wholesale').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.orderRef).toMatch(/^AFT-20261117-[A-Z0-9]{4}$/);
    expect(res.body.waUrl).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(res.body.previewText).toContain('Budi Santoso');
  });

  it.each([
    ['missing name', { ...valid, name: '' }, 'name'],
    ['short name', { ...valid, name: 'A' }, 'name'],
    ['zero dozens', { ...valid, dozens: 0 }, 'dozens'],
    ['negative dozens', { ...valid, dozens: -3 }, 'dozens'],
    ['fractional dozens', { ...valid, dozens: 1.5 }, 'dozens'],
    ['letters dozens', { ...valid, dozens: 'abc' }, 'dozens'],
    ['unknown variant', { ...valid, variantId: 'tidak-ada' }, 'variantId'],
  ])('rejects %s with 400 and a field-level error', async (_label, body, field) => {
    const res = await request(app()).post('/api/v1/leads/wholesale').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
  });
});
