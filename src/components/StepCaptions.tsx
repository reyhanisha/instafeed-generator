import { useState } from 'react';
import { ArrowRight, Check, Copy, Plus } from 'lucide-react';
import type { ProjectCaptions, ProjectRecord } from '../types/studio';

interface StepCaptionsProps {
  project: ProjectRecord;
  onChange: (patch: Partial<ProjectRecord>) => void;
  onNext: () => void;
}

const CAPTION_COLUMNS: {
  key: keyof ProjectCaptions;
  order: string;
  title: string;
  subtitle: string;
}[] = [
  { key: 'right', order: '01', title: 'Feed Kanan', subtitle: 'Upload #1 (paling awal)' },
  { key: 'center', order: '02', title: 'Feed Tengah', subtitle: 'Upload #2' },
  { key: 'left', order: '03', title: 'Feed Kiri', subtitle: 'Upload #3 (terakhir)' },
];

function getQuickSnippets(): { label: string; text: string }[] {
  const today = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  return [
    { label: 'Tanggal Hari Ini', text: `📅 ${today}` },
    { label: 'First Pict', text: '✨ First pict together' },
    { label: '#ourmemories', text: '#ourmemories #couplediary' },
    { label: '#bluehour', text: '#bluehour #memoryarchive' },
    { label: '💙🤍', text: '💙🤍✨' },
  ];
}

export function StepCaptions({ project, onChange, onNext }: StepCaptionsProps) {
  const [copiedKey, setCopiedKey] = useState<keyof ProjectCaptions | null>(null);

  const handleCaptionChange = (key: keyof ProjectCaptions, value: string) => {
    onChange({
      captions: {
        ...project.captions,
        [key]: value,
      },
    });
  };

  const handleCopy = async (key: keyof ProjectCaptions) => {
    const text = project.captions[key] || '';
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const isSingle = project.format === 'single';
  const visibleColumns = isSingle ? [CAPTION_COLUMNS[0]] : CAPTION_COLUMNS;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="border-b border-[var(--color-rule)] pb-5">
        <h2 className="font-display text-2xl font-semibold text-[var(--color-ink)] sm:text-3xl">
          {isSingle ? 'Naskah Caption Postingan' : 'Naskah Caption 3 Feed'}
        </h2>
        <p className="mt-1 text-xs text-[var(--color-ink-2)]">
          {isSingle
            ? 'Tulis caption untuk postingan 4:5 ini. Disimpan ke caption.txt saat export ZIP.'
            : 'Disusun sesuai urutan unggah Instagram (Kanan → Tengah → Kiri) dan diekspor bersama captions.txt.'}
        </p>
      </header>

      <div
        className={`mt-6 grid grid-cols-1 gap-4 ${
          isSingle ? 'max-w-2xl' : 'lg:grid-cols-3'
        }`}
      >
        {visibleColumns.map((col) => {
          const val = project.captions?.[col.key] ?? '';
          const isCopied = copiedKey === col.key;
          return (
            <div
              key={col.key}
              className="flex flex-col rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono-tech text-[10px] text-[var(--color-accent)]">
                    {isSingle ? 'CAPTION' : `FEED ${col.order}`}
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[var(--color-ink)]">
                    {isSingle ? 'Postingan 4:5' : col.title}
                  </h3>
                  {!isSingle && (
                    <p className="text-[11px] text-[var(--color-ink-3)]">{col.subtitle}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(col.key)}
                  className="studio-btn-ghost min-h-[30px] px-2.5 py-1 text-[11px]"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3 w-3 text-[var(--color-success)]" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <textarea
                rows={9}
                value={val}
                onChange={(e) => handleCaptionChange(col.key, e.target.value)}
                placeholder={`Tulis caption untuk ${col.title}...`}
                className="studio-input min-h-[210px] flex-1 resize-y p-3.5 leading-relaxed"
              />

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {getQuickSnippets().map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      const sep = val.trim().length > 0 ? '\n' : '';
                      handleCaptionChange(col.key, `${val.trimEnd()}${sep}${chip.text}`);
                    }}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 px-2.5 py-0.5 text-[11px] text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    <Plus className="h-3 w-3 text-[var(--color-accent)]" />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-2 text-right font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                {val.length} KARAKTER
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onNext} className="studio-btn-primary">
          <span>Preview &amp; Export</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
