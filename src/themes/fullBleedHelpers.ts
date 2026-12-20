import Konva from 'konva';
import type { SeamConfig } from '../types/studio';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);

  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) {
    return `rgba(37, 99, 235, ${alpha})`;
  }
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Draws an atmospheric top & bottom seam gradient over a full-bleed photo
 * so the edges flow seamlessly into adjacent Instagram grid rows while keeping
 * subjects in the center crisp and uncovered.
 */
export function drawFullBleedSeamVeil(
  layer: Konva.Layer,
  width: number,
  height: number,
  seamTop: SeamConfig,
  seamBottom: SeamConfig
): void {
  const topBandH = Math.max(220, Math.min(height * 0.34, Math.round((seamTop.height || 180) * 1.65)));
  const bottomBandH = Math.max(240, Math.min(height * 0.38, Math.round((seamBottom.height || 180) * 1.8)));

  if (seamTop.type === 'divider-line') {
    layer.add(
      new Konva.Line({
        points: [0, 3, width, 3],
        stroke: hexToRgba(seamTop.color, 0.95),
        strokeWidth: 6,
        listening: false,
      })
    );
  } else {
    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height: topBandH,
        fillLinearGradientStartPoint: { x: 0, y: 0 },
        fillLinearGradientEndPoint: { x: 0, y: topBandH },
        fillLinearGradientColorStops: [
          0,
          hexToRgba(seamTop.color, 0.86),
          0.38,
          hexToRgba(seamTop.color, 0.42),
          0.74,
          hexToRgba(seamTop.color, 0.12),
          1,
          hexToRgba(seamTop.color, 0),
        ],
        listening: false,
      })
    );
  }

  if (seamBottom.type === 'divider-line') {
    layer.add(
      new Konva.Line({
        points: [0, height - 3, width, height - 3],
        stroke: hexToRgba(seamBottom.color, 0.95),
        strokeWidth: 6,
        listening: false,
      })
    );
  } else {
    layer.add(
      new Konva.Rect({
        x: 0,
        y: height - bottomBandH,
        width,
        height: bottomBandH,
        fillLinearGradientStartPoint: { x: 0, y: bottomBandH },
        fillLinearGradientEndPoint: { x: 0, y: 0 },
        fillLinearGradientColorStops: [
          0,
          hexToRgba(seamBottom.color, 0.9),
          0.36,
          hexToRgba(seamBottom.color, 0.46),
          0.72,
          hexToRgba(seamBottom.color, 0.12),
          1,
          hexToRgba(seamBottom.color, 0),
        ],
        listening: false,
      })
    );
  }

  // Subtle grain speckle along seam edges when grain-fade is active
  if (seamTop.type === 'grain-fade' || seamBottom.type === 'grain-fade') {
    const dotsGroup = new Konva.Group({ listening: false });
    for (let i = 0; i < 180; i += 1) {
      const seedA = ((i * 9301 + 49297) % 233280) / 233280;
      const seedB = ((i * 4219 + 17389) % 233280) / 233280;
      const isTop = i % 2 === 0;
      const band = isTop ? topBandH * 0.78 : bottomBandH * 0.78;
      const ratio = Math.pow(seedB, 1.45);
      dotsGroup.add(
        new Konva.Circle({
          x: seedA * width,
          y: isTop ? ratio * band : height - ratio * band,
          radius: 1.1 + (i % 3) * 0.7,
          fill: hexToRgba(isTop ? seamTop.color : seamBottom.color, 0.24 * (1 - ratio)),
          listening: false,
        })
      );
    }
    layer.add(dotsGroup);
  }
}

/**
 * Draws crisp editorial double hairline borders and subtle corner viewfinder ticks.
 */
export function drawFullBleedHairlines(
  layer: Konva.Layer,
  width: number,
  height: number,
  options?: {
    inset?: number;
    cornerRadius?: number | [number, number, number, number];
    outerInset?: number;
  }
): void {
  const inset = options?.inset ?? 44;
  const outerInset = options?.outerInset ?? 26;
  const radius = options?.cornerRadius ?? 8;

  if (outerInset > 0) {
    layer.add(
      new Konva.Rect({
        x: outerInset,
        y: outerInset,
        width: width - outerInset * 2,
        height: height - outerInset * 2,
        cornerRadius: typeof radius === 'number' ? Math.max(4, radius - 2) : radius,
        stroke: 'rgba(255, 255, 255, 0.34)',
        strokeWidth: 1.5,
        listening: false,
      })
    );
  }

  layer.add(
    new Konva.Rect({
      x: inset,
      y: inset,
      width: width - inset * 2,
      height: height - inset * 2,
      cornerRadius: radius,
      stroke: 'rgba(255, 255, 255, 0.74)',
      strokeWidth: 2,
      listening: false,
    })
  );
}
