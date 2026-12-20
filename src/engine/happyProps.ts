import Konva from 'konva';
import type { BannerHelpers, MaskShapePreset } from '../types/studio';
import { drawWashiTape, isHexDark, mixHex } from './tactileProps';

export type DoodleKind =
  | 'sparkle4'
  | 'loopArrow'
  | 'squiggly'
  | 'heart'
  | 'daisy'
  | 'ribbon';

const DOODLE_PATHS: Record<DoodleKind, string> = {
  sparkle4: 'M24 0 C26 14 34 22 48 24 C34 26 26 34 24 48 C22 34 14 26 0 24 C14 22 22 14 24 0 Z',
  loopArrow:
    'M4 32 C20 6 48 10 42 28 C38 40 20 34 28 20 C35 8 66 8 82 24 M70 25 L84 26 L80 12',
  squiggly:
    'M2 14 Q14 2 26 14 T50 14 T74 14 T98 14 T122 14 T146 14',
  heart:
    'M24 42 C24 42 4 28 4 14 C4 6 11 2 17 2 C21 2 24 5 24 8 C24 5 27 2 31 2 C37 2 44 6 44 14 C44 28 24 42 24 42 Z',
  daisy:
    'M24 4 C28 4 30 12 24 18 C30 12 38 14 38 18 C38 22 30 24 24 24 C30 24 38 28 38 32 C38 36 30 38 24 30 C30 36 28 44 24 44 C20 44 18 36 24 30 C18 38 10 36 10 32 C10 28 18 24 24 24 C18 24 10 22 10 18 C10 14 18 12 24 18 C18 12 20 4 24 4 Z',
  ribbon: 'M4 18 C24 4 44 32 68 18 C92 4 112 32 136 18',
};

export function drawSunlitBackdrop(
  layer: Konva.Layer,
  width: number,
  height: number,
  topColor: string,
  bottomColor: string
): { isDark: boolean; inkColor: string; mutedInk: string; cardBg: string } {
  const midColor = mixHex(topColor, bottomColor, 0.5);
  const isDark = isHexDark(midColor);

  layer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width,
      height,
      fillLinearGradientStartPoint: { x: 0, y: 0 },
      fillLinearGradientEndPoint: { x: 0, y: height },
      fillLinearGradientColorStops: [0, topColor, 0.5, midColor, 1, bottomColor],
      listening: false,
    })
  );

  // Two soft sunlit atmospheric light blooms
  const blooms = [
    { x: width * 0.22, y: height * 0.28, r: width * 0.26 },
    { x: width * 0.78, y: height * 0.65, r: width * 0.28 },
  ];
  for (const b of blooms) {
    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fillRadialGradientStartPoint: { x: b.x, y: b.y },
        fillRadialGradientStartRadius: 20,
        fillRadialGradientEndPoint: { x: b.x, y: b.y },
        fillRadialGradientEndRadius: b.r,
        fillRadialGradientColorStops: [
          0,
          isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.45)',
          1,
          'rgba(255, 255, 255, 0)',
        ],
        listening: false,
      })
    );
  }

  return {
    isDark,
    inkColor: isDark ? '#FFFFFF' : '#232736',
    mutedInk: isDark ? 'rgba(255, 255, 255, 0.85)' : 'rgba(35, 39, 54, 0.72)',
    cardBg: '#FFFDF8',
  };
}

export function drawHandDoodle(
  layer: Konva.Layer,
  kind: DoodleKind,
  x: number,
  y: number,
  scale: number,
  color: string,
  rotation = 0
): void {
  const isFilled = kind === 'sparkle4' || kind === 'heart' || kind === 'daisy';
  layer.add(
    new Konva.Path({
      x,
      y,
      data: DOODLE_PATHS[kind],
      scaleX: scale,
      scaleY: scale,
      rotation,
      fill: isFilled ? color : undefined,
      stroke: isFilled ? undefined : color,
      strokeWidth: isFilled ? 0 : 4.5,
      lineCap: 'round',
      lineJoin: 'round',
      listening: false,
    })
  );
}

export function drawSoftPhotoCard(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    slotId: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
    cornerRadius?: number;
    frameColor?: string;
    tapeColor?: string;
    maskShape?: MaskShapePreset;
    placeholderLabel?: string;
    chinLabel?: string;
  }
): Konva.Group {
  const pad = 22;
  const chin = config.chinLabel ? 68 : 22;
  const radius = config.cornerRadius ?? 24;

  const mount = new Konva.Group({
    x: config.x,
    y: config.y,
    rotation: config.rotation ?? 0,
    listening: false,
  });

  mount.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: config.width,
      height: config.height,
      cornerRadius: radius,
      fill: config.frameColor ?? '#FFFDF9',
      shadowColor: 'rgba(30, 40, 70, 0.14)',
      shadowBlur: 32,
      shadowOffsetX: 0,
      shadowOffsetY: 14,
    })
  );

  if (config.chinLabel) {
    mount.add(
      new Konva.Text({
        x: pad,
        y: config.height - 52,
        width: config.width - pad * 2,
        text: config.chinLabel,
        fontSize: 32,
        fontFamily: '"Caveat", cursive, Georgia, serif',
        fill: '#475569',
        align: 'center',
      })
    );
  }
  layer.add(mount);

  const slot = helpers.drawPhotoSlot(layer, {
    id: config.slotId,
    x: config.x + pad,
    y: config.y + pad,
    width: config.width - pad * 2,
    height: config.height - pad - chin,
    cornerRadius: Math.max(8, radius - 8),
    rotation: config.rotation ?? 0,
    maskShape: config.maskShape,
    placeholderLabel: config.placeholderLabel ?? 'PHOTO',
    fillColor: '#EDF2F7',
    strokeColor: '#CBD5E1',
  });

  if (config.tapeColor) {
    drawWashiTape(
      layer,
      config.x + config.width * 0.5,
      config.y + 4,
      148,
      (config.rotation ?? 0) - 3,
      config.tapeColor
    );
  }

  return slot;
}

export function drawLife4CutStrip(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    slotIds: [string, string, string];
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
    stripColor?: string;
    footerLabel?: string;
    tapeColor?: string;
  }
): Konva.Group[] {
  const pad = 22;
  const gap = 16;
  const footerH = 74;
  const slotW = config.width - pad * 2;
  const slotH = (config.height - pad * 2 - footerH - gap * 2) / 3;

  const strip = new Konva.Group({
    x: config.x,
    y: config.y,
    rotation: config.rotation ?? 0,
    listening: false,
  });

  strip.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: config.width,
      height: config.height,
      cornerRadius: 18,
      fill: config.stripColor ?? '#FFFDF9',
      shadowColor: 'rgba(28, 38, 66, 0.14)',
      shadowBlur: 28,
      shadowOffsetY: 12,
    })
  );

  strip.add(
    new Konva.Text({
      x: pad,
      y: config.height - 54,
      width: slotW,
      text: config.footerLabel ?? 'life4cut · 2026',
      fontSize: 32,
      fontFamily: '"Caveat", cursive, Georgia, serif',
      fill: '#475569',
      align: 'center',
    })
  );
  layer.add(strip);

  const rad = ((config.rotation ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const slots = config.slotIds.map((id, idx) => {
    const localX = pad;
    const localY = pad + idx * (slotH + gap);
    const worldX = config.x + localX * cos - localY * sin;
    const worldY = config.y + localX * sin + localY * cos;

    return helpers.drawPhotoSlot(layer, {
      id,
      x: worldX,
      y: worldY,
      width: slotW,
      height: slotH,
      cornerRadius: 12,
      rotation: config.rotation ?? 0,
      placeholderLabel: `CUT 0${idx + 1}`,
      fillColor: '#EFF4FA',
      strokeColor: '#CBD5E1',
    });
  });

  if (config.tapeColor) {
    drawWashiTape(
      layer,
      config.x + config.width * 0.5,
      config.y + 4,
      138,
      (config.rotation ?? 0) - 4,
      config.tapeColor
    );
  }

  return slots;
}

export function drawHappyStickerTitle(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    id: string;
    title: string;
    pillText?: string;
    x: number;
    y: number;
    width: number;
    fontSize?: number;
    fillColor?: string;
    pillColor?: string;
    pillTextColor?: string;
  }
): Konva.Node {
  const fontSize = config.fontSize ?? 76;
  const fill = config.fillColor ?? '#1E3A8A';

  layer.add(
    new Konva.Text({
      x: config.x,
      y: config.y,
      width: config.width,
      text: config.title,
      fontSize,
      fontFamily: '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: '#FFFFFF',
      stroke: '#FFFFFF',
      strokeWidth: 16,
      lineJoin: 'round',
      align: 'center',
      shadowColor: 'rgba(20, 30, 60, 0.14)',
      shadowBlur: 14,
      shadowOffsetY: 6,
      listening: false,
    })
  );

  const main = helpers.drawEditorialText(layer, {
    id: config.id,
    text: config.title,
    x: config.x,
    y: config.y,
    width: config.width,
    fontSize,
    fontFamily: '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif',
    fontStyle: 'bold',
    fill,
    align: 'center',
  });

  if (config.pillText) {
    const pill = new Konva.Group({
      x: config.x + config.width * 0.54,
      y: config.y + fontSize * 0.74,
      rotation: -4,
      listening: false,
    });
    pill.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width: 210,
        height: 44,
        cornerRadius: 22,
        fill: config.pillColor ?? '#FF7B54',
        shadowColor: 'rgba(20, 30, 60, 0.15)',
        shadowBlur: 10,
        shadowOffsetY: 4,
      })
    );
    pill.add(
      new Konva.Text({
        x: 0,
        y: 9,
        width: 210,
        text: config.pillText,
        fontSize: 22,
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontStyle: 'bold',
        fill: config.pillTextColor ?? '#FFFFFF',
        align: 'center',
      })
    );
    layer.add(pill);
  }

  return main;
}

export function drawJoyfulTileFooter(
  layer: Konva.Layer,
  colIndex: 0 | 1 | 2,
  tileWidth: number,
  height: number,
  caption: string,
  dateLabel: string,
  isDark: boolean
): void {
  const baseX = colIndex * tileWidth;
  const ink = isDark ? '#FFFFFF' : '#232736';
  const muted = isDark ? 'rgba(255,255,255,0.84)' : 'rgba(35,39,54,0.72)';

  layer.add(
    new Konva.Text({
      x: baseX + 84,
      y: height - 156,
      width: tileWidth - 168,
      text: caption,
      fontSize: 24,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fill: muted,
      align: 'center',
      lineHeight: 1.35,
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: baseX + 84,
      y: height - 76,
      width: tileWidth - 168,
      text: `${dateLabel}  ✦  @igmemory.studio`,
      fontSize: 28,
      fontFamily: '"Caveat", cursive, Georgia, serif',
      fill: ink,
      align: 'center',
      listening: false,
    })
  );
}
