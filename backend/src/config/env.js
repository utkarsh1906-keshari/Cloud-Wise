import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

function resolveCommitHash() {
  const fromEnv =
    process.env.RENDER_GIT_COMMIT ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT ||
    process.env.COMMIT_SHA;

  if (fromEnv && typeof fromEnv === 'string' && fromEnv.trim().toLowerCase() !== 'auto') {
    return fromEnv.trim().slice(0, 7);
  }

  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim() || 'dev';
  } catch {
    return 'dev';
  }
}

function normalizeDatabaseUrl(raw) {
  if (typeof raw !== 'string') return '';
  let value = raw.trim();
  // Strip accidental matching surrounding quotes copied from .env files into hosting dashboards
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

export const env = Object.freeze({
  port: Number.parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isVercel: Boolean(process.env.VERCEL),
  databaseUrl: normalizeDatabaseUrl(process.env.DATABASE_URL || ''),
  frontendOrigins: (process.env.FRONTEND_URL || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  rollNo: process.env.STUDENT_ROLL_NO || '2500320101265',
  problemNumber: 2,
  commitHash: resolveCommitHash(),
});
