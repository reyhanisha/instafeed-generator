import Konva from 'konva';
import {
  drawBrandFrameChrome,
  drawGoldOrnateFrame,
  drawPremiumCobaltBackdrop,
  drawPremiumHeader,
} from '../engine/premiumProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Premium Single-Post #6: Dual Portrait Gold Frame (1080 x 1350)
 * Inspired by "Selamat & Sukses Wisudawan":
 * Two side-by-side ornate metallic gold portrait frames over luminous Royal Cobalt,
 * calligraphic "Selamat & Sukses" header, and crisp white nameplates.
 */
export const premiumDualFrameTheme: ThemePlugin = {
  id: 'premium-dual-01',
  name: 'Dual Portrait Gold Frame',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1742DC',
  defaultBottomColor: '#051159',
  slots: [
    { id: 'left_portrait', label: 'Foto Kiri', required: true },
    { id: 'right_portrait', label: 'Foto Kanan', required: true },
  ],
  fields: [
    { id: 'greeting', label: 'Judul Utama (Script)', default: 'Selamat & Sukses' },
    { id: 'subtitle', label: 'Keterangan', default: 'WISUDAWAN & PURNABAKTI PERIODE 2026' },
    { id: 'left_name', label: 'Nama Kiri', default: 'Nama Lengkap 1, S.T.' },
    { id: 'right_name', label: 'Nama Kanan', default: 'Nama Lengkap 2, S.T.' },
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
      { spotlightX: width * 0.5, spotlightY: height * 0.45 }
    );

    // Subtle gold celebration confetti dots
    for (let i = 0; i < 24; i++) {
      const cx = 80 + (((i * 197) % 920));
      const cy = 140 + (((i * 313) % 960));
      bgLayer.add(
        new Konva.Rect({
          x: cx,
          y: cy,
          width: 12,
          height: 7,
          rotation: (i * 37) % 180,
          fill: accentColor,
          opacity: 0.42,
          listening: false,
        })
      );
    }

    const headers = drawPremiumHeader(contentLayer, helpers, {
      scriptId: 'greeting',
      scriptText: texts.greeting || 'Selamat & Sukses',
      titleId: 'subtitle',
      titleText: (texts.subtitle || 'WISUDAWAN & PURNABAKTI PERIODE 2026').toUpperCase(),
      x: 64,
      y: 124,
      width: width - 128,
      align: 'center',
      titleSize: 28,
      titleColor: accentColor,
    });

    const f1 = drawGoldOrnateFrame(contentLayer, helpers, {
      slotId: 'left_portrait',
      x: 72,
      y: 350,
      width: 440,
      height: 580,
      label: texts.left_name || 'Nama Lengkap 1, S.T.',
      sublabel: 'Teknik Elektro',
    });

    const f2 = drawGoldOrnateFrame(contentLayer, helpers, {
      slotId: 'right_portrait',
      x: width - 72 - 440,
      y: 440,
      width: 440,
      height: 580,
      label: texts.right_name || 'Nama Lengkap 2, S.T.',
      sublabel: 'Teknik Sipil',
    });

    drawBrandFrameChrome(chromeLayer, width, height, {
      bottomLeftHandle: texts.handle || '@igmemory.studio',
      accentColor,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(chromeLayer);

    return [...headers, f1, f2];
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
