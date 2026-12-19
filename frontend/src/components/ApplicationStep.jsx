import { ArrowRight, DownloadCloud, HardDrive, Users } from 'lucide-react';
import { APP_TYPE_PRESETS, QUICK_TECHNICAL_PRESETS } from '../lib/explanations.js';
import { AppIllustration, RequirementMiniDiagram } from './visuals/AppIllustrations.jsx';
import InfoTip from './visuals/InfoTip.jsx';
import SliderField from './visuals/SliderField.jsx';

const REQUIREMENT_TILES = [
  {
    key: 'osControlRequired',
    id: 'os-control-toggle',
    kind: 'os',
    title: 'OS-level control',
    outcome: '→ IaaS',
    tip: 'Only turn on if you need root SSH, custom Linux drivers, or bespoke system packages.',
  },
  {
    key: 'dataOnCampus',
    id: 'on-campus-toggle',
    kind: 'campus',
    title: 'Data stays on campus',
    outcome: '→ Private / Hybrid',
    tip: 'Turn on for institutional records that cannot live solely on a public cloud provider.',
  },
  {
    key: 'sharedCommunity',
    id: 'community-toggle',
    kind: 'community',
    title: 'Shared with partner colleges',
    outcome: '→ Community',
    tip: 'Optional: select for a joint academic or consortium system shared across institutions.',
  },
];

const SHORT_LABELS = {
  'college-erp': 'College ERP',
  ecommerce: 'E-commerce',
  'food-delivery': 'Food Delivery',
  'small-business': 'Business App',
  custom: 'Custom',
};

export default function ApplicationStep({
  form,
  activeAppTypeId,
  onSelectAppType,
  onSelectTechnicalTemplate,
  onUpdateField,
  errors = {},
  onContinue,
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onContinue();
      }}
      className="space-y-6"
      noValidate
    >
      {/* Visual Application-Type Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            Pick a workload type
          </h2>
          <span className="text-xs text-ink-muted">
            Pre-fills typical numbers — adjust freely below
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {APP_TYPE_PRESETS.map((preset) => {
            const selected = preset.id === activeAppTypeId;
            const spanClass = preset.id === 'custom' ? 'col-span-2 sm:col-span-1 flex-row sm:flex-col justify-center' : 'flex-col';
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectAppType(preset)}
                className={`group rounded-lg border p-3.5 text-center flex items-center gap-2 transition-all ${spanClass} ${
                  selected
                    ? 'border-accent bg-accent-subtle/60 ring-1 ring-accent/25'
                    : 'border-line bg-surface hover:border-line-strong hover:bg-canvas'
                }`}
              >
                <AppIllustration id={preset.id} active={selected} className="w-20 h-14" />
                <span className={`text-xs font-semibold leading-tight ${selected ? 'text-accent' : 'text-ink'}`}>
                  {SHORT_LABELS[preset.id] || preset.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted pt-0.5">
          <span>Quick rule demos:</span>
          {QUICK_TECHNICAL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectTechnicalTemplate(preset)}
              className="underline underline-offset-2 hover:text-accent transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      {/* Visual Sliders + Precise Numeric Inputs */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SliderField
          id="users-input"
          name="users"
          icon={Users}
          label="Active users"
          unit="users"
          rateChip="SaaS: ₹150/user"
          tip="Total students, customers, or team members using the app. Used to price per-user SaaS."
          value={form.users}
          min={1}
          stops={[1, 25, 100, 500, 2000]}
          error={errors.users}
          onChange={(val) => onUpdateField('users', val)}
        />

        <SliderField
          id="storage-input"
          name="storageGb"
          icon={HardDrive}
          label="Storage"
          unit="GB"
          rateChip="₹2 / GB-mo"
          tip="Databases, uploaded files, photos, and backups stored each month."
          value={form.storageGb}
          min={0}
          stops={[0, 50, 250, 1000, 5000]}
          error={errors.storageGb}
          onChange={(val) => onUpdateField('storageGb', val)}
        />

        <SliderField
          id="transfer-input"
          name="dataOutGb"
          icon={DownloadCloud}
          label="Monthly transfer"
          unit="GB / mo"
          rateChip="₹5 / GB"
          tip="Data downloaded from your servers by users (pages, images, API responses)."
          value={form.dataOutGb}
          min={0}
          stops={[0, 50, 250, 1000, 5000]}
          error={errors.dataOutGb}
          onChange={(val) => onUpdateField('dataOutGb', val)}
        />
      </section>

      {/* Visual Yes/No Requirement Tiles */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Special hosting requirements</h2>
          <span className="text-[11px] text-ink-muted">Click to toggle Yes / No</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {REQUIREMENT_TILES.map((tile) => {
            const active = Boolean(form[tile.key]);
            return (
              <label
                key={tile.id}
                htmlFor={tile.id}
                className={`rounded-lg border p-3.5 flex items-center gap-3 cursor-pointer transition-colors ${
                  active
                    ? 'border-accent bg-accent-subtle/50 ring-1 ring-accent/20'
                    : 'border-line bg-surface hover:border-line-strong'
                }`}
              >
                <input
                  id={tile.id}
                  name={tile.key}
                  type="checkbox"
                  checked={active}
                  onChange={(e) => onUpdateField(tile.key, e.target.checked)}
                  className="sr-only"
                />
                <RequirementMiniDiagram kind={tile.kind} active={active} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-semibold text-ink truncate">{tile.title}</span>
                    <InfoTip text={tile.tip} label={`About ${tile.title}`} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-ink-muted">{tile.outcome}</span>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded border ${
                        active
                          ? 'bg-accent text-white border-accent'
                          : 'bg-subtle text-ink-muted border-line'
                      }`}
                    >
                      {active ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Primary Action */}
      <div className="flex items-center justify-end pt-1">
        <button type="submit" className="btn-primary py-2.5 px-5">
          Shape daily traffic
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
