import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/config';
import { answer, templateAnswer } from '../src/services/aiClient';

const ORIGINAL_AI = { ...config.ai };

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function brokenJsonResponse(): Response {
  return {
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError('Unexpected token < in JSON at position 0');
    },
  } as unknown as Response;
}

function hangUntilAborted(): (url: string, init: RequestInit) => Promise<Response> {
  return (_url, init) =>
    new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => {
        reject(Object.assign(new Error('This operation was aborted'), { name: 'AbortError' }));
      });
    });
}

beforeEach(() => {
  config.ai.mode = 'real';
  config.ai.url = 'http://ai.test';
  config.ai.key = 'test-key';
  config.ai.timeoutMs = 50;
  config.ai.retries = 1;
  config.ai.retryDelayMs = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
  Object.assign(config.ai, ORIGINAL_AI);
});

describe('proksi Gen AI: ketahanan, multi-intent, dan kompatibilitas handoff/clarify', () => {
  it('memanggil /answer saat tanya_produk muncul sebagai intent kedua pada multi-intent', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          intent: 'beli_eceran',
          intents: ['beli_eceran', 'tanya_produk'],
          sub_intents: ['beli_eceran', 'tanya_product'],
          confidence: 0.82,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          answer: 'Kaos kaki muslimah berbahan Nilon dan Spandex.',
          grounded: true,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('mau beli kaos kaki 2 pasang, bahannya apa?');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.intent).toBe('beli_eceran');
    expect(result.intents).toEqual(['beli_eceran', 'tanya_produk']);
    expect(result.subIntents).toEqual(['beli_eceran', 'tanya_product']);
    expect(result.reply).toContain('Nilon');
    expect(result.source).toBe('rag');
    expect(result.degraded).toBe(false);
  });

  it('mencoba ulang sekali saat 5xx lalu memakai template gateway (source=template) untuk beli_eceran', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ detail: 'upstream down' }, 503))
      .mockResolvedValueOnce(jsonResponse({ intent: 'beli_eceran', confidence: 0.8 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('saya mau beli 2 pasang');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ intent: 'beli_eceran', source: 'template', degraded: false });
    expect(result.reply).toContain('Shopee');
  });

  it('menyerah setelah jatah percobaan habis lalu turun ke template dengan degraded=true', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ detail: 'boom' }, 500));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ intent: 'lainnya', source: 'template', degraded: true });
  });

  it('tidak mengulang kesalahan 4xx yang permanen', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({ detail: 'unauthorized' }, 401));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ source: 'template', degraded: true });
  });

  it('mengulang kegagalan jaringan lalu memakai hasil klasifikasi AI', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(jsonResponse({ intent: 'lainnya', confidence: 0.4 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ intent: 'lainnya', source: 'template', degraded: false });
  });

  it('membatalkan permintaan yang menggantung dan tidak mengulanginya', async () => {
    const fetchMock = vi.fn(hangUntilAborted());
    vi.stubGlobal('fetch', fetchMock);

    const started = Date.now();
    const result = await answer('halo');

    expect(Date.now() - started).toBeLessThan(1000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ source: 'template', degraded: true });
  });

  it('menolak label intent yang tidak dikenal sebagai balasan tidak valid', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({ intent: 'prakiraan-cuaca', confidence: 0.95 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ intent: 'lainnya', source: 'template', degraded: true });
  });

  it('mengabaikan sub_intent tak dikenal tanpa membuang intent utama yang valid', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse({
        intent: 'order_grosir',
        intents: ['order_grosir', 'order_grosir'],
        sub_intents: ['order_grosir', 'future_sub_intent'],
        confidence: 0.91,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('mau grosir 10 lusin');

    expect(result.intent).toBe('order_grosir');
    expect(result.intents).toEqual(['order_grosir']);
    expect(result.subIntents).toEqual(['order_grosir']);
    expect(result.degraded).toBe(false);
  });

  it('menolak balasan JSON yang bukan objek', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse('<html>gateway error</html>'));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ intent: 'lainnya', source: 'template', degraded: true });
  });

  it('turun ke template saat balasan bukan JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(brokenJsonResponse());
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ source: 'template', degraded: true });
  });

  it.each([
    ['objek kosong', {}],
    ['teks kosong', { answer: '   ' }],
    ['bukan teks', { answer: 42 }],
  ])('memakai jawaban basis pengetahuan bila /answer memberi %s', async (_label, payload) => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ intent: 'tanya_produk', confidence: 0.9 }))
      .mockResolvedValueOnce(jsonResponse(payload));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('bahannya nilon ya?');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.intent).toBe('tanya_produk');
    expect(result.confidence).toBe(0.9);
    expect(result.reply.toLowerCase()).toContain('nilon');
    expect(result.source).toBe('template');
    expect(result.degraded).toBe(true);
  });

  it('meneruskan jawaban /answer yang valid tanpa degradasi', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ intent: 'tanya_produk', confidence: 0.9 }))
      .mockResolvedValueOnce(jsonResponse({ answer: 'Kaos kaki kami berbahan Nilon dan Spandex.', grounded: true }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('bahannya nilon ya?');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.reply).toBe('Kaos kaki kami berbahan Nilon dan Spandex.');
    expect(result.source).toBe('rag');
    expect(result.degraded).toBe(false);
  });

  it('meneruskan flag handoff dan clarify dari /answer sesuai kontrak AE', async () => {
    const handoffFetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ intent: 'tanya_produk', confidence: 0.9 }))
      .mockResolvedValueOnce(
        jsonResponse({ answer: 'Mohon konfirmasi melalui admin.', grounded: false, handoff: true }),
      );
    vi.stubGlobal('fetch', handoffFetch);

    const handoffRes = await answer('stok produk ini masih tersedia?');
    expect(handoffRes).toMatchObject({ handoff: true, source: 'template', degraded: false });

    const clarifyFetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ intent: 'tanya_produk', confidence: 0.85 }))
      .mockResolvedValueOnce(
        jsonResponse({ answer: 'Mohon sebutkan nama produk yang dimaksud.', grounded: false, clarify: true }),
      );
    vi.stubGlobal('fetch', clarifyFetch);

    const clarifyRes = await answer('Ukuran M panjangnya berapa cm?');
    expect(clarifyRes).toMatchObject({ clarify: true, source: 'template', degraded: false });
    expect(clarifyRes.handoff).toBeUndefined();
  });

  it('tidak mempromosikan payment_info/chitchat statis (grounded=false) menjadi handoff dan memprioritaskan tanya_product pada multi-intent', async () => {
    const paymentFetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          intent: 'tanya_produk',
          intents: ['tanya_produk'],
          sub_intents: ['payment_info'],
          confidence: 0.92,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          answer: 'Metode pembayaran tersedia melalui Shopee (QRIS, COD, transfer bank).',
          sources: [],
          grounded: false,
        }),
      );
    vi.stubGlobal('fetch', paymentFetch);

    const paymentRes = await answer('Bisa bayar pakai QRIS?');
    expect(paymentRes.handoff).toBeUndefined();
    expect(paymentRes.source).toBe('template');
    expect(paymentRes.reply).toContain('QRIS');

    const greetingPlusProductFetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          intent: 'tanya_produk',
          intents: ['tanya_produk'],
          sub_intents: ['greeting_chitchat', 'tanya_product'],
          confidence: 0.9,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ answer: 'Kaos kaki muslimah berbahan Nilon dan Spandex.', grounded: true }),
      );
    vi.stubGlobal('fetch', greetingPlusProductFetch);

    await answer('Halo kak, bahannya apa?');
    const secondCallBody = JSON.parse(String(greetingPlusProductFetch.mock.calls[1][1]?.body));
    expect(secondCallBody.sub_intent).toBe('tanya_product');
  });

  it('mempertahankan hasil intent valid bila /answer gagal 502 (tidak dibuang ke classifyMock)', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ intent: 'tanya_produk', confidence: 0.93 }))
      .mockResolvedValue(jsonResponse({ detail: 'boom' }, 502));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('jam operasional hari sabtu gimana?');

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result).toMatchObject({
      intent: 'tanya_produk',
      confidence: 0.93,
      source: 'template',
      degraded: true,
    });
    expect(result.reply).toContain('08.00–16.00 WIB');
  });

  it.each([
    ['bukan angka', 'tinggi', 0],
    ['di atas satu', 1.7, 1],
    ['di bawah nol', -0.3, 0],
  ])('menormalkan confidence %s menjadi %s', async (_label, raw, expected) => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse({ intent: 'beli_eceran', confidence: raw }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('saya mau beli 2 pasang');

    expect(result.confidence).toBe(expected);
    expect(result.degraded).toBe(false);
  });

  it('menghormati jatah percobaan nol: hanya satu panggilan', async () => {
    config.ai.retries = 0;
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 503));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.degraded).toBe(true);
  });

  it.each([
    ['Jam operasional toko hari Senin sampai Sabtu jam berapa?', '08.00–16.00 WIB'],
    ['Apakah bisa bayar pakai QRIS atau COD?', 'QRIS'],
    ['Kurir ekspedisi apa saja yang tersedia?', 'SPX'],
    ['Berapa ongkir ke Bandung?', 'checkout Shopee'],
  ])('menjangkau seluruh topik knowledge.json di mode template/fallback: %s', async (q, expected) => {
    const res = await templateAnswer(q);
    expect(res.intent).toBe('tanya_produk');
    expect(res.reply).toContain(expected);
  });
});
