import { Router } from 'express';
import data from '../data/recommendations.json';

/**
 * Curated product recommendations & catalog insights produced by the Data Science team
 * (synced from data/rekomendasi.json).
 */
export function recommendationsRouter(): Router {
  const router = Router();

  router.get('/recommendations', (_req, res) => {
    res.json({
      generatedAt: data.generated_at,
      source: data.source,
      insights: data.insights,
      recommendations: data.recommendations,
    });
  });

  return router;
}
