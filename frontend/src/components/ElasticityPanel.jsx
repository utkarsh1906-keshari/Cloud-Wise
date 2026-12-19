import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatINR, formatPct } from '../lib/format.js';

const SIM_OPTIONS = [
  { key: 'paas', label: 'PaaS (150 req/s)' },
  { key: 'iaas-small', label: 'Small (100 req/s)' },
  { key: 'iaas-medium', label: 'Medium (200 req/s)' },
  { key: 'iaas-large', label: 'Large (400 req/s)' },
];

export default function ElasticityPanel({ elasticity, systemParameters }) {
  const [selectedKey, setSelectedKey] = useState(elasticity.defaultKey);

  useEffect(() => {
    setSelectedKey(elasticity.defaultKey);
  }, [elasticity.defaultKey]);

  const sim = elasticity.byOption[selectedKey] || elasticity.primary;

  const chartData = sim.hourly.map((row) => ({
    ...row,
    breachMarker: row.isSlaBreach ? row.actualInstances : null,
  }));

  return (
    <section className="panel overflow-hidden" aria-label="24-hour elasticity simulator">
      <div className="panel-header flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-ink">24-Hour Elasticity Simulator</h2>
          <p className="text-[11px] text-ink-muted mt-0.5 font-mono">
            ⌈rps ÷ ({sim.instanceCapacityRps} × {systemParameters.targetUtilisation})⌉ = ⌈rps ÷ {sim.effectiveCapacityPerInstanceRps}⌉ · min {systemParameters.minInstances} · {systemParameters.scaleUpDelayHours}h scale-up delay
          </p>
        </div>

        <div className="flex flex-wrap gap-1">
          {SIM_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedKey(opt.key)}
              className={`px-2 py-1 rounded-md text-xs font-medium border transition-colors ${
                selectedKey === opt.key
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {opt.label}
              {opt.key === elasticity.defaultKey ? ' •' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-line border-b border-line bg-canvas/50">
        <div className="p-4">
          <div className="text-[11px] text-ink-muted">Over-provisioning waste</div>
          <div className="text-xl font-semibold font-mono tabular text-ink mt-1">
            {formatPct(sim.overProvisioningWastePct)}
          </div>
          <div className="text-[11px] text-ink-muted font-mono mt-0.5">
            {sim.wastedDailyInstanceHours} of {sim.fixedPeakDailyInstanceHours} inst-hrs idle/day
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-ink-muted">Money saved by scaling</div>
          <div className="text-xl font-semibold font-mono tabular text-ok mt-1">
            {formatINR(sim.moneySavedByScaling)}
          </div>
          <div className="text-[11px] text-ink-muted font-mono mt-0.5">
            vs {formatINR(sim.fixedPeakMonthlyCompute)} fixed peak/mo
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-ink-muted">Fixed peak vs elastic</div>
          <div className="text-xl font-semibold font-mono tabular text-ink mt-1">
            {sim.peakInstances} <span className="text-xs font-normal text-ink-muted">peak inst</span>
          </div>
          <div className="text-[11px] text-ink-muted font-mono mt-0.5">
            {sim.requiredDailyInstanceHours} required inst-hrs/day
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-ink-muted">SLA breach hours</div>
          <div
            className={`text-xl font-semibold font-mono tabular mt-1 ${
              sim.slaBreachCount > 0 ? 'text-breach' : 'text-ok'
            }`}
          >
            {sim.slaBreachCount} <span className="text-xs font-normal text-ink-muted">hrs</span>
          </div>
          <div className="text-[11px] text-ink-muted mt-0.5">
            {sim.slaBreachCount > 0 ? 'Caused by 1-hr boot delay' : 'Zero lag breaches'}
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="p-5">
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 12, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis
                dataKey="hourLabel"
                tick={{ fontSize: 10, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: '#E4E4E7' }}
                tickLine={false}
                interval={1}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={38}
                label={{
                  value: 'Instances',
                  angle: -90,
                  position: 'insideLeft',
                  offset: 10,
                  style: { fontSize: 10, fill: '#71717A' },
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E4E4E7',
                  borderRadius: '6px',
                  fontSize: '11.5px',
                  fontFamily: 'JetBrains Mono',
                }}
                formatter={(value, name, props) => {
                  if (value === null || value === undefined) return ['—', name];
                  if (name === 'SLA Breach') {
                    const row = props?.payload;
                    return row
                      ? [`${value} active / ${row.requiredInstances} needed (−${row.shortfallInstances})`, name]
                      : [`${value} active`, name];
                  }
                  return [`${value} inst`, name];
                }}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload;
                  return row ? `${label}  ·  ${row.rps} req/s${row.isSlaBreach ? '  ·  SLA BREACH' : ''}` : label;
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Line
                type="stepAfter"
                dataKey="fixedPeakInstances"
                name="Fixed Peak"
                stroke="#71717A"
                strokeWidth={1.5}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="requiredInstances"
                name="Needed Instances"
                stroke="#0F766E"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="actualInstances"
                name="Actual Provisioned (1h delay)"
                stroke="#0369A1"
                strokeWidth={2}
                strokeDasharray="2 2"
                dot={false}
                isAnimationActive={false}
              />
              <Scatter
                dataKey="breachMarker"
                name="SLA Breach"
                fill="#DC2626"
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SLA Breach Ledger */}
      <div className="border-t border-line">
        <div className="px-5 py-3 bg-canvas flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            {sim.slaBreachCount > 0 ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 text-breach" />
                <span>SLA Breach Hours ({sim.slaBreachCount})</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-ok" />
                <span>No SLA Breach Hours</span>
              </>
            )}
          </div>
          <span className="text-[11px] text-ink-muted">
            Occurs whenever demand jumps above the previous hour’s active instances
          </span>
        </div>

        {sim.slaBreachCount === 0 ? (
          <div className="px-5 py-4 text-xs text-ink-secondary">
            Every hour in this 24-hour curve is served within the 70% target utilisation threshold using {sim.optionLabel}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-line bg-breach-subtle/40 text-breach text-[11px]">
                  <th className="py-2 pl-5 pr-3 text-left font-medium">Hour</th>
                  <th className="py-2 px-3 text-right font-medium">Traffic</th>
                  <th className="py-2 px-3 text-right font-medium">Needed</th>
                  <th className="py-2 px-3 text-right font-medium">Active</th>
                  <th className="py-2 px-3 text-right font-medium">Shortfall</th>
                  <th className="py-2 pl-3 pr-5 text-left font-medium">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sim.slaBreachHours.map((b) => (
                  <tr key={b.hour} className="hover:bg-breach-subtle/20">
                    <td className="py-2.5 pl-5 pr-3 font-mono font-semibold text-breach whitespace-nowrap">
                      {b.hourLabel}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular whitespace-nowrap">
                      {b.rps} req/s
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular">{b.requiredInstances}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular">{b.actualInstances}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular text-breach whitespace-nowrap">
                      −{b.shortfallInstances} inst ({b.deficitRps} req/s)
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-ink-secondary leading-snug">{b.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
