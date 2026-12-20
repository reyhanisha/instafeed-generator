import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';
import { drawRomanticPolaroid } from '../engine/romanticProps';
import {
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from '../engine/pixelArtProps';

export const couplePolaroidDateTheme: ThemePlugin = {
  id: 'couple-polaroid-01',
  name: 'Cerulean Dual Polaroid',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1E40AF',
  defaultBottomColor: '#60A5FA',
  slots: [
    { id: 'photo_left', label: 'Foto Polaroid 1', required: true },
    { id: 'photo_right', label: 'Foto Polaroid 2', required: true },
  ],
  fields: [],
  renderBanner(stage, { width, height, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const layer = new Konva.Layer();
    const nodes: Konva.Node[] = [];
    const { accentColor } = helpers.drawRomanticBackdrop(
      layer,
      width,
      height,
      seamTop.color,
      seamBottom.color,
      {
        spotlightX: 0.5,
        spotlightY: 0.5,
      }
    );

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#BFDBFE',
      secondaryColor: '#FFFFFF',
      inset: 42,
      pixelSize: 7,
    });

    // Two playful tilted polaroids (zero text on chin)
    const p1 = drawRomanticPolaroid(layer, helpers, {
      slotId: 'photo_left',
      x: 92,
      y: 168,
      width: 530,
      height: 642,
      rotation: -5,
      tapeColor: accentColor,
      placeholderLabel: '',
    });
    nodes.push(p1);

    const p2 = drawRomanticPolaroid(layer, helpers, {
      slotId: 'photo_right',
      x: 454,
      y: 446,
      width: 530,
      height: 642,
      rotation: 5,
      tapeColor: '#93C5FD',
      placeholderLabel: '',
    });
    nodes.push(p2);

    // Pixel checkered washi strips & cute sprites
    drawPixelWashiStrip(layer, {
      x: 344,
      y: 158,
      cols: 14,
      rows: 3,
      pixelSize: 7,
      rotation: -6,
      colorA: '#60A5FA',
      colorB: '#FFFFFF',
    });

    drawPixelWashiStrip(layer, {
      x: 734,
      y: 440,
      cols: 14,
      rows: 3,
      pixelSize: 7,
      rotation: 6,
      colorA: '#3B82F6',
      colorB: '#EFF6FF',
    });

    drawPixelSprite(layer, 'cloud', { x: 836, y: 204, pixelSize: 10, rotation: 4 });
    drawPixelSprite(layer, 'sparkle', { x: 750, y: 290, pixelSize: 8, rotation: -6 });
    drawPixelSprite(layer, 'heart', { x: 208, y: 946, pixelSize: 10, rotation: -8 });
    drawPixelSprite(layer, 'star', { x: 320, y: 1024, pixelSize: 8, rotation: 10 });
    drawPixelSprite(layer, 'flower', { x: 184, y: 1120, pixelSize: 8, rotation: -12 });
    drawPixelSprite(layer, 'bow', { x: 896, y: 1148, pixelSize: 8, rotation: 8 });

    konvaStage.add(layer);
    layer.draw();
    return nodes;
  },
  renderSlide(stage, { width, height, seamColor, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const layer = new Konva.Layer();
    const { accentColor } = helpers.drawRomanticBackdrop(
      layer,
      width,
      height,
      seamTop?.color ?? seamColor,
      seamBottom?.color ?? '#60A5FA',
      {
        spotlightX: 0.5,
        spotlightY: 0.5,
      }
    );

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#BFDBFE',
      secondaryColor: '#FFFFFF',
      inset: 42,
      pixelSize: 7,
    });

    const p = drawRomanticPolaroid(layer, helpers, {
      slotId: 'slide_photo',
      x: 136,
      y: 170,
      width: width - 272,
      height: height - 356,
      rotation: -2.5,
      tapeColor: accentColor,
      placeholderLabel: '',
    });

    drawPixelWashiStrip(layer, {
      x: width / 2 - 12,
      y: 162,
      cols: 16,
      rows: 3,
      pixelSize: 7,
      rotation: -3.5,
      colorA: '#60A5FA',
      colorB: '#FFFFFF',
    });

    drawPixelSprite(layer, 'cloud', { x: width - 146, y: 196, pixelSize: 9, rotation: 4 });
    drawPixelSprite(layer, 'sparkle', { x: 150, y: 210, pixelSize: 8, rotation: -6 });
    drawPixelSprite(layer, 'heart', { x: 188, y: height - 116, pixelSize: 10, rotation: -8 });
    drawPixelSprite(layer, 'star', { x: 344, y: height - 104, pixelSize: 8, rotation: 10 });
    drawPixelSprite(layer, 'flower', { x: width - 320, y: height - 114, pixelSize: 8, rotation: -12 });
    drawPixelSprite(layer, 'bow', { x: width - 172, y: height - 112, pixelSize: 8, rotation: 8 });

    konvaStage.add(layer);
    layer.draw();
    return [p];
  },
};
