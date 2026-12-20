import Konva from 'konva';
import type { BackdropGradientStyle, BannerHelpers } from '../types/studio';
import { drawWashiTape, isHexDark, mixHex } from './tactileProps';

export interface RomanticTonePreset {
  id: string;
  label: string;
  topColor: string;
  bottomColor: string;
  glowColor: string;
  accentColor: string;
}

export const ROMANTIC_TONE_PRESETS: RomanticTonePreset[] = [
  {
    id: 'electric-azure',
    label: 'Electric Azure & Sun',
    topColor: '#1D5BFF',
    bottomColor: '#0D32A8',
    glowColor: '#6EA2FF',
    accentColor: '#FFE14D',
  },
  {
    id: 'ocean-breeze',
    label: 'Ocean Breeze & Sky',
    topColor: '#2F80ED',
    bottomColor: '#7CC4FF',
    glowColor: '#D6EEFF',
    accentColor: '#FFFFFF',
  },
  {
    id: 'cerulean-glow',
    label: 'Cerulean Glow',
    topColor: '#1B4FD8',
    bottomColor: '#3E7BFA',
    glowColor: '#93C5FD',
    accentColor: '#FDE047',
  },
  {
    id: 'powder-sky',
    label: 'Powder Sky & Cloud',
    topColor: '#93C5FD',
    bottomColor: '#E8F3FF',
    glowColor: '#FFFFFF',
    accentColor: '#1D4ED8',
  },
  {
    id: 'sapphire-mist',
    label: 'Sapphire & Periwinkle',
    topColor: '#102A83',
    bottomColor: '#2D5BE3',
    glowColor: '#7AA7FF',
    accentColor: '#F8E16C',
  },
  {
    id: 'cotton-candy-sky',
    label: 'Sky Blue & Blush Pink',
    topColor: '#60A5FA',
    bottomColor: '#FBCFE8',
    glowColor: '#EFF6FF',
    accentColor: '#F472B6',
  },
  {
    id: 'cobalt-rose-dream',
    label: 'Cobalt & Pastel Pink',
    topColor: '#2563EB',
    bottomColor: '#F9A8D4',
    glowColor: '#DBEAFE',
    accentColor: '#FFF1F2',
  },
  {
    id: 'azure-tosca',
    label: 'Azure & Hijau Toska',
    topColor: '#2563EB',
    bottomColor: '#2DD4BF',
    glowColor: '#CCFBF1',
    accentColor: '#FFFFFF',
  },
  {
    id: 'sky-mint-breeze',
    label: 'Powder Blue & Mint Toska',
    topColor: '#7DD3FC',
    bottomColor: '#99F6E4',
    glowColor: '#F0FDFA',
    accentColor: '#0F766E',
  },
  {
    id: 'periwinkle-lilac',
    label: 'Cornflower & Soft Lilac',
    topColor: '#3B82F6',
    bottomColor: '#C4B5FD',
    glowColor: '#EDE9FE',
    accentColor: '#FEF08A',
  },
];

export function resolveRomanticTone(topColor: string, bottomColor: string): {
  isDark: boolean;
  inkColor: string;
  mutedInk: string;
  glowColor: string;
  accentColor: string;
  surfaceColor: string;
} {
  const midColor = mixHex(topColor, bottomColor, 0.5);
  const isDark = isHexDark(midColor);
  const matched = ROMANTIC_TONE_PRESETS.find(
    (p) =>
      p.topColor.toLowerCase() === topColor.toLowerCase() &&
      p.bottomColor.toLowerCase() === bottomColor.toLowerCase()
  );

  return {
    isDark,
    inkColor: isDark ? '#FFFFFF' : '#0E2356',
    mutedInk: isDark ? 'rgba(255, 255, 255, 0.85)' : 'rgba(14, 35, 86, 0.72)',
    glowColor: matched?.glowColor ?? mixHex(topColor, '#E0F2FE', 0.35),
    accentColor: matched?.accentColor ?? (isDark ? '#FFE14D' : '#1D4ED8'),
    surfaceColor: '#FFFFFF',
  };
}

export interface BackdropGradientOption {
  id: BackdropGradientStyle;
  label: string;
  shortDesc: string;
}

export const BACKDROP_GRADIENT_STYLES: BackdropGradientOption[] = [
  { id: 'vertical-smooth', label: 'Halus Vertikal', shortDesc: 'Gradasi klasik atas ke bawah' },
  { id: 'diagonal-aurora', label: 'Aurora Diagonal', shortDesc: 'Sudut miring + pita cahaya' },
  { id: 'mesh-dreamy', label: 'Mesh Dreamy', shortDesc: 'Bokeh orb pastel lembut' },
  { id: 'radial-halo', label: 'Halo Cahaya', shortDesc: 'Pancaran cahaya dari pusat' },
  { id: 'tri-horizon', label: 'Horizon 3-Tone', shortDesc: '3 lapis dengan cahaya tengah' },
  { id: 'pastel-grid', label: 'Kertas Grid', shortDesc: 'Gradasi + garis grid tipis' },
  { id: 'film-grain', label: 'Film Grain', shortDesc: 'Gradasi bertekstur grain halus' },
];

export function getBackdropStyleCss(
  style: BackdropGradientStyle = 'vertical-smooth',
  topColor: string,
  bottomColor: string
): string {
  const midColor = mixHex(topColor, bottomColor, 0.5);
  const brightMid = mixHex(midColor, '#FFFFFF', 0.35);

  switch (style) {
    case 'diagonal-aurora':
      return `radial-gradient(circle at 18% 22%, ${brightMid}88, transparent 58%), radial-gradient(circle at 84% 78%, ${bottomColor}cc, transparent 56%), linear-gradient(135deg, ${topColor} 0%, ${midColor} 50%, ${bottomColor} 100%)`;
    case 'mesh-dreamy':
      return `radial-gradient(circle at 22% 24%, ${topColor}ee 0%, transparent 56%), radial-gradient(circle at 78% 26%, ${brightMid}dd 0%, transparent 54%), radial-gradient(circle at 26% 78%, ${bottomColor}ee 0%, transparent 58%), radial-gradient(circle at 78% 78%, ${topColor}bb 0%, transparent 54%), ${midColor}`;
    case 'radial-halo':
      return `radial-gradient(circle at 50% 42%, ${brightMid} 0%, ${topColor} 46%, ${bottomColor} 100%)`;
    case 'tri-horizon':
      return `linear-gradient(to bottom, ${topColor} 0%, ${brightMid} 48%, ${bottomColor} 100%)`;
    case 'pastel-grid':
      return `repeating-linear-gradient(to right, rgba(255,255,255,0.14) 0 1px, transparent 1px 10px), repeating-linear-gradient(to bottom, rgba(255,255,255,0.14) 0 1px, transparent 1px 10px), linear-gradient(to bottom, ${topColor} 0%, ${midColor} 50%, ${bottomColor} 100%)`;
    case 'film-grain':
      return `radial-gradient(rgba(255,255,255,0.22) 0.75px, transparent 0.75px) 0 0 / 5px 5px, linear-gradient(to bottom, ${topColor} 0%, ${midColor} 52%, ${bottomColor} 100%)`;
    case 'vertical-smooth':
    default:
      return `linear-gradient(to bottom, ${topColor} 0%, ${midColor} 50%, ${bottomColor} 100%)`;
  }
}

export function drawRomanticBackdrop(
  layer: Konva.Layer,
  width: number,
  height: number,
  topColor: string,
  bottomColor: string,
  options?: { spotlightX?: number; spotlightY?: number; gradientStyle?: BackdropGradientStyle }
) {
  const midColor = mixHex(topColor, bottomColor, 0.48);
  const tone = resolveRomanticTone(topColor, bottomColor);
  const style: BackdropGradientStyle = options?.gradientStyle ?? 'vertical-smooth';
  const rawSpotX = options?.spotlightX ?? 0.5;
  const rawSpotY = options?.spotlightY ?? 0.36;
  const spotX = rawSpotX <= 1 ? rawSpotX * width : rawSpotX;
  const spotY = rawSpotY <= 1 ? rawSpotY * height : rawSpotY;

  if (style === 'diagonal-aurora') {
    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fillLinearGradientStartPoint: { x: 0, y: 0 },
        fillLinearGradientEndPoint: { x: width, y: height },
        fillLinearGradientColorStops: [0, topColor, 0.5, midColor, 1, bottomColor],
        listening: false,
      })
    );

    const auroraNodes: { x: number; y: number; r: number; color: string; opacity: number }[] = [
      { x: width * 0.2, y: height * 0.22, r: width * 0.62, color: tone.glowColor, opacity: 0.65 },
      { x: width * 0.82, y: height * 0.78, r: width * 0.58, color: mixHex(bottomColor, '#FFFFFF', 0.28), opacity: 0.5 },
    ];
    for (const a of auroraNodes) {
      layer.add(
        new Konva.Rect({
          x: 0,
          y: 0,
          width,
          height,
          fillRadialGradientStartPoint: { x: a.x, y: a.y },
          fillRadialGradientStartRadius: 10,
          fillRadialGradientEndPoint: { x: a.x, y: a.y },
          fillRadialGradientEndRadius: a.r,
          fillRadialGradientColorStops: [0, a.color, 1, 'rgba(0,0,0,0)'],
          opacity: a.opacity,
          listening: false,
        })
      );
    }

    layer.add(
      new Konva.Line({
        points: [
          -width * 0.08,
          height * 0.62,
          width * 0.35,
          height * 0.38,
          width * 0.72,
          height * 0.44,
          width * 1.08,
          height * 0.22,
          width * 1.08,
          height * 0.36,
          width * 0.72,
          height * 0.58,
          width * 0.35,
          height * 0.52,
          -width * 0.08,
          height * 0.76,
        ],
        closed: true,
        tension: 0.4,
        fill: 'rgba(255, 255, 255, 0.09)',
        listening: false,
      })
    );
  } else if (style === 'mesh-dreamy') {
    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fill: midColor,
        listening: false,
      })
    );

    const softHighlight = mixHex(topColor, '#FFFFFF', 0.45);
    const meshOrbs: { x: number; y: number; r: number; color: string; opacity: number }[] = [
      { x: width * 0.18, y: height * 0.2, r: width * 0.66, color: topColor, opacity: 0.9 },
      { x: width * 0.82, y: height * 0.24, r: width * 0.64, color: tone.glowColor, opacity: 0.85 },
      { x: width * 0.24, y: height * 0.8, r: width * 0.68, color: bottomColor, opacity: 0.92 },
      { x: width * 0.78, y: height * 0.76, r: width * 0.6, color: softHighlight, opacity: 0.75 },
    ];
    for (const orb of meshOrbs) {
      layer.add(
        new Konva.Rect({
          x: 0,
          y: 0,
          width,
          height,
          fillRadialGradientStartPoint: { x: orb.x, y: orb.y },
          fillRadialGradientStartRadius: 12,
          fillRadialGradientEndPoint: { x: orb.x, y: orb.y },
          fillRadialGradientEndRadius: orb.r,
          fillRadialGradientColorStops: [0, orb.color, 0.6, orb.color, 1, 'rgba(0,0,0,0)'],
          opacity: orb.opacity,
          listening: false,
        })
      );
    }
  } else if (style === 'radial-halo') {
    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fill: bottomColor,
        listening: false,
      })
    );
    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fillRadialGradientStartPoint: { x: spotX, y: height * 0.44 },
        fillRadialGradientStartRadius: 16,
        fillRadialGradientEndPoint: { x: spotX, y: height * 0.44 },
        fillRadialGradientEndRadius: Math.max(width, height) * 0.68,
        fillRadialGradientColorStops: [
          0,
          mixHex(tone.glowColor, '#FFFFFF', 0.35),
          0.42,
          topColor,
          1,
          bottomColor,
        ],
        listening: false,
      })
    );
    layer.add(
      new Konva.Circle({
        x: spotX,
        y: height * 0.44,
        radius: Math.min(width, height) * 0.36,
        stroke: 'rgba(255, 255, 255, 0.16)',
        strokeWidth: 2,
        listening: false,
      })
    );
  } else if (style === 'tri-horizon') {
    const horizonColor = mixHex(midColor, '#FFFFFF', 0.35);
    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fillLinearGradientStartPoint: { x: 0, y: 0 },
        fillLinearGradientEndPoint: { x: 0, y: height },
        fillLinearGradientColorStops: [0, topColor, 0.48, horizonColor, 1, bottomColor],
        listening: false,
      })
    );
    layer.add(
      new Konva.Rect({
        x: 0,
        y: height * 0.36,
        width,
        height: height * 0.24,
        fillLinearGradientStartPoint: { x: 0, y: 0 },
        fillLinearGradientEndPoint: { x: 0, y: height * 0.24 },
        fillLinearGradientColorStops: [
          0,
          'rgba(255,255,255,0)',
          0.5,
          'rgba(255,255,255,0.22)',
          1,
          'rgba(255,255,255,0)',
        ],
        listening: false,
      })
    );
  } else {
    // vertical-smooth, pastel-grid, film-grain all start with smooth vertical base + soft spotlight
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

    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fillRadialGradientStartPoint: { x: spotX, y: spotY },
        fillRadialGradientStartRadius: 20,
        fillRadialGradientEndPoint: { x: spotX, y: spotY },
        fillRadialGradientEndRadius: width * 0.68,
        fillRadialGradientColorStops: [
          0,
          tone.glowColor,
          0.5,
          tone.isDark ? 'rgba(147, 197, 253, 0.14)' : 'rgba(255, 255, 255, 0.35)',
          1,
          'rgba(0, 0, 0, 0)',
        ],
        opacity: tone.isDark ? 0.58 : 0.72,
        listening: false,
      })
    );

    if (style === 'pastel-grid') {
      const gridStep = 64;
      const lineStroke = tone.isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(14, 35, 86, 0.07)';
      for (let gx = gridStep; gx < width; gx += gridStep) {
        layer.add(
          new Konva.Line({
            points: [gx, 0, gx, height],
            stroke: lineStroke,
            strokeWidth: 1,
            listening: false,
          })
        );
      }
      for (let gy = gridStep; gy < height; gy += gridStep) {
        layer.add(
          new Konva.Line({
            points: [0, gy, width, gy],
            stroke: lineStroke,
            strokeWidth: 1,
            listening: false,
          })
        );
      }
    } else if (style === 'film-grain') {
      // Deterministic lightweight grain dots (~140 specks) for crisp fast preview & export
      const cols = 12;
      const rows = 12;
      const cellW = width / cols;
      const cellH = height / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const seed = (r * 31 + c * 17 + 7) % 97;
          const ox = ((seed * 19) % 100) / 100;
          const oy = ((seed * 43) % 100) / 100;
          const isLight = seed % 2 === 0;
          layer.add(
            new Konva.Circle({
              x: c * cellW + ox * cellW,
              y: r * cellH + oy * cellH,
              radius: 1.5 + (seed % 3) * 0.45,
              fill: isLight ? 'rgba(255, 255, 255, 0.12)' : 'rgba(14, 35, 86, 0.08)',
              listening: false,
            })
          );
        }
      }
    } else {
      // Subtle modern diagonal light sheen
      layer.add(
        new Konva.Line({
          points: [width * 0.15, 0, width * 0.55, 0, width * 0.88, height, width * 0.48, height],
          closed: true,
          fill: 'rgba(255, 255, 255, 0.05)',
          listening: false,
        })
      );
    }
  }

  return tone;
}

export function drawCoupleSignatureChrome(
  layer: Konva.Layer,
  width: number,
  height: number,
  config: {
    isDark: boolean;
    inkColor: string;
    accentColor: string;
    topLeft?: string;
    topRight?: string;
    handle?: string;
    signOff?: string;
  }
): void {
  const muted = config.isDark ? 'rgba(255,255,255,0.84)' : 'rgba(14,35,86,0.72)';
  const ruleColor = config.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(14,35,86,0.16)';

  // Clean modern heart mark top-left
  layer.add(
    new Konva.Path({
      x: 58,
      y: 52,
      data: 'M12 21 C12 21 2 14 2 7 C2 3 5.5 1 8.5 1 C10.5 1 12 2.5 12 4 C12 2.5 13.5 1 15.5 1 C18.5 1 22 3 22 7 C22 14 12 21 12 21 Z',
      scaleX: 0.9,
      scaleY: 0.9,
      fill: config.accentColor,
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: 90,
      y: 52,
      text: (config.topLeft ?? 'US · ARCHIVE').toUpperCase(),
      fontSize: 18,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: muted,
      letterSpacing: 3,
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: width - 400,
      y: 52,
      width: 344,
      text: config.topRight ?? 'blue hour',
      fontSize: 20,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: muted,
      align: 'right',
      listening: false,
    })
  );

  layer.add(
    new Konva.Line({
      points: [56, height - 86, width - 56, height - 86],
      stroke: ruleColor,
      strokeWidth: 1.5,
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: 56,
      y: height - 64,
      width: 460,
      text: config.handle ?? '@us.together',
      fontSize: 22,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: config.inkColor,
      listening: false,
    })
  );

  layer.add(
    new Konva.Text({
      x: width - 460,
      y: height - 68,
      width: 404,
      text: config.signOff ?? 'you & me ✦',
      fontSize: 28,
      fontFamily: '"Caveat", cursive, sans-serif',
      fill: config.accentColor,
      align: 'right',
      listening: false,
    })
  );
}

export function drawModernNoteCard(
  layer: Konva.Layer,
  x: number,
  y: number,
  width: number,
  height: number,
  rotation = 0
): void {
  const card = new Konva.Group({ x, y, rotation, listening: false });

  card.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width,
      height,
      cornerRadius: 24,
      fill: '#FFFFFF',
      shadowColor: 'rgba(11, 34, 110, 0.22)',
      shadowBlur: 32,
      shadowOffsetY: 14,
    })
  );

  // Crisp sky-blue top accent bar inside note card
  card.add(
    new Konva.Rect({
      x: 36,
      y: 34,
      width: 72,
      height: 8,
      cornerRadius: 4,
      fill: '#3B82F6',
    })
  );

  layer.add(card);
}

export function drawRomanticPolaroid(
  layer: Konva.Layer,
  helpers: BannerHelpers,
  config: {
    slotId: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
    chinNote?: string;
    tapeColor?: string;
    placeholderLabel?: string;
  }
): Konva.Group {
  const pad = 20;
  const chin = 74;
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
      cornerRadius: 16,
      fill: '#FFFFFF',
      shadowColor: 'rgba(11, 34, 110, 0.22)',
      shadowBlur: 30,
      shadowOffsetY: 12,
    })
  );

  if (config.chinNote) {
    mount.add(
      new Konva.Text({
        x: pad,
        y: config.height - 54,
        width: config.width - pad * 2,
        text: config.chinNote,
        fontSize: 32,
        fontFamily: '"Caveat", cursive, sans-serif',
        fill: '#1E3A8A',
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
    cornerRadius: 10,
    rotation: config.rotation ?? 0,
    placeholderLabel: config.placeholderLabel ?? 'OUR MOMENT',
    fillColor: '#EBF3FF',
    strokeColor: '#93C5FD',
  });

  if (config.tapeColor) {
    drawWashiTape(
      layer,
      config.x + config.width * 0.5,
      config.y + 4,
      144,
      (config.rotation ?? 0) - 4,
      config.tapeColor
    );
  }

  return slot;
}

export function drawRomanticPill(
  layer: Konva.Layer,
  x: number,
  y: number,
  text: string,
  options: { width?: number; bgColor: string; textColor: string }
): void {
  const w = options.width ?? Math.max(200, text.length * 14 + 48);
  const pill = new Konva.Group({ x, y, listening: false });

  pill.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: w,
      height: 44,
      cornerRadius: 22,
      fill: options.bgColor,
      shadowColor: 'rgba(11, 34, 110, 0.2)',
      shadowBlur: 12,
      shadowOffsetY: 4,
    })
  );
  pill.add(
    new Konva.Text({
      x: 0,
      y: 10,
      width: w,
      text,
      fontSize: 20,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: options.textColor,
      align: 'center',
      letterSpacing: 1,
    })
  );
  layer.add(pill);
}
