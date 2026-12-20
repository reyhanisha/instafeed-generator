import Konva from 'konva';
import type { BannerHelpers } from '../types/studio';

export interface TonePreset {
  id: string;
  label: string;
  topColor: string;
  bottomColor: string;
}

/**
 * Curated chainable tone presets so consecutive rolls flow smoothly
 * across 3-column mobile and 4/5-column web Instagram grids.
 */
export const CONTINUOUS_TONE_PRESETS: TonePreset[] = [
  { id: 'sky-butter', label: 'Sky Breeze → Butter Cream', topColor: '#CBE4FF', bottomColor: '#FFF4D6' },
  { id: 'butter-peach', label: 'Butter Cream → Peach Sorbet', topColor: '#FFF4D6', bottomColor: '#FFDCD0' },
  { id: 'peach-mint', label: 'Peach Sorbet → Sage Mint', topColor: '#FFDCD0', bottomColor: '#D7F0E2' },
  { id: 'mint-lavender', label: 'Sage Mint → Lavender Cloud', topColor: '#D7F0E2', bottomColor: '#E7E0FF' },
  { id: 'lavender-sky', label: 'Lavender Cloud → Sky Breeze', topColor: '#E7E0FF', bottomColor: '#CBE4FF' },
  { id: 'cobalt-sky', label: 'Vibrant Cobalt → Sky Breeze', topColor: '#3B6FD8', bottomColor: '#CBE4FF' },
];

export function parseHex(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 24, g: 38, b: 60 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function mixHex(hexA: string, hexB: string, ratio = 0.5): string {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const t = Math.max(0, Math.min(1, ratio));
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function isHexDark(hex: string): boolean {
  const { r, g, b } = parseHex(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.52;
}

export function drawToneBackdrop(
  layer: Konva.Layer,
  width: number,
  height: number,
  topColor: string,
  bottomColor: string,
  options?: { grain?: boolean; ruledLines?: boolean }
): { isDark: boolean; inkColor: string; mutedInk: string } {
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

  // Subtle horizontal atmospheric tone bands (soft studio texture)
  layer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width,
      height,
      fillRadialGradientStartPoint: { x: width * 0.5, y: height * 0.45 },
      fillRadialGradientStartRadius: 60,
      fillRadialGradientEndPoint: { x: width * 0.5, y: height * 0.45 },
      fillRadialGradientEndRadius: width * 0.55,
      fillRadialGradientColorStops: [
        0,
        isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.22)',
        1,
        'rgba(0,0,0,0.12)',
      ],
      listening: false,
    })
  );

  if (options?.ruledLines) {
    for (let y = 140; y < height - 100; y += 90) {
      layer.add(
        new Konva.Line({
          points: [48, y, width - 48, y],
          stroke: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
          strokeWidth: 1,
          listening: false,
        })
      );
    }
  }

  if (options?.grain !== false) {
    const grainGroup = new Konva.Group({ listening: false });
    for (let i = 0; i < 320; i++) {
      const gx = (((i * 9301 + 49297) % 233280) / 233280) * width;
      const gy = (((i * 4219 + 17389) % 233280) / 233280) * height;
      grainGroup.add(
        new Konva.Circle({
          x: gx,
          y: gy,
          radius: 1 + (i % 3) * 0.65,
          fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
        })
      );
    }
    layer.add(grainGroup);
  }

  return {
    isDark,
    inkColor: isDark ? '#F6F3EC' : '#191816',
    mutedInk: isDark ? 'rgba(246, 243, 236, 0.78)' : 'rgba(25, 24, 22, 0.72)',
  };
}

export function drawStickerHeadline(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    id: string;
    title: string;
    badge?: string;
    x: number;
    y: number;
    width: number;
    fontSize?: number;
    isDark: boolean;
    accentColor?: string;
  }
): Konva.Node[] {
  const fontSize = config.fontSize ?? 78;
  const fill = config.isDark ? '#12294B' : '#1A1917';
  const stroke = config.isDark ? '#F8F5EE' : '#FFFFFF';

  const bgStroke = new Konva.Text({
    x: config.x,
    y: config.y,
    width: config.width,
    text: config.title.toUpperCase(),
    fontSize,
    fontFamily: '"IBM Plex Sans", Impact, system-ui, sans-serif',
    fontStyle: 'bold',
    fill: stroke,
    stroke,
    strokeWidth: 16,
    lineJoin: 'round',
    align: 'center',
    listening: false,
  });
  layer.add(bgStroke);

  const mainText = helpers.drawEditorialText(layer, {
    id: config.id,
    text: config.title.toUpperCase(),
    x: config.x,
    y: config.y,
    width: config.width,
    fontSize,
    fontFamily: '"IBM Plex Sans", Impact, system-ui, sans-serif',
    fontStyle: 'bold',
    fill,
    align: 'center',
    letterSpacing: 2,
  });

  const nodes: Konva.Node[] = [mainText];

  if (config.badge) {
    const badgeGroup = new Konva.Group({
      x: config.x + config.width * 0.56,
      y: config.y + fontSize * 0.72,
      rotation: -5,
      listening: false,
    });
    badgeGroup.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width: 220,
        height: 46,
        cornerRadius: 6,
        fill: config.accentColor ?? '#D95338',
        shadowColor: 'rgba(0,0,0,0.3)',
        shadowBlur: 8,
        shadowOffsetY: 3,
      })
    );
    badgeGroup.add(
      new Konva.Text({
        x: 0,
        y: 10,
        width: 220,
        text: config.badge.toUpperCase(),
        fontSize: 24,
        fontFamily: 'ui-monospace, Menlo, monospace',
        fontStyle: 'bold',
        fill: '#FFFFFF',
        align: 'center',
        letterSpacing: 2,
      })
    );
    layer.add(badgeGroup);
  }

  return nodes;
}

export function drawWashiTape(
  layer: Konva.Layer,
  x: number,
  y: number,
  width: number,
  rotation: number,
  color = 'rgba(134, 179, 224, 0.72)'
): void {
  const tape = new Konva.Group({ x, y, rotation, listening: false });
  tape.add(
    new Konva.Rect({
      x: -width / 2,
      y: -16,
      width,
      height: 32,
      fill: color,
      stroke: 'rgba(255,255,255,0.28)',
      strokeWidth: 1,
    })
  );
  layer.add(tape);
}

export function drawPolaroidCard(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    slotId: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
    tapeColor?: string;
    placeholderLabel?: string;
    starColor?: string;
  }
): Konva.Group {
  const pad = 26;
  const chin = 76;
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
      cornerRadius: 4,
      fill: '#FAF7F0',
      shadowColor: 'rgba(0,0,0,0.34)',
      shadowBlur: 22,
      shadowOffsetX: 4,
      shadowOffsetY: 10,
    })
  );
  layer.add(mount);

  const slot = helpers.drawPhotoSlot(layer, {
    id: config.slotId,
    x: config.x + pad,
    y: config.y + pad,
    width: config.width - pad * 2,
    height: config.height - pad - chin,
    rotation: config.rotation ?? 0,
    placeholderLabel: config.placeholderLabel ?? 'POLAROID',
    fillColor: '#E4DFD4',
    strokeColor: '#B8B0A0',
  });

  if (config.tapeColor) {
    drawWashiTape(
      layer,
      config.x + config.width * 0.5,
      config.y + 4,
      150,
      (config.rotation ?? 0) - 4,
      config.tapeColor
    );
  }

  if (config.starColor) {
    layer.add(
      new Konva.Star({
        x: config.x + config.width - 28,
        y: config.y + config.height - 34,
        numPoints: 5,
        innerRadius: 12,
        outerRadius: 26,
        fill: config.starColor,
        rotation: 12,
        listening: false,
      })
    );
  }

  return slot;
}

export function drawClipboardMount(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    topSlotId: string;
    bottomSlotId: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }
): Konva.Group[] {
  const board = new Konva.Group({ x: config.x, y: config.y, listening: false });

  // Outer matte board
  board.add(
    new Konva.Rect({
      x: 0,
      y: 28,
      width: config.width,
      height: config.height - 28,
      cornerRadius: 24,
      fill: '#D8D3C8',
      shadowColor: 'rgba(0,0,0,0.35)',
      shadowBlur: 24,
      shadowOffsetY: 12,
    })
  );

  // Inner white archival sheet
  board.add(
    new Konva.Rect({
      x: 26,
      y: 70,
      width: config.width - 52,
      height: config.height - 96,
      cornerRadius: 8,
      fill: '#FAF8F3',
    })
  );

  // Metallic clipboard clamp at top
  board.add(
    new Konva.Rect({
      x: config.width / 2 - 110,
      y: 12,
      width: 220,
      height: 52,
      cornerRadius: 10,
      fill: '#7E848C',
      stroke: '#4B5057',
      strokeWidth: 3,
    })
  );
  board.add(
    new Konva.Circle({
      x: config.width / 2,
      y: 20,
      radius: 14,
      fill: '#D0D4D9',
      stroke: '#4B5057',
      strokeWidth: 3,
    })
  );

  // Subtle decorative barcode on left paper margin
  for (let i = 0; i < 14; i++) {
    board.add(
      new Konva.Rect({
        x: 40,
        y: 180 + i * 16,
        width: 18,
        height: i % 3 === 0 ? 8 : 4,
        fill: '#2B2B2B',
      })
    );
  }
  layer.add(board);

  const slotW = config.width - 112;
  const slotH = (config.height - 200) / 2;

  const s1 = helpers.drawPhotoSlot(layer, {
    id: config.topSlotId,
    x: config.x + 72,
    y: config.y + 104,
    width: slotW,
    height: slotH,
    placeholderLabel: 'CLIPBOARD 01',
  });
  const s2 = helpers.drawPhotoSlot(layer, {
    id: config.bottomSlotId,
    x: config.x + 72,
    y: config.y + 124 + slotH,
    width: slotW,
    height: slotH,
    placeholderLabel: 'CLIPBOARD 02',
  });

  return [s1, s2];
}

export function drawSpiralNotebook(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    slotId: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
  }
): Konva.Group {
  const nb = new Konva.Group({
    x: config.x,
    y: config.y,
    rotation: config.rotation ?? 0,
    listening: false,
  });

  nb.add(
    new Konva.Rect({
      x: 24,
      y: 0,
      width: config.width - 24,
      height: config.height,
      cornerRadius: 8,
      fill: '#FAF6ED',
      shadowColor: 'rgba(0,0,0,0.3)',
      shadowBlur: 20,
      shadowOffsetY: 10,
    })
  );

  // Notebook horizontal rules
  for (let y = 60; y < config.height - 30; y += 44) {
    nb.add(
      new Konva.Line({
        points: [68, y, config.width - 24, y],
        stroke: '#D8DFEA',
        strokeWidth: 1.5,
      })
    );
  }

  // Spiral binding rings along left spine
  for (let y = 42; y < config.height - 30; y += 52) {
    nb.add(
      new Konva.Circle({
        x: 50,
        y,
        radius: 8,
        fill: '#C4C0B6',
      })
    );
    nb.add(
      new Konva.Rect({
        x: 0,
        y: y - 5,
        width: 52,
        height: 10,
        cornerRadius: 5,
        fill: '#474B52',
      })
    );
  }
  layer.add(nb);

  const slot = helpers.drawPhotoSlot(layer, {
    id: config.slotId,
    x: config.x + 88,
    y: config.y + 42,
    width: config.width - 134,
    height: config.height - 104,
    rotation: config.rotation ?? 0,
    placeholderLabel: 'NOTEBOOK',
  });

  drawWashiTape(layer, config.x + config.width - 70, config.y + 18, 120, 22, 'rgba(217, 83, 56, 0.68)');
  return slot;
}

export function drawCameraViewfinder(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    slotId: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
  }
): Konva.Group {
  const cam = new Konva.Group({
    x: config.x,
    y: config.y,
    rotation: config.rotation ?? 0,
    listening: false,
  });

  // Top pentaprism hump
  cam.add(
    new Konva.Rect({
      x: config.width * 0.25,
      y: -36,
      width: config.width * 0.38,
      height: 44,
      cornerRadius: 10,
      fill: '#1E2024',
    })
  );

  // Camera body housing
  cam.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: config.width,
      height: config.height,
      cornerRadius: 26,
      fill: '#17191C',
      stroke: '#363A42',
      strokeWidth: 3,
      shadowColor: 'rgba(0,0,0,0.45)',
      shadowBlur: 28,
      shadowOffsetY: 14,
    })
  );

  // Right-side tactile control dials & buttons
  const btnX = config.width - 74;
  for (let i = 0; i < 4; i++) {
    cam.add(
      new Konva.Circle({
        x: btnX,
        y: 110 + i * 76,
        radius: i === 1 ? 26 : 16,
        fill: '#262930',
        stroke: '#464B54',
        strokeWidth: 2,
      })
    );
  }

  // Red REC dot
  cam.add(
    new Konva.Circle({
      x: btnX,
      y: 52,
      radius: 9,
      fill: '#D95338',
    })
  );
  layer.add(cam);

  // Live LCD Screen Photo Slot
  return helpers.drawPhotoSlot(layer, {
    id: config.slotId,
    x: config.x + 36,
    y: config.y + 36,
    width: config.width - 156,
    height: config.height - 72,
    cornerRadius: 8,
    rotation: config.rotation ?? 0,
    placeholderLabel: 'CAMERA LCD',
    fillColor: '#0E1012',
    strokeColor: '#484D57',
  });
}

export function drawWoodenBoardFrame(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    topSlotId: string;
    bottomSlotId: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }
): Konva.Group[] {
  const frame = new Konva.Group({ x: config.x, y: config.y, listening: false });

  frame.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: config.width,
      height: config.height,
      cornerRadius: 10,
      fill: '#B88958',
      stroke: '#8F6438',
      strokeWidth: 6,
      shadowColor: 'rgba(0,0,0,0.35)',
      shadowBlur: 22,
      shadowOffsetY: 10,
    })
  );
  frame.add(
    new Konva.Rect({
      x: 26,
      y: 26,
      width: config.width - 52,
      height: config.height - 52,
      fill: '#FAF6EE',
    })
  );

  // Corner pins
  const pins = [
    { x: 46, y: 46 },
    { x: config.width - 46, y: 46 },
  ];
  for (const p of pins) {
    frame.add(
      new Konva.Circle({
        x: p.x,
        y: p.y,
        radius: 10,
        fill: '#D95338',
      })
    );
  }
  layer.add(frame);

  const slotW = config.width - 92;
  const slotH = (config.height - 132) / 2;

  const s1 = helpers.drawPhotoSlot(layer, {
    id: config.topSlotId,
    x: config.x + 46,
    y: config.y + 46,
    width: slotW,
    height: slotH,
    placeholderLabel: 'BOARD 01',
  });
  const s2 = helpers.drawPhotoSlot(layer, {
    id: config.bottomSlotId,
    x: config.x + 46,
    y: config.y + 72 + slotH,
    width: slotW,
    height: slotH,
    placeholderLabel: 'BOARD 02',
  });
  return [s1, s2];
}

export function drawTileFooterBar(
  layer: Konva.Layer,
  colIndex: 0 | 1 | 2,
  tileWidth: number,
  height: number,
  quoteText: string,
  dayNumber: string,
  monthYear: string,
  isDark: boolean
): void {
  const baseX = colIndex * tileWidth;
  const ink = isDark ? '#F4F1EA' : '#191816';
  const muted = isDark ? 'rgba(244, 241, 234, 0.78)' : 'rgba(25, 24, 22, 0.74)';

  layer.add(
    new Konva.Text({
      x: baseX + 80,
      y: height - 168,
      width: tileWidth - 160,
      text: quoteText,
      fontSize: 22,
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      fill: muted,
      align: 'center',
      lineHeight: 1.35,
      listening: false,
    })
  );

  // Bottom bar divider + Day Stamp
  layer.add(
    new Konva.Line({
      points: [baseX + 64, height - 86, baseX + tileWidth - 64, height - 86],
      stroke: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)',
      strokeWidth: 1.5,
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: baseX + 64,
      y: height - 66,
      width: 480,
      text: '@IGMEMORY.STUDIO',
      fontSize: 20,
      fontFamily: 'ui-monospace, Menlo, monospace',
      fill: muted,
      letterSpacing: 2,
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: baseX + tileWidth - 260,
      y: height - 74,
      width: 196,
      text: `${dayNumber} · ${monthYear}`,
      fontSize: 24,
      fontFamily: 'ui-monospace, Menlo, monospace',
      fontStyle: 'bold',
      fill: ink,
      align: 'right',
      listening: false,
    })
  );
}
