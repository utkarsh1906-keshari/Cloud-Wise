import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Info, Loader2 } from 'lucide-react';
import { TRAFFIC_PATTERNS, formatHourHuman } from '../lib/explanations.js';
import { formatNumber } from '../lib/format.js';

const INTENSITY_PRESETS = [
  { id: 'light', label: 'Light (~50 req/s peak)', targetPeak: 50 },
  { id: 'moderate', label: 'Moderate (~200 req/s peak)', targetPeak: 200 },
  { id: 'heavy', label: 'Heavy (~350 req/s peak)', targetPeak: 350 },
];

export default function TrafficStep({
  hourlyRps,
  activePatternId,
  onSelectPattern,
  onChangeCurve,
  onBack,
  onEvaluate,
  isSubmitting,
  error,
}) {
  const [advancedOpen, setAdvancedOpen] = useState(
    activePatternId === 'custom' || Boolean(error)
  );

  useEffect(() => {
    if (activePatternId === 'custom' || error) {
      setAdvancedOpen(true);
    }
  }, [activePatternId, error]);

  const numericCurve = hourlyRps.map((v) =>
    Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0
  );
  const total = numericCurve.reduce((sum, v) => sum + v, 0);
  const avg = total / 24;
  let peak = -1;
  let peakHour = 0;
  let min = Infinity;
  let minHour = 0;
  numericCurve.forEach((v, h) => {
    if (v > peak) {
      peak = v;
      peakHour = h;
    }
    if (v < min) {
      min = v;
      minHour = h;
    }
  });
  const ratio = avg > 0 ? peak / avg : 1;

  const chartData = numericCurve.map((rps, hour) => ({
    hour,
    shortLabel: formatHourHuman(hour),
    rps,
  }));

  const handleHourChange = (hour, raw) => {
    const next = [...hourlyRps];
    if (raw === '') {
      next[hour] = '';
    } else {
      const parsed = Number(raw);
      next[hour] = Number.isNaN(parsed) ? raw : parsed;
    }
    onChangeCurve(next, 'custom');
  };

  const scaleToPeak = (targetPeak) => {
    if (peak <= 0) {
      onChangeCurve(Array.from({ length: 24 }, () => targetPeak), 'custom');
      return;
    }
    const factor = targetPeak / peak;
    const next = numericCurve.map((v) => Math.min(100000, Math.round(v * factor)));
    onChangeCurve(next, activePatternId);
  };

  const multiplyCurve = (factor) => {
    const next = numericCurve.map((v) => Math.min(100000, Math.round(v * factor)));
    onChangeCurve(next, activePatternId);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onEvaluate();
      }}
      className="space-y-6"
      noValidate
    >
      {/* Pattern selector */}
      <section className="panel p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            How does the number of users change throughout the day?
          </h2>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Your daily traffic shape determines whether it is cheaper to rent flexible servers that scale up and down or reserve fixed servers all month.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TRAFFIC_PATTERNS.map((pattern) => {
            const selected = pattern.id === activePatternId;
            return (
              <button
                key={pattern.id}
                type="button"
                onClick={() => onSelectPattern(pattern)}
                className={`rounded-md border p-3.5 text-left transition-colors ${
                  selected
                    ? 'border-accent bg-accent-subtle/60 ring-1 ring-accent/25'
                    : 'border-line bg-surface hover:border-line-strong hover:bg-canvas'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{pattern.label}</span>
                  {selected && (
                    <span className="h-2 w-2 rounded-full bg-accent shrink-0" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                  {pattern.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Plain-language explainer for req/s */}
        <div className="rounded-md border border-line bg-canvas px-4 py-3 flex items-start gap-2.5 text-xs text-ink-secondary leading-relaxed">
          <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" />
          <div>
            <strong className="text-ink">What are requests per second?</strong>{' '}
            One request per second means one page load, button click, or app action reaching your servers each second. Small internal tools usually see 5–50 requests/sec; busy campus or delivery apps can jump above 300 requests/sec during rushes.
          </div>
        </div>
      </section>

      {/* Visual traffic preview + simple scaling controls */}
      <section className="panel overflow-hidden">
        <div className="panel-header flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-ink">Expected traffic across 24 hours</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Hover over any bar to check expected activity at that hour.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {INTENSITY_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scaleToPeak(item.targetPeak)}
                className="rounded-md border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => multiplyCurve(0.5)}
              className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-mono text-ink-secondary hover:bg-subtle hover:text-ink"
              title="Halve traffic for every hour"
            >
              ×0.5
            </button>
            <button
              type="button"
              onClick={() => multiplyCurve(1.5)}
              className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-mono text-ink-secondary hover:bg-subtle hover:text-ink"
              title="Increase traffic by 50% for every hour"
            >
              ×1.5
            </button>
          </div>
        </div>

        {/* Plain-English summary stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-line border-b border-line bg-canvas/50">
          <div className="p-3.5">
            <div className="text-[11px] text-ink-muted">Highest expected traffic</div>
            <div className="text-base font-semibold font-mono tabular text-ink mt-0.5">
              {formatNumber(peak)} <span className="text-xs font-normal text-ink-muted">req/s</span>
            </div>
            <div className="text-[11px] text-ink-muted">Around {formatHourHuman(peakHour)}</div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] text-ink-muted">Daily average</div>
            <div className="text-base font-semibold font-mono tabular text-ink mt-0.5">
              {formatNumber(Math.round(avg))} <span className="text-xs font-normal text-ink-muted">req/s</span>
            </div>
            <div className="text-[11px] text-ink-muted">Typical hour</div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] text-ink-muted">Quietest hour</div>
            <div className="text-base font-semibold font-mono tabular text-ink mt-0.5">
              {formatNumber(min)} <span className="text-xs font-normal text-ink-muted">req/s</span>
            </div>
            <div className="text-[11px] text-ink-muted">Around {formatHourHuman(minHour)}</div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] text-ink-muted">Peak vs average</div>
            <div className="text-base font-semibold font-mono tabular text-ink mt-0.5">
              {ratio.toFixed(1)}×
            </div>
            <div className="text-[11px] text-ink-muted">
              {ratio >= 1.8 ? 'High daily swing' : 'Fairly steady'}
            </div>
          </div>
        </div>

        {/* Readable bar chart */}
        <div className="p-5">
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 6 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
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
                    value: 'req / sec',
                    angle: -90,
                    position: 'insideLeft',
                    offset: 4,
                    style: { fontSize: 10.5, fill: '#71717A' },
                  }}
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
                  formatter={(value) => [`${formatNumber(Number(value))} requests/sec`, 'Expected traffic']}
                  labelFormatter={(label) => `At ${label}`}
                />
                <Bar dataKey="rps" fill="#0F766E" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Collapsible Advanced Settings for manual 24-hour edits */}
        <div className="border-t border-line">
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            aria-expanded={advancedOpen}
            className="w-full px-5 py-3 flex items-center justify-between text-left text-xs font-medium text-ink-secondary hover:bg-subtle/50 transition-colors"
          >
            <span>
              Advanced Settings — Edit all 24 hourly values manually
            </span>
            {advancedOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" />
            )}
          </button>

          {advancedOpen && (
            <div className="border-t border-line bg-canvas/60 p-5 space-y-3">
              <p className="text-xs text-ink-secondary">
                Enter expected requests per second (between 0 and 1,00,000) for each hour from midnight (12 AM) to 11 PM.
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {hourlyRps.map((val, hour) => {
                  const bad =
                    val === '' ||
                    !Number.isFinite(Number(val)) ||
                    Number(val) < 0 ||
                    Number(val) > 100000;
                  return (
                    <label key={hour} className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-ink-secondary">
                        {formatHourHuman(hour)}
                      </span>
                      <input
                        id={`rps-hour-${hour}`}
                        name={`hourlyRps_${hour}`}
                        type="number"
                        min="0"
                        max="100000"
                        step="1"
                        value={val}
                        aria-invalid={bad}
                        aria-label={`Expected traffic at ${formatHourHuman(hour)} in requests per second`}
                        onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => handleHourChange(hour, e.target.value)}
                        className={`w-full rounded-md border px-2.5 py-1.5 text-xs font-mono tabular bg-surface focus:outline-none focus:ring-2 ${
                          bad
                            ? 'border-breach focus:border-breach focus:ring-breach/15'
                            : 'border-line focus:border-accent focus:ring-accent/15'
                        }`}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {error && (
        <p className="rounded-md border border-breach-border bg-breach-subtle px-4 py-2.5 text-xs text-breach font-medium">
          {error}
        </p>
      )}

      {/* Step 2 Navigation & Primary Submit */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <button type="button" onClick={onBack} className="btn-secondary py-2.5 px-4">
          <ArrowLeft className="h-4 w-4" />
          Back to app details
        </button>

        <button type="submit" disabled={isSubmitting} className="btn-accent py-2.5 px-5">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calculating your recommendation…
            </>
          ) : (
            <>
              See my recommendation & costs
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
