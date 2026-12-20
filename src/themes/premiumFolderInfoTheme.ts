import Konva from 'konva';
import {
  drawBrandFrameChrome,
  drawGoldPillBadge,
  drawPremiumCobaltBackdrop,
} from '../engine/premiumProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Premium Single-Post #3: Archival Folder & Info (1080 x 1350)
 * Inspired by "Informasi Beasiswa" / "Informasi Lomba":
 * Layered cream-parchment folder floating over glowing Royal Cobalt,
 * diagonal Sunburst Gold accent ribbon, embedded photo slot, and crisp period pill.
 */
export const premiumFolderInfoTheme: ThemePlugin = {
  id: 'premium-folder-01',
  name: 'Archival Folder & Info',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1742DC',
  defaultBottomColor: '#051159',
  slots: [
    { id: 'info_photo', label: 'Foto / Poster Pendukung', required: false },
  ],
  fields: [
    { id: 'script_label', label: 'Judul Atas (Script)', default: 'Informasi' },
    { id: 'main_title', label: 'Judul Folder', default: 'Beasiswa &\nPeluang Baru' },
    { id: 'period', label: 'Periode / Tanggal', default: 'Periode Desember 2026' },
    { id: 'handle', label: 'Handle / Akun', default: '@igmemory.studio' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const chromeLayer = new Konva.Layer({ name: 'chrome', listening: false });

    const { accentColor } = drawPremiumCobaltBackdrop(
      bgLayer,
      width,
      height,
      seamTop.color,
      seamBottom.color,
      { spotlightX: width * 0.5, spotlightY: height * 0.48 }
    );

    // Sweeping Sunburst Gold diagonal ribbon behind folder
    bgLayer.add(
      new Konva.Line({
        points: [0, 920, width, 620, width, 740, 0, 1040],
        closed: true,
        fill: accentColor,
        opacity: 0.92,
        listening: false,
      })
    );

    // Layered Cream-Parchment Folder
    const folder = new Konva.Group({ x: 110, y: 200, listening: false });
    // Back tab
    folder.add(
      new Konva.Rect({
        x: 40,
        y: 0,
        width: 280,
        height: 64,
        cornerRadius: [14, 14, 0, 0],
        fill: '#E5DEC9',
      })
    );
    // Back folder sheet
    folder.add(
      new Konva.Rect({
        x: 0,
        y: 42,
        width: 860,
        height: 760,
        cornerRadius: 22,
        fill: '#EFE9D6',
        shadowColor: 'rgba(0,0,0,0.4)',
        shadowBlur: 32,
        shadowOffsetY: 16,
      })
    );
    // Front folder pocket
    folder.add(
      new Konva.Rect({
        x: 0,
        y: 110,
        width: 860,
        height: 692,
        cornerRadius: 22,
        fill: '#FAF6E8',
        stroke: '#DED5BE',
        strokeWidth: 2,
      })
    );
    contentLayer.add(folder);

    const scriptNode = helpers.drawEditorialText(contentLayer, {
      id: 'script_label',
      text: texts.script_label || 'Informasi',
      x: 150,
      y: 340,
      width: 780,
      fontSize: 78,
      fontFamily: '"Great Vibes", Georgia, serif',
      fill: '#0A2299',
      align: 'center',
    });

    const titleNode = helpers.drawEditorialText(contentLayer, {
      id: 'main_title',
      text: texts.main_title || 'Beasiswa &\nPeluang Baru',
      x: 150,
      y: 426,
      width: 780,
      fontSize: 64,
      fontFamily: '"Fraunces", Georgia, serif',
      fontStyle: 'bold',
      fill: '#08175E',
      align: 'center',
      lineHeight: 1.08,
    });

    const photoSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'info_photo',
      x: 200,
      y: 610,
      width: 680,
      height: 340,
      cornerRadius: 14,
      placeholderLabel: 'FOTO / POSTER INFO',
      fillColor: '#E8E1CE',
      strokeColor: '#B8AF96',
    });

    drawGoldPillBadge(
      contentLayer,
      width / 2 - 200,
      1060,
      texts.period || 'Periode Desember 2026',
      { width: 400, bgColor: accentColor }
    );

    drawBrandFrameChrome(chromeLayer, width, height, {
      bottomLeftHandle: texts.handle || '@igmemory.studio',
      accentColor,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(chromeLayer);

    return [scriptNode, titleNode, photoSlot];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const chromeLayer = new Konva.Layer({ name: 'chrome', listening: false });

    const { accentColor } = drawPremiumCobaltBackdrop(
      bgLayer,
      width,
      height,
      seamColor || '#1742DC',
      '#051159'
    );
    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 72,
      y: 120,
      width: width - 144,
      height: height - 250,
      cornerRadius: 18,
      placeholderLabel: 'SLIDE PHOTO',
    });
    drawBrandFrameChrome(chromeLayer, width, height, { accentColor });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(chromeLayer);
    return [slot];
  },
};
