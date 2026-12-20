import Konva from 'konva';
import { drawToneBackdrop } from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Built-in Theme #2: Japanese Zine Collage (3240 x 1350)
 * Tactile off-white paper, vermilion hanko registration block,
 * arch + wave + postage-stamp masks with corner crop marks.
 */
export const japaneseZineTheme: ThemePlugin = {
  id: 'japanese-zine-01',
  name: 'Japanese Zine Collage',
  engine: '2d',
  defaultTopColor: '#EDE9DF',
  defaultBottomColor: '#DFDAD0',
  slots: [
    { id: 'main_photo', label: 'Foto Utama (Arch)', required: true },
    { id: 'wave_photo', label: 'Foto Tengah (Wave)', required: false },
    { id: 'stamp_photo', label: 'Foto Prangko (Kanan)', required: false },
  ],
  fields: [
    { id: 'issue', label: 'Nomor Edisi', default: 'ISSUE NO. 04' },
    { id: 'title', label: 'Judul Zine', default: 'MORNING WALK\nTHROUGH KYOTO' },
    { id: 'note', label: 'Catatan Pinggir', default: 'Catatan visual · 35mm & catatan harian' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    const { inkColor, mutedInk } = drawToneBackdrop(
      bgLayer,
      width,
      height,
      seamTop.color,
      seamBottom.color,
      { grain: true }
    );

    // Subtle vertical zine fold rule
    bgLayer.add(
      new Konva.Line({
        points: [1080, 120, 1080, height - 120],
        stroke: '#CEC7B8',
        strokeWidth: 2,
        dash: [8, 10],
        listening: false,
      })
    );

    // Vermilion hanko registration square
    bgLayer.add(
      new Konva.Rect({
        x: 1170,
        y: 162,
        width: 22,
        height: 22,
        fill: '#B84A39',
        listening: false,
      })
    );

    const mainSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'main_photo',
      x: 145,
      y: 205,
      width: 790,
      height: 970,
      maskShape: 'arch',
      placeholderLabel: 'ARCH · FOTO UTAMA',
      fillColor: '#E1DDD3',
      strokeColor: '#9E9687',
    });

    const waveSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'wave_photo',
      x: 1210,
      y: 530,
      width: 830,
      height: 615,
      maskShape: 'wave',
      placeholderLabel: 'WAVE · FOTO TENGAH',
      fillColor: '#E1DDD3',
      strokeColor: '#9E9687',
    });

    const stampSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'stamp_photo',
      x: 2350,
      y: 225,
      width: 660,
      height: 760,
      maskShape: 'stamp',
      placeholderLabel: 'STAMP · FOTO KANAN',
      fillColor: '#E1DDD3',
      strokeColor: '#9E9687',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 2320,
      y: 195,
      width: 720,
      height: 820,
      style: 'corners',
      strokeColor: '#B84A39',
      strokeWidth: 3,
    });

    const issueNode = helpers.drawEditorialText(contentLayer, {
      id: 'issue',
      text: (texts.issue || 'ISSUE NO. 04').toUpperCase(),
      x: 1210,
      y: 160,
      width: 500,
      fontSize: 26,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#B84A39',
      letterSpacing: 5,
    });

    const titleNode = helpers.drawEditorialText(contentLayer, {
      id: 'title',
      text: texts.title || 'MORNING WALK\nTHROUGH KYOTO',
      x: 1210,
      y: 225,
      width: 900,
      fontSize: 72,
      fontFamily: '"Newsreader", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      lineHeight: 1.08,
    });

    const noteNode = helpers.drawEditorialText(contentLayer, {
      id: 'note',
      text: texts.note || 'Catatan visual · 35mm & catatan harian',
      x: 2350,
      y: 1060,
      width: 660,
      fontSize: 28,
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      fill: mutedInk,
      align: 'right',
    });

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);
    stage.add(seamLayer);

    return [mainSlot, waveSlot, stampSlot, issueNode, titleNode, noteNode];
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
        fill: seamColor || '#EDE9DF',
      })
    );

    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 100,
      y: 120,
      width: width - 200,
      height: height - 260,
      maskShape: 'arch',
      placeholderLabel: 'ZINE SLIDE',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 80,
      y: 100,
      width: width - 160,
      height: height - 220,
      style: 'corners',
      strokeColor: '#B84A39',
      strokeWidth: 3,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);

    return [slot];
  },
};
