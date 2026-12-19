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
    <section className="panel overflow-hidden" aria-label="Owning versus renting break-even analysis">
      <div className="panel-header flex-wrap">
        <div className="space-y-0.5 max-w-2xl">
          <h2 className="text-base font-semibold text-ink">
            When does buying your own server become cheaper than renting?
          </h2>
          <p className="text-xs text-ink-secondary leading-relaxed">
            {breakEven.summary}
          </p>
        </div>

        <div className="text-xs font-mono shrink-0">
          {breakEven.breaksEvenWithinHorizon ? (
            <span className="badge badge-ok">
              Break-even: Month {breakEven.breakEvenMonth}
            </span>
          ) : (
            <span className="badge badge-neutral">
              {breakEven.theoreticalBreakEvenMonth
                ? `Est. Month ${breakEven.theoreticalBreakEvenMonth}`
                : 'Cloud stays cheaper'}
            </span>
          )}
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-md border border-line bg-canvas p-3.5">
            <div className="text-ink-muted">
              One-time hardware purchase ({breakEven.onPremiseServers} server{breakEven.onPremiseServers > 1 ? 's' : ''})
            </div>
            <div className="font-mono font-semibold tabular text-ink text-sm mt-0.5">
              {formatINR(breakEven.onPremiseUpfrontCapex)}
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5">Paid upfront on day 1</div>
          </div>
          <div className="rounded-md border border-line bg-canvas p-3.5">
            <div className="text-ink-muted">Monthly running cost (owned)</div>
            <div className="font-mono font-semibold tabular text-ink text-sm mt-0.5">
              {formatINR(breakEven.onPremiseMonthlyRunning)}/mo
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5">Electricity, upkeep, storage & transfer</div>
          </div>
          <div className="rounded-md border border-line bg-canvas p-3.5">
            <div className="text-ink-muted">Lowest cloud rent ({breakEven.comparedCloudOptionLabel})</div>
            <div className="font-mono font-semibold tabular text-accent text-sm mt-0.5">
              {formatINR(breakEven.comparedCloudMonthlyTotal)}/mo
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5">
              {breakEven.monthlyOperatingAdvantage > 0
                ? `Owning saves ${formatINR(breakEven.monthlyOperatingAdvantage)}/mo after purchase`
                : 'Cloud stays cheaper every month'}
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
                labelFormatter={(label) => `Total spent by ${label.replace('M', 'Month ')}`}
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
                name="Buying servers (purchase + running)"
                stroke="#18181B"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="cloudCumulative"
                name={`Renting cheapest cloud (${breakEven.comparedCloudOptionLabel})`}
                stroke="#0F766E"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              {breakEven.comparedCloudOptionId !== 'on-demand-iaas' && (
                <Line
                  type="monotone"
                  dataKey="onDemandCumulative"
                  name="Renting On-Demand IaaS"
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
