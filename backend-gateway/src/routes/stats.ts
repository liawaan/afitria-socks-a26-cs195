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
 * Store numbers for the website & dashboard surface. Derived from data/products.csv
 * (sock-only items) via design/data/store-facts.json. Unverified placeholders are omitted
 * unless explicitly requested via ?includeUnverified=true.
 */
export function statsRouter(): Router {
  const router = Router();

  router.get('/stats', (req, res) => {
    const verified = (facts.verified as Fact[]).map((f) => ({ ...f, verified: true }));
    const includeUnverified = req.query.includeUnverified === 'true' || facts.showUnverified === true;
    const unverified = includeUnverified
      ? ((facts.unverified ?? []) as Fact[]).map((f) => ({ ...f, verified: false }))
      : [];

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
