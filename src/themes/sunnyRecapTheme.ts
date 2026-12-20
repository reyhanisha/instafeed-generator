import Konva from 'konva';
import {
  drawHandDoodle,
  drawHappyStickerTitle,
  drawJoyfulTileFooter,
  drawSoftPhotoCard,
  drawSunlitBackdrop,
} from '../engine/happyProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #2: Sunny Campus & Travel Recap (3240 x 1350)
 * Vibrant sky-blue/cobalt gradient, chunky white-outlined RECAP headline,
 * tilted pastel DAY pills, overlapping rounded polaroids & squiggly underlines.
 */
export const sunnyRecapTheme: ThemePlugin = {
  id: 'sunny-recap-01',
  name: 'Sunny Campus & Travel Recap',
  engine: '2d',
  defaultTopColor: '#3B6FD8',
  defaultBottomColor: '#CBE4FF',
  slots: [
    { id: 'recap_left_a', label: 'Kiri: Kartu Atas', required: true },
    { id: 'recap_left_b', label: 'Kiri: Kartu Bawah', required: false },
    { id: 'recap_center_a', label: 'Tengah: Kartu Kiri', required: true },
    { id: 'recap_center_b', label: 'Tengah: Kartu Kanan', required: false },
    { id: 'recap_right_hero', label: 'Kanan: Kartu Utama', required: true },
  ],
  fields: [
    { id: 'headline', label: 'Judul Besar', default: 'RECAP' },
    { id: 'day_left', label: 'Tag Kiri', default: 'DAY 15' },
    { id: 'day_center', label: 'Tag Tengah', default: 'DAY 14' },
    { id: 'day_right', label: 'Tag Kanan', default: 'DAY 13' },
    { id: 'caption', label: 'Cerita Singkat', default: 'Hari penuh tawa, jalan bareng, dan momen seru yang bikin kangen.' },
    { id: 'date', label: 'Bulan', default: 'Desember 2026' },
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

    const headline = texts.headline || 'RECAP';
    const caption =
      texts.caption || 'Hari penuh tawa, jalan bareng, dan momen seru yang bikin kangen.';
    const date = texts.date || 'Desember 2026';

    // Tile 1 (Left)
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_1',
      title: headline,
      pillText: texts.day_left || 'DAY 15',
      x: 80,
      y: 78,
      width: 920,
      fontSize: 82,
      fillColor: '#1E3A8A',
      pillColor: '#FF8A65',
    });

    const c1 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'recap_left_a',
      x: 130,
      y: 280,
      width: 490,
      height: 520,
      rotation: -4,
      tapeColor: 'rgba(147, 197, 253, 0.85)',
      placeholderLabel: 'RECAP 01',
    });
    const c2 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'recap_left_b',
      x: 465,
      y: 520,
      width: 485,
      height: 500,
      rotation: 4.5,
      tapeColor: 'rgba(253, 224, 71, 0.85)',
      placeholderLabel: 'RECAP 02',
    });
    drawHandDoodle(contentLayer, 'squiggly', 130, 1080, 1.3, '#FBBF24');
    drawHandDoodle(contentLayer, 'sparkle4', 860, 310, 1.1, '#FFFFFF');
    drawJoyfulTileFooter(contentLayer, 0, 1080, height, caption, date, isDark);

    // Tile 2 (Center)
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_2',
      title: headline,
      pillText: texts.day_center || 'DAY 14',
      x: 1160,
      y: 78,
      width: 920,
      fontSize: 82,
      fillColor: '#1E3A8A',
      pillColor: '#34D399',
    });

    const c3 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'recap_center_a',
      x: 1165,
      y: 330,
      width: 450,
      height: 590,
      rotation: -3,
      chinLabel: 'morning vibes',
      tapeColor: 'rgba(253, 224, 71, 0.85)',
      placeholderLabel: 'RECAP 03',
    });
    const c4 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'recap_center_b',
      x: 1625,
      y: 380,
      width: 450,
      height: 590,
      rotation: 3.2,
      chinLabel: 'good times',
      tapeColor: 'rgba(167, 243, 208, 0.85)',
      placeholderLabel: 'RECAP 04',
    });
    drawHandDoodle(contentLayer, 'daisy', 1565, 975, 1.0, '#FDE047');
    drawJoyfulTileFooter(contentLayer, 1, 1080, height, caption, date, isDark);

    // Tile 3 (Right)
    drawHappyStickerTitle(contentLayer, helpers, {
      id: 'hl_3',
      title: headline,
      pillText: texts.day_right || 'DAY 13',
      x: 2240,
      y: 78,
      width: 920,
      fontSize: 82,
      fillColor: '#1E3A8A',
      pillColor: '#A78BFA',
    });

    const c5 = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'recap_right_hero',
      x: 2330,
      y: 295,
      width: 740,
      height: 760,
      rotation: -1.8,
      chinLabel: 'best memory of the week',
      tapeColor: 'rgba(196, 181, 253, 0.85)',
      placeholderLabel: 'RECAP HERO',
    });
    drawHandDoodle(contentLayer, 'loopArrow', 2255, 430, 1.2, '#FFFFFF', 10);
    drawJoyfulTileFooter(contentLayer, 2, 1080, height, caption, date, isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [c1, c2, c3, c4, c5];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawSunlitBackdrop(bgLayer, width, height, seamColor || '#3B6FD8', '#CBE4FF');
    const card = drawSoftPhotoCard(contentLayer, helpers, {
      slotId: 'slide_photo',
      x: 90,
      y: 130,
      width: width - 180,
      height: height - 260,
      rotation: -1,
      chinLabel: 'sunny recap',
      tapeColor: 'rgba(253, 224, 71, 0.85)',
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [card];
  },
};
