import Konva from 'konva';
import {
  drawHandDoodle,
  drawJoyfulTileFooter,
  drawSunlitBackdrop,
} from '../engine/happyProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #3: Sunny Soft Lifestyle (3240 x 1350)
 * Airy Butter Cream -> Peach Sorbet pastel gradient, organic arch, pill, and wave cutouts,
 * Fraunces soft serif titles, and gentle daisy/ribbon doodles.
 */
export const sunnyLifestyleTheme: ThemePlugin = {
  id: 'sunny-lifestyle-01',
  name: 'Sunny Soft Lifestyle',
  engine: '2d',
  defaultTopColor: '#FFF4D6',
  defaultBottomColor: '#FFDCD0',
  slots: [
    { id: 'arch_left', label: 'Kiri: Lengkung Arch', required: true },
    { id: 'pill_center', label: 'Tengah: Kapsul Pill', required: true },
    { id: 'wave_right', label: 'Kanan: Gelombang Wave', required: false },
  ],
  fields: [
    { id: 'title_left', label: 'Judul Kiri', default: 'Slow Morning' },
    { id: 'title_center', label: 'Judul Tengah', default: 'Golden Hour' },
    { id: 'title_right', label: 'Judul Kanan', default: 'Little Joys' },
    { id: 'caption', label: 'Catatan Hangat', default: 'Menikmati sinar matahari pagi & secangkir kopi hangat.' },
    { id: 'date', label: 'Tanggal', default: '20 Des' },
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
      texts.caption || 'Menikmati sinar matahari pagi & secangkir kopi hangat.';
    const date = texts.date || '20 Des';

    // Tile 1 (Left): Arch cutout with soft white frame halo
    contentLayer.add(
      new Konva.Rect({
        x: 170,
        y: 230,
        width: 740,
        height: 850,
        cornerRadius: [370, 370, 28, 28],
        fill: '#FFFDF9',
        shadowColor: 'rgba(180, 110, 80, 0.14)',
        shadowBlur: 32,
        shadowOffsetY: 14,
        listening: false,
      })
    );
    const s1 = helpers.drawPhotoSlot(contentLayer, {
      id: 'arch_left',
      x: 192,
      y: 252,
      width: 696,
      height: 806,
      maskShape: 'arch',
      placeholderLabel: 'ARCH · 01',
    });
    const t1 = helpers.drawEditorialText(contentLayer, {
      id: 'title_left',
      text: texts.title_left || 'Slow Morning',
      x: 80,
      y: 108,
      width: 920,
      fontSize: 64,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    drawHandDoodle(contentLayer, 'daisy', 830, 160, 1.0, '#F59E0B');
    drawJoyfulTileFooter(contentLayer, 0, 1080, height, caption, date, isDark);

    // Tile 2 (Center): Pill cutout
    contentLayer.add(
      new Konva.Rect({
        x: 1270,
        y: 230,
        width: 700,
        height: 850,
        cornerRadius: 350,
        fill: '#FFFDF9',
        shadowColor: 'rgba(180, 110, 80, 0.14)',
        shadowBlur: 32,
        shadowOffsetY: 14,
        listening: false,
      })
    );
    const s2 = helpers.drawPhotoSlot(contentLayer, {
      id: 'pill_center',
      x: 1292,
      y: 252,
      width: 656,
      height: 806,
      maskShape: 'pill',
      placeholderLabel: 'PILL · 02',
    });
    const t2 = helpers.drawEditorialText(contentLayer, {
      id: 'title_center',
      text: texts.title_center || 'Golden Hour',
      x: 1160,
      y: 108,
      width: 920,
      fontSize: 64,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    drawHandDoodle(contentLayer, 'ribbon', 1550, 190, 1.0, '#FB7185');
    drawJoyfulTileFooter(contentLayer, 1, 1080, height, caption, date, isDark);

    // Tile 3 (Right): Wave cutout
    const s3 = helpers.drawPhotoSlot(contentLayer, {
      id: 'wave_right',
      x: 2330,
      y: 260,
      width: 740,
      height: 810,
      maskShape: 'wave',
      placeholderLabel: 'WAVE · 03',
    });
    const t3 = helpers.drawEditorialText(contentLayer, {
      id: 'title_right',
      text: texts.title_right || 'Little Joys',
      x: 2240,
      y: 108,
      width: 920,
      fontSize: 64,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    drawHandDoodle(contentLayer, 'sparkle4', 2980, 210, 1.1, '#F59E0B');
    drawJoyfulTileFooter(contentLayer, 2, 1080, height, caption, date, isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [s1, s2, s3, t1, t2, t3];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawSunlitBackdrop(bgLayer, width, height, seamColor || '#FFF4D6', '#FFDCD0');
    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 110,
      y: 130,
      width: width - 220,
      height: height - 260,
      maskShape: 'arch',
      placeholderLabel: 'SUNNY SLIDE',
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [slot];
  },
};
