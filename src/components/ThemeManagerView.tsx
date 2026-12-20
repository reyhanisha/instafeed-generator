import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileUp,
  Maximize2,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { pruneRemovedBuiltInThemeRecords } from '../db/studioDb';
import { getFormatSpec } from '../engine/bannerEngine';
import { saveBlobToDevice } from '../engine/nativeExport';
import {
  BACKDROP_GRADIENT_STYLES,
  ROMANTIC_TONE_PRESETS,
  getBackdropStyleCss,
} from '../engine/romanticProps';
import {
  deleteCustomTheme,
  importAndSaveCustomTheme,
  listStoredThemeRecords,
} from '../engine/themeLoader';
import { renderThemePreviewDataUrl } from '../engine/themePreview';
import { ThemeRegistry } from '../engine/themeRegistry';
import { BUILT_IN_THEMES } from '../themes/builtInThemes';
import type { BackdropGradientStyle, ThemeRecord } from '../types/studio';
import { StudioSegmentedControl, StudioSelect } from './StudioFormControls';
import { ThemeCardSkeleton } from './StudioSkeleton';
import { ThemePreviewCard } from './ThemePreviewCard';

interface ThemeManagerViewProps {
  onThemesChanged: () => void;
  onUseTheme?: (themeId: string) => void;
  openImportSignal?: number;
}

type ViewMode = 'catalog' | 'import';
type SourceFilter = 'all' | 'builtin' | 'custom';

export function ThemeManagerView({
  onThemesChanged,
  onUseTheme,
  openImportSignal = 0,
}: ThemeManagerViewProps) {
  const [themes, setThemes] = useState<ThemeRecord[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('catalog');
  const [filterSource, setFilterSource] = useState<SourceFilter>('all');
  const [catalogBackdropStyle, setCatalogBackdropStyle] = useState<'default' | BackdropGradientStyle>(
    'default'
  );
  const [editingThemeName, setEditingThemeName] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [errorInfo, setErrorInfo] = useState<{ message: string; aiRepairPrompt: string } | null>(
    null
  );
  const [copiedRepair, setCopiedRepair] = useState(false);

  // Lightbox Detail Modal state
  const [detailThemeId, setDetailThemeId] = useState<string | null>(null);
  const [detailPreviewUrl, setDetailPreviewUrl] = useState<string>('');
  const [loadingDetailPreview, setLoadingDetailPreview] = useState(false);
  const [detailToneOverride, setDetailToneOverride] = useState<{
    topColor: string;
    bottomColor: string;
  } | null>(null);
  const [detailBackdropStyle, setDetailBackdropStyle] = useState<BackdropGradientStyle | null>(null);

  const refresh = async () => {
    setLoadingCatalog(true);
    try {
      await pruneRemovedBuiltInThemeRecords(BUILT_IN_THEMES.map((t) => t.id));
      const items = await listStoredThemeRecords();
      setThemes(items);
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (openImportSignal > 0) {
      setEditingThemeName(null);
      setErrorInfo(null);
      setDetailThemeId(null);
      setViewMode('import');
    }
  }, [openImportSignal]);

  const builtInCount = themes.filter((t) => t.code === '// built-in theme').length;
  const customCount = themes.length - builtInCount;
  const filteredThemes = themes.filter((t) => {
    const isBuiltIn = t.code === '// built-in theme';
    if (filterSource === 'builtin') return isBuiltIn;
    if (filterSource === 'custom') return !isBuiltIn;
    return true;
  });

  const detailIndex = detailThemeId
    ? filteredThemes.findIndex((t) => t.id === detailThemeId)
    : -1;
  const detailRecord = detailIndex >= 0 ? filteredThemes[detailIndex] : null;
  const detailPlugin = detailThemeId ? ThemeRegistry.get(detailThemeId) ?? null : null;

  const openDetailModal = (themeId: string) => {
    setDetailThemeId(themeId);
    setDetailToneOverride(null);
    setDetailBackdropStyle(null);
  };

  const navigateDetail = (dir: -1 | 1) => {
    if (filteredThemes.length === 0 || detailIndex < 0) return;
    const nextIdx = (detailIndex + dir + filteredThemes.length) % filteredThemes.length;
    setDetailThemeId(filteredThemes[nextIdx].id);
    setDetailToneOverride(null);
    setDetailBackdropStyle(null);
  };

  useEffect(() => {
    const handleAndroidBack = (e: Event) => {
      if (detailThemeId) {
        e.preventDefault();
        setDetailThemeId(null);
      } else if (viewMode === 'import') {
        e.preventDefault();
        setViewMode('catalog');
      }
    };
    window.addEventListener('studio-android-back', handleAndroidBack);
    return () => window.removeEventListener('studio-android-back', handleAndroidBack);
  }, [detailThemeId, viewMode]);

  useEffect(() => {
    if (!detailThemeId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetailThemeId(null);
      } else if (e.key === 'ArrowLeft') {
        navigateDetail(-1);
      } else if (e.key === 'ArrowRight') {
        navigateDetail(1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  useEffect(() => {
    if (!detailPlugin) {
      setDetailPreviewUrl('');
      return;
    }
    let cancelled = false;
    setLoadingDetailPreview(true);
    const activeModalBackdrop =
      detailBackdropStyle ??
      (catalogBackdropStyle !== 'default' ? catalogBackdropStyle : undefined);
    renderThemePreviewDataUrl(
      detailPlugin,
      detailToneOverride?.topColor,
      detailToneOverride?.bottomColor,
      { hiRes: true, backdropStyle: activeModalBackdrop }
    )
      .then((url) => {
        if (!cancelled) {
          setDetailPreviewUrl(url);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetailPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [detailPlugin, detailToneOverride, detailBackdropStyle, catalogBackdropStyle]);

  const openImportPage = (prefillCode = '', themeName: string | null = null) => {
    setDetailThemeId(null);
    setCodeInput(prefillCode);
    setEditingThemeName(themeName);
    setErrorInfo(null);
    setStatus(null);
    setViewMode('import');
  };

  const handleValidateAndImport = async () => {
    setStatus(null);
    setErrorInfo(null);

    const outcome = await importAndSaveCustomTheme(codeInput);
    if (outcome.ok) {
      const extraPixelNote =
        outcome.capturedStickers && outcome.capturedStickers.length > 0
          ? ` & ${outcome.capturedStickers.length} elemen pixel otomatis tersimpan ke Stiker`
          : '';
      setStatus(
        `Tema "${outcome.theme.name}" (${outcome.theme.id}) lolos Sandbox Validator & Offscreen Test Render${extraPixelNote}.`
      );
      setCodeInput('');
      setEditingThemeName(null);
      await refresh();
      onThemesChanged();
      setViewMode('catalog');
    } else {
      setErrorInfo({
        message: outcome.error,
        aiRepairPrompt: outcome.aiRepairPrompt,
      });
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setCodeInput(text);
    setStatus(null);
    setErrorInfo(null);
  };

  const handleCopyRepair = async () => {
    if (!errorInfo) return;
    try {
      await navigator.clipboard.writeText(errorInfo.aiRepairPrompt);
      setCopiedRepair(true);
      setTimeout(() => setCopiedRepair(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDelete = async (id: string) => {
    await deleteCustomTheme(id);
    if (detailThemeId === id) {
      setDetailThemeId(null);
    }
    await refresh();
    onThemesChanged();
  };

  const handleDownloadJs = (rec: ThemeRecord) => {
    const blob = new Blob([rec.code], { type: 'application/javascript' });
    void saveBlobToDevice(blob, `${rec.id}.js`, {
      subfolder: 'Themes',
      dialogTitle: `Simpan ${rec.id}.js`,
    }).then((res) => {
      setStatus(`File tema "${rec.id}.js" disimpan ke ${res.savedPath}`);
    });
  };

  const handleBackupCustomThemes = () => {
    const customOnly = themes.filter((t) => t.code !== '// built-in theme');
    if (customOnly.length === 0) return;
    const payload = JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        themes: customOnly.map((t) => ({ id: t.id, name: t.name, code: t.code })),
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    void saveBlobToDevice(blob, 'ig-memory-custom-themes.json', {
      subfolder: 'Themes',
      dialogTitle: 'Backup Tema Custom (.json)',
    }).then((res) => {
      setStatus(`${customOnly.length} tema custom berhasil di-backup ke ${res.savedPath}`);
    });
  };

  const handleRestoreCustomThemes = async (file: File | undefined) => {
    if (!file) return;
    setStatus(null);
    setErrorInfo(null);
    try {
      const raw = JSON.parse(await file.text()) as {
        themes?: { code?: string }[];
      };
      const entries = Array.isArray(raw?.themes) ? raw.themes : [];
      let imported = 0;
      for (const entry of entries) {
        if (typeof entry.code === 'string' && entry.code.trim()) {
          const res = await importAndSaveCustomTheme(entry.code);
          if (res.ok) imported += 1;
        }
      }
      await refresh();
      onThemesChanged();
      setStatus(
        imported > 0
          ? `${imported} tema custom berhasil direstore dari backup JSON.`
          : 'Tidak ada tema valid yang ditemukan di file backup.'
      );
    } catch {
      setStatus('File backup JSON tidak valid atau rusak.');
    }
  };

  if (viewMode === 'import') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
        <header className="space-y-3 border-b border-[var(--color-rule)] pb-5">
          <button
            type="button"
            onClick={() => {
              setErrorInfo(null);
              setViewMode('catalog');
            }}
            className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-xs)] px-2.5 py-1 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Katalog</span>
          </button>

          <div>
            <h2 className="font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
              {editingThemeName
                ? `Edit Kode: ${editingThemeName}`
                : 'Import Plugin Tema (.js)'}
            </h2>
            <p className="mt-1 text-xs text-[var(--color-ink-2)]">
              Tempel atau unggah file <span className="font-mono-tech">.js</span> hasil AI. Validator otomatis menguji kontrak, render (4:5 / 2-Slide / 3-Grid / 6-Grid), dan menyimpan elemen pixel custom ke Stiker.
            </p>
          </div>
        </header>

        <section className="mt-6 space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tech text-[11px] tracking-wider text-[var(--color-ink-3)] uppercase">
              Import Kode Plugin
            </span>

            <div className="flex items-center gap-2">
              {codeInput.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setCodeInput('');
                    setErrorInfo(null);
                  }}
                  className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-xs)] px-2.5 py-1 text-xs"
                >
                  Bersihkan
                </button>
              )}

              <label className="studio-btn-ghost min-h-[32px] cursor-pointer rounded-[var(--radius-xs)] px-3 py-1 text-xs">
                <FileUp className="h-3.5 w-3.5" />
                <span>Upload .js</span>
                <input
                  type="file"
                  accept=".js,text/javascript,application/javascript"
                  className="hidden"
                  onChange={(e) => {
                    handleFileUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <textarea
            rows={16}
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder={`window.ThemeRegistry.register({\n  id: 'my-theme-01',\n  name: 'My Custom Theme',\n  engine: '2d',\n  format: 'single',\n  ...\n});`}
            className="studio-input max-h-[60dvh] min-h-[260px] resize-y rounded-[var(--radius-sm)] p-3.5 font-mono-tech text-xs leading-relaxed"
          />

          {errorInfo && (
            <div className="space-y-2.5 rounded-[var(--radius-xs)] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-4 text-xs text-[var(--color-danger)]">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="font-medium">{errorInfo.message}</p>
              </div>
              <button
                type="button"
                onClick={handleCopyRepair}
                className="studio-btn-primary min-h-[32px] rounded-[var(--radius-xs)] px-3 py-1 text-xs"
                data-state="error"
              >
                {copiedRepair ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Prompt Perbaikan Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin Error untuk AI</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[var(--color-rule)] pt-4">
            <button
              type="button"
              onClick={() => {
                setErrorInfo(null);
                setViewMode('catalog');
              }}
              className="studio-btn-ghost rounded-[var(--radius-sm)]"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!codeInput.trim()}
              onClick={handleValidateAndImport}
              className="studio-btn-primary rounded-[var(--radius-sm)]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Validasi &amp; Simpan Tema</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  const detailFormatSpec = detailPlugin
    ? getFormatSpec(detailPlugin.format ?? 'grid3')
    : null;
  const detailIsBuiltIn = detailRecord?.code === '// built-in theme';

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-col gap-4 border-b border-[var(--color-rule)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
            Katalog Tema
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            {themes.length} tema terdaftar ({builtInCount} built-in · {customCount} custom .js). Klik kartu untuk perbesar &amp; lihat detail.
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
          <div className="w-full sm:w-52">
            <StudioSelect<'default' | BackdropGradientStyle>
              ariaLabel="Pola Gradasi Live"
              value={catalogBackdropStyle}
              onChange={setCatalogBackdropStyle}
              options={[
                { value: 'default', label: 'Pola: Default Tema' },
                ...BACKDROP_GRADIENT_STYLES.map((g) => ({
                  value: g.id,
                  label: `Pola: ${g.label}`,
                  description: g.shortDesc,
                })),
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1 sm:w-60 sm:flex-none">
              <StudioSegmentedControl<SourceFilter>
                value={filterSource}
                onChange={setFilterSource}
                options={[
                  { value: 'all', label: 'Semua' },
                  { value: 'builtin', label: 'Built-in' },
                  { value: 'custom', label: 'Custom' },
                ]}
              />
            </div>

            <button
              type="button"
              onClick={() => openImportPage()}
              className="studio-btn-primary shrink-0 rounded-[var(--radius-sm)]"
            >
              <Plus className="h-4 w-4" />
              <span>Import Tema</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {customCount > 0 && (
              <button
                type="button"
                onClick={handleBackupCustomThemes}
                className="studio-btn-ghost min-h-[34px] rounded-[var(--radius-sm)] px-2.5 py-1 text-xs"
              >
                <Download className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                <span>Backup Custom ({customCount})</span>
              </button>
            )}
            <label className="studio-btn-ghost min-h-[34px] cursor-pointer rounded-[var(--radius-sm)] px-2.5 py-1 text-xs">
              <FileUp className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              <span>Restore .json</span>
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  void handleRestoreCustomThemes(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      </header>

      {status && (
        <div className="mt-5 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 px-4 py-2.5 text-xs text-[var(--color-ink)]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
          <span>{status}</span>
        </div>
      )}

      {loadingCatalog ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <ThemeCardSkeleton key={idx} />
          ))}
        </div>
      ) : filteredThemes.length === 0 ? (
        <div className="mt-8 rounded-[var(--radius-sm)] border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-paper-2)]/40 px-6 py-14 text-center">
          <p className="font-display text-xl text-[var(--color-ink)]">
            {filterSource === 'custom'
              ? 'Belum ada tema custom (.js).'
              : 'Katalog tema masih kosong.'}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Buat prompt di <strong>AI Prompt Builder</strong> lalu klik tombol di bawah untuk mengimpor kode `.js` hasilnya.
          </p>
          <button
            type="button"
            onClick={() => openImportPage()}
            className="studio-btn-primary mt-4 rounded-[var(--radius-sm)]"
          >
            <Plus className="h-4 w-4" />
            <span>Import Tema Pertama</span>
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-5 lg:grid-cols-3">
          {filteredThemes.map((t) => {
            const isBuiltIn = t.code === '// built-in theme';
            const plugin = ThemeRegistry.get(t.id);
            const isWide = (plugin?.format ?? 'grid3') !== 'single';
            return (
              <div
                key={t.id}
                className={`flex flex-col justify-between overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] transition-colors hover:border-[var(--color-rule-strong)] ${
                  isWide ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                {plugin ? (
                  <ThemePreviewCard
                    theme={plugin}
                    backdropStyle={
                      catalogBackdropStyle !== 'default' ? catalogBackdropStyle : undefined
                    }
                    onSelect={() => openDetailModal(t.id)}
                  />
                ) : (
                  <div className="p-4">
                    <h3 className="font-display text-lg font-semibold text-[var(--color-ink)]">
                      {t.name}
                    </h3>
                    <p className="mt-0.5 font-mono-tech text-[11px] text-[var(--color-ink-3)]">
                      {t.id} · {t.engine.toUpperCase()}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 border-t border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 px-3 py-2">
                  <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-1.5 py-0.5 font-mono-tech text-[9px] uppercase text-[var(--color-ink-2)]">
                    {isBuiltIn ? 'BUILT-IN' : 'CUSTOM .JS'}
                  </span>

                  <div className="flex items-center gap-1">
                    {plugin && (
                      <button
                        type="button"
                        onClick={() => openDetailModal(t.id)}
                        className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-2 py-0.5 text-[11px]"
                      >
                        <Maximize2 className="h-3 w-3" />
                        <span>Detail</span>
                      </button>
                    )}
                    {!isBuiltIn && (
                      <>
                        <button
                          type="button"
                          onClick={() => openImportPage(t.code, t.name)}
                          className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-2 py-0.5 text-[11px]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadJs(t)}
                          aria-label={`Download ${t.id}.js`}
                          className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-2"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(t.id)}
                          aria-label={`Hapus tema ${t.id}`}
                          className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-2 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Theme Detail Lightbox Modal */}
      {detailThemeId && detailPlugin && detailFormatSpec && (
        <div
          className="studio-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 md:items-center md:p-6"
          onClick={() => setDetailThemeId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Detail tema ${detailPlugin.name}`}
            onClick={(e) => e.stopPropagation()}
            className="studio-drawer-enter flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[20px] border border-b-0 border-[var(--color-rule-strong)] bg-[var(--color-paper)] pb-[var(--safe-bottom)] shadow-2xl md:max-h-[92vh] md:rounded-[var(--radius-sm)] md:border-b md:pb-0"
          >
            <div className="flex shrink-0 justify-center bg-[var(--color-paper-2)] pt-2.5 pb-1 md:hidden">
              <span className="h-1 w-10 rounded-full bg-[var(--color-ink-3)]/40" aria-hidden="true" />
            </div>
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[11px] text-[var(--color-ink-3)]">
                  {detailIndex + 1} / {filteredThemes.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => navigateDetail(-1)}
                    aria-label="Tema sebelumnya"
                    className="studio-btn-ghost min-h-[30px] rounded-[var(--radius-xs)] px-2 py-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateDetail(1)}
                    aria-label="Tema berikutnya"
                    className="studio-btn-ghost min-h-[30px] rounded-[var(--radius-xs)] px-2 py-1"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDetailThemeId(null)}
                aria-label="Tutup detail tema"
                className="studio-btn-ghost min-h-[30px] rounded-[var(--radius-xs)] px-2.5 py-1 text-xs"
              >
                <X className="h-4 w-4" />
                <span className="hidden sm:inline">Tutup</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="grid flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
              {/* Left: Large Visual Stage + Live Tone Tester */}
              <div className="flex flex-col justify-between border-b border-[var(--color-rule)] bg-[var(--color-mat)] p-4 sm:p-6 lg:border-r lg:border-b-0">
                <div className="drafting-mat flex flex-1 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-rule)] p-4">
                  {loadingDetailPreview || !detailPreviewUrl ? (
                    <div
                      aria-hidden="true"
                      className="studio-skeleton aspect-[4/5] w-full max-w-[320px] rounded-[var(--radius-sm)]"
                    />
                  ) : (
                    <img
                      src={detailPreviewUrl}
                      alt={`Preview besar ${detailPlugin.name}`}
                      className="max-h-[58vh] w-auto max-w-full border border-[var(--color-rule-strong)] object-contain shadow-md"
                    />
                  )}
                </div>

                {/* Live 10-Preset Tone Tester + 7 Gradient Patterns */}
                <div className="mt-4 space-y-3 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                        Coba Tone Warna Live
                      </span>
                      {(detailToneOverride || detailBackdropStyle) && (
                        <button
                          type="button"
                          onClick={() => {
                            setDetailToneOverride(null);
                            setDetailBackdropStyle(null);
                          }}
                          className="font-mono-tech text-[10px] text-[var(--color-accent)] underline cursor-pointer"
                        >
                          Reset Default
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ROMANTIC_TONE_PRESETS.map((preset) => {
                        const active =
                          detailToneOverride?.topColor === preset.topColor &&
                          detailToneOverride?.bottomColor === preset.bottomColor;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            title={preset.label}
                            onClick={() =>
                              setDetailToneOverride({
                                topColor: preset.topColor,
                                bottomColor: preset.bottomColor,
                              })
                            }
                            className={`h-6 w-6 rounded-[var(--radius-xs)] border transition-transform cursor-pointer ${
                              active
                                ? 'scale-110 border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]/40'
                                : 'border-black/20 hover:scale-105'
                            }`}
                            style={{
                              background: `linear-gradient(135deg, ${preset.topColor}, ${preset.bottomColor})`,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[var(--color-rule)] pt-2.5">
                    <span className="block font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                      Coba Pola Gradasi Live
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {BACKDROP_GRADIENT_STYLES.map((g) => {
                        const currentStyle =
                          detailBackdropStyle ??
                          (catalogBackdropStyle !== 'default'
                            ? catalogBackdropStyle
                            : detailPlugin.defaultBackdropStyle ?? 'vertical-smooth');
                        const active = currentStyle === g.id;
                        const topC = detailToneOverride?.topColor ?? detailPlugin.defaultTopColor;
                        const botC =
                          detailToneOverride?.bottomColor ?? detailPlugin.defaultBottomColor;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setDetailBackdropStyle(g.id)}
                            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                                : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-[3px] border border-black/15"
                              style={{
                                background: getBackdropStyleCss(g.id, topC, botC),
                              }}
                            />
                            <span>{g.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Metadata, Slots, Fields & Actions */}
              <div className="flex flex-col justify-between space-y-5 p-5 sm:p-6">
                <div className="space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 font-mono-tech text-[10px] uppercase text-[var(--color-ink-2)]">
                        {detailIsBuiltIn ? 'BUILT-IN' : 'CUSTOM .JS'}
                      </span>
                      <span className="rounded-[var(--radius-xs)] border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/10 px-2 py-0.5 font-mono-tech text-[10px] uppercase text-[var(--color-accent)]">
                        {detailPlugin.engine === '3d' ? '3D THREE.JS' : '2D KONVA'}
                      </span>
                    </div>

                    <h3 className="font-display mt-2.5 text-2xl font-semibold text-[var(--color-ink)]">
                      {detailPlugin.name}
                    </h3>
                    <p className="mt-0.5 font-mono-tech text-xs text-[var(--color-ink-3)]">
                      {detailPlugin.id}
                    </p>
                  </div>

                  {/* Specs Grid */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-2.5">
                      <p className="font-mono-tech text-[10px] text-[var(--color-ink-3)] uppercase">
                        Format &amp; Dimensi
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[var(--color-ink)]">
                        {detailFormatSpec.label}
                      </p>
                      <p className="font-mono-tech text-[10px] text-[var(--color-ink-2)]">
                        {detailFormatSpec.dimensionsLabel}
                      </p>
                    </div>

                    <div className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-2.5">
                      <p className="font-mono-tech text-[10px] text-[var(--color-ink-3)] uppercase">
                        Elemen Tema
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[var(--color-ink)]">
                        {detailPlugin.slots.length} Slot Foto
                      </p>
                      <p className="font-mono-tech text-[10px] text-[var(--color-ink-2)]">
                        {detailPlugin.fields.length === 0
                          ? 'Tanpa Teks (Visual)'
                          : `${detailPlugin.fields.length} Field Teks`}
                      </p>
                    </div>
                  </div>

                  {/* Default Palette */}
                  <div className="space-y-1.5">
                    <span className="block font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                      Palet Default
                    </span>
                    <div className="flex items-center gap-2.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-2.5">
                      <span
                        className="h-6 w-12 shrink-0 rounded-[var(--radius-xs)] border border-black/15"
                        style={{
                          background: `linear-gradient(90deg, ${detailPlugin.defaultTopColor}, ${detailPlugin.defaultBottomColor})`,
                        }}
                      />
                      <span className="font-mono-tech text-xs text-[var(--color-ink-2)]">
                        {detailPlugin.defaultTopColor} → {detailPlugin.defaultBottomColor}
                      </span>
                    </div>
                  </div>

                  {/* Slots List */}
                  <div className="space-y-1.5">
                    <span className="block font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                      Daftar Slot Foto ({detailPlugin.slots.length})
                    </span>
                    <div className="divide-y divide-[var(--color-rule)] rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
                      {detailPlugin.slots.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--color-ink)]">
                              {s.label}
                            </p>
                            <p className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                              {s.id}
                            </p>
                          </div>
                          <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] px-1.5 py-0.5 font-mono-tech text-[9px] uppercase text-[var(--color-ink-2)]">
                            {s.required ? 'Wajib' : 'Opsional'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Text Fields Info */}
                  <div className="space-y-1.5">
                    <span className="block font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                      Teks Bawaan
                    </span>
                    {detailPlugin.fields.length === 0 ? (
                      <p className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 px-3 py-2 text-xs text-[var(--color-ink-2)]">
                        Bebas kata-kata (fokus visual/pixel). Anda tetap bisa menambah teks bebas di Editor Kanvas.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {detailPlugin.fields.map((f) => (
                          <span
                            key={f.id}
                            className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 px-2 py-1 text-[11px] text-[var(--color-ink-2)]"
                          >
                            {f.label} (<span className="font-mono-tech">{f.id}</span>)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="space-y-2 border-t border-[var(--color-rule)] pt-4">
                  {onUseTheme && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = detailPlugin.id;
                        setDetailThemeId(null);
                        onUseTheme(targetId);
                      }}
                      className="studio-btn-primary w-full rounded-[var(--radius-sm)] py-2.5"
                    >
                      <Play className="h-4 w-4" />
                      <span>Gunakan Tema Ini</span>
                    </button>
                  )}

                  {!detailIsBuiltIn && detailRecord && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openImportPage(detailRecord.code, detailRecord.name)}
                        className="studio-btn-ghost flex-1 rounded-[var(--radius-sm)]"
                      >
                        Edit Kode
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadJs(detailRecord)}
                        className="studio-btn-ghost rounded-[var(--radius-sm)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>.js</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(detailRecord.id)}
                        className="studio-btn-ghost rounded-[var(--radius-sm)] text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
