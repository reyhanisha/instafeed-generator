import { useEffect, useState } from 'react';
import {
  Check,
  Columns2,
  Copy,
  Grid3x3,
  History,
  Layers,
  LayoutGrid,
  Plus,
  RectangleVertical,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { listStoredAssets } from '../engine/assetManager';
import { getFormatSpec } from '../engine/bannerEngine';
import { BUILTIN_FONTS, listStoredFonts } from '../engine/fontManager';
import {
  ART_DIRECTION_PRESETS,
  buildThemePrompt,
  deletePromptHistory,
  listPromptHistory,
  sanitizeThemeId,
  savePromptHistory,
  summarizeRegisteredThemes,
  type ArtDirectionPreset,
  type ExistingThemeSummary,
  type PromptFormData,
  type PromptTextFieldSpec,
} from '../engine/promptBuilder';
import {
  BACKDROP_GRADIENT_STYLES,
  ROMANTIC_TONE_PRESETS,
  getBackdropStyleCss,
} from '../engine/romanticProps';
import { ThemeRegistry } from '../engine/themeRegistry';
import type {
  AssetRecord,
  BackdropGradientStyle,
  FontRecord,
  PromptHistoryRecord,
} from '../types/studio';
import {
  StudioSegmentedControl,
  StudioSelect,
  StudioSwitch,
} from './StudioFormControls';
import { PromptHistorySkeleton } from './StudioSkeleton';

const DEFAULT_FORM: PromptFormData = {
  themeName: 'Blue Pixel Memory',
  themeId: 'blue-pixel-memory-01',
  format: 'single',
  engine: '2d',
  artDirection: 'fresh-blue-pixel-couple',
  seamTopColor: '#1D5BFF',
  seamBottomColor: '#60A5FA',
  backdropStyle: 'vertical-smooth',
  slotCount: 2,
  slotStyleNotes:
    '1 foto utama bentuk arch/scallop + 1 foto kecil bentuk stamp/polaroid dengan komposisi baru, dihias pixel-art lucu custom.',
  noTextMode: true,
  textFields: [],
  includeExistingThemes: true,
  selectedAssetIds: [],
  selectedFonts: [],
  extraNotes: '',
};

const QUICK_STYLE_CHIPS: { label: string; snippet: string }[] = [
  { label: 'Arch', snippet: 'mask arch' },
  { label: 'Scallop', snippet: 'mask scallop' },
  { label: 'Polaroid', snippet: 'frame polaroid miring' },
  { label: 'Stamp', snippet: 'mask stamp prangko' },
  { label: 'Wave', snippet: 'mask wave bergelombang' },
  { label: 'Torn Paper', snippet: 'tepi sobekan kertas (torn)' },
  { label: 'Photobooth', snippet: 'strip photobooth 3 pose' },
  { label: 'Pixel Custom', snippet: 'ikon pixel-art custom via drawCustomPixelGrid' },
];

export function PromptBuilderView() {
  const [form, setForm] = useState<PromptFormData>(DEFAULT_FORM);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [editingHistoryId, setEditingHistoryId] = useState<number | undefined>(undefined);
  const [history, setHistory] = useState<PromptHistoryRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [assetThumbUrls, setAssetThumbUrls] = useState<Record<string, string>>({});
  const [customFonts, setCustomFonts] = useState<FontRecord[]>([]);
  const [existingThemes, setExistingThemes] = useState<ExistingThemeSummary[]>(() =>
    summarizeRegisteredThemes(ThemeRegistry.getAll())
  );
  const [copied, setCopied] = useState(false);

  const refreshData = async () => {
    setLoadingData(true);
    try {
      const [hist, assetItems, fontItems] = await Promise.all([
        listPromptHistory(),
        listStoredAssets(),
        listStoredFonts(),
      ]);
      setHistory(hist);
      setAssets(assetItems);
      setCustomFonts(fontItems);
      setExistingThemes(summarizeRegisteredThemes(ThemeRegistry.getAll()));
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    const urls: Record<string, string> = {};
    for (const a of assets) {
      if (a.type === 'sticker_png' || a.type === 'svg') {
        urls[a.id] = URL.createObjectURL(a.blob);
      }
    }
    setAssetThumbUrls(urls);

    return () => {
      for (const u of Object.values(urls)) {
        URL.revokeObjectURL(u);
      }
    };
  }, [assets]);

  const currentThemeId = sanitizeThemeId(form.themeId || form.themeName);
  const isDuplicateId = existingThemes.some((t) => t.id === currentThemeId);

  const makeUniqueThemeId = () => {
    const base = sanitizeThemeId(form.themeId || form.themeName).replace(/-\d+$/, '');
    let counter = 2;
    let candidate = `${base}-${String(counter).padStart(2, '0')}`;
    while (existingThemes.some((t) => t.id === candidate)) {
      counter += 1;
      candidate = `${base}-${String(counter).padStart(2, '0')}`;
    }
    setForm({ ...form, themeId: candidate });
  };

  const appendStyleChip = (snippet: string) => {
    const current = form.slotStyleNotes.trim();
    if (current.toLowerCase().includes(snippet.toLowerCase())) return;
    const next = current ? `${current.replace(/[.,;\s]+$/, '')}, ${snippet}.` : `${snippet}.`;
    setForm({ ...form, slotStyleNotes: next });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const latestThemes = summarizeRegisteredThemes(ThemeRegistry.getAll());
    setExistingThemes(latestThemes);
    const prompt = buildThemePrompt(
      form,
      form.includeExistingThemes !== false ? latestThemes : []
    );
    setGeneratedPrompt(prompt);
    const savedId = await savePromptHistory(form, prompt, editingHistoryId);
    setEditingHistoryId(savedId);
    await refreshData();
  };

  const handleCopyPrompt = async (text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const toggleSelection = (key: 'selectedAssetIds' | 'selectedFonts', value: string) => {
    const current = form[key];
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    setForm({ ...form, [key]: next });
  };

  const addTextField = () => {
    setForm({
      ...form,
      noTextMode: false,
      textFields: [
        ...form.textFields,
        { id: `note_${form.textFields.length + 1}`, label: 'Catatan', defaultValue: '' },
      ],
    });
  };

  const updateTextField = (index: number, patch: Partial<PromptTextFieldSpec>) => {
    const next = form.textFields.map((item, i) => (i === index ? { ...item, ...patch } : item));
    setForm({ ...form, textFields: next });
  };

  const removeTextField = (index: number) => {
    setForm({
      ...form,
      textFields: form.textFields.filter((_, i) => i !== index),
    });
  };

  const loadFromHistory = (rec: PromptHistoryRecord, asDuplicate = false) => {
    const loadedForm = rec.formData as unknown as PromptFormData;
    setForm({
      ...DEFAULT_FORM,
      ...loadedForm,
      themeName: asDuplicate ? `${loadedForm.themeName} (Copy)` : loadedForm.themeName,
      themeId: asDuplicate
        ? sanitizeThemeId(`${loadedForm.themeId}-copy`)
        : loadedForm.themeId,
    });
    setGeneratedPrompt(rec.generatedPrompt);
    setEditingHistoryId(asDuplicate ? undefined : rec.id);
  };

  const handleDeleteHistory = async (id: number) => {
    await deletePromptHistory(id);
    if (editingHistoryId === id) {
      setEditingHistoryId(undefined);
    }
    await refreshData();
  };

  const isNoText = form.noTextMode === true;
  const activeFormat = form.format ?? 'single';
  const activeFormatSpec = getFormatSpec(activeFormat);
  const imageAssets = assets.filter((a) => a.type === 'sticker_png' || a.type === 'svg');

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--color-rule)] pb-5">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
            AI Prompt Builder
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Rancang brief tema baru dengan kontrol modern &amp; referensi tema sistem agar hasil AI serasi, beda, dan unik.
          </p>
        </div>

        {editingHistoryId && (
          <button
            type="button"
            onClick={() => {
              setEditingHistoryId(undefined);
              setForm(DEFAULT_FORM);
              setGeneratedPrompt('');
            }}
            className="studio-btn-ghost rounded-[var(--radius-sm)]"
          >
            Buat Konsep Baru
          </button>
        )}
      </header>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        {/* Left Column: 4 Modular Studio Cards */}
        <form onSubmit={handleGenerate} className="space-y-5">
          {/* Card 01: Identitas & Kanvas */}
          <section className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
            <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-2.5">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                01 · Identitas &amp; Kanvas
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--color-accent)]">
                {activeFormatSpec.dimensionsLabel}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--color-ink-2)]">Nama Tema</span>
                <input
                  type="text"
                  value={form.themeName}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      themeName: e.target.value,
                      themeId: sanitizeThemeId(e.target.value),
                    })
                  }
                  className="studio-input rounded-[var(--radius-sm)]"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--color-ink-2)]">ID Tema</span>
                <input
                  type="text"
                  value={form.themeId}
                  onChange={(e) => setForm({ ...form, themeId: sanitizeThemeId(e.target.value) })}
                  className="studio-input rounded-[var(--radius-sm)] font-mono-tech text-xs"
                />
                {isDuplicateId && (
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-[var(--color-danger)]">
                    <span>ID sudah dipakai di sistem.</span>
                    <button
                      type="button"
                      onClick={makeUniqueThemeId}
                      className="rounded-[var(--radius-xs)] border border-[var(--color-danger)]/40 px-2 py-0.5 text-[10px] font-medium hover:bg-[var(--color-danger)]/10 cursor-pointer"
                    >
                      Buat ID Unik
                    </button>
                  </div>
                )}
              </label>
            </div>

            {/* Visual Format Cards (1, 2, 3, 6) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--color-ink-2)]">
                Format Kanvas
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      id: 'single',
                      label: '4:5 Single Post',
                      sub: '1080 × 1350 px',
                      icon: RectangleVertical,
                    },
                    {
                      id: 'grid2',
                      label: '2-Slide Carousel',
                      sub: '2160 × 1350 px',
                      icon: Columns2,
                    },
                    {
                      id: 'grid3',
                      label: '3-Grid Banner',
                      sub: '3240 × 1350 px',
                      icon: LayoutGrid,
                    },
                    {
                      id: 'grid6',
                      label: '6-Grid Puzzle (3×2)',
                      sub: '3240 × 2700 px',
                      icon: Grid3x3,
                    },
                  ] as const
                ).map((fmt) => {
                  const Icon = fmt.icon;
                  const active = activeFormat === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setForm({ ...form, format: fmt.id })}
                      className={`flex items-center gap-3 rounded-[var(--radius-sm)] border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/8 text-[var(--color-ink)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border ${
                          active
                            ? 'border-[var(--color-accent)]/40 bg-[var(--color-accent)]/15 text-[var(--color-accent)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-3)]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{fmt.label}</p>
                        <p className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                          {fmt.sub}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--color-ink-2)]">Engine</span>
                <StudioSegmentedControl<'2d' | '3d'>
                  value={form.engine}
                  onChange={(engine) => setForm({ ...form, engine })}
                  options={[
                    { value: '2d', label: '2D Konva' },
                    { value: '3d', label: '3D Three.js' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--color-ink-2)]">
                  Arah Seni
                </span>
                <StudioSelect<ArtDirectionPreset>
                  ariaLabel="Arah Seni"
                  value={form.artDirection}
                  onChange={(artDirection) => setForm({ ...form, artDirection })}
                  options={ART_DIRECTION_PRESETS.map((p) => ({
                    value: p.id,
                    label: p.label,
                    description: p.summary,
                  }))}
                />
              </div>
            </div>
          </section>

          {/* Card 02: Palet Warna & Komposisi */}
          <section className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
            <div className="border-b border-[var(--color-rule)] pb-2.5">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                02 · Palet Warna &amp; Komposisi
              </span>
            </div>

            {/* Preset Tone Biru & Paduan Harmonis */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--color-ink-2)]">
                Preset Tone Biru &amp; Paduan Harmonis ({ROMANTIC_TONE_PRESETS.length} Preset)
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {ROMANTIC_TONE_PRESETS.map((preset) => {
                  const active =
                    form.seamTopColor.toUpperCase() === preset.topColor.toUpperCase() &&
                    form.seamBottomColor.toUpperCase() === preset.bottomColor.toUpperCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.label}
                      onClick={() =>
                        setForm({
                          ...form,
                          seamTopColor: preset.topColor,
                          seamBottomColor: preset.bottomColor,
                        })
                      }
                      className={`group overflow-hidden rounded-[var(--radius-sm)] border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/8'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 hover:border-[var(--color-rule-strong)]'
                      }`}
                    >
                      <div
                        className="h-5 w-full"
                        style={{
                          background: `linear-gradient(135deg, ${preset.topColor}, ${preset.bottomColor})`,
                        }}
                      />
                      <p className="truncate px-2 py-1.5 text-[10px] font-medium text-[var(--color-ink)]">
                        {preset.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Seam Gradient Bar + Color Inputs */}
            <div className="space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
              <div
                className="h-4 w-full rounded-[var(--radius-xs)] border border-black/10"
                style={{
                  background: getBackdropStyleCss(
                    form.backdropStyle ?? 'vertical-smooth',
                    form.seamTopColor,
                    form.seamBottomColor
                  ),
                }}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="text-[11px] font-medium text-[var(--color-ink-2)]">
                    Seam Atas
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={form.seamTopColor}
                      onChange={(e) => setForm({ ...form, seamTopColor: e.target.value })}
                      className="h-9 w-10 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={form.seamTopColor}
                      onChange={(e) => setForm({ ...form, seamTopColor: e.target.value })}
                      className="studio-input rounded-[var(--radius-sm)] font-mono-tech text-xs"
                    />
                  </div>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-[11px] font-medium text-[var(--color-ink-2)]">
                    Seam Bawah
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={form.seamBottomColor}
                      onChange={(e) => setForm({ ...form, seamBottomColor: e.target.value })}
                      className="h-9 w-10 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={form.seamBottomColor}
                      onChange={(e) => setForm({ ...form, seamBottomColor: e.target.value })}
                      className="studio-input rounded-[var(--radius-sm)] font-mono-tech text-xs"
                    />
                  </div>
                </label>
              </div>
            </div>

            {/* Pola / Efek Gradasi (7 Variasi) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--color-ink-2)]">
                Pola / Efek Gradasi ({BACKDROP_GRADIENT_STYLES.length} Variasi)
              </span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {BACKDROP_GRADIENT_STYLES.map((item) => {
                  const active = (form.backdropStyle ?? 'vertical-smooth') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setForm({ ...form, backdropStyle: item.id as BackdropGradientStyle })
                      }
                      className={`flex items-center gap-2 rounded-[var(--radius-xs)] border p-1.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-ink)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-[4px] border border-[var(--color-rule-strong)]"
                        style={{
                          background: getBackdropStyleCss(
                            item.id,
                            form.seamTopColor,
                            form.seamBottomColor
                          ),
                        }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[10px] font-semibold">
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
            </div>

            {/* Slot Foto Segmented Control */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--color-ink-2)]">
                Jumlah Slot Foto
              </span>
              <StudioSegmentedControl<number>
                value={form.slotCount}
                onChange={(slotCount) => setForm({ ...form, slotCount })}
                options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))}
              />
            </div>

            {/* Gaya Frame, Mask & Quick Chips */}
            <div className="space-y-2">
              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-[var(--color-ink-2)]">
                  Gaya Frame, Mask &amp; Hiasan
                </span>
                <textarea
                  rows={2}
                  value={form.slotStyleNotes}
                  onChange={(e) => setForm({ ...form, slotStyleNotes: e.target.value })}
                  className="studio-input resize-y rounded-[var(--radius-sm)] p-2.5"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_STYLE_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => appendStyleChip(chip.snippet)}
                    className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 px-2 py-1 text-[11px] text-[var(--color-ink-2)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    <Plus className="h-3 w-3 text-[var(--color-accent)]" />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Card 03: Mode Teks & Stiker Lokal */}
          <section className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-2.5">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                03 · Mode Teks &amp; Stiker
              </span>
              <div className="w-56">
                <StudioSegmentedControl<'pixel' | 'text'>
                  value={isNoText ? 'pixel' : 'text'}
                  onChange={(modeVal) => setForm({ ...form, noTextMode: modeVal === 'pixel' })}
                  options={[
                    { value: 'pixel', label: 'Tanpa Teks' },
                    { value: 'text', label: 'Dengan Teks' },
                  ]}
                />
              </div>
            </div>

            {isNoText ? (
              <div className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 p-3 text-[11px] text-[var(--color-ink-2)]">
                <Wand2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                <p>
                  Mode <strong>Pixel / Visual Only</strong> aktif (<span className="font-mono-tech">fields: []</span>). AI akan mengganti seluruh tulisan dengan hiasan pixel-art lucu (<span className="font-mono-tech">drawCustomPixelGrid</span> &amp; <span className="font-mono-tech">drawPixelSprite</span>).
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--color-ink-2)]">
                    Field Teks ({form.textFields.length})
                  </span>
                  <button
                    type="button"
                    onClick={addTextField}
                    className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-2.5 py-1 text-[11px]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Tambah Field</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  {form.textFields.map((tf, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-1.5">
                      <input
                        type="text"
                        value={tf.id}
                        placeholder="id"
                        onChange={(e) => updateTextField(idx, { id: e.target.value })}
                        className="studio-input min-h-[34px] rounded-[var(--radius-xs)] font-mono-tech text-xs"
                      />
                      <input
                        type="text"
                        value={tf.label}
                        placeholder="Label"
                        onChange={(e) => updateTextField(idx, { label: e.target.value })}
                        className="studio-input min-h-[34px] rounded-[var(--radius-xs)] text-xs"
                      />
                      <input
                        type="text"
                        value={tf.defaultValue}
                        placeholder="Default"
                        onChange={(e) => updateTextField(idx, { defaultValue: e.target.value })}
                        className="studio-input min-h-[34px] rounded-[var(--radius-xs)] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeTextField(idx)}
                        className="studio-btn-ghost min-h-[34px] rounded-[var(--radius-xs)] px-2 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[var(--color-ink-2)]">
                    Font Lokal Tersedia
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {BUILTIN_FONTS.map((bf) => {
                      const checked = form.selectedFonts.includes(bf.familyName);
                      return (
                        <button
                          key={bf.id}
                          type="button"
                          onClick={() => toggleSelection('selectedFonts', bf.familyName)}
                          className={`rounded-[var(--radius-xs)] border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            checked
                              ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                              : 'border-[var(--color-rule)] text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                          }`}
                        >
                          {bf.label}
                        </button>
                      );
                    })}
                    {customFonts.map((cf) => {
                      const val = `"${cf.familyName}", serif`;
                      const checked = form.selectedFonts.includes(val);
                      return (
                        <button
                          key={cf.id}
                          type="button"
                          onClick={() => toggleSelection('selectedFonts', val)}
                          className={`rounded-[var(--radius-xs)] border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            checked
                              ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                              : 'border-[var(--color-rule)] text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                          }`}
                        >
                          {cf.familyName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Visual Sticker & Asset Thumbnail Grid */}
            {loadingData ? (
              <div className="space-y-2 border-t border-[var(--color-rule)] pt-3">
                <div className="studio-skeleton h-3.5 w-44 rounded-[var(--radius-xs)]" />
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      aria-hidden="true"
                      className="studio-skeleton aspect-square rounded-[var(--radius-xs)]"
                    />
                  ))}
                </div>
              </div>
            ) : (
              imageAssets.length > 0 && (
              <div className="space-y-2 border-t border-[var(--color-rule)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--color-ink-2)]">
                    Stiker &amp; Elemen Lokal ({form.selectedAssetIds.length} dipilih)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {imageAssets.map((asset) => {
                    const checked = form.selectedAssetIds.includes(asset.id);
                    const thumbUrl = assetThumbUrls[asset.id];
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => toggleSelection('selectedAssetIds', asset.id)}
                        className={`relative flex flex-col items-center gap-1 rounded-[var(--radius-sm)] border p-2 text-center transition-all cursor-pointer ${
                          checked
                            ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 hover:border-[var(--color-rule-strong)]'
                        }`}
                      >
                        {checked && (
                          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--color-accent)] text-[var(--color-accent-ink)]">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                        <div className="drafting-mat flex h-10 w-full items-center justify-center overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
                          {thumbUrl && (
                            <img
                              src={thumbUrl}
                              alt={asset.label}
                              className="h-7 w-7 object-contain"
                            />
                          )}
                        </div>
                        <span className="w-full truncate text-[10px] font-medium text-[var(--color-ink)]">
                          {asset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          {/* Card 04: Referensi Sistem & Catatan */}
          <section className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-2.5">
              <span className="flex items-center gap-1.5 font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                <Layers className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                <span>04 · Referensi Sistem ({existingThemes.length} tema)</span>
              </span>
              <StudioSwitch
                checked={form.includeExistingThemes !== false}
                onChange={(val) => setForm({ ...form, includeExistingThemes: val })}
                ariaLabel="Sertakan Referensi Tema di Sistem"
              />
            </div>

            {form.includeExistingThemes !== false && existingThemes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {existingThemes.map((t) => (
                  <span
                    key={t.id}
                    title={t.id}
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 px-2 py-1 text-[11px] text-[var(--color-ink-2)]"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                      style={{
                        background: `linear-gradient(135deg, ${t.defaultTopColor}, ${t.defaultBottomColor})`,
                      }}
                    />
                    <span className="truncate">{t.name}</span>
                  </span>
                ))}
              </div>
            )}

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium text-[var(--color-ink-2)]">Catatan Tambahan</span>
              <textarea
                rows={2}
                value={form.extraNotes}
                onChange={(e) => setForm({ ...form, extraNotes: e.target.value })}
                placeholder="Misal: Buat ikon pixel kaset retro & bintang jatuh warna biru langit..."
                className="studio-input resize-y rounded-[var(--radius-sm)] p-2.5"
              />
            </label>

            <button
              type="submit"
              className="studio-btn-primary w-full rounded-[var(--radius-sm)] py-2.5"
            >
              <Sparkles className="h-4 w-4" />
              <span>Generate Prompt &amp; Simpan Riwayat</span>
            </button>
          </section>
        </form>

        {/* Right Column: Sticky Output Prompt & Riwayat */}
        <div className="space-y-5 lg:sticky lg:top-6">
          <section className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                Output Prompt
              </span>
              <div className="flex items-center gap-2">
                {generatedPrompt && (
                  <span className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                    {generatedPrompt.length.toLocaleString('id-ID')} kar
                  </span>
                )}
                {generatedPrompt && (
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(generatedPrompt)}
                    className="studio-btn-ghost min-h-[30px] rounded-[var(--radius-xs)] px-2.5 py-1 text-xs"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Live Brief Summary Strip */}
            <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 px-3 py-2 font-mono-tech text-[10px] text-[var(--color-ink-2)]">
              <span
                className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                style={{
                  background: `linear-gradient(135deg, ${form.seamTopColor}, ${form.seamBottomColor})`,
                }}
              />
              <span>{activeFormatSpec.shortLabel}</span>
              <span>·</span>
              <span>{form.slotCount} SLOT</span>
              <span>·</span>
              <span>{isNoText ? 'ZERO-TEXT' : `${form.textFields.length} TEKS`}</span>
              <span>·</span>
              <span>
                {form.includeExistingThemes !== false ? `${existingThemes.length} REF` : 'NO REF'}
              </span>
            </div>

            <textarea
              readOnly
              rows={15}
              value={generatedPrompt}
              placeholder="Klik 'Generate Prompt' untuk menghasilkan instruksi terstruktur..."
              className="studio-input resize-y rounded-[var(--radius-sm)] p-3 font-mono-tech text-[11px] leading-relaxed"
            />
          </section>

          <section className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
            <div className="flex items-center gap-2 font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
              <History className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              <span>Riwayat ({history.length})</span>
            </div>

            {loadingData ? (
              <PromptHistorySkeleton count={3} />
            ) : history.length === 0 ? (
              <p className="text-xs text-[var(--color-ink-3)]">Belum ada riwayat prompt.</p>
            ) : (
              <div className="max-h-72 divide-y divide-[var(--color-rule)] overflow-y-auto rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
                {history.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-2 bg-[var(--color-paper-2)]/40 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--color-ink)]">
                        {rec.name}
                      </p>
                      <p className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                        {rec.engine.toUpperCase()} ·{' '}
                        {new Date(rec.updatedAt).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => loadFromHistory(rec, false)}
                        className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-2 py-0.5 text-[11px]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => loadFromHistory(rec, true)}
                        className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-2 py-0.5 text-[11px]"
                      >
                        Duplikat
                      </button>
                      {rec.id !== undefined && (
                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(rec.id!)}
                          aria-label="Hapus riwayat prompt"
                          className="studio-btn-ghost min-h-[28px] rounded-[var(--radius-xs)] px-1.5 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
