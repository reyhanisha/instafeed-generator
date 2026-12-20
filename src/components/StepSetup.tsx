import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ArrowUpDown,
  Check,
  Palette,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BACKDROP_GRADIENT_STYLES,
  ROMANTIC_TONE_PRESETS,
  getBackdropStyleCss,
} from '../engine/romanticProps';
import type {
  BackdropGradientStyle,
  ProjectRecord,
  SeamType,
  ThemePlugin,
} from '../types/studio';
import { StudioSelect } from './StudioFormControls';
import { ThemePreviewCard } from './ThemePreviewCard';

interface StepSetupProps {
  project: ProjectRecord;
  themes: ThemePlugin[];
  allProjects: ProjectRecord[];
  onChange: (patch: Partial<ProjectRecord>) => void;
  onNext: () => void;
}

type ThemeFilter = 'all' | 'fullbleed' | 'single' | 'multi' | '3d';

const SEAM_TYPES: { value: SeamType; label: string }[] = [
  { value: 'smooth-gradient', label: 'Smooth Gradient' },
  { value: 'grain-fade', label: 'Grain Fade' },
  { value: 'divider-line', label: 'Divider Line' },
];

const THEME_FILTER_PILLS: { id: ThemeFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'fullbleed', label: 'Full-Bleed' },
  { id: 'single', label: 'Bingkai 4:5' },
  { id: 'multi', label: 'Multi-Grid' },
  { id: '3d', label: '3D' },
];

function isFullBleedTheme(theme: ThemePlugin): boolean {
  return theme.id.startsWith('fullbleed-');
}

export function StepSetup({
  project,
  themes,
  allProjects,
  onChange,
  onNext,
}: StepSetupProps) {
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [mobileToneDrawerOpen, setMobileToneDrawerOpen] = useState(false);

  const otherProjects = allProjects.filter((p) => p.id !== project.id);
  const activeBackdropStyle: BackdropGradientStyle = project.backdropStyle ?? 'vertical-smooth';
  const activeBackdropMeta =
    BACKDROP_GRADIENT_STYLES.find((item) => item.id === activeBackdropStyle) ??
    BACKDROP_GRADIENT_STYLES[0];
  const selectedTheme = themes.find((t) => t.id === project.themeId) ?? themes[0];

  // Debounce live card preview re-renders while dragging color pickers
  const [previewParams, setPreviewParams] = useState({
    top: project.seamTopConfig.color,
    bottom: project.seamBottomConfig.color,
    style: activeBackdropStyle,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPreviewParams({
        top: project.seamTopConfig.color,
        bottom: project.seamBottomConfig.color,
        style: activeBackdropStyle,
      });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [project.seamTopConfig.color, project.seamBottomConfig.color, activeBackdropStyle]);

  const applyTonePreset = (topColor: string, bottomColor: string) => {
    onChange({
      seamTopConfig: { ...project.seamTopConfig, color: topColor },
      seamBottomConfig: { ...project.seamBottomConfig, color: bottomColor },
    });
  };

  const handleSwapColors = () => {
    onChange({
      seamTopConfig: { ...project.seamTopConfig, color: project.seamBottomConfig.color },
      seamBottomConfig: { ...project.seamBottomConfig, color: project.seamTopConfig.color },
    });
  };

  const handleSeamTypeChange = (nextType: SeamType) => {
    onChange({
      seamTopConfig: { ...project.seamTopConfig, type: nextType },
      seamBottomConfig: { ...project.seamBottomConfig, type: nextType },
    });
  };

  const handleSelectTheme = (theme: ThemePlugin) => {
    const nextTexts = { ...(project.texts || {}) };
    for (const f of theme.fields) {
      if (nextTexts[f.id] === undefined) {
        nextTexts[f.id] = f.default;
      }
    }
    onChange({
      themeId: theme.id,
      format: theme.format ?? 'single',
      texts: nextTexts,
    });
  };

  const fullBleedThemes = themes.filter(
    (t) => isFullBleedTheme(t) && (t.format ?? 'grid3') === 'single' && t.engine !== '3d'
  );
  const framedSingleThemes = themes.filter(
    (t) => !isFullBleedTheme(t) && (t.format ?? 'grid3') === 'single' && t.engine !== '3d'
  );
  const multiThemes = themes.filter((t) => (t.format ?? 'grid3') !== 'single' && t.engine !== '3d');
  const threeDThemes = themes.filter((t) => t.engine === '3d');
  const multiAnd3DThemes = [...multiThemes, ...threeDThemes];

  const renderToneAndGradientControls = (hideProjectTitle = false) => (
    <div className="divide-y divide-[var(--color-rule)]">
      {!hideProjectTitle && (
        <section className="space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
              01 · Identitas Proyek
            </h3>
            {selectedTheme && (
              <span className="truncate rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--color-accent)]">
                {selectedTheme.name}
              </span>
            )}
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--color-ink-2)]">
              Judul Proyek (Folder Export)
            </span>
            <input
              type="text"
              value={project.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Misal: Kencan Sore"
              className="studio-input"
            />
          </label>
        </section>
      )}

      {/* Efek Gradasi (7 Variasi) */}
      <section className="space-y-3 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>02 · Efek Gradasi</span>
          </h3>
          <span className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
            {BACKDROP_GRADIENT_STYLES.length} GAYA
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {BACKDROP_GRADIENT_STYLES.map((item) => {
            const active = activeBackdropStyle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange({ backdropStyle: item.id })}
                className={`flex min-h-[48px] items-center gap-2.5 rounded-[var(--radius-sm)] border p-2 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 ring-1 ring-[var(--color-accent)]/30'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 hover:border-[var(--color-rule-strong)]'
                }`}
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-[var(--radius-xs)] border border-[var(--color-rule-strong)]"
                  style={{
                    background: getBackdropStyleCss(
                      item.id,
                      project.seamTopConfig.color,
                      project.seamBottomConfig.color
                    ),
                  }}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold text-[var(--color-ink)]">
                    {item.label}
                  </span>
                  <span className="block truncate text-[9px] text-[var(--color-ink-3)]">
                    {item.shortDesc}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tone Warna & Seam */}
      <section className="space-y-3.5 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
            03 · Tone Warna &amp; Seam
          </h3>
          <button
            type="button"
            onClick={handleSwapColors}
            className="studio-btn-ghost min-h-[30px] rounded-[var(--radius-xs)] px-2.5 py-0.5 text-[11px]"
            title="Tukar warna atas & bawah"
          >
            <ArrowUpDown className="h-3 w-3" />
            <span>Tukar</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {ROMANTIC_TONE_PRESETS.map((preset) => {
            const isActive =
              preset.topColor.toLowerCase() === project.seamTopConfig.color.toLowerCase() &&
              preset.bottomColor.toLowerCase() === project.seamBottomConfig.color.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyTonePreset(preset.topColor, preset.bottomColor)}
                className={`flex min-h-[38px] items-center gap-2 rounded-[var(--radius-xs)] border px-2.5 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 font-medium text-[var(--color-ink)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                }`}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-[4px] border border-[var(--color-rule-strong)]"
                  style={{
                    background: `linear-gradient(to bottom, ${preset.topColor}, ${preset.bottomColor})`,
                  }}
                />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--color-rule)] pt-3">
          <label className="space-y-1">
            <span className="block font-mono-tech text-[10px] uppercase text-[var(--color-ink-3)]">
              Warna Atas
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={project.seamTopConfig.color}
                onChange={(e) =>
                  onChange({
                    seamTopConfig: { ...project.seamTopConfig, color: e.target.value },
                  })
                }
                className="h-9 w-9 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
              />
              <input
                type="text"
                value={project.seamTopConfig.color}
                onChange={(e) =>
                  onChange({
                    seamTopConfig: { ...project.seamTopConfig, color: e.target.value },
                  })
                }
                className="studio-input min-w-0 font-mono-tech text-xs"
              />
            </div>
          </label>

          <label className="space-y-1">
            <span className="block font-mono-tech text-[10px] uppercase text-[var(--color-ink-3)]">
              Warna Bawah
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={project.seamBottomConfig.color}
                onChange={(e) =>
                  onChange({
                    seamBottomConfig: { ...project.seamBottomConfig, color: e.target.value },
                  })
                }
                className="h-9 w-9 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
              />
              <input
                type="text"
                value={project.seamBottomConfig.color}
                onChange={(e) =>
                  onChange({
                    seamBottomConfig: { ...project.seamBottomConfig, color: e.target.value },
                  })
                }
                className="studio-input min-w-0 font-mono-tech text-xs"
              />
            </div>
          </label>
        </div>

        <div className="space-y-1">
          <span className="block font-mono-tech text-[10px] uppercase text-[var(--color-ink-3)]">
            Tipe Transisi Seam
          </span>
          <StudioSelect<SeamType>
            ariaLabel="Tipe Transisi Seam"
            value={project.seamTopConfig.type}
            onChange={handleSeamTypeChange}
            options={SEAM_TYPES}
            direction="up"
          />
        </div>

        {otherProjects.length > 0 && (
          <div className="border-t border-[var(--color-rule)] pt-3">
            <span className="block text-[11px] font-medium text-[var(--color-ink-2)]">
              Sambung dari Proyek Lain:
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {otherProjects.slice(0, 4).map((other) => (
                <button
                  key={other.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      seamTopConfig: {
                        ...project.seamTopConfig,
                        color: other.seamBottomConfig.color,
                      },
                    })
                  }
                  className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-xs)] px-2.5 py-1 text-[11px]"
                >
                  <span
                    className="h-3 w-3 rounded-full border border-[var(--color-rule-strong)]"
                    style={{ backgroundColor: other.seamBottomConfig.color }}
                  />
                  <span className="max-w-[120px] truncate">{other.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 pb-24 sm:px-8 sm:py-8 lg:pb-8">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--color-rule)] pb-4 sm:pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[var(--color-ink)] sm:text-3xl">
            Setup Tema &amp; Gaya Gradasi
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Pilih layout tema (termasuk gaya <strong>Full-Bleed</strong> foto penuh), lalu sesuaikan tone &amp; efek gradasi.
          </p>
        </div>

        <button type="button" onClick={onNext} className="studio-btn-primary hidden lg:inline-flex">
          <span>Buka Kanvas Workbench</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      {/* Mobile Compact Setup Strip: Nama Proyek + Trigger Drawer Tone & Gradasi */}
      <div className="mt-4 space-y-2.5 rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3 lg:hidden">
        <div className="flex items-end gap-2">
          <label className="min-w-0 flex-1 space-y-1">
            <span className="block font-mono-tech text-[10px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
              Judul Proyek
            </span>
            <input
              type="text"
              value={project.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Misal: First Pict"
              className="studio-input"
            />
          </label>

          <button
            type="button"
            onClick={() => setMobileToneDrawerOpen(true)}
            className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule-strong)] bg-[var(--color-paper-2)] px-3 py-2 text-left text-xs font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] cursor-pointer"
          >
            <span
              className="h-5 w-5 shrink-0 rounded-full border border-black/15"
              style={{
                background: getBackdropStyleCss(
                  activeBackdropStyle,
                  project.seamTopConfig.color,
                  project.seamBottomConfig.color
                ),
              }}
            />
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>Tone</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid items-start gap-6 lg:mt-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Desktop Left Sticky Workbench */}
        <aside className="hidden overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] lg:sticky lg:top-20 lg:block">
          {renderToneAndGradientControls(false)}
        </aside>

        {/* Right / Main: Organized Theme Gallery (First on Mobile!) */}
        <section className="min-w-0 space-y-4 sm:space-y-5">
          {/* Filter Bar */}
          <div className="space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:space-y-0 sm:px-4 sm:py-3">
            <div>
              <h3 className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                Pilih Tema ({themes.length} Tersedia)
              </h3>
              <p className="text-[11px] text-[var(--color-ink-2)]">
                Tap kartu untuk memilih; preview otomatis mengikuti warna aktif.
              </p>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
              {THEME_FILTER_PILLS.map((pill) => {
                const active = themeFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setThemeFilter(pill.id)}
                    className={`min-h-[36px] shrink-0 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                        : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          {themeFilter === 'all' && (
            <div className="space-y-6">
              {fullBleedThemes.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-accent)] uppercase">
                      Full-Bleed · Foto Penuh + Seam Halus ({fullBleedThemes.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                    {fullBleedThemes.map((t) => (
                      <ThemePreviewCard
                        key={t.id}
                        theme={t}
                        selected={t.id === project.themeId}
                        seamTopOverride={previewParams.top}
                        seamBottomOverride={previewParams.bottom}
                        backdropStyle={previewParams.style}
                        onSelect={() => handleSelectTheme(t)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {framedSingleThemes.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
                      Bingkai &amp; Kolase 4:5 ({framedSingleThemes.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                    {framedSingleThemes.map((t) => (
                      <ThemePreviewCard
                        key={t.id}
                        theme={t}
                        selected={t.id === project.themeId}
                        seamTopOverride={previewParams.top}
                        seamBottomOverride={previewParams.bottom}
                        backdropStyle={previewParams.style}
                        onSelect={() => handleSelectTheme(t)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {multiAnd3DThemes.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
                      Banner Multi-Grid &amp; 3D ({multiAnd3DThemes.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                    {multiAnd3DThemes.map((t) => (
                      <ThemePreviewCard
                        key={t.id}
                        theme={t}
                        selected={t.id === project.themeId}
                        seamTopOverride={previewParams.top}
                        seamBottomOverride={previewParams.bottom}
                        backdropStyle={previewParams.style}
                        onSelect={() => handleSelectTheme(t)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {themeFilter === 'fullbleed' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {fullBleedThemes.map((t) => (
                <ThemePreviewCard
                  key={t.id}
                  theme={t}
                  selected={t.id === project.themeId}
                  seamTopOverride={previewParams.top}
                  seamBottomOverride={previewParams.bottom}
                  backdropStyle={previewParams.style}
                  onSelect={() => handleSelectTheme(t)}
                />
              ))}
            </div>
          )}

          {themeFilter === 'single' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {framedSingleThemes.map((t) => (
                <ThemePreviewCard
                  key={t.id}
                  theme={t}
                  selected={t.id === project.themeId}
                  seamTopOverride={previewParams.top}
                  seamBottomOverride={previewParams.bottom}
                  backdropStyle={previewParams.style}
                  onSelect={() => handleSelectTheme(t)}
                />
              ))}
            </div>
          )}

          {themeFilter === 'multi' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {multiThemes.map((t) => (
                <ThemePreviewCard
                  key={t.id}
                  theme={t}
                  selected={t.id === project.themeId}
                  seamTopOverride={previewParams.top}
                  seamBottomOverride={previewParams.bottom}
                  backdropStyle={previewParams.style}
                  onSelect={() => handleSelectTheme(t)}
                />
              ))}
            </div>
          )}

          {themeFilter === '3d' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {threeDThemes.map((t) => (
                <ThemePreviewCard
                  key={t.id}
                  theme={t}
                  selected={t.id === project.themeId}
                  seamTopOverride={previewParams.top}
                  seamBottomOverride={previewParams.bottom}
                  backdropStyle={previewParams.style}
                  onSelect={() => handleSelectTheme(t)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Mobile Fixed Bottom Bar: Selected Theme + Next CTA (portaled to body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--color-rule-strong)] bg-[var(--color-paper)]/96 px-3 py-2.5 pb-[calc(0.625rem+var(--safe-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.14)] backdrop-blur-md lg:hidden">
            <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => setMobileToneDrawerOpen(true)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
              >
                <span
                  className="h-9 w-9 shrink-0 rounded-[var(--radius-xs)] border border-[var(--color-rule-strong)]"
                  style={{
                    background: getBackdropStyleCss(
                      activeBackdropStyle,
                      project.seamTopConfig.color,
                      project.seamBottomConfig.color
                    ),
                  }}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[var(--color-ink)]">
                    {selectedTheme?.name ?? 'Pilih Tema'}
                  </p>
                  <p className="truncate font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                    {activeBackdropMeta.label} · Tap untuk atur tone
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={onNext}
                className="studio-btn-primary shrink-0 px-3.5"
              >
                <span>Lanjut Kanvas</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Bottom Drawer: Tone Warna & Efek Gradasi (portaled to body) */}
      {mobileToneDrawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="studio-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 lg:hidden"
            onClick={() => setMobileToneDrawerOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Atur Tone Warna & Efek Gradasi"
              onClick={(e) => e.stopPropagation()}
              className="studio-drawer-enter flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[20px] border-t border-[var(--color-rule-strong)] bg-[var(--color-paper)] pb-[var(--safe-bottom)] shadow-2xl"
            >
              <div className="flex shrink-0 justify-center pt-2.5 pb-1">
                <span className="h-1 w-10 rounded-full bg-[var(--color-ink-3)]/40" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between border-b border-[var(--color-rule)] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-[var(--color-accent)]" />
                  <span className="text-sm font-bold text-[var(--color-ink)]">
                    Tone Warna &amp; Efek Gradasi
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileToneDrawerOpen(false)}
                  aria-label="Tutup drawer tone"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-rule)] text-[var(--color-ink-2)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                {renderToneAndGradientControls(true)}
              </div>

              <div className="border-t border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3">
                <button
                  type="button"
                  onClick={() => setMobileToneDrawerOpen(false)}
                  className="studio-btn-primary w-full"
                >
                  <Check className="h-4 w-4" />
                  <span>Terapkan &amp; Lihat Preview Tema</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
