import Konva from 'konva';
import { drawToneBackdrop } from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Built-in Theme #5: Risograph Duotone Print (3240 x 1350)
 * Tactile newsprint paper, Risograph Cobalt (#1E40AF) + Coral (#D94B38) ink geometry,
 * torn/stamp/pill masks, and bold overprint editorial typography.
 */
export const risographCobaltTheme: ThemePlugin = {
  id: 'risograph-cobalt-01',
  name: 'Risograph Duotone Print',
  engine: '2d',
  defaultTopColor: '#F2EDE2',
  defaultBottomColor: '#E5DEC9',
  slots: [
    { id: 'hero_photo', label: 'Foto Utama (Torn)', required: true },
    { id: 'accent_photo', label: 'Foto Kedua (Stamp)', required: false },
    { id: 'corner_photo', label: 'Foto Ketiga (Pill)', required: false },
  ],
  fields: [
    { id: 'issue_num', label: 'Nomor Cetak', default: '08' },
    { id: 'title', label: 'Judul Cetakan', default: 'SUNDAY MARKET\n& INK PRESS' },
    { id: 'location', label: 'Kota', default: 'BANDUNG · RISO PRINT' },
    { id: 'caption_note', label: 'Catatan Tinta', default: '2-COLOR DRUM · COBALT & CORAL' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    drawToneBackdrop(bgLayer, width, height, seamTop.color, seamBottom.color, {
      grain: true,
    });

    // Risograph Cobalt & Coral offset ink blocks (clean geometric rhythm)
    bgLayer.add(
      new Konva.Rect({
        x: 1120,
        y: 140,
        width: 520,
        height: 440,
        fill: 'rgba(30, 64, 175, 0.12)',
        listening: false,
      })
    );
    bgLayer.add(
      new Konva.Rect({
        x: 2420,
        y: 780,
        width: 660,
        height: 360,
        fill: 'rgba(217, 75, 56, 0.14)',
        listening: false,
      })
    );

    // Oversized background issue numeral (ghosted cobalt)
    bgLayer.add(
      new Konva.Text({
        x: 2740,
        y: 80,
        text: (texts.issue_num || '08').slice(0, 3),
        fontSize: 280,
        fontFamily: '"Newsreader", Georgia, serif',
        fontStyle: 'bold',
        fill: 'rgba(30, 64, 175, 0.14)',
        listening: false,
      })
    );

    const heroSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'hero_photo',
      x: 120,
      y: 170,
      width: 900,
      height: 1000,
      maskShape: 'torn',
      placeholderLabel: 'TORN · FOTO UTAMA',
      fillColor: '#E5DEC9',
      strokeColor: '#1E40AF',
    });

    const accentSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'accent_photo',
      x: 1240,
      y: 210,
      width: 780,
      height: 640,
      maskShape: 'stamp',
      placeholderLabel: 'STAMP · FOTO KEDUA',
      fillColor: '#E5DEC9',
      strokeColor: '#D94B38',
    });

    const cornerSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'corner_photo',
      x: 2300,
      y: 440,
      width: 720,
      height: 640,
      maskShape: 'pill',
      placeholderLabel: 'PILL · FOTO KETIGA',
      fillColor: '#E5DEC9',
      strokeColor: '#1E40AF',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 1215,
      y: 185,
      width: 830,
      height: 690,
      style: 'corners',
      strokeColor: '#1E40AF',
      strokeWidth: 4,
    });

    const locNode = helpers.drawEditorialText(contentLayer, {
      id: 'location',
      text: (texts.location || 'BANDUNG · RISO PRINT').toUpperCase(),
      x: 120,
      y: 96,
      width: 720,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#D94B38',
      letterSpacing: 4,
    });

    const titleNode = helpers.drawEditorialText(contentLayer, {
      id: 'title',
      text: texts.title || 'SUNDAY MARKET\n& INK PRESS',
      x: 1240,
      y: 920,
      width: 920,
      fontSize: 66,
      fontFamily: '"Newsreader", Georgia, serif',
      fontStyle: 'bold',
      fill: '#1E40AF',
      lineHeight: 1.06,
    });

    const noteNode = helpers.drawEditorialText(contentLayer, {
      id: 'caption_note',
      text: (texts.caption_note || '2-COLOR DRUM · COBALT & CORAL').toUpperCase(),
      x: 2240,
      y: 1150,
      width: 840,
      fontSize: 22,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#1E40AF',
      align: 'right',
      letterSpacing: 3,
    });

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);
    stage.add(seamLayer);

    return [heroSlot, accentSlot, cornerSlot, locNode, titleNode, noteNode];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });

    bgLayer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fill: seamColor || '#F2EDE2',
      })
    );

    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 96,
      y: 120,
      width: width - 192,
      height: height - 240,
      maskShape: 'stamp',
      placeholderLabel: 'RISO SLIDE',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 78,
      y: 102,
      width: width - 156,
      height: height - 204,
      style: 'corners',
      strokeColor: '#1E40AF',
      strokeWidth: 4,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);

    return [slot];
  },
};
