import { Router } from 'express';
import catalog from '../data/catalog.json';
import { config } from '../config';
import { insertLead } from '../db/client';
import { createRateLimiter } from '../middleware/rateLimit';
import { leadSchema } from '../schemas/lead';
import { maskPhoneNumbers } from '../services/privacy';
import {
  buildLeadMessage,
  buildWhatsAppUrl,
  isValidWhatsAppNumber,
  orderRef,
  scoreWholesaleLead,
} from '../services/whatsapp';
import type { Deps } from '../types';

export function leadsRouter(deps: Deps): Router {
  const router = Router();
  const limitLeads = createRateLimiter({
    windowMs: config.rateLimit.windowMs,
    max: Math.min(config.rateLimit.max, Math.max(10, Math.floor(config.rateLimit.max / 2))),
    now: deps.now,
  });

  router.post('/wholesale', limitLeads, async (req, res, next) => {
    try {
      const { error, value } = leadSchema.validate(req.body, { abortEarly: false });
      if (error) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Data yang dikirim belum lengkap atau tidak valid.',
            details: error.details.map((d) => ({ field: d.path.join('.'), message: d.message })),
          },
        });
      }

      const variant = catalog.variants.find((v) => v.id === value.variantId);
      if (!variant) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Data yang dikirim belum lengkap atau tidak valid.',
            details: [{ field: 'variantId', message: 'Varian tidak dikenali.' }],
          },
        });
      }

      if (!isValidWhatsAppNumber(config.waNumber)) {
        return res.status(502).json({
          error: {
            code: 'WA_TARGET_UNCONFIGURED',
            message: 'Nomor WhatsApp pengelola belum dikonfigurasi dengan valid di server.',
          },
        });
      }

      const now = deps.now();
      const ref = orderRef(now, deps.rand);
      const leadScore = scoreWholesaleLead({ dozens: value.dozens, hasVariant: true });
      const previewText = buildLeadMessage({
        name: value.name,
        variantLabel: variant.label,
        dozens: value.dozens,
        leadTier: leadScore.tier,
        leadScore: leadScore.score,
      });

      // Best-effort: a logging failure must never cost the seller an order.
      try {
        await insertLead({
          ref,
          name: maskPhoneNumbers(value.name),
          variantId: value.variantId,
          dozens: value.dozens,
          leadScore: leadScore.score,
          leadTier: leadScore.tier,
          consentAt: now.toISOString(),
        });
      } catch (dbErr) {
        console.warn('[leads] could not persist lead:', maskPhoneNumbers((dbErr as Error).message));
      }

      return res.status(201).json({
        orderRef: ref,
        waUrl: buildWhatsAppUrl(config.waNumber, previewText),
        previewText,
        leadScore,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
