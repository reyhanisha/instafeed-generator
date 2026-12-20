import Konva from 'konva';
import {
  drawCustomPixelGrid,
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from '../engine/pixelArtProps';
import type { BannerHelpers, SeamConfig, ThemePlugin } from '../types/studio';
import { drawFullBleedHairlines, drawFullBleedSeamVeil } from './fullBleedHelpers';

function renderFullBleedMistDecor(
  overlayLayer: Konva.Layer,
  width: number,
  height: number,
  seamTop: SeamConfig,
  seamBottom: SeamConfig
): void {
  drawFullBleedSeamVeil(overlayLayer, width, height, seamTop, seamBottom);
  drawFullBleedHairlines(overlayLayer, width, height, {
    outerInset: 24,
    inset: 44,
    cornerRadius: 10,
  });

  drawPixelCornerAccents(overlayLayer, width, height, {
    primaryColor: '#DBEAFE',
    secondaryColor: '#FFFFFF',
    inset: 30,
    pixelSize: 6,
  });

  // Subtle translucent blue pixel washi strip at top center
  drawPixelWashiStrip(overlayLayer, {
    x: width / 2,
    y: 44,
    cols: 14,
    rows: 3,
    pixelSize: 7,
    rotation: -1.5,
    colorA: '#60A5FA',
    colorB: '#EFF6FF',
    opacity: 0.78,
  });

  // Scattered playful pixel charms along the margins (leaving center photo open)
  drawPixelSprite(overlayLayer, 'star', {
    x: 132,
    y: 358,
    pixelSize: 9,
    rotation: -14,
  });

  // Custom pixel-art tiny blue beanie/cone charm top-right
  drawCustomPixelGrid(overlayLayer, {
    grid: [
      '...oo...',
      '..obbo..',
      '.obwwbo.',
      'obbbbbbo',
      'owwwwwwo',
      '.oooooo.',
    ],
    palette: {
      o: '#1E3A8A',
      b: '#3B82F6',
      w: '#FFFFFF',
    },
    x: width - 196,
    y: 190,
    pixelSize: 8,
    rotation: -10,
  });

  drawPixelSprite(overlayLayer, 'star', {
    x: width - 86,
    y: 120,
    pixelSize: 6,
    rotation: 10,
  });

  drawPixelSprite(overlayLayer, 'cloud', {
    x: width - 144,
    y: 320,
    pixelSize: 7,
    rotation: 2,
  });

  // Custom tiny pixel camera/tag charm lower-right
  drawCustomPixelGrid(overlayLayer, {
    grid: [
      '.ooooo.',
      'obbbbbo',
      'obwwwbo',
      'obwobbo',
      'obbbbbo',
      '.ooooo.',
    ],
    palette: {
      o: '#1E3A8A',
      b: '#2563EB',
      w: '#EFF6FF',
    },
    x: width - 160,
    y: height - 348,
    pixelSize: 8,
    rotation: -8,
  });

  drawPixelSprite(overlayLayer, 'sparkle', {
    x: width - 278,
    y: height - 220,
    pixelSize: 6,
    rotation: 6,
  });

  drawPixelSprite(overlayLayer, 'envelope', {
    x: width - 142,
    y: height - 168,
    pixelSize: 7,
    rotation: 8,
  });

  drawPixelSprite(overlayLayer, 'heart', {
    x: width - 228,
    y: height - 86,
    pixelSize: 7,
    rotation: 8,
  });
}

function renderEditableHeadline(
  overlayLayer: Konva.Layer,
  helpers: BannerHelpers,
  titleText: string,
  width: number
): Konva.Node | null {
  const trimmed = titleText.trim();
  if (!trimmed) return null;

  const node = helpers.drawEditorialText(overlayLayer, {
    id: 'title',
    text: trimmed,
    x: 68,
    y: 52,
    width: width - 220,
    fontSize: 94,
    fontFamily: '"Fraunces", Georgia, serif',
    fontStyle: 'bold',
    fill: '#FFFFFF',
    align: 'left',
    letterSpacing: -2,
    lineHeight: 1.02,
    shadowColor: 'rgba(15, 23, 42, 0.36)',
    shadowBlur: 20,
  });

  return node;
}

export const fullBleedFirstPictTheme: ThemePlugin = {
  id: 'fullbleed-first-pict-01',
  name: 'Full-Bleed Editorial Mist',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#29487D',
  defaultBottomColor: '#2563EB',
  slots: [{ id: 'main_photo', label: 'Foto Penuh (Full-Bleed)', required: true }],
  fields: [{ id: 'title', label: 'Judul Pojok Atas (opsional)', default: 'First pict' }],
  renderBanner(stage, { width, height, texts, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay' });
    const nodes: Konva.Node[] = [];

    // Fallback backdrop behind transparent areas if photo not yet chosen
    helpers.drawRomanticBackdrop(photoLayer, width, height, seamTop.color, seamBottom.color, {
      spotlightX: 0.5,
      spotlightY: 0.48,
    });

    const mainNode = helpers.drawPhotoSlot(photoLayer, {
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
    nodes.push(mainNode);

    renderFullBleedMistDecor(overlayLayer, width, height, seamTop, seamBottom);
    const titleNode = renderEditableHeadline(
      overlayLayer,
      helpers,
      texts.title ?? 'First pict',
      width
    );
    if (titleNode) {
      nodes.push(titleNode);
    }

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    photoLayer.draw();
    overlayLayer.draw();
    return nodes;
  },
  renderSlide(stage, { width, height, seamColor, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay' });

    const topCfg: SeamConfig = seamTop ?? {
      color: seamColor || '#29487D',
      type: 'smooth-gradient',
      height: 180,
    };
    const bottomCfg: SeamConfig = seamBottom ?? {
      color: '#2563EB',
      type: 'smooth-gradient',
      height: 180,
    };

    helpers.drawRomanticBackdrop(photoLayer, width, height, topCfg.color, bottomCfg.color, {
      spotlightX: 0.5,
      spotlightY: 0.48,
    });

    const slideNode = helpers.drawPhotoSlot(photoLayer, {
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

    renderFullBleedMistDecor(overlayLayer, width, height, topCfg, bottomCfg);

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    photoLayer.draw();
    overlayLayer.draw();
    return [slideNode];
  },
};
