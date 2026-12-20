import Konva from 'konva';
import {
  drawCameraViewfinder,
  drawPolaroidCard,
  drawStickerHeadline,
  drawTileFooterBar,
  drawToneBackdrop,
} from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #2: Camera LCD & 35mm Filmstrip (3240 x 1350)
 * Tactile camera rear LCD viewfinder framing the hero photo, angled 35mm filmstrip
 * sprockets, and torn paper notes over a continuous dusk-to-slate tone gradient.
 */
export const cameraFilmstripTheme: ThemePlugin = {
  id: 'camera-filmstrip-01',
  name: 'Camera LCD & 35mm Filmstrip',
  engine: '2d',
  defaultTopColor: '#1F436E',
  defaultBottomColor: '#2E435A',
  slots: [
    { id: 'film_1', label: 'Kiri: Frame Film 1', required: true },
    { id: 'film_2', label: 'Kiri: Frame Film 2', required: false },
    { id: 'camera_lcd', label: 'Tengah: Layar Kamera LCD', required: true },
    { id: 'right_polaroid', label: 'Kanan: Foto Polaroid', required: false },
  ],
  fields: [
    { id: 'headline', label: 'Judul Besar', default: 'RECAP' },
    { id: 'day_tag', label: 'Label Hari', default: 'ROLL 11' },
    { id: 'note', label: 'Catatan', default: 'Rekaman lensa & strip film 35mm sepanjang hari.' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    const { isDark } = drawToneBackdrop(
      bgLayer,
      width,
      height,
      seamTop.color,
      seamBottom.color,
      { grain: true }
    );

    const headline = texts.headline || 'RECAP';
    const note = texts.note || 'Rekaman lensa & strip film 35mm sepanjang hari.';

    // Tile 1 (Left): Sweeping 35mm Filmstrip Ribbon with 2 photo frames
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_1',
      title: headline,
      badge: texts.day_tag || 'ROLL 11',
      x: 80,
      y: 86,
      width: 920,
      fontSize: 80,
      isDark,
    });

    const stripGroup = new Konva.Group({ x: 50, y: 390, rotation: -6, listening: false });
    stripGroup.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width: 990,
        height: 460,
        fill: '#141518',
        shadowColor: 'rgba(0,0,0,0.45)',
        shadowBlur: 20,
        shadowOffsetY: 10,
      })
    );
    for (let sx = 24; sx < 960; sx += 56) {
      stripGroup.add(
        new Konva.Rect({ x: sx, y: 18, width: 32, height: 22, cornerRadius: 3, fill: '#F4EFE6' })
      );
      stripGroup.add(
        new Konva.Rect({ x: sx, y: 420, width: 32, height: 22, cornerRadius: 3, fill: '#F4EFE6' })
      );
    }
    contentLayer.add(stripGroup);

    const f1 = helpers.drawPhotoSlot(contentLayer, {
      id: 'film_1',
      x: 110,
      y: 440,
      width: 410,
      height: 340,
      rotation: -6,
      placeholderLabel: '35MM · A',
    });
    const f2 = helpers.drawPhotoSlot(contentLayer, {
      id: 'film_2',
      x: 545,
      y: 394,
      width: 410,
      height: 340,
      rotation: -6,
      placeholderLabel: '35MM · B',
    });
    drawTileFooterBar(contentLayer, 0, 1080, height, note, '11', 'DES 2026', isDark);

    // Tile 2 (Center): Camera Rear LCD Viewfinder
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_2',
      title: headline,
      badge: 'VIEWFINDER',
      x: 1160,
      y: 86,
      width: 920,
      fontSize: 80,
      isDark,
      accentColor: '#2B7A78',
    });

    const camSlot = drawCameraViewfinder(contentLayer, helpers, {
      slotId: 'camera_lcd',
      x: 1180,
      y: 360,
      width: 880,
      height: 600,
    });
    drawTileFooterBar(contentLayer, 1, 1080, height, note, '10', 'DES 2026', isDark);

    // Tile 3 (Right): Tilted Polaroid + Vintage Newspaper Clipping backdrop
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_3',
      title: headline,
      badge: 'PRINT 09',
      x: 2240,
      y: 86,
      width: 920,
      fontSize: 80,
      isDark,
    });

    const newsPaper = new Konva.Group({ x: 2280, y: 310, rotation: 5, listening: false });
    newsPaper.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width: 720,
        height: 680,
        fill: '#E5DEC9',
        shadowColor: 'rgba(0,0,0,0.28)',
        shadowBlur: 18,
      })
    );
    for (let ly = 44; ly < 640; ly += 28) {
      newsPaper.add(
        new Konva.Line({
          points: [32, ly, 688, ly],
          stroke: 'rgba(40,36,30,0.16)',
          strokeWidth: 2,
        })
      );
    }
    contentLayer.add(newsPaper);

    const pRight = drawPolaroidCard(contentLayer, helpers, {
      slotId: 'right_polaroid',
      x: 2340,
      y: 340,
      width: 680,
      height: 700,
      rotation: -2.5,
      tapeColor: 'rgba(217, 83, 56, 0.72)',
      placeholderLabel: 'PRINT PROOF',
    });
    drawTileFooterBar(contentLayer, 2, 1080, height, note, '09', 'DES 2026', isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [f1, f2, camSlot, pRight];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawToneBackdrop(bgLayer, width, height, seamColor || '#1F436E', '#2E435A', {
      grain: true,
    });

    const cam = drawCameraViewfinder(contentLayer, helpers, {
      slotId: 'slide_photo',
      x: 80,
      y: 260,
      width: width - 160,
      height: 760,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [cam];
  },
};
