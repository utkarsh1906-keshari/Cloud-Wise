import { Router } from 'express';
import { evaluateWorkload } from '../engine/index.js';
import { getPublicConfig } from '../../../config/cloudwise.config.js';

const router = Router();

router.get('/config', (_req, res) => {
  res.status(200).json(getPublicConfig());
});

router.post('/estimate', (req, res) => {
  const result = evaluateWorkload(req.body);
  if (!result.ok) {
    return res.status(400).json({
      error: 'Invalid workload payload.',
      details: result.errors,
    });
  }
  return res.status(200).json(result.data);
});

export default router;
