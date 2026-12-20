import Konva from 'konva';
import {
  drawStickerHeadline,
  drawTileFooterBar,
  drawToneBackdrop,
  drawWashiTape,
} from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #4: Studio Window & Collage (3240 x 1350)
 * Retro design-tool window frames + floating context chips + overlapping tilted cards
 * over a twilight-plum to terracotta continuous tone gradient.
 */
export const retroStudioWindowTheme: ThemePlugin = {
  id: 'retro-studio-window-01',
  name: 'Studio Window & Collage',
  engine: '2d',
  defaultTopColor: '#3B2848',
  defaultBottomColor: '#7C3F4C',
  slots: [
    { id: 'win_left', label: 'Kiri: Jendela Studio', required: true },
    { id: 'win_center_a', label: 'Tengah: Kartu Atas', required: true },
    { id: 'win_center_b', label: 'Tengah: Kartu Bawah', required: false },
    { id: 'win_right', label: 'Kanan: Jendela Proof', required: false },
  ],
  fields: [
    { id: 'headline', label: 'Judul Besar', default: 'STUDIO' },
    { id: 'note', label: 'Catatan', default: 'Arsip visual yang disusun seperti meja kerja desainer.' },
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

    const headline = texts.headline || 'STUDIO';
    const note =
      texts.note || 'Arsip visual yang disusun seperti meja kerja desainer.';

    const drawWindowChrome = (x: number, y: number, w: number, h: number, title: string) => {
      const win = new Konva.Group({ x, y, listening: false });
      win.add(
        new Konva.Rect({
          x: 0,
          y: 0,
          width: w,
          height: h,
          cornerRadius: 10,
          fill: '#F7F4EC',
          stroke: '#1E1D1B',
          strokeWidth: 3,
          shadowColor: 'rgba(0,0,0,0.35)',
          shadowBlur: 22,
          shadowOffsetY: 10,
        })
      );
      win.add(
        new Konva.Rect({
          x: 0,
          y: 0,
          width: w,
          height: 44,
          cornerRadius: [10, 10, 0, 0],
          fill: '#232026',
        })
      );
      win.add(
        new Konva.Text({
          x: 18,
          y: 12,
          text: title,
          fontSize: 18,
          fontFamily: 'ui-monospace, Menlo, monospace',
          fill: '#F7F4EC',
          letterSpacing: 2,
        })
      );
      contentLayer.add(win);
    };

    // Tile 1: Retro Window
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_1',
      title: headline,
      badge: 'LAYER 01',
      x: 80,
      y: 78,
      width: 920,
      fontSize: 78,
      isDark,
    });
    drawWindowChrome(120, 260, 840, 820, 'CANVAS_01.RAW');
    const s1 = helpers.drawPhotoSlot(contentLayer, {
      id: 'win_left',
      x: 152,
      y: 332,
      width: 776,
      height: 716,
      placeholderLabel: 'WINDOW 01',
    });
    drawTileFooterBar(contentLayer, 0, 1080, height, note, '17', 'DES 2026', isDark);

    // Tile 2: Overlapping Tilted Cards + Floating Menu Chip
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_2',
      title: headline,
      badge: 'COLLAGE 02',
      x: 1160,
      y: 78,
      width: 920,
      fontSize: 78,
      isDark,
      accentColor: '#2B7A78',
    });

    const s2a = helpers.drawPhotoSlot(contentLayer, {
      id: 'win_center_a',
      x: 1200,
      y: 280,
      width: 740,
      height: 410,
      rotation: -2.5,
      cornerRadius: 8,
      placeholderLabel: 'CARD A',
    });
    const s2b = helpers.drawPhotoSlot(contentLayer, {
      id: 'win_center_b',
      x: 1280,
      y: 640,
      width: 740,
      height: 410,
      rotation: 2.5,
      cornerRadius: 8,
      placeholderLabel: 'CARD B',
    });
    drawWashiTape(contentLayer, 1620, 285, 160, -4, 'rgba(243, 201, 75, 0.8)');
    drawTileFooterBar(contentLayer, 1, 1080, height, note, '16', 'DES 2026', isDark);

    // Tile 3: Archival Window + Stamp
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_3',
      title: headline,
      badge: 'PROOF 03',
      x: 2240,
      y: 78,
      width: 920,
      fontSize: 78,
      isDark,
    });
    drawWindowChrome(2280, 260, 840, 820, 'EXPORT_FINAL.PNG');
    const s3 = helpers.drawPhotoSlot(contentLayer, {
      id: 'win_right',
      x: 2312,
      y: 332,
      width: 776,
      height: 716,
      maskShape: 'arch',
      placeholderLabel: 'PROOF ARCH',
    });
    drawTileFooterBar(contentLayer, 2, 1080, height, note, '15', 'DES 2026', isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [s1, s2a, s2b, s3];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawToneBackdrop(bgLayer, width, height, seamColor || '#3B2848', '#7C3F4C', {
      grain: true,
    });

    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 96,
      y: 140,
      width: width - 192,
      height: height - 280,
      cornerRadius: 10,
      placeholderLabel: 'STUDIO SLIDE',
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [slot];
  },
};
