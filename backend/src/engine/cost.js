import { RATE_CARD, SYSTEM_PARAMETERS } from '../../../config/cloudwise.config.js';
import { calculateInstancesNeeded } from './elasticity.js';

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Evaluates all 3 IaaS VM sizes for on-demand elastic billing across 30 days.
 * Billing uses the required capacity hours (ideal elastic demand) so cost
 * comparisons are never artificially discounted by a 1-hour SLA shortfall.
 */
function evaluateIaasSizes(hourlyRps, rateCard = RATE_CARD, params = SYSTEM_PARAMETERS) {
  const sizes = ['small', 'medium', 'large'].map((key) => {
    const vm = rateCard.iaas[key];
    const requiredSeries = hourlyRps.map((rps) =>
      calculateInstancesNeeded(rps, vm.capacityRps, params)
    );
    const dailyInstanceHours = requiredSeries.reduce((sum, n) => sum + n, 0);
    const peakInstances = Math.max(...requiredSeries);
    const minInstances = Math.min(...requiredSeries);

    const onDemandCompute = round2(dailyInstanceHours * params.daysPerMonth * vm.hourlyRate);
    const reservedCompute = round2(
      peakInstances *
        vm.hourlyRate *
        (1 - rateCard.reservedDiscount) *
        rateCard.reservedBillableHours
    );

    // Bonus: Mixed Plan (reserved instances for base load + on-demand for peak bursts)
    // Automatically search every possible reserved count from 0 to peakInstances.
    let bestMixed = {
      reservedInstances: 0,
      peakOnDemandInstances: peakInstances,
      reservedCompute: 0,
      onDemandBurstCompute: onDemandCompute,
      totalCompute: onDemandCompute,
      monthlySavingsVsOnDemand: 0,
      monthlySavingsVsReserved: round2(reservedCompute - onDemandCompute),
    };

    for (let baseCount = 0; baseCount <= peakInstances; baseCount += 1) {
      const baseReservedCost =
        baseCount *
        vm.hourlyRate *
        (1 - rateCard.reservedDiscount) *
        rateCard.reservedBillableHours;
      const burstDailyHours = requiredSeries.reduce(
        (sum, needed) => sum + Math.max(0, needed - baseCount),
        0
      );
      const burstOnDemandCost = burstDailyHours * params.daysPerMonth * vm.hourlyRate;
      const total = baseReservedCost + burstOnDemandCost;

      if (total < bestMixed.totalCompute - 0.001) {
        bestMixed = {
          reservedInstances: baseCount,
          peakOnDemandInstances: Math.max(0, peakInstances - baseCount),
          reservedCompute: round2(baseReservedCost),
          onDemandBurstCompute: round2(burstOnDemandCost),
          totalCompute: round2(total),
          monthlySavingsVsOnDemand: round2(onDemandCompute - total),
          monthlySavingsVsReserved: round2(reservedCompute - total),
        };
      }
    }

    return {
      vmSize: vm.id,
      label: vm.label,
      spec: vm.spec,
      hourlyRate: vm.hourlyRate,
      capacityRps: vm.capacityRps,
      effectiveCapacityRps: round2(vm.capacityRps * params.targetUtilisation),
      dailyInstanceHours,
      peakInstances,
      minInstances,
      onDemandCompute,
      reservedCompute,
      mixedPlan: bestMixed,
    };
  });

  const bestOnDemand = [...sizes].sort((a, b) => a.onDemandCompute - b.onDemandCompute)[0];
  const bestReserved = [...sizes].sort((a, b) => a.reservedCompute - b.reservedCompute)[0];
  const bestMixedSize = [...sizes].sort((a, b) => a.mixedPlan.totalCompute - b.mixedPlan.totalCompute)[0];

  return { sizes, bestOnDemand, bestReserved, bestMixedSize };
}

/**
 * Bonus: Calculates cumulative cash outflow over 48 months to find
 * when on-premise becomes cheaper than the cheapest recurring cloud option.
 */
function calculateBreakEven(
  onPremiseServers,
  storageCost,
  transferCost,
  cheapestCloudOption,
  onDemandCloudOption,
  rateCard = RATE_CARD,
  params = SYSTEM_PARAMETERS
) {
  const horizon = params.breakEvenHorizonMonths;
  const upfrontCapex = round2(onPremiseServers * rateCard.onPremise.oneTimeCost);
  const onPremMonthlyRunning = round2(
    onPremiseServers * rateCard.onPremise.monthlyPowerAndUpkeep + storageCost + transferCost
  );
  const cloudMonthlyTotal = cheapestCloudOption.totalCost;
  const onDemandMonthlyTotal = onDemandCloudOption.totalCost;

  const series = [];
  let breakEvenMonth = null;
  let onDemandBreakEvenMonth = null;

  for (let month = 0; month <= horizon; month += 1) {
    const onPremCumulative = round2(upfrontCapex + month * onPremMonthlyRunning);
    const cloudCumulative = round2(month * cloudMonthlyTotal);
    const onDemandCumulative = round2(month * onDemandMonthlyTotal);

    if (breakEvenMonth === null && month > 0 && onPremCumulative <= cloudCumulative) {
      breakEvenMonth = month;
    }
    if (onDemandBreakEvenMonth === null && month > 0 && onPremCumulative <= onDemandCumulative) {
      onDemandBreakEvenMonth = month;
    }

    series.push({
      month,
      label: `M${month}`,
      onPremCumulative,
      cloudCumulative,
      onDemandCumulative,
      difference: round2(cloudCumulative - onPremCumulative),
    });
  }

  const monthlyOperatingAdvantage = round2(cloudMonthlyTotal - onPremMonthlyRunning);
  const theoreticalBreakEvenMonth =
    monthlyOperatingAdvantage > 0 ? Math.ceil(upfrontCapex / monthlyOperatingAdvantage) : null;

  return {
    horizonMonths: horizon,
    comparedCloudOptionId: cheapestCloudOption.id,
    comparedCloudOptionLabel: cheapestCloudOption.label,
    comparedCloudMonthlyTotal: cloudMonthlyTotal,
    onDemandCloudLabel: onDemandCloudOption.label,
    onDemandCloudMonthlyTotal: onDemandMonthlyTotal,
    onDemandBreakEvenMonth,
    onPremiseServers,
    onPremiseUpfrontCapex: upfrontCapex,
    onPremiseMonthlyRunning: onPremMonthlyRunning,
    monthlyOperatingAdvantage,
    breakEvenMonth,
    theoreticalBreakEvenMonth,
    breaksEvenWithinHorizon: breakEvenMonth !== null,
    summary:
      breakEvenMonth !== null
        ? `On-premise breaks even with ${cheapestCloudOption.label} in month ${breakEvenMonth} (${(breakEvenMonth / 12).toFixed(1)} yrs).`
        : monthlyOperatingAdvantage <= 0
          ? `On-premise never breaks even against ${cheapestCloudOption.label} because its monthly power, upkeep, storage & transfer (₹${onPremMonthlyRunning.toLocaleString('en-IN')}) already meet or exceed the cloud bill (₹${cloudMonthlyTotal.toLocaleString('en-IN')}).`
          : `On-premise breaks even with ${cheapestCloudOption.label} in month ${theoreticalBreakEvenMonth} (${(theoreticalBreakEvenMonth / 12).toFixed(1)} yrs) — beyond the ${horizon}-month chart window.${onDemandBreakEvenMonth ? ` Against ${onDemandCloudOption.label}, it breaks even in month ${onDemandBreakEvenMonth}.` : ''}`,
    series,
  };
}

/**
 * Computes full monthly cost comparison for a 30-day month across all 5 required
 * options plus the bonus Mixed Plan and 48-month Break-Even projection.
 *
 * Every option includes identical storage (₹2/GB-mo) and data transfer out (₹5/GB)
 * costs so the exact same workload is compared fairly.
 */
export function calculateCosts(workload, peakRps, rateCard = RATE_CARD, params = SYSTEM_PARAMETERS) {
  const storageCost = round2(workload.storageGb * rateCard.storagePerGbMonth);
  const transferCost = round2(workload.dataOutGb * rateCard.dataTransferOutPerGb);

  const iaasEval = evaluateIaasSizes(workload.hourlyRps, rateCard, params);

  // PaaS (elastic, 150 req/s per instance @ ₹6/hr)
  const paasRequiredSeries = workload.hourlyRps.map((rps) =>
    calculateInstancesNeeded(rps, rateCard.paas.capacityRps, params)
  );
  const paasDailyHours = paasRequiredSeries.reduce((sum, n) => sum + n, 0);
  const paasPeakInstances = Math.max(...paasRequiredSeries);
  const paasCompute = round2(paasDailyHours * params.daysPerMonth * rateCard.paas.hourlyRate);

  // SaaS (₹150/user/month, unlimited req/s)
  const saasCompute = round2(workload.users * rateCard.saas.monthlyPerUser);

  // On-premise (= VM Large = 400 req/s, ₹2,40,000 over 36 months + ₹3,000/mo upkeep)
  const onPremServers = calculateInstancesNeeded(
    peakRps,
    rateCard.onPremise.capacityRps,
    params
  );
  const onPremAmortisedCapex = round2(
    (onPremServers * rateCard.onPremise.oneTimeCost) / rateCard.onPremise.amortisationMonths
  );
  const onPremUpkeep = round2(onPremServers * rateCard.onPremise.monthlyPowerAndUpkeep);
  const onPremCompute = round2(onPremAmortisedCapex + onPremUpkeep);

  const options = [
    {
      id: 'on-demand-iaas',
      label: 'On-Demand IaaS',
      serviceModel: 'IaaS',
      category: 'cloud',
      selectedVariant: `${iaasEval.bestOnDemand.label} (${iaasEval.bestOnDemand.spec})`,
      billingNote: `Elastic over 30 days · ${iaasEval.bestOnDemand.dailyInstanceHours} inst-hrs/day · peak ${iaasEval.bestOnDemand.peakInstances} inst`,
      computeCost: iaasEval.bestOnDemand.onDemandCompute,
      storageCost,
      transferCost,
      totalCost: round2(iaasEval.bestOnDemand.onDemandCompute + storageCost + transferCost),
      details: {
        vmSize: iaasEval.bestOnDemand.vmSize,
        hourlyRate: iaasEval.bestOnDemand.hourlyRate,
        capacityRps: iaasEval.bestOnDemand.capacityRps,
        dailyInstanceHours: iaasEval.bestOnDemand.dailyInstanceHours,
        peakInstances: iaasEval.bestOnDemand.peakInstances,
      },
    },
    {
      id: 'reserved-iaas',
      label: 'Reserved IaaS',
      serviceModel: 'IaaS',
      category: 'cloud',
      selectedVariant: `${iaasEval.bestReserved.label} (${iaasEval.bestReserved.spec})`,
      billingNote: `40% discount · ${iaasEval.bestReserved.peakInstances} peak inst × ${rateCard.reservedBillableHours} hrs/mo`,
      computeCost: iaasEval.bestReserved.reservedCompute,
      storageCost,
      transferCost,
      totalCost: round2(iaasEval.bestReserved.reservedCompute + storageCost + transferCost),
      details: {
        vmSize: iaasEval.bestReserved.vmSize,
        hourlyRate: iaasEval.bestReserved.hourlyRate,
        discountedHourlyRate: round2(iaasEval.bestReserved.hourlyRate * (1 - rateCard.reservedDiscount)),
        capacityRps: iaasEval.bestReserved.capacityRps,
        peakInstances: iaasEval.bestReserved.peakInstances,
        discountPct: rateCard.reservedDiscount * 100,
      },
    },
    {
      id: 'paas',
      label: 'PaaS App Platform',
      serviceModel: 'PaaS',
      category: 'cloud',
      selectedVariant: rateCard.paas.label,
      billingNote: `Elastic scaling · ${paasDailyHours} inst-hrs/day · peak ${paasPeakInstances} inst`,
      computeCost: paasCompute,
      storageCost,
      transferCost,
      totalCost: round2(paasCompute + storageCost + transferCost),
      details: {
        hourlyRate: rateCard.paas.hourlyRate,
        capacityRps: rateCard.paas.capacityRps,
        dailyInstanceHours: paasDailyHours,
        peakInstances: paasPeakInstances,
      },
    },
    {
      id: 'saas',
      label: 'SaaS Subscription',
      serviceModel: 'SaaS',
      category: 'cloud',
      selectedVariant: `${workload.users.toLocaleString('en-IN')} users × ₹${rateCard.saas.monthlyPerUser}/mo`,
      billingNote: 'Unlimited req/s · storage & egress shown separately for apples-to-apples comparison',
      computeCost: saasCompute,
      storageCost,
      transferCost,
      totalCost: round2(saasCompute + storageCost + transferCost),
      details: {
        users: workload.users,
        monthlyPerUser: rateCard.saas.monthlyPerUser,
      },
    },
    {
      id: 'on-premise',
      label: 'On-Premise Server',
      serviceModel: 'Private Hardware',
      category: 'on-premise',
      selectedVariant: `${onPremServers} × Server (= VM Large, 400 req/s)`,
      billingNote: `₹${round2(onPremAmortisedCapex).toLocaleString('en-IN')}/mo amortised (36 mo) + ₹${round2(onPremUpkeep).toLocaleString('en-IN')}/mo power & upkeep`,
      computeCost: onPremCompute,
      storageCost,
      transferCost,
      totalCost: round2(onPremCompute + storageCost + transferCost),
      details: {
        servers: onPremServers,
        upfrontCapex: round2(onPremServers * rateCard.onPremise.oneTimeCost),
        amortisedCapexMonthly: onPremAmortisedCapex,
        powerAndUpkeepMonthly: onPremUpkeep,
        capacityRps: rateCard.onPremise.capacityRps,
      },
    },
  ];

  // Bonus: Best Mixed Plan (Reserved base + On-Demand peaks)
  const mixedOption = {
    id: 'mixed-iaas',
    label: 'Mixed IaaS (Bonus)',
    serviceModel: 'IaaS',
    category: 'cloud-bonus',
    selectedVariant: `${iaasEval.bestMixedSize.label}: ${iaasEval.bestMixedSize.mixedPlan.reservedInstances} reserved + up to ${iaasEval.bestMixedSize.mixedPlan.peakOnDemandInstances} burst`,
    billingNote: `Base load reserved (40% off) + peak bursts on-demand`,
    computeCost: iaasEval.bestMixedSize.mixedPlan.totalCompute,
    storageCost,
    transferCost,
    totalCost: round2(iaasEval.bestMixedSize.mixedPlan.totalCompute + storageCost + transferCost),
    details: {
      vmSize: iaasEval.bestMixedSize.vmSize,
      vmLabel: iaasEval.bestMixedSize.label,
      hourlyRate: iaasEval.bestMixedSize.hourlyRate,
      capacityRps: iaasEval.bestMixedSize.capacityRps,
      peakInstances: iaasEval.bestMixedSize.peakInstances,
      ...iaasEval.bestMixedSize.mixedPlan,
    },
  };

  // Identify cheapest among the 5 core options
  const sortedCore = [...options].sort((a, b) => a.totalCost - b.totalCost);
  const cheapestCore = sortedCore[0];

  const sortedCloud = options
    .filter((o) => o.category === 'cloud')
    .sort((a, b) => a.totalCost - b.totalCost);
  const cheapestCloud = sortedCloud[0];

  const onDemandIaasOption = options.find((o) => o.id === 'on-demand-iaas');
  const breakEven = calculateBreakEven(
    onPremServers,
    storageCost,
    transferCost,
    cheapestCloud,
    onDemandIaasOption,
    rateCard,
    params
  );

  return {
    billingDays: params.daysPerMonth,
    billingHours: params.hoursPerMonth,
    sharedCosts: {
      storageGb: workload.storageGb,
      storageRatePerGb: rateCard.storagePerGbMonth,
      storageCost,
      dataOutGb: workload.dataOutGb,
      transferRatePerGb: rateCard.dataTransferOutPerGb,
      transferCost,
    },
    options,
    mixedPlan: mixedOption,
    iaasBreakdownBySize: iaasEval.sizes,
    cheapestOptionId: cheapestCore.id,
    cheapestOptionLabel: cheapestCore.label,
    cheapestMonthlyCost: cheapestCore.totalCost,
    cheapestCloudOptionId: cheapestCloud.id,
    cheapestCloudOptionLabel: cheapestCloud.label,
    cheapestCloudMonthlyCost: cheapestCloud.totalCost,
    breakEven,
  };
}
