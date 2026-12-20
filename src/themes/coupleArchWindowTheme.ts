import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';
import {
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from '../engine/pixelArtProps';

export const coupleArchWindowTheme: ThemePlugin = {
  id: 'couple-arch-01',
  name: 'Cobalt Arch Window',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1E3A8A',
  defaultBottomColor: '#3B82F6',
  slots: [
    { id: 'arch_photo', label: 'Foto Utama Arch', required: true },
  ],
  fields: [],
  renderBanner(stage, { width, height, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const layer = new Konva.Layer();
    const nodes: Konva.Node[] = [];
    helpers.drawRomanticBackdrop(layer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.5,
      spotlightY: 0.44,
    });

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#93C5FD',
      secondaryColor: '#FFFFFF',
      inset: 44,
      pixelSize: 7,
    });

    // Subtle glowing arch border behind the photo
    layer.add(
      new Konva.Rect({
        x: 120,
        y: 132,
        width: width - 240,
        height: 1054,
        cornerRadius: [420, 420, 36, 36],
        stroke: 'rgba(219, 234, 254, 0.55)',
        strokeWidth: 4,
        listening: false,
      })
    );

    const archNode = helpers.drawPhotoSlot(layer, {
      id: 'arch_photo',
      x: 146,
      y: 158,
      width: width - 292,
      height: 1002,
      maskShape: 'arch',
      placeholderLabel: '',
    });
    nodes.push(archNode);

    // Cute pixel clouds, hearts, stars & washi tape framing the arch
    drawPixelSprite(layer, 'cloud', { x: 204, y: 206, pixelSize: 11, rotation: -4 });
    drawPixelSprite(layer, 'cloud', { x: width - 196, y: 256, pixelSize: 9, rotation: 5 });
    drawPixelSprite(layer, 'sparkle', { x: width / 2, y: 98, pixelSize: 8, rotation: 0 });

    drawPixelWashiStrip(layer, {
      x: 208,
      y: 1152,
      cols: 14,
      rows: 3,
      pixelSize: 7,
      rotation: 4,
      colorA: '#60A5FA',
      colorB: '#FFFFFF',
    });

    drawPixelWashiStrip(layer, {
      x: width - 208,
      y: 1152,
      cols: 14,
      rows: 3,
      pixelSize: 7,
      rotation: -4,
      colorA: '#60A5FA',
      colorB: '#FFFFFF',
    });

    drawPixelSprite(layer, 'heart', { x: width / 2 - 48, y: 1216, pixelSize: 8, rotation: -6 });
    drawPixelSprite(layer, 'star', { x: width / 2 + 48, y: 1216, pixelSize: 8, rotation: 6 });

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
      seamBottom?.color ?? '#3B82F6',
      {
        spotlightX: 0.5,
        spotlightY: 0.44,
      }
    );

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#93C5FD',
      secondaryColor: '#FFFFFF',
      inset: 44,
      pixelSize: 7,
    });

    // Subtle glowing arch border behind the photo matching cover banner
    layer.add(
      new Konva.Rect({
        x: 118,
        y: 132,
        width: width - 236,
        height: height - 294,
        cornerRadius: [420, 420, 36, 36],
        stroke: 'rgba(219, 234, 254, 0.55)',
        strokeWidth: 4,
        listening: false,
      })
    );

    const node = helpers.drawPhotoSlot(layer, {
      id: 'slide_photo',
      x: 144,
      y: 158,
      width: width - 288,
      height: height - 346,
      maskShape: 'arch',
      placeholderLabel: '',
    });

    drawPixelSprite(layer, 'cloud', { x: 204, y: 206, pixelSize: 11, rotation: -4 });
    drawPixelSprite(layer, 'cloud', { x: width - 196, y: 256, pixelSize: 9, rotation: 5 });
    drawPixelSprite(layer, 'sparkle', { x: width / 2, y: 98, pixelSize: 8, rotation: 0 });

    drawPixelWashiStrip(layer, {
      x: 208,
      y: height - 166,
      cols: 14,
      rows: 3,
      pixelSize: 7,
      rotation: 4,
      colorA: '#60A5FA',
      colorB: '#FFFFFF',
    });

    drawPixelWashiStrip(layer, {
      x: width - 208,
      y: height - 166,
      cols: 14,
      rows: 3,
      pixelSize: 7,
      rotation: -4,
      colorA: '#60A5FA',
      colorB: '#FFFFFF',
    });

    drawPixelSprite(layer, 'heart', { x: width / 2 - 48, y: height - 102, pixelSize: 8, rotation: -6 });
    drawPixelSprite(layer, 'star', { x: width / 2 + 48, y: height - 102, pixelSize: 8, rotation: 6 });

    konvaStage.add(layer);
    layer.draw();
    return [node];
  },
};
