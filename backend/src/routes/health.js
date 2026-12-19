import { Router } from 'express';
import { env } from '../config/env.js';
import { checkDatabaseHealth } from '../db/pool.js';

const router = Router();

/**
 * Mandatory deployment health endpoint (Cloud Hackathon 2026 PDF Page 2):
 * Returns JSON containing roll_no, problem, and commit.
 */
router.get('/', async (_req, res) => {
  const { status: database, errorCode } = await checkDatabaseHealth();
  const payload = {
    roll_no: env.rollNo,
    problem: env.problemNumber,
    commit: env.commitHash,
    status: 'ok',
    database,
  };
  if (errorCode) {
    payload.database_error_code = errorCode;
  }
  res.status(200).json(payload);
});

export default router;
