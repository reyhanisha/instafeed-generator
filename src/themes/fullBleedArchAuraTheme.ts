import Konva from 'konva';
import {
  drawPixelCornerAccents,
  drawPixelSprite,
} from '../engine/pixelArtProps';
import type { SeamConfig, ThemePlugin } from '../types/studio';
import { drawFullBleedHairlines, drawFullBleedSeamVeil } from './fullBleedHelpers';

function renderArchAuraOverlay(
  overlayLayer: Konva.Layer,
  width: number,
  height: number,
  seamTop: SeamConfig,
  seamBottom: SeamConfig
): void {
  drawFullBleedSeamVeil(overlayLayer, width, height, seamTop, seamBottom);
  drawFullBleedHairlines(overlayLayer, width, height, {
    outerInset: 0,
    inset: 44,
    cornerRadius: [460, 460, 28, 28],
  });

  drawPixelCornerAccents(overlayLayer, width, height, {
    primaryColor: '#DBEAFE',
    secondaryColor: '#FFFFFF',
    inset: 30,
    pixelSize: 6,
  });

  drawPixelSprite(overlayLayer, 'sparkle', { x: width / 2, y: 84, pixelSize: 8, rotation: 0 });
  drawPixelSprite(overlayLayer, 'cloud', { x: 138, y: 184, pixelSize: 9, rotation: -4 });
  drawPixelSprite(overlayLayer, 'cloud', { x: width - 134, y: 214, pixelSize: 8, rotation: 4 });
  drawPixelSprite(overlayLayer, 'heart', { x: 122, y: height - 104, pixelSize: 8, rotation: -8 });
  drawPixelSprite(overlayLayer, 'star', { x: width - 122, y: height - 104, pixelSize: 8, rotation: 8 });
}

export const fullBleedArchAuraTheme: ThemePlugin = {
  id: 'fullbleed-arch-aura-01',
  name: 'Full-Bleed Arch Veil',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#2563EB',
  defaultBottomColor: '#93C5FD',
  slots: [{ id: 'main_photo', label: 'Foto Penuh Arch', required: true }],
  fields: [{ id: 'note', label: 'Catatan Bawah (opsional)', default: 'just us · ♡' }],
  renderBanner(stage, { width, height, texts, seamTop, seamBottom, helpers }) {
    const konvaStage = stage as Konva.Stage;
    const photoLayer = new Konva.Layer({ name: 'photo' });
    const overlayLayer = new Konva.Layer({ name: 'overlay' });
    const nodes: Konva.Node[] = [];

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
    nodes.push(node);

    renderArchAuraOverlay(overlayLayer, width, height, seamTop, seamBottom);

    const noteText = (texts.note ?? 'just us · ♡').trim();
    if (noteText) {
      const noteNode = helpers.drawEditorialText(overlayLayer, {
        id: 'note',
        text: noteText,
        x: 180,
        y: height - 122,
        width: width - 360,
        fontSize: 44,
        fontFamily: '"Caveat", cursive, Georgia, serif',
        fill: '#FFFFFF',
        align: 'center',
        shadowColor: 'rgba(15, 23, 42, 0.4)',
        shadowBlur: 12,
      });
      nodes.push(noteNode);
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
      color: seamColor || '#2563EB',
      type: 'smooth-gradient',
      height: 180,
    };
    const bottomCfg: SeamConfig = seamBottom ?? {
      color: '#93C5FD',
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

    renderArchAuraOverlay(overlayLayer, width, height, topCfg, bottomCfg);

    konvaStage.add(photoLayer);
    konvaStage.add(overlayLayer);
    photoLayer.draw();
    overlayLayer.draw();
    return [node];
  },
};
