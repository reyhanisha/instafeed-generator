import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Grid3x3,
  History,
  ImagePlus,
  Layers,
  LayoutGrid,
  Plus,
  RectangleVertical,
  Sparkles,
  Trash2,
  Wand2,
  X,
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
  type ReferenceCopyFocus,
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
  themeName: 'First Pict Mist',
  themeId: 'first-pict-mist-01',
  format: 'single',
  engine: '2d',
  artDirection: 'full-bleed-pixel-mist',
  seamTopColor: '#29487D',
  seamBottomColor: '#2563EB',
  backdropStyle: 'vertical-smooth',
  slotCount: 1,
  slotStyleNotes:
    'Foto 100% penuh kanvas (full-bleed) dengan kabut warna seam di atas/bawah, bingkai hairline tipis, & pixel-art lucu di tepi.',
  noTextMode: false,
  textFields: [{ id: 'title', label: 'Judul Pojok Atas', defaultValue: 'First pict' }],
  includeExistingThemes: true,
  selectedAssetIds: [],
  selectedFonts: [],
  extraNotes: '',
  externalImageMode: false,
  referenceCopyFocus: ['layout', 'frame', 'decor'],
  referenceImageNotes: '',
};

const REFERENCE_COPY_OPTIONS: { id: ReferenceCopyFocus; label: string }[] = [
  { id: 'layout', label: 'Susunan Foto' },
  { id: 'frame', label: 'Bingkai & Border' },
  { id: 'typography', label: 'Gaya Teks/Judul' },
  { id: 'decor', label: 'Hiasan & Ikon' },
];

const QUICK_STARTER_MODES: {
  id: string;
  label: string;
  desc: string;
  patch: Partial<PromptFormData>;
}[] = [
  {
    id: 'fullbleed-title',
    label: 'Full-Bleed + Judul',
    desc: 'Foto penuh + mist atas/bawah + judul pojok',
    patch: {
      artDirection: 'full-bleed-pixel-mist',
      slotCount: 1,
      noTextMode: false,
      textFields: [{ id: 'title', label: 'Judul Pojok Atas', defaultValue: 'First pict' }],
      slotStyleNotes:
        'Foto 100% penuh kanvas (full-bleed) dengan kabut warna seam di atas/bawah, bingkai hairline tipis, & pixel-art lucu di tepi.',
    },
  },
  {
    id: 'fullbleed-clean',
    label: 'Full-Bleed Polos',
    desc: 'Foto penuh tanpa tulisan, hiasan pixel tepi',
    patch: {
      artDirection: 'full-bleed-pixel-mist',
      slotCount: 1,
      noTextMode: true,
      textFields: [],
      slotStyleNotes:
        'Foto 100% penuh kanvas tanpa teks, tepi atas/bawah memudar ke warna seam, garis viewfinder tipis, & stiker pixel lucu di pojok.',
    },
  },
  {
    id: 'collage-blue',
    label: 'Kolase Pixel Biru',
    desc: '2 foto polaroid/arch dengan ruang napas biru',
    patch: {
      externalImageMode: false,
      artDirection: 'fresh-blue-pixel-couple',
      slotCount: 2,
      noTextMode: true,
      textFields: [],
      slotStyleNotes:
        '1 foto utama bentuk arch + 1 foto kecil bentuk polaroid/stamp miring dengan pixel washi & ikon custom lucu.',
    },
  },
  {
    id: 'romantic-blue-poster',
    label: 'Full-Bleed Awan & Shape',
    desc: 'Foto full 100% ditutup awan lembut, gradasi pekat, & shape lengkung',
    patch: {
      externalImageMode: false,
      artDirection: 'romantic-blue-white-poster',
      slotCount: 1,
      seamTopColor: '#EFF6FF',
      seamBottomColor: '#2563EB',
      backdropStyle: 'radial-halo',
      noTextMode: false,
      textFields: [{ id: 'note', label: 'Tanggal / Kata Singkat', defaultValue: '21 · 12' }],
      slotStyleNotes:
        'Foto 100% penuh kanvas tanpa frame kotak; tutup tepi atas & bawah foto dengan gumpalan awan lembut, gradasi warna menutup penuh ke seam, serta shape lengkung transparan.',
    },
  },
  {
    id: 'external-ref',
    label: 'Tiru Gambar Luar',
    desc: 'Pakai konsep gambar referensi + tone kamu',
    patch: {
      externalImageMode: true,
      artDirection: 'full-bleed-pixel-mist',
      slotCount: 1,
      referenceCopyFocus: ['layout', 'frame', 'typography', 'decor'],
      slotStyleNotes:
        'Adaptasikan komposisi & elemen visual dari gambar referensi terlampir, tetapi ubah warnanya mengikuti Seam Atas & Bawah pilihan saya.',
    },
  },
];

const QUICK_STYLE_CHIPS: { label: string; snippet: string }[] = [
  { label: 'Full-Bleed Penuh', snippet: 'foto full-bleed penuh kanvas tanpa card' },
  { label: 'Border Hairline', snippet: 'bingkai garis hairline putih tipis' },
  { label: 'Kabut Seam Halus', snippet: 'kabut gradasi halus tepi atas & bawah sesuai seam' },
  { label: 'Arch', snippet: 'mask arch' },
  { label: 'Polaroid', snippet: 'frame polaroid miring' },
  { label: 'Scallop', snippet: 'mask scallop' },
  { label: 'Stamp', snippet: 'mask stamp prangko' },
  { label: 'Pixel Custom', snippet: 'ikon pixel-art custom via drawCustomPixelGrid' },
];

type MobilePromptTab = 'form' | 'output' | 'history';

interface PromptBuilderViewProps {
  onOpenImportTheme?: () => void;
}

export function PromptBuilderView({ onOpenImportTheme }: PromptBuilderViewProps) {
  const [form, setForm] = useState<PromptFormData>(DEFAULT_FORM);
  const [mobileTab, setMobileTab] = useState<MobilePromptTab>('form');
  const [showTechnicalId, setShowTechnicalId] = useState(false);
  const [referencePreviewUrl, setReferencePreviewUrl] = useState<string>('');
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

  useEffect(() => {
    return () => {
      if (referencePreviewUrl) URL.revokeObjectURL(referencePreviewUrl);
    };
  }, [referencePreviewUrl]);

  const handlePickReferenceImage = (file: File | undefined) => {
    if (!file) return;
    if (referencePreviewUrl) URL.revokeObjectURL(referencePreviewUrl);
    setReferencePreviewUrl(URL.createObjectURL(file));
    setForm((prev) => ({ ...prev, externalImageMode: true }));
  };

  const toggleCopyFocus = (focus: ReferenceCopyFocus) => {
    const current = form.referenceCopyFocus ?? ['layout', 'frame', 'decor'];
    const next = current.includes(focus)
      ? current.filter((item) => item !== focus)
      : [...current, focus];
    setForm({ ...form, referenceCopyFocus: next });
  };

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
    setMobileTab('output');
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
    const nextNum = form.textFields.length + 1;
    setForm({
      ...form,
      noTextMode: false,
      textFields: [
        ...form.textFields,
        { id: `note_${nextNum}`, label: `Teks ${nextNum}`, defaultValue: '' },
      ],
    });
  };

  const updateTextField = (index: number, patch: Partial<PromptTextFieldSpec>) => {
    const next = form.textFields.map((item, i) => {
      if (i !== index) return item;
      const merged = { ...item, ...patch };
      if (typeof patch.label === 'string' && patch.id === undefined && !item.id.startsWith('title')) {
        merged.id = sanitizeThemeId(patch.label).replace(/-/g, '_');
      }
      return merged;
    });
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
    setMobileTab('form');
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
  const activePresetMeta =
    ART_DIRECTION_PRESETS.find((p) => p.id === form.artDirection) ?? ART_DIRECTION_PRESETS[0];
  const imageAssets = assets.filter((a) => a.type === 'sticker_png' || a.type === 'svg');

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 pb-20 sm:px-8 sm:py-10 lg:pb-10">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--color-rule)] pb-4 sm:pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[var(--color-ink)] sm:text-4xl">
            AI Prompt Builder
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Pilih gaya (termasuk <strong>Full-Bleed</strong> foto penuh), isi brief singkat, lalu salin prompt ke ChatGPT/Gemini/Claude.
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

      {/* Mobile Top Section Tabs */}
      <div className="mt-4 lg:hidden">
        <StudioSegmentedControl<MobilePromptTab>
          value={mobileTab}
          onChange={setMobileTab}
          options={[
            { value: 'form', label: '1. Isi Brief' },
            { value: 'output', label: generatedPrompt ? '2. Prompt ✓' : '2. Output' },
            { value: 'history', label: `Riwayat (${history.length})` },
          ]}
        />
      </div>

      <div className="mt-4 grid items-start gap-6 lg:mt-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        {/* Left Column: Clear Mobile-Friendly Form */}
        <form
          onSubmit={handleGenerate}
          className={`space-y-4 sm:space-y-5 ${mobileTab === 'form' ? 'block' : 'hidden lg:block'}`}
        >
          {/* 1-Tap Quick Starter Strip */}
          <section className="space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                Mulai Cepat (1 Tap)
              </span>
              <span className="text-[11px] text-[var(--color-ink-3)]">Isi gaya otomatis</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {QUICK_STARTER_MODES.map((starter) => {
                const active =
                  starter.id === 'external-ref'
                    ? form.externalImageMode === true
                    : !form.externalImageMode &&
                      form.artDirection === starter.patch.artDirection &&
                      form.noTextMode === starter.patch.noTextMode;
                return (
                  <button
                    key={starter.id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        externalImageMode: false,
                        ...starter.patch,
                      })
                    }
                    className={`rounded-[var(--radius-sm)] border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10'
                        : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 hover:border-[var(--color-rule-strong)]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[var(--color-ink)]">{starter.label}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-ink-2)]">
                      {starter.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Dedicated External Image Reference Card */}
          <section className="space-y-3.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="font-mono-tech block text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                  Mode Referensi Gambar Luar (Vision AI)
                </span>
                <p className="mt-0.5 text-[11px] text-[var(--color-ink-2)]">
                  Tiru gaya konsep dari gambar luar sambil tetap mengunci tone warna IG kamu.
                </p>
              </div>
              <StudioSwitch
                checked={form.externalImageMode === true}
                onChange={(val) => setForm({ ...form, externalImageMode: val })}
                ariaLabel="Aktifkan Mode Referensi Gambar Luar"
              />
            </div>

            {form.externalImageMode && (
              <div className="space-y-3.5 border-t border-[var(--color-rule)] pt-3.5">
                {/* Optional Local Reference Preview */}
                <div className="flex flex-col gap-3 rounded-[var(--radius-sm)] border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-paper-2)]/50 p-3 sm:flex-row sm:items-center">
                  {referencePreviewUrl ? (
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule-strong)] bg-[var(--color-mat)]">
                      <img
                        src={referencePreviewUrl}
                        alt="Preview gambar referensi"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(referencePreviewUrl);
                          setReferencePreviewUrl('');
                        }}
                        aria-label="Hapus preview referensi"
                        className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="studio-btn-ghost min-h-[36px] cursor-pointer px-3 py-1 text-xs">
                        <ImagePlus className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                        <span>
                          {referencePreviewUrl
                            ? 'Ganti Gambar Referensi'
                            : 'Pilih Gambar Referensi (Opsional)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            handlePickReferenceImage(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--color-ink-3)]">
                      Setelah salin prompt di bawah, <strong>lampirkan gambar ini juga saat chat di ChatGPT / Gemini / Claude</strong> agar AI membaca layout &amp; detailnya.
                    </p>
                  </div>
                </div>

                {/* Aspects to imitate */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Aspek yang Ditiru dari Gambar:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {REFERENCE_COPY_OPTIONS.map((opt) => {
                      const active = (
                        form.referenceCopyFocus ?? ['layout', 'frame', 'decor']
                      ).includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleCopyFocus(opt.id)}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                              : 'border-[var(--color-rule)] text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                          }`}
                        >
                          {active && <Check className="h-3 w-3 text-[var(--color-accent)]" />}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Guaranteed Tone Lock Pill */}
                <div className="flex items-center gap-2 rounded-[var(--radius-xs)] border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/8 px-3 py-2 text-[11px] text-[var(--color-ink)]">
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                    style={{
                      background: `linear-gradient(135deg, ${form.seamTopColor}, ${form.seamBottomColor})`,
                    }}
                  />
                  <span>
                    <strong>Tone Terkunci:</strong> AI diinstruksikan menukar warna gambar asli ke palet pilihan kamu di bagian 02.
                  </span>
                </div>

                {/* Specific instructions about the image */}
                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Catatan Khusus Soal Gambar Referensi (Opsional)
                  </span>
                  <textarea
                    rows={4}
                    value={form.referenceImageNotes ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, referenceImageNotes: e.target.value })
                    }
                    placeholder="Contoh: Tiru posisi foto penuh & judul besar di kiri atas seperti gambar, tapi ganti hiasan sekitarnya pakai bintang & awan pixel biru..."
                    className="studio-input min-h-[120px] resize-y rounded-[var(--radius-sm)] leading-relaxed"
                  />
                </label>
              </div>
            )}
          </section>

          {/* Card 01: Identitas & Ukuran */}
          <section className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-2.5">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                01 · Nama &amp; Ukuran Kanvas
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--color-accent)]">
                {activeFormatSpec.dimensionsLabel}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="prompt-theme-name" className="text-xs font-semibold text-[var(--color-ink-2)]">
                  Nama Tema Baru
                </label>
                <button
                  type="button"
                  onClick={() => setShowTechnicalId((v) => !v)}
                  className="inline-flex items-center gap-1 font-mono-tech text-[10px] text-[var(--color-ink-3)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  <span>ID: {currentThemeId}</span>
                  {showTechnicalId ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>
              </div>
              <input
                id="prompt-theme-name"
                type="text"
                value={form.themeName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    themeName: e.target.value,
                    themeId: sanitizeThemeId(e.target.value),
                  })
                }
                placeholder="Misal: First Pict Blue Mist"
                className="studio-input rounded-[var(--radius-sm)]"
              />
              {showTechnicalId && (
                <label className="block space-y-1 pt-1">
                  <span className="block text-[11px] text-[var(--color-ink-3)]">
                    ID Unik Plugin (otomatis dibuat dari Nama Tema)
                  </span>
                  <input
                    type="text"
                    value={form.themeId}
                    onChange={(e) => setForm({ ...form, themeId: sanitizeThemeId(e.target.value) })}
                    className="studio-input rounded-[var(--radius-sm)] font-mono-tech"
                  />
                </label>
              )}
              {isDuplicateId && (
                <div className="flex items-center justify-between gap-2 rounded-[var(--radius-xs)] border border-[var(--color-danger)]/35 bg-[var(--color-danger)]/8 px-3 py-2 text-xs text-[var(--color-danger)]">
                  <span>ID tema ini sudah terpakai.</span>
                  <button
                    type="button"
                    onClick={makeUniqueThemeId}
                    className="rounded-[var(--radius-xs)] border border-[var(--color-danger)]/40 bg-[var(--color-paper)] px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                  >
                    Buat ID Unik
                  </button>
                </div>
              )}
            </div>

            {/* Visual Format Cards */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                Ukuran &amp; Format Postingan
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
                      className={`flex min-h-[54px] items-center gap-2.5 rounded-[var(--radius-sm)] border p-2.5 text-left transition-all cursor-pointer sm:gap-3 sm:p-3 ${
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
                <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                  Tipe Engine
                </span>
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
                <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                  Gaya Visual Utama
                </span>
                <StudioSelect<ArtDirectionPreset>
                  ariaLabel="Gaya Visual Utama"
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

            <p className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/45 px-3 py-2 text-[11px] leading-relaxed text-[var(--color-ink-2)]">
              <strong className="text-[var(--color-ink)]">{activePresetMeta.label}:</strong>{' '}
              {activePresetMeta.summary}
            </p>
          </section>

          {/* Card 02: Palet Warna & Komposisi */}
          <section className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:p-5">
            <div className="border-b border-[var(--color-rule)] pb-2.5">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                02 · Warna Seam &amp; Tampilan Foto
              </span>
              <p className="mt-0.5 text-[11px] text-[var(--color-ink-3)]">
                Warna atas &amp; bawah menjaga gradasi tetap nyambung antar postingan di profil IG.
              </p>
            </div>

            {/* Preset Tone Biru */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                Pilih Tone Warna ({ROMANTIC_TONE_PRESETS.length} Preset)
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
                      <p className="truncate px-2 py-1.5 text-[11px] font-medium text-[var(--color-ink)]">
                        {preset.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Pickers */}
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
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-[11px] font-medium text-[var(--color-ink-2)]">
                    Warna Tepi Atas
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={form.seamTopColor}
                      onChange={(e) => setForm({ ...form, seamTopColor: e.target.value })}
                      className="h-10 w-10 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={form.seamTopColor}
                      onChange={(e) => setForm({ ...form, seamTopColor: e.target.value })}
                      className="studio-input rounded-[var(--radius-sm)] font-mono-tech"
                    />
                  </div>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-[11px] font-medium text-[var(--color-ink-2)]">
                    Warna Tepi Bawah
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={form.seamBottomColor}
                      onChange={(e) => setForm({ ...form, seamBottomColor: e.target.value })}
                      className="h-10 w-10 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={form.seamBottomColor}
                      onChange={(e) => setForm({ ...form, seamBottomColor: e.target.value })}
                      className="studio-input rounded-[var(--radius-sm)] font-mono-tech"
                    />
                  </div>
                </label>
              </div>
            </div>

            {/* Efek Gradasi */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                Pola Efek Gradasi
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {BACKDROP_GRADIENT_STYLES.map((item) => {
                  const active = (form.backdropStyle ?? 'vertical-smooth') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setForm({ ...form, backdropStyle: item.id as BackdropGradientStyle })
                      }
                      className={`flex min-h-[46px] items-center gap-2 rounded-[var(--radius-xs)] border p-2 text-left transition-colors cursor-pointer ${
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
                        <span className="block truncate text-[11px] font-semibold">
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

            {/* Jumlah Slot Foto */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                Jumlah Foto per Tema
              </span>
              <StudioSegmentedControl<number>
                value={form.slotCount}
                onChange={(slotCount) => setForm({ ...form, slotCount })}
                options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))}
              />
            </div>

            {/* Deskripsi Frame & Hiasan + Quick Chips */}
            <div className="space-y-2.5">
              <label className="block space-y-1.5">
                <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                  Deskripsikan Bentuk Foto &amp; Hiasan
                </span>
                <span className="block text-[11px] text-[var(--color-ink-3)]">
                  Ketik santai atau tap tombol chip di bawah untuk menambah gaya otomatis.
                </span>
                <textarea
                  rows={5}
                  value={form.slotStyleNotes}
                  onChange={(e) => setForm({ ...form, slotStyleNotes: e.target.value })}
                  placeholder="Contoh: Foto full-bleed penuh layar, kasih bingkai garis putih tipis & bintang pixel biru."
                  className="studio-input min-h-[148px] resize-y rounded-[var(--radius-sm)] leading-relaxed"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_STYLE_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => appendStyleChip(chip.snippet)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 px-3 py-1 text-xs text-[var(--color-ink-2)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    <Plus className="h-3 w-3 text-[var(--color-accent)]" />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Card 03: Mode Teks & Stiker Lokal */}
          <section className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:p-5">
            <div className="flex flex-col gap-2.5 border-b border-[var(--color-rule)] pb-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                03 · Tulisan &amp; Stiker
              </span>
              <div className="w-full sm:w-56">
                <StudioSegmentedControl<'pixel' | 'text'>
                  value={isNoText ? 'pixel' : 'text'}
                  onChange={(modeVal) => setForm({ ...form, noTextMode: modeVal === 'pixel' })}
                  options={[
                    { value: 'pixel', label: 'Tanpa Teks' },
                    { value: 'text', label: 'Pakai Judul' },
                  ]}
                />
              </div>
            </div>

            {isNoText ? (
              <div className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 p-3 text-xs text-[var(--color-ink-2)]">
                <Wand2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                <p>
                  <strong>Fokus Visual Tanpa Kata:</strong> AI tidak akan menaruh teks di foto, diganti dekorasi pixel-art lucu.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--color-ink-2)]">
                    Daftar Teks yang Bisa Diedit ({form.textFields.length})
                  </span>
                  <button
                    type="button"
                    onClick={addTextField}
                    className="studio-btn-ghost min-h-[34px] rounded-[var(--radius-xs)] px-3 py-1 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Teks</span>
                  </button>
                </div>

                {/* Stacked Full-Width Fields on Mobile (comfortable thumb typing!) */}
                <div className="space-y-2.5">
                  {form.textFields.map((tf, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] text-[var(--color-ink-3)] uppercase">
                          Teks #{idx + 1} · id: {tf.id || `note_${idx + 1}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeTextField(idx)}
                          aria-label="Hapus field teks"
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-[var(--radius-xs)] px-2 text-xs text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="space-y-1">
                          <span className="block text-[11px] font-medium text-[var(--color-ink-2)]">
                            Nama Kolom
                          </span>
                          <input
                            type="text"
                            value={tf.label}
                            placeholder="Misal: Judul Pojok Atas"
                            onChange={(e) => updateTextField(idx, { label: e.target.value })}
                            className="studio-input rounded-[var(--radius-xs)]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="block text-[11px] font-medium text-[var(--color-ink-2)]">
                            Contoh Tulisan Awal
                          </span>
                          <input
                            type="text"
                            value={tf.defaultValue}
                            placeholder="Misal: First pict"
                            onChange={(e) => updateTextField(idx, { defaultValue: e.target.value })}
                            className="studio-input rounded-[var(--radius-xs)]"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Pilih Font yang Boleh Dipakai AI
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {BUILTIN_FONTS.map((bf) => {
                      const checked = form.selectedFonts.includes(bf.familyName);
                      return (
                        <button
                          key={bf.id}
                          type="button"
                          onClick={() => toggleSelection('selectedFonts', bf.familyName)}
                          className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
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
                          className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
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

            {/* Visual Sticker Grid */}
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
                  <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                    Sertakan Stiker Lokal ({form.selectedAssetIds.length} dipilih)
                  </span>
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
              )
            )}
          </section>

          {/* Card 04: Referensi Sistem & Catatan */}
          <section className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-2.5">
              <div className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                  04 · Anti-Duplikat ({existingThemes.length} tema)
                </span>
              </div>
              <StudioSwitch
                checked={form.includeExistingThemes !== false}
                onChange={(val) => setForm({ ...form, includeExistingThemes: val })}
                ariaLabel="Sertakan Referensi Tema di Sistem"
              />
            </div>

            {form.includeExistingThemes !== false && existingThemes.length > 0 && (
              <p className="text-[11px] leading-relaxed text-[var(--color-ink-2)]">
                AI otomatis membaca {existingThemes.length} tema yang sudah ada supaya hasilnya tidak kembar dan tetap harmonis.
              </p>
            )}

            <label className="block space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--color-ink-2)]">
                Catatan Tambahan untuk AI (Opsional)
              </span>
              <textarea
                rows={4}
                value={form.extraNotes}
                onChange={(e) => setForm({ ...form, extraNotes: e.target.value })}
                placeholder="Misal: Buat stiker topi rajut pixel & huruf judul kiri atas warna putih serif..."
                className="studio-input min-h-[124px] resize-y rounded-[var(--radius-sm)] leading-relaxed"
              />
            </label>

            <button
              type="submit"
              className="studio-btn-primary min-h-[46px] w-full rounded-[var(--radius-sm)] text-sm"
            >
              <Sparkles className="h-4 w-4" />
              <span>Generate Prompt untuk AI</span>
            </button>
          </section>
        </form>

        {/* Right Column / Output & History */}
        <div
          className={`space-y-5 lg:sticky lg:top-6 ${
            mobileTab !== 'form' ? 'block' : 'hidden lg:block'
          }`}
        >
          <section
            className={`space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:p-5 ${
              mobileTab === 'output' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                Output Prompt
              </span>
              {generatedPrompt && (
                <span className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                  {generatedPrompt.length.toLocaleString('id-ID')} karakter
                </span>
              )}
            </div>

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
              <span>{isNoText ? 'TANPA TEKS' : `${form.textFields.length} TEKS`}</span>
              <span>·</span>
              <span>{activePresetMeta.label}</span>
              {form.externalImageMode && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-[var(--color-accent)]">REF GAMBAR</span>
                </>
              )}
            </div>

            {form.externalImageMode && (
              <p className="rounded-[var(--radius-xs)] border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/8 px-3 py-2 text-[11px] text-[var(--color-ink)]">
                Jangan lupa <strong>upload/lampirkan gambar referensi</strong> saat menempelkan prompt ini ke ChatGPT, Gemini, atau Claude.
              </p>
            )}

            <textarea
              readOnly
              rows={16}
              value={generatedPrompt}
              placeholder="Tekan 'Generate Prompt untuk AI' di tab Brief untuk membuat instruksi siap salin..."
              className="studio-input max-h-[60dvh] min-h-[280px] resize-y rounded-[var(--radius-sm)] font-mono-tech text-xs leading-relaxed"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!generatedPrompt}
                onClick={() => handleCopyPrompt(generatedPrompt)}
                className="studio-btn-primary min-h-[44px] flex-1"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Prompt Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Salin Prompt untuk AI</span>
                  </>
                )}
              </button>

              {onOpenImportTheme && (
                <button
                  type="button"
                  onClick={onOpenImportTheme}
                  className="studio-btn-ghost min-h-[44px] px-3"
                >
                  <Plus className="h-4 w-4 text-[var(--color-accent)]" />
                  <span>Import Kode .js</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileTab('form')}
                className="studio-btn-ghost min-h-[44px] px-3 lg:hidden"
              >
                Edit Brief
              </button>
            </div>
          </section>

          <section
            className={`space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 sm:p-5 ${
              mobileTab === 'history' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center gap-2 font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
              <History className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              <span>Riwayat ({history.length})</span>
            </div>

            {loadingData ? (
              <PromptHistorySkeleton count={3} />
            ) : history.length === 0 ? (
              <p className="text-xs text-[var(--color-ink-3)]">Belum ada riwayat prompt.</p>
            ) : (
              <div className="max-h-80 divide-y divide-[var(--color-rule)] overflow-y-auto rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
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
                        className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-xs)] px-2.5 py-0.5 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => loadFromHistory(rec, true)}
                        className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-xs)] px-2.5 py-0.5 text-xs"
                      >
                        Duplikat
                      </button>
                      {rec.id !== undefined && (
                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(rec.id!)}
                          aria-label="Hapus riwayat prompt"
                          className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-xs)] px-2 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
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
