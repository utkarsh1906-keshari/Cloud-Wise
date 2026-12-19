import { formatINR } from '../lib/format.js';

export default function MixedPlanCard({ mixedPlan }) {
  const d = mixedPlan.details;
  const totalCompute = d.reservedCompute + d.onDemandBurstCompute;
  const reservedPct = totalCompute > 0 ? (d.reservedCompute / totalCompute) * 100 : 0;

  return (
    <section className="panel overflow-hidden" aria-label="Mixed server pricing optimization">
      <div className="panel-header flex-wrap">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-ink">
            Way to save more: mix reserved and pay-as-you-go servers
          </h2>
          <p className="text-xs text-ink-secondary">
            Instead of paying full hourly prices all day or reserving empty servers overnight, combine both automatically.
          </p>
        </div>
        <span className="font-mono text-sm font-semibold text-accent tabular">
          {formatINR(mixedPlan.totalCost)}/mo total
        </span>
      </div>

      <div className="p-5 space-y-4">
        <p className="text-xs text-ink-secondary leading-relaxed">
          We tested every split from <span className="font-mono">0</span> to{' '}
          <span className="font-mono">{d.peakInstances}</span> reserved servers across Small, Medium, and Large sizes.
          The cheapest mix keeps{' '}
          <strong className="text-ink">
            {d.reservedInstances} reserved {d.vmLabel}
          </strong>{' '}
          server{d.reservedInstances === 1 ? '' : 's'} running all month at a 40% discount for your baseline load, and adds up to{' '}
          <strong className="text-ink">
            {d.peakOnDemandInstances} pay-as-you-go
          </strong>{' '}
          server{d.peakOnDemandInstances === 1 ? '' : 's'} only during peak hours.
        </p>

        <div className="space-y-1.5">
          <div className="flex h-3 w-full overflow-hidden rounded border border-line bg-subtle">
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${reservedPct}%` }}
              title={`Reserved baseline servers: ${formatINR(d.reservedCompute)}`}
            />
            <div
              className="h-full bg-zinc-800 transition-all"
              style={{ width: `${Math.max(0, 100 - reservedPct)}%` }}
              title={`Pay-as-you-go peak servers: ${formatINR(d.onDemandBurstCompute)}`}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-xs font-mono tabular">
            <span className="flex items-center gap-1.5 text-ink-secondary">
              <span className="h-2.5 w-2.5 rounded-sm bg-accent" />
              Reserved baseline: {formatINR(d.reservedCompute)}/mo
            </span>
            <span className="flex items-center gap-1.5 text-ink-secondary">
              <span className="h-2.5 w-2.5 rounded-sm bg-zinc-800" />
              Peak pay-as-you-go: {formatINR(d.onDemandBurstCompute)}/mo
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-md border border-line bg-canvas p-3.5">
            <div className="text-[11px] text-ink-muted">Saved vs pure On-Demand servers</div>
            <div className="text-sm font-mono font-semibold tabular text-ok mt-0.5">
              {d.monthlySavingsVsOnDemand > 0 ? `${formatINR(d.monthlySavingsVsOnDemand)}/mo saved` : '₹0/mo (same price)'}
            </div>
          </div>
          <div className="rounded-md border border-line bg-canvas p-3.5">
            <div className="text-[11px] text-ink-muted">Saved vs pure Reserved servers</div>
            <div className="text-sm font-mono font-semibold tabular text-ok mt-0.5">
              {d.monthlySavingsVsReserved > 0 ? `${formatINR(d.monthlySavingsVsReserved)}/mo saved` : '₹0/mo (same price)'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
