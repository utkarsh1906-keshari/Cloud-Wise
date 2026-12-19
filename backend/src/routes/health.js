import { Router } from 'express';
import { env } from '../config/env.js';
import { checkDatabaseHealth } from '../db/pool.js';

const router = Router();

/**
 * Mandatory deployment health endpoint (Cloud Hackathon 2026 PDF Page 2):
 * Returns JSON containing roll_no, problem, and commit.
 */
router.get('/', async (_req, res) => {
  const database = await checkDatabaseHealth();
  res.status(200).json({
    roll_no: env.rollNo,
    problem: env.problemNumber,
    commit: env.commitHash,
    status: 'ok',
    database,
  });
});

export default router;
