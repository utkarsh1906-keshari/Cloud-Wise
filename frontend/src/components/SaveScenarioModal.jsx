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
      setLocalError('Please give this estimate a short name (at least 2 characters).');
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
              Save this estimate & get a shareable link
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              We save your answers and calculated report so you can reopen or compare it later.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-ink-muted hover:bg-subtle hover:text-ink"
            aria-label="Close save dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor="scenario-name" className="block text-xs font-medium text-ink mb-1">
              Give this scenario a clear name
            </label>
            <input
              id="scenario-name"
              name="scenarioName"
              type="text"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. College ERP — Exam Result Week"
              className="input-field"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="scenario-desc" className="block text-xs font-medium text-ink mb-1">
              Notes for your future self <span className="text-ink-muted font-normal">(optional)</span>
            </label>
            <textarea
              id="scenario-desc"
              name="scenarioDescription"
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why you tested these numbers (e.g. expected festival sale or exam rush)."
              className="input-field resize-none"
            />
          </div>

          {(localError || serverError) && (
            <p className="rounded-md border border-breach-border bg-breach-subtle px-3 py-2 text-xs text-breach">
              {localError || serverError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary text-xs">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className="btn-accent text-xs">
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving & creating link…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save & open shareable link
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
