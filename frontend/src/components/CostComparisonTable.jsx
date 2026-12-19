import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { OPTION_PLAIN_DESCRIPTIONS } from '../lib/explanations.js';
import { formatINR, formatINRCompact } from '../lib/format.js';

const SHORT_NAMES = {
  'on-demand-iaas': 'On-Demand IaaS',
  'reserved-iaas': 'Reserved IaaS',
  paas: 'PaaS',
  saas: 'SaaS',
  'on-premise': 'On-Premise',
};

const TWO_LINE_TICKS = {
  'On-Demand IaaS': ['On-Dem.', 'IaaS'],
  'Reserved IaaS': ['Resv.', 'IaaS'],
  PaaS: ['PaaS', ''],
  SaaS: ['SaaS', ''],
  'On-Premise': ['On-Prem', ''],
};

function CostXAxisTick({ x, y, payload }) {
  const lines = TWO_LINE_TICKS[payload.value] || [payload.value, ''];
  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} dy={12} textAnchor="middle" fill="#3F3F46" fontSize="10" fontWeight={500}>
        {lines[0]}
      </text>
      {lines[1] && (
        <text x={0} y={0} dy={23} textAnchor="middle" fill="#71717A" fontSize="9.5">
          {lines[1]}
        </text>
      )}
    </g>
  );
}

function CostValueLabel({ x, y, width, value }) {
  if (x === undefined || y === undefined || !value) return null;
  return (
    <text
      x={x + (width || 0) / 2}
      y={y - 7}
      textAnchor="middle"
      fill="#18181B"
      stroke="none"
      strokeWidth={0}
      fontSize="10.5"
      fontWeight={600}
      fontFamily="JetBrains Mono, monospace"
    >
      {value}
    </text>
  );
}

function getBarColor(optId, isCheapest, isRecommended) {
  if (isCheapest) return '#16A34A'; // Green = cheapest
  if (isRecommended) return '#0F766E'; // Teal = recommended model
  if (optId === 'reserved-iaas') return '#2563EB'; // Blue
  if (optId === 'on-premise') return '#D97706'; // Orange
  if (optId === 'paas') return '#0F766E'; // Teal
  return '#64748B'; // Slate for SaaS / fallback
}

export default function CostComparisonTable({ costs, recommendedServiceModel }) {
  const [tableOpen, setTableOpen] = useState(false);
  const [vmOpen, setVmOpen] = useState(false);

  const recommendedOptionId =
    recommendedServiceModel === 'SaaS'
      ? 'saas'
      : recommendedServiceModel === 'PaaS'
        ? 'paas'
        : 'on-demand-iaas';

  const coreRows = costs.options.map((o) => {
    const isCheapest = o.id === costs.cheapestOptionId;
    const isRecommended = o.id === recommendedOptionId;
    return {
      ...o,
      shortName: SHORT_NAMES[o.id] || o.label,
      plain: OPTION_PLAIN_DESCRIPTIONS[o.id] || { friendlyTitle: o.label, summary: o.billingNote },
      isCheapest,
      isRecommended,
      barColor: getBarColor(o.id, isCheapest, isRecommended),
      totalLabel: formatINRCompact(o.totalCost),
    };
  });

  const highestCore = [...coreRows].sort((a, b) => b.totalCost - a.totalCost)[0];
  const savingsVsHighest = highestCore ? highestCore.totalCost - costs.cheapestMonthlyCost : 0;
  const mixedSavings = Math.max(
    0,
    costs.cheapestMonthlyCost - costs.mixedPlan.totalCost
  );

  const breakdownData = coreRows.map((o) => ({
    name: o.shortName,
    Compute: Math.round(o.computeCost),
    Storage: Math.round(o.storageCost),
    'Data Transfer': Math.round(o.transferCost),
  }));

  const allLedgerRows = [
    ...coreRows,
    {
      ...costs.mixedPlan,
      shortName: 'Mixed IaaS',
      plain: OPTION_PLAIN_DESCRIPTIONS['mixed-iaas'],
      isCheapest: false,
      isRecommended: false,
      isBonus: true,
    },
  ];

  return (
    <section className="panel overflow-hidden" aria-label="Monthly cost comparison">
      {/* Header + Savings Highlight */}
      <div className="panel-header flex-wrap">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-ink">
            Monthly Cost Comparison ({costs.billingDays}-day month)
          </h2>
          <p className="text-xs text-ink-secondary">
            Simulated ABES Cloud prices — same workload, storage, and transfer applied to every option.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="rounded-md bg-[#F0FDF4] border border-[#BBF7D0] px-2.5 py-1 text-[#15803D] font-semibold">
            Cheapest: {costs.cheapestOptionLabel} ({formatINR(costs.cheapestMonthlyCost)}/mo)
          </span>
          {savingsVsHighest > 0 && (
            <span className="rounded-md bg-canvas border border-line px-2.5 py-1 text-ink-secondary">
              Saves {formatINR(savingsVsHighest)}/mo vs {highestCore.shortName}
            </span>
          )}
          {mixedSavings > 0 && (
            <span className="rounded-md bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 text-[#1D4ED8] font-medium">
              Mixed IaaS saves {formatINR(mixedSavings)}/mo more
            </span>
          )}
        </div>
      </div>

      {/* Charts Grid: Colorful Total Bar Chart + Horizontal Stacked Breakdown */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-6 items-start">
        {/* 1A: Vertical 5-Option Total Cost Bar Chart with value above each bar */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-ink">Total Monthly Cost (₹ / month)</h3>
            <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] text-ink-secondary">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#16A34A]" /> Cheapest
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0F766E]" /> PaaS / Rec.
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" /> Reserved
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#64748B]" /> SaaS
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" /> On-Prem
              </span>
            </div>
          </div>

          <div className="h-[270px] w-full rounded-lg border border-line bg-canvas/50 p-2 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={coreRows} margin={{ top: 26, right: 12, bottom: 18, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={<CostXAxisTick />}
                  axisLine={{ stroke: '#E4E4E7' }}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  tickFormatter={formatINRCompact}
                  tick={{ fontSize: 10.5, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                />
                <Tooltip
                  cursor={{ fill: '#F4F4F5' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E4E4E7',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontFamily: 'JetBrains Mono',
                  }}
                  formatter={(value, _name, item) => {
                    const row = item?.payload;
                    const tag = row?.isCheapest ? ' · Cheapest' : row?.isRecommended ? ' · Recommended' : '';
                    return [`${formatINR(Number(value))}/mo${tag}`, 'Total'];
                  }}
                />
                <Bar dataKey="totalCost" radius={[5, 5, 0, 0]} maxBarSize={58} isAnimationActive={false}>
                  {coreRows.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.barColor}
                      stroke={entry.isRecommended && !entry.isCheapest ? '#0F766E' : 'none'}
                      strokeWidth={entry.isRecommended && !entry.isCheapest ? 2 : 0}
                    />
                  ))}
                  <LabelList
                    dataKey="totalLabel"
                    content={<CostValueLabel />}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 1B: Horizontal Stacked Cost Breakdown (Compute + Storage + Data Transfer) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-ink">Cost Breakdown (Compute · Storage · Transfer)</h3>
            <span className="text-[10.5px] font-mono text-ink-muted">
              Storage {formatINR(costs.sharedCosts.storageCost)} · Transfer {formatINR(costs.sharedCosts.transferCost)}
            </span>
          </div>

          <div className="h-[270px] w-full rounded-lg border border-line bg-canvas/50 p-2 pt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={breakdownData}
                layout="vertical"
                margin={{ top: 4, right: 16, bottom: 4, left: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={formatINRCompact}
                  tick={{ fontSize: 10, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#E4E4E7' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 10.5, fill: '#3F3F46', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={92}
                />
                <Tooltip
                  cursor={{ fill: '#F4F4F5' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E4E4E7',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontFamily: 'JetBrains Mono',
                  }}
                  formatter={(value, name) => [formatINR(Number(value)), name]}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                <Bar dataKey="Compute" stackId="cost" fill="#2563EB" isAnimationActive={false} />
                <Bar dataKey="Storage" stackId="cost" fill="#0F766E" isAnimationActive={false} />
                <Bar
                  dataKey="Data Transfer"
                  stackId="cost"
                  fill="#D97706"
                  radius={[0, 4, 4, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Expandable Exact Ledger Table + Small / Medium / Large Matrix */}
      <div className="border-t border-line bg-canvas/50 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setTableOpen((v) => !v)}
          aria-expanded={tableOpen}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-[#0F766E] transition-colors"
        >
          {tableOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {tableOpen ? 'Hide exact rupee table' : 'View exact cost table (all 5 options + Mixed Plan)'}
        </button>

        <button
          type="button"
          onClick={() => setVmOpen((v) => !v)}
          aria-expanded={vmOpen}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
        >
          {vmOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {vmOpen ? 'Hide VM size breakdown' : 'Small / Medium / Large VM sizes'}
        </button>
      </div>

      {tableOpen && (
        <div className="border-t border-line overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pl-5 pr-3 min-w-[240px]">Option</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Compute</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Storage</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Transfer</th>
                <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Total / mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {allLedgerRows.map((row) => (
                <tr
                  key={row.id}
                  className={
                    row.isCheapest
                      ? 'bg-[#F0FDF4]/60'
                      : row.isBonus
                        ? 'bg-subtle/35'
                        : 'hover:bg-subtle/25'
                  }
                >
                  <td className="py-3 pl-5 pr-3 align-top">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{row.label}</span>
                      {row.isCheapest && <span className="badge badge-ok text-[10px]">Cheapest</span>}
                      {row.isRecommended && <span className="badge badge-accent text-[10px]">Recommended</span>}
                      {row.isBonus && <span className="badge badge-neutral text-[10px]">Bonus mix</span>}
                    </div>
                    <div className="text-xs text-ink-secondary mt-0.5">{row.selectedVariant}</div>
                    <div className="text-[11px] text-ink-muted font-mono mt-0.5">{row.billingNote}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular text-[#1D4ED8] align-top whitespace-nowrap">
                    {formatINR(row.computeCost)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular text-[#0F766E] align-top whitespace-nowrap">
                    {formatINR(row.storageCost)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular text-[#B45309] align-top whitespace-nowrap">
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
      )}

      {vmOpen && (
        <div className="border-t border-line bg-canvas/70 px-5 py-4 space-y-2">
          <div className="text-xs font-semibold text-ink">
            IaaS VM Size Evaluation (₹0.04/req·s·hr base ratio — difference comes from rounding)
          </div>
          <div className="overflow-x-auto rounded-md border border-line bg-surface">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-line bg-subtle/50 text-ink-muted text-[11px]">
                  <th className="py-2 px-3 text-left font-medium">VM Size</th>
                  <th className="py-2 px-3 text-right font-medium">Rate</th>
                  <th className="py-2 px-3 text-right font-medium">70% Limit</th>
                  <th className="py-2 px-3 text-right font-medium">Peak</th>
                  <th className="py-2 px-3 text-right font-medium">Inst-Hrs/Day</th>
                  <th className="py-2 px-3 text-right font-medium">On-Demand</th>
                  <th className="py-2 px-3 text-right font-medium">Reserved</th>
                  <th className="py-2 px-3 text-right font-medium">Mixed Plan</th>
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
                    <td className="py-2 px-3 text-right font-semibold text-[#0F766E]">
                      {formatINR(sz.mixedPlan.totalCompute)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
