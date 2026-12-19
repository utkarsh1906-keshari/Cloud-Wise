import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { DEPLOYMENT_MODEL_GUIDE, SERVICE_MODEL_GUIDE, formatHourHuman } from '../lib/explanations.js';
import { formatINR, formatNumber } from '../lib/format.js';

export default function RecommendationPanel({ result }) {
  const { recommendation, costs, trafficStats, elasticity } = result;
  const primarySim = elasticity.primary;

  const serviceGuide = SERVICE_MODEL_GUIDE[recommendation.serviceModel] || {};
  const deploymentGuide = DEPLOYMENT_MODEL_GUIDE[recommendation.deploymentModel] || {};

  // Build plain-language list of workload inputs that actually drove the recommendation
  const influencedBy = [
    result.workload.osControlRequired
      ? 'Full operating-system control: Needed'
      : 'Full operating-system control: Not needed',
    result.workload.dataOnCampus
      ? 'Data residency: Must stay on campus'
      : result.workload.sharedCommunity
        ? 'Sharing: Joint partner-college system'
        : 'Data residency: Can run on public cloud',
    `Daily traffic swing: ${trafficStats.peakToAverageRatio}× (${formatNumber(trafficStats.peakRps)} req/s peak vs ${formatNumber(Math.round(trafficStats.avgRps))} req/s average)`,
    `Application size: ${result.workload.users.toLocaleString('en-IN')} active users`,
  ];

  const isSaaSRecommended = recommendation.serviceModel === 'SaaS';
  const recommendedServiceCost = isSaaSRecommended
    ? costs.options.find((o) => o.id === 'saas')
    : recommendation.serviceModel === 'PaaS'
      ? costs.options.find((o) => o.id === 'paas')
      : costs.options.find((o) => o.id === 'on-demand-iaas');

  const cheapestDiffersFromRecommended =
    recommendedServiceCost && recommendedServiceCost.id !== costs.cheapestOptionId;

  return (
    <section className="panel overflow-hidden" aria-label="Cloud architecture recommendation">
      {/* Consultant headline */}
      <div className="p-6 border-b border-line bg-canvas/60 space-y-4">
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-accent">
            Your Recommended Architecture
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink leading-snug">
            Based on your workload, we recommend{' '}
            <span className="text-accent">{recommendation.serviceModel}</span> with a{' '}
            <span className="text-accent">{deploymentGuide.fullName || `${recommendation.deploymentModel} Cloud`}</span>{' '}
            deployment.
          </h2>
          <p className="text-sm text-ink-secondary max-w-3xl leading-relaxed">
            {serviceGuide.whatItMeans} {deploymentGuide.whatItMeans}
          </p>
        </div>

        {/* Clear at-a-glance facts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-md border border-line bg-surface p-3.5">
            <div className="text-[11px] text-ink-muted">Lowest-cost option (all 5 compared)</div>
            <div className="text-lg font-semibold font-mono tabular text-ink mt-0.5">
              {formatINR(costs.cheapestMonthlyCost)}<span className="text-xs font-normal text-ink-muted">/mo</span>
            </div>
            <div className="text-xs text-ink-secondary mt-0.5">
              {costs.cheapestOptionLabel}
              {cheapestDiffersFromRecommended ? ' (different from recommended fit)' : ' (matches recommended model)'}
            </div>
          </div>

          <div className="rounded-md border border-line bg-surface p-3.5">
            <div className="text-[11px] text-ink-muted">Highest expected traffic</div>
            <div className="text-lg font-semibold font-mono tabular text-ink mt-0.5">
              {formatNumber(trafficStats.peakRps)} <span className="text-xs font-normal text-ink-muted">req/s</span>
            </div>
            <div className="text-xs text-ink-secondary mt-0.5">
              Around {formatHourHuman(trafficStats.peakHour)} · {trafficStats.peakToAverageRatio}× daily average
            </div>
          </div>

          <div className="rounded-md border border-line bg-surface p-3.5">
            <div className="text-[11px] text-ink-muted">Hours temporarily short on capacity</div>
            <div
              className={`text-lg font-semibold font-mono tabular mt-0.5 ${
                primarySim.slaBreachCount > 0 ? 'text-breach' : 'text-ok'
              }`}
            >
              {primarySim.slaBreachCount} <span className="text-xs font-normal text-ink-muted">of 24 hrs</span>
            </div>
            <div className="text-xs text-ink-secondary mt-0.5">
              {primarySim.slaBreachCount > 0
                ? 'Because new servers take 1 hour to start'
                : 'No startup-delay shortfalls detected'}
            </div>
          </div>
        </div>
      </div>

      {/* Why it was selected + factors */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line">
        <div className="p-5 sm:p-6 space-y-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold text-ink">
              Why we chose {serviceGuide.fullName || recommendation.serviceModel}
            </h3>
            <p className="text-[11px] text-ink-muted font-mono">
              Matched decision rule {recommendation.serviceRule.id}
            </p>
          </div>
          <ul className="space-y-2">
            {recommendation.serviceReasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 sm:p-6 space-y-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold text-ink">
              Why we chose {deploymentGuide.fullName || recommendation.deploymentModel}
            </h3>
            <p className="text-[11px] text-ink-muted font-mono">
              Matched decision rule {recommendation.deploymentRule.id}
            </p>
          </div>
          <ul className="space-y-2">
            {recommendation.deploymentReasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* What influenced this + Advantages vs Trade-offs */}
      <div className="border-t border-line grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-line bg-canvas/35">
        <div className="p-5 space-y-2.5">
          <h4 className="text-xs font-semibold text-ink">Inputs that influenced this decision</h4>
          <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
            {influencedBy.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 shrink-0 mt-1.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 space-y-2.5">
          <h4 className="text-xs font-semibold text-ok">Key advantages</h4>
          <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
            {[...(serviceGuide.advantages || []).slice(0, 2), ...(deploymentGuide.advantages || []).slice(0, 1)].map(
              (item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok shrink-0 mt-1.5" />
                  <span>{item}</span>
                </li>
              )
            )}
          </ul>
        </div>

        <div className="p-5 space-y-2.5">
          <h4 className="text-xs font-semibold text-warn">Trade-offs to keep in mind</h4>
          <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
            {[...(serviceGuide.tradeoffs || []).slice(0, 1), ...(deploymentGuide.tradeoffs || []).slice(0, 1)].map(
              (item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-warn shrink-0 mt-1.5" />
                  <span>{item}</span>
                </li>
              )
            )}
          </ul>
        </div>
      </div>

      {/* Transparent footer note */}
      <div className="px-5 py-3 border-t border-line bg-surface flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
        <span>{recommendation.costAdvisoryNote}</span>
        <Link
          to="/how-we-decide"
          className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-hover shrink-0"
        >
          See every rule behind this decision
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
