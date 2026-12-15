import { config } from '../config';
import { answerFromKnowledge, requiresHumanHandoff } from './knowledge';
import type { AssistantAnswer, Intent, SubIntent } from '../types';

// Kata kunci di luar konteks usaha. Diperiksa LEBIH DULU supaya pertanyaan seperti
// "harga tiket kereta" tidak ikut terjawab sebagai pertanyaan produk (temuan 17 Nov 2026:
// 1 dari 10 pertanyaan luar konteks salah kelas sebelum penjaga ini ada).
const OUT_OF_DOMAIN = /(cuaca|prakiraan|resep|masak|nasi goreng|tiket|kereta|bus|pesawat|bioskop|film|konser|dolar|kurs|saham|crypto|motor|mobil|servis|bengkel|npwp|pajak|ielts|toefl|lowongan|lamaran kerja|hasil pertandingan|liga|jadwal sholat)/i;

const INTENT_RULES: Array<{ intent: Intent; match: RegExp }> = [
  { intent: 'order_grosir', match: /(grosir|partai besar|lusin|lusinan|dozen|reseller|distributor)/i },
  { intent: 'beli_eceran', match: /(eceran|ecer|pasang|satuan|beli\s*\d|pesan\s*\d)/i },
  { intent: 'tanya_produk', match: /(bahan|nilon|ukuran|size|harga|tebal|elastis|motif|warna|kirim|stok|ready|cm)/i },
];

export function classifyMock(message: string): { intent: Intent; confidence: number } {
  if (OUT_OF_DOMAIN.test(message)) return { intent: 'lainnya', confidence: 0.4 };
  for (const rule of INTENT_RULES) if (rule.match.test(message)) return { intent: rule.intent, confidence: 0.6 };
  return { intent: 'lainnya', confidence: 0.35 };
}

export function replyFor(intent: Intent, message: string): string {
  switch (intent) {
    case 'tanya_produk':
      return answerFromKnowledge(message);
    case 'beli_eceran':
      return 'Pembelian eceran dilakukan langsung di toko resmi kami di Shopee (afitria89). Tautannya tersedia di bawah.';
    case 'order_grosir':
      return 'Untuk pesanan partai besar, silakan isi form kebutuhan (nama, varian, jumlah lusin). Pesan otomatis akan terbuka di WhatsApp pengelola.';
    default:
      return 'Pertanyaan ini di luar informasi kaos kaki Afitria Socks. Saya bisa bantu soal spesifikasi produk, tautan beli eceran di Shopee, atau form pemesanan partai besar.';
  }
}

export async function templateAnswer(message: string): Promise<AssistantAnswer> {
  const { intent, confidence } = classifyMock(message);
  const reply = replyFor(intent, message);
  return {
    intent,
    intents: [intent],
    subIntents: [],
    confidence,
    reply,
    source: 'template',
    degraded: false,
    ...(intent === 'tanya_produk' && requiresHumanHandoff(message)
      ? { handoff: true }
      : {}),
  };
}

const INTENTS: readonly Intent[] = ['tanya_produk', 'beli_eceran', 'order_grosir', 'lainnya'];
const SUB_INTENTS: readonly SubIntent[] = [
  'beli_eceran',
  'cancel_order',
  'closure_chitchat',
  'complain_return',
  'greeting_chitchat',
  'order_grosir',
  'out_of_scope',
  'payment_info',
  'shipping_info',
  'stock_check',
  'tanya_product',
];

function isIntent(value: unknown): value is Intent {
  return typeof value === 'string' && (INTENTS as readonly string[]).includes(value);
}

function isSubIntent(value: unknown): value is SubIntent {
  return typeof value === 'string' && (SUB_INTENTS as readonly string[]).includes(value);
}

// Kegagalan proxy dibedakan supaya kebijakan percobaan ulang tidak menebak-nebak:
// 5xx/429/galat jaringan layak diulang, sedangkan timeout, 4xx, dan balasan rusak tidak.
class AiHttpError extends Error {
  constructor(readonly status: number) {
    super(`ai responded ${status}`);
    this.name = 'AiHttpError';
  }
}

class AiTimeoutError extends Error {
  constructor(readonly timeoutMs: number) {
    super(`ai request timed out after ${timeoutMs}ms`);
    this.name = 'AiTimeoutError';
  }
}

class AiInvalidResponseError extends Error {
  constructor(detail: string) {
    super(`invalid ai response: ${detail}`);
    this.name = 'AiInvalidResponseError';
  }
}

function isRetryable(err: unknown): boolean {
  if (err instanceof AiTimeoutError || err instanceof AiInvalidResponseError) return false;
  if (err instanceof AiHttpError) return err.status >= 500 || err.status === 429;
  return true; // ECONNREFUSED, socket reset, dan sejenisnya biasanya sesaat
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function postOnce(path: string, body: unknown): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.ai.timeoutMs);
  try {
    let res: Response;
    try {
      res = await fetch(`${config.ai.url}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-API-Key': config.ai.key },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      if (controller.signal.aborted) throw new AiTimeoutError(config.ai.timeoutMs);
      throw err;
    }
    if (!res.ok) throw new AiHttpError(res.status);
    let payload: unknown;
    try {
      payload = await res.json();
    } catch (err) {
      if (controller.signal.aborted) throw new AiTimeoutError(config.ai.timeoutMs);
      throw new AiInvalidResponseError(`${path} did not return JSON`);
    }
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
      throw new AiInvalidResponseError(`${path} returned ${Array.isArray(payload) ? 'an array' : typeof payload}`);
    }
    return payload as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const attempts = Math.max(1, config.ai.retries + 1);
  for (let attempt = 1; ; attempt++) {
    try {
      return await postOnce(path, body);
    } catch (err) {
      if (attempt >= attempts || !isRetryable(err)) throw err;
      console.warn(`[ai] ${path} attempt ${attempt}/${attempts} failed, retrying: ${(err as Error).message}`);
      await sleep(config.ai.retryDelayMs * attempt);
    }
  }
}

function normalizeConfidence(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

async function realAnswer(message: string): Promise<AssistantAnswer> {
  const predicted = await post('/predict-intent', { text: message });
  const rawIntents: unknown[] = Array.isArray(predicted.intents)
    ? predicted.intents
    : [predicted.intent];
  if (rawIntents.length === 0 || !rawIntents.every(isIntent)) {
    throw new AiInvalidResponseError(`unknown intent list ${JSON.stringify(rawIntents)}`);
  }
  const intents = rawIntents.filter(isIntent);
  const rawSubIntents: unknown[] = Array.isArray(predicted.sub_intents)
    ? predicted.sub_intents
    : [];
  if (!rawSubIntents.every(isSubIntent)) {
    throw new AiInvalidResponseError(`unknown sub-intent list ${JSON.stringify(rawSubIntents)}`);
  }
  const subIntents = [...new Set(rawSubIntents.filter(isSubIntent))];
  const rawIntent = intents[0];
  const confidence = normalizeConfidence(predicted.confidence);
  if (rawIntent !== 'tanya_produk') {
    return {
      intent: rawIntent,
      intents,
      subIntents,
      confidence,
      reply: replyFor(rawIntent, message),
      source: 'rag',
      degraded: false,
    };
  }
  const answered = await post('/answer', { question: message });
  const reply = answered.answer;
  if (typeof reply !== 'string' || reply.trim() === '') {
    // Intent tetap dari AI, tetapi teks jawabannya tidak bisa dipakai: jawab dari
    // basis pengetahuan terverifikasi dan tandai degradasi supaya terlihat di audit log.
    console.warn('[ai] /answer returned no usable reply, using verified knowledge');
    return {
      intent: rawIntent,
      intents,
      subIntents,
      confidence,
      reply: answerFromKnowledge(message),
      source: 'template',
      degraded: true,
    };
  }
  const clarify = answered.clarify === true;
  const handoff =
    answered.handoff === true || (answered.grounded === false && !clarify);
  return {
    intent: rawIntent,
    intents,
    subIntents,
    confidence,
    reply,
    source: handoff || clarify ? 'template' : 'rag',
    degraded: false,
    ...(handoff ? { handoff: true } : {}),
    ...(clarify ? { clarify: true } : {}),
  };
}

export async function answer(message: string): Promise<AssistantAnswer> {
  if (config.ai.mode === 'mock') return templateAnswer(message);
  try {
    return await realAnswer(message);
  } catch (err) {
    console.warn('[ai] fallback to template:', (err as Error).message);
    const fallback = await templateAnswer(message);
    return { ...fallback, degraded: true };
  }
}
