import Konva from 'konva';
import {
  drawHandDoodle,
  drawJoyfulTileFooter,
  drawSoftPhotoCard,
} from '../engine/happyProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #7: Warm Butter Editorial (3240 x 1350)
 * Sunlit butter-cream lifestyle editorial with soft rounded/arch frames,
 * Fraunces serif titles, and gentle daisy/sparkle hand-drawn accents.
 */
export const editorialWarmTheme: ThemePlugin = {
  id: 'editorial-warm-01',
  name: 'Sky Mist Editorial (3-Grid)',
  engine: '2d',
  format: 'grid3',
  defaultTopColor: '#93C5FD',
  defaultBottomColor: '#E8F3FF',
  slots: [
    { id: 'main_photo', label: 'Foto Utama (Kiri)', required: true },
    { id: 'secondary_photo', label: 'Foto Sekunder (Tengah)', required: false },
    { id: 'detail_photo', label: 'Foto Detail (Kanan)', required: false },
  ],
  fields: [
    { id: 'title', label: 'Judul Utama', default: 'Warm & Bright' },
    { id: 'subtitle', label: 'Catatan Hangat', default: 'Cerita kecil di hari cerah yang selalu bikin tersenyum.' },
    { id: 'date', label: 'Tanggal', default: '20 Des 2026' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    const { isDark, inkColor } = helpers.drawRomanticBackdrop(
      bgLayer,
      width,
      height,
      seamTop.color,
      seamBottom.color
    );

    const title = texts.title || 'Warm & Bright';
    const subtitle =
      texts.subtitle || 'Cerita kecil di hari cerah yang selalu bikin tersenyum.';
    const date = texts.date || '20 Des 2026';

    // Tile 1
    const t1 = helpers.drawEditorialText(contentLayer, {
      id: 'title_1',
      text: title,
      x: 80,
      y: 96,
      width: 920,
      fontSize: 66,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    const s1 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'main_photo',
      x: 165,
      y: 250,
      width: 750,
      height: 830,
      cornerRadius: 34,
      chinLabel: 'chapter 01',
      placeholderLabel: 'FOTO UTAMA',
    });
    drawHandDoodle(contentLayer, 'daisy', 860, 210, 1.0, '#F59E0B');
    drawJoyfulTileFooter(contentLayer, 0, 1080, height, subtitle, date, isDark);

    // Tile 2
    const t2 = helpers.drawEditorialText(contentLayer, {
      id: 'title_2',
      text: title,
      x: 1160,
      y: 96,
      width: 920,
      fontSize: 66,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    const s2 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'secondary_photo',
      x: 1245,
      y: 250,
      width: 750,
      height: 830,
      maskShape: 'arch',
      cornerRadius: 34,
      chinLabel: 'chapter 02',
      placeholderLabel: 'FOTO SEKUNDER',
    });
    drawHandDoodle(contentLayer, 'sparkle4', 1210, 880, 1.0, '#FB7185');
    drawJoyfulTileFooter(contentLayer, 1, 1080, height, subtitle, date, isDark);

    // Tile 3
    const t3 = helpers.drawEditorialText(contentLayer, {
      id: 'title_3',
      text: title,
      x: 2240,
      y: 96,
      width: 920,
      fontSize: 66,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });
    const s3 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'detail_photo',
      x: 2325,
      y: 250,
      width: 750,
      height: 830,
      cornerRadius: 34,
      chinLabel: 'chapter 03',
      placeholderLabel: 'FOTO DETAIL',
    });
    drawHandDoodle(contentLayer, 'heart', 3010, 260, 1.0, '#F43F5E', 12);
    drawJoyfulTileFooter(contentLayer, 2, 1080, height, subtitle, date, isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [s1, s2, s3, t1, t2, t3];
  },

  renderSlide(stage, { width, height, seamColor, seamTop, seamBottom, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    const { isDark, inkColor } = helpers.drawRomanticBackdrop(
      bgLayer,
      width,
      height,
      seamTop?.color ?? seamColor ?? '#93C5FD',
      seamBottom?.color ?? '#E8F3FF'
    );

    const titleNode = helpers.drawEditorialText(contentLayer, {
      id: 'slide_title',
      text: 'Warm & Bright',
      x: 80,
      y: 96,
      width: width - 160,
      fontSize: 66,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: inkColor,
      align: 'center',
    });

    const card = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'slide_photo',
      x: 165,
      y: 250,
      width: 750,
      height: 830,
      cornerRadius: 34,
      chinLabel: 'warm memory',
      placeholderLabel: 'SLIDE FOTO',
    });

    drawHandDoodle(contentLayer, 'daisy', 860, 210, 1.0, '#F59E0B');
    drawJoyfulTileFooter(
      contentLayer,
      0,
      width,
      height,
      'Cerita kecil di hari cerah yang selalu bikin tersenyum.',
      '20 Des 2026',
      isDark
    );

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [card, titleNode];
  },
};
