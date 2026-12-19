import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { config } from '../src/config';

describe('POST /api/v1/assistant/query', () => {
  it('classifies a product question and answers from the verified knowledge file', async () => {
    const res = await request(createApp()).post('/api/v1/assistant/query').send({ message: 'bahannya nilon ya?' });
    expect(res.status).toBe(200);
    expect(res.body.intent).toBe('tanya_produk');
    expect(res.body.action).toBe('answer');
    expect(res.body.reply.toLowerCase()).toContain('nilon');
    expect(res.body.links.shopee).toBe('https://shopee.co.id/afitria89');
  });

  it.each([
    ['grosir 20 lusin bisa?', 'order_grosir', 'form'],
    ['saya mau beli 2 pasang buat sendiri', 'beli_eceran', 'shopee'],
    ['cuaca hari ini bagaimana?', 'lainnya', 'decline'],
  ])('routes %s to %s / %s', async (message, intent, action) => {
    const res = await request(createApp()).post('/api/v1/assistant/query').send({ message });
    expect(res.status).toBe(200);
    expect(res.body.intent).toBe(intent);
    expect(res.body.action).toBe(action);
  });

  it('rejects an empty message with a field-level 400', async () => {
    const res = await request(createApp()).post('/api/v1/assistant/query').send({ message: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('message');
  });

  it.each([
    'cuaca hari ini di Bekasi bagaimana',
    'resep nasi goreng sederhana',
    'harga tiket kereta Jakarta Surabaya',
    'jadwal bioskop malam ini',
    'nilai tukar dolar ke rupiah',
    'cara servis motor matic',
    'lowongan kerja guru di Bekasi',
    'hasil pertandingan bola semalam',
    'cara daftar NPWP online',
    'tips belajar IELTS cepat',
  ])('menolak pertanyaan di luar konteks usaha: %s', async (message) => {
    const res = await request(createApp()).post('/api/v1/assistant/query').send({ message });
    expect(res.status).toBe(200);
    expect(res.body.intent).toBe('lainnya');
    expect(res.body.action).toBe('decline');
    expect(res.body.reply).toContain('di luar informasi kaos kaki Afitria Socks');
  });

  it('reports degradation when the AI path fails and the template answers instead', async () => {
    const app = createApp({
      answer: async () => ({
        intent: 'lainnya',
        intents: ['lainnya'],
        subIntents: [],
        confidence: 0.2,
        reply: 'fallback',
        source: 'template',
        degraded: true,
      }),
    });
    const res = await request(app).post('/api/v1/assistant/query').send({ message: 'halo' });
    expect(res.status).toBe(200);
    expect(res.body.degraded).toBe(true);
    expect(res.body.source).toBe('template');
  });

  it('returns all predicted intents while preserving the primary intent', async () => {
    const app = createApp({
      answer: async () => ({
        intent: 'beli_eceran',
        intents: ['beli_eceran', 'tanya_produk'],
        subIntents: ['beli_eceran', 'tanya_product'],
        confidence: 0.82,
        reply: 'Kaos kaki berbahan Nilon dan Spandex.',
        source: 'rag',
        degraded: false,
      }),
    });

    const res = await request(app).post('/api/v1/assistant/query').send({ message: 'mau beli, bahannya apa?' });

    expect(res.status).toBe(200);
    expect(res.body.intent).toBe('beli_eceran');
    expect(res.body.intents).toEqual(['beli_eceran', 'tanya_produk']);
    expect(res.body.sub_intents).toEqual(['beli_eceran', 'tanya_product']);
  });

  it('routes AI handoff flag, complain_return sub_intent, and clarify flag properly', async () => {
    const handoffApp = createApp({
      answer: async () => ({
        intent: 'tanya_produk',
        intents: ['tanya_produk'],
        subIntents: ['complain_return'],
        confidence: 0.88,
        reply: 'Mohon konfirmasi melalui admin.',
        source: 'template',
        degraded: false,
        handoff: true,
      }),
    });
    const handoffRes = await request(handoffApp)
      .post('/api/v1/assistant/query')
      .send({ message: 'kaos kakinya ada yang robek sedikit' });
    expect(handoffRes.status).toBe(200);
    expect(handoffRes.body.action).toBe('handoff');
    expect(handoffRes.body.links.whatsapp).toMatch(/^https:\/\/wa\.me\/6280000000001/);

    const clarifyApp = createApp({
      answer: async () => ({
        intent: 'tanya_produk',
        intents: ['tanya_produk'],
        subIntents: [],
        confidence: 0.5,
        reply: 'Mohon sebutkan nama produk yang dimaksud.',
        source: 'template',
        degraded: false,
        clarify: true,
      }),
    });
    const clarifyRes = await request(clarifyApp)
      .post('/api/v1/assistant/query')
      .send({ message: 'Ukuran M panjangnya berapa cm?' });
    expect(clarifyRes.status).toBe(200);
    expect(clarifyRes.body.action).toBe('clarify');
    expect(clarifyRes.body.links.shopee).toBe(config.shopeeUrl);
  });

  it('routes unavailable product facts in mock mode to handoff', async () => {
    const res = await request(createApp())
      .post('/api/v1/assistant/query')
      .send({ message: 'Informasi ketebalan produk ini apa?' });

    expect(res.status).toBe(200);
    expect(res.body.action).toBe('handoff');
    expect(res.body.reply).toContain('WhatsApp');
  });
});
