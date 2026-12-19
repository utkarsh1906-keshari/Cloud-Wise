import { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { hourLabel } from '../lib/format.js';

export default function TrafficEditor({
  hourlyRps,
  onChange,
  templates,
  activeTemplateId,
  onApplyTemplate,
  error,
}) {
  const [gridExpanded, setGridExpanded] = useState(true);

  const chartData = hourlyRps.map((rps, hour) => ({
    hour,
    label: String(hour).padStart(2, '0'),
    fullLabel: hourLabel(hour),
    rps: Number.isFinite(Number(rps)) && Number(rps) >= 0 ? Number(rps) : 0,
  }));

  const handleHourChange = (hour, raw) => {
    const next = [...hourlyRps];
    if (raw === '') {
      next[hour] = '';
    } else {
      const parsed = Number(raw);
      next[hour] = Number.isNaN(parsed) ? raw : parsed;
    }
    onChange(next);
  };

  const scaleCurve = (factor) => {
    const next = hourlyRps.map((v) => {
      const num = Number(v);
      return Number.isFinite(num) && num >= 0 ? Math.min(100000, Math.round(num * factor)) : 0;
    });
    onChange(next);
  };

  const flattenCurve = () => {
    const numeric = hourlyRps.map((v) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0));
    const avg = Math.round(numeric.reduce((a, b) => a + b, 0) / 24);
    onChange(Array.from({ length: 24 }, () => avg));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="label-caps">Traffic Curve (24 hrs · req/s)</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => scaleCurve(1.5)}
            className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-line text-ink-secondary hover:bg-subtle hover:text-ink"
            title="Multiply all 24 hours by 1.5x"
          >
            ×1.5
          </button>
          <button
            type="button"
            onClick={() => scaleCurve(0.5)}
            className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-line text-ink-secondary hover:bg-subtle hover:text-ink"
            title="Halve all 24 hourly values"
          >
            ×0.5
          </button>
          <button
            type="button"
            onClick={flattenCurve}
            className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-line text-ink-secondary hover:bg-subtle hover:text-ink"
            title="Set every hour to the 24-hour average"
          >
            Flat
          </button>
        </div>
      </div>

      {/* Template Selector */}
      <div className="flex flex-wrap gap-1.5">
        {templates.map((tpl) => {
          const active = tpl.id === activeTemplateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onApplyTemplate(tpl)}
              title={tpl.description}
              className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'border-accent bg-accent-subtle text-accent'
                  : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
              }`}
            >
              {tpl.name}
            </button>
          );
        })}
      </div>

      {/* Live mini sparkbar preview */}
      <div className="rounded-md border border-line bg-canvas px-2 pt-3 pb-1">
        <div className="h-[88px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 2, right: 2, bottom: 0, left: 2 }}>
              <XAxis
                dataKey="label"
                tick={{ fontSize: 9, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                interval={3}
              />
              <Tooltip
                cursor={{ fill: '#F4F4F5' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E4E4E7',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono',
                  padding: '6px 8px',
                }}
                formatter={(value) => [`${value} req/s`, 'Demand']}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
              />
              <Bar dataKey="rps" fill="#0F766E" radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Collapsible 24-hour numeric editor */}
      <div className="rounded-md border border-line bg-surface overflow-hidden">
        <button
          type="button"
          onClick={() => setGridExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle/50"
        >
          <span>Edit all 24 hourly values (00:00 – 23:00)</span>
          {gridExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {gridExpanded && (
          <div className="border-t border-line p-2.5 grid grid-cols-4 gap-1.5">
            {hourlyRps.map((val, hour) => {
              const bad =
                val === '' ||
                !Number.isFinite(Number(val)) ||
                Number(val) < 0 ||
                Number(val) > 100000;
              return (
                <label key={hour} className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-mono text-ink-muted pl-0.5">
                    {String(hour).padStart(2, '0')}h
                  </span>
                  <input
                    id={`rps-hour-${hour}`}
                    name={`hourlyRps_${hour}`}
                    type="number"
                    min="0"
                    max="100000"
                    step="1"
                    value={val}
                    aria-label={`Traffic at ${hourLabel(hour)} in requests per second`}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => handleHourChange(hour, e.target.value)}
                    className={`w-full rounded border px-1.5 py-1 text-xs font-mono tabular bg-surface focus:outline-none focus:ring-1 ${
                      bad
                        ? 'border-breach focus:border-breach focus:ring-breach/20'
                        : 'border-line focus:border-accent focus:ring-accent/20'
                    }`}
                  />
                </label>
              );
            })}
          </div>
        )}
      </div>

      {error && <p className="text-xs text-breach leading-snug">{error}</p>}
    </div>
  );
}
