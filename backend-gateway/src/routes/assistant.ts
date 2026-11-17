import { Router } from 'express';
import { config } from '../config';
import { querySchema } from '../schemas/query';
import type { Action, Deps, Intent } from '../types';

export function actionFor(intent: Intent): Action {
  if (intent === 'beli_eceran') return 'shopee';
  if (intent === 'order_grosir') return 'form';
  if (intent === 'tanya_produk') return 'answer';
  return 'decline';
}

export function assistantRouter(deps: Deps): Router {
  const router = Router();

  router.post('/query', async (req, res, next) => {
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
    try {
      const result = await deps.answer(value.message);
      return res.json({
        intent: result.intent,
        confidence: result.confidence,
        reply: result.reply,
        action: actionFor(result.intent),
        source: result.source,
        degraded: result.degraded,
        links: { shopee: config.shopeeUrl },
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
