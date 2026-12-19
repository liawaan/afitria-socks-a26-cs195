import { Router } from 'express';
import { docsRouter } from './docs';
import { healthRouter } from './health';
import { catalogRouter } from './catalog';
import { recommendationsRouter } from './recommendations';
import { statsRouter } from './stats';
import { assistantRouter } from './assistant';
import { leadsRouter } from './leads';
import type { Deps } from '../types';

export function apiRouter(deps: Deps): Router {
  const router = Router();
  router.use(docsRouter());
  router.use(healthRouter());
  router.use(catalogRouter());
  router.use(recommendationsRouter());
  router.use(statsRouter());
  router.use('/assistant', assistantRouter(deps));
  router.use('/leads', leadsRouter(deps));
  return router;
}
