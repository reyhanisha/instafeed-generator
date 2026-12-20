export type StudioStep = 1 | 2 | 3 | 4 | 5;

interface StepNavProps {
  currentStep: StudioStep;
  onSelectStep: (step: StudioStep) => void;
}

const STEPS: { step: StudioStep; code: string; label: string }[] = [
  { step: 1, code: '01', label: 'Setup' },
  { step: 2, code: '02', label: 'Kanvas' },
  { step: 3, code: '03', label: 'Slide' },
  { step: 4, code: '04', label: 'Caption' },
  { step: 5, code: '05', label: 'Export' },
];

export function StepNav({ currentStep, onSelectStep }: StepNavProps) {
  return (
    <nav className="border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]/80 backdrop-blur-sm md:hidden">
      <div className="flex items-center gap-1 overflow-x-auto px-2.5 py-2">
        {STEPS.map((item) => {
          const active = item.step === currentStep;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => onSelectStep(item.step)}
              className={`flex shrink-0 items-center gap-1.5 rounded-[var(--radius-xs)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                active
                  ? 'border border-[var(--color-rule-strong)] bg-[var(--color-paper)] text-[var(--color-ink)] shadow-xs'
                  : 'border border-transparent text-[var(--color-ink-3)]'
              }`}
            >
              <span
                className={`font-mono-tech text-[10px] ${
                  active ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-3)]'
                }`}
              >
                {item.code}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
