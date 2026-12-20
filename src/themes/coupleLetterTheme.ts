import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';
import { drawModernNoteCard } from '../engine/romanticProps';
import {
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from '../engine/pixelArtProps';

export const coupleLetterTheme: ThemePlugin = {
  id: 'couple-letter-01',
  name: 'Sky Note & Stamps',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#DBEAFE',
  defaultBottomColor: '#60A5FA',
  slots: [
    { id: 'main_photo', label: 'Foto Utama', required: true },
    { id: 'stamp_photo', label: 'Foto Prangko', required: false },
  ],
  fields: [],
  renderBanner(stage, { width, height, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const layer = new Konva.Layer();
    const nodes: Konva.Node[] = [];

    helpers.drawRomanticBackdrop(layer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.45,
      spotlightY: 0.35,
    });

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#1D4ED8',
      secondaryColor: '#FFFFFF',
      inset: 40,
      pixelSize: 6,
    });

    // Soft modern stationery card behind the photo
    drawModernNoteCard(layer, 108, 128, 720, 880, -2);

    // Main photo in soft arch frame
    const mainNode = helpers.drawPhotoSlot(layer, {
      id: 'main_photo',
      x: 142,
      y: 162,
      width: 652,
      height: 810,
      maskShape: 'arch',
      placeholderLabel: '',
    });
    nodes.push(mainNode);

    // Stamp photo on top right
    const stampNode = helpers.drawPhotoSlot(layer, {
      id: 'stamp_photo',
      x: 742,
      y: 164,
      width: 244,
      height: 296,
      maskShape: 'stamp',
      rotation: 7,
      placeholderLabel: '',
    });
    nodes.push(stampNode);

    // Cute pixel washi tape holding the stationery
    drawPixelWashiStrip(layer, {
      x: 468,
      y: 132,
      cols: 18,
      rows: 3,
      pixelSize: 8,
      rotation: -2,
      colorA: '#3B82F6',
      colorB: '#FFFFFF',
    });

    // Cute pixel-art envelope, hearts, bow, and clouds (zero words)
    drawPixelSprite(layer, 'envelope', {
      x: 868,
      y: 564,
      pixelSize: 10,
      rotation: -6,
    });

    drawPixelSprite(layer, 'bow', {
      x: 866,
      y: 148,
      pixelSize: 7,
      rotation: 8,
    });

    drawPixelSprite(layer, 'cloud', {
      x: 204,
      y: 1126,
      pixelSize: 11,
      rotation: -3,
    });

    drawPixelSprite(layer, 'heart', {
      x: 520,
      y: 1140,
      pixelSize: 9,
      rotation: 5,
    });

    drawPixelSprite(layer, 'flower', {
      x: 720,
      y: 1120,
      pixelSize: 9,
      rotation: -8,
    });

    drawPixelSprite(layer, 'sparkle', {
      x: 882,
      y: 1110,
      pixelSize: 8,
      rotation: 12,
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
      seamBottom?.color ?? '#60A5FA',
      {
        spotlightX: 0.45,
        spotlightY: 0.35,
      }
    );

    drawPixelCornerAccents(layer, width, height, {
      primaryColor: '#1D4ED8',
      secondaryColor: '#FFFFFF',
      inset: 40,
      pixelSize: 6,
    });

    drawModernNoteCard(layer, 84, 132, width - 168, height - 300, -1.5);

    const node = helpers.drawPhotoSlot(layer, {
      id: 'slide_photo',
      x: 118,
      y: 166,
      width: width - 236,
      height: height - 368,
      maskShape: 'arch',
      placeholderLabel: '',
    });

    drawPixelWashiStrip(layer, {
      x: width / 2,
      y: 136,
      cols: 18,
      rows: 3,
      pixelSize: 8,
      rotation: -1.5,
      colorA: '#3B82F6',
      colorB: '#FFFFFF',
    });

    drawPixelSprite(layer, 'bow', { x: width - 134, y: 154, pixelSize: 7, rotation: 8 });
    drawPixelSprite(layer, 'envelope', { x: width - 116, y: height - 340, pixelSize: 9, rotation: -6 });
    drawPixelSprite(layer, 'cloud', { x: 188, y: height - 118, pixelSize: 10, rotation: -3 });
    drawPixelSprite(layer, 'heart', { x: 470, y: height - 108, pixelSize: 9, rotation: 5 });
    drawPixelSprite(layer, 'flower', { x: 686, y: height - 122, pixelSize: 9, rotation: -8 });
    drawPixelSprite(layer, 'sparkle', { x: width - 164, y: height - 128, pixelSize: 8, rotation: 12 });

    konvaStage.add(layer);
    layer.draw();
    return [node];
  },
};
