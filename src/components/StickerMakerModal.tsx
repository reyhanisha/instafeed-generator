import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Cloud,
  Eraser,
  Eye,
  Loader2,
  Paintbrush,
  RotateCcw,
  Scissors,
  Sparkles,
  Undo2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { importAssetFile, sanitizeAssetId } from '../engine/assetManager';
import {
  applyMagicFloodErase,
  decodeAndScaleToCanvas,
  exportStickerPngBlob,
  paintCutoutBrush,
  removePhotoBackgroundAI,
  type BgRemovalProgress,
} from '../engine/stickerCutout';
import type { AssetRecord } from '../types/studio';
import { DriveMediaPickerModal } from './DriveMediaPickerModal';

type ToolMode = 'view' | 'erase' | 'restore' | 'magic';

const OUTLINE_PRESETS = [0, 8, 14, 22] as const;
const OUTLINE_COLORS = ['#FFFFFF', '#FEF08A', '#DBEAFE', '#FCE7F3', '#0F172A'] as const;
const MAX_UNDO_STEPS = 15;

export interface StickerMakerModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (asset: AssetRecord) => void | Promise<void>;
  saveButtonLabel?: string;
}

function createSilhouetteTintCanvas(
  sourceCanvas: HTMLCanvasElement,
  color: string,
): HTMLCanvasElement {
  const tint = document.createElement('canvas');
  tint.width = sourceCanvas.width;
  tint.height = sourceCanvas.height;
  const ctx = tint.getContext('2d');
  if (!ctx) return tint;
  ctx.drawImage(sourceCanvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, tint.width, tint.height);
  return tint;
}

export const StickerMakerModal: React.FC<StickerMakerModalProps> = ({
  open,
  onClose,
  onSaved,
  saveButtonLabel = 'Simpan Stiker',
}) => {
  const [driveOpen, setDriveOpen] = useState(false);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [labelInput, setLabelInput] = useState('');
  const [aliasInput, setAliasInput] = useState('');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<BgRemovalProgress | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [toolMode, setToolMode] = useState<ToolMode>('erase');
  const [brushRadius, setBrushRadius] = useState<number>(22);
  const [magicTolerance, setMagicTolerance] = useState<number>(34);
  const [outlinePx, setOutlinePx] = useState<number>(12);
  const [outlineColor, setOutlineColor] = useState<string>('#FFFFFF');
  const [undoCount, setUndoCount] = useState<number>(0);

  const sourceBlobRef = useRef<Blob | null>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cutoutCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tintCacheRef = useRef<{ canvas: HTMLCanvasElement; color: string; version: number } | null>(
    null,
  );
  const cutoutVersionRef = useRef<number>(0);
  const historyRef = useRef<ImageData[]>([]);
  const drawingRef = useRef<{ active: boolean; prevX: number; prevY: number }>({
    active: false,
    prevX: 0,
    prevY: 0,
  });

  const renderDisplayCanvas = useCallback(() => {
    const cutout = cutoutCanvasRef.current;
    const display = displayCanvasRef.current;
    if (!cutout || !display) return;

    const pad = Math.max(0, Math.round(outlinePx));
    const targetW = cutout.width + pad * 2;
    const targetH = cutout.height + pad * 2;

    if (display.width !== targetW || display.height !== targetH) {
      display.width = targetW;
      display.height = targetH;
    }

    const ctx = display.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, targetW, targetH);

    if (pad > 0) {
      const version = cutoutVersionRef.current;
      if (
        !tintCacheRef.current ||
        tintCacheRef.current.version !== version ||
        tintCacheRef.current.color !== outlineColor
      ) {
        tintCacheRef.current = {
          canvas: createSilhouetteTintCanvas(cutout, outlineColor),
          color: outlineColor,
          version,
        };
      }
      const tint = tintCacheRef.current.canvas;
      const steps = Math.max(12, Math.min(28, pad * 2));
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        ctx.drawImage(
          tint,
          pad + Math.cos(angle) * pad,
          pad + Math.sin(angle) * pad,
        );
      }
      ctx.drawImage(tint, pad, pad);
    }

    ctx.drawImage(cutout, pad, pad);
  }, [outlineColor, outlinePx]);

  useEffect(() => {
    if (hasPhoto) {
      renderDisplayCanvas();
    }
  }, [hasPhoto, outlineColor, outlinePx, renderDisplayCanvas]);

  const pushUndoSnapshot = useCallback(() => {
    const cutout = cutoutCanvasRef.current;
    const ctx = cutout?.getContext('2d');
    if (!cutout || !ctx) return;
    const snap = ctx.getImageData(0, 0, cutout.width, cutout.height);
    const next = [...historyRef.current, snap];
    historyRef.current = next.length > MAX_UNDO_STEPS ? next.slice(next.length - MAX_UNDO_STEPS) : next;
    setUndoCount(historyRef.current.length);
  }, []);

  const markCutoutDirty = useCallback(() => {
    cutoutVersionRef.current += 1;
    renderDisplayCanvas();
  }, [renderDisplayCanvas]);

  const handleResetModalState = useCallback(() => {
    sourceBlobRef.current = null;
    originalCanvasRef.current = null;
    cutoutCanvasRef.current = null;
    tintCacheRef.current = null;
    historyRef.current = [];
    setUndoCount(0);
    setHasPhoto(false);
    setProcessing(false);
    setProgress(null);
    setSaving(false);
    setError(null);
    setLabelInput('');
    setAliasInput('');
  }, []);

  useEffect(() => {
    if (!open) {
      setDriveOpen(false);
      handleResetModalState();
    }
  }, [open, handleResetModalState]);

  const runCutoutOnBlob = useCallback(
    async (blob: Blob, pushHistoryBefore = false) => {
      setProcessing(true);
      setError(null);
      setProgress({ stage: 'preparing', percent: 6, label: 'Menyiapkan foto...' });

      try {
        if (pushHistoryBefore) {
          pushUndoSnapshot();
        }
        const { cutoutCanvas, originalCanvas } = await removePhotoBackgroundAI(blob, (info) => {
          setProgress(info);
        });
        originalCanvasRef.current = originalCanvas;
        cutoutCanvasRef.current = cutoutCanvas;
        setHasPhoto(true);
        setToolMode('erase');
        cutoutVersionRef.current += 1;
        requestAnimationFrame(() => renderDisplayCanvas());
      } catch (err) {
        // Fallback: if AI fails on a device, keep original scaled photo so manual/magic erase still works!
        try {
          const fallback = await decodeAndScaleToCanvas(blob, 960);
          const copy = document.createElement('canvas');
          copy.width = fallback.canvas.width;
          copy.height = fallback.canvas.height;
          copy.getContext('2d')?.drawImage(fallback.canvas, 0, 0);
          originalCanvasRef.current = fallback.canvas;
          cutoutCanvasRef.current = copy;
          setHasPhoto(true);
          setToolMode('magic');
          cutoutVersionRef.current += 1;
          requestAnimationFrame(() => renderDisplayCanvas());
        } catch {
          // ignore
        }
        setError(
          err instanceof Error
            ? `AI Hapus BG gagal (${err.message}). Gunakan Magic Tap / Brush Hapus untuk memotong manual.`
            : 'AI Hapus BG gagal. Gunakan Magic Tap / Brush Hapus untuk memotong manual.',
        );
      } finally {
        setProcessing(false);
      }
    },
    [pushUndoSnapshot, renderDisplayCanvas],
  );

  const handleLoadSourceFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        setError('Pilih file gambar (JPG, PNG, WebP) untuk dijadikan stiker.');
        return;
      }

      historyRef.current = [];
      setUndoCount(0);
      sourceBlobRef.current = file;

      const baseName = file.name.replace(/\.[^.]+$/, '');
      const cleanLabel = baseName.replace(/[_-]+/g, ' ').trim() || 'Stiker Foto';
      const cleanAlias = sanitizeAssetId(`stiker_${baseName}`);
      setLabelInput((prev) => prev || cleanLabel);
      setAliasInput((prev) => prev || cleanAlias);

      // Show decoded photo immediately while AI runs
      try {
        const { canvas } = await decodeAndScaleToCanvas(file, 960);
        const clone = document.createElement('canvas');
        clone.width = canvas.width;
        clone.height = canvas.height;
        clone.getContext('2d')?.drawImage(canvas, 0, 0);
        originalCanvasRef.current = canvas;
        cutoutCanvasRef.current = clone;
        setHasPhoto(true);
        cutoutVersionRef.current += 1;
        requestAnimationFrame(() => renderDisplayCanvas());
      } catch {
        // let runCutoutOnBlob surface decode error
      }

      await runCutoutOnBlob(file, false);
    },
    [renderDisplayCanvas, runCutoutOnBlob],
  );

  const handleUndo = useCallback(() => {
    const cutout = cutoutCanvasRef.current;
    const ctx = cutout?.getContext('2d');
    if (!cutout || !ctx || historyRef.current.length === 0) return;

    const last = historyRef.current[historyRef.current.length - 1];
    historyRef.current = historyRef.current.slice(0, -1);
    setUndoCount(historyRef.current.length);
    ctx.putImageData(last, 0, 0);
    markCutoutDirty();
  }, [markCutoutDirty]);

  const handleRestoreFullOriginal = useCallback(() => {
    const cutout = cutoutCanvasRef.current;
    const orig = originalCanvasRef.current;
    const ctx = cutout?.getContext('2d');
    if (!cutout || !orig || !ctx) return;

    pushUndoSnapshot();
    ctx.clearRect(0, 0, cutout.width, cutout.height);
    ctx.drawImage(orig, 0, 0);
    markCutoutDirty();
  }, [markCutoutDirty, pushUndoSnapshot]);

  const handleReRunAi = useCallback(async () => {
    if (!sourceBlobRef.current || processing) return;
    await runCutoutOnBlob(sourceBlobRef.current, true);
  }, [processing, runCutoutOnBlob]);

  const getCutoutCoordsFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const display = displayCanvasRef.current;
    const cutout = cutoutCanvasRef.current;
    if (!display || !cutout) return null;

    const rect = display.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const pad = Math.max(0, Math.round(outlinePx));
    const displayX = ((e.clientX - rect.left) / rect.width) * display.width;
    const displayY = ((e.clientY - rect.top) / rect.height) * display.height;
    return {
      x: displayX - pad,
      y: displayY - pad,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (processing || toolMode === 'view') return;
    const cutout = cutoutCanvasRef.current;
    const orig = originalCanvasRef.current;
    if (!cutout || !orig) return;

    const coords = getCutoutCoordsFromPointer(e);
    if (!coords) return;

    if (toolMode === 'magic') {
      pushUndoSnapshot();
      const changed = applyMagicFloodErase(cutout, coords.x, coords.y, magicTolerance);
      if (changed) {
        markCutoutDirty();
      } else {
        // Revert unused snapshot if user tapped transparent pixel
        historyRef.current = historyRef.current.slice(0, -1);
        setUndoCount(historyRef.current.length);
      }
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    pushUndoSnapshot();
    drawingRef.current = { active: true, prevX: coords.x, prevY: coords.y };
    paintCutoutBrush(cutout, orig, toolMode, coords.x, coords.y, brushRadius);
    markCutoutDirty();
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current.active || processing) return;
    if (toolMode !== 'erase' && toolMode !== 'restore') return;
    const cutout = cutoutCanvasRef.current;
    const orig = originalCanvasRef.current;
    if (!cutout || !orig) return;

    const coords = getCutoutCoordsFromPointer(e);
    if (!coords) return;

    paintCutoutBrush(
      cutout,
      orig,
      toolMode,
      coords.x,
      coords.y,
      brushRadius,
      drawingRef.current.prevX,
      drawingRef.current.prevY,
    );
    drawingRef.current.prevX = coords.x;
    drawingRef.current.prevY = coords.y;
    markCutoutDirty();
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawingRef.current.active) {
      drawingRef.current.active = false;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore release error
      }
    }
  };

  const handleSaveSticker = async () => {
    const cutout = cutoutCanvasRef.current;
    if (!cutout || processing || saving) return;

    setSaving(true);
    setError(null);
    try {
      const pngBlob = await exportStickerPngBlob(cutout, {
        outlinePx,
        outlineColor,
      });
      const safeId = sanitizeAssetId(aliasInput.trim() || labelInput.trim() || `stiker_${Date.now()}`);
      const safeLabel = labelInput.trim() || safeId.replace(/_/g, ' ');
      const file = new File([pngBlob], `${safeId}.png`, { type: 'image/png' });
      const savedAsset = await importAssetFile(file, safeId, safeLabel);
      await onSaved(savedAsset);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan stiker. Pastikan masih ada area gambar yang tersisa.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 backdrop-blur-[2px] lg:items-center lg:p-4"
        onClick={onClose}
      >
        <div
          className="studio-drawer-enter relative flex h-[94dvh] w-full flex-col overflow-hidden rounded-t-[20px] border-t border-[var(--color-rule-strong)] bg-[var(--color-paper)] pb-[var(--safe-bottom)] shadow-2xl lg:h-[90vh] lg:max-w-4xl lg:rounded-[var(--radius-lg)] lg:border"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile Drag Handle */}
          <div className="flex shrink-0 justify-center pt-2.5 pb-1 lg:hidden">
            <span className="h-1.5 w-10 rounded-full bg-[var(--color-rule-strong)]" />
          </div>

          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--color-rule)] px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Scissors className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                <h3 className="truncate font-display text-lg font-bold text-[var(--color-ink)]">
                  Studio Stiker Cutout AI
                </h3>
                <span className="hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-1.5 py-0.5 font-mono-tech text-[10px] text-[var(--color-ink-2)] sm:inline-block">
                  OFFLINE
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-[var(--color-ink-3)]">
                Foto Galeri / Google Drive · Remove BG otomatis + Brush + Die-Cut Outline
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pembuat stiker"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-rule)] text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5 sm:py-4">
            {/* Top Source Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="studio-btn-primary cursor-pointer text-xs">
                <Upload className="h-3.5 w-3.5" />
                <span>{hasPhoto ? 'Ganti Foto Galeri' : 'Pilih Foto Galeri'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleLoadSourceFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => setDriveOpen(true)}
                className="studio-btn-ghost text-xs"
              >
                <Cloud className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                <span>Ambil dari Google Drive</span>
              </button>

              {hasPhoto && (
                <>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => void handleReRunAi()}
                    className="studio-btn-ghost text-xs disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                    <span>Hapus BG Ulang</span>
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleRestoreFullOriginal}
                    className="studio-btn-ghost text-xs disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset ke Foto Asli</span>
                  </button>
                </>
              )}
            </div>

            {/* AI Progress */}
            {processing && progress && (
              <div className="mt-3 rounded-[var(--radius-sm)] border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 font-medium text-[var(--color-ink)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-accent)]" />
                    {progress.label}
                  </span>
                  <span className="font-mono-tech text-[11px] font-semibold text-[var(--color-accent)]">
                    {progress.percent}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-paper-2)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-accent)] transition-all duration-200"
                    style={{ width: `${Math.max(5, progress.percent)}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="mt-3 rounded-[var(--radius-sm)] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-3 py-2 text-xs text-[var(--color-danger)]">
                {error}
              </div>
            )}

            {!hasPhoto ? (
              <div className="drafting-mat mt-4 flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule-strong)] px-6 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm">
                  <Scissors className="h-5 w-5 text-[var(--color-accent)]" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[var(--color-ink)]">
                  Pilih foto momen terbaikmu
                </p>
                <p className="mt-1 max-w-sm text-xs text-[var(--color-ink-3)]">
                  Background akan dihapus otomatis secara offline, lalu kamu bisa merapikan pinggiran
                  dengan Brush atau Magic Tap dan memberi border stiker die-cut.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
                {/* Left: Checkerboard Interactive Cutout Canvas */}
                <div className="space-y-2.5">
                  <div className="drafting-mat relative flex min-h-[260px] max-h-[46dvh] items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-rule)] p-3 sm:min-h-[340px]">
                    <canvas
                      ref={displayCanvasRef}
                      onPointerDown={handleCanvasPointerDown}
                      onPointerMove={handleCanvasPointerMove}
                      onPointerUp={handleCanvasPointerUp}
                      onPointerCancel={handleCanvasPointerUp}
                      className={`max-h-[42dvh] max-w-full object-contain ${
                        toolMode === 'view'
                          ? 'cursor-grab'
                          : 'touch-none cursor-crosshair'
                      }`}
                    />

                    {processing && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--color-paper)]/45 backdrop-blur-[1px]">
                        <span className="rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-1 font-mono-tech text-[11px] font-medium text-[var(--color-ink)] shadow-sm">
                          Memotong objek utama...
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Tool Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 p-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'view', label: 'Geser Halaman', icon: Eye },
                          { id: 'erase', label: 'Hapus', icon: Eraser },
                          { id: 'restore', label: 'Pulihkan', icon: Paintbrush },
                          { id: 'magic', label: 'Magic Tap', icon: Wand2 },
                        ] as const
                      ).map((t) => {
                        const Icon = t.icon;
                        const active = toolMode === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setToolMode(t.id)}
                            className={`flex min-h-[34px] items-center gap-1.5 rounded-[var(--radius-xs)] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                                : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{t.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={undoCount === 0}
                      onClick={handleUndo}
                      className="studio-btn-ghost min-h-[34px] px-2.5 py-1 text-xs disabled:opacity-40"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      <span>Undo ({undoCount})</span>
                    </button>
                  </div>

                  {/* Contextual Tool Slider */}
                  {(toolMode === 'erase' || toolMode === 'restore') && (
                    <div className="flex items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2">
                      <span className="shrink-0 font-mono-tech text-[11px] text-[var(--color-ink-2)]">
                        Ukuran Brush: {brushRadius}px
                      </span>
                      <input
                        type="range"
                        min={6}
                        max={56}
                        value={brushRadius}
                        onChange={(e) => setBrushRadius(Number(e.target.value))}
                        className="w-full accent-[var(--color-accent)]"
                      />
                    </div>
                  )}

                  {toolMode === 'magic' && (
                    <div className="flex items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2">
                      <span className="shrink-0 font-mono-tech text-[11px] text-[var(--color-ink-2)]">
                        Toleransi Warna: {magicTolerance}
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={75}
                        value={magicTolerance}
                        onChange={(e) => setMagicTolerance(Number(e.target.value))}
                        className="w-full accent-[var(--color-accent)]"
                      />
                    </div>
                  )}
                </div>

                {/* Right: Die-Cut Outline & Metadata */}
                <div className="space-y-4">
                  <div className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3.5">
                    <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                      Outline Stiker Die-Cut
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {OUTLINE_PRESETS.map((px) => (
                        <button
                          key={px}
                          type="button"
                          onClick={() => setOutlinePx(px)}
                          className={`min-h-[32px] rounded-[var(--radius-xs)] border px-2.5 py-1 font-mono-tech text-xs cursor-pointer ${
                            outlinePx === px
                              ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                              : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                          }`}
                        >
                          {px === 0 ? 'Tanpa Garis' : `${px}px`}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <span className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                        Tebal: {outlinePx}px
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={28}
                        value={outlinePx}
                        onChange={(e) => setOutlinePx(Number(e.target.value))}
                        className="w-full accent-[var(--color-accent)]"
                      />
                    </div>

                    {outlinePx > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {OUTLINE_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setOutlineColor(c)}
                            aria-label={`Pilih warna outline ${c}`}
                            className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                              outlineColor.toUpperCase() === c
                                ? 'border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]/30'
                                : 'border-[var(--color-rule-strong)]'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                        <label className="flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-1 text-[11px] text-[var(--color-ink-2)] cursor-pointer">
                          <span>Custom</span>
                          <input
                            type="color"
                            value={outlineColor}
                            onChange={(e) => setOutlineColor(e.target.value)}
                            className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3.5">
                    <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                      Identitas Stiker
                    </p>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-[var(--color-ink-2)]">
                        Nama Stiker
                      </label>
                      <input
                        type="text"
                        value={labelInput}
                        onChange={(e) => setLabelInput(e.target.value)}
                        placeholder="Misal: Kucing Gemes / Kita Berdua"
                        className="studio-input"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-[var(--color-ink-2)]">
                        ID Pendek (opsional)
                      </label>
                      <input
                        type="text"
                        value={aliasInput}
                        onChange={(e) => setAliasInput(e.target.value)}
                        placeholder="stiker_momen_01"
                        className="studio-input font-mono-tech text-xs"
                      />
                      {aliasInput && (
                        <p className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                          ID tersimpan:{' '}
                          <span className="text-[var(--color-accent)]">
                            {sanitizeAssetId(aliasInput)}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Action Bar */}
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-3 sm:px-5">
            <button type="button" onClick={onClose} className="studio-btn-ghost text-xs">
              Batal
            </button>
            <button
              type="button"
              disabled={!hasPhoto || processing || saving}
              onClick={() => void handleSaveSticker()}
              className="studio-btn-primary text-xs disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyimpan PNG...</span>
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>{saveButtonLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <DriveMediaPickerModal
        open={driveOpen}
        onClose={() => setDriveOpen(false)}
        onSelectFile={(file) => {
          setDriveOpen(false);
          void handleLoadSourceFile(file);
        }}
        mediaFilter="image"
        title="Pilih Foto dari Google Drive untuk Stiker"
      />
    </>,
    document.body,
  );
};
