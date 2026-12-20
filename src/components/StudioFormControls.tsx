import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface StudioSelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

interface StudioSelectProps<T extends string> {
  value: T;
  options: StudioSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  direction?: 'down' | 'up';
}

export function StudioSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  direction = 'down',
}: StudioSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeOption = options.find((opt) => opt.value === value) ?? options[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-2 text-left text-[13px] text-[var(--color-ink)] transition-colors hover:border-[var(--color-rule-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] cursor-pointer"
      >
        <span className="truncate font-medium">{activeOption?.label ?? value}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--color-ink-3)] transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--color-accent)]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute z-30 max-h-64 w-full overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--color-rule-strong)] bg-[var(--color-paper)] p-1 shadow-lg ${
            direction === 'up' ? 'bottom-full mb-1.5' : 'mt-1.5'
          }`}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-start justify-between gap-2 rounded-[var(--radius-xs)] px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]'
                }`}
              >
                <div className="min-w-0">
                  <p className={`text-xs ${active ? 'font-semibold' : 'font-medium'}`}>
                    {opt.label}
                  </p>
                  {opt.description && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--color-ink-3)]">
                      {opt.description}
                    </p>
                  )}
                </div>
                {active && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface StudioSegmentedOption<T extends string | number> {
  value: T;
  label: string;
  sublabel?: string;
}

interface StudioSegmentedControlProps<T extends string | number> {
  value: T;
  options: StudioSegmentedOption<T>[];
  onChange: (value: T) => void;
  columns?: number;
}

export function StudioSegmentedControl<T extends string | number>({
  value,
  options,
  onChange,
  columns,
}: StudioSegmentedControlProps<T>) {
  return (
    <div
      className="grid gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-1"
      style={{
        gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`flex flex-col items-center justify-center rounded-[var(--radius-xs)] px-2.5 py-1.5 text-center transition-all cursor-pointer ${
              active
                ? 'border border-[var(--color-rule-strong)] bg-[var(--color-paper)] text-[var(--color-ink)] shadow-xs'
                : 'border border-transparent text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
            }`}
          >
            <span className={`text-xs ${active ? 'font-semibold' : 'font-medium'}`}>
              {opt.label}
            </span>
            {opt.sublabel && (
              <span className="mt-0.5 font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                {opt.sublabel}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface StudioSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  ariaLabel?: string;
}

export function StudioSwitch({ checked, onChange, label, ariaLabel }: StudioSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel ?? label}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
    >
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 ${
          checked
            ? 'border-[var(--color-accent)] bg-[var(--color-accent)]'
            : 'border-[var(--color-rule-strong)] bg-[var(--color-paper-3)]'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-[var(--color-paper)] shadow-xs transition-transform duration-150 ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </span>
      {label && <span className="text-xs font-medium text-[var(--color-ink-2)]">{label}</span>}
    </button>
  );
}
