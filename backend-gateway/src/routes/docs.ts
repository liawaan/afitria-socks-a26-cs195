import { Router } from 'express';
import spec from '../data/openapi.json';

const SWAGGER_CDN = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14';

const SWAGGER_HTML = `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Afitria Socks API Docs (Swagger UI)</title>
    <link rel="stylesheet" href="${SWAGGER_CDN}/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="${SWAGGER_CDN}/swagger-ui-bundle.js"></script>
    <script src="${SWAGGER_CDN}/swagger-ui-standalone-preset.js"></script>
    <script>
      window.onload = function () {
        window.ui = SwaggerUIBundle({
          url: '/api/v1/openapi.json',
          dom_id: '#swagger-ui',
          presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
          layout: 'BaseLayout',
        });
      };
    </script>
  </body>
</html>`;

/**
 * Serve the bundled OpenAPI contract at /api/v1/openapi.json and Swagger UI at /api/v1/docs.
 * Static JSON import keeps openapi.json bundled cleanly on Vercel serverless deployments.
 */
export function docsRouter(): Router {
  const router = Router();

  router.get('/openapi.json', (_req, res) => {
    res.json(spec);
  });

  router.get(['/docs', '/docs/'], (_req, res) => {
    res.type('html').send(SWAGGER_HTML);
  });

  return router;
}
