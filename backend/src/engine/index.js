import { RATE_CARD, SYSTEM_PARAMETERS } from '../../../config/cloudwise.config.js';
import { validateWorkload } from './validate.js';
import { computeTrafficStats, simulateElasticity } from './elasticity.js';
import { calculateCosts } from './cost.js';
import { recommendModels } from './recommend.js';

/**
 * Full deterministic CloudWise evaluation pipeline.
 * Pure function: no DB calls, no network calls, no hidden mutable state.
 */
export function evaluateWorkload(rawInput) {
  const validation = validateWorkload(rawInput);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors, data: null };
  }

  const { workload } = validation;
  const trafficStats = computeTrafficStats(workload.hourlyRps);
  const costs = calculateCosts(workload, trafficStats.peakRps, RATE_CARD, SYSTEM_PARAMETERS);
  const recommendation = recommendModels(workload, trafficStats, costs);

  // Pick the primary elasticity simulation option aligned with the recommended service model
  // and also supply simulations for all elastic options (Small, Medium, Large, PaaS)
  // so users can toggle instance sizes inside the simulator!
  const simulations = {
    'iaas-small': simulateElasticity(workload.hourlyRps, RATE_CARD.iaas.small, SYSTEM_PARAMETERS),
    'iaas-medium': simulateElasticity(workload.hourlyRps, RATE_CARD.iaas.medium, SYSTEM_PARAMETERS),
    'iaas-large': simulateElasticity(workload.hourlyRps, RATE_CARD.iaas.large, SYSTEM_PARAMETERS),
    paas: simulateElasticity(
      workload.hourlyRps,
      { id: 'paas', label: RATE_CARD.paas.label, capacityRps: RATE_CARD.paas.capacityRps, hourlyRate: RATE_CARD.paas.hourlyRate },
      SYSTEM_PARAMETERS
    ),
  };

  const bestOnDemandIaasSize = costs.options.find((o) => o.id === 'on-demand-iaas')?.details?.vmSize || 'small';
  const defaultSimulationKey =
    recommendation.serviceModel === 'PaaS' ? 'paas' : `iaas-${bestOnDemandIaasSize}`;

  return {
    ok: true,
    errors: {},
    data: {
      workload,
      systemParameters: SYSTEM_PARAMETERS,
      trafficStats,
      recommendation,
      costs,
      elasticity: {
        defaultKey: defaultSimulationKey,
        primary: simulations[defaultSimulationKey],
        byOption: simulations,
      },
      evaluatedAt: new Date().toISOString(),
    },
  };
}
