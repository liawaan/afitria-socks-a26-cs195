import { config } from '../config';
import { answerFromKnowledge } from './knowledge';
import type { AssistantAnswer, Intent } from '../types';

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
  return { intent, confidence, reply: replyFor(intent, message), source: 'template', degraded: false };
}

async function post(path: string, body: unknown): Promise<never | Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.ai.timeoutMs);
  try {
    const res = await fetch(`${config.ai.url}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': config.ai.key },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`ai responded ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

async function realAnswer(message: string): Promise<AssistantAnswer> {
  const predicted = await post('/predict-intent', { text: message });
  const intent = String(predicted.intent ?? 'lainnya') as Intent;
  const confidence = Number(predicted.confidence ?? 0);
  if (intent !== 'tanya_produk') {
    return { intent, confidence, reply: replyFor(intent, message), source: 'rag', degraded: false };
  }
  const answered = await post('/answer', { question: message });
  return {
    intent,
    confidence,
    reply: String(answered.answer ?? answerFromKnowledge(message)),
    source: 'rag',
    degraded: false,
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
