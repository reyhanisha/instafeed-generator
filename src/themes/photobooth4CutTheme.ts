import Konva from 'konva';
import {
  drawHandDoodle,
  drawHappyStickerTitle,
  drawJoyfulTileFooter,
  drawLife4CutStrip,
  drawSunlitBackdrop,
} from '../engine/happyProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #1: Life4Cut Photobooth Journal (3240 x 1350)
 * Korean/Japanese pastel photobooth strips with soft rounded corners,
 * handwritten Caveat captions, and hand-drawn sparkles over Sky Breeze -> Butter Cream.
 */
export const photobooth4CutTheme: ThemePlugin = {
  id: 'photobooth-4cut-01',
  name: 'Life4Cut Photobooth Journal',
  engine: '2d',
  defaultTopColor: '#CBE4FF',
  defaultBottomColor: '#FFF4D6',
  slots: [
    { id: 'strip_1_a', label: 'Kiri Strip: Foto 1', required: true },
    { id: 'strip_1_b', label: 'Kiri Strip: Foto 2', required: false },
    { id: 'strip_1_c', label: 'Kiri Strip: Foto 3', required: false },
    { id: 'strip_2_a', label: 'Tengah Strip: Foto 1', required: true },
    { id: 'strip_2_b', label: 'Tengah Strip: Foto 2', required: false },
    { id: 'strip_2_c', label: 'Tengah Strip: Foto 3', required: false },
    { id: 'strip_3_a', label: 'Kanan Strip: Foto 1', required: true },
    { id: 'strip_3_b', label: 'Kanan Strip: Foto 2', required: false },
    { id: 'strip_3_c', label: 'Kanan Strip: Foto 3', required: false },
  ],
  fields: [
    { id: 'title', label: 'Judul Photobooth', default: 'HAPPY SNAP' },
    { id: 'caption', label: 'Catatan Hangat', default: 'Tiga kali klik di photobooth, senyumnya awet seharian.' },
    { id: 'date', label: 'Tanggal', default: '20 Des 2026' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    const { isDark } = drawSunlitBackdrop(
      bgLayer,
      width,
      height,
      seamTop.color,
      seamBottom.color
    );

    const title = texts.title || 'HAPPY SNAP';
    const caption =
      texts.caption || 'Tiga kali klik di photobooth, senyumnya awet seharian.';
    const date = texts.date || '20 Des 2026';

    // Tile 1 (Left)
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_left',
      title,
      pillText: 'cut 01 ✦',
      x: 80,
      y: 66,
      width: 920,
      fontSize: 64,
      fillColor: '#2563EB',
      pillColor: '#FF8A65',
    });
    const s1 = drawLife4CutStrip(contentLayer, helpers, {
      slotIds: ['strip_1_a', 'strip_1_b', 'strip_1_c'],
      x: 310,
      y: 220,
      width: 450,
      height: 920,
      rotation: -2.2,
      stripColor: '#FFFDF8',
      footerLabel: 'sky breeze · 01',
      tapeColor: 'rgba(147, 197, 253, 0.78)',
    });
    drawHandDoodle(contentLayer, 'sparkle4', 190, 320, 1.1, '#FF8A65');
    drawHandDoodle(contentLayer, 'heart', 800, 820, 0.9, '#60A5FA', 14);
    drawJoyfulTileFooter(contentLayer, 0, 1080, height, caption, date, isDark);

    // Tile 2 (Center)
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_center',
      title,
      pillText: 'cut 02 ✦',
      x: 1160,
      y: 66,
      width: 920,
      fontSize: 64,
      fillColor: '#2563EB',
      pillColor: '#34D399',
    });
    const s2 = drawLife4CutStrip(contentLayer, helpers, {
      slotIds: ['strip_2_a', 'strip_2_b', 'strip_2_c'],
      x: 1395,
      y: 215,
      width: 450,
      height: 920,
      rotation: 1.8,
      stripColor: '#FFF8EC',
      footerLabel: 'butter day · 02',
      tapeColor: 'rgba(253, 224, 71, 0.75)',
    });
    drawHandDoodle(contentLayer, 'loopArrow', 1240, 440, 1.1, '#2563EB', -12);
    drawHandDoodle(contentLayer, 'daisy', 1880, 330, 1.0, '#FBBF24');
    drawJoyfulTileFooter(contentLayer, 1, 1080, height, caption, date, isDark);

    // Tile 3 (Right)
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_right',
      title,
      pillText: 'cut 03 ✦',
      x: 2240,
      y: 66,
      width: 920,
      fontSize: 64,
      fillColor: '#2563EB',
      pillColor: '#A78BFA',
    });
    const s3 = drawLife4CutStrip(contentLayer, helpers, {
      slotIds: ['strip_3_a', 'strip_3_b', 'strip_3_c'],
      x: 2475,
      y: 220,
      width: 450,
      height: 920,
      rotation: -1.6,
      stripColor: '#FFFDF8',
      footerLabel: 'sunny memory · 03',
      tapeColor: 'rgba(196, 181, 253, 0.78)',
    });
    drawHandDoodle(contentLayer, 'sparkle4', 2960, 740, 1.1, '#F472B6');
    drawJoyfulTileFooter(contentLayer, 2, 1080, height, caption, date, isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [...s1, ...s2, ...s3];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawSunlitBackdrop(bgLayer, width, height, seamColor || '#CBE4FF', '#FFF4D6');
    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 96,
      y: 120,
      width: width - 192,
      height: height - 240,
      cornerRadius: 28,
      placeholderLabel: '4CUT SLIDE',
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [slot];
  },
};
