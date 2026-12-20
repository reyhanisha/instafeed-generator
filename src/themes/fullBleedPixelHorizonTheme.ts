import Konva from 'konva';
import {
  drawCustomPixelGrid,
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from '../engine/pixelArtProps';
import type { SeamConfig, ThemePlugin } from '../types/studio';
import { drawFullBleedHairlines, drawFullBleedSeamVeil } from './fullBleedHelpers';

function renderPixelHorizonOverlay(
  overlayLayer: Konva.Layer,
  width: number,
  height: number,
  seamTop: SeamConfig,
  seamBottom: SeamConfig
): void {
  drawFullBleedSeamVeil(overlayLayer, width, height, seamTop, seamBottom);
  drawFullBleedHairlines(overlayLayer, width, height, {
    outerInset: 24,
    inset: 42,
    cornerRadius: 28,
  });

  drawPixelCornerAccents(overlayLayer, width, height, {
    primaryColor: '#FFFFFF',
    secondaryColor: '#93C5FD',
    inset: 34,
    pixelSize: 6,
  });

  drawPixelWashiStrip(overlayLayer, {
    x: width / 2,
    y: 42,
    cols: 16,
    rows: 3,
    pixelSize: 7,
    rotation: 0,
    colorA: '#3B82F6',
    colorB: '#FFFFFF',
    opacity: 0.85,
  });

  // Zero-text pixel-art charms framed along the perimeter
  drawPixelSprite(overlayLayer, 'cloud', { x: 146, y: 120, pixelSize: 9, rotation: -4 });
  drawPixelSprite(overlayLayer, 'sparkle', { x: width - 134, y: 126, pixelSize: 8, rotation: 8 });
  drawPixelSprite(overlayLayer, 'bow', { x: 126, y: height - 122, pixelSize: 8, rotation: -8 });
  drawPixelSprite(overlayLayer, 'heart', { x: width / 2, y: height - 102, pixelSize: 9, rotation: 0 });
  drawPixelSprite(overlayLayer, 'flower', { x: width - 132, y: height - 126, pixelSize: 8, rotation: 8 });

  // Custom retro music-note pixel icon on lower-left margin
  drawCustomPixelGrid(overlayLayer, {
    grid: [
      '....oooo',
      '...obwbo',
      '...obwbo',
      '...ob..o',
      '.oobo..o',
      'obwboooo',
      'obbbo...',
      '.ooo....',
    ],
    palette: {
      o: '#1E3A8A',
      b: '#60A5FA',
      w: '#FFFFFF',
    },
    x: 118,
    y: height - 268,
    pixelSize: 7,
    rotation: -6,
  });
}

export const fullBleedPixelHorizonTheme: ThemePlugin = {
  id: 'fullbleed-pixel-horizon-01',
  name: 'Full-Bleed Pixel Horizon',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1E3A8A',
  defaultBottomColor: '#60A5FA',
  slots: [{ id: 'main_photo', label: 'Foto Penuh (Tanpa Teks)', required: true }],
  fields: [],
  renderBanner(stage, { width, height, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay' });

    helpers.drawRomanticBackdrop(photoLayer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.5,
      spotlightY: 0.48,
    });

    const node = helpers.drawPhotoSlot(photoLayer, {
      id: 'main_photo',
      x: 0,
      y: 0,
      width,
      height,
      maskShape: 'rect',
      cornerRadius: 0,
      placeholderLabel: 'FULL-BLEED PHOTO',
      fillColor: 'rgba(255, 255, 255, 0.08)',
      strokeColor: 'rgba(255, 255, 255, 0.25)',
    });

    renderPixelHorizonOverlay(overlayLayer, width, height, seamTop, seamBottom);

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    photoLayer.draw();
    overlayLayer.draw();
    return [node];
  },
  renderSlide(stage, { width, height, seamColor, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay' });

    const topCfg: SeamConfig = seamTop ?? {
      color: seamColor || '#1E3A8A',
      type: 'smooth-gradient',
      height: 180,
    };
    const bottomCfg: SeamConfig = seamBottom ?? {
      color: '#60A5FA',
      type: 'smooth-gradient',
      height: 180,
    };

    helpers.drawRomanticBackdrop(photoLayer, width, height, topCfg.color, bottomCfg.color, {
      spotlightX: 0.5,
      spotlightY: 0.48,
    });

    const node = helpers.drawPhotoSlot(photoLayer, {
      id: 'slide_photo',
      x: 0,
      y: 0,
      width,
      height,
      maskShape: 'rect',
      cornerRadius: 0,
      placeholderLabel: '',
      fillColor: 'rgba(255, 255, 255, 0.08)',
      strokeColor: 'rgba(255, 255, 255, 0.25)',
    });

    renderPixelHorizonOverlay(overlayLayer, width, height, topCfg, bottomCfg);

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    photoLayer.draw();
    overlayLayer.draw();
    return [node];
  },
};
