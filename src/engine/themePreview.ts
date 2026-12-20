import Konva from 'konva';
import type { BackdropGradientStyle, ThemePlugin } from '../types/studio';
import { getFormatSpec } from './bannerEngine';
import { createCanvasHelpers } from './canvasHelpers';
import { mixHex } from './tactileProps';
import { render3DThemeSnapshotDataUrl } from './threeEngine';

const previewCache = new Map<string, string>();
let sampleImagesPromise: Promise<HTMLImageElement[]> | null = null;
let previewRenderQueue: Promise<void> = Promise.resolve();

function enqueuePreviewTask<T>(fn: () => Promise<T>): Promise<T> {
  const next = previewRenderQueue.then(async () => {
    await new Promise<void>((r) => setTimeout(r, 0));
    return fn();
  });
  previewRenderQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

const SAMPLE_PALETTES = [
  ['#38BDF8', '#BAE6FD', '#1D4ED8'],
  ['#60A5FA', '#E0F2FE', '#2563EB'],
  ['#7DD3FC', '#F0F9FF', '#1E40AF'],
  ['#93C5FD', '#DBEAFE', '#1D4ED8'],
  ['#3B82F6', '#BFDBFE', '#0F2A7A'],
];

function createSampleSceneImage(palette: string[]): Promise<HTMLImageElement> {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, palette[0]);
    grad.addColorStop(0.55, palette[1]);
    grad.addColorStop(1, palette[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sunlit sky glow & soft rolling hill silhouette
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.arc(canvas.width * 0.7, canvas.height * 0.28, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, canvas.height * 0.68);
    ctx.quadraticCurveTo(
      canvas.width * 0.45,
      canvas.height * 0.54,
      canvas.width,
      canvas.height * 0.72
    );
    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(0, canvas.height);
    ctx.closePath();
    ctx.fill();
  }

  return new Promise<HTMLImageElement>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.src = canvas.toDataURL('image/png');
  });
}

function getSampleImages(): Promise<HTMLImageElement[]> {
  if (!sampleImagesPromise) {
    sampleImagesPromise = Promise.all(SAMPLE_PALETTES.map(createSampleSceneImage));
  }
  return sampleImagesPromise;
}

function render3DFallbackPreview(
  topColor: string,
  bottomColor: string
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 518;
  canvas.height = 216;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const mid = mixHex(topColor, bottomColor, 0.5);
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.5, mid);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Stylized 3D plinths + archival frames
  const frames = [
    { x: 64, y: 42, w: 72, h: 92, bg: '#E7B183' },
    { x: 214, y: 28, w: 90, h: 112, bg: '#2A4D69' },
    { x: 382, y: 46, w: 70, h: 88, bg: '#D9AE7E' },
  ];
  for (const f of frames) {
    ctx.fillStyle = '#2B2825';
    ctx.fillRect(f.x + 8, f.y + f.h + 8, f.w - 16, 44);
    ctx.fillStyle = '#F5F0E6';
    ctx.fillRect(f.x - 4, f.y - 4, f.w + 8, f.h + 8);
    ctx.fillStyle = f.bg;
    ctx.fillRect(f.x, f.y, f.w, f.h);
  }

  return canvas.toDataURL('image/png');
}

export async function renderThemePreviewDataUrl(
  theme: ThemePlugin,
  customTop?: string,
  customBottom?: string,
  options?: { hiRes?: boolean; backdropStyle?: BackdropGradientStyle }
): Promise<string> {
  const topColor = customTop || theme.defaultTopColor;
  const bottomColor = customBottom || theme.defaultBottomColor;
  const hiRes = options?.hiRes === true;
  const backdropStyle: BackdropGradientStyle =
    options?.backdropStyle ?? theme.defaultBackdropStyle ?? 'vertical-smooth';
  const cacheKey = `${theme.id}::${topColor}::${bottomColor}::${backdropStyle}::${hiRes ? 'hi' : 'sm'}`;

  const cached = previewCache.get(cacheKey);
  if (cached) return cached;

  return enqueuePreviewTask(async () => {
    const cachedAgain = previewCache.get(cacheKey);
    if (cachedAgain) return cachedAgain;

    if (theme.engine === '3d') {
      const samples = await getSampleImages();
      const photos: Record<string, HTMLImageElement | null> = {};
      theme.slots.forEach((slot, idx) => {
        photos[slot.id] = samples[idx % samples.length];
      });

      const snapshotUrl = render3DThemeSnapshotDataUrl(
        theme,
        topColor,
        bottomColor,
        photos,
        {
          hiRes,
          backdropStyle,
        }
      );

      const url = snapshotUrl || render3DFallbackPreview(topColor, bottomColor);
      previewCache.set(cacheKey, url);
      return url;
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }

    const samples = await getSampleImages();
    const photos: Record<string, HTMLImageElement | null> = {};
    theme.slots.forEach((slot, idx) => {
      photos[slot.id] = samples[idx % samples.length];
    });

    const texts: Record<string, string> = {};
    for (const field of theme.fields) {
      texts[field.id] = field.default;
    }

    const spec = getFormatSpec(theme.format ?? 'grid3');
    const logicalW = spec.width;
    const logicalH = spec.height;
    const previewScale = hiRes
      ? spec.format === 'single'
        ? 0.56
        : spec.format === 'grid2'
          ? 0.42
          : 0.28
      : spec.format === 'single'
        ? 0.22
        : spec.format === 'grid2'
          ? 0.18
          : 0.13;
    const width = Math.round(logicalW * previewScale);
    const height = Math.round(logicalH * previewScale);

    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-99999px';
    container.style.top = '-99999px';
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;
    document.body.appendChild(container);

    const stage = new Konva.Stage({
      container,
      width,
      height,
      scaleX: previewScale,
      scaleY: previewScale,
    });

    try {
      const helpers = createCanvasHelpers({
        photos,
        assets: {},
        overrides: {},
        backdropStyle,
        interactive: false,
      });

      theme.renderBanner(stage, {
        width: logicalW,
        height: logicalH,
        photos,
        texts,
        seamTop: { color: topColor, type: 'smooth-gradient', height: 160 },
        seamBottom: { color: bottomColor, type: 'smooth-gradient', height: 160 },
        helpers,
      });

      stage.draw();
      const dataUrl = stage.toDataURL({
        x: 0,
        y: 0,
        width,
        height,
        pixelRatio: 1,
        mimeType: 'image/png',
      });
      previewCache.set(cacheKey, dataUrl);
      return dataUrl;
    } catch {
      return '';
    } finally {
      stage.destroy();
      container.remove();
    }
  });
}
