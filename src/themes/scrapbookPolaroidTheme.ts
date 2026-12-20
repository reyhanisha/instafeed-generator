import Konva from 'konva';
import {
  drawPolaroidCard,
  drawStickerHeadline,
  drawTileFooterBar,
  drawToneBackdrop,
} from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #1: Polaroid & Washi Scrapbook (3240 x 1350)
 * Self-contained 3-tile Polaroid collages with pastel washi tape, star pins,
 * and sticker-outlined display headlines over a continuous seamTop -> seamBottom tone.
 */
export const scrapbookPolaroidTheme: ThemePlugin = {
  id: 'scrapbook-polaroid-01',
  name: 'Polaroid & Washi Scrapbook',
  engine: '2d',
  defaultTopColor: '#0F223D',
  defaultBottomColor: '#1F436E',
  slots: [
    { id: 'left_a', label: 'Kiri: Polaroid Atas', required: true },
    { id: 'left_b', label: 'Kiri: Polaroid Bawah', required: false },
    { id: 'center_a', label: 'Tengah: Polaroid Kiri', required: true },
    { id: 'center_b', label: 'Tengah: Polaroid Kanan', required: false },
    { id: 'right_a', label: 'Kanan: Polaroid Utama', required: true },
  ],
  fields: [
    { id: 'headline', label: 'Judul Besar', default: 'RECAP' },
    { id: 'badge_left', label: 'Tag Kiri', default: 'DAY 15' },
    { id: 'badge_center', label: 'Tag Tengah', default: 'DAY 14' },
    { id: 'badge_right', label: 'Tag Kanan', default: 'DAY 13' },
    { id: 'note', label: 'Catatan Bawah', default: 'Momen singkat yang dirangkai pelan bersama tim di lapangan.' },
    { id: 'month_year', label: 'Bulan / Tahun', default: 'DES 2026' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    const { isDark } = drawToneBackdrop(
      bgLayer,
      width,
      height,
      seamTop.color,
      seamBottom.color,
      { grain: true }
    );

    const headline = texts.headline || 'RECAP';
    const monthYear = texts.month_year || 'DES 2026';
    const note =
      texts.note || 'Momen singkat yang dirangkai pelan bersama tim di lapangan.';

    // Tile 1 (Left 0..1080): Stacked tilted Polaroids + star pin
    drawStickerHeadline(contentLayer, helpers, {
      id: 'headline_left',
      title: headline,
      badge: texts.badge_left || 'DAY 15',
      x: 80,
      y: 86,
      width: 920,
      fontSize: 82,
      isDark,
      accentColor: '#D95338',
    });

    const p1 = drawPolaroidCard(contentLayer, helpers, {
      slotId: 'left_a',
      x: 130,
      y: 280,
      width: 480,
      height: 520,
      rotation: -4,
      tapeColor: 'rgba(130, 180, 226, 0.78)',
      placeholderLabel: 'POLAROID 01',
    });
    const p2 = drawPolaroidCard(contentLayer, helpers, {
      slotId: 'left_b',
      x: 470,
      y: 520,
      width: 480,
      height: 500,
      rotation: 5,
      tapeColor: 'rgba(235, 195, 118, 0.82)',
      starColor: '#F3C94B',
      placeholderLabel: 'POLAROID 02',
    });
    drawTileFooterBar(contentLayer, 0, 1080, height, note, '15', monthYear, isDark);

    // Tile 2 (Center 1080..2160): Side-by-side Polaroid pair
    drawStickerHeadline(contentLayer, helpers, {
      id: 'headline_center',
      title: headline,
      badge: texts.badge_center || 'DAY 14',
      x: 1160,
      y: 86,
      width: 920,
      fontSize: 82,
      isDark,
      accentColor: '#2B7A78',
    });

    const p3 = drawPolaroidCard(contentLayer, helpers, {
      slotId: 'center_a',
      x: 1160,
      y: 340,
      width: 450,
      height: 570,
      rotation: -3,
      tapeColor: 'rgba(235, 195, 118, 0.82)',
      placeholderLabel: 'POLAROID 03',
    });
    const p4 = drawPolaroidCard(contentLayer, helpers, {
      slotId: 'center_b',
      x: 1620,
      y: 390,
      width: 450,
      height: 570,
      rotation: 3.5,
      tapeColor: 'rgba(165, 208, 178, 0.80)',
      starColor: '#F3C94B',
      placeholderLabel: 'POLAROID 04',
    });
    drawTileFooterBar(contentLayer, 1, 1080, height, note, '14', monthYear, isDark);

    // Tile 3 (Right 2160..3240): Hero Polaroid centerpiece
    drawStickerHeadline(contentLayer, helpers, {
      id: 'headline_right',
      title: headline,
      badge: texts.badge_right || 'DAY 13',
      x: 2240,
      y: 86,
      width: 920,
      fontSize: 82,
      isDark,
      accentColor: '#D95338',
    });

    const p5 = drawPolaroidCard(contentLayer, helpers, {
      slotId: 'right_a',
      x: 2330,
      y: 300,
      width: 740,
      height: 760,
      rotation: -1.8,
      tapeColor: 'rgba(130, 180, 226, 0.78)',
      starColor: '#F3C94B',
      placeholderLabel: 'POLAROID HERO',
    });
    drawTileFooterBar(contentLayer, 2, 1080, height, note, '13', monthYear, isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [p1, p2, p3, p4, p5];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawToneBackdrop(bgLayer, width, height, seamColor || '#0F223D', '#1F436E', {
      grain: true,
    });

    const card = drawPolaroidCard(contentLayer, helpers, {
      slotId: 'slide_photo',
      x: 90,
      y: 120,
      width: width - 180,
      height: height - 240,
      rotation: -1.2,
      tapeColor: 'rgba(130, 180, 226, 0.78)',
      placeholderLabel: 'SCRAPBOOK SLIDE',
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [card];
  },
};
