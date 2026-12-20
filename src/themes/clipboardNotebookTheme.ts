import Konva from 'konva';
import {
  drawClipboardMount,
  drawSpiralNotebook,
  drawStickerHeadline,
  drawTileFooterBar,
  drawToneBackdrop,
  drawWoodenBoardFrame,
} from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #3: Clipboard, Notebook & Board (3240 x 1350)
 * Three distinct tactile stationery mounts across 3 columns:
 * Left = Clipboard (2 photos), Center = Spiral Notebook (1 photo), Right = Wooden Notice Board (2 photos).
 */
export const clipboardNotebookTheme: ThemePlugin = {
  id: 'clipboard-notebook-01',
  name: 'Clipboard, Notebook & Board',
  engine: '2d',
  defaultTopColor: '#18353D',
  defaultBottomColor: '#2C5355',
  slots: [
    { id: 'clip_top', label: 'Kiri: Clipboard Atas', required: true },
    { id: 'clip_bottom', label: 'Kiri: Clipboard Bawah', required: false },
    { id: 'notebook_photo', label: 'Tengah: Spiral Notebook', required: true },
    { id: 'board_top', label: 'Kanan: Wooden Board Atas', required: false },
    { id: 'board_bottom', label: 'Kanan: Wooden Board Bawah', required: false },
  ],
  fields: [
    { id: 'headline', label: 'Judul Besar', default: 'FIELD LOG' },
    { id: 'note', label: 'Catatan', default: 'Dokumentasi lapangan tersusun rapi dalam catatan harian.' },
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
      { grain: true, ruledLines: true }
    );

    const headline = texts.headline || 'FIELD LOG';
    const note =
      texts.note || 'Dokumentasi lapangan tersusun rapi dalam catatan harian.';

    // Tile 1: Clipboard
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_left',
      title: headline,
      badge: 'CLIP #01',
      x: 80,
      y: 78,
      width: 920,
      fontSize: 74,
      isDark,
    });
    const clipSlots = drawClipboardMount(contentLayer, helpers, {
      topSlotId: 'clip_top',
      bottomSlotId: 'clip_bottom',
      x: 150,
      y: 245,
      width: 780,
      height: 850,
    });
    drawTileFooterBar(contentLayer, 0, 1080, height, note, '15', 'DES 2026', isDark);

    // Tile 2: Spiral Notebook
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_center',
      title: headline,
      badge: 'NOTES #02',
      x: 1160,
      y: 78,
      width: 920,
      fontSize: 74,
      isDark,
      accentColor: '#2B7A78',
    });
    const nbSlot = drawSpiralNotebook(contentLayer, helpers, {
      slotId: 'notebook_photo',
      x: 1210,
      y: 270,
      width: 820,
      height: 800,
      rotation: -1.5,
    });
    drawTileFooterBar(contentLayer, 1, 1080, height, note, '14', 'DES 2026', isDark);

    // Tile 3: Wooden Notice Board Frame
    drawStickerHeadline(contentLayer, helpers, {
      id: 'hl_right',
      title: headline,
      badge: 'BOARD #03',
      x: 2240,
      y: 78,
      width: 920,
      fontSize: 74,
      isDark,
    });
    const boardSlots = drawWoodenBoardFrame(contentLayer, helpers, {
      topSlotId: 'board_top',
      bottomSlotId: 'board_bottom',
      x: 2310,
      y: 255,
      width: 780,
      height: 840,
    });
    drawTileFooterBar(contentLayer, 2, 1080, height, note, '13', 'DES 2026', isDark);

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(seamLayer);

    return [...clipSlots, nbSlot, ...boardSlots];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });

    drawToneBackdrop(bgLayer, width, height, seamColor || '#18353D', '#2C5355', {
      grain: true,
    });

    const nb = drawSpiralNotebook(contentLayer, helpers, {
      slotId: 'slide_photo',
      x: 90,
      y: 160,
      width: width - 180,
      height: height - 320,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    return [nb];
  },
};
