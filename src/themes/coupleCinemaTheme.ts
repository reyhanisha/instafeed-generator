import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';
import { drawRomanticPolaroid } from '../engine/romanticProps';
import {
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from '../engine/pixelArtProps';

export const coupleCinemaTheme: ThemePlugin = {
  id: 'couple-cinema-01',
  name: 'Azure Cinema Frame',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#0F2557',
  defaultBottomColor: '#2563EB',
  slots: [
    { id: 'hero_photo', label: 'Foto Utama', required: true },
    { id: 'corner_moment', label: 'Foto Momen Kecil', required: false },
  ],
  fields: [],
  renderBanner(stage, { width, height, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const layer = new Konva.Layer();
    const nodes: Konva.Node[] = [];
    const { isDark, accentColor } = helpers.drawRomanticBackdrop(
      layer,
      width,
      height,
      seamTop.color,
      seamBottom.color,
      {
        spotlightX: 0.5,
        spotlightY: 0.42,
      }
    );

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: isDark ? '#60A5FA' : '#1D4ED8',
      secondaryColor: '#FFFFFF',
      inset: 44,
      pixelSize: 7,
    });

    // Subtle cinema viewfinder frame in pixel-clean crisp lines
    layer.add(
      new Konva.Rect({
        x: 92,
        y: 120,
        width: width - 184,
        height: 856,
        cornerRadius: 24,
        stroke: isDark ? 'rgba(191, 219, 254, 0.35)' : 'rgba(30, 58, 138, 0.25)',
        strokeWidth: 3,
        listening: false,
      })
    );

    // Main hero photo
    const heroNode = helpers.drawPhotoSlot(layer, {
      id: 'hero_photo',
      x: 118,
      y: 148,
      width: width - 236,
      height: 800,
      maskShape: 'rect',
      cornerRadius: 18,
      placeholderLabel: '',
    });
    nodes.push(heroNode);

    // Top pixel washi strip & cute pixel camera + sparkles
    drawPixelWashiStrip(layer, {
      x: width / 2,
      y: 128,
      cols: 20,
      rows: 3,
      pixelSize: 8,
      rotation: -1.5,
      colorA: '#60A5FA',
      colorB: '#EFF6FF',
    });

    drawPixelSprite(layer, 'camera', {
      x: 158,
      y: 112,
      pixelSize: 8,
      rotation: -8,
    });

    drawPixelSprite(layer, 'sparkle', {
      x: width - 148,
      y: 156,
      pixelSize: 7,
      rotation: 6,
    });

    // Secondary polaroid tucked bottom-right
    const cornerPolaroid = drawRomanticPolaroid(layer, helpers, {
      slotId: 'corner_moment',
      x: width - 360,
      y: 840,
      width: 280,
      height: 332,
      rotation: 6,
      tapeColor: accentColor,
      placeholderLabel: '',
    });
    nodes.push(cornerPolaroid);

    // Pixel hearts & cloud around bottom area
    drawPixelSprite(layer, 'cloud', {
      x: 208,
      y: 1105,
      pixelSize: 10,
      rotation: -2,
    });

    drawPixelSprite(layer, 'heart', {
      x: 342,
      y: 1138,
      pixelSize: 8,
      rotation: -10,
    });

    drawPixelSprite(layer, 'heart', {
      x: 432,
      y: 1098,
      pixelSize: 6,
      rotation: 12,
    });

    drawPixelSprite(layer, 'sparkle', {
      x: width - 134,
      y: 1170,
      pixelSize: 8,
      rotation: -5,
    });

    konvaStage.add(layer);
    layer.draw();
    return nodes;
  },
  renderSlide(stage, { width, height, seamColor, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const layer = new Konva.Layer();
    helpers.drawRomanticBackdrop(
      layer,
      width,
      height,
      seamTop?.color ?? seamColor,
      seamBottom?.color ?? '#2563EB',
      {
        spotlightX: 0.5,
        spotlightY: 0.48,
      }
    );

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#93C5FD',
      secondaryColor: '#FFFFFF',
      inset: 38,
      pixelSize: 6,
    });

    const node = helpers.drawPhotoSlot(layer, {
      id: 'slide_photo',
      x: 84,
      y: 120,
      width: width - 168,
      height: height - 240,
      maskShape: 'rect',
      cornerRadius: 22,
      placeholderLabel: '',
    });

    drawPixelSprite(layer, 'heart', { x: 126, y: 116, pixelSize: 7, rotation: -8 });
    drawPixelSprite(layer, 'sparkle', { x: width - 122, y: height - 118, pixelSize: 7, rotation: 8 });

    konvaStage.add(layer);
    layer.draw();
    return [node];
  },
};
