import { ArrowRight, Film, Layers } from 'lucide-react';

interface StepSlidesPlaceholderProps {
  onNext: () => void;
}

export function StepSlidesPlaceholder({ onNext }: StepSlidesPlaceholderProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="border-b border-[var(--color-rule)] pb-5">
        <h2 className="font-display text-2xl font-semibold text-[var(--color-ink)] sm:text-3xl">
          Slide Carousel 3 Kolom
        </h2>
        <p className="mt-1 text-xs text-[var(--color-ink-2)]">
          Slide 1 Cover di ketiga grid otomatis terbentuk dari potongan banner{' '}
          <span className="font-mono-tech">3240×1350 px</span>.
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-px border border-[var(--color-rule)] bg-[var(--color-rule)] sm:grid-cols-3">
        {[
          { code: 'UPLOAD #1', title: 'Feed Kanan', file: '01_Kanan_Slide1_Cover.png' },
          { code: 'UPLOAD #2', title: 'Feed Tengah', file: '02_Tengah_Slide1_Cover.png' },
          { code: 'UPLOAD #3', title: 'Feed Kiri', file: '03_Kiri_Slide1_Cover.png' },
        ].map((item) => (
          <div key={item.file} className="bg-[var(--color-paper)] p-5">
            <div className="flex items-center justify-between font-mono-tech text-[10px] text-[var(--color-accent)]">
              <span>{item.code}</span>
              <Layers className="h-3.5 w-3.5" />
            </div>
            <h3 className="font-display mt-2 text-lg font-semibold text-[var(--color-ink)]">
              {item.title}
            </h3>
            <p className="mt-2 border-t border-[var(--color-rule)] pt-2 font-mono-tech text-[11px] text-[var(--color-ink-2)]">
              {item.file}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-3 border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-paper-2)]/60 px-4 py-3 text-xs text-[var(--color-ink-2)]">
        <Film className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
        <span>
          Penambahan Slide 2, 3, dst. (foto &amp; video pass-through + cover video) dijadwalkan pada{' '}
          <strong>Fase 4</strong>.
        </span>
      </div>

      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onNext} className="studio-btn-primary">
          <span>Lanjut ke 3 Caption</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
