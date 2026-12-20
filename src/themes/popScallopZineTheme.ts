import Konva from 'konva';
import {
  drawHandDoodle,
  drawHappyStickerTitle,
  drawJoyfulTileFooter,
  drawSunlitBackdrop,
} from '../engine/happyProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #4: Pop Scallop & Cloud Zine (3240 x 1350)
 * Playful Y2K/Pop Zine with puffy scallop cloud photo cutouts, postage-stamp stickers,
 * bouncy Bricolage Grotesque lettering over Peach Sorbet -> Sage Mint.
 */
export const popScallopZineTheme: ThemePlugin = {
  id: 'pop-scallop-zine-01',
  name: 'Pop Scallop & Cloud Zine',
  engine: '2d',
  defaultTopColor: '#FFDCD0',
  defaultBottomColor: '#D7F0E2',
  slots: [
    { id: 'cloud_left', label: 'Kiri: Scallop Cloud', required: true },
    { id: 'stamp_center', label: 'Tengah: Prangko Pop', required: true },
    { id: 'cloud_right', label: 'Kanan: Scallop Cloud', required: false },
  ],
  fields: [
    { id: 'title', label: 'Judul Pop', default: 'WEEKEND' },
    { id: 'caption', label: 'Catatan Ceria', default: 'Akhir pekan penuh warna cerah dan cerita baru!' },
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

    const title = texts.title || 'WEEKEND';
    const caption =
      texts.caption || 'Akhir pekan penuh warna cerah dan cerita baru!';
    const date = texts.date || '20 Des 2026';

    // Tile 1 (Left): Scallop Cloud Cutout
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_1',
      title,
      pillText: 'vol. 01 ★',
      x: 80,
      y: 78,
      width: 920,
      fontSize: 74,
      fillColor: '#E11D48',
      pillColor: '#10B981',
    });
    const s1 = helpers.drawPhotoSlot(contentLayer, {
      id: 'cloud_left',
      x: 150,
      y: 265,
      width: 780,
      height: 820,
      maskShape: 'scallop',
      rotation: -2,
      placeholderLabel: 'CLOUD · 01',
    });
    drawHandDoodle(contentLayer, 'heart', 850, 290, 1.2, '#FB7185', 14);
    drawJoyfulTileFooter(contentLayer, 0, 1080, height, caption, date, isDark);

    // Tile 2 (Center): Stamp Cutout + White Border Backdrop
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_2',
      title,
      pillText: 'vol. 02 ★',
      x: 1160,
      y: 78,
      width: 920,
      fontSize: 74,
      fillColor: '#047857',
      pillColor: '#F43F5E',
    });
    contentLayer.add(
      new Konva.Rect({
        x: 1255,
        y: 265,
        width: 730,
        height: 820,
        cornerRadius: 24,
        fill: '#FFFDF8',
        rotation: 2,
        shadowColor: 'rgba(20, 40, 35, 0.12)',
        shadowBlur: 26,
        shadowOffsetY: 12,
        listening: false,
      })
    );
    const s2 = helpers.drawPhotoSlot(contentLayer, {
      id: 'stamp_center',
      x: 1275,
      y: 285,
      width: 690,
      height: 780,
      maskShape: 'stamp',
      rotation: 2,
      placeholderLabel: 'STAMP · 02',
    });
    drawHandDoodle(contentLayer, 'sparkle4', 1200, 960, 1.2, '#F59E0B');
    drawJoyfulTileFooter(contentLayer, 1, 1080, height, caption, date, isDark);

    // Tile 3 (Right): Scallop Cloud Cutout
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_3',
      title,
      pillText: 'vol. 03 ★',
      x: 2240,
      y: 78,
      width: 920,
      fontSize: 74,
      fillColor: '#E11D48',
      pillColor: '#6366F1',
    });
    const s3 = helpers.drawPhotoSlot(contentLayer, {
      id: 'cloud_right',
      x: 2310,
      y: 265,
      width: 780,
      height: 820,
      maskShape: 'scallop',
      rotation: 2,
      placeholderLabel: 'CLOUD · 03',
    });
    drawHandDoodle(contentLayer, 'loopArrow', 2260, 360, 1.1, '#047857', 8);
    drawJoyfulTileFooter(contentLayer, 2, 1080, height, caption, date, isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [s1, s2, s3];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawSunlitBackdrop(bgLayer, width, height, seamColor || '#FFDCD0', '#D7F0E2');
    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 96,
      y: 130,
      width: width - 192,
      height: height - 260,
      maskShape: 'scallop',
      placeholderLabel: 'POP SLIDE',
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [slot];
  },
};
