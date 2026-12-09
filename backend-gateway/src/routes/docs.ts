import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';

/**
 * Serve the hand-written contract at /api/v1/openapi.json and a browsable UI at /api/v1/docs.
 * The spec is read from disk at boot so it can never drift from what is deployed.
 */
export function docsRouter(): Router {
  const router = Router();
  const spec = JSON.parse(readFileSync(path.join(__dirname, '../../openapi.json'), 'utf8'));

  router.get('/openapi.json', (_req, res) => {
    res.json(spec);
  });
  router.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

  return router;
}
