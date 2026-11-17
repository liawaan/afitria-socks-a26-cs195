import { Router } from 'express';
import catalog from '../data/catalog.json';

export function catalogRouter(): Router {
  const router = Router();
  router.get('/catalog', (_req, res) => {
    res.json({ updatedAt: catalog.updatedAt, source: catalog.source, items: catalog.items, variants: catalog.variants });
  });
  return router;
}
