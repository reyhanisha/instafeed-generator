import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';
import { drawLife4CutStrip } from '../engine/happyProps';
import {
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from '../engine/pixelArtProps';

export const couplePhotoboothTheme: ThemePlugin = {
  id: 'couple-photobooth-01',
  name: 'Blueberry Photobooth Strip',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#2563EB',
  defaultBottomColor: '#93C5FD',
  slots: [
    { id: 'cut_1', label: 'Pose 1', required: true },
    { id: 'cut_2', label: 'Pose 2', required: true },
    { id: 'cut_3', label: 'Pose 3', required: true },
  ],
  fields: [],
  renderBanner(stage, { width, height, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const layer = new Konva.Layer();
    const nodes: Konva.Node[] = [];
    helpers.drawRomanticBackdrop(layer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.5,
      spotlightY: 0.45,
    });

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#FFFFFF',
      secondaryColor: '#60A5FA',
      inset: 42,
      pixelSize: 7,
    });

    const stripNodes = drawLife4CutStrip(layer, helpers, {
      slotIds: ['cut_1', 'cut_2', 'cut_3'],
      x: 245,
      y: 118,
      width: 590,
      height: 1110,
      rotation: -1.2,
      stripColor: '#F8FAFC',
      footerLabel: '♡   ✦   ♡',
      tapeColor: '#60A5FA',
    });
    nodes.push(...stripNodes);

    // Pixel washi & playful pixel-art charms flanking the strip
    drawPixelWashiStrip(layer, {
      x: 540,
      y: 116,
      cols: 16,
      rows: 3,
      pixelSize: 8,
      rotation: -1.2,
      colorA: '#3B82F6',
      colorB: '#DBEAFE',
    });

    drawPixelSprite(layer, 'cloud', { x: 146, y: 240, pixelSize: 9, rotation: -6 });
    drawPixelSprite(layer, 'camera', { x: 928, y: 266, pixelSize: 9, rotation: 8 });
    drawPixelSprite(layer, 'heart', { x: 132, y: 520, pixelSize: 9, rotation: -12 });
    drawPixelSprite(layer, 'star', { x: 936, y: 590, pixelSize: 9, rotation: 10 });
    drawPixelSprite(layer, 'flower', { x: 142, y: 840, pixelSize: 9, rotation: 6 });
    drawPixelSprite(layer, 'bow', { x: 922, y: 920, pixelSize: 9, rotation: -8 });
    drawPixelSprite(layer, 'sparkle', { x: 158, y: 1110, pixelSize: 8, rotation: 5 });
    drawPixelSprite(layer, 'heart', { x: 910, y: 1120, pixelSize: 8, rotation: 10 });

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
      seamBottom?.color ?? '#93C5FD'
    );

    const node = helpers.drawPhotoSlot(layer, {
      id: 'slide_photo',
      x: 96,
      y: 140,
      width: width - 192,
      height: height - 280,
      maskShape: 'pill',
      placeholderLabel: '',
    });

    drawPixelSprite(layer, 'camera', { x: 162, y: 142, pixelSize: 8, rotation: -6 });
    drawPixelSprite(layer, 'star', { x: width - 154, y: height - 144, pixelSize: 8, rotation: 8 });

    konvaStage.add(layer);
    layer.draw();
    return [node];
  },
};
