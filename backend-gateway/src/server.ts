import { createApp } from './app';
import { config } from './config';
import { migrate } from './db/client';

// Migrate before serving: a broken database should stop the boot, not surface as a 500 later.
migrate()
  .then(() => {
    createApp().listen(config.port, () => {
      console.log(`[gateway] listening on http://localhost:${config.port} (ai=${config.ai.mode})`);
    });
  })
  .catch((error: Error) => {
    console.error('[gateway] database migration failed:', error.message);
    process.exit(1);
  });
