import { formatINR } from '../lib/format.js';

export default function MixedPlanCard({ mixedPlan }) {
  const d = mixedPlan.details;
  const totalCompute = d.reservedCompute + d.onDemandBurstCompute;
  const reservedPct = totalCompute > 0 ? (d.reservedCompute / totalCompute) * 100 : 0;

  return (
    <section className="panel overflow-hidden" aria-label="Optimal mixed capacity plan">
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-ink">Optimal Mixed Plan (Base + Burst)</h2>
          <span className="badge badge-neutral text-[10px]">Bonus</span>
        </div>
        <span className="font-mono text-xs font-semibold text-accent tabular">
          {formatINR(mixedPlan.totalCost)}/mo
        </span>
      </div>

      <div className="p-5 space-y-4">
        <p className="text-xs text-ink-secondary leading-relaxed">
          Automatically searched every base reservation count (<span className="font-mono">0</span> to{' '}
          <span className="font-mono">{d.peakInstances}</span>) across Small, Medium, and Large VMs.
          The cheapest split uses{' '}
          <span className="font-semibold text-ink">
            {d.reservedInstances} reserved {d.vmLabel}
          </span>{' '}
          instance{d.reservedInstances === 1 ? '' : 's'} for steady base load plus up to{' '}
          <span className="font-semibold text-ink">
            {d.peakOnDemandInstances} on-demand
          </span>{' '}
          instance{d.peakOnDemandInstances === 1 ? '' : 's'} during peaks.
        </p>

        {/* Simple proportional bar */}
        <div className="space-y-1.5">
          <div className="flex h-3 w-full overflow-hidden rounded border border-line bg-subtle">
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${reservedPct}%` }}
              title={`Reserved base compute: ${formatINR(d.reservedCompute)}`}
            />
            <div
              className="h-full bg-zinc-800 transition-all"
              style={{ width: `${Math.max(0, 100 - reservedPct)}%` }}
              title={`On-demand burst compute: ${formatINR(d.onDemandBurstCompute)}`}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-[11px] font-mono tabular">
            <span className="flex items-center gap-1.5 text-ink-secondary">
              <span className="h-2 w-2 rounded-sm bg-accent" />
              Reserved base: {formatINR(d.reservedCompute)}
            </span>
            <span className="flex items-center gap-1.5 text-ink-secondary">
              <span className="h-2 w-2 rounded-sm bg-zinc-800" />
              On-demand bursts: {formatINR(d.onDemandBurstCompute)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-md border border-line bg-canvas p-3">
            <div className="text-[11px] text-ink-muted">Savings vs pure On-Demand</div>
            <div className="text-sm font-mono font-semibold tabular text-ok mt-0.5">
              {d.monthlySavingsVsOnDemand > 0 ? `+${formatINR(d.monthlySavingsVsOnDemand)}/mo` : '₹0/mo'}
            </div>
          </div>
          <div className="rounded-md border border-line bg-canvas p-3">
            <div className="text-[11px] text-ink-muted">Savings vs pure Reserved</div>
            <div className="text-sm font-mono font-semibold tabular text-ok mt-0.5">
              {d.monthlySavingsVsReserved > 0 ? `+${formatINR(d.monthlySavingsVsReserved)}/mo` : '₹0/mo'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
