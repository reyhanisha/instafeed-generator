import type { MaskShapePreset } from '../types/studio';

export const MASK_SHAPE_OPTIONS: { value: MaskShapePreset; label: string }[] = [
  { value: 'rect', label: 'Persegi (Rect)' },
  { value: 'arch', label: 'Lengkung (Arch)' },
  { value: 'wave', label: 'Gelombang (Wave)' },
  { value: 'torn', label: 'Sobekan Kertas (Torn)' },
  { value: 'stamp', label: 'Prangko (Stamp)' },
  { value: 'pill', label: 'Kapsul (Pill)' },
  { value: 'scallop', label: 'Awan (Scallop)' },
  { value: 'blob', label: 'Organik (Blob)' },
];

export interface MaskClipOptions {
  maskShape?: MaskShapePreset;
  cornerRadius?: number;
  clipPathData?: string;
  clipPathViewBox?: { width: number; height: number };
}

function drawArchPath(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const r = Math.min(w / 2, h * 0.45);
  ctx.moveTo(0, h);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, w / 2, 0);
  ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h);
}

function drawWavePath(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const amp = Math.min(28, h * 0.05);
  const cycles = 3;
  const segW = w / (cycles * 2);

  ctx.moveTo(0, amp);
  for (let i = 0; i < cycles * 2; i++) {
    const x1 = i * segW + segW / 2;
    const x2 = (i + 1) * segW;
    const yCtrl = i % 2 === 0 ? 0 : amp * 2;
    ctx.quadraticCurveTo(x1, yCtrl, x2, amp);
  }

  ctx.lineTo(w, h - amp);
  for (let i = cycles * 2 - 1; i >= 0; i--) {
    const x1 = i * segW + segW / 2;
    const x2 = i * segW;
    const yCtrl = i % 2 === 0 ? h : h - amp * 2;
    ctx.quadraticCurveTo(x1, yCtrl, x2, h - amp);
  }
}

function drawTornPath(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const teethX = 18;
  const teethY = 14;
  const stepX = w / teethX;
  const stepY = h / teethY;
  const amp = 10;

  ctx.moveTo(0, amp);
  for (let i = 1; i <= teethX; i++) {
    const jitter = ((i * 37) % 7) - 3;
    const y = i % 2 === 0 ? amp + jitter : 2 + Math.abs(jitter);
    ctx.lineTo(i * stepX, y);
  }

  for (let j = 1; j <= teethY; j++) {
    const jitter = ((j * 29) % 7) - 3;
    const x = j % 2 === 0 ? w - amp - jitter : w - 2;
    ctx.lineTo(x, j * stepY);
  }

  for (let i = teethX - 1; i >= 0; i--) {
    const jitter = ((i * 41) % 7) - 3;
    const y = i % 2 === 0 ? h - amp - jitter : h - 2;
    ctx.lineTo(i * stepX, y);
  }

  for (let j = teethY - 1; j >= 1; j--) {
    const jitter = ((j * 23) % 7) - 3;
    const x = j % 2 === 0 ? amp + jitter : 2;
    ctx.lineTo(x, j * stepY);
  }
}

function drawStampPath(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const notch = 16;
  const cols = Math.max(6, Math.floor(w / (notch * 2.4)));
  const rows = Math.max(6, Math.floor(h / (notch * 2.4)));
  const stepX = w / cols;
  const stepY = h / rows;

  ctx.moveTo(0, 0);
  for (let i = 0; i < cols; i++) {
    const cx = i * stepX + stepX / 2;
    ctx.lineTo(cx - notch / 2, 0);
    ctx.arc(cx, 0, notch / 2, Math.PI, 0, true);
    ctx.lineTo((i + 1) * stepX, 0);
  }
  for (let j = 0; j < rows; j++) {
    const cy = j * stepY + stepY / 2;
    ctx.lineTo(w, cy - notch / 2);
    ctx.arc(w, cy, notch / 2, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(w, (j + 1) * stepY);
  }
  for (let i = cols - 1; i >= 0; i--) {
    const cx = i * stepX + stepX / 2;
    ctx.lineTo(cx + notch / 2, h);
    ctx.arc(cx, h, notch / 2, 0, Math.PI, true);
    ctx.lineTo(i * stepX, h);
  }
  for (let j = rows - 1; j >= 0; j--) {
    const cy = j * stepY + stepY / 2;
    ctx.lineTo(0, cy + notch / 2);
    ctx.arc(0, cy, notch / 2, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(0, j * stepY);
  }
}

function drawPillPath(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const r = Math.min(w, h) / 2;
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(0, 0, w, h, r);
  } else {
    ctx.rect(0, 0, w, h);
  }
}

function drawScallopPath(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const lobesX = 6;
  const lobesY = 7;
  const stepX = w / lobesX;
  const stepY = h / lobesY;
  const bulge = Math.min(stepX, stepY) * 0.28;

  ctx.moveTo(bulge, bulge);
  for (let i = 0; i < lobesX; i++) {
    const x1 = bulge + i * ((w - bulge * 2) / lobesX);
    const x2 = bulge + (i + 1) * ((w - bulge * 2) / lobesX);
    ctx.quadraticCurveTo((x1 + x2) / 2, -bulge * 0.7, x2, bulge);
  }
  for (let j = 0; j < lobesY; j++) {
    const y1 = bulge + j * ((h - bulge * 2) / lobesY);
    const y2 = bulge + (j + 1) * ((h - bulge * 2) / lobesY);
    ctx.quadraticCurveTo(w + bulge * 0.7, (y1 + y2) / 2, w - bulge, y2);
  }
  for (let i = lobesX - 1; i >= 0; i--) {
    const x1 = bulge + i * ((w - bulge * 2) / lobesX);
    const x2 = bulge + (i + 1) * ((w - bulge * 2) / lobesX);
    ctx.quadraticCurveTo((x1 + x2) / 2, h + bulge * 0.7, x1, h - bulge);
  }
  for (let j = lobesY - 1; j >= 0; j--) {
    const y1 = bulge + j * ((h - bulge * 2) / lobesY);
    const y2 = bulge + (j + 1) * ((h - bulge * 2) / lobesY);
    ctx.quadraticCurveTo(-bulge * 0.7, (y1 + y2) / 2, bulge, y1);
  }
}

function drawBlobPath(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.moveTo(w * 0.18, h * 0.16);
  ctx.bezierCurveTo(w * 0.45, -h * 0.04, w * 0.88, h * 0.02, w * 0.96, h * 0.34);
  ctx.bezierCurveTo(w * 1.04, h * 0.68, w * 0.84, h * 0.96, w * 0.52, h * 0.98);
  ctx.bezierCurveTo(w * 0.2, h * 1.0, -h * 0.02, h * 0.76, w * 0.04, h * 0.46);
  ctx.bezierCurveTo(w * 0.08, h * 0.28, w * 0.08, h * 0.22, w * 0.18, h * 0.16);
}

export function applyMaskClip(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: MaskClipOptions = {}
): void {
  const { maskShape = 'rect', cornerRadius = 0, clipPathData, clipPathViewBox } = options;

  if (clipPathData && typeof Path2D !== 'undefined') {
    try {
      const rawPath = new Path2D(clipPathData);
      const vbW = clipPathViewBox?.width || width;
      const vbH = clipPathViewBox?.height || height;
      const scaledPath = new Path2D();
      if (typeof DOMMatrix !== 'undefined') {
        const matrix = new DOMMatrix().scale(width / vbW, height / vbH);
        scaledPath.addPath(rawPath, matrix);
        ctx.clip(scaledPath);
      } else {
        ctx.scale(width / vbW, height / vbH);
        ctx.clip(rawPath);
      }
      return;
    } catch {
      // Fallback to preset mask shape if custom SVG path is malformed
    }
  }

  ctx.beginPath();
  switch (maskShape) {
    case 'arch':
      drawArchPath(ctx, width, height);
      break;
    case 'wave':
      drawWavePath(ctx, width, height);
      break;
    case 'torn':
      drawTornPath(ctx, width, height);
      break;
    case 'stamp':
      drawStampPath(ctx, width, height);
      break;
    case 'pill':
      drawPillPath(ctx, width, height);
      break;
    case 'scallop':
      drawScallopPath(ctx, width, height);
      break;
    case 'blob':
      drawBlobPath(ctx, width, height);
      break;
    case 'rect':
    default:
      if (cornerRadius > 0 && typeof ctx.roundRect === 'function') {
        ctx.roundRect(0, 0, width, height, cornerRadius);
      } else {
        ctx.rect(0, 0, width, height);
      }
      break;
  }
  ctx.closePath();
  if (typeof ctx.clip === 'function') {
    ctx.clip();
  }
}
