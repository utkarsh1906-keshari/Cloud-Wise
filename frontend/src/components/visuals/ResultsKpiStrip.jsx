import { formatINR, formatNumber } from '../../lib/format.js';

/**
 * Top 6-tile visual results dashboard powered strictly by real backend fields.
 * Semantic colors: Blue (capacity/demand), Teal (recommended), Green (cheapest/savings),
 * Orange (delay/caution), Red (SLA breaches).
 */
export default function ResultsKpiStrip({ result }) {
  const { recommendation, costs, elasticity } = result;
  const sim = elasticity.primary;

  const recommendedOptionId =
    recommendation.serviceModel === 'SaaS'
      ? 'saas'
      : recommendation.serviceModel === 'PaaS'
        ? 'paas'
        : 'on-demand-iaas';

  const recCostObj = costs.options.find((o) => o.id === recommendedOptionId);
  const slaOnTimePct = Math.round(((24 - sim.slaBreachCount) / 24) * 100);

  const tiles = [
    {
      label: 'Est. Monthly Cost',
      value: formatINR(recCostObj ? recCostObj.totalCost : costs.cheapestMonthlyCost),
      sub: `${recommendation.serviceModel} (${recCostObj ? recCostObj.label : costs.cheapestOptionLabel})`,
      accent: 'border-t-[#0F766E]',
      valueClass: 'text-ink',
    },
    {
      label: 'Cheapest Cloud Option',
      value: formatINR(costs.cheapestCloudMonthlyCost),
      sub: costs.cheapestCloudOptionLabel,
      accent: 'border-t-[#16A34A]',
      valueClass: 'text-[#15803D]',
    },
    {
      label: 'Recommended Model',
      value: recommendation.serviceModel,
      sub: `${recommendation.deploymentModel} Cloud (${recommendation.serviceRule.id} · ${recommendation.deploymentRule.id})`,
      accent: 'border-t-[#0F766E]',
      valueClass: 'text-[#0F766E]',
    },
    {
      label: 'Peak Instance Capacity',
      value: `${sim.peakInstances} inst`,
      sub: `${formatNumber(sim.effectiveCapacityPerInstanceRps)} req/s safe each`,
      accent: 'border-t-[#2563EB]',
      valueClass: 'text-[#1D4ED8]',
    },
    {
      label: 'Estimated Savings',
      value: `${formatINR(sim.moneySavedByScaling)}`,
      sub: `${sim.savingsPct.toFixed(0)}% less than fixed peak`,
      accent: 'border-t-[#16A34A]',
      valueClass: 'text-[#15803D]',
    },
    {
      label: 'SLA Performance',
      value: `${slaOnTimePct}%`,
      sub:
        sim.slaBreachCount === 0
          ? '0 delay breaches / 24h'
          : `${sim.slaBreachCount} breach hr${sim.slaBreachCount === 1 ? '' : 's'} (1h delay)`,
      accent: sim.slaBreachCount === 0 ? 'border-t-[#16A34A]' : 'border-t-[#DC2626]',
      valueClass: sim.slaBreachCount === 0 ? 'text-[#15803D]' : 'text-[#DC2626]',
    },
  ];

  return (
    <section
      aria-label="Results dashboard summary"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
    >
      {tiles.map((t) => (
        <div
          key={t.label}
          className={`panel border-t-2 ${t.accent} p-3.5 flex flex-col justify-between gap-1`}
        >
          <span className="text-[11px] font-medium text-ink-muted leading-tight">{t.label}</span>
          <span className={`text-lg font-semibold font-mono tabular tracking-tight ${t.valueClass}`}>
            {t.value}
          </span>
          <span className="text-[10.5px] text-ink-secondary leading-snug truncate" title={t.sub}>
            {t.sub}
          </span>
        </div>
      ))}
    </section>
  );
}
