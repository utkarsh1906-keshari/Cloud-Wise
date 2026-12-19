import { Calculator, Loader2, RotateCcw } from 'lucide-react';
import TrafficEditor from './TrafficEditor.jsx';

function ToggleRow({ id, label, description, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className="flex items-start justify-between gap-3 rounded-md border border-line bg-canvas px-3 py-2.5 cursor-pointer hover:border-line-strong transition-colors"
    >
      <div className="space-y-0.5">
        <div className="text-xs font-medium text-ink">{label}</div>
        <div className="text-[11px] text-ink-muted leading-snug">{description}</div>
      </div>
      <div className="relative shrink-0 mt-0.5">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <div className="h-5 w-9 rounded-full bg-zinc-200 transition-colors peer-checked:bg-accent" />
        <div className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
      </div>
    </label>
  );
}

export default function WorkloadForm({
  form,
  setForm,
  templates,
  activeTemplateId,
  onApplyTemplate,
  onReset,
  onSubmit,
  isSubmitting,
  errors = {},
}) {
  const updateField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'hourlyRps' ? { templateId: null } : {}),
    }));
  };

  const handleNumberInput = (key, raw) => {
    if (raw === '') {
      updateField(key, '');
      return;
    }
    const num = Number(raw);
    updateField(key, Number.isNaN(num) ? raw : num);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="panel overflow-hidden"
      noValidate
    >
      <div className="panel-header">
        <div>
          <h2 className="text-sm font-semibold text-ink">Workload Specification</h2>
          <p className="text-[11px] text-ink-muted mt-0.5">Inputs evaluated against ABES Cloud</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="btn-ghost text-xs py-1 px-2"
          title="Reset to default template"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="p-5 space-y-5">
        {/* Core quantitative inputs */}
        <div className="space-y-3.5">
          <div>
            <label htmlFor="users-input" className="block text-xs font-medium text-ink mb-1">
              Active users
            </label>
            <input
              id="users-input"
              name="users"
              type="number"
              min="1"
              step="1"
              value={form.users}
              aria-invalid={Boolean(errors.users)}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => handleNumberInput('users', e.target.value)}
              className={`input-field font-mono tabular ${errors.users ? 'input-field-error' : ''}`}
              placeholder="e.g. 450"
            />
            {errors.users && <p className="mt-1 text-xs text-breach">{errors.users}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="storage-input" className="block text-xs font-medium text-ink mb-1">
                Storage (GB)
              </label>
              <input
                id="storage-input"
                name="storageGb"
                type="number"
                min="0"
                step="1"
                value={form.storageGb}
                aria-invalid={Boolean(errors.storageGb)}
                onWheel={(e) => e.currentTarget.blur()}
                onChange={(e) => handleNumberInput('storageGb', e.target.value)}
                className={`input-field font-mono tabular ${errors.storageGb ? 'input-field-error' : ''}`}
                placeholder="e.g. 250"
              />
              {errors.storageGb && <p className="mt-1 text-xs text-breach">{errors.storageGb}</p>}
            </div>

            <div>
              <label htmlFor="transfer-input" className="block text-xs font-medium text-ink mb-1">
                Data out (GB/mo)
              </label>
              <input
                id="transfer-input"
                name="dataOutGb"
                type="number"
                min="0"
                step="1"
                value={form.dataOutGb}
                aria-invalid={Boolean(errors.dataOutGb)}
                onWheel={(e) => e.currentTarget.blur()}
                onChange={(e) => handleNumberInput('dataOutGb', e.target.value)}
                className={`input-field font-mono tabular ${errors.dataOutGb ? 'input-field-error' : ''}`}
                placeholder="e.g. 180"
              />
              {errors.dataOutGb && <p className="mt-1 text-xs text-breach">{errors.dataOutGb}</p>}
            </div>
          </div>
        </div>

        <hr className="border-line" />

        {/* 24-hour traffic curve */}
        <TrafficEditor
          hourlyRps={form.hourlyRps}
          onChange={(curve) => updateField('hourlyRps', curve)}
          templates={templates}
          activeTemplateId={activeTemplateId}
          onApplyTemplate={onApplyTemplate}
          error={errors.hourlyRps}
        />

        <hr className="border-line" />

        {/* Governance & Technical Constraints */}
        <div className="space-y-2.5">
          <span className="label-caps block">Architectural Constraints</span>

          <ToggleRow
            id="os-control-toggle"
            label="OS-level control required"
            description="Custom kernel, root SSH, or bespoke system packages."
            checked={Boolean(form.osControlRequired)}
            onChange={(val) => updateField('osControlRequired', val)}
          />

          <ToggleRow
            id="on-campus-toggle"
            label="Data must stay on campus"
            description="Institutional residency lock (triggers Private or Hybrid)."
            checked={Boolean(form.dataOnCampus)}
            onChange={(val) => updateField('dataOnCampus', val)}
          />

          <ToggleRow
            id="community-toggle"
            label="Shared consortium workload"
            description="Optional: shared with partner colleges (Community cloud)."
            checked={Boolean(form.sharedCommunity)}
            onChange={(val) => updateField('sharedCommunity', val)}
          />
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calculating via API…
            </>
          ) : (
            <>
              <Calculator className="h-4 w-4" />
              Evaluate Workload
            </>
          )}
        </button>
      </div>
    </form>
  );
}
