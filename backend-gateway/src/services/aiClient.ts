import { config } from '../config';
import { answerFromKnowledge, requiresHumanHandoff } from './knowledge';
import { maskPhoneNumbers } from './privacy';
import type { AssistantAnswer, Intent, SubIntent } from '../types';

// Kata kunci di luar konteks usaha. Diperiksa LEBIH DULU supaya pertanyaan seperti
// "harga tiket kereta" tidak ikut terjawab sebagai pertanyaan produk.
const OUT_OF_DOMAIN =
  /(cuaca|prakiraan|resep|masak|nasi goreng|tiket|kereta|bus|pesawat|bioskop|film|konser|dolar|kurs|saham|crypto|motor|mobil|servis|bengkel|npwp|pajak|ielts|toefl|lowongan|lamaran kerja|hasil pertandingan|liga|jadwal sholat|presiden)/i;

const INTENT_RULES: Array<{ intent: Intent; match: RegExp }> = [
  { intent: 'order_grosir', match: /(grosir|partai besar|lusin|lusinan|dozen|reseller|distributor)/i },
  { intent: 'beli_eceran', match: /(eceran|ecer|pasang|satuan|beli\s*\d|pesan\s*\d)/i },
  {
    intent: 'tanya_produk',
    match:
      /(bahan|material|nilon|spandex|katun|\bpe\b|ukuran|size|panjang|harga|kisaran|tebal|ketebalan|gramasi|elastis|melar|karet|motif|warna|kirim|pengiriman|ekspedisi|kurir|spx|gosend|grab|ongkir|ongkos kirim|biaya kirim|jam buka|operasional|buka jam|hari apa|libur|pembayaran|bayar|cod|qris|spaylater|transfer|payment|minimal|moq|stok|ready|cm)/i,
  },
];

export function classifyMock(message: string): { intent: Intent; confidence: number } {
  if (OUT_OF_DOMAIN.test(message)) return { intent: 'lainnya', confidence: 0.4 };
  for (const rule of INTENT_RULES) {
    if (rule.match.test(message)) return { intent: rule.intent, confidence: 0.6 };
  }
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
    ...(intent === 'tanya_produk' && requiresHumanHandoff(message) ? { handoff: true } : {}),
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
  return true;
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
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-API-Key': config.ai.key,
        },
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
      throw new AiInvalidResponseError(
        `${path} returned ${Array.isArray(payload) ? 'an array' : typeof payload}`,
      );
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
      console.warn(
        `[ai] ${path} attempt ${attempt}/${attempts} failed, retrying:`,
        maskPhoneNumbers((err as Error).message),
      );
      await sleep(config.ai.retryDelayMs * attempt);
    }
  }
}

const SUBSTANTIVE_ANSWER_SUB_INTENTS: readonly SubIntent[] = [
  'tanya_product',
  'stock_check',
  'shipping_info',
  'payment_info',
];

const NON_HANDOFF_STATIC_SUB_INTENTS = new Set<SubIntent>([
  'payment_info',
  'greeting_chitchat',
  'closure_chitchat',
]);

function selectAnswerSubIntent(subIntents: SubIntent[]): SubIntent | undefined {
  for (const preferred of SUBSTANTIVE_ANSWER_SUB_INTENTS) {
    if (subIntents.includes(preferred)) return preferred;
  }
  return subIntents[0];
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
  const intents = [...new Set(rawIntents.filter(isIntent))];
  const rawSubIntents: unknown[] = Array.isArray(predicted.sub_intents)
    ? predicted.sub_intents
    : [];
  // Ignore unrecognized future sub_intents gracefully so a valid gateway intent is never discarded.
  const subIntents = [...new Set(rawSubIntents.filter(isSubIntent))];
  const rawIntent = intents[0];
  const confidence = normalizeConfidence(predicted.confidence);

  // If tanya_produk is present anywhere in intents (single or multi-intent), query /answer so
  // the user's product question is answered alongside any secondary purchase action.
  const needsProductAnswer = intents.includes('tanya_produk');
  if (!needsProductAnswer) {
    return {
      intent: rawIntent,
      intents,
      subIntents,
      confidence,
      reply: replyFor(rawIntent, message),
      source: 'template',
      degraded: false,
    };
  }

  let answered: Record<string, unknown>;
  const answerSubIntent = selectAnswerSubIntent(subIntents);
  try {
    const answerBody: Record<string, unknown> = { question: message };
    if (answerSubIntent) answerBody.sub_intent = answerSubIntent;
    answered = await post('/answer', answerBody);
  } catch (err) {
    // Preserve valid intent/confidence from /predict-intent and fall back to verified local knowledge.
    console.warn('[ai] /answer failed after valid intent, using verified knowledge:', maskPhoneNumbers((err as Error).message));
    return {
      intent: rawIntent,
      intents,
      subIntents,
      confidence,
      reply: answerFromKnowledge(message),
      source: 'template',
      degraded: true,
      ...(requiresHumanHandoff(message) ? { handoff: true } : {}),
    };
  }

  const reply = answered.answer;
  if (typeof reply !== 'string' || reply.trim() === '') {
    console.warn('[ai] /answer returned no usable reply, using verified knowledge');
    return {
      intent: rawIntent,
      intents,
      subIntents,
      confidence,
      reply: answerFromKnowledge(message),
      source: 'template',
      degraded: true,
      ...(requiresHumanHandoff(message) ? { handoff: true } : {}),
    };
  }

  const clarify = answered.clarify === true;
  const isNonHandoffStatic =
    answerSubIntent !== undefined && NON_HANDOFF_STATIC_SUB_INTENTS.has(answerSubIntent);
  const handoff =
    answered.handoff === true ||
    (answered.grounded === false && !clarify && !isNonHandoffStatic);
  return {
    intent: rawIntent,
    intents,
    subIntents,
    confidence,
    reply,
    source: handoff || clarify || answered.grounded === false ? 'template' : 'rag',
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
    console.warn('[ai] fallback to template:', maskPhoneNumbers((err as Error).message));
    const fallback = await templateAnswer(message);
    return { ...fallback, degraded: true };
  }
}
