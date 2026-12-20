import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';

/**
 * Built-in Theme #7: Botanical Linen Journal (3240 x 1350)
 * Calm sage linen base (#E8E9E1), deep olive-forest ink (#253128),
 * muted ochre hairlines, arch + wave photo slots, and ~45% breathing whitespace.
 */
export const botanicalLinenTheme: ThemePlugin = {
  id: 'botanical-linen-01',
  name: 'Botanical Linen Journal',
  engine: '2d',
  defaultTopColor: '#E8E9E1',
  defaultBottomColor: '#DCE0D3',
  slots: [
    { id: 'main_photo', label: 'Foto Utama (Arch Kiri)', required: true },
    { id: 'secondary_photo', label: 'Foto Sekunder (Wave Kanan)', required: false },
  ],
  fields: [
    { id: 'chapter', label: 'Bab / Musim', default: 'FIELD NOTES · NO. 07' },
    { id: 'title', label: 'Judul Jurnal', default: 'Morning Dew\nin the Greenhouse' },
    { id: 'quote', label: 'Kutipan Pendek', default: 'Tumbuh pelan, catat detail kecil yang sering terlewat.' },
    { id: 'date', label: 'Tanggal', default: '20.12.26' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    bgLayer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fill: '#E8E9E1',
        listening: false,
      })
    );

    // Subtle botanical notebook border
    bgLayer.add(
      new Konva.Rect({
        x: 72,
        y: 72,
        width: width - 144,
        height: height - 144,
        stroke: '#C7CCB9',
        strokeWidth: 2,
        listening: false,
      })
    );

    const mainSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'main_photo',
      x: 160,
      y: 185,
      width: 840,
      height: 980,
      maskShape: 'arch',
      placeholderLabel: 'ARCH · BOTANICAL MAIN',
      fillColor: '#DCE0D3',
      strokeColor: '#8B957E',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 138,
      y: 163,
      width: 884,
      height: 1024,
      style: 'double',
      strokeColor: '#9A7B4F',
      strokeWidth: 2,
    });

    const secondarySlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'secondary_photo',
      x: 2180,
      y: 230,
      width: 880,
      height: 760,
      maskShape: 'wave',
      placeholderLabel: 'WAVE · FIELD DETAIL',
      fillColor: '#DCE0D3',
      strokeColor: '#8B957E',
    });

    const chapterNode = helpers.drawEditorialText(contentLayer, {
      id: 'chapter',
      text: (texts.chapter || 'FIELD NOTES · NO. 07').toUpperCase(),
      x: 1180,
      y: 240,
      width: 780,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#9A7B4F',
      letterSpacing: 4,
    });

    const titleNode = helpers.drawEditorialText(contentLayer, {
      id: 'title',
      text: texts.title || 'Morning Dew\nin the Greenhouse',
      x: 1180,
      y: 315,
      width: 860,
      fontSize: 72,
      fontFamily: '"Newsreader", Georgia, serif',
      fontStyle: 'bold',
      fill: '#253128',
      lineHeight: 1.12,
    });

    const quoteNode = helpers.drawEditorialText(contentLayer, {
      id: 'quote',
      text: texts.quote || 'Tumbuh pelan, catat detail kecil yang sering terlewat.',
      x: 1180,
      y: 560,
      width: 820,
      fontSize: 32,
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      fill: '#4C5B4E',
      lineHeight: 1.45,
    });

    const dateNode = helpers.drawEditorialText(contentLayer, {
      id: 'date',
      text: (texts.date || '20.12.26').toUpperCase(),
      x: 2180,
      y: 1060,
      width: 880,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#253128',
      align: 'right',
      letterSpacing: 4,
    });

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);
    stage.add(seamLayer);

    return [mainSlot, secondarySlot, chapterNode, titleNode, quoteNode, dateNode];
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
        fill: seamColor || '#E8E9E1',
      })
    );

    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 105,
      y: 120,
      width: width - 210,
      height: height - 240,
      maskShape: 'arch',
      placeholderLabel: 'LINEN SLIDE',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 84,
      y: 98,
      width: width - 168,
      height: height - 196,
      style: 'double',
      strokeColor: '#9A7B4F',
      strokeWidth: 2,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);

    return [slot];
  },
};
