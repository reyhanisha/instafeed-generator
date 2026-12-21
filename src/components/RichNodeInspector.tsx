import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpToLine,
  Bold,
  Italic,
  Layers,
  RotateCcw,
  Trash2,
  Underline,
} from 'lucide-react';
import { useState } from 'react';
import { BUILTIN_FONTS } from '../engine/fontManager';
import { MASK_SHAPE_OPTIONS } from '../engine/maskShapes';
import type {
  FontRecord,
  MaskShapePreset,
  NodeOverride,
  PlacedText,
} from '../types/studio';

interface RichNodeInspectorProps {
  selectedNodeId: string | null;
  override: NodeOverride;
  onUpdateOverride: (patch: Partial<NodeOverride>) => void;
  onResetNode: () => void;
  customText?: PlacedText | null;
  onUpdateCustomText?: (patch: Partial<PlacedText>) => void;
  onRemoveCustomText?: () => void;
  themeFieldLabel?: string;
  themeFieldValue?: string;
  onUpdateThemeField?: (value: string) => void;
  isSticker?: boolean;
  onRemoveSticker?: () => void;
  onAlignNode?: (axis: 'center-x' | 'center-y') => void;
  onNudgeNode?: (dx: number, dy: number) => void;
  canReorderLayer?: boolean;
  onMoveLayer?: (dir: 'forward' | 'backward' | 'front' | 'back') => void;
  storedFonts: FontRecord[];
}

const TEXT_COLOR_SWATCHES = [
  '#FFFFFF',
  '#0F172A',
  '#1D5BFF',
  '#60A5FA',
  '#DBEAFE',
  '#FEF08A',
  '#FB7185',
  '#2DD4BF',
];

const SHADOW_PRESETS: {
  id: string;
  label: string;
  shadowColor: string;
  shadowBlur: number;
}[] = [
  { id: 'none', label: 'Mati', shadowColor: 'none', shadowBlur: 0 },
  { id: 'soft', label: 'Halus', shadowColor: 'rgba(15, 23, 42, 0.36)', shadowBlur: 18 },
  { id: 'bold', label: 'Tegas', shadowColor: 'rgba(15, 23, 42, 0.85)', shadowBlur: 10 },
  { id: 'glow', label: 'Glow Biru', shadowColor: 'rgba(59, 130, 246, 0.85)', shadowBlur: 24 },
];

const PHOTO_FILTER_PRESETS: {
  id: string;
  label: string;
  patch: Partial<NodeOverride>;
}[] = [
  {
    id: 'normal',
    label: 'Normal',
    patch: { brightness: 0, contrast: 0, saturation: 0, blurRadius: 0 },
  },
  {
    id: 'bright',
    label: 'Cerah Soft',
    patch: { brightness: 0.1, contrast: -6, saturation: 0.12, blurRadius: 0 },
  },
  {
    id: 'airy',
    label: 'Dreamy Airy',
    patch: { brightness: 0.14, contrast: -12, saturation: -0.1, blurRadius: 0 },
  },
  {
    id: 'moody',
    label: 'Kontras Tegas',
    patch: { brightness: -0.05, contrast: 18, saturation: 0.15, blurRadius: 0 },
  },
  {
    id: 'film',
    label: 'Matte Film',
    patch: { brightness: 0.04, contrast: -14, saturation: -0.22, blurRadius: 0 },
  },
];

export function RichNodeInspector({
  selectedNodeId,
  override,
  onUpdateOverride,
  onResetNode,
  customText,
  onUpdateCustomText,
  onRemoveCustomText,
  themeFieldLabel,
  themeFieldValue,
  onUpdateThemeField,
  isSticker = false,
  onRemoveSticker,
  onAlignNode,
  onNudgeNode,
  canReorderLayer = false,
  onMoveLayer,
  storedFonts,
}: RichNodeInspectorProps) {
  const [nudgeStep, setNudgeStep] = useState<5 | 20>(5);
  if (!selectedNodeId) {
    return (
      <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-paper-2)]/40 p-6 text-center">
        <p className="text-xs font-semibold text-[var(--color-ink-2)]">
          Belum ada elemen terpilih.
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-ink-3)]">
          Ketuk foto, judul tema, teks bebas, atau stiker langsung di kanvas untuk mengubah warna, font, outline, bayangan, mask, hingga filter foto.
        </p>
      </div>
    );
  }

  const isSlot = selectedNodeId.startsWith('slot:');
  const isText = selectedNodeId.startsWith('text:');
  const isAsset = isSticker || selectedNodeId.startsWith('asset:');

  const currentFontFamily = customText
    ? override.fontFamily ?? customText.fontFamily
    : override.fontFamily ?? '';
  const currentFontSize = override.fontSize ?? customText?.fontSize ?? 72;
  const currentFill = override.fill ?? customText?.fill ?? '#FFFFFF';
  const currentFontStyle = (override.fontStyle ?? customText?.fontStyle ?? 'normal').toLowerCase();
  const isBold = currentFontStyle.includes('bold');
  const isItalic = currentFontStyle.includes('italic');
  const isUnderlined = override.textDecoration === 'underline';
  const currentAlign = override.align ?? customText?.align ?? 'left';
  const currentLetterSpacing = override.letterSpacing ?? customText?.letterSpacing ?? 0;
  const currentLineHeight = override.lineHeight ?? 1.15;
  const currentRotation = override.rotation ?? customText?.rotation ?? 0;
  const currentScale = override.scaleX ?? 1;
  const currentOpacity = override.opacity ?? 1;
  const currentStrokeWidth = override.strokeWidth ?? 0;
  const currentStrokeColor = override.stroke ?? '#0F172A';
  const currentShadowColor = override.shadowColor ?? '';
  const currentShadowBlur = override.shadowBlur ?? 0;

  const setTextStylePatch = (
    customPatch: Partial<PlacedText>,
    overridePatch: Partial<NodeOverride>
  ) => {
    if (customText && onUpdateCustomText) {
      onUpdateCustomText(customPatch);
    }
    onUpdateOverride(overridePatch);
  };

  const toggleFontStyleFlag = (flag: 'bold' | 'italic') => {
    const nextBold = flag === 'bold' ? !isBold : isBold;
    const nextItalic = flag === 'italic' ? !isItalic : isItalic;
    const nextStyle: 'normal' | 'bold' | 'italic' | 'bold italic' =
      nextBold && nextItalic
        ? 'bold italic'
        : nextBold
          ? 'bold'
          : nextItalic
            ? 'italic'
            : 'normal';

    setTextStylePatch({ fontStyle: nextStyle }, { fontStyle: nextStyle });
  };

  const badgeTitle = isSlot
    ? 'SLOT FOTO'
    : isAsset
      ? 'STIKER'
      : customText
        ? 'TEKS BEBAS'
        : 'TEKS TEMA';

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-2.5">
        <div className="min-w-0">
          <span className="inline-block rounded-[var(--radius-xs)] bg-[var(--color-accent)]/12 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold tracking-wider text-[var(--color-accent)]">
            {badgeTitle}
          </span>
          <p className="mt-0.5 truncate font-mono-tech text-[11px] font-medium text-[var(--color-ink-2)]">
            {selectedNodeId}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {(isAsset || customText) && (onRemoveSticker || onRemoveCustomText) && (
            <button
              type="button"
              onClick={() => (isAsset ? onRemoveSticker?.() : onRemoveCustomText?.())}
              aria-label="Hapus elemen terpilih"
              className="studio-btn-primary min-h-[30px] px-2.5 py-1 text-[11px]"
              data-state="error"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onResetNode}
            className="studio-btn-ghost min-h-[30px] px-2.5 py-1 text-[11px]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* PHOTO SLOT CONTROLS */}
      {isSlot && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
            <span className="block font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
              Framing &amp; Posisi Foto
            </span>

            <label className="block space-y-1 text-xs">
              <span className="flex justify-between text-[var(--color-ink-2)]">
                <span>Zoom Foto</span>
                <span className="font-mono-tech">{(override.photoScale ?? 1).toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min={1}
                max={3.5}
                step={0.05}
                value={override.photoScale ?? 1}
                onChange={(e) => onUpdateOverride({ photoScale: Number(e.target.value) })}
                className="w-full accent-[var(--color-accent)]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Geser X</span>
                  <span className="font-mono-tech">{override.photoOffsetX ?? 0}%</span>
                </span>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={override.photoOffsetX ?? 0}
                  onChange={(e) => onUpdateOverride({ photoOffsetX: Number(e.target.value) })}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Geser Y</span>
                  <span className="font-mono-tech">{override.photoOffsetY ?? 0}%</span>
                </span>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={override.photoOffsetY ?? 0}
                  onChange={(e) => onUpdateOverride({ photoOffsetY: Number(e.target.value) })}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Rotasi</span>
                  <span className="font-mono-tech">{currentRotation}°</span>
                </span>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={currentRotation}
                  onChange={(e) => onUpdateOverride({ rotation: Number(e.target.value) })}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Opasitas</span>
                  <span className="font-mono-tech">{Math.round(currentOpacity * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={currentOpacity}
                  onChange={(e) => onUpdateOverride({ opacity: Number(e.target.value) })}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
              Bentuk Masking Frame
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateOverride({ maskShape: undefined })}
                className={`rounded-[var(--radius-xs)] border px-2 py-1.5 text-center text-[11px] font-medium transition-colors cursor-pointer ${
                  !override.maskShape
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                    : 'border-[var(--color-rule)] text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                }`}
              >
                Default
              </button>
              {MASK_SHAPE_OPTIONS.map((opt) => {
                const active = override.maskShape === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      onUpdateOverride({ maskShape: opt.value as MaskShapePreset })
                    }
                    className={`rounded-[var(--radius-xs)] border px-2 py-1.5 text-center text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                        : 'border-[var(--color-rule)] text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Photo Filter Controls */}
          <div className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
            <span className="block font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
              Filter &amp; Tone Foto
            </span>

            <div className="flex flex-wrap gap-1.5">
              {PHOTO_FILTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onUpdateOverride(preset.patch)}
                  className="rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Cerah</span>
                  <span className="font-mono-tech">
                    {Math.round((override.brightness ?? 0) * 100)}
                  </span>
                </span>
                <input
                  type="range"
                  min={-0.35}
                  max={0.35}
                  step={0.02}
                  value={override.brightness ?? 0}
                  onChange={(e) => onUpdateOverride({ brightness: Number(e.target.value) })}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Kontras</span>
                  <span className="font-mono-tech">{override.contrast ?? 0}</span>
                </span>
                <input
                  type="range"
                  min={-30}
                  max={35}
                  step={1}
                  value={override.contrast ?? 0}
                  onChange={(e) => onUpdateOverride({ contrast: Number(e.target.value) })}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Saturasi</span>
                  <span className="font-mono-tech">
                    {Math.round((override.saturation ?? 0) * 100)}%
                  </span>
                </span>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={override.saturation ?? 0}
                  onChange={(e) => onUpdateOverride({ saturation: Number(e.target.value) })}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Blur Latar</span>
                  <span className="font-mono-tech">{override.blurRadius ?? 0}px</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={override.blurRadius ?? 0}
                  onChange={(e) => onUpdateOverride({ blurRadius: Number(e.target.value) })}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* RICH TEXT CONTROLS (WORKS FOR BOTH THEME TEXTS & CUSTOM TEXTS!) */}
      {isText && (
        <div className="space-y-4">
          {/* Edit Text Content */}
          {(customText || onUpdateThemeField || true) && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--color-ink-2)]">
                {themeFieldLabel ? `Isi Teks (${themeFieldLabel})` : 'Isi Teks'}
              </span>
              <textarea
                rows={3}
                value={
                  customText
                    ? customText.text
                    : override.text ?? themeFieldValue ?? ''
                }
                placeholder="Ketik isi teks..."
                onChange={(e) => {
                  const val = e.target.value;
                  if (customText && onUpdateCustomText) {
                    onUpdateCustomText({ text: val });
                  } else if (onUpdateThemeField) {
                    onUpdateThemeField(val);
                    if (override.text !== undefined) {
                      onUpdateOverride({ text: undefined });
                    }
                  } else {
                    onUpdateOverride({ text: val });
                  }
                }}
                className="studio-input min-h-[96px] resize-y"
              />
            </label>
          )}

          {/* Font Family & Size */}
          <div className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--color-ink-2)]">Jenis Font</span>
              <select
                value={currentFontFamily}
                onChange={(e) => {
                  const val = e.target.value;
                  if (customText && onUpdateCustomText) {
                    onUpdateCustomText({ fontFamily: val || BUILTIN_FONTS[1].familyName });
                    onUpdateOverride({ fontFamily: undefined });
                  } else {
                    onUpdateOverride({ fontFamily: val || undefined });
                  }
                }}
                className="studio-input"
              >
                {!customText && <option value="">Default Tema</option>}
                {BUILTIN_FONTS.map((bf) => (
                  <option key={bf.id} value={bf.familyName}>
                    {bf.label} ({bf.category})
                  </option>
                ))}
                {storedFonts.map((cf) => (
                  <option key={cf.id} value={`"${cf.familyName}", serif`}>
                    {cf.familyName} (Custom)
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="flex justify-between text-[var(--color-ink-2)]">
                <span>Ukuran Font</span>
                <span className="font-mono-tech">{currentFontSize}px</span>
              </span>
              <input
                type="range"
                min={16}
                max={180}
                step={2}
                value={currentFontSize}
                onChange={(e) => {
                  const size = Number(e.target.value);
                  setTextStylePatch({ fontSize: size }, { fontSize: size });
                }}
                className="w-full accent-[var(--color-accent)]"
              />
            </label>

            {/* Bold / Italic / Underline + Align */}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
                <button
                  type="button"
                  title="Tebal (Bold)"
                  onClick={() => toggleFontStyleFlag('bold')}
                  className={`flex min-h-[36px] flex-1 items-center justify-center cursor-pointer ${
                    isBold
                      ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                      : 'bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                  }`}
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Miring (Italic)"
                  onClick={() => toggleFontStyleFlag('italic')}
                  className={`flex min-h-[36px] flex-1 items-center justify-center border-x border-[var(--color-rule)] cursor-pointer ${
                    isItalic
                      ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                      : 'bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                  }`}
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Garis Bawah"
                  onClick={() =>
                    onUpdateOverride({
                      textDecoration: isUnderlined ? '' : 'underline',
                    })
                  }
                  className={`flex min-h-[36px] flex-1 items-center justify-center cursor-pointer ${
                    isUnderlined
                      ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                      : 'bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                  }`}
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
                {(
                  [
                    { id: 'left', icon: AlignLeft, label: 'Kiri' },
                    { id: 'center', icon: AlignCenter, label: 'Tengah' },
                    { id: 'right', icon: AlignRight, label: 'Kanan' },
                  ] as const
                ).map((al, i) => {
                  const Icon = al.icon;
                  const active = currentAlign === al.id;
                  return (
                    <button
                      key={al.id}
                      type="button"
                      title={al.label}
                      onClick={() => setTextStylePatch({ align: al.id }, { align: al.id })}
                      className={`flex min-h-[36px] flex-1 items-center justify-center cursor-pointer ${
                        i === 1 ? 'border-x border-[var(--color-rule)]' : ''
                      } ${
                        active
                          ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                          : 'bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Color & Swatches */}
          <div className="space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
            <span className="block font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
              Warna &amp; Jarak Huruf
            </span>

            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Warna Teks"
                value={currentFill}
                onChange={(e) => setTextStylePatch({ fill: e.target.value }, { fill: e.target.value })}
                className="h-9 w-10 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
              />
              <div className="flex flex-wrap gap-1.5">
                {TEXT_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => setTextStylePatch({ fill: sw }, { fill: sw })}
                    aria-label={`Warna ${sw}`}
                    className={`h-6 w-6 rounded-full border cursor-pointer ${
                      currentFill.toUpperCase() === sw
                        ? 'scale-110 border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]/35'
                        : 'border-black/20'
                    }`}
                    style={{ backgroundColor: sw }}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Spasi Huruf</span>
                  <span className="font-mono-tech">{currentLetterSpacing}</span>
                </span>
                <input
                  type="range"
                  min={-6}
                  max={28}
                  step={1}
                  value={currentLetterSpacing}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setTextStylePatch({ letterSpacing: val }, { letterSpacing: val });
                  }}
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Tinggi Baris</span>
                  <span className="font-mono-tech">{currentLineHeight.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.8}
                  max={2.1}
                  step={0.05}
                  value={currentLineHeight}
                  onChange={(e) =>
                    onUpdateOverride({ lineHeight: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>
            </div>
          </div>

          {/* Outline & Shadow Controls */}
          <div className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
            <span className="block font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
              Outline &amp; Bayangan Teks
            </span>

            <div className="flex items-center gap-2.5">
              <input
                type="color"
                aria-label="Warna Outline"
                title="Warna Outline"
                value={currentStrokeColor}
                onChange={(e) =>
                  onUpdateOverride({
                    stroke: e.target.value,
                    strokeWidth: Math.max(2, currentStrokeWidth),
                  })
                }
                className="h-8 w-8 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
              />
              <label className="min-w-0 flex-1 space-y-1 text-xs">
                <span className="flex justify-between text-[var(--color-ink-2)]">
                  <span>Tebal Outline</span>
                  <span className="font-mono-tech">{currentStrokeWidth}px</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={currentStrokeWidth}
                  onChange={(e) =>
                    onUpdateOverride({
                      stroke: currentStrokeColor,
                      strokeWidth: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[var(--color-accent)]"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-medium text-[var(--color-ink-2)]">
                Efek Bayangan / Glow
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {SHADOW_PRESETS.map((sp) => {
                  const active =
                    currentShadowColor === sp.shadowColor ||
                    (sp.id === 'none' && currentShadowColor === 'none');
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() =>
                        onUpdateOverride({
                          shadowColor: sp.shadowColor,
                          shadowBlur: sp.shadowBlur,
                        })
                      }
                      className={`min-h-[32px] rounded-[var(--radius-xs)] border px-1.5 text-[11px] font-medium cursor-pointer ${
                        active
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                      }`}
                    >
                      {sp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="flex justify-between text-[var(--color-ink-2)]">
                <span>Radius Blur Bayangan</span>
                <span className="font-mono-tech">{currentShadowBlur}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={36}
                step={2}
                value={currentShadowBlur}
                onChange={(e) =>
                  onUpdateOverride({
                    shadowColor:
                      currentShadowColor && currentShadowColor !== 'none'
                        ? currentShadowColor
                        : 'rgba(15, 23, 42, 0.42)',
                    shadowBlur: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--color-accent)]"
              />
            </label>
          </div>

          {/* Transform */}
          <div className="grid grid-cols-1 gap-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3 sm:grid-cols-3">
            <label className="block space-y-1 text-xs">
              <span className="flex justify-between text-[var(--color-ink-2)]">
                <span>Rotasi</span>
                <span className="font-mono-tech">{currentRotation}°</span>
              </span>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={currentRotation}
                onChange={(e) => {
                  const rot = Number(e.target.value);
                  setTextStylePatch({ rotation: rot }, { rotation: rot });
                }}
                className="w-full accent-[var(--color-accent)]"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="flex justify-between text-[var(--color-ink-2)]">
                <span>Skala</span>
                <span className="font-mono-tech">{currentScale.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.05}
                value={currentScale}
                onChange={(e) => {
                  const sc = Number(e.target.value);
                  onUpdateOverride({ scaleX: sc, scaleY: sc });
                }}
                className="w-full accent-[var(--color-accent)]"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="flex justify-between text-[var(--color-ink-2)]">
                <span>Opasitas</span>
                <span className="font-mono-tech">{Math.round(currentOpacity * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={currentOpacity}
                onChange={(e) => onUpdateOverride({ opacity: Number(e.target.value) })}
                className="w-full accent-[var(--color-accent)]"
              />
            </label>
          </div>
        </div>
      )}

      {/* STICKER / ASSET CONTROLS */}
      {isAsset && (
        <div className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
          <label className="block space-y-1 text-xs">
            <span className="flex justify-between text-[var(--color-ink-2)]">
              <span>Skala Stiker</span>
              <span className="font-mono-tech">{currentScale.toFixed(2)}×</span>
            </span>
            <input
              type="range"
              min={0.3}
              max={3}
              step={0.05}
              value={currentScale}
              onChange={(e) => {
                const sc = Number(e.target.value);
                onUpdateOverride({ scaleX: sc, scaleY: sc });
              }}
              className="w-full accent-[var(--color-accent)]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="flex justify-between text-[var(--color-ink-2)]">
              <span>Rotasi</span>
              <span className="font-mono-tech">{currentRotation}°</span>
            </span>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={currentRotation}
              onChange={(e) => onUpdateOverride({ rotation: Number(e.target.value) })}
              className="w-full accent-[var(--color-accent)]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="flex justify-between text-[var(--color-ink-2)]">
              <span>Opasitas Stiker</span>
              <span className="font-mono-tech">{Math.round(currentOpacity * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={currentOpacity}
              onChange={(e) => onUpdateOverride({ opacity: Number(e.target.value) })}
              className="w-full accent-[var(--color-accent)]"
            />
          </label>
        </div>
      )}

      {/* LAYER ORDER (STICKER CUTOUT VS CUSTOM TEXT) */}
      {canReorderLayer && onMoveLayer && (
        <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span className="font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
              Urutan Layer (Tumpuk Cutout &amp; Teks)
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => onMoveLayer('back')}
              title="Paling Belakang"
              className="studio-btn-ghost min-h-[34px] justify-center gap-1 rounded-[var(--radius-xs)] px-1.5 text-[10px]"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Belakang</span>
            </button>
            <button
              type="button"
              onClick={() => onMoveLayer('backward')}
              title="Turunkan 1 Layer"
              className="studio-btn-ghost min-h-[34px] justify-center gap-1 rounded-[var(--radius-xs)] px-1.5 text-[10px]"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              <span>Turun</span>
            </button>
            <button
              type="button"
              onClick={() => onMoveLayer('forward')}
              title="Naikkan 1 Layer"
              className="studio-btn-ghost min-h-[34px] justify-center gap-1 rounded-[var(--radius-xs)] px-1.5 text-[10px]"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>Naik</span>
            </button>
            <button
              type="button"
              onClick={() => onMoveLayer('front')}
              title="Paling Depan"
              className="studio-btn-ghost min-h-[34px] justify-center gap-1 rounded-[var(--radius-xs)] px-1.5 text-[10px]"
            >
              <ArrowUpToLine className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              <span className="hidden sm:inline">Depan</span>
            </button>
          </div>
        </div>
      )}

      {/* POSITION PRECISION: ALIGN CENTER & NUDGE ARROWS */}
      {(onAlignNode || onNudgeNode) && (
        <div className="space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--color-ink-3)] uppercase">
              Posisi &amp; Presisi
            </span>
            {onNudgeNode && (
              <div className="flex overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
                {([5, 20] as const).map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setNudgeStep(step)}
                    className={`px-2 py-0.5 font-mono-tech text-[10px] font-semibold cursor-pointer ${
                      nudgeStep === step
                        ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                        : 'bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                    }`}
                  >
                    {step}px
                  </button>
                ))}
              </div>
            )}
          </div>

          {onAlignNode && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onAlignNode('center-x')}
                className="studio-btn-ghost min-h-[34px] justify-center gap-1.5 rounded-[var(--radius-xs)] px-2 py-1 text-[11px]"
              >
                <AlignCenterHorizontal className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                <span>Tengah H</span>
              </button>
              <button
                type="button"
                onClick={() => onAlignNode('center-y')}
                className="studio-btn-ghost min-h-[34px] justify-center gap-1.5 rounded-[var(--radius-xs)] px-2 py-1 text-[11px]"
              >
                <AlignCenterVertical className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                <span>Tengah V</span>
              </button>
            </div>
          )}

          {onNudgeNode && (
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                aria-label="Geser kiri"
                onClick={() => onNudgeNode(-nudgeStep, 0)}
                className="studio-btn-ghost min-h-[34px] justify-center rounded-[var(--radius-xs)] px-2"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Geser atas"
                onClick={() => onNudgeNode(0, -nudgeStep)}
                className="studio-btn-ghost min-h-[34px] justify-center rounded-[var(--radius-xs)] px-2"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Geser bawah"
                onClick={() => onNudgeNode(0, nudgeStep)}
                className="studio-btn-ghost min-h-[34px] justify-center rounded-[var(--radius-xs)] px-2"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Geser kanan"
                onClick={() => onNudgeNode(nudgeStep, 0)}
                className="studio-btn-ghost min-h-[34px] justify-center rounded-[var(--radius-xs)] px-2"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
