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
      seamBottom?.color ?? '#93C5FD',
      {
        spotlightX: 0.5,
        spotlightY: 0.45,
      }
    );

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#FFFFFF',
      secondaryColor: '#60A5FA',
      inset: 42,
      pixelSize: 7,
    });

    // White Photobooth single-pose card matching cover Life4Cut strip
    const cardX = 154;
    const cardY = 136;
    const cardW = width - 308;
    const cardH = height - 282;
    const rotation = -1.2;
    const pad = 28;
    const footerH = 88;

    const card = new Konva.Group({
      x: cardX,
      y: cardY,
      rotation,
      listening: false,
    });
    card.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width: cardW,
        height: cardH,
        cornerRadius: 18,
        fill: '#F8FAFC',
        shadowColor: 'rgba(28, 38, 66, 0.14)',
        shadowBlur: 28,
        shadowOffsetY: 12,
      })
    );
    card.add(
      new Konva.Text({
        x: pad,
        y: cardH - 60,
        width: cardW - pad * 2,
        text: '♡   ✦   ♡',
        fontSize: 34,
        fontFamily: '"Caveat", cursive, Georgia, serif',
        fill: '#475569',
        align: 'center',
      })
    );
    layer.add(card);

    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const worldX = cardX + pad * cos - pad * sin;
    const worldY = cardY + pad * sin + pad * cos;

    const node = helpers.drawPhotoSlot(layer, {
      id: 'slide_photo',
      x: worldX,
      y: worldY,
      width: cardW - pad * 2,
      height: cardH - pad - footerH,
      cornerRadius: 12,
      rotation,
      placeholderLabel: '',
      fillColor: '#EFF4FA',
      strokeColor: '#CBD5E1',
    });

    drawPixelWashiStrip(layer, {
      x: width / 2,
      y: 134,
      cols: 16,
      rows: 3,
      pixelSize: 8,
      rotation,
      colorA: '#3B82F6',
      colorB: '#DBEAFE',
    });

    drawPixelSprite(layer, 'cloud', { x: 108, y: 248, pixelSize: 8, rotation: -6 });
    drawPixelSprite(layer, 'camera', { x: width - 106, y: 274, pixelSize: 8, rotation: 8 });
    drawPixelSprite(layer, 'heart', { x: 104, y: 560, pixelSize: 8, rotation: -12 });
    drawPixelSprite(layer, 'star', { x: width - 102, y: 610, pixelSize: 8, rotation: 10 });
    drawPixelSprite(layer, 'flower', { x: 110, y: 900, pixelSize: 8, rotation: 6 });
    drawPixelSprite(layer, 'bow', { x: width - 106, y: 930, pixelSize: 8, rotation: -8 });
    drawPixelSprite(layer, 'sparkle', { x: 144, y: height - 110, pixelSize: 8, rotation: 5 });
    drawPixelSprite(layer, 'heart', { x: width - 140, y: height - 110, pixelSize: 8, rotation: 10 });

    konvaStage.add(layer);
    layer.draw();
    return [node];
  },
};
