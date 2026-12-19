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
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { formatHourHuman } from '../lib/explanations.js';
import { formatINR, formatPct } from '../lib/format.js';

const SIM_OPTIONS = [
  { key: 'paas', label: 'Managed PaaS (150 req/s)' },
  { key: 'iaas-small', label: 'Small VM (100 req/s)' },
  { key: 'iaas-medium', label: 'Medium VM (200 req/s)' },
  { key: 'iaas-large', label: 'Large VM (400 req/s)' },
];

export default function ElasticityPanel({ elasticity, systemParameters }) {
  const [selectedKey, setSelectedKey] = useState(elasticity.defaultKey);
  const [showFormula, setShowFormula] = useState(false);

  useEffect(() => {
    setSelectedKey(elasticity.defaultKey);
  }, [elasticity.defaultKey]);

  const sim = elasticity.byOption[selectedKey] || elasticity.primary;

  const chartData = sim.hourly.map((row) => ({
    ...row,
    humanHour: formatHourHuman(row.hour),
    breachMarker: row.isSlaBreach ? row.actualInstances : null,
  }));

  return (
    <section className="panel overflow-hidden" aria-label="How servers scale through the day">
      <div className="panel-header flex-wrap">
        <div className="space-y-0.5 max-w-xl">
          <h2 className="text-base font-semibold text-ink">
            How your servers scale through the day
          </h2>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Running enough servers for your busiest hour all day wastes money during quiet hours. Scaling automatically saves money, but new servers take <strong>1 hour to start up</strong> — so sudden jumps can leave you temporarily short.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SIM_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedKey(opt.key)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                selectedKey === opt.key
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {opt.label}
              {opt.key === elasticity.defaultKey ? ' (default)' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Plain-English KPI summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-line border-b border-line bg-canvas/50">
        <div className="p-4">
          <div className="text-[11px] text-ink-muted">Idle waste if buying for peak</div>
          <div className="text-xl font-semibold font-mono tabular text-ink mt-1">
            {formatPct(sim.overProvisioningWastePct)}
          </div>
          <div className="text-[11px] text-ink-muted mt-0.5">
            {sim.wastedDailyInstanceHours} of {sim.fixedPeakDailyInstanceHours} server-hours sit unused
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-ink-muted">Monthly savings from scaling</div>
          <div className="text-xl font-semibold font-mono tabular text-ok mt-1">
            {formatINR(sim.moneySavedByScaling)}
          </div>
          <div className="text-[11px] text-ink-muted mt-0.5">
            Compared to {formatINR(sim.fixedPeakMonthlyCompute)}/mo fixed peak
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-ink-muted">Servers needed at busiest hour</div>
          <div className="text-xl font-semibold font-mono tabular text-ink mt-1">
            {sim.peakInstances} <span className="text-xs font-normal text-ink-muted">servers</span>
          </div>
          <div className="text-[11px] text-ink-muted mt-0.5">
            Each safely handles {sim.effectiveCapacityPerInstanceRps} req/s (70% load)
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] text-ink-muted">Shortfall hours (SLA breaches)</div>
          <div
            className={`text-xl font-semibold font-mono tabular mt-1 ${
              sim.slaBreachCount > 0 ? 'text-breach' : 'text-ok'
            }`}
          >
            {sim.slaBreachCount} <span className="text-xs font-normal text-ink-muted">of 24 hrs</span>
          </div>
          <div className="text-[11px] text-ink-muted mt-0.5">
            {sim.slaBreachCount > 0
              ? 'Traffic jumped during 1-hr startup'
              : 'Demand rose gently enough to keep up'}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="p-5">
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 12, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis
                dataKey="humanHour"
                tick={{ fontSize: 10, fill: '#52525B' }}
                axisLine={{ stroke: '#E4E4E7' }}
                tickLine={false}
                interval={2}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={38}
                label={{
                  value: 'Servers',
                  angle: -90,
                  position: 'insideLeft',
                  offset: 10,
                  style: { fontSize: 10.5, fill: '#71717A' },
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
                  if (name === 'Temporary shortfall') {
                    const row = props?.payload;
                    return row
                      ? [`${value} running / ${row.requiredInstances} needed (−${row.shortfallInstances})`, name]
                      : [`${value} running`, name];
                  }
                  return [`${value} server${Number(value) === 1 ? '' : 's'}`, name];
                }}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload;
                  return row
                    ? `${label}  ·  ${row.rps} req/s${row.isSlaBreach ? '  ·  Temporarily short' : ''}`
                    : label;
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Line
                type="stepAfter"
                dataKey="fixedPeakInstances"
                name="Fixed peak servers (all day)"
                stroke="#71717A"
                strokeWidth={1.5}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="requiredInstances"
                name="Servers needed for traffic"
                stroke="#0F766E"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="actualInstances"
                name="Servers actually running (1h delay)"
                stroke="#0369A1"
                strokeWidth={2}
                strokeDasharray="2 2"
                dot={false}
                isAnimationActive={false}
              />
              <Scatter
                dataKey="breachMarker"
                name="Temporary shortfall"
                fill="#DC2626"
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Collapsible formula for students & evaluators */}
      <div className="border-t border-line px-5 py-2.5 bg-canvas/40">
        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted hover:text-ink"
        >
          {showFormula ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {showFormula ? 'Hide technical formula' : 'Show technical formula used for this chart'}
        </button>
        {showFormula && (
          <p className="mt-2 font-mono text-[11px] text-ink-secondary">
            serversNeeded = max({systemParameters.minInstances}, ceil(rps ÷ ({sim.instanceCapacityRps} × {systemParameters.targetUtilisation}))) = max({systemParameters.minInstances}, ceil(rps ÷ {sim.effectiveCapacityPerInstanceRps})) · scale-up delay = {systemParameters.scaleUpDelayHours} hour.
          </p>
        )}
      </div>

      {/* Shortfall / SLA breach explanation table */}
      <div className="border-t border-line">
        <div className="px-5 py-3 bg-canvas flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            {sim.slaBreachCount > 0 ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 text-breach" />
                <span>Hours where servers lagged behind traffic ({sim.slaBreachCount})</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-ok" />
                <span>No startup-delay shortfalls</span>
              </>
            )}
          </div>
          <span className="text-[11px] text-ink-muted">
            Happens whenever traffic jumps before newly added servers finish starting (1 hour)
          </span>
        </div>

        {sim.slaBreachCount === 0 ? (
          <div className="px-5 py-4 text-xs text-ink-secondary">
            Every hour of this 24-hour curve stays safely within the 70% server-load target using {sim.optionLabel}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-line bg-breach-subtle/40 text-breach text-[11px]">
                  <th className="py-2 pl-5 pr-3 text-left font-medium">Time</th>
                  <th className="py-2 px-3 text-right font-medium">Traffic</th>
                  <th className="py-2 px-3 text-right font-medium">Needed</th>
                  <th className="py-2 px-3 text-right font-medium">Running</th>
                  <th className="py-2 px-3 text-right font-medium">Short by</th>
                  <th className="py-2 pl-3 pr-5 text-left font-medium min-w-[240px]">What happened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sim.slaBreachHours.map((b) => (
                  <tr key={b.hour} className="hover:bg-breach-subtle/20">
                    <td className="py-2.5 pl-5 pr-3 font-medium text-breach whitespace-nowrap">
                      {formatHourHuman(b.hour)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular whitespace-nowrap">
                      {b.rps} req/s
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular">{b.requiredInstances}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular">{b.actualInstances}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular text-breach whitespace-nowrap">
                      −{b.shortfallInstances} ({b.deficitRps} req/s)
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-ink-secondary leading-snug">
                      {b.reason.replace(/\((\d{2}):00\)/g, (_, hh) => `(${formatHourHuman(Number(hh))})`)}
                    </td>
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
