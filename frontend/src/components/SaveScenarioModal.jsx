import { useState } from 'react';
import { Loader2, Save, X } from 'lucide-react';

export default function SaveScenarioModal({ isOpen, onClose, onSave, isSaving, serverError }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [localError, setLocalError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setLocalError('Please enter a scenario name (at least 2 characters).');
      return;
    }
    setLocalError('');
    const ok = await onSave({ name: trimmed, description: description.trim() });
    if (ok) {
      setName('');
      setDescription('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-scenario-title"
    >
      <div className="w-full max-w-md rounded-lg border border-line bg-surface shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <h2 id="save-scenario-title" className="text-sm font-semibold text-ink">
              Save Scenario
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Persists to Neon PostgreSQL and creates a shareable URL.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-ink-muted hover:bg-subtle hover:text-ink"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor="scenario-name" className="block text-xs font-medium text-ink mb-1">
              Scenario name
            </label>
            <input
              id="scenario-name"
              type="text"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ABES ERP Exam Week Peak"
              className="input-field"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="scenario-desc" className="block text-xs font-medium text-ink mb-1">
              Notes <span className="text-ink-muted font-normal">(optional)</span>
            </label>
            <textarea
              id="scenario-desc"
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Context about traffic assumptions, release window, or campus constraints."
              className="input-field resize-none"
            />
          </div>

          {(localError || serverError) && (
            <p className="rounded-md border border-breach-border bg-breach-subtle px-3 py-2 text-xs text-breach">
              {localError || serverError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className="btn-accent">
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save to Database
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
