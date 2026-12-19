import { ArrowRight } from 'lucide-react';
import { APP_TYPE_PRESETS, QUICK_TECHNICAL_PRESETS } from '../lib/explanations.js';

function RequirementOption({ id, name, question, helper, impactNote, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className={`flex items-start justify-between gap-4 rounded-md border p-4 cursor-pointer transition-colors ${
        checked
          ? 'border-accent/50 bg-accent-subtle/40'
          : 'border-line bg-surface hover:border-line-strong'
      }`}
    >
      <div className="space-y-1">
        <div className="text-sm font-medium text-ink">{question}</div>
        <p className="text-xs text-ink-secondary leading-relaxed">{helper}</p>
        <p className="text-[11px] text-ink-muted">{impactNote}</p>
      </div>
      <div className="relative shrink-0 mt-0.5 flex items-center gap-2">
        <span className="text-xs font-medium text-ink-secondary w-6 text-right">
          {checked ? 'Yes' : 'No'}
        </span>
        <div className="relative">
          <input
            id={id}
            name={name}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className="peer sr-only"
          />
          <div className="h-5 w-9 rounded-full bg-zinc-200 transition-colors peer-checked:bg-accent" />
          <div className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
        </div>
      </div>
    </label>
  );
}

export default function ApplicationStep({
  form,
  activeAppTypeId,
  onSelectAppType,
  onSelectTechnicalTemplate,
  onUpdateField,
  errors = {},
  onContinue,
}) {
  const handleNumberInput = (key, raw) => {
    if (raw === '') {
      onUpdateField(key, '');
      return;
    }
    const parsed = Number(raw);
    onUpdateField(key, Number.isNaN(parsed) ? raw : parsed);
  };

  const activePreset = APP_TYPE_PRESETS.find((p) => p.id === activeAppTypeId);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onContinue();
      }}
      className="space-y-6"
      noValidate
    >
      {/* Question 1: What are you planning to host? */}
      <section className="panel p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            What are you planning to host?
          </h2>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Pick the closest example to pre-fill realistic starting numbers. Choosing a different example updates the defaults below — you can customize every answer afterward.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {APP_TYPE_PRESETS.map((preset) => {
            const selected = preset.id === activeAppTypeId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectAppType(preset)}
                className={`rounded-md border p-3.5 text-left transition-colors ${
                  selected
                    ? 'border-accent bg-accent-subtle/60 ring-1 ring-accent/25'
                    : 'border-line bg-surface hover:border-line-strong hover:bg-canvas'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{preset.label}</span>
                  {selected && (
                    <span className="h-2 w-2 rounded-full bg-accent shrink-0" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[11px] text-ink-muted">
          <span>Or load a specialized scenario:</span>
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

        {activePreset && (
          <p className="text-xs text-ink-muted border-t border-line pt-3">
            Pre-filled sensible defaults for <span className="font-medium text-ink-secondary">{activePreset.label}</span>. Feel free to change any number below to match your project.
          </p>
        )}
      </section>

      {/* Questions 2–4: Users, Storage, Monthly data transfer */}
      <section className="panel p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            Tell us about your application size
          </h2>
          <p className="text-xs text-ink-secondary leading-relaxed">
            These three numbers help us estimate monthly server capacity, file storage fees, and download bandwidth costs.
          </p>
        </div>

        <div className="space-y-5">
          {/* Active users */}
          <div>
            <label htmlFor="users-input" className="block text-sm font-medium text-ink">
              How many users do you expect to use your application?
            </label>
            <p className="text-xs text-ink-secondary mt-0.5 mb-2">
              Total active people (students, customers, or team members). Used to compare per-user SaaS subscriptions against running servers.
            </p>
            <div className="flex items-center max-w-xs gap-2">
              <input
                id="users-input"
                name="users"
                type="number"
                min="1"
                step="1"
                value={form.users}
                aria-invalid={Boolean(errors.users)}
                aria-describedby="users-help"
                onWheel={(e) => e.currentTarget.blur()}
                onChange={(e) => handleNumberInput('users', e.target.value)}
                className={`input-field font-mono tabular ${errors.users ? 'input-field-error' : ''}`}
                placeholder="e.g. 450"
              />
              <span className="text-xs text-ink-muted shrink-0">users</span>
            </div>
            <p id="users-help" className="text-[11px] text-ink-muted mt-1">
              Example: 15 for a small startup team, 450 for a college portal.
            </p>
            {errors.users && <p className="mt-1 text-xs text-breach font-medium">{errors.users}</p>}
          </div>

          <hr className="border-line" />

          {/* Storage */}
          <div>
            <label htmlFor="storage-input" className="block text-sm font-medium text-ink">
              How much data do you need to store?
            </label>
            <p className="text-xs text-ink-secondary mt-0.5 mb-2">
              Database records, uploaded images, PDFs, documents, and backups kept on disk. Billed at ₹2 per GB each month on ABES Cloud.
            </p>
            <div className="flex items-center max-w-xs gap-2">
              <input
                id="storage-input"
                name="storageGb"
                type="number"
                min="0"
                step="1"
                value={form.storageGb}
                aria-invalid={Boolean(errors.storageGb)}
                aria-describedby="storage-help"
                onWheel={(e) => e.currentTarget.blur()}
                onChange={(e) => handleNumberInput('storageGb', e.target.value)}
                className={`input-field font-mono tabular ${errors.storageGb ? 'input-field-error' : ''}`}
                placeholder="e.g. 250"
              />
              <span className="text-xs text-ink-muted shrink-0">GB</span>
            </div>
            <p id="storage-help" className="text-[11px] text-ink-muted mt-1">
              Example: 40 GB for a lightweight tool, 250–500 GB for files and records.
            </p>
            {errors.storageGb && <p className="mt-1 text-xs text-breach font-medium">{errors.storageGb}</p>}
          </div>

          <hr className="border-line" />

          {/* Monthly data transfer */}
          <div>
            <label htmlFor="transfer-input" className="block text-sm font-medium text-ink">
              How much data will users download from your application each month?
            </label>
            <p className="text-xs text-ink-secondary mt-0.5 mb-2">
              Every web page, image, report, or API response sent from your servers to users’ browsers. Billed at ₹5 per GB each month.
            </p>
            <div className="flex items-center max-w-xs gap-2">
              <input
                id="transfer-input"
                name="dataOutGb"
                type="number"
                min="0"
                step="1"
                value={form.dataOutGb}
                aria-invalid={Boolean(errors.dataOutGb)}
                aria-describedby="transfer-help"
                onWheel={(e) => e.currentTarget.blur()}
                onChange={(e) => handleNumberInput('dataOutGb', e.target.value)}
                className={`input-field font-mono tabular ${errors.dataOutGb ? 'input-field-error' : ''}`}
                placeholder="e.g. 180"
              />
              <span className="text-xs text-ink-muted shrink-0">GB / month</span>
            </div>
            <p id="transfer-help" className="text-[11px] text-ink-muted mt-1">
              Example: 25 GB for light text dashboards, 500+ GB for image-heavy stores or delivery apps.
            </p>
            {errors.dataOutGb && <p className="mt-1 text-xs text-breach font-medium">{errors.dataOutGb}</p>}
          </div>
        </div>
      </section>

      {/* Special hosting & privacy needs */}
      <section className="panel p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-ink">
            Special control or privacy requirements
          </h2>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Your chosen example may pre-select an option below. Leave unsure items set to No — most startups and student projects do not need them.
          </p>
        </div>

        <div className="space-y-3">
          <RequirementOption
            id="os-control-toggle"
            name="osControlRequired"
            question="Do you need full control over the server’s operating system?"
            helper="Only turn this on if you must install custom Linux software, change system settings, or connect with root SSH access."
            impactNote="If Yes: CloudWise recommends IaaS (full virtual servers) instead of managed platforms."
            checked={Boolean(form.osControlRequired)}
            onChange={(val) => onUpdateField('osControlRequired', val)}
          />

          <RequirementOption
            id="on-campus-toggle"
            name="dataOnCampus"
            question="Must your data stay on campus servers?"
            helper="Turn this on for confidential institutional records (such as official student data) that cannot be stored exclusively on a public cloud."
            impactNote="If Yes: CloudWise recommends Private Cloud (steady load) or Hybrid Cloud (spiky load)."
            checked={Boolean(form.dataOnCampus)}
            onChange={(val) => onUpdateField('dataOnCampus', val)}
          />

          <RequirementOption
            id="community-toggle"
            name="sharedCommunity"
            question="Is this application shared with partner colleges or organizations?"
            helper="Optional: turn this on for a joint system operated with partner institutions that follow the same security rules."
            impactNote="If Yes (and not locked to campus only): CloudWise recommends Community Cloud."
            checked={Boolean(form.sharedCommunity)}
            onChange={(val) => onUpdateField('sharedCommunity', val)}
          />
        </div>
      </section>

      {/* Step 1 Next Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-xs text-ink-muted">
          Next: pick how busy your application gets during a normal 24-hour day.
        </p>
        <button type="submit" className="btn-primary py-2.5 px-5 shrink-0">
          Continue to daily traffic
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
