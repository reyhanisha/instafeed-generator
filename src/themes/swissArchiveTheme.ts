import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';

/**
 * Built-in Theme #6: Swiss Museum Catalogue (3240 x 1350)
 * Cool archival alabaster (#F6F5F1), strict mathematical hairline grid,
 * ~42% whitespace, and International Red index marker.
 */
export const swissArchiveTheme: ThemePlugin = {
  id: 'swiss-archive-01',
  name: 'Swiss Museum Catalogue',
  engine: '2d',
  defaultTopColor: '#F6F5F1',
  defaultBottomColor: '#EAE8E1',
  slots: [
    { id: 'tall_photo', label: 'Foto Vertikal (Kiri)', required: true },
    { id: 'wide_photo', label: 'Foto Lebar (Tengah–Kanan)', required: false },
    { id: 'index_photo', label: 'Foto Indeks (Kanan Bawah)', required: false },
  ],
  fields: [
    { id: 'series', label: 'Kode Seri', default: 'CAT. NO. 014 / ARCHIVE' },
    { id: 'title', label: 'Judul Katalog', default: 'FORM &\nSILENCE' },
    { id: 'date', label: 'Tanggal', default: 'DEC 2026' },
    { id: 'location', label: 'Lokasi', default: 'BASEL · JAKARTA' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    bgLayer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fill: '#F6F5F1',
        listening: false,
      })
    );

    // Mathematical Swiss grid hairlines
    const verticals = [120, 1080, 2160, width - 120];
    for (const x of verticals) {
      bgLayer.add(
        new Konva.Line({
          points: [x, 96, x, height - 96],
          stroke: '#DCD9D0',
          strokeWidth: 1.5,
          listening: false,
        })
      );
    }
    bgLayer.add(
      new Konva.Line({
        points: [120, 156, width - 120, 156],
        stroke: '#161616',
        strokeWidth: 2,
        listening: false,
      })
    );

    // International Red square index marker
    bgLayer.add(
      new Konva.Rect({
        x: 120,
        y: 96,
        width: 24,
        height: 24,
        fill: '#C93B2B',
        listening: false,
      })
    );

    const tallSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'tall_photo',
      x: 150,
      y: 220,
      width: 780,
      height: 980,
      placeholderLabel: '01 · VERTICAL PLATE',
      fillColor: '#EBE9E2',
      strokeColor: '#BDB9AE',
    });

    const wideSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'wide_photo',
      x: 1140,
      y: 220,
      width: 1240,
      height: 580,
      placeholderLabel: '02 · WIDE PLATE',
      fillColor: '#EBE9E2',
      strokeColor: '#BDB9AE',
    });

    const indexSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'index_photo',
      x: 2540,
      y: 520,
      width: 560,
      height: 680,
      placeholderLabel: '03 · INDEX PLATE',
      fillColor: '#EBE9E2',
      strokeColor: '#BDB9AE',
    });

    const seriesNode = helpers.drawEditorialText(contentLayer, {
      id: 'series',
      text: (texts.series || 'CAT. NO. 014 / ARCHIVE').toUpperCase(),
      x: 164,
      y: 96,
      width: 640,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#161616',
      letterSpacing: 3,
    });

    const dateNode = helpers.drawEditorialText(contentLayer, {
      id: 'date',
      text: (texts.date || 'DEC 2026').toUpperCase(),
      x: 2180,
      y: 96,
      width: 400,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#66635B',
      letterSpacing: 3,
    });

    const locationNode = helpers.drawEditorialText(contentLayer, {
      id: 'location',
      text: (texts.location || 'BASEL · JAKARTA').toUpperCase(),
      x: 2620,
      y: 96,
      width: 500,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#C93B2B',
      align: 'right',
      letterSpacing: 3,
    });

    const titleNode = helpers.drawEditorialText(contentLayer, {
      id: 'title',
      text: texts.title || 'FORM &\nSILENCE',
      x: 1140,
      y: 870,
      width: 960,
      fontSize: 88,
      fontFamily: '"IBM Plex Sans", Inter, system-ui, sans-serif',
      fontStyle: 'bold',
      fill: '#161616',
      lineHeight: 0.98,
      letterSpacing: -1,
    });

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [tallSlot, wideSlot, indexSlot, seriesNode, dateNode, locationNode, titleNode];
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
        fill: seamColor || '#F6F5F1',
      })
    );

    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 100,
      y: 120,
      width: width - 200,
      height: height - 240,
      placeholderLabel: 'SWISS PLATE',
    });

    overlayLayer.add(
      new Konva.Line({
        points: [100, 96, width - 100, 96],
        stroke: '#161616',
        strokeWidth: 2,
      })
    );

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);

    return [slot];
  },
};
