import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import { formatINR, formatNumber, hourLabel } from '../lib/format.js';

export default function RecommendationPanel({ result }) {
  const { recommendation, costs, trafficStats, elasticity } = result;
  const primarySim = elasticity.primary;

  return (
    <section className="panel overflow-hidden" aria-label="Architecture recommendation">
      {/* Top verdict strip */}
      <div className="px-5 py-4 border-b border-line flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-canvas/60">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="label-caps">Recommended Architecture</span>
            <span className="badge badge-accent font-mono">
              {recommendation.serviceRule.id} · {recommendation.deploymentRule.id}
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-ink">
              {recommendation.serviceModel}
            </h2>
            <span className="text-ink-muted text-sm">/</span>
            <h2 className="text-xl font-semibold tracking-tight text-accent">
              {recommendation.deploymentModel} Cloud
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 border-t lg:border-t-0 lg:border-l border-line pt-3 lg:pt-0 lg:pl-6">
          <div>
            <div className="text-[11px] text-ink-muted">Lowest monthly total</div>
            <div className="text-base font-semibold font-mono tabular text-ink">
              {formatINR(costs.cheapestMonthlyCost)}
            </div>
            <div className="text-[10px] text-ink-muted truncate max-w-[150px]">
              {costs.cheapestOptionLabel}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-ink-muted">Peak demand</div>
            <div className="text-base font-semibold font-mono tabular text-ink">
              {formatNumber(trafficStats.peakRps)} <span className="text-xs font-normal text-ink-muted">req/s</span>
            </div>
            <div className="text-[10px] text-ink-muted font-mono">
              at {hourLabel(trafficStats.peakHour)} · {trafficStats.peakToAverageRatio}× avg
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <div className="text-[11px] text-ink-muted">SLA breach hours</div>
            <div
              className={`text-base font-semibold font-mono tabular ${
                primarySim.slaBreachCount > 0 ? 'text-breach' : 'text-ok'
              }`}
            >
              {primarySim.slaBreachCount} <span className="text-xs font-normal text-ink-muted">/ 24 hrs</span>
            </div>
            <div className="text-[10px] text-ink-muted">with 1h scale-up delay</div>
          </div>
        </div>
      </div>

      {/* Deterministic reasoning columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line">
        <div className="p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Layers className="h-3.5 w-3.5 text-accent" />
              Service Model: {recommendation.serviceModel}
            </div>
            <span className="badge badge-neutral font-mono text-[10px]">
              Rule {recommendation.serviceRule.id}
            </span>
          </div>
          <ul className="space-y-1.5">
            {recommendation.serviceReasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" />
              Deployment Model: {recommendation.deploymentModel}
            </div>
            <span className="badge badge-neutral font-mono text-[10px]">
              Rule {recommendation.deploymentRule.id}
            </span>
          </div>
          <ul className="space-y-1.5">
            {recommendation.deploymentReasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Subtle footer note */}
      <div className="px-5 py-2.5 border-t border-line bg-subtle/40 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
        <span>{recommendation.costAdvisoryNote}</span>
        <Link
          to="/how-we-decide"
          className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-hover shrink-0"
        >
          View all decision rules
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
}
