import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { OPTION_PLAIN_DESCRIPTIONS } from '../lib/explanations.js';
import { formatINR, formatINRCompact } from '../lib/format.js';

export default function CostComparisonTable({ costs, recommendedServiceModel }) {
  const [showIaasMatrix, setShowIaasMatrix] = useState(false);

  const recommendedOptionId =
    recommendedServiceModel === 'SaaS'
      ? 'saas'
      : recommendedServiceModel === 'PaaS'
        ? 'paas'
        : 'on-demand-iaas';

  const allRows = [
    ...costs.options.map((o) => ({
      ...o,
      plain: OPTION_PLAIN_DESCRIPTIONS[o.id] || { friendlyTitle: o.label, summary: o.billingNote },
      isCheapest: o.id === costs.cheapestOptionId,
      isRecommendedModel: o.id === recommendedOptionId,
      isBonus: false,
    })),
    {
      ...costs.mixedPlan,
      plain: OPTION_PLAIN_DESCRIPTIONS['mixed-iaas'],
      isCheapest: false,
      isRecommendedModel: false,
      isBonus: true,
    },
  ];

  const cheapestRow = allRows.find((r) => r.isCheapest);
  const recommendedRow = allRows.find((r) => r.isRecommendedModel);
  const differs = cheapestRow && recommendedRow && cheapestRow.id !== recommendedRow.id;

  const chartData = allRows.map((o) => ({
    name: o.label
      .replace(' (Bonus)', '*')
      .replace(' App Platform', '')
      .replace(' Subscription', '')
      .replace(' Server', ''),
    'Running servers / plan': Math.round(o.computeCost),
    'File storage': Math.round(o.storageCost),
    'Data transfer': Math.round(o.transferCost),
  }));

  return (
    <section className="panel overflow-hidden" aria-label="Monthly cost comparison">
      <div className="panel-header flex-wrap">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-ink">
            What you will pay each month ({costs.billingDays}-day estimate)
          </h2>
          <p className="text-xs text-ink-secondary">
            Every option runs your exact same workload, so you can compare costs fairly side by side.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowIaasMatrix((v) => !v)}
          className="btn-secondary text-xs py-1.5 px-3"
        >
          {showIaasMatrix ? 'Hide server size breakdown' : 'Compare Small, Medium & Large servers'}
          {showIaasMatrix ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Plain-English breakdown of the 3 cost parts */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-line border-b border-line bg-canvas/50 text-xs">
        <div className="p-4 space-y-1">
          <div className="font-semibold text-ink">1. Compute (running your app)</div>
          <p className="text-ink-secondary leading-relaxed">
            Changes by option — either hourly server fees, a fixed per-user SaaS fee, or hardware cost spread over 36 months.
          </p>
        </div>
        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-ink">2. Storage (saved data)</span>
            <span className="font-mono font-medium text-ink tabular">
              {formatINR(costs.sharedCosts.storageCost)}/mo
            </span>
          </div>
          <p className="text-ink-secondary leading-relaxed">
            Same for every option: {costs.sharedCosts.storageGb.toLocaleString('en-IN')} GB × ₹{costs.sharedCosts.storageRatePerGb} per GB-month.
          </p>
        </div>
        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-ink">3. Monthly data transfer</span>
            <span className="font-mono font-medium text-ink tabular">
              {formatINR(costs.sharedCosts.transferCost)}/mo
            </span>
          </div>
          <p className="text-ink-secondary leading-relaxed">
            Same for every option: {costs.sharedCosts.dataOutGb.toLocaleString('en-IN')} GB sent to users × ₹{costs.sharedCosts.transferRatePerGb} per GB.
          </p>
        </div>
      </div>

      {/* Clearly distinguish Lowest-Cost vs Recommended Architecture */}
      {cheapestRow && recommendedRow && (
        <div className="px-5 py-3.5 border-b border-line bg-accent-subtle/40 text-xs text-ink-secondary leading-relaxed">
          {differs ? (
            <>
              <strong className="text-ink">Lowest price vs recommended fit:</strong>{' '}
              <strong className="text-ink">{cheapestRow.plain.friendlyTitle}</strong> has the lowest monthly bill at{' '}
              <span className="font-mono font-semibold text-ink">{formatINR(cheapestRow.totalCost)}/mo</span>, while our recommended{' '}
              <strong className="text-accent">{recommendedServiceModel}</strong> option costs{' '}
              <span className="font-mono font-semibold text-ink">{formatINR(recommendedRow.totalCost)}/mo</span>{' '}
              because operational ease, OS control, or scaling behaviour also factored into the recommendation.
            </>
          ) : (
            <>
              <strong className="text-ink">Best price matches recommended model:</strong>{' '}
              <strong className="text-accent">{cheapestRow.plain.friendlyTitle}</strong> is both the lowest monthly cost (
              <span className="font-mono font-semibold text-ink">{formatINR(cheapestRow.totalCost)}/mo</span>) and the best operational match for your inputs.
            </>
          )}
        </div>
      )}

      {/* Comparison ledger table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-line bg-canvas text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              <th className="py-2.5 pl-5 pr-3 min-w-[260px]">Option & what it means</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Compute</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Storage</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Transfer</th>
              <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Monthly total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-sm">
            {allRows.map((row) => (
              <tr
                key={row.id}
                className={
                  row.isCheapest
                    ? 'bg-ok-subtle/40'
                    : row.isBonus
                      ? 'bg-subtle/35'
                      : 'hover:bg-subtle/25 transition-colors'
                }
              >
                <td className="py-3.5 pl-5 pr-3 align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{row.plain.friendlyTitle}</span>
                    {row.isCheapest && <span className="badge badge-ok text-[10px]">Lowest cost</span>}
                    {row.isRecommendedModel && (
                      <span className="badge badge-accent text-[10px]">Recommended model</span>
                    )}
                    {row.isBonus && <span className="badge badge-neutral text-[10px]">Hybrid pricing option</span>}
                  </div>
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                    {row.plain.summary}
                  </p>
                  <div className="text-[11px] text-ink-muted mt-1">
                    {row.label} · {row.selectedVariant}
                  </div>
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-xs tabular text-ink align-top whitespace-nowrap">
                  {formatINR(row.computeCost)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-xs tabular text-ink-secondary align-top whitespace-nowrap">
                  {formatINR(row.storageCost)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-xs tabular text-ink-secondary align-top whitespace-nowrap">
                  {formatINR(row.transferCost)}
                </td>
                <td className="py-3.5 pl-3 pr-5 text-right font-mono text-sm font-semibold tabular text-ink align-top whitespace-nowrap">
                  {formatINR(row.totalCost)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Expandable technical VM size comparison */}
      {showIaasMatrix && (
        <div className="border-t border-line bg-canvas/70 px-5 py-4 space-y-2.5">
          <div className="space-y-0.5">
            <h3 className="text-xs font-semibold text-ink">
              How we chose between Small, Medium, and Large virtual servers
            </h3>
            <p className="text-xs text-ink-secondary">
              Every server size charges the same ₹0.04 per request/sec/hour, so the cheapest size is the one with the least rounding waste for your hourly curve.
            </p>
          </div>
          <div className="overflow-x-auto rounded-md border border-line bg-surface">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-line bg-subtle/50 text-ink-muted text-[11px]">
                  <th className="py-2 px-3 text-left font-medium">Server size</th>
                  <th className="py-2 px-3 text-right font-medium">Hourly rate</th>
                  <th className="py-2 px-3 text-right font-medium">Safe limit (70%)</th>
                  <th className="py-2 px-3 text-right font-medium">Peak servers</th>
                  <th className="py-2 px-3 text-right font-medium">Server-hrs / day</th>
                  <th className="py-2 px-3 text-right font-medium">On-Demand</th>
                  <th className="py-2 px-3 text-right font-medium">Reserved</th>
                  <th className="py-2 px-3 text-right font-medium">Mixed plan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono tabular">
                {costs.iaasBreakdownBySize.map((sz) => (
                  <tr key={sz.vmSize}>
                    <td className="py-2 px-3 font-sans font-medium text-ink">{sz.label}</td>
                    <td className="py-2 px-3 text-right text-ink-secondary">₹{sz.hourlyRate}/hr</td>
                    <td className="py-2 px-3 text-right text-ink-secondary">{sz.effectiveCapacityRps} req/s</td>
                    <td className="py-2 px-3 text-right">{sz.peakInstances}</td>
                    <td className="py-2 px-3 text-right">{sz.dailyInstanceHours}</td>
                    <td className="py-2 px-3 text-right">{formatINR(sz.onDemandCompute)}</td>
                    <td className="py-2 px-3 text-right">{formatINR(sz.reservedCompute)}</td>
                    <td className="py-2 px-3 text-right font-semibold text-accent">
                      {formatINR(sz.mixedPlan.totalCompute)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Visual Cost Breakdown Chart */}
      <div className="border-t border-line px-5 py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-xs font-semibold text-ink">
            Visual breakdown: where your monthly bill goes
          </h3>
          <span className="text-[11px] text-ink-muted">
            * Mixed IaaS combines discounted reserved servers with pay-as-you-go peak servers
          </span>
        </div>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#52525B' }}
                axisLine={{ stroke: '#E4E4E7' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatINRCompact}
                tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip
                cursor={{ fill: '#F4F4F5' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E4E4E7',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono',
                }}
                formatter={(value, name) => [formatINR(Number(value)), name]}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Bar dataKey="Running servers / plan" stackId="a" fill="#18181B" isAnimationActive={false} />
              <Bar dataKey="File storage" stackId="a" fill="#0F766E" isAnimationActive={false} />
              <Bar dataKey="Data transfer" stackId="a" fill="#A1A1AA" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="px-5 py-3 border-t border-line bg-canvas text-[11px] text-ink-muted leading-relaxed">
        <strong className="text-ink-secondary">Simulated pricing notice:</strong> All costs are calculated using the fictional ABES Cloud rate card — nothing is really charged. Storage (₹2/GB-month) and monthly data transfer (₹5/GB) are added identically to every option so comparisons stay fair. On-premise hardware (₹2,40,000 per server) is spread over 36 months plus ₹3,000/month power and upkeep.
      </div>
    </section>
  );
}
