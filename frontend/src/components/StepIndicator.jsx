import { Check } from 'lucide-react';

const STEPS = [
  { number: 1, title: 'About your app', subtitle: 'Users, data & requirements' },
  { number: 2, title: 'Daily traffic', subtitle: 'How demand changes' },
  { number: 3, title: 'Recommendation & costs', subtitle: 'Plain-language report' },
];

export default function StepIndicator({ currentStep, maxUnlockedStep, onSelectStep }) {
  return (
    <nav aria-label="Advisor progress" className="panel px-4 py-3 sm:px-5">
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
        {STEPS.map((step) => {
          const isCurrent = currentStep === step.number;
          const isCompleted = currentStep > step.number || (step.number < maxUnlockedStep && step.number !== currentStep);
          const canClick = step.number <= maxUnlockedStep;

          return (
            <li key={step.number}>
              <button
                type="button"
                disabled={!canClick}
                onClick={() => canClick && onSelectStep(step.number)}
                className={`w-full flex items-center gap-3 rounded-md px-3 py-2 text-left transition-colors border ${
                  isCurrent
                    ? 'border-accent/40 bg-accent-subtle/60 text-ink'
                    : canClick
                      ? 'border-transparent hover:bg-subtle text-ink-secondary'
                      : 'border-transparent text-ink-muted cursor-not-allowed opacity-70'
                }`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold font-mono border ${
                    isCurrent
                      ? 'bg-accent text-white border-accent'
                      : isCompleted
                        ? 'bg-ink text-white border-ink'
                        : 'bg-surface text-ink-muted border-line-strong'
                  }`}
                >
                  {isCompleted && !isCurrent ? <Check className="h-3.5 w-3.5" /> : step.number}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold leading-tight truncate">
                    {step.title}
                  </span>
                  <span className="block text-[11px] text-ink-muted leading-tight mt-0.5 truncate">
                    {step.subtitle}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
