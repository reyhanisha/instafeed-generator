import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';

/**
 * Built-in Theme #4: 35mm Contact Sheet (3240 x 1350)
 * Darkroom carbon base, top & bottom 35mm film sprocket perforations,
 * amber frame numbers, and vermilion grease-pencil crop marks.
 */
export const filmContact35mmTheme: ThemePlugin = {
  id: 'film-contact-35mm-01',
  name: '35mm Contact Sheet',
  engine: '2d',
  defaultTopColor: '#141312',
  defaultBottomColor: '#141312',
  slots: [
    { id: 'frame_1', label: 'Frame 17A (Kiri Utama)', required: true },
    { id: 'frame_2', label: 'Frame 18A (Tengah Atas)', required: false },
    { id: 'frame_3', label: 'Frame 19A (Tengah Bawah)', required: false },
    { id: 'frame_4', label: 'Frame 20A (Kanan)', required: false },
  ],
  fields: [
    { id: 'roll_code', label: 'Kode Roll', default: 'ROLL 042 · KODAK GOLD 200' },
    { id: 'title', label: 'Judul Kontak', default: 'LATE NIGHT DARKROOM PROOF' },
    { id: 'stock', label: 'Catatan Lab', default: 'DEV C-41 · 35MM CONTACT PRINT' },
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
        fill: '#141312',
        listening: false,
      })
    );

    // 35mm Film Sprocket Perforations (top & bottom edge)
    const holeWidth = 38;
    const holeHeight = 24;
    const pitch = 78;
    for (let x = 24; x < width - 40; x += pitch) {
      bgLayer.add(
        new Konva.Rect({
          x,
          y: 26,
          width: holeWidth,
          height: holeHeight,
          cornerRadius: 4,
          fill: '#262421',
          listening: false,
        })
      );
      bgLayer.add(
        new Konva.Rect({
          x,
          y: height - 50,
          width: holeWidth,
          height: holeHeight,
          cornerRadius: 4,
          fill: '#262421',
          listening: false,
        })
      );
    }

    // Subtle film track rules
    bgLayer.add(
      new Konva.Line({
        points: [0, 74, width, 74],
        stroke: '#2C2926',
        strokeWidth: 1.5,
        listening: false,
      })
    );
    bgLayer.add(
      new Konva.Line({
        points: [0, height - 74, width, height - 74],
        stroke: '#2C2926',
        strokeWidth: 1.5,
        listening: false,
      })
    );

    const frame1 = helpers.drawPhotoSlot(contentLayer, {
      id: 'frame_1',
      x: 90,
      y: 190,
      width: 900,
      height: 920,
      placeholderLabel: '17A · FRAME UTAMA',
      fillColor: '#1E1C1A',
      strokeColor: '#4A453F',
    });

    const frame2 = helpers.drawPhotoSlot(contentLayer, {
      id: 'frame_2',
      x: 1150,
      y: 150,
      width: 930,
      height: 490,
      placeholderLabel: '18A · FRAME TENGAH',
      fillColor: '#1E1C1A',
      strokeColor: '#4A453F',
    });

    const frame3 = helpers.drawPhotoSlot(contentLayer, {
      id: 'frame_3',
      x: 1150,
      y: 720,
      width: 640,
      height: 460,
      placeholderLabel: '19A · DETAIL',
      fillColor: '#1E1C1A',
      strokeColor: '#4A453F',
    });

    const frame4 = helpers.drawPhotoSlot(contentLayer, {
      id: 'frame_4',
      x: 2240,
      y: 270,
      width: 890,
      height: 820,
      placeholderLabel: '20A · FRAME KANAN',
      fillColor: '#1E1C1A',
      strokeColor: '#4A453F',
    });

    // Vermilion grease-pencil crop marks around primary selection (Frame 17A)
    helpers.drawFrameOverlay(overlayLayer, {
      x: 74,
      y: 174,
      width: 932,
      height: 952,
      style: 'corners',
      strokeColor: '#D95338',
      strokeWidth: 4,
    });

    // Amber film frame numbers
    const frameLabels = [
      { text: '17A', x: 90, y: 1126 },
      { text: '18A', x: 1150, y: 654 },
      { text: '19A', x: 1150, y: 1192 },
      { text: '20A', x: 2240, y: 1106 },
    ];
    for (const lbl of frameLabels) {
      overlayLayer.add(
        new Konva.Text({
          x: lbl.x,
          y: lbl.y,
          text: lbl.text,
          fontSize: 22,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontStyle: 'bold',
          fill: '#E59A3C',
          letterSpacing: 3,
        })
      );
    }

    const rollNode = helpers.drawEditorialText(contentLayer, {
      id: 'roll_code',
      text: (texts.roll_code || 'ROLL 042 · KODAK GOLD 200').toUpperCase(),
      x: 90,
      y: 102,
      width: 780,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#E59A3C',
      letterSpacing: 4,
    });

    const titleNode = helpers.drawEditorialText(contentLayer, {
      id: 'title',
      text: texts.title || 'LATE NIGHT DARKROOM PROOF',
      x: 2240,
      y: 110,
      width: 890,
      fontSize: 48,
      fontFamily: '"Newsreader", Georgia, serif',
      fontStyle: 'bold',
      fill: '#F2ECE1',
      align: 'right',
      lineHeight: 1.1,
    });

    const stockNode = helpers.drawEditorialText(contentLayer, {
      id: 'stock',
      text: (texts.stock || 'DEV C-41 · 35MM CONTACT PRINT').toUpperCase(),
      x: 1840,
      y: 1140,
      width: 1290,
      fontSize: 22,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#938A7E',
      align: 'right',
      letterSpacing: 3,
    });

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);
    stage.add(seamLayer);

    return [frame1, frame2, frame3, frame4, rollNode, titleNode, stockNode];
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
        fill: seamColor || '#141312',
      })
    );

    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 80,
      y: 120,
      width: width - 160,
      height: height - 240,
      placeholderLabel: '35MM SLIDE',
      fillColor: '#1E1C1A',
      strokeColor: '#4A453F',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 68,
      y: 108,
      width: width - 136,
      height: height - 216,
      style: 'film',
      strokeColor: '#2D2A26',
      strokeWidth: 3,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);

    return [slot];
  },
};
