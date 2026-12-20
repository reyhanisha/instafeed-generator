import Konva from 'konva';
import type { BannerHelpers } from '../types/studio';
import { isHexDark, mixHex } from './tactileProps';

export interface PremiumTonePreset {
  id: string;
  label: string;
  topColor: string;
  bottomColor: string;
  glowColor: string;
  accentColor: string;
}

export const PREMIUM_TONE_PRESETS: PremiumTonePreset[] = [
  {
    id: 'royal-cobalt',
    label: 'Royal Cobalt & Gold',
    topColor: '#1742DC',
    bottomColor: '#051159',
    glowColor: '#4E82FF',
    accentColor: '#F8DF2A',
  },
  {
    id: 'deep-emerald',
    label: 'Emerald & Gold',
    topColor: '#0E5E48',
    bottomColor: '#04261E',
    glowColor: '#29A882',
    accentColor: '#F7D754',
  },
  {
    id: 'royal-crimson',
    label: 'Crimson & Gold',
    topColor: '#8E172E',
    bottomColor: '#360611',
    glowColor: '#D6415E',
    accentColor: '#F8DF2A',
  },
  {
    id: 'obsidian-gold',
    label: 'Obsidian & Sunburst',
    topColor: '#1E222B',
    bottomColor: '#0B0D12',
    glowColor: '#3F475C',
    accentColor: '#F8DF2A',
  },
  {
    id: 'indigo-ice',
    label: 'Midnight Indigo & Ice',
    topColor: '#27298A',
    bottomColor: '#0C0D3D',
    glowColor: '#6366F1',
    accentColor: '#E2E8F0',
  },
];

export function resolveToneAccent(topColor: string, bottomColor: string): {
  glowColor: string;
  accentColor: string;
} {
  const matched = PREMIUM_TONE_PRESETS.find(
    (p) =>
      p.topColor.toLowerCase() === topColor.toLowerCase() &&
      p.bottomColor.toLowerCase() === bottomColor.toLowerCase()
  );
  if (matched) {
    return { glowColor: matched.glowColor, accentColor: matched.accentColor };
  }
  return {
    glowColor: mixHex(topColor, '#FFFFFF', 0.28),
    accentColor: '#F8DF2A',
  };
}

export function drawPremiumCobaltBackdrop(
  layer: Konva.Layer,
  width: number,
  height: number,
  topColor: string,
  bottomColor: string,
  options?: { spotlightX?: number; spotlightY?: number }
): { isDark: boolean; inkColor: string; mutedInk: string; accentColor: string } {
  const midColor = mixHex(topColor, bottomColor, 0.48);
  const { glowColor, accentColor } = resolveToneAccent(topColor, bottomColor);
  const isDark = isHexDark(midColor);

  // Rich vertical gradient
  layer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width,
      height,
      fillLinearGradientStartPoint: { x: 0, y: 0 },
      fillLinearGradientEndPoint: { x: 0, y: height },
      fillLinearGradientColorStops: [0, topColor, 0.45, midColor, 1, bottomColor],
      listening: false,
    })
  );

  // Luminous radial studio spotlight bloom (center/top-center flare)
  const spotX = options?.spotlightX ?? width * 0.5;
  const spotY = options?.spotlightY ?? height * 0.36;
  layer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width,
      height,
      fillRadialGradientStartPoint: { x: spotX, y: spotY },
      fillRadialGradientStartRadius: 24,
      fillRadialGradientEndPoint: { x: spotX, y: spotY },
      fillRadialGradientEndRadius: width * 0.65,
      fillRadialGradientColorStops: [0, glowColor, 0.45, 'rgba(78, 130, 255, 0.16)', 1, 'rgba(0,0,0,0)'],
      opacity: 0.62,
      listening: false,
    })
  );

  // Diagonal architectural light beam wash
  layer.add(
    new Konva.Line({
      points: [width * 0.12, 0, width * 0.58, 0, width * 0.92, height, width * 0.45, height],
      closed: true,
      fill: 'rgba(255, 255, 255, 0.04)',
      listening: false,
    })
  );

  // Subtle architectural grid lines
  for (let y = 180; y < height - 140; y += 220) {
    layer.add(
      new Konva.Line({
        points: [48, y, width - 48, y],
        stroke: 'rgba(255, 255, 255, 0.045)',
        strokeWidth: 1,
        listening: false,
      })
    );
  }

  // Fine darkroom micro-grain
  const grain = new Konva.Group({ listening: false });
  for (let i = 0; i < 220; i++) {
    const gx = (((i * 9301 + 49297) % 233280) / 233280) * width;
    const gy = (((i * 4219 + 17389) % 233280) / 233280) * height;
    grain.add(
      new Konva.Circle({
        x: gx,
        y: gy,
        radius: 1 + (i % 2) * 0.6,
        fill: 'rgba(255, 255, 255, 0.045)',
      })
    );
  }
  layer.add(grain);

  // Subtle bottom dark scrim for crisp footer legibility
  layer.add(
    new Konva.Rect({
      x: 0,
      y: height - 170,
      width,
      height: 170,
      fillLinearGradientStartPoint: { x: 0, y: 0 },
      fillLinearGradientEndPoint: { x: 0, y: 170 },
      fillLinearGradientColorStops: [0, 'rgba(0,0,0,0)', 1, 'rgba(0, 4, 24, 0.45)'],
      listening: false,
    })
  );

  return {
    isDark,
    inkColor: '#FFFFFF',
    mutedInk: 'rgba(255, 255, 255, 0.84)',
    accentColor,
  };
}

export function drawBrandFrameChrome(
  layer: Konva.Layer,
  width: number,
  height: number,
  config?: {
    topLeftLabel?: string;
    topRightLabel?: string;
    bottomLeftHandle?: string;
    bottomRightTag?: string;
    accentColor?: string;
  }
): void {
  const accent = config?.accentColor ?? '#F8DF2A';

  // Top-left crest dot + micro label
  layer.add(
    new Konva.Circle({
      x: 68,
      y: 64,
      radius: 14,
      stroke: 'rgba(255,255,255,0.75)',
      strokeWidth: 2,
      listening: false,
    })
  );
  layer.add(
    new Konva.Circle({
      x: 68,
      y: 64,
      radius: 5,
      fill: accent,
      listening: false,
    })
  );
  layer.add(
    new Konva.Text({
      x: 94,
      y: 54,
      text: config?.topLeftLabel ?? 'IG MEMORY',
      fontSize: 20,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: 'rgba(255,255,255,0.88)',
      letterSpacing: 2,
      listening: false,
    })
  );

  // Top-right department/edition label
  layer.add(
    new Konva.Text({
      x: width - 420,
      y: 54,
      width: 364,
      text: config?.topRightLabel ?? 'Official Edition',
      fontSize: 20,
      fontFamily: '"Fraunces", Georgia, serif',
      fill: 'rgba(255,255,255,0.85)',
      align: 'right',
      listening: false,
    })
  );

  // Bottom hairline + handle & tagline
  layer.add(
    new Konva.Line({
      points: [56, height - 88, width - 56, height - 88],
      stroke: 'rgba(255,255,255,0.22)',
      strokeWidth: 1.5,
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: 56,
      y: height - 64,
      width: 480,
      text: config?.bottomLeftHandle ?? '@igmemory.studio',
      fontSize: 22,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: 'rgba(255,255,255,0.9)',
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: width - 460,
      y: height - 64,
      width: 404,
      text: config?.bottomRightTag ?? '#PremiumFeed',
      fontSize: 22,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: accent,
      align: 'right',
      listening: false,
    })
  );
}

export function drawGoldPillBadge(
  layer: Konva.Layer,
  x: number,
  y: number,
  text: string,
  options?: { width?: number; bgColor?: string; textColor?: string }
): void {
  const w = options?.width ?? Math.max(200, text.length * 15 + 48);
  const group = new Konva.Group({ x, y, listening: false });

  group.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: w,
      height: 46,
      cornerRadius: 23,
      fill: options?.bgColor ?? '#F8DF2A',
      shadowColor: 'rgba(0,0,0,0.28)',
      shadowBlur: 12,
      shadowOffsetY: 4,
    })
  );
  group.add(
    new Konva.Text({
      x: 0,
      y: 10,
      width: w,
      text,
      fontSize: 23,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: options?.textColor ?? '#0A1647',
      align: 'center',
    })
  );
  layer.add(group);
}

export function drawPremiumHeader(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    scriptId?: string;
    scriptText?: string;
    titleId: string;
    titleText: string;
    x: number;
    y: number;
    width: number;
    align?: 'left' | 'center' | 'right';
    titleSize?: number;
    titleColor?: string;
  }
): Konva.Node[] {
  const nodes: Konva.Node[] = [];
  const align = config.align ?? 'center';
  let currentY = config.y;

  if (config.scriptText && config.scriptId) {
    const sNode = helpers.drawEditorialText(layer, {
      id: config.scriptId,
      text: config.scriptText,
      x: config.x,
      y: currentY,
      width: config.width,
      fontSize: 72,
      fontFamily: '"Great Vibes", "Fraunces", cursive, serif',
      fill: '#FFFFFF',
      align,
    });
    nodes.push(sNode);
    currentY += 68;
  }

  const tNode = helpers.drawEditorialText(layer, {
    id: config.titleId,
    text: config.titleText,
    x: config.x,
    y: currentY,
    width: config.width,
    fontSize: config.titleSize ?? 64,
    fontFamily: '"Plus Jakarta Sans", "Bricolage Grotesque", sans-serif',
    fontStyle: 'bold',
    fill: config.titleColor ?? '#FFFFFF',
    align,
    lineHeight: 1.08,
  });
  nodes.push(tNode);

  return nodes;
}

export function drawGoldOrnateFrame(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    slotId: string;
    x: number;
    y: number;
    width: number;
    height: number;
    label?: string;
    sublabel?: string;
  }
): Konva.Group {
  const frame = new Konva.Group({ x: config.x, y: config.y, listening: false });

  // Outer metallic gold bevel
  frame.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: config.width,
      height: config.height,
      cornerRadius: 4,
      fillLinearGradientStartPoint: { x: 0, y: 0 },
      fillLinearGradientEndPoint: { x: config.width, y: config.height },
      fillLinearGradientColorStops: [0, '#F8DF2A', 0.5, '#C89B2B', 1, '#F5D042'],
      shadowColor: 'rgba(0,0,0,0.45)',
      shadowBlur: 24,
      shadowOffsetY: 12,
    })
  );
  // Inner dark shadow mat
  frame.add(
    new Konva.Rect({
      x: 18,
      y: 18,
      width: config.width - 36,
      height: config.height - 36,
      fill: '#0A1647',
      stroke: '#FFE97D',
      strokeWidth: 2,
    })
  );
  layer.add(frame);

  const slot = helpers.drawPhotoSlot(layer, {
    id: config.slotId,
    x: config.x + 26,
    y: config.y + 26,
    width: config.width - 52,
    height: config.height - 52,
    placeholderLabel: 'PORTRAIT',
  });

  if (config.label) {
    const plateY = config.y + config.height + 16;
    layer.add(
      new Konva.Rect({
        x: config.x + 20,
        y: plateY,
        width: config.width - 40,
        height: config.sublabel ? 76 : 44,
        cornerRadius: 6,
        fill: '#FFFFFF',
        listening: false,
      })
    );
    layer.add(
      new Konva.Text({
        x: config.x + 26,
        y: plateY + 10,
        width: config.width - 52,
        text: config.label,
        fontSize: 22,
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontStyle: 'bold',
        fill: '#0A1647',
        align: 'center',
        listening: false,
      })
    );
    if (config.sublabel) {
      layer.add(
        new Konva.Text({
          x: config.x + 26,
          y: plateY + 40,
          width: config.width - 52,
          text: config.sublabel,
          fontSize: 18,
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fill: '#475569',
          align: 'center',
          listening: false,
        })
      );
    }
  }

  return slot;
}
