import Konva from 'konva';
import { decodeImageFromBlob, SLICE_HEIGHT, SLICE_WIDTH } from './bannerEngine';
import { loadAllAssetImages } from './assetManager';
import { createCanvasHelpers } from './canvasHelpers';
import type {
  BackdropGradientStyle,
  NodeOverride,
  SeamConfig,
  SlideItem,
  ThemePlugin,
} from '../types/studio';

export function extractVideoExtension(fileName?: string, mimeType?: string): string {
  if (fileName) {
    const match = fileName.toLowerCase().match(/\.(mp4|mov|webm|m4v)$/);
    if (match) return `.${match[1]}`;
  }
  if (mimeType) {
    const lower = mimeType.toLowerCase();
    if (lower.includes('quicktime')) return '.mov';
    if (lower.includes('webm')) return '.webm';
  }
  return '.mp4';
}

export async function captureVideoFrameAsPng(videoEl: HTMLVideoElement): Promise<Blob> {
  const width = videoEl.videoWidth || SLICE_WIDTH;
  const height = videoEl.videoHeight || SLICE_HEIGHT;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia untuk menangkap frame video.');
  }

  ctx.drawImage(videoEl, 0, 0, width, height);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Gagal mengonversi frame video menjadi PNG.'));
      } else {
        resolve(blob);
      }
    }, 'image/png');
  });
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

export async function blobToCleanPng(blob: Blob, width = SLICE_WIDTH, height = SLICE_HEIGHT): Promise<Blob> {
  const img = await decodeImageFromBlob(blob);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia.');
  }

  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const offsetX = (width - drawW) / 2;
  const offsetY = (height - drawH) / 2;

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((out) => {
      if (!out) reject(new Error('Gagal mengekspor gambar ke PNG.'));
      else resolve(out);
    }, 'image/png');
  });
}

export interface RenderSlideOptions {
  seamTop?: SeamConfig;
  seamBottom?: SeamConfig;
  backdropStyle?: BackdropGradientStyle;
  previewScale?: number;
}

export interface RenderSlideStageOptions {
  photo: HTMLImageElement | null;
  assetImages?: Record<string, HTMLImageElement | null>;
  seamTop?: SeamConfig;
  seamBottom?: SeamConfig;
  backdropStyle?: BackdropGradientStyle;
  interactive?: boolean;
  onOverrideChange?: (nodeId: string, override: NodeOverride) => void;
}

export function renderSlideToStage(
  stage: Konva.Stage,
  slide: SlideItem,
  theme: ThemePlugin,
  options: RenderSlideStageOptions
): void {
  stage.destroyChildren();

  const resolvedTop: SeamConfig = options.seamTop ?? {
    color: theme.defaultTopColor || '#1D5BFF',
    type: 'smooth-gradient',
    height: 180,
  };
  const resolvedBottom: SeamConfig = options.seamBottom ?? {
    color: theme.defaultBottomColor || '#60A5FA',
    type: 'smooth-gradient',
    height: 180,
  };
  const resolvedBackdrop =
    options.backdropStyle ?? theme.defaultBackdropStyle ?? 'vertical-smooth';

  const helpers = createCanvasHelpers({
    photos: { slide_photo: options.photo },
    assets: options.assetImages ?? {},
    overrides: slide.canvasOverrides || {},
    backdropStyle: resolvedBackdrop,
    forceBackdropColors: {
      top: resolvedTop.color,
      bottom: resolvedBottom.color,
    },
    interactive: options.interactive ?? false,
    onOverrideChange: options.onOverrideChange,
  });

  if (slide.styleMode === 'original') {
    const bgLayer = new Konva.Layer({ name: 'background' });
    bgLayer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width: SLICE_WIDTH,
        height: SLICE_HEIGHT,
        fill: '#0F172A',
        listening: false,
      })
    );
    helpers.drawPhotoSlot(bgLayer, {
      id: 'slide_photo',
      x: 0,
      y: 0,
      width: SLICE_WIDTH,
      height: SLICE_HEIGHT,
      maskShape: 'rect',
      cornerRadius: 0,
      placeholderLabel: '',
    });
    stage.add(bgLayer);
  } else if (theme.renderSlide) {
    theme.renderSlide(stage, {
      width: SLICE_WIDTH,
      height: SLICE_HEIGHT,
      photo: options.photo,
      seamColor: resolvedTop.color,
      seamTop: resolvedTop,
      seamBottom: resolvedBottom,
      helpers,
    });
  } else {
    const layer = new Konva.Layer();
    helpers.drawRomanticBackdrop(
      layer,
      SLICE_WIDTH,
      SLICE_HEIGHT,
      resolvedTop.color,
      resolvedBottom.color,
      { spotlightX: 0.5, spotlightY: 0.48, gradientStyle: resolvedBackdrop }
    );
    helpers.drawRomanticPolaroid(layer, {
      slotId: 'slide_photo',
      x: 110,
      y: 148,
      width: SLICE_WIDTH - 220,
      height: SLICE_HEIGHT - 296,
      rotation: -1.5,
      tapeColor: resolvedBottom.color,
      placeholderLabel: '',
    });
    stage.add(layer);
  }

  if (slide.placedAssets && slide.placedAssets.length > 0) {
    const stickerLayer = new Konva.Layer({ name: 'stickers' });
    for (const placed of slide.placedAssets) {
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

  if (slide.placedTexts && slide.placedTexts.length > 0) {
    const textLayer = new Konva.Layer({ name: 'custom-texts' });
    for (const item of slide.placedTexts) {
      helpers.drawEditorialText(textLayer, {
        id: item.id,
        text: item.text,
        x: item.x,
        y: item.y,
        width: item.width ?? 760,
        fontSize: item.fontSize,
        fontFamily: item.fontFamily,
        fontStyle: item.fontStyle ?? 'normal',
        fill: item.fill,
        align: item.align ?? 'center',
        letterSpacing: item.letterSpacing ?? 0,
        rotation: item.rotation ?? 0,
      });
    }
    stage.add(textLayer);
  }

  stage.draw();
}

export async function renderPhotoSlideToPngBlob(
  slide: SlideItem,
  theme: ThemePlugin,
  seamColor: string,
  options?: RenderSlideOptions
): Promise<Blob> {
  const hasCustomEdits =
    (slide.placedAssets && slide.placedAssets.length > 0) ||
    (slide.placedTexts && slide.placedTexts.length > 0) ||
    (slide.canvasOverrides && Object.keys(slide.canvasOverrides).length > 0);

  if (slide.styleMode === 'original' && !hasCustomEdits) {
    const scale = options?.previewScale ?? 1;
    return blobToCleanPng(
      slide.blob,
      Math.round(SLICE_WIDTH * scale),
      Math.round(SLICE_HEIGHT * scale)
    );
  }

  const resolvedTop: SeamConfig = options?.seamTop ?? {
    color: theme.defaultTopColor || seamColor,
    type: 'smooth-gradient',
    height: 180,
  };
  const resolvedBottom: SeamConfig = options?.seamBottom ?? {
    color: seamColor || theme.defaultBottomColor,
    type: 'smooth-gradient',
    height: 180,
  };
  const scale = options?.previewScale ?? 1;
  const stageW = Math.round(SLICE_WIDTH * scale);
  const stageH = Math.round(SLICE_HEIGHT * scale);

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '-99999px';
  container.style.width = `${stageW}px`;
  container.style.height = `${stageH}px`;
  document.body.appendChild(container);

  const stage = new Konva.Stage({
    container,
    width: stageW,
    height: stageH,
    scaleX: scale,
    scaleY: scale,
  });

  const [img, loadedAssets] = await Promise.all([
    decodeImageFromBlob(slide.blob),
    loadAllAssetImages(),
  ]);

  try {
    renderSlideToStage(stage, slide, theme, {
      photo: img,
      assetImages: loadedAssets.images,
      seamTop: resolvedTop,
      seamBottom: resolvedBottom,
      backdropStyle: options?.backdropStyle,
      interactive: false,
    });

    const dataUrl = stage.toDataURL({
      x: 0,
      y: 0,
      width: stageW,
      height: stageH,
      pixelRatio: 1,
      mimeType: 'image/png',
    });

    return dataUrlToBlob(dataUrl);
  } finally {
    stage.destroy();
    container.remove();
    loadedAssets.revokeAll();
  }
}
