import { createApp } from './app.js';
import { env } from './config/env.js';
import { ensureSchema, isDatabaseConfigured } from './db/pool.js';

const app = createApp();

async function start() {
  if (isDatabaseConfigured()) {
    try {
      await ensureSchema();
      console.log('[db] PostgreSQL schema verified.');
    } catch (err) {
      console.error('[db] Initial schema check failed (will retry on request):', err.message);
    }
  } else {
    console.warn('[db] DATABASE_URL not set. /api/estimate works; /api/scenarios requires PostgreSQL.');
  }

  app.listen(env.port, () => {
    console.log(`[server] CloudWise API listening on http://localhost:${env.port} (commit ${env.commitHash})`);
  });
}

start();
