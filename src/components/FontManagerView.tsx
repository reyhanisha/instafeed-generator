import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Trash2, Upload } from 'lucide-react';
import {
  BUILTIN_FONTS,
  deleteStoredFont,
  importFontFile,
  listStoredFonts,
} from '../engine/fontManager';
import type { FontRecord } from '../types/studio';
import { FontListSkeleton } from './StudioSkeleton';

export function FontManagerView() {
  const [customFonts, setCustomFonts] = useState<FontRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [familyInput, setFamilyInput] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const items = await listStoredFonts();
      setCustomFonts(items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setStatus(null);
    setError(null);
    try {
      const record = await importFontFile(file, familyInput || undefined);
      setFamilyInput('');
      setStatus(`Font "${record.familyName}" berhasil dimuat via FontFace API.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor font.');
    }
  };

  const handleDelete = async (id: string) => {
    await deleteStoredFont(id);
    await refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-col gap-4 border-b border-[var(--color-rule)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-3xl font-bold text-[var(--color-ink)] sm:text-4xl">
            Font Studio &amp; Koleksi Lokal
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Import <span className="font-mono-tech">.ttf / .otf / .woff2</span> atau gunakan koleksi font lucu bawaan di kanvas 2D/3D.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={familyInput}
            onChange={(e) => setFamilyInput(e.target.value)}
            placeholder="Nama family (opsional)"
            className="studio-input sm:w-56"
          />

          <label className="studio-btn-primary cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>Import Font</span>
            <input
              type="file"
              accept=".ttf,.otf,.woff2"
              className="hidden"
              onChange={(e) => {
                handleUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </header>

      {status && (
        <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 px-4 py-2.5 text-xs text-[var(--color-ink)]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
          <span>{status}</span>
        </div>
      )}
      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-4 py-2.5 text-xs text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Custom Fonts Specimen Sheet */}
      <section className="mt-6 space-y-2.5">
        <p className="font-mono-tech text-[11px] tracking-wider text-[var(--color-ink-3)] uppercase">
          Font Kustom ({customFonts.length})
        </p>

        {loading ? (
          <FontListSkeleton count={2} />
        ) : customFonts.length === 0 ? (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule)] bg-[var(--color-paper)] p-6 text-center text-xs text-[var(--color-ink-3)]">
            Belum ada font kustom yang diimpor.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {customFonts.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-5 py-4"
                style={{ boxShadow: 'var(--shadow-card)' }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--color-ink)]">
                      {f.familyName}
                    </span>
                    <span className="font-mono-tech text-[10px] uppercase text-[var(--color-ink-3)]">
                      {f.format} · {Math.round(f.blob.size / 1024)} KB
                    </span>
                  </div>
                  <p
                    className="mt-1 truncate text-2xl text-[var(--color-ink)]"
                    style={{ fontFamily: `"${f.familyName}", serif` }}
                  >
                    Hari Cerah Berdua — 20.12.26 ♡
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(f.id)}
                  aria-label={`Hapus font ${f.familyName}`}
                  className="studio-btn-ghost px-2.5 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Built-in Fonts Specimen Sheet */}
      <section className="mt-8 space-y-2.5">
        <p className="font-mono-tech text-[11px] tracking-wider text-[var(--color-ink-3)] uppercase">
          Font Lucu &amp; Kurasi Bawaan ({BUILTIN_FONTS.length})
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {BUILTIN_FONTS.map((bf) => (
            <div
              key={bf.id}
              className="rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-5 py-4"
              style={{ boxShadow: 'var(--shadow-card)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--color-ink)]">{bf.label}</span>
                <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 font-mono-tech text-[9px] uppercase text-[var(--color-accent)]">
                  {bf.category}
                </span>
              </div>
              <p
                className="mt-2 truncate text-2xl text-[var(--color-ink)]"
                style={{ fontFamily: bf.familyName }}
              >
                Hari Cerah Berdua ♡
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
