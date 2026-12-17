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
    expect(res.body.reply).toContain('nilon');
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
      answer: async () => ({ intent: 'lainnya', intents: ['lainnya'], subIntents: [], confidence: 0.2, reply: 'fallback', source: 'template', degraded: true }),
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
        reply: 'Pembelian eceran tersedia di Shopee.',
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

  it('exposes configured support links for an AI handoff', async () => {
    const previousNumber = config.waNumber;
    config.waNumber = '6281234567890';
    try {
      const app = createApp({
        answer: async () => ({
          intent: 'tanya_produk',
          intents: ['tanya_produk'],
          subIntents: [],
          confidence: 0.82,
          reply: 'Mohon konfirmasi melalui admin.',
          source: 'template',
          degraded: false,
          handoff: true,
        }),
      });

      const res = await request(app)
        .post('/api/v1/assistant/query')
        .send({ message: 'stok produk ini masih tersedia?' });

      expect(res.status).toBe(200);
      expect(res.body.action).toBe('handoff');
      expect(res.body.links.whatsapp).toMatch(/^https:\/\/wa\.me\/6281234567890/);
      expect(res.body.links.shopee).toBe(config.shopeeUrl);
    } finally {
      config.waNumber = previousNumber;
    }
  });

  it('routes an AI clarification response to the clarify action', async () => {
    const app = createApp({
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

    const res = await request(app)
      .post('/api/v1/assistant/query')
      .send({ message: 'Ukuran M panjangnya berapa cm?' });

    expect(res.status).toBe(200);
    expect(res.body.action).toBe('clarify');
    expect(res.body.reply).toContain('nama produk');
  });

  it.each([
    ['halo min', 'greeting_chitchat', 'Halo! Selamat datang di Afitria Socks.'],
    ['terima kasih', 'closure_chitchat', 'Terima kasih telah menghubungi Afitria Socks.'],
    ['bisa bayar COD?', 'payment_info', 'Afitria Socks menyediakan berbagai metode pembayaran melalui Shopee.'],
  ])(
    'does not turn static ungrounded AI responses (%s) into action=handoff',
    async (message, subIntent, staticReply) => {
      const app = createApp({
        answer: async () => ({
          intent: 'tanya_produk',
          intents: ['tanya_produk'],
          subIntents: [subIntent as 'greeting_chitchat' | 'closure_chitchat' | 'payment_info'],
          confidence: 0.9,
          reply: staticReply,
          source: 'rag',
          degraded: false,
        }),
      });

      const res = await request(app).post('/api/v1/assistant/query').send({ message });

      expect(res.status).toBe(200);
      expect(res.body.action).not.toBe('handoff');
      expect(res.body.action).toBe('answer');
      expect(res.body.reply).toBe(staticReply);
    },
  );

  it('uses the knowledge gap to hand off unavailable product facts', async () => {
    const res = await request(createApp())
      .post('/api/v1/assistant/query')
      .send({ message: 'Informasi ketebalan produk ini apa?' });

    expect(res.status).toBe(200);
    expect(res.body.action).toBe('handoff');
    expect(res.body.reply).toContain('WhatsApp');
    expect(res.body.links.shopee).toBe(config.shopeeUrl);
  });
});
