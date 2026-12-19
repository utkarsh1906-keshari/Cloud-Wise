import { SYSTEM_PARAMETERS } from '../../../config/cloudwise.config.js';

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Exact CloudWise formula from Page 1:
 *   Instances needed = CEILING(requests_per_second / (instance_capacity * target_utilisation))
 *   Never below minimum instances (1).
 */
export function calculateInstancesNeeded(rps, instanceCapacityRps, params = SYSTEM_PARAMETERS) {
  const effectiveCapacityPerInstance = instanceCapacityRps * params.targetUtilisation;
  if (effectiveCapacityPerInstance <= 0) {
    throw new Error('Effective instance capacity must be greater than zero.');
  }
  const rawCount = Math.ceil(rps / effectiveCapacityPerInstance);
  return Math.max(params.minInstances, rawCount);
}

/**
 * Computes summary statistics for a 24-hour traffic curve.
 */
export function computeTrafficStats(hourlyRps) {
  const totalRps = hourlyRps.reduce((sum, v) => sum + v, 0);
  const avgRps = totalRps / hourlyRps.length;
  let peakRps = -Infinity;
  let peakHour = 0;
  let minRps = Infinity;
  let minHour = 0;

  hourlyRps.forEach((rps, hour) => {
    if (rps > peakRps) {
      peakRps = rps;
      peakHour = hour;
    }
    if (rps < minRps) {
      minRps = rps;
      minHour = hour;
    }
  });

  const peakToAverageRatio = avgRps > 0 ? peakRps / avgRps : 1;

  return {
    totalRpsHours: round2(totalRps),
    avgRps: round2(avgRps),
    peakRps: round2(peakRps),
    peakHour,
    minRps: round2(minRps),
    minHour,
    peakToAverageRatio: round2(peakToAverageRatio),
  };
}

/**
 * Simulates elastic scaling over 24 hours with a 1-hour scale-up delay.
 *
 * Delay model (reactive scale-up, immediate scale-down):
 *   - Hour 0 starts pre-warmed at `required[0]` instances (minimum 1).
 *   - In hour h >= 1, any newly requested instances take `scaleUpDelayHours` (1h)
 *     to boot and only serve traffic from the next hour.
 *   - Therefore active instances in hour h cannot exceed `provisioned[h - scaleUpDelayHours]`.
 *     (Concretely for delay = 1: active[h] = max(min, min(required[h], max(min, required[h - 1]))))
 *   - Wait: let's double-check consecutive increases!
 *       required = [1, 3, 5, 5, 1]
 *       h=0: req=1, active=1 (baseline)
 *       h=1: req=3, active=1 (booting +2, ready at h=2) -> SLA BREACH (shortfall 2)
 *       h=2: req=5, active=3 (the +2 arrived; booting +2, ready at h=3) -> SLA BREACH (shortfall 2)
 *       h=3: req=5, active=5 (all 5 ready) -> OK
 *       h=4: req=1, active=1 (scale down excess) -> OK
 *   - Every hour where active[h] < required[h] is recorded as an SLA breach hour.
 */
export function simulateElasticity(hourlyRps, option, params = SYSTEM_PARAMETERS) {
  const effectiveCapacityPerInstance = option.capacityRps * params.targetUtilisation;
  const requiredSeries = hourlyRps.map((rps) =>
    calculateInstancesNeeded(rps, option.capacityRps, params)
  );

  const peakInstances = Math.max(...requiredSeries);
  const fixedPeakDailyInstanceHours = peakInstances * params.hoursPerDay;

  // Compute actual active (provisioned) instances accounting for scale-up delay
  const delay = params.scaleUpDelayHours;
  const hourly = [];
  const slaBreachHours = [];

  for (let h = 0; h < hourlyRps.length; h += 1) {
    const rps = hourlyRps[h];
    const required = requiredSeries[h];

    let active;
    if (h === 0 || delay === 0) {
      active = required;
    } else {
      // Instances requested in previous hour(s) become active now.
      // Because a spike at hour h-1 initiates launch to `required[h-1]`,
      // at hour h up to `required[h-1]` instances are ready to serve traffic.
      // If demand at hour h dropped below `required[h-1]`, excess scales down cleanly.
      const prevReadyTarget = h - delay >= 0 ? requiredSeries[h - delay] : requiredSeries[0];
      active = Math.max(params.minInstances, Math.min(required, prevReadyTarget));
    }

    const shortfall = Math.max(0, required - active);
    const effectiveCapacityRps = round2(active * effectiveCapacityPerInstance);
    const targetDemandCapacityRps = round2(required * effectiveCapacityPerInstance);
    const utilisationPct = effectiveCapacityRps > 0 ? round2((rps / (active * option.capacityRps)) * 100) : 0;
    const isBreach = active < required;
    const wastedVsPeak = Math.max(0, peakInstances - required);

    const row = {
      hour: h,
      hourLabel: `${String(h).padStart(2, '0')}:00`,
      rps: round2(rps),
      requiredInstances: required,
      actualInstances: active,
      fixedPeakInstances: peakInstances,
      shortfallInstances: shortfall,
      effectiveCapacityRps,
      targetDemandCapacityRps,
      actualUtilisationPct: utilisationPct,
      wastedVsPeakInstances: wastedVsPeak,
      isSlaBreach: isBreach,
    };

    hourly.push(row);
    if (isBreach) {
      slaBreachHours.push({
        hour: h,
        hourLabel: row.hourLabel,
        rps: row.rps,
        requiredInstances: required,
        actualInstances: active,
        shortfallInstances: shortfall,
        effectiveCapacityRps,
        deficitRps: round2(Math.max(0, rps - effectiveCapacityRps)),
        reason: `Traffic jumped from ${hourlyRps[h - delay]} req/s (${String(h - delay).padStart(2, '0')}:00) to ${row.rps} req/s. ${shortfall} new instance${shortfall === 1 ? '' : 's'} queued due to ${delay}h scale-up delay.`,
      });
    }
  }

  const requiredDailyInstanceHours = hourly.reduce((sum, r) => sum + r.requiredInstances, 0);
  const actualDailyInstanceHours = hourly.reduce((sum, r) => sum + r.actualInstances, 0);
  const wastedDailyInstanceHours = fixedPeakDailyInstanceHours - requiredDailyInstanceHours;

  const overProvisioningWastePct =
    fixedPeakDailyInstanceHours > 0
      ? round2((wastedDailyInstanceHours / fixedPeakDailyInstanceHours) * 100)
      : 0;

  const fixedPeakMonthlyCompute = round2(
    fixedPeakDailyInstanceHours * params.daysPerMonth * option.hourlyRate
  );
  const elasticRequiredMonthlyCompute = round2(
    requiredDailyInstanceHours * params.daysPerMonth * option.hourlyRate
  );
  const elasticActualMonthlyCompute = round2(
    actualDailyInstanceHours * params.daysPerMonth * option.hourlyRate
  );
  const moneySavedByScaling = round2(fixedPeakMonthlyCompute - elasticRequiredMonthlyCompute);
  const moneySavedVsActualBilled = round2(fixedPeakMonthlyCompute - elasticActualMonthlyCompute);
  const savingsPct =
    fixedPeakMonthlyCompute > 0
      ? round2((moneySavedByScaling / fixedPeakMonthlyCompute) * 100)
      : 0;

  return {
    optionId: option.id,
    optionLabel: option.label,
    instanceCapacityRps: option.capacityRps,
    effectiveCapacityPerInstanceRps: round2(effectiveCapacityPerInstance),
    hourlyRate: option.hourlyRate,
    peakInstances,
    minInstancesUsed: Math.min(...requiredSeries),
    fixedPeakDailyInstanceHours,
    requiredDailyInstanceHours,
    actualDailyInstanceHours,
    wastedDailyInstanceHours,
    overProvisioningWastePct,
    fixedPeakMonthlyCompute,
    elasticRequiredMonthlyCompute,
    elasticActualMonthlyCompute,
    moneySavedByScaling,
    moneySavedVsActualBilled,
    savingsPct,
    slaBreachCount: slaBreachHours.length,
    slaBreachHours,
    hourly,
  };
}
