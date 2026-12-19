import crypto from 'node:crypto';
import { Router } from 'express';
import { evaluateWorkload } from '../engine/index.js';
import { validateScenarioMeta } from '../engine/validate.js';
import { ensureSchema, getPool, isDatabaseConfigured } from '../db/pool.js';

const router = Router();
const SCENARIO_ID_PATTERN = /^[a-zA-Z0-9_-]{6,32}$/;

function generateScenarioId() {
  return crypto.randomBytes(6).toString('hex'); // 12-char URL-safe hex ID
}

function requireDatabase(_req, res, next) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({
      error:
        'Database is not configured. Set DATABASE_URL in backend environment variables to save and retrieve scenarios.',
    });
  }
  return next();
}

function mapSummaryRow(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    serviceModel: row.service_model,
    deploymentModel: row.deployment_model,
    recommendedOption: row.recommended_option,
    cheapestMonthlyCost: Number(row.cheapest_monthly_cost),
    peakRps: Number(row.peak_rps),
    slaBreachCount: row.sla_breach_count,
    createdAt: row.created_at,
  };
}

/**
 * GET /api/scenarios — list saved scenarios (newest first)
 */
router.get('/', requireDatabase, async (_req, res, next) => {
  try {
    await ensureSchema();
    const db = getPool();
    const { rows } = await db.query(
      `SELECT
         id, name, description, service_model, deployment_model,
         recommended_option, cheapest_monthly_cost, peak_rps,
         sla_breach_count, created_at
       FROM scenarios
       ORDER BY created_at DESC
       LIMIT 100`
    );
    return res.status(200).json({ scenarios: rows.map(mapSummaryRow) });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/scenarios — validate, recompute server-side, and persist scenario
 */
router.post('/', requireDatabase, async (req, res, next) => {
  try {
    const metaCheck = validateScenarioMeta(req.body);
    const workloadCheck = evaluateWorkload(req.body?.workload);

    if (!metaCheck.ok || !workloadCheck.ok) {
      return res.status(400).json({
        error: 'Invalid scenario submission.',
        details: {
          ...metaCheck.errors,
          ...workloadCheck.errors,
        },
      });
    }

    await ensureSchema();
    const db = getPool();
    const id = generateScenarioId();
    const results = workloadCheck.data;

    const { rows } = await db.query(
      `INSERT INTO scenarios (
         id, name, description, workload, results,
         service_model, deployment_model, recommended_option,
         cheapest_monthly_cost, peak_rps, sla_breach_count
       )
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7, $8, $9, $10, $11)
       RETURNING
         id, name, description, workload, results,
         service_model, deployment_model, recommended_option,
         cheapest_monthly_cost, peak_rps, sla_breach_count, created_at`,
      [
        id,
        metaCheck.meta.name,
        metaCheck.meta.description,
        JSON.stringify(results.workload),
        JSON.stringify(results),
        results.recommendation.serviceModel,
        results.recommendation.deploymentModel,
        results.costs.cheapestOptionLabel,
        results.costs.cheapestMonthlyCost,
        results.trafficStats.peakRps,
        results.elasticity.primary.slaBreachCount,
      ]
    );

    const row = rows[0];
    return res.status(201).json({
      scenario: {
        ...mapSummaryRow(row),
        workload: row.workload,
        results: row.results,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/scenarios/:id — fetch a single shareable scenario
 */
router.get('/:id', requireDatabase, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!SCENARIO_ID_PATTERN.test(id)) {
      return res.status(400).json({ error: 'Invalid scenario ID format.' });
    }

    await ensureSchema();
    const db = getPool();
    const { rows } = await db.query(
      `SELECT
         id, name, description, workload, results,
         service_model, deployment_model, recommended_option,
         cheapest_monthly_cost, peak_rps, sla_breach_count, created_at
       FROM scenarios
       WHERE id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Scenario not found.' });
    }

    const row = rows[0];
    return res.status(200).json({
      scenario: {
        ...mapSummaryRow(row),
        workload: row.workload,
        results: row.results,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/scenarios/:id — remove a saved scenario
 */
router.delete('/:id', requireDatabase, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!SCENARIO_ID_PATTERN.test(id)) {
      return res.status(400).json({ error: 'Invalid scenario ID format.' });
    }

    await ensureSchema();
    const db = getPool();
    const result = await db.query('DELETE FROM scenarios WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Scenario not found.' });
    }
    return res.status(200).json({ deletedId: id });
  } catch (err) {
    return next(err);
  }
});

export default router;
