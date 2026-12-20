import Konva from 'konva';
import { loadAllAssetImages } from './assetManager';
import { createCanvasHelpers } from './canvasHelpers';
import { render3DFullResSlices } from './threeEngine';
import type {
  NodeOverride,
  ProjectFormat,
  ProjectRecord,
  ThemePlugin,
} from '../types/studio';

export const BANNER_WIDTH = 3240;
export const BANNER_HEIGHT = 1350;
export const SLICE_WIDTH = 1080;
export const SLICE_HEIGHT = 1350;

export interface SliceRegion {
  key: string;
  uploadOrder: number;
  label: string;
  fileName: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FormatSpec {
  format: ProjectFormat;
  width: number;
  height: number;
  cols: number;
  rows: number;
  label: string;
  shortLabel: string;
  dimensionsLabel: string;
  isSingle: boolean;
  slices: readonly SliceRegion[];
}

export const SLICE_REGIONS: readonly SliceRegion[] = [
  {
    key: 'right',
    uploadOrder: 1,
    label: 'Feed Kanan (Upload #1)',
    fileName: '01_Kanan_Slide1_Cover.png',
    x: 2160,
    y: 0,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
  {
    key: 'center',
    uploadOrder: 2,
    label: 'Feed Tengah (Upload #2)',
    fileName: '02_Tengah_Slide1_Cover.png',
    x: 1080,
    y: 0,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
  {
    key: 'left',
    uploadOrder: 3,
    label: 'Feed Kiri (Upload #3)',
    fileName: '03_Kiri_Slide1_Cover.png',
    x: 0,
    y: 0,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
] as const;

const GRID2_SLICES: readonly SliceRegion[] = [
  {
    key: 'slide_1',
    uploadOrder: 1,
    label: 'Slide 1 (Kiri)',
    fileName: '01_Slide1_Kiri.png',
    x: 0,
    y: 0,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
  {
    key: 'slide_2',
    uploadOrder: 2,
    label: 'Slide 2 (Kanan)',
    fileName: '02_Slide2_Kanan.png',
    x: SLICE_WIDTH,
    y: 0,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
] as const;

const GRID6_SLICES: readonly SliceRegion[] = [
  {
    key: 'bawah_kanan',
    uploadOrder: 1,
    label: 'Bawah Kanan (#1)',
    fileName: '01_Bawah_Kanan.png',
    x: SLICE_WIDTH * 2,
    y: SLICE_HEIGHT,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
  {
    key: 'bawah_tengah',
    uploadOrder: 2,
    label: 'Bawah Tengah (#2)',
    fileName: '02_Bawah_Tengah.png',
    x: SLICE_WIDTH,
    y: SLICE_HEIGHT,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
  {
    key: 'bawah_kiri',
    uploadOrder: 3,
    label: 'Bawah Kiri (#3)',
    fileName: '03_Bawah_Kiri.png',
    x: 0,
    y: SLICE_HEIGHT,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
  {
    key: 'atas_kanan',
    uploadOrder: 4,
    label: 'Atas Kanan (#4)',
    fileName: '04_Atas_Kanan.png',
    x: SLICE_WIDTH * 2,
    y: 0,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
  {
    key: 'atas_tengah',
    uploadOrder: 5,
    label: 'Atas Tengah (#5)',
    fileName: '05_Atas_Tengah.png',
    x: SLICE_WIDTH,
    y: 0,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
  {
    key: 'atas_kiri',
    uploadOrder: 6,
    label: 'Atas Kiri (#6)',
    fileName: '06_Atas_Kiri.png',
    x: 0,
    y: 0,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  },
] as const;

export function getFormatSpec(format: ProjectFormat = 'grid3'): FormatSpec {
  switch (format) {
    case 'single':
      return {
        format: 'single',
        width: SLICE_WIDTH,
        height: SLICE_HEIGHT,
        cols: 1,
        rows: 1,
        label: '4:5 Single Post',
        shortLabel: '4:5',
        dimensionsLabel: '1080 × 1350 px',
        isSingle: true,
        slices: [
          {
            key: 'right',
            uploadOrder: 1,
            label: 'Slide 1 (Cover 4:5)',
            fileName: '01_Slide1_Cover.png',
            x: 0,
            y: 0,
            width: SLICE_WIDTH,
            height: SLICE_HEIGHT,
          },
        ],
      };
    case 'grid2':
      return {
        format: 'grid2',
        width: SLICE_WIDTH * 2,
        height: SLICE_HEIGHT,
        cols: 2,
        rows: 1,
        label: '2-Slide Carousel',
        shortLabel: '2-SLIDE',
        dimensionsLabel: '2160 × 1350 px',
        isSingle: false,
        slices: GRID2_SLICES,
      };
    case 'grid6':
      return {
        format: 'grid6',
        width: BANNER_WIDTH,
        height: SLICE_HEIGHT * 2,
        cols: 3,
        rows: 2,
        label: '6-Grid Puzzle (3×2)',
        shortLabel: '6-GRID',
        dimensionsLabel: '3240 × 2700 px',
        isSingle: false,
        slices: GRID6_SLICES,
      };
    case 'grid3':
    default:
      return {
        format: 'grid3',
        width: BANNER_WIDTH,
        height: BANNER_HEIGHT,
        cols: 3,
        rows: 1,
        label: '3-Grid Banner',
        shortLabel: '3-GRID',
        dimensionsLabel: '3240 × 1350 px',
        isSingle: false,
        slices: SLICE_REGIONS,
      };
  }
}

export function getProjectCanvasDimensions(
  project: ProjectRecord,
  theme: ThemePlugin
): {
  width: number;
  height: number;
  cols: number;
  rows: number;
  format: ProjectFormat;
  isSingle: boolean;
} {
  const format = project.format ?? theme.format ?? 'grid3';
  const spec = getFormatSpec(format);
  return {
    width: spec.width,
    height: spec.height,
    cols: spec.cols,
    rows: spec.rows,
    format: spec.format,
    isSingle: spec.isSingle,
  };
}

export interface LoadedImagesResult {
  images: Record<string, HTMLImageElement | null>;
  revokeAll: () => void;
}

const decodedBlobImageCache = new WeakMap<Blob, HTMLImageElement>();

export async function decodeImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const cached = decodedBlobImageCache.get(blob);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat gambar.'));
      el.src = url;
    });
    decodedBlobImageCache.set(blob, img);
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function loadSlotsMediaImages(
  slotsMedia: Record<string, Blob | null>
): Promise<LoadedImagesResult> {
  const images: Record<string, HTMLImageElement | null> = {};

  const entries = Object.entries(slotsMedia);
  await Promise.all(
    entries.map(async ([slotId, blob]) => {
      if (!blob) {
        images[slotId] = null;
        return;
      }

      try {
        images[slotId] = await decodeImageFromBlob(blob);
      } catch {
        images[slotId] = null;
      }
    })
  );

  return {
    images,
    revokeAll: () => {
      // Cached images hold decoded bitmaps cleanly; object URLs are already revoked per decode
    },
  };
}

export interface RenderStageOptions {
  images: Record<string, HTMLImageElement | null>;
  assetImages?: Record<string, HTMLImageElement | null>;
  showGuides?: boolean;
  interactive?: boolean;
  onOverrideChange?: (nodeId: string, override: NodeOverride) => void;
}

export function renderBannerToStage(
  stage: Konva.Stage,
  theme: ThemePlugin,
  project: ProjectRecord,
  options: RenderStageOptions
): void {
  stage.destroyChildren();
  const { width, height, format, isSingle } = getProjectCanvasDimensions(project, theme);

  const helpers = createCanvasHelpers({
    photos: options.images,
    assets: options.assetImages ?? {},
    overrides: project.canvasOverrides || {},
    backdropStyle: project.backdropStyle ?? theme.defaultBackdropStyle,
    interactive: options.interactive ?? false,
    onOverrideChange: options.onOverrideChange,
  });

  try {
    theme.renderBanner(stage, {
      width,
      height,
      photos: options.images,
      texts: project.texts || {},
      seamTop: project.seamTopConfig,
      seamBottom: project.seamBottomConfig,
      helpers,
    });
  } catch (err) {
    const errorLayer = new Konva.Layer();
    errorLayer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fill: '#2A1818',
      })
    );
    errorLayer.add(
      new Konva.Text({
        x: 80,
        y: 120,
        width: width - 160,
        text: `Theme Error (${theme.id}): ${err instanceof Error ? err.message : String(err)}`,
        fontSize: 36,
        fill: '#FCA5A5',
      })
    );
    stage.add(errorLayer);
  }

  if (project.placedAssets && project.placedAssets.length > 0) {
    const stickerLayer = new Konva.Layer({ name: 'stickers' });
    for (const placed of project.placedAssets) {
      helpers.drawAsset(stickerLayer, {
        id: placed.instanceId,
        assetId: placed.assetId,
        x: placed.x,
        y: placed.y,
        width: placed.width,
        height: placed.height,
        rotation: placed.rotation,
        opacity: placed.opacity,
      });
    }
    stage.add(stickerLayer);
  }

  if (project.placedTexts && project.placedTexts.length > 0) {
    const customTextLayer = new Konva.Layer({ name: 'custom-texts' });
    for (const item of project.placedTexts) {
      helpers.drawEditorialText(customTextLayer, {
        id: item.id,
        text: item.text,
        x: item.x,
        y: item.y,
        width: item.width ?? (isSingle ? 720 : 900),
        fontSize: item.fontSize,
        fontFamily: item.fontFamily,
        fontStyle: item.fontStyle ?? 'normal',
        fill: item.fill,
        align: item.align ?? 'center',
        letterSpacing: item.letterSpacing ?? 0,
        rotation: item.rotation ?? 0,
      });
    }
    stage.add(customTextLayer);
  }

  if (options.showGuides) {
    const guideLayer = new Konva.Layer({ name: 'guides', listening: false });
    if (format === 'single') {
      // Safe margin + rule-of-thirds hairline guides for 1080x1350 single post
      guideLayer.add(
        new Konva.Rect({
          x: 56,
          y: 56,
          width: width - 112,
          height: height - 112,
          stroke: 'rgba(248, 223, 42, 0.5)',
          strokeWidth: 2,
          dash: [12, 10],
        })
      );
      guideLayer.add(
        new Konva.Line({
          points: [width / 2, 0, width / 2, height],
          stroke: 'rgba(248, 223, 42, 0.35)',
          strokeWidth: 2,
          dash: [10, 12],
        })
      );
    } else if (format === 'grid2') {
      guideLayer.add(
        new Konva.Line({
          points: [SLICE_WIDTH, 0, SLICE_WIDTH, height],
          stroke: 'rgba(245, 158, 11, 0.85)',
          strokeWidth: 4,
          dash: [18, 14],
        })
      );
      const labels = [
        { text: 'SLIDE 1', x: 32 },
        { text: 'SLIDE 2', x: SLICE_WIDTH + 32 },
      ];
      for (const item of labels) {
        guideLayer.add(
          new Konva.Text({
            x: item.x,
            y: 24,
            text: item.text,
            fontSize: 28,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontStyle: 'bold',
            fill: 'rgba(245, 158, 11, 0.95)',
          })
        );
      }
    } else if (format === 'grid6') {
      for (const x of [SLICE_WIDTH, SLICE_WIDTH * 2]) {
        guideLayer.add(
          new Konva.Line({
            points: [x, 0, x, height],
            stroke: 'rgba(245, 158, 11, 0.85)',
            strokeWidth: 4,
            dash: [18, 14],
          })
        );
      }
      guideLayer.add(
        new Konva.Line({
          points: [0, SLICE_HEIGHT, width, SLICE_HEIGHT],
          stroke: 'rgba(245, 158, 11, 0.85)',
          strokeWidth: 4,
          dash: [18, 14],
        })
      );
      const labels6 = [
        { text: 'ATAS KIRI (#6)', x: 32, y: 24 },
        { text: 'ATAS TENGAH (#5)', x: SLICE_WIDTH + 32, y: 24 },
        { text: 'ATAS KANAN (#4)', x: SLICE_WIDTH * 2 + 32, y: 24 },
        { text: 'BAWAH KIRI (#3)', x: 32, y: SLICE_HEIGHT + 24 },
        { text: 'BAWAH TENGAH (#2)', x: SLICE_WIDTH + 32, y: SLICE_HEIGHT + 24 },
        { text: 'BAWAH KANAN (#1)', x: SLICE_WIDTH * 2 + 32, y: SLICE_HEIGHT + 24 },
      ];
      for (const item of labels6) {
        guideLayer.add(
          new Konva.Text({
            x: item.x,
            y: item.y,
            text: item.text,
            fontSize: 26,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontStyle: 'bold',
            fill: 'rgba(245, 158, 11, 0.95)',
          })
        );
      }
    } else {
      const dividerXs = [SLICE_WIDTH, SLICE_WIDTH * 2];
      for (const x of dividerXs) {
        guideLayer.add(
          new Konva.Line({
            points: [x, 0, x, height],
            stroke: 'rgba(245, 158, 11, 0.85)',
            strokeWidth: 4,
            dash: [18, 14],
          })
        );
      }

      const labels = [
        { text: 'KIRI (#3)', x: 32 },
        { text: 'TENGAH (#2)', x: SLICE_WIDTH + 32 },
        { text: 'KANAN (#1)', x: SLICE_WIDTH * 2 + 32 },
      ];
      for (const item of labels) {
        guideLayer.add(
          new Konva.Text({
            x: item.x,
            y: 24,
            text: item.text,
            fontSize: 28,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontStyle: 'bold',
            fill: 'rgba(245, 158, 11, 0.95)',
          })
        );
      }
    }
    stage.add(guideLayer);
  }

  stage.draw();
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export interface RenderedSlice {
  region: SliceRegion;
  blob: Blob;
}

export async function renderFullResSlices(
  theme: ThemePlugin,
  project: ProjectRecord,
  options?: { previewScale?: number }
): Promise<RenderedSlice[]> {
  if (theme.engine === '3d') {
    return render3DFullResSlices(theme, project);
  }

  const { width, height, format } = getProjectCanvasDimensions(project, theme);
  const spec = getFormatSpec(format);
  const renderScale = options?.previewScale ?? 1;
  const stageW = Math.round(width * renderScale);
  const stageH = Math.round(height * renderScale);

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '-99999px';
  container.style.width = `${stageW}px`;
  container.style.height = `${stageH}px`;
  document.body.appendChild(container);

  const [loaded, loadedAssets] = await Promise.all([
    loadSlotsMediaImages(project.slotsMedia || {}),
    loadAllAssetImages(),
  ]);
  const stage = new Konva.Stage({
    container,
    width: stageW,
    height: stageH,
    scaleX: renderScale,
    scaleY: renderScale,
  });

  try {
    renderBannerToStage(stage, theme, project, {
      images: loaded.images,
      assetImages: loadedAssets.images,
      showGuides: false,
      interactive: false,
    });

    const results: RenderedSlice[] = [];
    for (const region of spec.slices) {
      // Canvas toDataURL produces a clean PNG without EXIF/XMP/C2PA metadata
      const dataUrl = stage.toDataURL({
        x: Math.round(region.x * renderScale),
        y: Math.round(region.y * renderScale),
        width: Math.round(region.width * renderScale),
        height: Math.round(region.height * renderScale),
        pixelRatio: 1,
        mimeType: 'image/png',
      });
      results.push({
        region,
        blob: dataUrlToBlob(dataUrl),
      });
    }

    return results;
  } finally {
    stage.destroy();
    container.remove();
    loaded.revokeAll();
    loadedAssets.revokeAll();
  }
}
