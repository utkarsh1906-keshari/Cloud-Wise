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
import { formatINR, formatINRCompact } from '../lib/format.js';

export default function CostComparisonTable({ costs }) {
  const [showIaasMatrix, setShowIaasMatrix] = useState(false);

  const allRows = [
    ...costs.options.map((o) => ({
      ...o,
      isCheapest: o.id === costs.cheapestOptionId,
      isBonus: false,
    })),
    {
      ...costs.mixedPlan,
      isCheapest: false,
      isBonus: true,
    },
  ];

  const chartData = allRows.map((o) => ({
    name: o.label
      .replace(' (Bonus)', '*')
      .replace(' App Platform', '')
      .replace(' Subscription', '')
      .replace(' Server', ''),
    Compute: Math.round(o.computeCost),
    Storage: Math.round(o.storageCost),
    Transfer: Math.round(o.transferCost),
  }));

  return (
    <section className="panel overflow-hidden" aria-label="Monthly cost comparison">
      <div className="panel-header flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            Monthly Cost Comparison ({costs.billingDays}-day month)
          </h2>
          <p className="text-[11px] text-ink-muted mt-0.5">
            Compute, storage ({costs.sharedCosts.storageGb} GB × ₹{costs.sharedCosts.storageRatePerGb}) and transfer ({costs.sharedCosts.dataOutGb} GB × ₹{costs.sharedCosts.transferRatePerGb}) itemized across all options.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowIaasMatrix((v) => !v)}
          className="btn-ghost text-xs border border-line bg-surface"
        >
          {showIaasMatrix ? 'Hide VM size breakdown' : 'Inspect Small / Medium / Large'}
          {showIaasMatrix ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Ledger table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-line bg-canvas text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              <th className="py-2.5 pl-5 pr-3 min-w-[220px]">Option</th>
              <th className="py-2.5 px-3 text-right">Compute</th>
              <th className="py-2.5 px-3 text-right">Storage</th>
              <th className="py-2.5 px-3 text-right">Transfer</th>
              <th className="py-2.5 pl-3 pr-5 text-right">Total / mo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-sm">
            {allRows.map((row) => (
              <tr
                key={row.id}
                className={
                  row.isCheapest
                    ? 'bg-accent-subtle/50'
                    : row.isBonus
                      ? 'bg-subtle/35'
                      : 'hover:bg-subtle/30 transition-colors'
                }
              >
                <td className="py-3 pl-5 pr-3 align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{row.label}</span>
                    {row.isCheapest && <span className="badge badge-accent text-[10px]">Lowest core</span>}
                    {row.isBonus && <span className="badge badge-neutral text-[10px]">Bonus mix</span>}
                  </div>
                  <div className="text-xs text-ink-secondary mt-0.5">{row.selectedVariant}</div>
                  <div className="text-[11px] text-ink-muted font-mono mt-0.5">{row.billingNote}</div>
                </td>
                <td className="py-3 px-3 text-right font-mono text-xs tabular text-ink align-top whitespace-nowrap">
                  {formatINR(row.computeCost)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-xs tabular text-ink-secondary align-top whitespace-nowrap">
                  {formatINR(row.storageCost)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-xs tabular text-ink-secondary align-top whitespace-nowrap">
                  {formatINR(row.transferCost)}
                </td>
                <td className="py-3 pl-3 pr-5 text-right font-mono text-sm font-semibold tabular text-ink align-top whitespace-nowrap">
                  {formatINR(row.totalCost)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Expandable IaaS VM size comparison */}
      {showIaasMatrix && (
        <div className="border-t border-line bg-canvas/70 px-5 py-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="label-caps">IaaS VM Size Evaluation (Auto-selected cheapest)</span>
            <span className="text-[11px] text-ink-muted">
              Same ₹0.04/req·s·hr base ratio — difference comes from ceiling rounding & bin packing
            </span>
          </div>
          <div className="overflow-x-auto rounded-md border border-line bg-surface">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-line bg-subtle/50 text-ink-muted text-[11px]">
                  <th className="py-2 px-3 text-left font-medium">VM Size</th>
                  <th className="py-2 px-3 text-right font-medium">Rate</th>
                  <th className="py-2 px-3 text-right font-medium">Eff. Cap (70%)</th>
                  <th className="py-2 px-3 text-right font-medium">Peak Inst</th>
                  <th className="py-2 px-3 text-right font-medium">Inst-Hrs/Day</th>
                  <th className="py-2 px-3 text-right font-medium">On-Demand Compute</th>
                  <th className="py-2 px-3 text-right font-medium">Reserved Compute</th>
                  <th className="py-2 px-3 text-right font-medium">Mixed Compute</th>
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

      {/* Stacked Cost Breakdown Chart */}
      <div className="border-t border-line px-5 py-5">
        <div className="flex items-center justify-between mb-3">
          <span className="label-caps">Cost Composition (Compute + Storage + Transfer)</span>
          <span className="text-[11px] text-ink-muted">* Mixed IaaS combines reserved base + on-demand peak</span>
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
              <Bar dataKey="Compute" stackId="a" fill="#18181B" isAnimationActive={false} />
              <Bar dataKey="Storage" stackId="a" fill="#0F766E" isAnimationActive={false} />
              <Bar dataKey="Transfer" stackId="a" fill="#A1A1AA" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="px-5 py-2.5 border-t border-line bg-canvas text-[11px] text-ink-muted">
        Assumption: Standard ABES Cloud storage (₹2/GB-mo) and data transfer out (₹5/GB) rates are applied identically across all options so the same workload is compared fairly. On-premise hardware (₹2,40,000/server) is amortised straight-line over 36 months plus ₹3,000/server/mo power & upkeep.
      </div>
    </section>
  );
}
