import { Router } from 'express';
import { config } from '../config';
import { logAssistantQuery } from '../db/client';
import { createRateLimiter } from '../middleware/rateLimit';
import { querySchema } from '../schemas/query';
import { isPromptInjection, maskPhoneNumbers } from '../services/privacy';
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../services/whatsapp';
import type { Action, Deps, Intent, SubIntent } from '../types';

const CLARIFY_SHORT_QUERIES = new Set([
  'ada',
  'harga',
  'harganya',
  'berapa',
  'ready',
  'stok',
  'info',
  'info dong',
  'ukuran',
  'size',
  'bahan',
  'beli',
  'pesan',
  'order',
]);

const HANDOFF_PATTERNS: RegExp[] = [
  /(pesanan|paket)\s*(saya\s*)?(belum|blm)\s*(sampai|datang|dikirim)/i,
  /\b(komplain|retur|refund|tukar\s+barang|salah\s+kirim|(batal(?:in|kan)?|cancel)\s+(pesanan|order)|barang\s+(rusak|bolong|sobek|kurang|salah))\b/i,
  /\b(custom\s*(logo|sablon|merk|merek)|sablon|bordir|maklon|\boem\b|kerja\s*sama|chat\s+admin|hubungi\s+admin)\b/i,
];

const HANDOFF_SUB_INTENTS = new Set<SubIntent>(['complain_return', 'cancel_order']);

function isAmbiguousShortQuery(text: string): boolean {
  const normalized = text.toLowerCase().replace(/[?!.,\s]+/g, ' ').trim();
  return CLARIFY_SHORT_QUERIES.has(normalized);
}

function isHandoffRequest(text: string): boolean {
  return HANDOFF_PATTERNS.some((pattern) => pattern.test(text));
}

function buildAdminWhatsAppLink(): string | undefined {
  if (!isValidWhatsAppNumber(config.waNumber)) return undefined;
  return buildWhatsAppUrl(
    config.waNumber,
    'Halo Admin Afitria Socks, saya butuh bantuan terkait pesanan / pertanyaan khusus.',
  );
}

function handoffReply(hasWhatsapp: boolean): string {
  if (hasWhatsapp) {
    return 'Untuk kendala pesanan, komplain/retur, atau permintaan custom/kerja sama, silakan hubungi admin Afitria Socks langsung melalui WhatsApp pada jam layanan Senin–Sabtu pukul 08.00–16.00 WIB.';
  }
  return 'Untuk kendala pesanan, komplain/retur, atau permintaan custom/kerja sama, silakan hubungi pengelola melalui fitur chat di etalase Shopee afitria89 atau isi Formulir Partai Besar pada jam layanan Senin–Sabtu pukul 08.00–16.00 WIB.';
}

async function safeLogQuery(entry: {
  query: string;
  intent: Intent;
  action: Action;
  confidence: number;
  source: 'rag' | 'template';
  degraded: boolean;
}) {
  try {
    await logAssistantQuery(entry);
  } catch (error) {
    console.warn('[assistant] could not log query:', maskPhoneNumbers((error as Error).message));
  }
}

export function actionFor(intent: Intent): Action {
  if (intent === 'beli_eceran') return 'shopee';
  if (intent === 'order_grosir') return 'form';
  if (intent === 'tanya_produk') return 'answer';
  return 'decline';
}

export function assistantRouter(deps: Deps): Router {
  const router = Router();
  const limitAssistant = createRateLimiter({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    now: deps.now,
  });

  router.post('/query', limitAssistant, async (req, res, next) => {
    const { error, value } = querySchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Pertanyaan belum valid.',
          details: error.details.map((d) => ({ field: d.path.join('.'), message: d.message })),
        },
      });
    }

    // UU PDP compliance: mask phone numbers, 16-digit NIK, and emails BEFORE forwarding to AI or DB.
    const maskedMessage = maskPhoneNumbers(value.message);

    if (isPromptInjection(value.message)) {
      const action: Action = 'decline';
      await safeLogQuery({
        query: maskedMessage,
        intent: 'lainnya',
        action,
        confidence: 1,
        source: 'template',
        degraded: false,
      });
      return res.json({
        intent: 'lainnya' as Intent,
        intents: ['lainnya'] as Intent[],
        sub_intents: [],
        confidence: 1,
        reply:
          'Maaf, permintaan tersebut di luar informasi kaos kaki Afitria Socks. Saya hanya membantu spesifikasi produk, pembelian eceran di Shopee, atau pemesanan grosir lusinan.',
        action,
        source: 'template',
        degraded: false,
        links: { shopee: config.shopeeUrl },
      });
    }

    if (isHandoffRequest(value.message)) {
      const action: Action = 'handoff';
      await safeLogQuery({
        query: maskedMessage,
        intent: 'lainnya',
        action,
        confidence: 0.95,
        source: 'template',
        degraded: false,
      });
      const whatsapp = buildAdminWhatsAppLink();
      return res.json({
        intent: 'lainnya' as Intent,
        intents: ['lainnya'] as Intent[],
        sub_intents: [],
        confidence: 0.95,
        reply: handoffReply(Boolean(whatsapp)),
        action,
        source: 'template',
        degraded: false,
        links: { shopee: config.shopeeUrl, ...(whatsapp ? { whatsapp } : {}) },
      });
    }

    if (isAmbiguousShortQuery(value.message)) {
      const action: Action = 'clarify';
      await safeLogQuery({
        query: maskedMessage,
        intent: 'lainnya',
        action,
        confidence: 0.5,
        source: 'template',
        degraded: false,
      });
      return res.json({
        intent: 'lainnya' as Intent,
        intents: ['lainnya'] as Intent[],
        sub_intents: [],
        confidence: 0.5,
        reply:
          'Biar jawabannya lebih pas, apakah Anda ingin menanyakan spesifikasi produk, beli eceran di Shopee, atau pesan partai besar (lusinan)? Pilih cepat di bawah ini:',
        action,
        source: 'template',
        degraded: false,
        links: { shopee: config.shopeeUrl },
      });
    }

    try {
      const result = await deps.answer(maskedMessage);
      const needsHandoff =
        result.handoff === true || result.subIntents.some((sub) => HANDOFF_SUB_INTENTS.has(sub));
      const action: Action = needsHandoff
        ? 'handoff'
        : result.clarify
          ? 'clarify'
          : actionFor(result.intent);

      // Best-effort: the answer must reach the user even if the audit log fails.
      await safeLogQuery({
        query: maskedMessage,
        intent: result.intent,
        action,
        confidence: result.confidence,
        source: result.source,
        degraded: result.degraded,
      });

      const whatsapp = action === 'handoff' ? buildAdminWhatsAppLink() : undefined;
      const reply =
        action === 'handoff' && !whatsapp && /whatsapp/i.test(result.reply)
          ? `${result.reply} (Anda juga dapat menghubungi pengelola melalui chat Shopee afitria89 atau Formulir Partai Besar.)`
          : result.reply;
      return res.json({
        intent: result.intent,
        intents: result.intents,
        sub_intents: result.subIntents,
        confidence: result.confidence,
        reply,
        action,
        source: result.source,
        degraded: result.degraded,
        links: { shopee: config.shopeeUrl, ...(whatsapp ? { whatsapp } : {}) },
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
