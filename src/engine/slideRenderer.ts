import Konva from 'konva';
import { SLICE_HEIGHT, SLICE_WIDTH } from './bannerEngine';
import { createCanvasHelpers } from './canvasHelpers';
import type { SlideItem, ThemePlugin } from '../types/studio';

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
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat gambar slide.'));
      el.src = url;
    });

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
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function renderPhotoSlideToPngBlob(
  slide: SlideItem,
  theme: ThemePlugin,
  seamColor: string
): Promise<Blob> {
  if (slide.styleMode === 'original' || !theme.renderSlide) {
    return blobToCleanPng(slide.blob, SLICE_WIDTH, SLICE_HEIGHT);
  }

  const url = URL.createObjectURL(slide.blob);
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '-99999px';
  container.style.width = `${SLICE_WIDTH}px`;
  container.style.height = `${SLICE_HEIGHT}px`;
  document.body.appendChild(container);

  const stage = new Konva.Stage({
    container,
    width: SLICE_WIDTH,
    height: SLICE_HEIGHT,
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat gambar slide.'));
      el.src = url;
    });

    const helpers = createCanvasHelpers({
      photos: { slide_photo: img },
      assets: {},
      overrides: {},
      interactive: false,
    });

    theme.renderSlide(stage, {
      width: SLICE_WIDTH,
      height: SLICE_HEIGHT,
      photo: img,
      seamColor,
      helpers,
    });

    stage.draw();
    const dataUrl = stage.toDataURL({
      x: 0,
      y: 0,
      width: SLICE_WIDTH,
      height: SLICE_HEIGHT,
      pixelRatio: 1,
      mimeType: 'image/png',
    });

    return dataUrlToBlob(dataUrl);
  } finally {
    stage.destroy();
    container.remove();
    URL.revokeObjectURL(url);
  }
}
