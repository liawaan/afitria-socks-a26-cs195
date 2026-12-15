import { Router } from 'express';
import { config } from '../config';
import { logAssistantQuery } from '../db/client';
import { createRateLimiter } from '../middleware/rateLimit';
import { querySchema } from '../schemas/query';
import { isPromptInjection, maskPhoneNumbers } from '../services/privacy';
import { buildWhatsAppUrl } from '../services/whatsapp';
import type { Action, Deps, Intent } from '../types';

const CLARIFY_SHORT_QUERIES = new Set([
  'ada',
  'harga',
  'ready',
  'stok',
  'info',
  'ukuran',
  'size',
  'bahan',
  'beli',
  'pesan',
  'order',
]);

const HANDOFF_PATTERNS: RegExp[] = [
  /pesanan\s*(saya\s*)?(belum|blm)\s*(sampai|datang|dikirim)/i,
  /\b(komplain|retur|refund|tukar\s+barang|barang\s+(rusak|bolong|sobek|kurang|salah))\b/i,
  /\b(custom\s*(logo|sablon|merk|merek)|sablon|maklon|kerja\s*sama)\b/i,
];

function isAmbiguousShortQuery(text: string): boolean {
  const normalized = text.toLowerCase().replace(/[?!.,\s]+/g, ' ').trim();
  return CLARIFY_SHORT_QUERIES.has(normalized);
}

function isHandoffRequest(text: string): boolean {
  return HANDOFF_PATTERNS.some((pattern) => pattern.test(text));
}

function buildAdminWhatsAppLink(): string | undefined {
  if (!config.waNumber) return undefined;
  return buildWhatsAppUrl(
    config.waNumber,
    'Halo Admin Afitria Socks, saya butuh bantuan terkait pesanan / pertanyaan khusus.',
  );
}

async function safeLogQuery(entry: {
  query: string;
  intent: Intent;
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

    const sanitizedForLog = maskPhoneNumbers(value.message);

    if (isPromptInjection(value.message)) {
      await safeLogQuery({
        query: sanitizedForLog,
        intent: 'lainnya',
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
        action: 'decline' as Action,
        source: 'template',
        degraded: false,
        links: { shopee: config.shopeeUrl },
      });
    }

    if (isHandoffRequest(value.message)) {
      await safeLogQuery({
        query: sanitizedForLog,
        intent: 'lainnya',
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
        reply:
          'Untuk kendala pesanan, komplain/retur, atau permintaan custom/kerja sama, silakan hubungi admin Afitria Socks langsung melalui WhatsApp pada jam layanan Senin–Sabtu pukul 08.00–16.00 WIB.',
        action: 'handoff' as Action,
        source: 'template',
        degraded: false,
        links: { shopee: config.shopeeUrl, ...(whatsapp ? { whatsapp } : {}) },
      });
    }

    if (isAmbiguousShortQuery(value.message)) {
      await safeLogQuery({
        query: sanitizedForLog,
        intent: 'lainnya',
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
        action: 'clarify' as Action,
        source: 'template',
        degraded: false,
        links: { shopee: config.shopeeUrl },
      });
    }

    try {
      const result = await deps.answer(value.message);
      // Best-effort: the answer must reach the user even if the audit log fails.
      await safeLogQuery({
        query: sanitizedForLog,
        intent: result.intent,
        confidence: result.confidence,
        source: result.source,
        degraded: result.degraded,
      });
      const whatsapp = result.handoff ? buildAdminWhatsAppLink() : undefined;
      return res.json({
        intent: result.intent,
        intents: result.intents,
        sub_intents: result.subIntents,
        confidence: result.confidence,
        reply: result.reply,
        action: result.handoff
          ? 'handoff'
          : result.clarify
            ? 'clarify'
            : actionFor(result.intent),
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
