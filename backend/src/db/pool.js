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

const SAFE_ERROR_CODE_PATTERN = /^[A-Z0-9_]{2,40}$/;

export function sanitizeErrorMessage(err) {
  return String(err?.message || err || 'Unknown error')
    .replace(/postgres(?:ql)?:\/\/\S+/gi, '[DATABASE_URL]')
    .replace(/\b[a-z]{3}_[a-zA-Z0-9]{10,}\b/g, '[REDACTED]')
    .replace(/ep-[a-zA-Z0-9.-]+/g, '[DB_HOST]');
}

export function extractSafeErrorCode(err) {
  const code = err?.code;
  if (typeof code === 'string' && SAFE_ERROR_CODE_PATTERN.test(code)) {
    return code;
  }
  const msg = String(err?.message || '');
  if (/timeout/i.test(msg)) return 'CONNECTION_TIMEOUT';
  if (/self[- ]signed|unable to verify|certificate/i.test(msg)) return 'TLS_CERT_ERROR';
  return 'DB_CONNECT_ERROR';
}

function buildPoolConfig(rawUrl) {
  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    const err = new Error('DATABASE_URL is not a valid URL.');
    err.code = 'INVALID_DATABASE_URL_FORMAT';
    throw err;
  }

  if (parsedUrl.protocol !== 'postgres:' && parsedUrl.protocol !== 'postgresql:') {
    const err = new Error('DATABASE_URL must use the postgresql:// protocol.');
    err.code = 'INVALID_DATABASE_PROTOCOL';
    throw err;
  }

  const isLocal =
    parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1';

  // Normalize sslmode explicitly so pg-connection-string never silently overrides
  // our ssl option with `{}` or emits the sslmode=require deprecation warning.
  parsedUrl.searchParams.delete('sslmode');
  if (!isLocal && !parsedUrl.searchParams.has('sslmode')) {
    parsedUrl.searchParams.set('sslmode', 'verify-full');
  }

  return {
    connectionString: parsedUrl.toString(),
    // Keep serverless pools small and allow clean idle exit on Vercel functions
    max: env.isVercel ? 2 : 10,
    idleTimeoutMillis: env.isVercel ? 10000 : 30000,
    connectionTimeoutMillis: env.isVercel ? 15000 : 10000,
    allowExitOnIdle: env.isVercel,
    ssl: isLocal ? false : { rejectUnauthorized: true },
  };
}

export function isDatabaseConfigured() {
  return Boolean(env.databaseUrl && env.databaseUrl.trim().length > 0);
}

export function getPool() {
  if (!isDatabaseConfigured()) {
    return null;
  }

  if (!pool) {
    pool = new Pool(buildPoolConfig(env.databaseUrl));

    pool.on('error', (err) => {
      console.error('[db] Unexpected idle client error:', extractSafeErrorCode(err), sanitizeErrorMessage(err));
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
    return { status: 'not_configured', errorCode: null };
  }
  try {
    const db = getPool();
    await db.query('SELECT 1');
    return { status: 'connected', errorCode: null };
  } catch (err) {
    const errorCode = extractSafeErrorCode(err);
    console.error('[db] Health check failed:', errorCode, sanitizeErrorMessage(err));
    // Drop a potentially broken cached pool on connection errors in serverless functions
    if (pool) {
      await pool.end().catch(() => {});
      pool = null;
      schemaReady = false;
      initPromise = null;
    }
    return { status: 'unreachable', errorCode };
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
