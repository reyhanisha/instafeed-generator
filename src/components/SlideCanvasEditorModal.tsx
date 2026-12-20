import { useEffect, useRef, useState } from 'react';
import Konva from 'konva';
import {
  Check,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Sliders,
  Sticker,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { listStoredAssets, loadAllAssetImages } from '../engine/assetManager';
import { decodeImageFromBlob, SLICE_HEIGHT, SLICE_WIDTH } from '../engine/bannerEngine';
import {
  computeAlignedNodePosition,
  computeNudgedNodePosition,
} from '../engine/canvasHelpers';
import { BUILTIN_FONTS, listStoredFonts } from '../engine/fontManager';
import { triggerHaptic } from '../engine/haptics';
import { MASK_SHAPE_OPTIONS } from '../engine/maskShapes';
import { renderSlideToStage } from '../engine/slideRenderer';
import type {
  AssetRecord,
  FontRecord,
  MaskShapePreset,
  NodeOverride,
  PlacedAsset,
  PlacedText,
  ProjectRecord,
  SlideItem,
  ThemePlugin,
} from '../types/studio';
import { CanvasStageSkeleton } from './StudioSkeleton';
import { RichNodeInspector } from './RichNodeInspector';

interface SlideCanvasEditorModalProps {
  open: boolean;
  slide: SlideItem | null;
  slideNumber: number;
  project: ProjectRecord;
  theme: ThemePlugin;
  onClose: () => void;
  onUpdateSlide: (patch: Partial<SlideItem>) => void;
}

type SlideInspectorTab = 'foto' | 'teks' | 'stiker' | 'seleksi';

export function SlideCanvasEditorModal({
  open,
  slide,
  slideNumber,
  project,
  theme,
  onClose,
  onUpdateSlide,
}: SlideCanvasEditorModalProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const loadedAssetsRef = useRef<Record<string, HTMLImageElement | null>>({});
  const selectedNodeIdRef = useRef<string | null>(null);
  const hasRenderedRef = useRef(false);

  const [stageScale, setStageScale] = useState(0.32);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SlideInspectorTab>('foto');
  const [loadingStage, setLoadingStage] = useState(true);
  const [assetsReadyVersion, setAssetsReadyVersion] = useState(0);
  const [storedAssets, setStoredAssets] = useState<AssetRecord[]>([]);
  const [storedFonts, setStoredFonts] = useState<FontRecord[]>([]);
  const [assetThumbUrls, setAssetThumbUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const handleAndroidBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('studio-android-back', handleAndroidBack);
    return () => window.removeEventListener('studio-android-back', handleAndroidBack);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      hasRenderedRef.current = false;
      setSelectedNodeId(null);
      stageRef.current?.destroy();
      stageRef.current = null;
      return;
    }

    let cancelled = false;
    let revokeAssets: (() => void) | null = null;
    Promise.all([listStoredAssets(), listStoredFonts(), loadAllAssetImages()]).then(
      ([assetItems, fontItems, loadedAssets]) => {
        if (cancelled) {
          loadedAssets.revokeAll();
          return;
        }
        revokeAssets = loadedAssets.revokeAll;
        loadedAssetsRef.current = loadedAssets.images;
        setStoredAssets(assetItems);
        setStoredFonts(fontItems);
        setAssetsReadyVersion((v) => v + 1);
      }
    );

    return () => {
      cancelled = true;
      revokeAssets?.();
    };
  }, [open]);

  useEffect(() => {
    const urls: Record<string, string> = {};
    for (const a of storedAssets) {
      if (a.type === 'sticker_png' || a.type === 'svg') {
        urls[a.id] = URL.createObjectURL(a.blob);
      }
    }
    setAssetThumbUrls(urls);
    return () => {
      for (const u of Object.values(urls)) URL.revokeObjectURL(u);
    };
  }, [storedAssets]);

  useEffect(() => {
    if (!open) return;
    const updateSize = () => {
      if (!wrapperRef.current) return;
      const w = wrapperRef.current.clientWidth;
      if (w > 0) setStageScale(w / SLICE_WIDTH);
    };
    updateSize();
    const obs = new ResizeObserver(updateSize);
    if (wrapperRef.current) obs.observe(wrapperRef.current);
    return () => obs.disconnect();
  }, [open]);

  useEffect(() => {
    selectedNodeIdRef.current = selectedNodeId;
  }, [selectedNodeId]);

  useEffect(() => {
    if (!open || !slide || !stageContainerRef.current) return;

    Konva.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    let cancelled = false;

    if (!stageRef.current) {
      stageRef.current = new Konva.Stage({
        container: stageContainerRef.current,
        width: SLICE_WIDTH * stageScale,
        height: SLICE_HEIGHT * stageScale,
        scaleX: stageScale,
        scaleY: stageScale,
      });
    } else {
      stageRef.current.width(SLICE_WIDTH * stageScale);
      stageRef.current.height(SLICE_HEIGHT * stageScale);
      stageRef.current.scale({ x: stageScale, y: stageScale });
    }

    const stage = stageRef.current;
    if (!hasRenderedRef.current) {
      setLoadingStage(true);
    }

    decodeImageFromBlob(slide.blob)
      .then((img) => {
        if (cancelled) return;

        renderSlideToStage(stage, slide, theme, {
          photo: img,
          assetImages: loadedAssetsRef.current,
          seamTop: project.seamTopConfig,
          seamBottom: project.seamBottomConfig,
          backdropStyle: project.backdropStyle,
          interactive: true,
          onOverrideChange: (nodeId, override) => {
            onUpdateSlide({
              canvasOverrides: {
                ...(slide.canvasOverrides || {}),
                [nodeId]: override,
              },
            });
          },
        });

        const uiLayer = new Konva.Layer({ name: 'ui-transformer' });
        const tr = new Konva.Transformer({
          rotateEnabled: true,
          keepRatio: false,
          borderStroke: '#2563EB',
          borderStrokeWidth: 2,
          anchorStroke: '#2563EB',
          anchorFill: '#FFFFFF',
          anchorSize: 12,
        });
        uiLayer.add(tr);
        stage.add(uiLayer);
        transformerRef.current = tr;

        const curSel = selectedNodeIdRef.current;
        if (curSel) {
          const target = stage.findOne(`#${curSel}`);
          tr.nodes(target ? [target] : []);
          if (!target) setSelectedNodeId(null);
        }

        stage.off('click tap');
        stage.on('click tap', (e) => {
          if (e.target === stage) {
            tr.nodes([]);
            setSelectedNodeId(null);
            return;
          }
          let cur: Konva.Node | null = e.target;
          while (cur && cur !== stage) {
            if (cur.hasName('selectable') && cur.id()) {
              tr.nodes([cur]);
              setSelectedNodeId(cur.id());
              setActiveTab('seleksi');
              return;
            }
            cur = cur.getParent();
          }
          tr.nodes([]);
          setSelectedNodeId(null);
        });

        uiLayer.batchDraw();
        hasRenderedRef.current = true;
        if (!cancelled) setLoadingStage(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingStage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    slide,
    theme,
    project.seamTopConfig,
    project.seamBottomConfig,
    project.backdropStyle,
    stageScale,
    assetsReadyVersion,
    onUpdateSlide,
  ]);

  useEffect(() => {
    const stage = stageRef.current;
    const tr = transformerRef.current;
    if (!stage || !tr) return;
    if (!selectedNodeId) {
      tr.nodes([]);
    } else {
      const target = stage.findOne(`#${selectedNodeId}`);
      tr.nodes(target ? [target] : []);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedNodeId]);

  if (!open || !slide) return null;

  const photoSlotNodeId = 'slot:slide_photo';
  const photoOverride = slide.canvasOverrides?.[photoSlotNodeId] || {};
  const selectedOverride = selectedNodeId ? slide.canvasOverrides?.[selectedNodeId] || {} : {};
  const selectedCustomText = (slide.placedTexts || []).find(
    (t) => t.id === selectedNodeId || `text:${t.id}` === selectedNodeId
  );
  const isSelectedSticker = Boolean(selectedNodeId?.startsWith('asset:'));
  const imageAssets = storedAssets.filter((a) => a.type === 'sticker_png' || a.type === 'svg');

  const updateOverride = (nodeId: string, patch: Partial<NodeOverride>) => {
    onUpdateSlide({
      canvasOverrides: {
        ...(slide.canvasOverrides || {}),
        [nodeId]: {
          ...(slide.canvasOverrides?.[nodeId] || {}),
          ...patch,
        },
      },
    });
  };

  const resetSlideNode = (nodeId: string) => {
    const next = { ...(slide.canvasOverrides || {}) };
    delete next[nodeId];
    onUpdateSlide({ canvasOverrides: next });
  };

  const handleAddText = () => {
    triggerHaptic('selection');
    const id = `slide_text_${Date.now()}`;
    const nextItem: PlacedText = {
      id,
      text: 'Ketuk untuk edit',
      x: 160,
      y: 220,
      width: 760,
      fontSize: 48,
      fontFamily: BUILTIN_FONTS[0].familyName,
      fontStyle: 'bold',
      fill: '#FFFFFF',
      align: 'center',
      rotation: 0,
    };
    onUpdateSlide({
      placedTexts: [...(slide.placedTexts || []), nextItem],
    });
    setSelectedNodeId(`text:${id}`);
    setActiveTab('seleksi');
  };

  const handleUpdateText = (id: string, patch: Partial<PlacedText>) => {
    const nodeKey = `text:${id}`;
    const existingOv = slide.canvasOverrides?.[nodeKey];
    let nextOverrides = slide.canvasOverrides;

    if (
      existingOv &&
      (patch.text !== undefined ||
        patch.fontFamily !== undefined ||
        patch.fontSize !== undefined ||
        patch.fontStyle !== undefined ||
        patch.fill !== undefined ||
        patch.align !== undefined ||
        patch.letterSpacing !== undefined ||
        patch.rotation !== undefined)
    ) {
      const cleanedOv = { ...existingOv };
      if (patch.text !== undefined) delete cleanedOv.text;
      if (patch.fontFamily !== undefined) delete cleanedOv.fontFamily;
      if (patch.fontSize !== undefined) delete cleanedOv.fontSize;
      if (patch.fontStyle !== undefined) delete cleanedOv.fontStyle;
      if (patch.fill !== undefined) delete cleanedOv.fill;
      if (patch.align !== undefined) delete cleanedOv.align;
      if (patch.letterSpacing !== undefined) delete cleanedOv.letterSpacing;
      if (patch.rotation !== undefined) delete cleanedOv.rotation;
      nextOverrides = {
        ...(slide.canvasOverrides || {}),
        [nodeKey]: cleanedOv,
      };
    }

    onUpdateSlide({
      placedTexts: (slide.placedTexts || []).map((t) => (t.id === id ? { ...t, ...patch } : t)),
      ...(nextOverrides !== slide.canvasOverrides ? { canvasOverrides: nextOverrides } : {}),
    });
  };

  const handleRemoveText = (idOrNodeId: string) => {
    const id = idOrNodeId.replace(/^text:/, '');
    const nodeKey = `text:${id}`;
    const nextOverrides = { ...(slide.canvasOverrides || {}) };
    delete nextOverrides[nodeKey];
    onUpdateSlide({
      placedTexts: (slide.placedTexts || []).filter((t) => t.id !== id),
      canvasOverrides: nextOverrides,
    });
    if (selectedNodeId === id || selectedNodeId === nodeKey) setSelectedNodeId(null);
  };

  const handleAddSticker = (asset: AssetRecord) => {
    triggerHaptic('selection');
    const instanceId = `slide_sticker_${Date.now()}`;
    const nextAsset: PlacedAsset = {
      instanceId,
      assetId: asset.id,
      x: 420,
      y: 520,
      width: 220,
      height: 220,
      rotation: 0,
      opacity: 1,
    };
    onUpdateSlide({
      placedAssets: [...(slide.placedAssets || []), nextAsset],
    });
    setSelectedNodeId(`asset:${instanceId}`);
  };

  const handleRemoveSticker = (nodeId: string) => {
    const instanceId = nodeId.replace(/^asset:/, '');
    const nextOv = { ...(slide.canvasOverrides || {}) };
    delete nextOv[nodeId];
    onUpdateSlide({
      placedAssets: (slide.placedAssets || []).filter((a) => a.instanceId !== instanceId),
      canvasOverrides: nextOv,
    });
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const handleResetAll = () => {
    onUpdateSlide({
      canvasOverrides: {},
      placedAssets: [],
      placedTexts: [],
    });
    setSelectedNodeId(null);
  };

  return (
    <div
      className="studio-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 lg:items-center lg:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Edit Kanvas Slide ${slideNumber}`}
        onClick={(e) => e.stopPropagation()}
        className="studio-drawer-enter flex h-[96dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[20px] border border-b-0 border-[var(--color-rule-strong)] bg-[var(--color-paper)] pb-[var(--safe-bottom)] shadow-2xl lg:h-auto lg:max-h-[92vh] lg:rounded-[var(--radius-md)] lg:border-b lg:pb-0"
      >
        <div className="flex shrink-0 justify-center bg-[var(--color-paper-2)] pt-2 pb-1 lg:hidden">
          <span className="h-1 w-10 rounded-full bg-[var(--color-ink-3)]/40" aria-hidden="true" />
        </div>
        {/* Modal Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3">
          <div>
            <h3 className="font-display text-base font-bold text-[var(--color-ink)]">
              Edit Kanvas Slide {String(slideNumber).padStart(2, '0')}
            </h3>
            <p className="text-[11px] text-[var(--color-ink-3)]">
              Geser, putar, zoom foto, ganti mask, atau tambah teks &amp; stiker.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetAll}
              className="studio-btn-ghost min-h-[34px] px-2.5 py-1 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="studio-btn-primary min-h-[34px] px-3.5 py-1 text-xs"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Simpan &amp; Tutup</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup editor slide"
              className="studio-btn-ghost min-h-[34px] px-2 py-1 sm:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Split Editor Body */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Left: Interactive 4:5 Slide Stage */}
          <div className="drafting-mat flex shrink-0 items-center justify-center border-b border-[var(--color-rule)] bg-[var(--color-mat)] px-3 py-2.5 sm:py-3.5 lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-5">
            <div
              ref={wrapperRef}
              className="relative aspect-[4/5] w-full max-w-[230px] overflow-hidden border border-[var(--color-rule-strong)] bg-[var(--color-paper-2)] shadow-md sm:max-w-[270px] lg:max-w-[380px]"
            >
              <div ref={stageContainerRef} className="h-full w-full" />
              {loadingStage && (
                <div className="absolute inset-0 z-20">
                  <CanvasStageSkeleton />
                </div>
              )}
            </div>
          </div>

          {/* Right: Slide Inspector Tabs */}
          <aside className="flex min-h-0 flex-1 flex-col border-t border-[var(--color-rule)] bg-[var(--color-paper)] lg:border-t-0 lg:border-l lg:overflow-hidden">
            <div className="grid grid-cols-4 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]">
              {(
                [
                  { id: 'foto', label: 'Foto', icon: ImageIcon },
                  { id: 'teks', label: 'Teks', icon: Type },
                  { id: 'stiker', label: 'Stiker', icon: Sticker },
                  { id: 'seleksi', label: 'Seleksi', icon: Sliders },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium cursor-pointer ${
                      active
                        ? 'bg-[var(--color-paper)] text-[var(--color-ink)]'
                        : 'text-[var(--color-ink-3)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {active && (
                      <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-[var(--color-accent)]" />
                    )}
                    <Icon className={`h-3.5 w-3.5 ${active ? 'text-[var(--color-accent)]' : ''}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {activeTab === 'foto' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-[var(--color-ink-2)]">
                      Gaya Latar Slide
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['themed', 'original'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onUpdateSlide({ styleMode: m })}
                          className={`rounded-[var(--radius-xs)] border py-2 text-xs font-medium cursor-pointer ${
                            (slide.styleMode ?? 'themed') === m
                              ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-ink)]'
                              : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
                          }`}
                        >
                          {m === 'themed' ? 'Ikuti Tema' : 'Full Original'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-[var(--color-rule)] pt-3">
                    <span className="block text-xs font-medium text-[var(--color-ink-2)]">
                      Bentuk Masking Foto
                    </span>
                    <select
                      value={photoOverride.maskShape ?? 'rect'}
                      onChange={(e) =>
                        updateOverride(photoSlotNodeId, {
                          maskShape: e.target.value as MaskShapePreset,
                        })
                      }
                      className="studio-input text-xs"
                    >
                      {MASK_SHAPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="block space-y-1 text-xs">
                    <span className="flex justify-between text-[var(--color-ink-2)]">
                      <span>Zoom Foto di Frame</span>
                      <span className="font-mono-tech">
                        {(photoOverride.photoScale ?? 1).toFixed(2)}×
                      </span>
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={photoOverride.photoScale ?? 1}
                      onChange={(e) =>
                        updateOverride(photoSlotNodeId, {
                          photoScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--color-accent)]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="flex justify-between text-[var(--color-ink-2)]">
                      <span>Geser Horizontal</span>
                      <span className="font-mono-tech">{photoOverride.photoOffsetX ?? 0}</span>
                    </span>
                    <input
                      type="range"
                      min={-300}
                      max={300}
                      step={5}
                      value={photoOverride.photoOffsetX ?? 0}
                      onChange={(e) =>
                        updateOverride(photoSlotNodeId, {
                          photoOffsetX: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--color-accent)]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="flex justify-between text-[var(--color-ink-2)]">
                      <span>Geser Vertikal</span>
                      <span className="font-mono-tech">{photoOverride.photoOffsetY ?? 0}</span>
                    </span>
                    <input
                      type="range"
                      min={-300}
                      max={300}
                      step={5}
                      value={photoOverride.photoOffsetY ?? 0}
                      onChange={(e) =>
                        updateOverride(photoSlotNodeId, {
                          photoOffsetY: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[var(--color-accent)]"
                    />
                  </label>
                </div>
              )}

              {activeTab === 'teks' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                      Teks Bebas ({(slide.placedTexts || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={handleAddText}
                      className="studio-btn-primary min-h-[30px] px-2.5 py-1 text-[11px]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah Teks</span>
                    </button>
                  </div>

                  {(slide.placedTexts || []).length === 0 ? (
                    <p className="rounded-[var(--radius-xs)] border border-dashed border-[var(--color-rule)] p-4 text-center text-xs text-[var(--color-ink-3)]">
                      Klik <strong>Tambah Teks</strong> untuk menulis catatan atau tanggal di slide ini.
                    </p>
                  ) : (
                    (slide.placedTexts || []).map((item) => (
                      <div
                        key={item.id}
                        className="space-y-2 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={item.text}
                            onChange={(e) => handleUpdateText(item.id, { text: e.target.value })}
                            className="studio-input min-h-[34px] text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveText(item.id)}
                            aria-label="Hapus teks"
                            className="studio-btn-ghost min-h-[34px] px-2 text-[var(--color-danger)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-[1fr_72px_36px] gap-1.5">
                          <select
                            value={item.fontFamily}
                            onChange={(e) =>
                              handleUpdateText(item.id, { fontFamily: e.target.value })
                            }
                            className="studio-input min-h-[32px] text-[11px]"
                          >
                            {BUILTIN_FONTS.map((bf) => (
                              <option key={bf.id} value={bf.familyName}>
                                {bf.label}
                              </option>
                            ))}
                            {storedFonts.map((cf) => (
                              <option key={cf.id} value={`"${cf.familyName}", serif`}>
                                {cf.familyName}
                              </option>
                            ))}
                          </select>

                          <input
                            type="number"
                            min={16}
                            max={160}
                            value={item.fontSize}
                            onChange={(e) =>
                              handleUpdateText(item.id, { fontSize: Number(e.target.value) || 40 })
                            }
                            className="studio-input min-h-[32px] text-xs"
                          />

                          <input
                            type="color"
                            value={item.fill}
                            onChange={(e) => handleUpdateText(item.id, { fill: e.target.value })}
                            className="h-8 w-9 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'stiker' && (
                <div className="space-y-3">
                  <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                    Pilih Stiker ({imageAssets.length})
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {imageAssets.map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => handleAddSticker(asset)}
                        className="flex flex-col items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 p-2 text-center hover:border-[var(--color-accent)] cursor-pointer"
                      >
                        {assetThumbUrls[asset.id] && (
                          <img
                            src={assetThumbUrls[asset.id]}
                            alt={asset.label}
                            className="h-8 w-8 object-contain"
                          />
                        )}
                        <span className="w-full truncate text-[10px] font-medium text-[var(--color-ink)]">
                          {asset.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'seleksi' && (
                <RichNodeInspector
                  selectedNodeId={selectedNodeId}
                  override={selectedOverride}
                  onUpdateOverride={(patch) => {
                    if (selectedNodeId) updateOverride(selectedNodeId, patch);
                  }}
                  onResetNode={() => {
                    if (selectedNodeId) resetSlideNode(selectedNodeId);
                  }}
                  customText={selectedCustomText ?? null}
                  onUpdateCustomText={(patch) => {
                    if (selectedCustomText) handleUpdateText(selectedCustomText.id, patch);
                  }}
                  onRemoveCustomText={() => {
                    if (selectedCustomText) handleRemoveText(selectedCustomText.id);
                  }}
                  isSticker={isSelectedSticker}
                  onRemoveSticker={() => {
                    if (selectedNodeId) handleRemoveSticker(selectedNodeId);
                  }}
                  onAlignNode={(axis) => {
                    if (!selectedNodeId) return;
                    const pos = computeAlignedNodePosition(
                      stageRef.current,
                      selectedNodeId,
                      SLICE_WIDTH,
                      SLICE_HEIGHT,
                      axis
                    );
                    if (pos) updateOverride(selectedNodeId, pos);
                  }}
                  onNudgeNode={(dx, dy) => {
                    if (!selectedNodeId) return;
                    const pos = computeNudgedNodePosition(stageRef.current, selectedNodeId, dx, dy);
                    if (pos) updateOverride(selectedNodeId, pos);
                  }}
                  storedFonts={storedFonts}
                />
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
