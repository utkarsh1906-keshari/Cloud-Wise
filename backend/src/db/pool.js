import pg from 'pg';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

let pool = null;
let schemaReady = false;
let initPromise = null;

export function isDatabaseConfigured() {
  return Boolean(env.databaseUrl && env.databaseUrl.trim().length > 0);
}

export function getPool() {
  if (!isDatabaseConfigured()) {
    return null;
  }

  if (!pool) {
    const isLocal =
      env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1');

    pool = new Pool({
      connectionString: env.databaseUrl,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });

    pool.on('error', (err) => {
      console.error('[db] Unexpected idle client error:', err.message);
    });
  }

  return pool;
}

export async function ensureSchema() {
  if (!isDatabaseConfigured()) {
    return false;
  }
  if (schemaReady) {
    return true;
  }
  if (!initPromise) {
    initPromise = (async () => {
      const db = getPool();
      const schemaSql = await readFile(path.join(__dirname, 'schema.sql'), 'utf-8');
      await db.query(schemaSql);
      schemaReady = true;
      return true;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function checkDatabaseHealth() {
  if (!isDatabaseConfigured()) {
    return 'not_configured';
  }
  try {
    const db = getPool();
    await db.query('SELECT 1');
    return 'connected';
  } catch {
    return 'unreachable';
  }
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
    schemaReady = false;
    initPromise = null;
  }
}
