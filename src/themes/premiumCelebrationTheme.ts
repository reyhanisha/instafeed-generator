import Konva from 'konva';
import {
  drawBrandFrameChrome,
  drawGoldPillBadge,
  drawPremiumCobaltBackdrop,
  drawPremiumHeader,
} from '../engine/premiumProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Premium Single-Post #4: Celebration & Event Stage (1080 x 1350)
 * Inspired by "Diesnatalis" / "Hari Besar":
 * Glowing luminous halo at top, calligraphic greeting + bold white/gold headline,
 * and a centered arch/stage group photo below.
 */
export const premiumCelebrationTheme: ThemePlugin = {
  id: 'premium-celebration-01',
  name: 'Celebration & Event Stage',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1742DC',
  defaultBottomColor: '#051159',
  slots: [
    { id: 'event_photo', label: 'Foto Kegiatan / Kebersamaan', required: true },
  ],
  fields: [
    { id: 'greeting', label: 'Pembuka (Script)', default: 'Selamat' },
    { id: 'headline', label: 'Judul Acara / Momen', default: 'DIES NATALIS\n& PERAYAAN BERSAMA' },
    { id: 'sub_badge', label: 'Keterangan Singkat', default: '20 Desember 2026' },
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
      { spotlightX: width * 0.5, spotlightY: height * 0.25 }
    );

    // Subtle luminous concentric celebration rings
    for (const r of [180, 260, 340]) {
      bgLayer.add(
        new Konva.Circle({
          x: width / 2,
          y: 340,
          radius: r,
          stroke: 'rgba(248, 223, 42, 0.14)',
          strokeWidth: 1.5,
          listening: false,
        })
      );
    }

    const headers = drawPremiumHeader(contentLayer, helpers, {
      scriptId: 'greeting',
      scriptText: texts.greeting || 'Selamat',
      titleId: 'headline',
      titleText: texts.headline || 'DIES NATALIS\n& PERAYAAN BERSAMA',
      x: 72,
      y: 120,
      width: width - 144,
      align: 'center',
      titleSize: 56,
      titleColor: accentColor,
    });

    drawGoldPillBadge(
      contentLayer,
      width / 2 - 170,
      360,
      texts.sub_badge || '20 Desember 2026',
      { width: 340, bgColor: '#FFFFFF', textColor: '#0A1647' }
    );

    // Arch stage photo with gold outline
    contentLayer.add(
      new Konva.Rect({
        x: 96,
        y: 454,
        width: width - 192,
        height: 750,
        cornerRadius: [420, 420, 24, 24],
        stroke: accentColor,
        strokeWidth: 4,
        fill: 'rgba(255,255,255,0.06)',
        listening: false,
      })
    );

    const photoSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'event_photo',
      x: 114,
      y: 472,
      width: width - 228,
      height: 714,
      maskShape: 'arch',
      placeholderLabel: 'FOTO ACARA / TIM',
      fillColor: '#0E2478',
      strokeColor: '#4E82FF',
    });

    drawBrandFrameChrome(chromeLayer, width, height, {
      bottomLeftHandle: texts.handle || '@igmemory.studio',
      accentColor,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(chromeLayer);

    return [...headers, photoSlot];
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
      cornerRadius: 20,
      placeholderLabel: 'SLIDE PHOTO',
    });
    drawBrandFrameChrome(chromeLayer, width, height, { accentColor });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(chromeLayer);
    return [slot];
  },
};
