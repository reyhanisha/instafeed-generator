import Konva from 'konva';
import {
  drawHandDoodle,
  drawJoyfulTileFooter,
  drawSunlitBackdrop,
} from '../engine/happyProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #6: Dreamy Pebble Collage (3240 x 1350)
 * Lavender Cloud -> Sky Breeze pastel gradient, organic blob pebble cutouts,
 * delicate hand-drawn ribbons & sparkles, and airy poetic captions.
 */
export const dreamyPebbleTheme: ThemePlugin = {
  id: 'dreamy-pebble-01',
  name: 'Dreamy Pebble Collage',
  engine: '2d',
  defaultTopColor: '#E7E0FF',
  defaultBottomColor: '#CBE4FF',
  slots: [
    { id: 'pebble_left', label: 'Kiri: Pebble Organik', required: true },
    { id: 'pebble_center', label: 'Tengah: Pebble Organik', required: true },
    { id: 'pebble_right', label: 'Kanan: Pebble Organik', required: false },
  ],
  fields: [
    { id: 'title', label: 'Judul Lembut', default: 'Daydreaming' },
    { id: 'caption', label: 'Catatan', default: 'Langit cerah, langkah ringan, dan hati yang penuh syukur.' },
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

    const title = texts.title || 'Daydreaming';
    const caption =
      texts.caption || 'Langit cerah, langkah ringan, dan hati yang penuh syukur.';
    const date = texts.date || '20 Des 2026';

    const specs = [
      { id: 'pebble_left', col: 0 as const, x: 160, y: 245, w: 760, h: 830, tag: '01' },
      { id: 'pebble_center', col: 1 as const, x: 1240, y: 235, w: 760, h: 840, tag: '02' },
      { id: 'pebble_right', col: 2 as const, x: 2320, y: 245, w: 760, h: 830, tag: '03' },
    ];

    const nodes: Konva.Node[] = [];

    for (const sp of specs) {
      const baseX = sp.col * 1080;
      const tNode = helpers.drawEditorialText(contentLayer, {
        id: `title_${sp.tag}`,
        text: title,
        x: baseX + 80,
        y: 102,
        width: 920,
        fontSize: 66,
        fontFamily: '"Fraunces", Georgia, serif',
        fontStyle: 'bold',
        fill: inkColor,
        align: 'center',
      });
      const slot = helpers.drawPhotoSlot(contentLayer, {
        id: sp.id,
        x: sp.x,
        y: sp.y,
        width: sp.w,
        height: sp.h,
        maskShape: 'blob',
        placeholderLabel: `PEBBLE · ${sp.tag}`,
      });
      drawHandDoodle(contentLayer, 'sparkle4', baseX + 840, 230, 1.1, '#8B5CF6');
      drawHandDoodle(contentLayer, 'ribbon', baseX + 120, 185, 0.9, '#60A5FA');
      drawJoyfulTileFooter(contentLayer, sp.col, 1080, height, caption, date, isDark);
      nodes.push(slot, tNode);
    }

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return nodes;
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawSunlitBackdrop(bgLayer, width, height, seamColor || '#E7E0FF', '#CBE4FF');
    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 100,
      y: 130,
      width: width - 200,
      height: height - 260,
      maskShape: 'blob',
      placeholderLabel: 'PEBBLE SLIDE',
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [slot];
  },
};
