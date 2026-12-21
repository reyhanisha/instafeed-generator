import Konva from 'konva';
import { drawPixelSprite } from '../engine/pixelArtProps';
import { resolveRomanticTone } from '../engine/romanticProps';
import { mixHex } from '../engine/tactileProps';
import type { SeamConfig, ThemePlugin } from '../types/studio';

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
  if (Number.isNaN(num)) return `rgba(37, 99, 235, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Draws a rich, strong opaque-to-transparent color veil on top of a full-bleed photo
 * so top & bottom borders genuinely blend seamlessly into adjacent feed tiles.
 */
function drawStrongSeamOverlay(
  layer: Konva.Layer,
  width: number,
  height: number,
  topColor: string,
  bottomColor: string,
  opts?: { topStopRatio?: number; bottomStartRatio?: number; topAlpha?: number; bottomAlpha?: number }
): void {
  const topEnd = Math.round(height * (opts?.topStopRatio ?? 0.36));
  const bottomStart = Math.round(height * (opts?.bottomStartRatio ?? 0.6));
  const bottomH = height - bottomStart;
  const tAlpha = opts?.topAlpha ?? 0.98;
  const bAlpha = opts?.bottomAlpha ?? 0.98;

  layer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width,
      height: topEnd,
      fillLinearGradientStartPoint: { x: 0, y: 0 },
      fillLinearGradientEndPoint: { x: 0, y: topEnd },
      fillLinearGradientColorStops: [
        0,
        hexToRgba(topColor, tAlpha),
        0.34,
        hexToRgba(topColor, tAlpha * 0.72),
        0.68,
        hexToRgba(topColor, tAlpha * 0.28),
        1,
        hexToRgba(topColor, 0),
      ],
      listening: false,
    })
  );

  layer.add(
    new Konva.Rect({
      x: 0,
      y: bottomStart,
      width,
      height: bottomH,
      fillLinearGradientStartPoint: { x: 0, y: bottomH },
      fillLinearGradientEndPoint: { x: 0, y: 0 },
      fillLinearGradientColorStops: [
        0,
        hexToRgba(bottomColor, bAlpha),
        0.34,
        hexToRgba(bottomColor, bAlpha * 0.76),
        0.68,
        hexToRgba(bottomColor, bAlpha * 0.3),
        1,
        hexToRgba(bottomColor, 0),
      ],
      listening: false,
    })
  );
}

/**
 * Draws a cohesive, silky cumulus cloud bank (merged dome contour + vertical sky shading
 * + soft outer atmospheric mist halo, without harsh internal bubble seams).
 */
function drawRealisticCloud(
  layer: Konva.Layer,
  opts: {
    cx: number;
    cy: number;
    scale?: number;
    baseColor?: string;
    tintColor?: string;
    opacity?: number;
    flip?: boolean;
  }
): void {
  const s = opts.scale ?? 1;
  const dir = opts.flip ? -1 : 1;
  const baseColor = opts.baseColor ?? '#FFFFFF';
  const tintColor = opts.tintColor ?? '#BFDBFE';
  const group = new Konva.Group({
    x: opts.cx,
    y: opts.cy,
    opacity: opts.opacity ?? 0.94,
    listening: false,
  });

  // Soft misty atmospheric halo radiating behind the cloud
  group.add(
    new Konva.Ellipse({
      x: 0,
      y: 6 * s,
      radiusX: 290 * s,
      radiusY: 118 * s,
      fillRadialGradientStartPoint: { x: 0, y: 0 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndPoint: { x: 0, y: 0 },
      fillRadialGradientEndRadius: 290 * s,
      fillRadialGradientColorStops: [
        0,
        hexToRgba(baseColor, 0.72),
        0.52,
        hexToRgba(tintColor, 0.36),
        1,
        hexToRgba(tintColor, 0),
      ],
    })
  );

  // Seamless billowing cumulus cloud silhouette (bezier curves: soft flat belly + multi-dome top)
  const cloudPath = [
    `M ${-220 * s * dir} ${48 * s}`,
    `C ${-245 * s * dir} ${18 * s}, ${-212 * s * dir} ${-16 * s}, ${-168 * s * dir} ${-12 * s}`,
    `C ${-156 * s * dir} ${-56 * s}, ${-94 * s * dir} ${-76 * s}, ${-52 * s * dir} ${-48 * s}`,
    `C ${-32 * s * dir} ${-104 * s}, ${54 * s * dir} ${-108 * s}, ${82 * s * dir} ${-52 * s}`,
    `C ${128 * s * dir} ${-74 * s}, ${196 * s * dir} ${-42 * s}, ${190 * s * dir} ${4 * s}`,
    `C ${236 * s * dir} ${12 * s}, ${248 * s * dir} ${44 * s}, ${208 * s * dir} ${62 * s}`,
    `C ${120 * s * dir} ${82 * s}, ${-130 * s * dir} ${82 * s}, ${-220 * s * dir} ${48 * s} Z`,
  ].join(' ');

  // Soft tinted under-cloud shadow layer for volume
  group.add(
    new Konva.Path({
      data: cloudPath,
      y: 12 * s,
      fill: hexToRgba(tintColor, 0.65),
      shadowColor: hexToRgba(tintColor, 0.8),
      shadowBlur: 28 * s,
      shadowOffsetY: 8 * s,
    })
  );

  // Main sunlit white-to-ice shaded cloud body
  group.add(
    new Konva.Path({
      data: cloudPath,
      fillLinearGradientStartPoint: { x: 0, y: -96 * s },
      fillLinearGradientEndPoint: { x: 0, y: 74 * s },
      fillLinearGradientColorStops: [
        0,
        hexToRgba(baseColor, 0.98),
        0.55,
        hexToRgba(mixHex(baseColor, tintColor, 0.22), 0.92),
        1,
        hexToRgba(tintColor, 0.12),
      ],
      shadowColor: hexToRgba('#FFFFFF', 0.65),
      shadowBlur: 18 * s,
    })
  );

  // Subtle smaller secondary highlight wisp along top crest
  group.add(
    new Konva.Path({
      data: cloudPath,
      scaleX: 0.72,
      scaleY: 0.62,
      x: 18 * s * dir,
      y: -14 * s,
      fillLinearGradientStartPoint: { x: 0, y: -80 * s },
      fillLinearGradientEndPoint: { x: 0, y: 50 * s },
      fillLinearGradientColorStops: [
        0,
        hexToRgba('#FFFFFF', 0.75),
        1,
        hexToRgba('#FFFFFF', 0),
      ],
    })
  );

  layer.add(group);
}

function drawHalftoneDotCluster(
  layer: Konva.Layer,
  startX: number,
  startY: number,
  cols: number,
  rows: number,
  gap: number,
  color: string,
  opacity = 0.28
): void {
  const group = new Konva.Group({ listening: false });
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      group.add(
        new Konva.Circle({
          x: startX + c * gap,
          y: startY + r * gap,
          radius: 3.5,
          fill: color,
          opacity,
        })
      );
    }
  }
  layer.add(group);
}

function drawRadialGlowFlare(
  layer: Konva.Layer,
  x: number,
  y: number,
  radius: number,
  color: string,
  opacity = 0.65
): void {
  layer.add(
    new Konva.Circle({
      x,
      y,
      radius,
      fillRadialGradientStartPoint: { x: 0, y: 0 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndPoint: { x: 0, y: 0 },
      fillRadialGradientEndRadius: radius,
      fillRadialGradientColorStops: [
        0,
        hexToRgba(color, 0.95),
        0.4,
        hexToRgba(color, 0.45),
        1,
        hexToRgba(color, 0),
      ],
      opacity,
      listening: false,
    })
  );
}

function drawDiagonalLightBeam(
  layer: Konva.Layer,
  x: number,
  y: number,
  width: number,
  height: number,
  rotation: number,
  color = '#FFFFFF',
  opacity = 0.18
): void {
  layer.add(
    new Konva.Rect({
      x,
      y,
      width,
      height,
      rotation,
      fillLinearGradientStartPoint: { x: 0, y: 0 },
      fillLinearGradientEndPoint: { x: width, y: 0 },
      fillLinearGradientColorStops: [
        0,
        'rgba(255,255,255,0)',
        0.35,
        color,
        0.65,
        color,
        1,
        'rgba(255,255,255,0)',
      ],
      opacity,
      listening: false,
    })
  );
}

function renderFullBleedBaseSlot(
  photoLayer: Konva.Layer,
  width: number,
  height: number,
  helpers: Parameters<ThemePlugin['renderBanner']>[1]['helpers'],
  slotId = 'main_photo',
  placeholderLabel = 'FULL-BLEED PHOTO'
): Konva.Node {
  return helpers.drawPhotoSlot(photoLayer, {
    id: slotId,
    x: 0,
    y: 0,
    width,
    height,
    maskShape: 'rect',
    cornerRadius: 0,
    placeholderLabel,
    fillColor: 'rgba(219, 234, 254, 0.15)',
    strokeColor: 'rgba(255, 255, 255, 0.1)',
  });
}

/**
 * 1) Full-Bleed Cloud Mist
 * 100% full-bleed photo occluded at top & bottom by realistic volumetric clouds,
 * strong opaque seam gradient veils, sunbeams, and subtle corner highlights.
 */
export const posterSkyGlowTheme: ThemePlugin = {
  id: 'poster-sky-glow-01',
  name: 'Full-Bleed Cloud Mist',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#EFF6FF',
  defaultBottomColor: '#2563EB',
  defaultBackdropStyle: 'radial-halo',
  slots: [{ id: 'main_photo', label: 'Foto Penuh (Full-Bleed)', required: true }],
  fields: [{ id: 'note', label: 'Tanggal / Kata Singkat (kosongkan = polos)', default: '21 · 12' }],
  renderBanner(stage, { width, height, texts, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const nodes: Konva.Node[] = [];

    const tone = resolveRomanticTone(seamTop.color, seamBottom.color);

    helpers.drawRomanticBackdrop(photoLayer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.72,
      spotlightY: 0.24,
    });
    nodes.push(renderFullBleedBaseSlot(photoLayer, width, height, helpers, 'main_photo'));

    // Strong opaque-to-transparent edge coverage over the full photo
    drawStrongSeamOverlay(overlayLayer, width, height, seamTop.color, seamBottom.color, {
      topStopRatio: 0.34,
      bottomStartRatio: 0.54,
      topAlpha: 0.96,
      bottomAlpha: 0.99,
    });

    // Diagonal sunbeams + sunlight flare filtering down from top-right
    drawDiagonalLightBeam(overlayLayer, width * 0.2, -160, 260, height * 1.4, 24, '#FFFFFF', 0.22);
    drawRadialGlowFlare(overlayLayer, width * 0.82, height * 0.14, 340, '#FFFFFF', 0.72);

    // Realistic layered clouds tucked over top-left, top-right & billowing across bottom
    drawRealisticCloud(overlayLayer, {
      cx: 130,
      cy: 86,
      scale: 0.95,
      baseColor: '#FFFFFF',
      tintColor: mixHex(seamTop.color, '#93C5FD', 0.45),
      opacity: 0.92,
    });
    drawRealisticCloud(overlayLayer, {
      cx: width - 90,
      cy: 138,
      scale: 0.78,
      baseColor: '#FFFFFF',
      tintColor: mixHex(seamTop.color, '#BFDBFE', 0.5),
      opacity: 0.78,
      flip: true,
    });

    // Rich bottom cloud bank covering the bottom edge of the photo
    drawRealisticCloud(overlayLayer, {
      cx: width * 0.16,
      cy: height - 92,
      scale: 1.45,
      baseColor: mixHex('#FFFFFF', seamBottom.color, 0.15),
      tintColor: mixHex(seamBottom.color, '#93C5FD', 0.35),
      opacity: 0.95,
    });
    drawRealisticCloud(overlayLayer, {
      cx: width * 0.84,
      cy: height - 68,
      scale: 1.55,
      baseColor: mixHex('#FFFFFF', seamBottom.color, 0.18),
      tintColor: seamBottom.color,
      opacity: 0.96,
      flip: true,
    });
    drawRealisticCloud(overlayLayer, {
      cx: width * 0.5,
      cy: height - 12,
      scale: 1.38,
      baseColor: '#FFFFFF',
      tintColor: mixHex(seamBottom.color, '#60A5FA', 0.4),
      opacity: 0.9,
    });

    drawHalftoneDotCluster(
      overlayLayer,
      width - 154,
      62,
      4,
      3,
      18,
      tone.isDark ? '#FFFFFF' : '#2563EB',
      0.34
    );
    drawPixelSprite(overlayLayer, 'sparkle', { x: width - 104, y: 214, pixelSize: 8, rotation: 8 });
    drawPixelSprite(overlayLayer, 'heart', {
      x: 112,
      y: height - 118,
      pixelSize: 9,
      rotation: -8,
    });

    const note = (texts.note ?? '21 · 12').trim();
    if (note) {
      const textLayer = new Konva.Layer({ name: 'text' });
      nodes.push(
        helpers.drawEditorialText(textLayer, {
          id: 'note',
          text: note,
          x: 72,
          y: 72,
          width: 340,
          fontSize: 38,
          fontFamily: '"Space Mono", ui-monospace, monospace',
          fontStyle: 'bold',
          fill: tone.isDark ? '#FFFFFF' : '#1E3A8A',
          align: 'left',
          letterSpacing: 4,
          shadowColor: 'rgba(15, 23, 42, 0.18)',
          shadowBlur: 10,
        })
      );
      konvaStage.add(photoLayer);
      konvaStage.add(overlayLayer);
      konvaStage.add(textLayer);
      return nodes;
    }

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    return nodes;
  },
  renderSlide(stage, { width, height, seamColor, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const topCfg: SeamConfig = seamTop ?? {
      color: '#EFF6FF',
      type: 'smooth-gradient',
      height: 180,
    };
    const bottomCfg: SeamConfig = seamBottom ?? {
      color: seamColor || '#2563EB',
      type: 'smooth-gradient',
      height: 180,
    };

    helpers.drawRomanticBackdrop(photoLayer, width, height, topCfg.color, bottomCfg.color, {
      spotlightX: 0.7,
      spotlightY: 0.3,
    });
    const node = renderFullBleedBaseSlot(photoLayer, width, height, helpers, 'slide_photo', '');

    drawStrongSeamOverlay(overlayLayer, width, height, topCfg.color, bottomCfg.color, {
      topStopRatio: 0.3,
      bottomStartRatio: 0.58,
    });
    drawRealisticCloud(overlayLayer, {
      cx: width * 0.22,
      cy: height - 56,
      scale: 1.35,
      baseColor: '#FFFFFF',
      tintColor: bottomCfg.color,
      opacity: 0.94,
    });
    drawRealisticCloud(overlayLayer, {
      cx: width * 0.82,
      cy: height - 42,
      scale: 1.4,
      baseColor: '#FFFFFF',
      tintColor: bottomCfg.color,
      opacity: 0.92,
      flip: true,
    });
    drawPixelSprite(overlayLayer, 'sparkle', { x: width - 96, y: 120, pixelSize: 7 });

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    return [node];
  },
};

/**
 * 2) Full-Bleed Cobalt Waves
 * 100% full-bleed photo sculpted at edges by sweeping cobalt S-waves, bold gradient shrouds,
 * architectural light arcs, and subtle translucent corner word.
 */
export const posterCobaltAuraTheme: ThemePlugin = {
  id: 'poster-cobalt-aura-01',
  name: 'Full-Bleed Cobalt Wave',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1D5BFF',
  defaultBottomColor: '#0C248A',
  defaultBackdropStyle: 'diagonal-aurora',
  slots: [{ id: 'main_photo', label: 'Foto Penuh (Full-Bleed)', required: true }],
  fields: [{ id: 'bg_word', label: 'Kata Samar (kosongkan = polos)', default: 'US' }],
  renderBanner(stage, { width, height, texts, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const nodes: Konva.Node[] = [];

    const tone = resolveRomanticTone(seamTop.color, seamBottom.color);

    helpers.drawRomanticBackdrop(photoLayer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.5,
      spotlightY: 0.45,
    });
    nodes.push(renderFullBleedBaseSlot(photoLayer, width, height, helpers, 'main_photo'));

    // Strong top-bottom color shroud blending into grid neighbors
    drawStrongSeamOverlay(overlayLayer, width, height, seamTop.color, seamBottom.color, {
      topStopRatio: 0.34,
      bottomStartRatio: 0.58,
      topAlpha: 0.94,
      bottomAlpha: 0.98,
    });

    // Sculptural sweeping S-curve blue wave partially covering bottom + lower sides of the full photo
    overlayLayer.add(
      new Konva.Line({
        points: [
          -40,
          height * 0.78,
          width * 0.28,
          height * 0.89,
          width * 0.68,
          height * 0.72,
          width + 40,
          height * 0.82,
          width + 40,
          height + 40,
          -40,
          height + 40,
        ],
        closed: true,
        tension: 0.45,
        fillLinearGradientStartPoint: { x: 0, y: height * 0.72 },
        fillLinearGradientEndPoint: { x: width, y: height },
        fillLinearGradientColorStops: [
          0,
          hexToRgba(mixHex(seamTop.color, '#93C5FD', 0.35), 0.78),
          0.45,
          hexToRgba(seamBottom.color, 0.95),
          1,
          hexToRgba(seamBottom.color, 1),
        ],
        listening: false,
      })
    );

    // Top-right sweeping translucent curved ribbon overlapping upper edge
    overlayLayer.add(
      new Konva.Line({
        points: [
          width * 0.34,
          -40,
          width + 40,
          -40,
          width + 40,
          height * 0.3,
          width * 0.78,
          height * 0.16,
          width * 0.48,
          height * 0.08,
        ],
        closed: true,
        tension: 0.48,
        fillLinearGradientStartPoint: { x: width, y: 0 },
        fillLinearGradientEndPoint: { x: width * 0.34, y: height * 0.24 },
        fillLinearGradientColorStops: [
          0,
          hexToRgba(seamTop.color, 0.95),
          0.6,
          hexToRgba(mixHex(seamTop.color, '#93C5FD', 0.4), 0.52),
          1,
          hexToRgba(seamTop.color, 0),
        ],
        listening: false,
      })
    );

    // Orbit arc & light beams over the upper/side air
    overlayLayer.add(
      new Konva.Arc({
        x: width * 0.5,
        y: height * 0.52,
        innerRadius: 430,
        outerRadius: 434,
        angle: 115,
        rotation: -135,
        fill: 'rgba(255, 255, 255, 0.32)',
        listening: false,
      })
    );
    drawRadialGlowFlare(overlayLayer, width * 0.16, height * 0.18, 280, '#93C5FD', 0.56);
    drawRadialGlowFlare(overlayLayer, width * 0.86, height * 0.84, 300, '#FFFFFF', 0.42);
    drawDiagonalLightBeam(overlayLayer, -80, height * 0.12, width * 1.3, 180, -24, '#FFFFFF', 0.16);

    drawPixelSprite(overlayLayer, 'star', { x: 108, y: 120, pixelSize: 9, rotation: -12 });
    drawPixelSprite(overlayLayer, 'heart', {
      x: width - 118,
      y: height - 114,
      pixelSize: 9,
      rotation: 8,
    });

    const bgWord = (texts.bg_word ?? 'US').trim();
    if (bgWord) {
      const textLayer = new Konva.Layer({ name: 'text' });
      nodes.push(
        helpers.drawEditorialText(textLayer, {
          id: 'bg_word',
          text: bgWord,
          x: 64,
          y: height - 210,
          width: width - 128,
          fontSize: bgWord.length <= 4 ? 148 : 88,
          fontFamily: '"Playfair Display", Georgia, serif',
          fontStyle: 'bold',
          fill: tone.isDark ? 'rgba(255, 255, 255, 0.88)' : 'rgba(15, 23, 42, 0.85)',
          align: 'left',
          letterSpacing: 8,
          shadowColor: 'rgba(12, 36, 138, 0.35)',
          shadowBlur: 14,
        })
      );
      konvaStage.add(photoLayer);
      konvaStage.add(overlayLayer);
      konvaStage.add(textLayer);
      return nodes;
    }

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    return nodes;
  },
  renderSlide(stage, { width, height, seamColor, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const topCfg: SeamConfig = seamTop ?? {
      color: seamColor || '#1D5BFF',
      type: 'smooth-gradient',
      height: 180,
    };
    const bottomCfg: SeamConfig = seamBottom ?? {
      color: '#0C248A',
      type: 'smooth-gradient',
      height: 180,
    };

    helpers.drawRomanticBackdrop(photoLayer, width, height, topCfg.color, bottomCfg.color, {
      spotlightX: 0.5,
      spotlightY: 0.48,
    });
    const node = renderFullBleedBaseSlot(photoLayer, width, height, helpers, 'slide_photo', '');

    drawStrongSeamOverlay(overlayLayer, width, height, topCfg.color, bottomCfg.color, {
      topStopRatio: 0.28,
      bottomStartRatio: 0.62,
    });
    overlayLayer.add(
      new Konva.Line({
        points: [
          -40,
          height * 0.82,
          width * 0.35,
          height * 0.9,
          width * 0.72,
          height * 0.78,
          width + 40,
          height * 0.86,
          width + 40,
          height + 40,
          -40,
          height + 40,
        ],
        closed: true,
        tension: 0.44,
        fill: bottomCfg.color,
        opacity: 0.92,
        listening: false,
      })
    );
    drawDiagonalLightBeam(overlayLayer, -80, height * 0.14, width * 1.2, 160, -24, '#FFFFFF', 0.14);
    drawPixelSprite(overlayLayer, 'star', { x: 96, y: 112, pixelSize: 8 });

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    return [node];
  },
};

/**
 * 3) Full-Bleed Soft Veil & Shapes
 * 100% full-bleed photo framed/covered by soft asymmetrical clouds, sweeping translucent wave shapes,
 * glowing bokeh orbs, and hairline editorial accents — zero rigid box frame!
 */
export const posterPureFloatTheme: ThemePlugin = {
  id: 'poster-pure-float-01',
  name: 'Full-Bleed Ice Veil & Clouds',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#DBEAFE',
  defaultBottomColor: '#3B82F6',
  defaultBackdropStyle: 'mesh-dreamy',
  slots: [{ id: 'main_photo', label: 'Foto Penuh (Full-Bleed)', required: true }],
  fields: [{ id: 'caption', label: 'Catatan Mini (kosongkan = tanpa teks)', default: '' }],
  renderBanner(stage, { width, height, texts, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const nodes: Konva.Node[] = [];

    helpers.drawRomanticBackdrop(photoLayer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.5,
      spotlightY: 0.42,
    });
    nodes.push(renderFullBleedBaseSlot(photoLayer, width, height, helpers, 'main_photo'));

    // Strong edge veil blending smoothly top & bottom
    drawStrongSeamOverlay(overlayLayer, width, height, seamTop.color, seamBottom.color, {
      topStopRatio: 0.3,
      bottomStartRatio: 0.62,
      topAlpha: 0.94,
      bottomAlpha: 0.96,
    });

    // Organic curved ice-white & sky-blue wave shapes hugging top-left & bottom-right corners OVER photo
    overlayLayer.add(
      new Konva.Line({
        points: [
          -40,
          -40,
          width * 0.62,
          -40,
          width * 0.42,
          height * 0.11,
          width * 0.16,
          height * 0.18,
          -40,
          height * 0.3,
        ],
        closed: true,
        tension: 0.5,
        fillLinearGradientStartPoint: { x: 0, y: 0 },
        fillLinearGradientEndPoint: { x: width * 0.5, y: height * 0.25 },
        fillLinearGradientColorStops: [
          0,
          hexToRgba('#FFFFFF', 0.92),
          0.6,
          hexToRgba(seamTop.color, 0.58),
          1,
          hexToRgba(seamTop.color, 0),
        ],
        listening: false,
      })
    );

    overlayLayer.add(
      new Konva.Line({
        points: [
          width * 0.18,
          height + 40,
          width * 0.58,
          height * 0.86,
          width * 0.84,
          height * 0.74,
          width + 40,
          height * 0.66,
          width + 40,
          height + 40,
        ],
        closed: true,
        tension: 0.5,
        fillLinearGradientStartPoint: { x: width, y: height },
        fillLinearGradientEndPoint: { x: width * 0.3, y: height * 0.7 },
        fillLinearGradientColorStops: [
          0,
          hexToRgba(seamBottom.color, 0.98),
          0.55,
          hexToRgba(mixHex(seamBottom.color, '#93C5FD', 0.4), 0.62),
          1,
          hexToRgba(seamBottom.color, 0),
        ],
        listening: false,
      })
    );

    // Drifting realistic clouds + glossy light bokeh bubbles over corners
    drawRealisticCloud(overlayLayer, {
      cx: width - 132,
      cy: height - 96,
      scale: 1.25,
      baseColor: '#FFFFFF',
      tintColor: seamBottom.color,
      opacity: 0.92,
      flip: true,
    });
    drawRealisticCloud(overlayLayer, {
      cx: 158,
      cy: 98,
      scale: 0.86,
      baseColor: '#FFFFFF',
      tintColor: seamTop.color,
      opacity: 0.85,
    });

    // Subtle glass orb rings & glowing flares
    overlayLayer.add(
      new Konva.Circle({
        x: width - 122,
        y: 162,
        radius: 68,
        fill: 'rgba(255, 255, 255, 0.18)',
        stroke: 'rgba(255, 255, 255, 0.55)',
        strokeWidth: 2,
      })
    );
    drawRadialGlowFlare(overlayLayer, width * 0.24, height * 0.78, 280, '#BAE6FD', 0.52);

    drawPixelSprite(overlayLayer, 'bow', { x: 108, y: 112, pixelSize: 8, rotation: -12 });
    drawPixelSprite(overlayLayer, 'cloud', {
      x: 138,
      y: height - 110,
      pixelSize: 9,
      rotation: 4,
    });
    drawPixelSprite(overlayLayer, 'sparkle', {
      x: width - 118,
      y: 152,
      pixelSize: 8,
      rotation: 8,
    });

    const caption = (texts.caption ?? '').trim();
    if (caption) {
      const textLayer = new Konva.Layer({ name: 'text' });
      nodes.push(
        helpers.drawEditorialText(textLayer, {
          id: 'caption',
          text: caption,
          x: 100,
          y: height - 124,
          width: width - 200,
          fontSize: 44,
          fontFamily: '"Caveat", cursive, Georgia, serif',
          fill: '#FFFFFF',
          align: 'center',
          shadowColor: 'rgba(15, 23, 42, 0.45)',
          shadowBlur: 14,
        })
      );
      konvaStage.add(photoLayer);
      konvaStage.add(overlayLayer);
      konvaStage.add(textLayer);
      return nodes;
    }

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    return nodes;
  },
  renderSlide(stage, { width, height, seamColor, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const topCfg: SeamConfig = seamTop ?? {
      color: '#DBEAFE',
      type: 'smooth-gradient',
      height: 180,
    };
    const bottomCfg: SeamConfig = seamBottom ?? {
      color: seamColor || '#3B82F6',
      type: 'smooth-gradient',
      height: 180,
    };

    helpers.drawRomanticBackdrop(photoLayer, width, height, topCfg.color, bottomCfg.color, {
      spotlightX: 0.5,
      spotlightY: 0.45,
    });
    const node = renderFullBleedBaseSlot(photoLayer, width, height, helpers, 'slide_photo', '');

    drawStrongSeamOverlay(overlayLayer, width, height, topCfg.color, bottomCfg.color, {
      topStopRatio: 0.28,
      bottomStartRatio: 0.62,
    });
    drawRealisticCloud(overlayLayer, {
      cx: width - 110,
      cy: height - 74,
      scale: 1.2,
      baseColor: '#FFFFFF',
      tintColor: bottomCfg.color,
      opacity: 0.9,
      flip: true,
    });
    drawPixelSprite(overlayLayer, 'cloud', { x: 118, y: height - 104, pixelSize: 8 });

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    return [node];
  },
};
