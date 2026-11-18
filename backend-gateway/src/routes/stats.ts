import { Router } from 'express';
import facts from '../data/store-facts.json';

type Fact = {
  key: string;
  label: string;
  value: number;
  display?: string;
  note?: string;
  source?: string;
};

/**
 * Store numbers for the dashboard surface. The numbers are not invented here: they come from
 * design/data/store-facts.json (computed from the Shopee harvest) and every metric carries the
 * note and source line so the UI can show how each one was obtained.
 */
export function statsRouter(): Router {
  const router = Router();

  router.get('/stats', (_req, res) => {
    const verified = (facts.verified as Fact[]).map((f) => ({ ...f, verified: true }));
    const unverified = ((facts.unverified ?? []) as Fact[]).map((f) => ({ ...f, verified: false }));

    res.json({
      store: facts.store,
      metrics: [...verified, ...unverified],
      top: facts.top ?? [],
      generatedAt: facts.generated_at,
      harvestDate: facts.harvest_date,
      source: 'design/data/store-facts.json',
    });
  });

  return router;
}
