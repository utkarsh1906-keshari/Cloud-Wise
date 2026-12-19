import { useEffect, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
} from 'lucide-react';
import { formatHourHuman } from '../lib/explanations.js';
import { formatINR, formatNumber, formatPct } from '../lib/format.js';

const SIM_OPTIONS = [
  { key: 'paas', label: 'PaaS (150 req/s)' },
  { key: 'iaas-small', label: 'Small (100 req/s)' },
  { key: 'iaas-medium', label: 'Medium (200 req/s)' },
  { key: 'iaas-large', label: 'Large (400 req/s)' },
];

export default function ElasticityPanel({ elasticity, systemParameters }) {
  const [selectedKey, setSelectedKey] = useState(elasticity.defaultKey);
  const [activeHour, setActiveHour] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [showFormula, setShowFormula] = useState(false);

  const sim = elasticity.byOption[selectedKey] || elasticity.primary;

  useEffect(() => {
    setSelectedKey(elasticity.defaultKey);
  }, [elasticity.defaultKey]);

  // Default timeline scrubber to first breach hour (or peak hour) so users immediately see something interesting
  useEffect(() => {
    setIsPlaying(false);
    if (sim.slaBreachHours.length > 0) {
      setActiveHour(sim.slaBreachHours[0].hour);
    } else {
      const peakRow = [...sim.hourly].sort((a, b) => b.rps - a.rps)[0];
      setActiveHour(peakRow ? peakRow.hour : 0);
    }
  }, [selectedKey, sim]);

  // Simple deterministic playback stepping through real hourly backend output
  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => {
      setActiveHour((prev) => {
        if (prev >= 23) {
          setIsPlaying(false);
          return 23;
        }
        return prev + 1;
      });
    }, 850);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const chartData = sim.hourly.map((row, idx) => {
    const prevReq = idx > 0 ? sim.hourly[idx - 1].requiredInstances : row.requiredInstances;
    const scaleEvent =
      row.requiredInstances > prevReq
        ? 'up'
        : row.requiredInstances < prevReq
          ? 'down'
          : 'steady';

    return {
      ...row,
      humanHour: formatHourHuman(row.hour),
      scaleEvent,
      scaleUpMarker: scaleEvent === 'up' ? row.requiredInstances : null,
      breachMarker: row.isSlaBreach ? row.actualInstances : null,
    };
  });

  const currentRow = chartData[activeHour] || chartData[0];
  const rackCap = Math.min(sim.peakInstances, 16);
  const overflowCount = Math.max(0, sim.peakInstances - rackCap);

  const togglePlay = () => {
    if (!isPlaying && activeHour >= 23) {
      setActiveHour(0);
    }
    setIsPlaying((v) => !v);
  };

  const jumpToNextBreach = () => {
    setIsPlaying(false);
    if (sim.slaBreachHours.length === 0) return;
    const hours = sim.slaBreachHours.map((b) => b.hour);
    const next = hours.find((h) => h > activeHour);
    setActiveHour(next !== undefined ? next : hours[0]);
  };

  const instanceMax = Math.max(sim.peakInstances + 1, 2);
  const instanceTicks =
    instanceMax <= 10
      ? Array.from({ length: instanceMax + 1 }, (_, i) => i)
      : undefined;

  return (
    <section className="panel overflow-hidden" aria-label="Auto-scaling visualization">
      {/* Header */}
      <div className="panel-header flex-wrap">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-ink">
            Auto-Scaling Visualization (Traffic vs Running Instances)
          </h2>
          <p className="text-xs text-ink-secondary">
            New instances take <strong className="text-[#D97706]">{systemParameters.scaleUpDelayHours} hour</strong> to start — blue shows traffic, teal shows running instances, red marks SLA breaches.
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
                  ? 'border-[#0F766E] bg-[#0F766E] text-white'
                  : 'border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-line border-b border-line bg-canvas/50">
        <div className="p-3.5">
          <div className="text-[11px] text-ink-muted">Idle waste (fixed peak)</div>
          <div className="text-lg font-semibold font-mono tabular text-ink mt-0.5">
            {formatPct(sim.overProvisioningWastePct)}
          </div>
          <div className="text-[11px] text-ink-muted">{sim.wastedDailyInstanceHours} idle inst-hrs/day</div>
        </div>
        <div className="p-3.5">
          <div className="text-[11px] text-ink-muted">Saved by scaling</div>
          <div className="text-lg font-semibold font-mono tabular text-[#15803D] mt-0.5">
            {formatINR(sim.moneySavedByScaling)}/mo
          </div>
          <div className="text-[11px] text-ink-muted">vs {formatINR(sim.fixedPeakMonthlyCompute)}/mo fixed</div>
        </div>
        <div className="p-3.5">
          <div className="text-[11px] text-ink-muted">Scale-up delay</div>
          <div className="text-lg font-semibold font-mono tabular text-[#D97706] mt-0.5">
            {systemParameters.scaleUpDelayHours} hr
          </div>
          <div className="text-[11px] text-ink-muted">Min {systemParameters.minInstances} · Peak {sim.peakInstances} inst</div>
        </div>
        <div className="p-3.5">
          <div className="text-[11px] text-ink-muted">SLA breaches</div>
          <div
            className={`text-lg font-semibold font-mono tabular mt-0.5 ${
              sim.slaBreachCount > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'
            }`}
          >
            {sim.slaBreachCount} / 24 hrs
          </div>
          <div className="text-[11px] text-ink-muted">
            {sim.slaBreachCount > 0 ? 'Under-capacity during spikes' : 'All hours met 70% target'}
          </div>
        </div>
      </div>

      {/* Dual-Axis Interactive Chart */}
      <div className="p-5 pb-3">
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 12, bottom: 4, left: 2 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis
                dataKey="humanHour"
                tick={{ fontSize: 10, fill: '#52525B' }}
                axisLine={{ stroke: '#E4E4E7' }}
                tickLine={false}
                interval={3}
              />
              <YAxis
                yAxisId="traffic"
                orientation="left"
                allowDecimals={false}
                tick={{ fontSize: 10.5, fill: '#2563EB', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={46}
                label={{
                  value: 'req/s',
                  angle: -90,
                  position: 'insideLeft',
                  offset: 6,
                  style: { fontSize: 10, fill: '#2563EB' },
                }}
              />
              <YAxis
                yAxisId="instances"
                orientation="right"
                allowDecimals={false}
                domain={[0, instanceMax]}
                ticks={instanceTicks}
                tick={{ fontSize: 10.5, fill: '#0F766E', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={42}
                label={{
                  value: 'Instances',
                  angle: 90,
                  position: 'insideRight',
                  offset: 6,
                  style: { fontSize: 10, fill: '#0F766E' },
                }}
              />
              <ReferenceLine
                yAxisId="instances"
                x={currentRow.humanHour}
                stroke="#18181B"
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E4E4E7',
                  borderRadius: '6px',
                  fontSize: '11.5px',
                  fontFamily: 'JetBrains Mono',
                }}
                formatter={(value, name, item) => {
                  if (value === null || value === undefined) return ['—', name];
                  if (name === 'Traffic (req/s)') return [`${formatNumber(Number(value))} req/s`, name];
                  if (name === 'SLA Breach') {
                    const row = item?.payload;
                    return [`${value} running / ${row?.requiredInstances} needed`, name];
                  }
                  return [`${value} inst`, name];
                }}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload;
                  const ev =
                    row?.scaleEvent === 'up'
                      ? ' · Scale up'
                      : row?.scaleEvent === 'down'
                        ? ' · Scale down'
                        : '';
                  return `${label}${ev}${row?.isSlaBreach ? ' · SLA BREACH' : ''}`;
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Area
                yAxisId="traffic"
                type="monotone"
                dataKey="rps"
                name="Traffic (req/s)"
                stroke="#2563EB"
                strokeWidth={1.8}
                fill="#EFF6FF"
                fillOpacity={0.75}
                isAnimationActive={false}
              />
              <Line
                yAxisId="instances"
                type="stepAfter"
                dataKey="fixedPeakInstances"
                name="Fixed Peak"
                stroke="#71717A"
                strokeWidth={1.3}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="instances"
                type="stepAfter"
                dataKey="requiredInstances"
                name="Required Instances"
                stroke="#D97706"
                strokeWidth={2}
                strokeDasharray="3 2"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="instances"
                type="stepAfter"
                dataKey="actualInstances"
                name="Running Instances (1h delay)"
                stroke="#0F766E"
                strokeWidth={2.4}
                dot={false}
                isAnimationActive={false}
              />
              <Scatter
                yAxisId="instances"
                dataKey="breachMarker"
                name="SLA Breach"
                fill="#DC2626"
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interactive Hour-by-Hour Timeline Scrubber + Server Rack Visual */}
      <div className="mx-5 mb-5 rounded-lg border border-line bg-canvas/70 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-1.5 rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 transition-colors"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pause' : 'Play 24h'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveHour((h) => Math.max(0, h - 1));
              }}
              className="rounded-md border border-line bg-surface p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink"
              aria-label="Previous hour"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveHour((h) => Math.min(23, h + 1));
              }}
              className="rounded-md border border-line bg-surface p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink"
              aria-label="Next hour"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            {sim.slaBreachCount > 0 && (
              <button
                type="button"
                onClick={jumpToNextBreach}
                className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-[11px] font-medium text-[#DC2626] hover:bg-red-100 transition-colors"
              >
                {sim.slaBreachCount > 1 ? 'Next breach' : 'Jump to breach'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="font-semibold text-ink">{currentRow.humanHour}</span>
            <span className="text-[#1D4ED8]">{formatNumber(currentRow.rps)} req/s</span>
            {currentRow.scaleEvent === 'up' && (
              <span className="inline-flex items-center gap-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] px-1.5 py-0.5 text-[10.5px] font-sans font-semibold text-[#B45309]">
                <ArrowUp className="h-3 w-3" /> Scale up
              </span>
            )}
            {currentRow.scaleEvent === 'down' && (
              <span className="inline-flex items-center gap-0.5 rounded bg-[#F0FDF4] border border-[#BBF7D0] px-1.5 py-0.5 text-[10.5px] font-sans font-semibold text-[#15803D]">
                <ArrowDown className="h-3 w-3" /> Scale down
              </span>
            )}
            {currentRow.isSlaBreach ? (
              <span className="inline-flex items-center gap-1 rounded bg-[#FEF2F2] border border-[#FECACA] px-1.5 py-0.5 text-[10.5px] font-sans font-semibold text-[#DC2626]">
                <AlertTriangle className="h-3 w-3" /> Short {currentRow.shortfallInstances}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded bg-[#F0FDF4] border border-[#BBF7D0] px-1.5 py-0.5 text-[10.5px] font-sans font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3 w-3" /> Healthy
              </span>
            )}
          </div>
        </div>

        {/* Hour scrubber */}
        <input
          type="range"
          min="0"
          max="23"
          step="1"
          value={activeHour}
          aria-label="Inspect hour of day"
          onChange={(e) => {
            setIsPlaying(false);
            setActiveHour(Number(e.target.value));
          }}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-zinc-200 accent-[#0F766E]"
        />

        {/* Visual Server Rack Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5" aria-label={`At ${currentRow.humanHour}: ${currentRow.actualInstances} running, ${currentRow.shortfallInstances} booting delay shortfall, ${currentRow.wastedVsPeakInstances} idle if fixed peak`}>
            {Array.from({ length: rackCap }).map((_, idx) => {
              let cls = 'bg-zinc-100 border-zinc-300 border-dashed';
              let title = 'Idle if bought at fixed peak';
              if (idx < currentRow.actualInstances) {
                cls = 'bg-[#0F766E] border-[#0F766E]';
                title = 'Running & serving traffic';
              } else if (idx < currentRow.requiredInstances) {
                cls = 'bg-[#FEF2F2] border-[#DC2626] border-dashed';
                title = 'Shortfall — waiting 1h to start';
              }
              return (
                <span
                  key={idx}
                  title={title}
                  className={`h-7 w-5 rounded border-2 transition-colors ${cls}`}
                />
              );
            })}
            {overflowCount > 0 && (
              <span className="text-[11px] font-mono text-ink-muted pl-1">+{overflowCount} more</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-2.5 rounded-sm bg-[#0F766E]" /> Running ({currentRow.actualInstances})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-2.5 rounded-sm border-2 border-dashed border-[#DC2626] bg-[#FEF2F2]" /> Booting / short ({currentRow.shortfallInstances})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-2.5 rounded-sm border border-dashed border-zinc-400 bg-zinc-100" /> Peak idle ({currentRow.wastedVsPeakInstances})
            </span>
          </div>
        </div>
      </div>

      {/* Expandable Breach Ledger & Technical Formula */}
      <div className="border-t border-line bg-canvas/50 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          aria-expanded={showTable}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-[#0F766E] transition-colors"
        >
          {showTable ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {sim.slaBreachCount > 0
            ? `${showTable ? 'Hide' : 'Show'} SLA breach hours (${sim.slaBreachCount})`
            : `${showTable ? 'Hide' : 'Show'} SLA status (0 breaches)`}
        </button>

        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          aria-expanded={showFormula}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
        >
          {showFormula ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          Technical formula
        </button>
      </div>

      {showFormula && (
        <div className="border-t border-line px-5 py-3 bg-canvas font-mono text-[11px] text-ink-secondary">
          required(h) = max({systemParameters.minInstances}, ceil(rps ÷ ({sim.instanceCapacityRps} × {systemParameters.targetUtilisation}))) = max({systemParameters.minInstances}, ceil(rps ÷ {sim.effectiveCapacityPerInstanceRps})) · scale-up delay = {systemParameters.scaleUpDelayHours} hr
        </div>
      )}

      {showTable && (
        <div className="border-t border-line">
          {sim.slaBreachCount === 0 ? (
            <div className="px-5 py-4 text-xs text-ink-secondary">
              Every hour stays safely within the 70% utilisation target using {sim.optionLabel}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line bg-[#FEF2F2]/60 text-[#DC2626] text-[11px]">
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
                    <tr key={b.hour} className="hover:bg-[#FEF2F2]/30">
                      <td className="py-2.5 pl-5 pr-3 font-medium text-[#DC2626] whitespace-nowrap">
                        {formatHourHuman(b.hour)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular whitespace-nowrap">
                        {b.rps} req/s
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular">{b.requiredInstances}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular">{b.actualInstances}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular text-[#DC2626] whitespace-nowrap">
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
      )}
    </section>
  );
}
