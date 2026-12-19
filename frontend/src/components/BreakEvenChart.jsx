import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR, formatINRCompact } from '../lib/format.js';

export default function BreakEvenChart({ breakEven }) {
  return (
    <section className="panel overflow-hidden" aria-label="On-premise break-even analysis">
      <div className="panel-header flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-ink">On-Premise vs Cloud Break-Even</h2>
            <span className="badge badge-neutral text-[10px]">Bonus</span>
          </div>
          <p className="text-[11px] text-ink-muted mt-0.5">{breakEven.summary}</p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          {breakEven.breaksEvenWithinHorizon ? (
            <span className="badge badge-ok">
              Break-even: Month {breakEven.breakEvenMonth}
            </span>
          ) : (
            <span className="badge badge-warn">
              {breakEven.theoreticalBreakEvenMonth
                ? `Est. Month ${breakEven.theoreticalBreakEvenMonth}`
                : 'No break-even'}
            </span>
          )}
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-md border border-line bg-canvas p-3">
            <div className="text-ink-muted">Upfront CapEx ({breakEven.onPremiseServers} server{breakEven.onPremiseServers > 1 ? 's' : ''})</div>
            <div className="font-mono font-semibold tabular text-ink text-sm mt-0.5">
              {formatINR(breakEven.onPremiseUpfrontCapex)}
            </div>
          </div>
          <div className="rounded-md border border-line bg-canvas p-3">
            <div className="text-ink-muted">On-Prem monthly running</div>
            <div className="font-mono font-semibold tabular text-ink text-sm mt-0.5">
              {formatINR(breakEven.onPremiseMonthlyRunning)}/mo
            </div>
            <div className="text-[10px] text-ink-muted mt-0.5">Power, upkeep, storage & transfer</div>
          </div>
          <div className="rounded-md border border-line bg-canvas p-3">
            <div className="text-ink-muted">{breakEven.comparedCloudOptionLabel}</div>
            <div className="font-mono font-semibold tabular text-accent text-sm mt-0.5">
              {formatINR(breakEven.comparedCloudMonthlyTotal)}/mo
            </div>
            <div className="text-[10px] text-ink-muted mt-0.5">
              {breakEven.monthlyOperatingAdvantage > 0
                ? `Saves ${formatINR(breakEven.monthlyOperatingAdvantage)}/mo after CapEx`
                : 'Cheaper every month than upkeep'}
            </div>
          </div>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={breakEven.series} margin={{ top: 8, right: 16, bottom: 4, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: '#E4E4E7' }}
                tickLine={false}
                interval={5}
              />
              <YAxis
                tickFormatter={formatINRCompact}
                tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={68}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E4E4E7',
                  borderRadius: '6px',
                  fontSize: '11.5px',
                  fontFamily: 'JetBrains Mono',
                }}
                formatter={(value, name) => [formatINR(Number(value)), name]}
                labelFormatter={(label) => `Cumulative spend at ${label}`}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              {breakEven.breakEvenMonth && (
                <ReferenceLine
                  x={`M${breakEven.breakEvenMonth}`}
                  stroke="#15803D"
                  strokeDasharray="4 4"
                  label={{
                    value: `Break-even M${breakEven.breakEvenMonth}`,
                    position: 'top',
                    fill: '#15803D',
                    fontSize: 10,
                  }}
                />
              )}
              {breakEven.onDemandBreakEvenMonth &&
                breakEven.onDemandBreakEvenMonth !== breakEven.breakEvenMonth && (
                  <ReferenceLine
                    x={`M${breakEven.onDemandBreakEvenMonth}`}
                    stroke="#B45309"
                    strokeDasharray="3 3"
                    label={{
                      value: `vs On-Demand M${breakEven.onDemandBreakEvenMonth}`,
                      position: 'insideTopRight',
                      fill: '#B45309',
                      fontSize: 10,
                    }}
                  />
                )}
              <Line
                type="monotone"
                dataKey="onPremCumulative"
                name="On-Premise (CapEx + Running)"
                stroke="#18181B"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="cloudCumulative"
                name={`Cheapest Cloud (${breakEven.comparedCloudOptionLabel})`}
                stroke="#0F766E"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              {breakEven.comparedCloudOptionId !== 'on-demand-iaas' && (
                <Line
                  type="monotone"
                  dataKey="onDemandCumulative"
                  name="On-Demand IaaS"
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                  isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
