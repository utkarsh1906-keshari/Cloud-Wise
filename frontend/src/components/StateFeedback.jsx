import { AlertCircle, CheckCircle2, Info, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Evaluating workload…' }) {
  return (
    <div className="panel p-10 flex flex-col items-center justify-center text-center gap-3">
      <Loader2 className="h-5 w-5 animate-spin text-accent" />
      <p className="text-sm font-medium text-ink-secondary">{label}</p>
    </div>
  );
}

export function ErrorBanner({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="rounded-lg border border-breach-border bg-breach-subtle p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 text-breach shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-breach">{title}</p>
          {message && <p className="text-xs text-red-800/90 leading-relaxed">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary text-xs py-1.5 px-2.5 shrink-0">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Info, title, description, action }) {
  return (
    <div className="panel p-10 text-center flex flex-col items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-subtle text-ink-muted">
        <Icon className="h-4 w-4" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="text-xs text-ink-secondary leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function Toast({ message, tone = 'ok', onDismiss }) {
  if (!message) return null;
  const styles =
    tone === 'error'
      ? 'border-breach-border bg-breach-subtle text-breach'
      : 'border-ok-border bg-ok-subtle text-ok';
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-md border px-3.5 py-2.5 text-xs font-medium shadow-md ${styles}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="ml-2 underline underline-offset-2 opacity-80 hover:opacity-100"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
