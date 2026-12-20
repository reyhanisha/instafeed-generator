import Konva from 'konva';
import {
  drawHandDoodle,
  drawJoyfulTileFooter,
  drawSoftPhotoCard,
  drawSunlitBackdrop,
} from '../engine/happyProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #5: Pastel Polaroid & Tape (3240 x 1350)
 * Breezy Sage Mint -> Lavender Cloud pastel gradient, soft tilted polaroids
 * with handwritten Caveat chin notes, pastel washi tape, and hand-drawn hearts.
 */
export const pastelPolaroidTheme: ThemePlugin = {
  id: 'pastel-polaroid-01',
  name: 'Pastel Polaroid & Tape',
  engine: '2d',
  defaultTopColor: '#D7F0E2',
  defaultBottomColor: '#E7E0FF',
  slots: [
    { id: 'left_polaroid', label: 'Kiri: Polaroid Utama', required: true },
    { id: 'center_top', label: 'Tengah: Polaroid Atas', required: true },
    { id: 'center_bottom', label: 'Tengah: Polaroid Bawah', required: false },
    { id: 'right_polaroid', label: 'Kanan: Polaroid Utama', required: false },
  ],
  fields: [
    { id: 'title_left', label: 'Judul Kiri', default: 'Sweet Memories' },
    { id: 'title_center', label: 'Judul Tengah', default: 'Picnic Day' },
    { id: 'title_right', label: 'Judul Kanan', default: 'Soft Sunset' },
    { id: 'caption', label: 'Catatan Hangat', default: 'Simpan semua momen manis biar selalu ingat rasanya.' },
    { id: 'date', label: 'Tanggal', default: '20 Des 2026' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    const { isDark, inkColor } = drawSunlitBackdrop(
      bgLayer,
      width,
      height,
      seamTop.color,
      seamBottom.color
    );

    const caption =
      texts.caption || 'Simpan semua momen manis biar selalu ingat rasanya.';
    const date = texts.date || '20 Des 2026';

    // Tile 1
    const t1 = helpers.drawEditorialText(contentLayer, {
      id: 'title_left',
      text: texts.title_left || 'Sweet Memories',
      x: 80,
      y: 96,
      width: 920,
      fontSize: 64,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    const p1 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'left_polaroid',
      x: 175,
      y: 255,
      width: 730,
      height: 820,
      rotation: -2.2,
      chinLabel: 'always smiling ✦',
      tapeColor: 'rgba(167, 243, 208, 0.85)',
    });
    drawHandDoodle(contentLayer, 'heart', 850, 260, 1.1, '#F472B6', 14);
    drawJoyfulTileFooter(contentLayer, 0, 1080, height, caption, date, isDark);

    // Tile 2
    const t2 = helpers.drawEditorialText(contentLayer, {
      id: 'title_center',
      text: texts.title_center || 'Picnic Day',
      x: 1160,
      y: 96,
      width: 920,
      fontSize: 64,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    const p2 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'center_top',
      x: 1210,
      y: 245,
      width: 500,
      height: 500,
      rotation: -3.5,
      chinLabel: 'sunny afternoon',
      tapeColor: 'rgba(196, 181, 253, 0.85)',
    });
    const p3 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'center_bottom',
      x: 1550,
      y: 550,
      width: 490,
      height: 500,
      rotation: 3.5,
      chinLabel: 'favorite people',
      tapeColor: 'rgba(253, 224, 71, 0.85)',
    });
    drawHandDoodle(contentLayer, 'sparkle4', 1240, 860, 1.1, '#8B5CF6');
    drawJoyfulTileFooter(contentLayer, 1, 1080, height, caption, date, isDark);

    // Tile 3
    const t3 = helpers.drawEditorialText(contentLayer, {
      id: 'title_right',
      text: texts.title_right || 'Soft Sunset',
      x: 2240,
      y: 96,
      width: 920,
      fontSize: 64,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    const p4 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'right_polaroid',
      x: 2335,
      y: 255,
      width: 730,
      height: 820,
      rotation: 2.0,
      chinLabel: 'until next time',
      tapeColor: 'rgba(251, 182, 206, 0.85)',
    });
    drawHandDoodle(contentLayer, 'daisy', 2280, 960, 1.0, '#FBBF24');
    drawJoyfulTileFooter(contentLayer, 2, 1080, height, caption, date, isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [p1, p2, p3, p4, t1, t2, t3];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawSunlitBackdrop(bgLayer, width, height, seamColor || '#D7F0E2', '#E7E0FF');
    const card = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'slide_photo',
      x: 90,
      y: 130,
      width: width - 180,
      height: height - 260,
      chinLabel: 'pastel memory ✦',
      tapeColor: 'rgba(196, 181, 253, 0.85)',
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [card];
  },
};
