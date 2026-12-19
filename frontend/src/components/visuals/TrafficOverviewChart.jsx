import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatHourHuman } from '../../lib/explanations.js';
import { formatNumber } from '../../lib/format.js';

function classifyTraffic(rps, avgRps, peakRps) {
  if (peakRps > 0 && rps >= peakRps * 0.85) return 'Peak';
  if (avgRps > 0 && rps < avgRps * 0.5) return 'Low';
  return 'Normal';
}

const TIER_COLOR = {
  Low: '#71717A',
  Normal: '#2563EB',
  Peak: '#D97706',
};

function TrafficDot(props) {
  const { cx, cy, payload } = props;
  if (cx === undefined || cy === undefined || !payload) return null;
  const fill = TIER_COLOR[payload.tier] || '#2563EB';
  const r = payload.tier === 'Peak' ? 4.5 : 3;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill={fill}
      stroke="#FFFFFF"
      strokeWidth={1.5}
    />
  );
}

/**
 * Interactive 24-hour Traffic & Workload area chart using real workload.hourlyRps
 * and trafficStats from the backend. Visually marks Low, Normal, and Peak hours.
 */
export default function TrafficOverviewChart({ workload, trafficStats }) {
  const { avgRps, peakRps, peakHour, minRps, minHour } = trafficStats;

  const data = workload.hourlyRps.map((rps, hour) => {
    const tier = classifyTraffic(rps, avgRps, peakRps);
    const pctVsAvg = avgRps > 0 ? Math.round(((rps - avgRps) / avgRps) * 100) : 0;
    return {
      hour,
      label: formatHourHuman(hour),
      rps,
      tier,
      pctVsAvg,
    };
  });

  // Group consecutive Peak hours into subtle orange ReferenceArea bands
  const peakBands = [];
  let start = null;
  data.forEach((d, idx) => {
    if (d.tier === 'Peak' && start === null) {
      start = idx;
    } else if (d.tier !== 'Peak' && start !== null) {
      peakBands.push({ x1: data[start].label, x2: data[idx - 1].label });
      start = null;
    }
  });
  if (start !== null) {
    peakBands.push({ x1: data[start].label, x2: data[data.length - 1].label });
  }

  const peakCount = data.filter((d) => d.tier === 'Peak').length;

  return (
    <section className="panel overflow-hidden" aria-label="24-hour traffic and workload graph">
      <div className="panel-header flex-wrap">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-ink">24-Hour Traffic & Workload</h2>
          <p className="text-xs text-ink-secondary">
            Peak {formatNumber(peakRps)} req/s at {formatHourHuman(peakHour)} · {peakCount} peak hour{peakCount === 1 ? '' : 's'} highlighted
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#71717A]" aria-hidden="true" />
            Low
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
            Normal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" aria-hidden="true" />
            Peak (≥85% max)
          </span>
        </div>
      </div>

      <div className="p-5 pb-4">
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: 2 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              {peakBands.map((band, idx) => (
                <ReferenceArea
                  key={idx}
                  x1={band.x1}
                  x2={band.x2}
                  fill="#FDE68A"
                  fillOpacity={0.38}
                  ifOverflow="extendDomain"
                />
              ))}
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10.5, fill: '#52525B' }}
                axisLine={{ stroke: '#E4E4E7' }}
                tickLine={false}
                interval={2}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={48}
                label={{
                  value: 'req/s',
                  angle: -90,
                  position: 'insideLeft',
                  offset: 6,
                  style: { fontSize: 10.5, fill: '#71717A' },
                }}
              />
              <ReferenceLine
                y={avgRps}
                stroke="#52525B"
                strokeDasharray="4 4"
                label={{
                  value: `Avg ${Math.round(avgRps)}`,
                  position: 'insideBottomRight',
                  fill: '#52525B',
                  fontSize: 10,
                  fontFamily: 'JetBrains Mono',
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
                formatter={(value, _name, item) => {
                  const row = item?.payload;
                  const diffLabel =
                    row && avgRps > 0
                      ? ` (${row.pctVsAvg >= 0 ? '+' : ''}${row.pctVsAvg}% vs avg)`
                      : '';
                  return [`${formatNumber(Number(value))} req/s${diffLabel}`, row ? `${row.tier} traffic` : 'Traffic'];
                }}
                labelFormatter={(label) => `Time: ${label}`}
              />
              <Area
                type="monotone"
                dataKey="rps"
                stroke="#2563EB"
                strokeWidth={2}
                fill="#EFF6FF"
                fillOpacity={0.75}
                dot={<TrafficDot />}
                activeDot={{ r: 5.5, fill: '#1D4ED8', stroke: '#FFFFFF', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="rounded-md bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 text-[#B45309]">
            Peak: {formatNumber(peakRps)} req/s @ {formatHourHuman(peakHour)}
          </span>
          <span className="rounded-md bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 text-[#1D4ED8]">
            Avg: {formatNumber(Math.round(avgRps))} req/s
          </span>
          <span className="rounded-md bg-subtle border border-line px-2.5 py-1 text-ink-secondary">
            Low: {formatNumber(minRps)} req/s @ {formatHourHuman(minHour)}
          </span>
          <span className="rounded-md bg-surface border border-line px-2.5 py-1 text-ink-secondary">
            Swing: {trafficStats.peakToAverageRatio}× avg
          </span>
        </div>
      </div>
    </section>
  );
}
