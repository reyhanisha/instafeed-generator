export interface BgRemovalProgress {
  stage: 'preparing' | 'loading-model' | 'segmenting' | 'done';
  percent: number;
  label: string;
}

export interface OpaqueBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca gambar sumber stiker.'));
    };
    img.src = url;
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error('Gagal mengonversi kanvas ke PNG.'));
      else resolve(blob);
    }, 'image/png');
  });
}

/**
 * Downscales large phone camera photos so ONNX segmentation runs quickly and
 * stays safely within Android WebView memory limits.
 */
export async function decodeAndScaleToCanvas(
  sourceBlob: Blob,
  maxDimension = 960
): Promise<{ canvas: HTMLCanvasElement; blob: Blob }> {
  const img = await loadImageFromBlob(sourceBlob);
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);
  const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Context 2D tidak tersedia.');
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const blob = await canvasToPngBlob(canvas);
  return { canvas, blob };
}

async function resolveLocalImglyPublicPath(): Promise<string | undefined> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return undefined;
  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  const localBase = new URL(`${basePath}imgly/`, window.location.origin).toString();
  try {
    const res = await fetch(`${localBase}resources.json`, { cache: 'force-cache' });
    if (!res.ok) return undefined;
    const text = await res.text();
    if (!text.trim().startsWith('{')) return undefined;
    return localBase;
  } catch {
    return undefined;
  }
}

/**
 * Runs on-device AI background segmentation via @imgly/background-removal.
 * Uses bundled APK assets at /imgly/ when present, or cached CDN fallback.
 */
export async function removePhotoBackgroundAI(
  sourceBlob: Blob,
  onProgress?: (info: BgRemovalProgress) => void
): Promise<{ cutoutCanvas: HTMLCanvasElement; originalCanvas: HTMLCanvasElement }> {
  onProgress?.({
    stage: 'preparing',
    percent: 10,
    label: 'Menyiapkan resolusi foto...',
  });

  const { canvas: originalCanvas, blob: resizedBlob } = await decodeAndScaleToCanvas(
    sourceBlob,
    960
  );

  onProgress?.({
    stage: 'loading-model',
    percent: 22,
    label: 'Memuat model AI offline...',
  });

  const [{ removeBackground }, localPublicPath] = await Promise.all([
    import('@imgly/background-removal'),
    resolveLocalImglyPublicPath(),
  ]);

  const resultBlob = await removeBackground(resizedBlob, {
    ...(localPublicPath ? { publicPath: localPublicPath } : {}),
    model: 'isnet_quint8',
    device: 'cpu',
    proxyToWorker: false,
    fetchArgs: { cache: 'force-cache' },
    output: {
      format: 'image/png',
      quality: 1,
    },
    progress: (key, current, total) => {
      if (!total || total <= 0) return;
      const ratio = Math.min(1, Math.max(0, current / total));
      const isCompute = !String(key).startsWith('fetch:');
      const mappedPct = isCompute
        ? 65 + Math.round(ratio * 30)
        : 22 + Math.round(ratio * 42);
      onProgress?.({
        stage: isCompute ? 'segmenting' : 'loading-model',
        percent: mappedPct,
        label: isCompute ? 'Memisahkan objek dari latar...' : 'Menyiapkan data AI...',
      });
    },
  });

  const cutoutImg = await loadImageFromBlob(resultBlob);
  const cutoutCanvas = document.createElement('canvas');
  cutoutCanvas.width = originalCanvas.width;
  cutoutCanvas.height = originalCanvas.height;
  const ctx = cutoutCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal membuat kanvas hasil stiker.');
  }
  ctx.drawImage(cutoutImg, 0, 0, cutoutCanvas.width, cutoutCanvas.height);

  onProgress?.({
    stage: 'done',
    percent: 100,
    label: 'Background berhasil dihapus!',
  });

  return { cutoutCanvas, originalCanvas };
}

/**
 * Contiguous flood-erase from a tapped point, useful for cleaning remaining
 * background pockets inside arms, hair gaps, or bright edges.
 */
export function applyMagicFloodErase(
  canvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  tolerance = 36
): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const width = canvas.width;
  const height = canvas.height;
  const sx = Math.round(startX);
  const sy = Math.round(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return false;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const startIdx = (sy * width + sx) * 4;
  if (data[startIdx + 3] < 12) return false;

  const baseR = data[startIdx];
  const baseG = data[startIdx + 1];
  const baseB = data[startIdx + 2];
  const tolSq = tolerance * tolerance * 3;

  const visited = new Uint8Array(width * height);
  const stack = [sx, sy];
  visited[sy * width + sx] = 1;
  let changed = false;

  while (stack.length > 0) {
    const cy = stack.pop()!;
    const cx = stack.pop()!;
    const pIdx = (cy * width + cx) * 4;

    const alpha = data[pIdx + 3];
    if (alpha < 12) continue;

    const dr = data[pIdx] - baseR;
    const dg = data[pIdx + 1] - baseG;
    const db = data[pIdx + 2] - baseB;
    if (dr * dr + dg * dg + db * db > tolSq) continue;

    data[pIdx + 3] = 0;
    changed = true;

    if (cx > 0 && !visited[cy * width + (cx - 1)]) {
      visited[cy * width + (cx - 1)] = 1;
      stack.push(cx - 1, cy);
    }
    if (cx + 1 < width && !visited[cy * width + (cx + 1)]) {
      visited[cy * width + (cx + 1)] = 1;
      stack.push(cx + 1, cy);
    }
    if (cy > 0 && !visited[(cy - 1) * width + cx]) {
      visited[(cy - 1) * width + cx] = 1;
      stack.push(cx, cy - 1);
    }
    if (cy + 1 < height && !visited[(cy + 1) * width + cx]) {
      visited[(cy + 1) * width + cx] = 1;
      stack.push(cx, cy + 1);
    }
  }

  if (changed) {
    ctx.putImageData(imgData, 0, 0);
  }
  return changed;
}

/**
 * Smooth brush tool for erasing artifacts or restoring clipped areas from the original photo.
 */
export function paintCutoutBrush(
  cutoutCanvas: HTMLCanvasElement,
  originalCanvas: HTMLCanvasElement,
  mode: 'erase' | 'restore',
  x: number,
  y: number,
  radius: number,
  prevX?: number,
  prevY?: number
): void {
  const ctx = cutoutCanvas.getContext('2d');
  if (!ctx) return;

  const x0 = prevX ?? x;
  const y0 = prevY ?? y;
  const dist = Math.hypot(x - x0, y - y0);
  const steps = Math.max(1, Math.ceil(dist / Math.max(2, radius * 0.3)));

  if (mode === 'erase') {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000000';
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const cx = x0 + (x - x0) * t;
      const cy = y0 + (y - y0) * t;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const cx = x0 + (x - x0) * t;
    const cy = y0 + (y - y0) * t;
    ctx.moveTo(cx + radius, cy);
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  }
  ctx.clip();
  ctx.drawImage(originalCanvas, 0, 0);
  ctx.restore();
}

/**
 * Computes tight non-transparent pixel bounds for trimming unused alpha margins.
 */
export function computeOpaqueBounds(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  alphaThreshold = 10
): OpaqueBounds | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      const alpha = data[(rowOffset + x) * 4 + 3];
      if (alpha > alphaThreshold) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

/**
 * Trims empty alpha margins and optionally wraps the subject in a smooth
 * die-cut sticker outline before exporting a clean transparent PNG Blob.
 */
export async function exportStickerPngBlob(
  cutoutCanvas: HTMLCanvasElement,
  options: { outlinePx?: number; outlineColor?: string } = {}
): Promise<Blob> {
  const outlinePx = Math.max(0, Math.min(36, options.outlinePx ?? 10));
  const outlineColor = options.outlineColor || '#FFFFFF';

  const ctx = cutoutCanvas.getContext('2d');
  if (!ctx) {
    return canvasToPngBlob(cutoutCanvas);
  }

  const imgData = ctx.getImageData(0, 0, cutoutCanvas.width, cutoutCanvas.height);
  const bounds = computeOpaqueBounds(imgData.data, cutoutCanvas.width, cutoutCanvas.height) ?? {
    minX: 0,
    minY: 0,
    maxX: cutoutCanvas.width - 1,
    maxY: cutoutCanvas.height - 1,
    width: cutoutCanvas.width,
    height: cutoutCanvas.height,
  };

  const pad = outlinePx + 6;
  const outW = bounds.width + pad * 2;
  const outH = bounds.height + pad * 2;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    return canvasToPngBlob(cutoutCanvas);
  }

  if (outlinePx > 0) {
    // Build flat solid-colored silhouette of the trimmed subject
    const silhouetteCanvas = document.createElement('canvas');
    silhouetteCanvas.width = bounds.width;
    silhouetteCanvas.height = bounds.height;
    const silCtx = silhouetteCanvas.getContext('2d');
    if (silCtx) {
      silCtx.drawImage(
        cutoutCanvas,
        bounds.minX,
        bounds.minY,
        bounds.width,
        bounds.height,
        0,
        0,
        bounds.width,
        bounds.height
      );
      silCtx.globalCompositeOperation = 'source-in';
      silCtx.fillStyle = outlineColor;
      silCtx.fillRect(0, 0, bounds.width, bounds.height);

      // Stamp silhouette evenly around a circle for smooth die-cut border
      const angles = 24;
      for (let i = 0; i < angles; i += 1) {
        const theta = (i / angles) * Math.PI * 2;
        const ox = Math.cos(theta) * outlinePx;
        const oy = Math.sin(theta) * outlinePx;
        outCtx.drawImage(silhouetteCanvas, pad + ox, pad + oy);
      }
      // Fill middle seam slightly at half-radius to prevent pinholes on sharp corners
      for (let i = 0; i < 12; i += 1) {
        const theta = (i / 12) * Math.PI * 2;
        const ox = Math.cos(theta) * (outlinePx * 0.5);
        const oy = Math.sin(theta) * (outlinePx * 0.5);
        outCtx.drawImage(silhouetteCanvas, pad + ox, pad + oy);
      }
    }
  }

  outCtx.drawImage(
    cutoutCanvas,
    bounds.minX,
    bounds.minY,
    bounds.width,
    bounds.height,
    pad,
    pad,
    bounds.width,
    bounds.height
  );

  return canvasToPngBlob(outCanvas);
}
