import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpDown, Sparkles } from 'lucide-react';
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
import { StudioSegmentedControl, StudioSelect } from './StudioFormControls';
import { ThemePreviewCard } from './ThemePreviewCard';

interface StepSetupProps {
  project: ProjectRecord;
  themes: ThemePlugin[];
  allProjects: ProjectRecord[];
  onChange: (patch: Partial<ProjectRecord>) => void;
  onNext: () => void;
}

type ThemeFilter = 'all' | 'single' | 'multi' | '3d';

const SEAM_TYPES: { value: SeamType; label: string }[] = [
  { value: 'smooth-gradient', label: 'Smooth Gradient' },
  { value: 'grain-fade', label: 'Grain Fade' },
  { value: 'divider-line', label: 'Divider Line' },
];

export function StepSetup({
  project,
  themes,
  allProjects,
  onChange,
  onNext,
}: StepSetupProps) {
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');

  const otherProjects = allProjects.filter((p) => p.id !== project.id);
  const activeBackdropStyle: BackdropGradientStyle = project.backdropStyle ?? 'vertical-smooth';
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

  const singleThemes = themes.filter((t) => (t.format ?? 'grid3') === 'single' && t.engine !== '3d');
  const multiThemes = themes.filter((t) => (t.format ?? 'grid3') !== 'single' && t.engine !== '3d');
  const threeDThemes = themes.filter((t) => t.engine === '3d');
  const multiAnd3DThemes = [...multiThemes, ...threeDThemes];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-rule)] pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[var(--color-ink)] sm:text-3xl">
            Setup Tema &amp; Gaya Gradasi
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Atur tone warna dan efek gradasi di panel kiri, lalu pilih layout tema di sebelah kanan.
          </p>
        </div>

        <button type="button" onClick={onNext} className="studio-btn-primary">
          <span>Buka Kanvas Workbench</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left: Sticky Configuration Workbench */}
        <aside className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] divide-y divide-[var(--color-rule)] lg:sticky lg:top-20">
          {/* 01 · Identitas Proyek */}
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

          {/* 02 · Efek Gradasi (7 Variasi) */}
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
                    className={`flex items-center gap-2.5 rounded-[var(--radius-sm)] border p-2 text-left transition-all cursor-pointer ${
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

          {/* 03 · Tone Warna & Seam */}
          <section className="space-y-3.5 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                03 · Tone Warna &amp; Seam
              </h3>
              <button
                type="button"
                onClick={handleSwapColors}
                className="studio-btn-ghost min-h-[26px] rounded-[var(--radius-xs)] px-2 py-0.5 text-[10px]"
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
                    className={`flex min-h-[32px] items-center gap-2 rounded-[var(--radius-xs)] border px-2 py-1 text-left text-[11px] transition-colors cursor-pointer ${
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

            {/* Compact Dual Color Pickers */}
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
                    className="h-8 w-8 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={project.seamTopConfig.color}
                    onChange={(e) =>
                      onChange({
                        seamTopConfig: { ...project.seamTopConfig, color: e.target.value },
                      })
                    }
                    className="studio-input min-w-0 py-1 font-mono-tech text-[11px]"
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
                    className="h-8 w-8 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={project.seamBottomConfig.color}
                    onChange={(e) =>
                      onChange({
                        seamBottomConfig: { ...project.seamBottomConfig, color: e.target.value },
                      })
                    }
                    className="studio-input min-w-0 py-1 font-mono-tech text-[11px]"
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
                      className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-2 py-0.5 text-[10px]"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-[var(--color-rule-strong)]"
                        style={{ backgroundColor: other.seamBottomConfig.color }}
                      />
                      <span className="max-w-[110px] truncate">{other.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </aside>

        {/* Right: Organized Theme Gallery */}
        <section className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-3">
            <div>
              <h3 className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                Pilih Tema ({themes.length} Tersedia)
              </h3>
              <p className="text-[11px] text-[var(--color-ink-2)]">
                Preview kartu otomatis mengikuti warna &amp; efek gradasi aktif.
              </p>
            </div>

            <div className="w-full sm:w-80">
              <StudioSegmentedControl<ThemeFilter>
                value={themeFilter}
                onChange={setThemeFilter}
                options={[
                  { value: 'all', label: 'Semua' },
                  { value: 'single', label: '4:5 Post' },
                  { value: 'multi', label: 'Multi-Grid' },
                  { value: '3d', label: '3D' },
                ]}
              />
            </div>
          </div>

          {themeFilter === 'all' && (
            <div className="space-y-6">
              {singleThemes.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
                      Post Tunggal 4:5 ({singleThemes.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {singleThemes.map((t) => (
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
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

          {themeFilter === 'single' && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {singleThemes.map((t) => (
                <ThemePreviewCard
                  key={t.id}
                  theme={t}
                  selected={t.id === project.themeId}
                  seamTopOverride={project.seamTopConfig.color}
                  seamBottomOverride={project.seamBottomConfig.color}
                  backdropStyle={activeBackdropStyle}
                  onSelect={() => handleSelectTheme(t)}
                />
              ))}
            </div>
          )}

          {themeFilter === 'multi' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {multiThemes.map((t) => (
                <ThemePreviewCard
                  key={t.id}
                  theme={t}
                  selected={t.id === project.themeId}
                  seamTopOverride={project.seamTopConfig.color}
                  seamBottomOverride={project.seamBottomConfig.color}
                  backdropStyle={activeBackdropStyle}
                  onSelect={() => handleSelectTheme(t)}
                />
              ))}
            </div>
          )}

          {themeFilter === '3d' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {threeDThemes.map((t) => (
                <ThemePreviewCard
                  key={t.id}
                  theme={t}
                  selected={t.id === project.themeId}
                  seamTopOverride={project.seamTopConfig.color}
                  seamBottomOverride={project.seamBottomConfig.color}
                  backdropStyle={activeBackdropStyle}
                  onSelect={() => handleSelectTheme(t)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
