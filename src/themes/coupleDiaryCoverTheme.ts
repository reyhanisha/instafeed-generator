import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';
import {
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from '../engine/pixelArtProps';

export const coupleDiaryCoverTheme: ThemePlugin = {
  id: 'couple-diary-01',
  name: 'Ice Blue Diary Collage',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#BFDBFE',
  defaultBottomColor: '#3B82F6',
  slots: [
    { id: 'hero_photo', label: 'Foto Utama', required: true },
    { id: 'detail_left', label: 'Foto Kecil Kiri', required: false },
    { id: 'detail_right', label: 'Foto Kecil Kanan', required: false },
  ],
  fields: [],
  renderBanner(stage, { width, height, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const layer = new Konva.Layer();
    const nodes: Konva.Node[] = [];
    helpers.drawRomanticBackdrop(layer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.5,
      spotlightY: 0.36,
    });

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#1D4ED8',
      secondaryColor: '#FFFFFF',
      inset: 40,
      pixelSize: 6,
    });

    // Top main scalloped/wave photo
    const heroNode = helpers.drawPhotoSlot(layer, {
      id: 'hero_photo',
      x: 112,
      y: 126,
      width: width - 224,
      height: 676,
      maskShape: 'scallop',
      placeholderLabel: '',
    });
    nodes.push(heroNode);

    // Bottom left small photo
    const leftNode = helpers.drawPhotoSlot(layer, {
      id: 'detail_left',
      x: 114,
      y: 842,
      width: 402,
      height: 368,
      maskShape: 'torn',
      rotation: -3,
      placeholderLabel: '',
    });
    nodes.push(leftNode);

    // Bottom right small photo
    const rightNode = helpers.drawPhotoSlot(layer, {
      id: 'detail_right',
      x: 564,
      y: 842,
      width: 402,
      height: 368,
      maskShape: 'wave',
      rotation: 3,
      placeholderLabel: '',
    });
    nodes.push(rightNode);

    // Cute pixel washi tape & pixel-art charms
    drawPixelWashiStrip(layer, {
      x: 315,
      y: 836,
      cols: 12,
      rows: 3,
      pixelSize: 7,
      rotation: -4,
      colorA: '#3B82F6',
      colorB: '#FFFFFF',
    });

    drawPixelWashiStrip(layer, {
      x: 765,
      y: 836,
      cols: 12,
      rows: 3,
      pixelSize: 7,
      rotation: 4,
      colorA: '#3B82F6',
      colorB: '#FFFFFF',
    });

    drawPixelSprite(layer, 'bow', { x: width / 2, y: 112, pixelSize: 9, rotation: 0 });
    drawPixelSprite(layer, 'flower', { x: 148, y: 164, pixelSize: 8, rotation: -10 });
    drawPixelSprite(layer, 'sparkle', { x: width - 148, y: 164, pixelSize: 8, rotation: 10 });
    drawPixelSprite(layer, 'heart', { x: width / 2, y: 1018, pixelSize: 10, rotation: 0 });
    drawPixelSprite(layer, 'cloud', { x: 184, y: 1246, pixelSize: 9, rotation: -2 });
    drawPixelSprite(layer, 'star', { x: width - 180, y: 1244, pixelSize: 8, rotation: 8 });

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
        spotlightY: 0.36,
      }
    );

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#1D4ED8',
      secondaryColor: '#FFFFFF',
      inset: 40,
      pixelSize: 6,
    });

    const node = helpers.drawPhotoSlot(layer, {
      id: 'slide_photo',
      x: 108,
      y: 144,
      width: width - 216,
      height: height - 344,
      maskShape: 'scallop',
      placeholderLabel: '',
    });

    drawPixelWashiStrip(layer, {
      x: 315,
      y: height - 196,
      cols: 12,
      rows: 3,
      pixelSize: 7,
      rotation: -4,
      colorA: '#3B82F6',
      colorB: '#FFFFFF',
    });

    drawPixelWashiStrip(layer, {
      x: width - 315,
      y: height - 196,
      cols: 12,
      rows: 3,
      pixelSize: 7,
      rotation: 4,
      colorA: '#3B82F6',
      colorB: '#FFFFFF',
    });

    drawPixelSprite(layer, 'bow', { x: width / 2, y: 122, pixelSize: 9, rotation: 0 });
    drawPixelSprite(layer, 'flower', { x: 148, y: 172, pixelSize: 8, rotation: -10 });
    drawPixelSprite(layer, 'sparkle', { x: width - 148, y: 172, pixelSize: 8, rotation: 10 });
    drawPixelSprite(layer, 'heart', { x: width / 2, y: height - 118, pixelSize: 10, rotation: 0 });
    drawPixelSprite(layer, 'cloud', { x: 184, y: height - 110, pixelSize: 9, rotation: -2 });
    drawPixelSprite(layer, 'star', { x: width - 180, y: height - 112, pixelSize: 8, rotation: 8 });

    konvaStage.add(layer);
    layer.draw();
    return [node];
  },
};
