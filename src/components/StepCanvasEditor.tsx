import { useEffect, useRef, useState } from 'react';
import Konva from 'konva';
import {
  ArrowRight,
  ArrowUpDown,
  CloudDownload,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Plus,
  Redo2,
  RotateCcw,
  Scissors,
  Sliders,
  Sticker,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { listStoredAssets, loadAllAssetImages } from '../engine/assetManager';
import {
  getProjectCanvasDimensions,
  loadSlotsMediaImages,
  renderBannerToStage,
  reorderUserOverlayNode,
} from '../engine/bannerEngine';
import {
  computeAlignedNodePosition,
  computeNudgedNodePosition,
} from '../engine/canvasHelpers';
import { BUILTIN_FONTS, listStoredFonts } from '../engine/fontManager';
import {
  BACKDROP_GRADIENT_STYLES,
  ROMANTIC_TONE_PRESETS,
  getBackdropStyleCss,
} from '../engine/romanticProps';
import { mount3DPreview, type Preview3DController } from '../engine/threeEngine';
import { DriveMediaPickerModal } from './DriveMediaPickerModal';
import { RichNodeInspector } from './RichNodeInspector';
import { StickerMakerModal } from './StickerMakerModal';
import { CanvasStageSkeleton } from './StudioSkeleton';
import type {
  AssetRecord,
  Camera3DState,
  FontRecord,
  NodeOverride,
  PlacedAsset,
  PlacedText,
  ProjectRecord,
  SeamConfig,
  SeamType,
  ThemePlugin,
} from '../types/studio';

interface StepCanvasEditorProps {
  project: ProjectRecord;
  theme: ThemePlugin;
  onChange: (patch: Partial<ProjectRecord>) => void;
  onNext: () => void;
}

type InspectorTab = 'foto' | 'teks' | 'seleksi' | 'stiker' | 'seam';

const INSPECTOR_TABS: { id: InspectorTab; label: string; icon: typeof ImagePlus }[] = [
  { id: 'foto', label: 'Foto', icon: ImagePlus },
  { id: 'teks', label: 'Teks', icon: Type },
  { id: 'seleksi', label: 'Seleksi', icon: Sliders },
  { id: 'stiker', label: 'Stiker', icon: Sticker },
  { id: 'seam', label: 'Tone', icon: Layers },
];

const SEAM_TYPES: { value: SeamType; label: string }[] = [
  { value: 'smooth-gradient', label: 'Smooth Gradient' },
  { value: 'grain-fade', label: 'Grain Fade' },
  { value: 'divider-line', label: 'Divider Line' },
];

type CanvasHistorySnapshot = Pick<
  ProjectRecord,
  | 'canvasOverrides'
  | 'texts'
  | 'placedTexts'
  | 'placedAssets'
  | 'seamTopConfig'
  | 'seamBottomConfig'
  | 'backdropStyle'
>;

function captureSnapshot(proj: ProjectRecord): CanvasHistorySnapshot {
  return {
    canvasOverrides: proj.canvasOverrides ? { ...proj.canvasOverrides } : {},
    texts: proj.texts ? { ...proj.texts } : {},
    placedTexts: proj.placedTexts ? [...proj.placedTexts] : [],
    placedAssets: proj.placedAssets ? [...proj.placedAssets] : [],
    seamTopConfig: { ...proj.seamTopConfig },
    seamBottomConfig: { ...proj.seamBottomConfig },
    backdropStyle: proj.backdropStyle,
  };
}

export function StepCanvasEditor({
  project,
  theme,
  onChange,
  onNext,
}: StepCanvasEditorProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const canvas3dRef = useRef<HTMLCanvasElement | null>(null);
  const controller3dRef = useRef<Preview3DController | null>(null);
  const loadedAssetImagesRef = useRef<Record<string, HTMLImageElement | null>>({});
  const hasRenderedStageRef = useRef(false);
  const selectedNodeIdRef = useRef<string | null>(null);
  const latestProjectRef = useRef<ProjectRecord>(project);
  latestProjectRef.current = project;
  const lastHistoryPushRef = useRef<{ time: number; key: string }>({ time: 0, key: '' });

  const [undoStack, setUndoStack] = useState<CanvasHistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<CanvasHistorySnapshot[]>([]);
  const [showGuides, setShowGuides] = useState(true);
  const [stageScale, setStageScale] = useState(0.25);
  const [transformMode3d, setTransformMode3d] = useState<'translate' | 'rotate' | 'scale'>('translate');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTab>('foto');
  const [storedAssets, setStoredAssets] = useState<AssetRecord[]>([]);
  const [storedFonts, setStoredFonts] = useState<FontRecord[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const [loadingStage, setLoadingStage] = useState(true);
  const [driveTargetSlotId, setDriveTargetSlotId] = useState<string | null>(null);
  const [stickerMakerOpen, setStickerMakerOpen] = useState(false);
  const [assetThumbUrls, setAssetThumbUrls] = useState<Record<string, string>>({});
  const [assetsReadyVersion, setAssetsReadyVersion] = useState(0);
  const revokeAssetsRef = useRef<(() => void) | null>(null);

  const reloadAssetLibrary = async () => {
    setLoadingAssets(true);
    try {
      const [assetItems, fontItems, loadedAssets] = await Promise.all([
        listStoredAssets(),
        listStoredFonts(),
        loadAllAssetImages(),
      ]);
      revokeAssetsRef.current?.();
      revokeAssetsRef.current = loadedAssets.revokeAll;
      loadedAssetImagesRef.current = loadedAssets.images;
      setStoredAssets(assetItems);
      setStoredFonts(fontItems);
      setAssetsReadyVersion((v) => v + 1);
    } finally {
      setLoadingAssets(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoadingAssets(true);
    Promise.all([listStoredAssets(), listStoredFonts(), loadAllAssetImages()])
      .then(([assetItems, fontItems, loadedAssets]) => {
        if (cancelled) {
          loadedAssets.revokeAll();
          return;
        }
        revokeAssetsRef.current?.();
        revokeAssetsRef.current = loadedAssets.revokeAll;
        loadedAssetImagesRef.current = loadedAssets.images;
        setStoredAssets(assetItems);
        setStoredFonts(fontItems);
        setAssetsReadyVersion((v) => v + 1);
      })
      .finally(() => {
        if (!cancelled) setLoadingAssets(false);
      });
    return () => {
      cancelled = true;
      revokeAssetsRef.current?.();
      revokeAssetsRef.current = null;
    };
  }, []);

  useEffect(() => {
    const urls: Record<string, string> = {};
    for (const a of storedAssets) {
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
  }, [storedAssets]);

  const { width: canvasW, height: canvasH, format, isSingle } = getProjectCanvasDimensions(
    project,
    theme
  );

  useEffect(() => {
    const updateSize = () => {
      if (!wrapperRef.current) return;
      const availableWidth = wrapperRef.current.clientWidth;
      if (availableWidth > 0) {
        setStageScale(availableWidth / canvasW);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (wrapperRef.current) observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, [canvasW]);

  useEffect(() => {
    selectedNodeIdRef.current = selectedNodeId;
  }, [selectedNodeId]);

  useEffect(() => {
    if (theme.engine !== '2d' || !stageContainerRef.current) return;

    Konva.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    let cancelled = false;
    let revokePhotos: (() => void) | null = null;

    if (!stageRef.current) {
      stageRef.current = new Konva.Stage({
        container: stageContainerRef.current,
        width: canvasW * stageScale,
        height: canvasH * stageScale,
        scaleX: stageScale,
        scaleY: stageScale,
      });
    } else {
      stageRef.current.width(canvasW * stageScale);
      stageRef.current.height(canvasH * stageScale);
      stageRef.current.scale({ x: stageScale, y: stageScale });
    }

    const stage = stageRef.current;
    if (!hasRenderedStageRef.current) {
      setLoadingStage(true);
    }

    loadSlotsMediaImages(project.slotsMedia || {})
      .then((loadedPhotos) => {
        if (cancelled) {
          loadedPhotos.revokeAll();
          return;
        }
        revokePhotos = loadedPhotos.revokeAll;

        renderBannerToStage(stage, theme, project, {
          images: loadedPhotos.images,
          assetImages: loadedAssetImagesRef.current,
          showGuides,
          interactive: true,
          onOverrideChange: (nodeId: string, override: NodeOverride) => {
            commitCanvasChange(
              {
                canvasOverrides: {
                  ...(latestProjectRef.current.canvasOverrides || {}),
                  [nodeId]: override,
                },
              },
              `drag:${nodeId}`
            );
          },
        });

        const uiLayer = new Konva.Layer({ name: 'ui-transformer' });
        const tr = new Konva.Transformer({
          rotateEnabled: true,
          keepRatio: false,
          borderStroke: '#D95338',
          borderStrokeWidth: 2,
          anchorStroke: '#D95338',
          anchorFill: '#FFFFFF',
          anchorSize: 12,
        });
        uiLayer.add(tr);
        stage.add(uiLayer);
        transformerRef.current = tr;

        const curSel = selectedNodeIdRef.current;
        if (curSel) {
          const target = stage.findOne(`#${curSel}`);
          if (target) {
            tr.nodes([target]);
          } else {
            setSelectedNodeId(null);
          }
        }

        stage.off('click tap');
        stage.on('click tap', (e) => {
          if (e.target === stage) {
            tr.nodes([]);
            setSelectedNodeId(null);
            return;
          }

          let current: Konva.Node | null = e.target;
          while (current && current !== stage) {
            if (current.hasName('selectable') && current.id()) {
              tr.nodes([current]);
              setSelectedNodeId(current.id());
              setActiveInspectorTab('seleksi');
              return;
            }
            current = current.getParent();
          }
          tr.nodes([]);
          setSelectedNodeId(null);
        });

        uiLayer.batchDraw();
        hasRenderedStageRef.current = true;
        if (!cancelled) setLoadingStage(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingStage(false);
      });

    return () => {
      cancelled = true;
      revokePhotos?.();
    };
  }, [project, theme, showGuides, stageScale, assetsReadyVersion]);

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

  useEffect(() => {
    return () => {
      stageRef.current?.destroy();
      stageRef.current = null;
    };
  }, []);

  // Mount Three.js 3D Preview when theme.engine === '3d'
  useEffect(() => {
    if (theme.engine !== '3d' || !canvas3dRef.current) return;

    let cancelled = false;
    let revokePhotos: (() => void) | null = null;
    setLoadingStage(true);

    loadSlotsMediaImages(project.slotsMedia || {})
      .then((loadedPhotos) => {
        if (cancelled || !canvas3dRef.current) {
          loadedPhotos.revokeAll();
          return;
        }
        revokePhotos = loadedPhotos.revokeAll;

      controller3dRef.current?.dispose();
      controller3dRef.current = mount3DPreview(canvas3dRef.current, theme, project, {
        images: loadedPhotos.images,
        onSelectNode: (nodeId) => {
          setSelectedNodeId(nodeId);
          if (nodeId) setActiveInspectorTab('seleksi');
        },
        onOverrideChange: (nodeId, override) => {
          onChange({
            canvasOverrides: {
              ...(project.canvasOverrides || {}),
              [nodeId]: override,
            },
          });
        },
        onCameraChange: (cam: Camera3DState) => {
          onChange({ camera3d: cam });
        },
      });
        controller3dRef.current.setTransformMode(transformMode3d);
        if (!cancelled) setLoadingStage(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingStage(false);
      });

    return () => {
      cancelled = true;
      controller3dRef.current?.dispose();
      controller3dRef.current = null;
      revokePhotos?.();
    };
  }, [
    theme,
    project.slotsMedia,
    project.texts,
    project.seamTopConfig,
    project.seamBottomConfig,
    project.backdropStyle,
  ]);

  useEffect(() => {
    controller3dRef.current?.setTransformMode(transformMode3d);
  }, [transformMode3d]);

  const commitCanvasChange = (patch: Partial<ProjectRecord>, coalesceKey?: string) => {
    const now = Date.now();
    const isCoalesced =
      Boolean(coalesceKey) &&
      lastHistoryPushRef.current.key === coalesceKey &&
      now - lastHistoryPushRef.current.time < 550;

    if (!isCoalesced) {
      const snap = captureSnapshot(latestProjectRef.current);
      setUndoStack((prev) => [...prev.slice(-24), snap]);
      setRedoStack([]);
      lastHistoryPushRef.current = { time: now, key: coalesceKey ?? '' };
    }
    onChange(patch);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    const currentSnap = captureSnapshot(latestProjectRef.current);
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s.slice(-24), currentSnap]);
    onChange(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    const currentSnap = captureSnapshot(latestProjectRef.current);
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s.slice(-24), currentSnap]);
    onChange(next);
  };

  const updateNodeOverride = (nodeId: string, patch: Partial<NodeOverride>) => {
    const key = `ov:${nodeId}:${Object.keys(patch).sort().join(',')}`;
    commitCanvasChange(
      {
        canvasOverrides: {
          ...(project.canvasOverrides || {}),
          [nodeId]: {
            ...(project.canvasOverrides?.[nodeId] || {}),
            ...patch,
          },
        },
      },
      key
    );
  };

  const resetSingleNode = (nodeId: string) => {
    const next = { ...(project.canvasOverrides || {}) };
    delete next[nodeId];
    commitCanvasChange({ canvasOverrides: next });
  };

  const handleAlignSelectedNode = (axis: 'center-x' | 'center-y') => {
    if (!selectedNodeId) return;
    const pos = computeAlignedNodePosition(stageRef.current, selectedNodeId, canvasW, canvasH, axis);
    if (pos) updateNodeOverride(selectedNodeId, pos);
  };

  const handleNudgeSelectedNode = (dx: number, dy: number) => {
    if (!selectedNodeId) return;
    const pos = computeNudgedNodePosition(stageRef.current, selectedNodeId, dx, dy);
    if (pos) updateNodeOverride(selectedNodeId, pos);
  };

  const handleFileChange = (slotId: string, file: File | undefined) => {
    if (!file) return;
    onChange({
      slotsMedia: {
        ...(project.slotsMedia || {}),
        [slotId]: file,
      },
    });
  };

  const handleClearSlot = (slotId: string) => {
    onChange({
      slotsMedia: {
        ...(project.slotsMedia || {}),
        [slotId]: null,
      },
    });
  };

  const handleTextChange = (fieldId: string, value: string) => {
    commitCanvasChange(
      {
        texts: {
          ...(project.texts || {}),
          [fieldId]: value,
        },
      },
      `field:${fieldId}`
    );
  };

  const getNextOverlayZOrder = () => {
    const assetMax = (project.placedAssets || []).reduce(
      (max, item, idx) => Math.max(max, item.zOrder ?? idx),
      0
    );
    const textMax = (project.placedTexts || []).reduce(
      (max, item, idx) => Math.max(max, item.zOrder ?? 1000 + idx),
      0
    );
    return Math.max(1010, assetMax, textMax) + 10;
  };

  const handleAddPlacedAsset = (asset: AssetRecord) => {
    const size = isSingle ? 220 : 340;
    const loadedImg = loadedAssetImagesRef.current[asset.id];
    const natW = loadedImg?.naturalWidth || size;
    const natH = loadedImg?.naturalHeight || size;
    const scale = size / Math.max(natW, natH, 1);
    const width = Math.max(48, Math.round(natW * scale));
    const height = Math.max(48, Math.round(natH * scale));
    const newItem: PlacedAsset = {
      instanceId: `${asset.id}_${Date.now()}`,
      assetId: asset.id,
      x: Math.round(canvasW / 2 - width / 2),
      y: Math.round(canvasH / 2 - height / 2),
      width,
      height,
      rotation: 0,
      opacity: 1,
      zOrder: getNextOverlayZOrder(),
    };
    commitCanvasChange({
      placedAssets: [...(project.placedAssets || []), newItem],
    });
    setSelectedNodeId(`asset:${newItem.instanceId}`);
    setActiveInspectorTab('seleksi');
  };

  const handleRemovePlacedAsset = (nodeId: string) => {
    const instanceId = nodeId.replace(/^asset:/, '');
    commitCanvasChange({
      placedAssets: (project.placedAssets || []).filter((p) => p.instanceId !== instanceId),
    });
    setSelectedNodeId(null);
  };

  const handleAddPlacedText = () => {
    const textWidth = isSingle ? 640 : 840;
    const newItem: PlacedText = {
      id: `custom_${Date.now()}`,
      text: 'Teks baru',
      x: Math.round(canvasW / 2 - textWidth / 2),
      y: Math.round(canvasH / 2 - 40),
      width: textWidth,
      fontSize: isSingle ? 54 : 68,
      fontFamily: BUILTIN_FONTS[1].familyName,
      fontStyle: 'bold',
      fill: '#FFFFFF',
      align: 'center',
      letterSpacing: 0,
      rotation: 0,
      zOrder: getNextOverlayZOrder(),
    };
    commitCanvasChange({
      placedTexts: [...(project.placedTexts || []), newItem],
    });
    setSelectedNodeId(`text:${newItem.id}`);
    setActiveInspectorTab('teks');
  };

  const handleUpdatePlacedText = (id: string, patch: Partial<PlacedText>) => {
    const nextTexts = (project.placedTexts || []).map((t) =>
      t.id === id ? { ...t, ...patch } : t
    );

    const nodeKey = `text:${id}`;
    const existingOv = project.canvasOverrides?.[nodeKey];
    let nextOverrides = project.canvasOverrides;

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
        ...(project.canvasOverrides || {}),
        [nodeKey]: cleanedOv,
      };
    }

    commitCanvasChange(
      {
        placedTexts: nextTexts,
        ...(nextOverrides !== project.canvasOverrides ? { canvasOverrides: nextOverrides } : {}),
      },
      `placedText:${id}:${Object.keys(patch).sort().join(',')}`
    );
  };

  const handleMoveSelectedLayer = (dir: 'forward' | 'backward' | 'front' | 'back') => {
    if (!selectedNodeId) return;
    const next = reorderUserOverlayNode(
      project.placedAssets || [],
      project.placedTexts || [],
      selectedNodeId,
      dir
    );
    if (next) {
      commitCanvasChange(next);
    }
  };

  const handleRemovePlacedText = (idOrNodeId: string) => {
    const id = idOrNodeId.replace(/^text:/, '');
    const nodeKey = `text:${id}`;
    const nextOverrides = { ...(project.canvasOverrides || {}) };
    delete nextOverrides[nodeKey];

    commitCanvasChange({
      placedTexts: (project.placedTexts || []).filter((t) => t.id !== id),
      canvasOverrides: nextOverrides,
    });
    if (selectedNodeId === nodeKey) {
      setSelectedNodeId(null);
    }
  };

  const updateSeam = (key: 'seamTopConfig' | 'seamBottomConfig', patch: Partial<SeamConfig>) => {
    commitCanvasChange(
      {
        [key]: {
          ...project[key],
          ...patch,
        },
      },
      `seam:${key}:${Object.keys(patch).sort().join(',')}`
    );
  };

  const hasOverrides = Object.keys(project.canvasOverrides || {}).length > 0;
  const selectedOverride = selectedNodeId ? project.canvasOverrides?.[selectedNodeId] || {} : {};
  const isTextSelected = selectedNodeId?.startsWith('text:');
  const isAssetSelected = selectedNodeId?.startsWith('asset:');
  const selectedCustomText = isTextSelected
    ? (project.placedTexts || []).find((t) => `text:${t.id}` === selectedNodeId) ?? null
    : null;
  const selectedThemeField =
    isTextSelected && !selectedCustomText
      ? theme.fields.find((f) => `text:${f.id}` === selectedNodeId) ?? null
      : null;
  const imageAssets = storedAssets.filter((a) => a.type === 'sticker_png' || a.type === 'svg');

  return (
    <div className="lg:grid lg:h-[calc(100vh-3rem)] lg:grid-cols-[minmax(0,1fr)_356px]">
      {/* Left: Drafting Mat + Architectural Pixel Ruler + Konva Print Canvas */}
      <section className="drafting-mat flex flex-col justify-between overflow-y-auto p-3 sm:p-6">
        <div
          className={`mx-auto flex w-full flex-1 flex-col justify-center ${
            format === 'single'
              ? 'max-w-[460px]'
              : format === 'grid2'
                ? 'max-w-3xl'
                : format === 'grid6'
                  ? 'max-w-4xl'
                  : 'max-w-5xl'
          }`}
        >
          {/* Architectural Pixel Ruler */}
          {format === 'single' ? (
            <div className="mb-1.5 flex justify-between border-b border-[var(--color-rule-strong)] pb-1 font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)]">
              <span>0</span>
              <span>540 · 4:5 PORTRAIT</span>
              <span>1080×1350px</span>
            </div>
          ) : format === 'grid2' ? (
            <div className="mb-1.5 grid grid-cols-2 border-b border-[var(--color-rule-strong)] pb-1 font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)]">
              <div className="flex justify-between pr-2">
                <span>0</span>
                <span>SLIDE 1</span>
              </div>
              <div className="flex justify-between border-l border-[var(--color-rule-strong)] pl-2">
                <span>1080</span>
                <span>SLIDE 2 · 2160px</span>
              </div>
            </div>
          ) : format === 'grid6' ? (
            <div className="mb-1.5 grid grid-cols-3 border-b border-[var(--color-rule-strong)] pb-1 font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)]">
              <div className="flex justify-between pr-2">
                <span>0</span>
                <span>KOLOM 1</span>
              </div>
              <div className="flex justify-between border-x border-[var(--color-rule-strong)] px-2">
                <span>1080</span>
                <span>3×2 PUZZLE</span>
              </div>
              <div className="flex justify-between pl-2">
                <span>2160</span>
                <span>3240×2700px</span>
              </div>
            </div>
          ) : (
            <div className="mb-1.5 grid grid-cols-3 border-b border-[var(--color-rule-strong)] pb-1 font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)]">
              <div className="flex justify-between pr-2">
                <span>0</span>
                <span>KIRI #3</span>
              </div>
              <div className="flex justify-between border-x border-[var(--color-rule-strong)] px-2">
                <span>1080</span>
                <span>TENGAH #2</span>
              </div>
              <div className="flex justify-between pl-2">
                <span>2160</span>
                <span>KANAN #1 · 3240px</span>
              </div>
            </div>
          )}

          {/* Crisp Print-Proof Stage Frame (2D Konva or 3D Three.js) */}
          <div
            ref={wrapperRef}
            className="relative w-full overflow-hidden border border-[var(--color-rule-strong)] bg-[var(--color-paper-2)] shadow-sm"
          >
            {theme.engine === '3d' ? (
              <div
                className={`relative w-full ${
                  format === 'single'
                    ? 'aspect-[4/5]'
                    : format === 'grid2'
                      ? 'aspect-[2160/1350]'
                      : format === 'grid6'
                        ? 'aspect-[3240/2700]'
                        : 'aspect-[3240/1350]'
                }`}
              >
                <canvas ref={canvas3dRef} className="block h-full w-full" />
                {showGuides && format === 'single' && (
                  <div className="pointer-events-none absolute inset-4 border border-dashed border-[var(--color-accent)]/60" />
                )}
                {showGuides && format === 'grid2' && (
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-2">
                    <div className="border-r border-dashed border-[var(--color-accent)]/60" />
                    <div />
                  </div>
                )}
                {showGuides && format === 'grid3' && (
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3">
                    <div className="border-r border-dashed border-[var(--color-accent)]/60" />
                    <div className="border-r border-dashed border-[var(--color-accent)]/60" />
                    <div />
                  </div>
                )}
                {showGuides && format === 'grid6' && (
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-2">
                    <div className="border-r border-b border-dashed border-[var(--color-accent)]/60" />
                    <div className="border-r border-b border-dashed border-[var(--color-accent)]/60" />
                    <div className="border-b border-dashed border-[var(--color-accent)]/60" />
                    <div className="border-r border-dashed border-[var(--color-accent)]/60" />
                    <div className="border-r border-dashed border-[var(--color-accent)]/60" />
                    <div />
                  </div>
                )}
                <span className="pointer-events-none absolute top-2 left-2 border border-[var(--color-rule)] bg-[var(--color-paper)]/85 px-2 py-0.5 font-mono-tech text-[10px] text-[var(--color-ink)]">
                  3D · {format.toUpperCase()} PREVIEW
                </span>
              </div>
            ) : (
              <div ref={stageContainerRef} className="w-full" />
            )}

            {loadingStage && (
              <div className="absolute inset-0 z-20">
                <CanvasStageSkeleton />
              </div>
            )}
          </div>

          {/* Stage Utility Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2">
            <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[var(--color-ink-2)]">
              <span
                className={`h-2 w-2 rounded-full ${
                  selectedNodeId ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-ink-3)]'
                }`}
              />
              <span>
                {selectedNodeId
                  ? `Seleksi: ${selectedNodeId}`
                  : theme.engine === '3d'
                    ? 'Orbit/klik frame 3D untuk edit'
                    : 'Klik elemen di kanvas untuk edit'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {theme.engine === '3d' && (
                <>
                  <div className="flex border border-[var(--color-rule)]">
                    {(
                      [
                        { id: 'translate', label: 'Geser' },
                        { id: 'rotate', label: 'Putar' },
                        { id: 'scale', label: 'Skala' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setTransformMode3d(m.id)}
                        className={`px-2 py-1 text-[11px] font-medium cursor-pointer ${
                          transformMode3d === m.id
                            ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                            : 'bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => controller3dRef.current?.resetCamera()}
                    className="studio-btn-ghost min-h-[30px] px-2.5 py-1 text-[11px]"
                  >
                    Reset Kamera
                  </button>
                </>
              )}
              <div className="flex items-center overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
                <button
                  type="button"
                  disabled={undoStack.length === 0}
                  onClick={handleUndo}
                  aria-label="Undo perubahan kanvas"
                  title="Undo"
                  className="flex min-h-[30px] items-center justify-center bg-[var(--color-paper)] px-2 text-[var(--color-ink)] transition-colors hover:bg-[var(--color-paper-2)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={redoStack.length === 0}
                  onClick={handleRedo}
                  aria-label="Redo perubahan kanvas"
                  title="Redo"
                  className="flex min-h-[30px] items-center justify-center border-l border-[var(--color-rule)] bg-[var(--color-paper)] px-2 text-[var(--color-ink)] transition-colors hover:bg-[var(--color-paper-2)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {hasOverrides && (
                <button
                  type="button"
                  onClick={() => {
                    commitCanvasChange({ canvasOverrides: {} });
                    setSelectedNodeId(null);
                  }}
                  className="studio-btn-ghost min-h-[30px] px-2.5 py-1 text-[11px]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Semua</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                className="studio-btn-ghost min-h-[30px] px-2.5 py-1 text-[11px]"
              >
                {showGuides ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                <span>{showGuides ? 'Sembunyi Grid' : 'Tampil Grid'}</span>
              </button>

              <button
                type="button"
                onClick={onNext}
                className="studio-btn-primary min-h-[30px] px-3 py-1 text-xs"
              >
                <span>Lanjut: Slide</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Right: Precision Inspector Dock */}
      <aside className="flex flex-col border-t border-[var(--color-rule)] bg-[var(--color-paper)] lg:border-t-0 lg:border-l lg:overflow-hidden">
        {/* 5 Hairline Inspector Tabs */}
        <div className="grid grid-cols-5 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]">
          {INSPECTOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeInspectorTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveInspectorTab(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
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

        {/* Inspector Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {activeInspectorTab === 'foto' && (
            <div className="space-y-2.5">
              <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                Slot Foto Tema ({theme.slots.length})
              </p>

              {theme.slots.map((slot) => {
                const fileBlob = project.slotsMedia?.[slot.id] ?? null;
                return (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between gap-2 border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[var(--color-ink)]">
                        {slot.label}
                        {slot.required && <span className="ml-1 text-[var(--color-accent)]">*</span>}
                      </p>
                      <p className="mt-0.5 truncate font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                        {fileBlob ? `${Math.round(fileBlob.size / 1024)} KB` : 'KOSONG'}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <label className="studio-btn-ghost min-h-[30px] cursor-pointer px-2.5 py-1 text-[11px]">
                        <ImagePlus className="h-3 w-3" />
                        <span>{fileBlob ? 'Ganti' : 'Pilih'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            handleFileChange(slot.id, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => setDriveTargetSlotId(slot.id)}
                        title="Import dari Google Drive"
                        className="studio-btn-ghost min-h-[30px] px-2.5 py-1 text-[11px]"
                      >
                        <CloudDownload className="h-3 w-3 text-[var(--color-accent)]" />
                        <span>Drive</span>
                      </button>

                      {fileBlob && (
                        <button
                          type="button"
                          onClick={() => handleClearSlot(slot.id)}
                          aria-label={`Hapus foto ${slot.label}`}
                          className="studio-btn-ghost min-h-[30px] px-2 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeInspectorTab === 'teks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                  Teks Bebas di Kanvas ({(project.placedTexts || []).length})
                </p>
                <button
                  type="button"
                  onClick={handleAddPlacedText}
                  className="studio-btn-primary min-h-[30px] px-2.5 py-1 text-[11px]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Teks Bebas</span>
                </button>
              </div>

              {(project.placedTexts || []).length === 0 ? (
                <p className="border border-dashed border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-3 text-[11px] text-[var(--color-ink-3)]">
                  Belum ada teks bebas. Klik <strong>Tambah Teks Bebas</strong> untuk menulis di atas tema mana pun (termasuk tema pixel-art tanpa teks).
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(project.placedTexts || []).map((item, idx) => (
                    <div
                      key={item.id}
                      className={`space-y-2 border p-3 ${
                        selectedNodeId === `text:${item.id}`
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/5'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                          TEKS #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedNodeId(`text:${item.id}`);
                              setActiveInspectorTab('seleksi');
                            }}
                            className="studio-btn-ghost min-h-[26px] px-2 py-0.5 text-[10px]"
                          >
                            Pilih
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePlacedText(item.id)}
                            aria-label={`Hapus teks ${idx + 1}`}
                            className="studio-btn-ghost min-h-[26px] px-1.5 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={3}
                        value={item.text}
                        onChange={(e) => handleUpdatePlacedText(item.id, { text: e.target.value })}
                        className="studio-input min-h-[88px] resize-y"
                      />

                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={item.fontFamily}
                          onChange={(e) =>
                            handleUpdatePlacedText(item.id, { fontFamily: e.target.value })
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

                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={item.fill}
                            onChange={(e) =>
                              handleUpdatePlacedText(item.id, { fill: e.target.value })
                            }
                            className="h-8 w-8 shrink-0 cursor-pointer border border-[var(--color-rule)] bg-transparent p-0.5"
                          />
                          <div className="flex flex-wrap gap-1">
                            {['#FFFFFF', '#0F2557', '#1D5BFF', '#FEF9C3', '#FB7185'].map((sw) => (
                              <button
                                key={sw}
                                type="button"
                                onClick={() => handleUpdatePlacedText(item.id, { fill: sw })}
                                aria-label={`Warna ${sw}`}
                                className={`h-4 w-4 border cursor-pointer ${
                                  item.fill.toUpperCase() === sw
                                    ? 'border-[var(--color-accent)]'
                                    : 'border-black/20'
                                }`}
                                style={{ backgroundColor: sw }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-[var(--color-ink-2)]">
                          <span>Ukuran Font</span>
                          <span className="font-mono-tech">{item.fontSize}px</span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={140}
                          step={2}
                          value={item.fontSize}
                          onChange={(e) =>
                            handleUpdatePlacedText(item.id, { fontSize: Number(e.target.value) })
                          }
                          className="w-full accent-[var(--color-accent)]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="flex border border-[var(--color-rule)]">
                          {(
                            [
                              { id: 'normal', label: 'Norm' },
                              { id: 'bold', label: 'Bold' },
                              { id: 'italic', label: 'Ital' },
                            ] as const
                          ).map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => handleUpdatePlacedText(item.id, { fontStyle: st.id })}
                              className={`flex-1 py-1 text-[10px] font-medium cursor-pointer ${
                                (item.fontStyle ?? 'normal') === st.id
                                  ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                                  : 'bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex border border-[var(--color-rule)]">
                          {(
                            [
                              { id: 'left', label: 'Kiri' },
                              { id: 'center', label: 'Tengah' },
                              { id: 'right', label: 'Kanan' },
                            ] as const
                          ).map((al) => (
                            <button
                              key={al.id}
                              type="button"
                              onClick={() => handleUpdatePlacedText(item.id, { align: al.id })}
                              className={`flex-1 py-1 text-[10px] font-medium cursor-pointer ${
                                (item.align ?? 'center') === al.id
                                  ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                                  : 'bg-[var(--color-paper)] text-[var(--color-ink-2)]'
                              }`}
                            >
                              {al.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {theme.fields.length > 0 && (
                <div className="space-y-2.5 border-t border-[var(--color-rule)] pt-3">
                  <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                    Field Teks Bawaan Tema ({theme.fields.length})
                  </p>

                  {theme.fields.map((field) => (
                    <div key={field.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--color-ink-2)]">
                          {field.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedNodeId(`text:${field.id}`);
                            setActiveInspectorTab('seleksi');
                          }}
                          className="studio-btn-ghost min-h-[26px] rounded-[var(--radius-xs)] px-2 py-0.5 text-[10px]"
                        >
                          Edit Gaya
                        </button>
                      </div>
                      <input
                        type="text"
                        value={project.texts?.[field.id] ?? field.default}
                        onChange={(e) => handleTextChange(field.id, e.target.value)}
                        className="studio-input"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeInspectorTab === 'seleksi' && (
            <RichNodeInspector
              selectedNodeId={selectedNodeId}
              override={selectedOverride}
              onUpdateOverride={(patch) => {
                if (selectedNodeId) updateNodeOverride(selectedNodeId, patch);
              }}
              onResetNode={() => {
                if (selectedNodeId) resetSingleNode(selectedNodeId);
              }}
              customText={selectedCustomText}
              onUpdateCustomText={(patch) => {
                if (selectedCustomText) handleUpdatePlacedText(selectedCustomText.id, patch);
              }}
              onRemoveCustomText={() => {
                if (selectedCustomText) handleRemovePlacedText(selectedCustomText.id);
              }}
              themeFieldLabel={selectedThemeField?.label}
              themeFieldValue={
                selectedThemeField
                  ? project.texts?.[selectedThemeField.id] ?? selectedThemeField.default
                  : undefined
              }
              onUpdateThemeField={
                selectedThemeField
                  ? (val) => handleTextChange(selectedThemeField.id, val)
                  : undefined
              }
              isSticker={Boolean(isAssetSelected)}
              onRemoveSticker={() => {
                if (selectedNodeId) handleRemovePlacedAsset(selectedNodeId);
              }}
              onAlignNode={handleAlignSelectedNode}
              onNudgeNode={handleNudgeSelectedNode}
              canReorderLayer={Boolean(isAssetSelected || selectedCustomText)}
              onMoveLayer={handleMoveSelectedLayer}
              storedFonts={storedFonts}
            />
          )}

          {activeInspectorTab === 'stiker' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                  Koleksi Stiker ({imageAssets.length})
                </p>
                <button
                  type="button"
                  onClick={() => setStickerMakerOpen(true)}
                  className="studio-btn-primary min-h-[30px] px-2.5 py-1 text-[11px]"
                >
                  <Scissors className="h-3.5 w-3.5" />
                  <span>Buat dari Foto / Drive</span>
                </button>
              </div>

              {loadingAssets ? (
                <div className="grid grid-cols-2 gap-1.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      aria-hidden="true"
                      className="space-y-1.5 border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 p-2"
                    >
                      <div className="studio-skeleton h-12 w-full rounded-[var(--radius-xs)]" />
                      <div className="studio-skeleton h-3 w-3/4 rounded-[var(--radius-xs)]" />
                    </div>
                  ))}
                </div>
              ) : imageAssets.length === 0 ? (
                <p className="border border-dashed border-[var(--color-rule)] p-4 text-xs text-[var(--color-ink-3)]">
                  Belum ada stiker PNG/SVG. Tambahkan lewat menu <strong>Aset</strong> di panel kiri.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {imageAssets.map((asset) => {
                    const thumbUrl = assetThumbUrls[asset.id];
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => handleAddPlacedAsset(asset)}
                        className="group flex flex-col items-center gap-1.5 border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 p-2 text-center transition-colors hover:border-[var(--color-accent)] cursor-pointer"
                      >
                        <div className="drafting-mat flex h-12 w-full items-center justify-center overflow-hidden border border-[var(--color-rule)]">
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={asset.label}
                              className="h-9 w-9 object-contain"
                            />
                          ) : (
                            <Sticker className="h-5 w-5 text-[var(--color-ink-3)]" />
                          )}
                        </div>
                        <span className="w-full truncate text-[11px] font-medium text-[var(--color-ink)]">
                          {asset.label}
                        </span>
                        <span className="w-full truncate font-mono-tech text-[9px] text-[var(--color-ink-3)]">
                          {asset.id}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {(project.placedAssets || []).length > 0 && (
                <div className="space-y-1.5 border-t border-[var(--color-rule)] pt-3">
                  <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                    Terpasang di Kanvas ({(project.placedAssets || []).length})
                  </p>
                  <div className="space-y-1">
                    {(project.placedAssets || []).map((placed) => (
                      <div
                        key={placed.instanceId}
                        className="flex items-center justify-between gap-2 border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 px-2.5 py-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedNodeId(`asset:${placed.instanceId}`);
                            setActiveInspectorTab('seleksi');
                          }}
                          className="min-w-0 flex-1 truncate text-left font-mono-tech text-[11px] text-[var(--color-ink)] hover:text-[var(--color-accent)] cursor-pointer"
                        >
                          {placed.assetId}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePlacedAsset(`asset:${placed.instanceId}`)}
                          aria-label={`Hapus stiker ${placed.assetId}`}
                          className="text-[var(--color-ink-3)] hover:text-[var(--color-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeInspectorTab === 'seam' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                  Mode Gradasi Latar ({BACKDROP_GRADIENT_STYLES.length} Gaya)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {BACKDROP_GRADIENT_STYLES.map((item) => {
                    const active = (project.backdropStyle ?? 'vertical-smooth') === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChange({ backdropStyle: item.id })}
                        className={`flex min-h-[38px] items-center gap-2 rounded-[var(--radius-xs)] border px-2 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 font-semibold text-[var(--color-ink)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
                        }`}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-[4px] border border-[var(--color-rule-strong)]"
                          style={{
                            background: getBackdropStyleCss(
                              item.id,
                              project.seamTopConfig.color,
                              project.seamBottomConfig.color
                            ),
                          }}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--color-rule)] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                    Preset Tone Warna
                  </p>
                  <button
                    type="button"
                    title="Tukar Warna Atas & Bawah"
                    onClick={() =>
                      onChange({
                        seamTopConfig: {
                          ...project.seamTopConfig,
                          color: project.seamBottomConfig.color,
                        },
                        seamBottomConfig: {
                          ...project.seamBottomConfig,
                          color: project.seamTopConfig.color,
                        },
                      })
                    }
                    className="studio-btn-ghost min-h-[26px] rounded-[var(--radius-xs)] px-2 py-0.5 text-[10px]"
                  >
                    <ArrowUpDown className="h-3 w-3" />
                    <span>Tukar</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ROMANTIC_TONE_PRESETS.map((preset) => {
                    const active =
                      preset.topColor.toLowerCase() === project.seamTopConfig.color.toLowerCase() &&
                      preset.bottomColor.toLowerCase() === project.seamBottomConfig.color.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChange({
                            seamTopConfig: { ...project.seamTopConfig, color: preset.topColor },
                            seamBottomConfig: {
                              ...project.seamBottomConfig,
                              color: preset.bottomColor,
                            },
                          })
                        }
                        className={`flex min-h-[34px] items-center justify-start gap-2 rounded-[var(--radius-xs)] border px-2 py-1 text-left text-[11px] cursor-pointer ${
                          active
                            ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 font-semibold text-[var(--color-ink)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)]'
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
              </div>

              {(
                [
                  { key: 'seamTopConfig', label: 'Warna Atas (Top Tone)' },
                  { key: 'seamBottomConfig', label: 'Warna Bawah (Bottom Tone)' },
                ] as const
              ).map((item) => {
                const cfg = project[item.key];
                return (
                  <div
                    key={item.key}
                    className="space-y-2.5 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 p-3"
                  >
                    <p className="text-xs font-semibold text-[var(--color-ink)]">{item.label}</p>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={cfg.color}
                        onChange={(e) => updateSeam(item.key, { color: e.target.value })}
                        className="h-9 w-10 shrink-0 cursor-pointer rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        value={cfg.color}
                        onChange={(e) => updateSeam(item.key, { color: e.target.value })}
                        className="studio-input font-mono-tech text-xs"
                      />
                    </div>
                    <select
                      value={cfg.type}
                      onChange={(e) =>
                        updateSeam(item.key, { type: e.target.value as SeamType })
                      }
                      className="studio-input text-xs"
                    >
                      {SEAM_TYPES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                    <label className="block space-y-1 text-xs">
                      <span className="flex justify-between text-[var(--color-ink-2)]">
                        <span>Tinggi Kabut / Seam</span>
                        <span className="font-mono-tech">{cfg.height || 180}px</span>
                      </span>
                      <input
                        type="range"
                        min={60}
                        max={400}
                        step={10}
                        value={cfg.height || 180}
                        onChange={(e) => updateSeam(item.key, { height: Number(e.target.value) })}
                        className="w-full accent-[var(--color-accent)]"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      <DriveMediaPickerModal
        open={driveTargetSlotId !== null}
        title={
          driveTargetSlotId
            ? `Import Drive → ${theme.slots.find((s) => s.id === driveTargetSlotId)?.label ?? driveTargetSlotId}`
            : 'Import Foto dari Google Drive'
        }
        onClose={() => setDriveTargetSlotId(null)}
        onSelectFile={(file) => {
          if (driveTargetSlotId) {
            handleFileChange(driveTargetSlotId, file);
          }
          setDriveTargetSlotId(null);
        }}
      />

      <StickerMakerModal
        open={stickerMakerOpen}
        onClose={() => setStickerMakerOpen(false)}
        saveButtonLabel="Simpan &amp; Pasang di Kanvas"
        onSaved={async (savedAsset) => {
          await reloadAssetLibrary();
          handleAddPlacedAsset(savedAsset);
        }}
      />
    </div>
  );
}
