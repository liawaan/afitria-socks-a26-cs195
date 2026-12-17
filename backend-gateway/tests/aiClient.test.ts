import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/config';
import { answer } from '../src/services/aiClient';

// Salinan nilai asli supaya setiap tes meninggalkan config seperti semula.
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

describe('proksi Gen AI: ketahanan terhadap kegagalan', () => {
  it('preserves multiple intents returned by the AI service', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonResponse({
        intent: 'beli_eceran',
        intents: ['beli_eceran'],
        sub_intents: ['beli_eceran', 'tanya_product'],
        confidence: 0.82,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('mau beli kaos kaki, bahannya apa?');

    expect(result.intent).toBe('beli_eceran');
    expect(result.intents).toEqual(['beli_eceran']);
    expect(result.subIntents).toEqual(['beli_eceran', 'tanya_product']);
  });

  it('memanggil /answer ketika tanya_produk muncul sebagai intent sekunder', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          intent: 'beli_eceran',
          intents: ['beli_eceran', 'tanya_produk'],
          sub_intents: ['beli_eceran', 'tanya_product'],
          confidence: 0.85,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          answer: 'Kaos kaki muslimah hitam berbahan nilon spandex.',
          sources: [],
          grounded: true,
          handoff: false,
          clarify: false,
          latency_ms: 5,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('mau beli kaos kaki muslimah hitam, bahannya apa ya?');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.intent).toBe('beli_eceran');
    expect(result.intents).toEqual(['beli_eceran', 'tanya_produk']);
    expect(result.reply).toBe('Kaos kaki muslimah hitam berbahan nilon spandex.');
    expect(result.source).toBe('rag');
    expect(result.degraded).toBe(false);
  });

  it('mencoba ulang sekali saat 5xx lalu memakai jawaban AI bila percobaan kedua berhasil', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ detail: 'upstream down' }, 503))
      .mockResolvedValueOnce(jsonResponse({ intent: 'beli_eceran', confidence: 0.8 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('saya mau beli 2 pasang');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ intent: 'beli_eceran', source: 'rag', degraded: false });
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

  it('mengulang kegagalan jaringan lalu memakai jawaban AI', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(jsonResponse({ intent: 'lainnya', confidence: 0.4 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ intent: 'lainnya', source: 'rag', degraded: false });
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
    expect(result.reply).toContain('nilon');
    expect(result.source).toBe('template');
    expect(result.degraded).toBe(true);
  });

  it('meneruskan jawaban /answer yang valid tanpa degradasi', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ intent: 'tanya_produk', confidence: 0.9 }))
      .mockResolvedValueOnce(jsonResponse({ answer: 'Kaos kaki kami berbahan nilon.' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('bahannya nilon ya?');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.reply).toBe('Kaos kaki kami berbahan nilon.');
    expect(result.source).toBe('rag');
    expect(result.degraded).toBe(false);
  });

  it('meneruskan handoff eksplisit dari AI ke gateway', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ intent: 'tanya_produk', confidence: 0.9 }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          answer: 'Mohon konfirmasi melalui admin.',
          grounded: false,
          handoff: true,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('stok produk ini masih tersedia?');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({
      handoff: true,
      source: 'template',
      degraded: false,
    });
  });

  it('meneruskan permintaan klarifikasi dari AI ke gateway', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ intent: 'tanya_produk', confidence: 0.9 }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          answer: 'Mohon sebutkan nama produk yang dimaksud.',
          grounded: false,
          clarify: true,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('Ukuran M panjangnya berapa cm?');

    expect(result).toMatchObject({
      clarify: true,
      source: 'template',
      degraded: false,
    });
    expect(result.handoff).toBeUndefined();
  });

  it.each([
    ['halo min', 'greeting_chitchat', 'Halo! Selamat datang di Afitria Socks.'],
    ['terima kasih', 'closure_chitchat', 'Terima kasih telah menghubungi Afitria Socks.'],
    ['bisa bayar COD?', 'payment_info', 'Afitria Socks menyediakan berbagai metode pembayaran melalui Shopee.'],
  ])(
    'tidak mengubah jawaban statis ungrounded (%s) menjadi handoff',
    async (message, subIntent, staticReply) => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(
          jsonResponse({
            intent: 'tanya_produk',
            intents: ['tanya_produk'],
            sub_intents: [subIntent],
            confidence: 0.9,
          }),
        )
        .mockResolvedValueOnce(
          jsonResponse({
            answer: staticReply,
            sources: [],
            grounded: false,
            handoff: false,
            clarify: false,
            latency_ms: 1,
          }),
        );
      vi.stubGlobal('fetch', fetchMock);

      const result = await answer(message);

      expect(result.reply).toBe(staticReply);
      expect(result.handoff).toBeUndefined();
      expect(result.clarify).toBeUndefined();
      expect(result.source).toBe('rag');
      expect(result.degraded).toBe(false);
    },
  );

  it('tidak menurunkan handoff hanya dari grounded=false bila field handoff tidak diset', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ intent: 'tanya_produk', confidence: 0.9 }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          answer: 'Halo! Selamat datang di Afitria Socks.',
          sources: [],
          grounded: false,
          latency_ms: 1,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('halo min');

    expect(result.handoff).toBeUndefined();
    expect(result.source).toBe('rag');
  });

  it('turun ke template bila /answer gagal setelah intent valid', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ intent: 'tanya_produk', confidence: 0.9 }))
      .mockResolvedValue(jsonResponse({ detail: 'boom' }, 502));
    vi.stubGlobal('fetch', fetchMock);

    const result = await answer('bahannya nilon ya?');

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result).toMatchObject({ intent: 'tanya_produk', source: 'template', degraded: true });
    expect(result.reply).toContain('nilon');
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
});
