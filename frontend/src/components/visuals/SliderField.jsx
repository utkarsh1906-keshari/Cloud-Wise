import InfoTip from './InfoTip.jsx';

/**
 * Piecewise slider mapping: lets users drag smoothly across small values
 * (like 10–50 users) AND large values (like 500–5,000) without losing precision.
 * Manual <input type="number"> always accepts the full backend range.
 */
function valueToSliderPos(value, stops) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= stops[0]) return 0;
  const last = stops[stops.length - 1];
  if (num >= last) return 100;

  for (let i = 0; i < stops.length - 1; i += 1) {
    const a = stops[i];
    const b = stops[i + 1];
    if (num >= a && num <= b) {
      const segStart = (i / (stops.length - 1)) * 100;
      const segWidth = 100 / (stops.length - 1);
      const t = (num - a) / (b - a);
      return segStart + t * segWidth;
    }
  }
  return 0;
}

function sliderPosToValue(pos, stops) {
  const clamped = Math.max(0, Math.min(100, pos));
  const segments = stops.length - 1;
  const scaled = (clamped / 100) * segments;
  const idx = Math.min(segments - 1, Math.floor(scaled));
  const t = scaled - idx;
  const raw = stops[idx] + t * (stops[idx + 1] - stops[idx]);
  if (raw <= 25) return Math.round(raw);
  if (raw <= 200) return Math.round(raw / 5) * 5;
  if (raw <= 1000) return Math.round(raw / 10) * 10;
  return Math.round(raw / 50) * 50;
}

export default function SliderField({
  id,
  name,
  icon: Icon,
  label,
  unit,
  rateChip,
  tip,
  value,
  min = 0,
  stops,
  error,
  onChange,
}) {
  const sliderPos = valueToSliderPos(value, stops);
  const displayNum = value === '' ? '—' : Number(value).toLocaleString('en-IN');

  const handleNumberChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange('');
      return;
    }
    const parsed = Number(raw);
    onChange(Number.isNaN(parsed) ? raw : parsed);
  };

  const handleSliderChange = (e) => {
    const nextVal = sliderPosToValue(Number(e.target.value), stops);
    onChange(Math.max(min, nextVal));
  };

  return (
    <div
      className={`rounded-lg border p-4 sm:p-5 bg-surface space-y-3.5 transition-colors ${
        error ? 'border-breach' : 'border-line'
      }`}
    >
      {/* Top row: Icon + single-line label + external InfoTip, rate chip cleanly underneath */}
      <div className="flex items-start gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-accent mt-0.5">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1 whitespace-nowrap">
            <label htmlFor={id} className="text-sm font-semibold text-ink truncate">
              {label}
            </label>
            {tip && <InfoTip text={tip} label={`About ${label}`} />}
          </div>
          {rateChip && (
            <div className="text-[11px] font-mono text-ink-muted">{rateChip}</div>
          )}
        </div>
      </div>

      {/* Big readable value + exact manual input (single aligned row) */}
      <div className="flex items-center justify-between gap-2 flex-nowrap">
        <div className="flex items-baseline gap-1 min-w-0">
          <span className="text-xl font-semibold font-mono tabular tracking-tight text-ink whitespace-nowrap">
            {displayNum}
          </span>
          <span className="text-[11px] font-medium text-ink-muted whitespace-nowrap">{unit}</span>
        </div>

        <input
          id={id}
          name={name}
          type="number"
          min={min}
          step="1"
          value={value}
          aria-label={`Exact ${label} (${unit})`}
          aria-invalid={Boolean(error)}
          onWheel={(e) => e.currentTarget.blur()}
          onChange={handleNumberChange}
          className={`w-[76px] shrink-0 rounded-md border px-2 py-1 text-right text-xs font-mono tabular bg-canvas focus:bg-surface focus:outline-none focus:ring-2 ${
            error
              ? 'border-breach focus:border-breach focus:ring-breach/15'
              : 'border-line focus:border-accent focus:ring-accent/15'
          }`}
        />
      </div>

      {/* Visual range slider + scale ticks */}
      <div className="space-y-1.5">
        <div className="relative flex items-center">
          <input
            type="range"
            min="0"
            max="100"
            step="0.5"
            value={sliderPos}
            aria-label={`${label} slider`}
            onChange={handleSliderChange}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-zinc-200 accent-accent focus:outline-none"
            style={{
              background: `linear-gradient(to right, #0F766E ${sliderPos}%, #E4E4E7 ${sliderPos}%)`,
            }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-mono text-ink-muted tabular">
          {stops.map((tick) => (
            <span key={tick}>{tick >= 1000 ? `${tick / 1000}k` : tick}</span>
          ))}
        </div>
      </div>

      {error && <p className="text-xs font-medium text-breach">{error}</p>}
    </div>
  );
}
