import Konva from 'konva';
import {
  drawBrandFrameChrome,
  drawGoldPillBadge,
  drawPremiumCobaltBackdrop,
  drawPremiumHeader,
} from '../engine/premiumProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Premium Single-Post #1: Spotlight Hero & Profile (1080 x 1350)
 * Luminous cobalt spotlight behind a prominent portrait photo,
 * Great Vibes calligraphic greeting, bold white + gold typography, and clean bio card.
 */
export const premiumSpotlightTheme: ThemePlugin = {
  id: 'premium-spotlight-01',
  name: 'Spotlight Hero & Profile',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1742DC',
  defaultBottomColor: '#051159',
  slots: [
    { id: 'portrait_photo', label: 'Foto Profil / Tokoh Utama', required: true },
  ],
  fields: [
    { id: 'greeting', label: 'Kata Pembuka (Script)', default: 'Selamat' },
    { id: 'headline', label: 'Judul Utama', default: 'Atas Terpilihnya\n& Amanah Baru' },
    { id: 'person_name', label: 'Nama & Gelar', default: 'Nama Lengkap, S.T., M.T.' },
    { id: 'role_desc', label: 'Jabatan / Keterangan', default: 'Semoga senantiasa amanah dan membawa kemajuan bersama.' },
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
      { spotlightX: width * 0.68, spotlightY: height * 0.48 }
    );

    const headers = drawPremiumHeader(contentLayer, helpers, {
      scriptId: 'greeting',
      scriptText: texts.greeting || 'Selamat',
      titleId: 'headline',
      titleText: texts.headline || 'Atas Terpilihnya\n& Amanah Baru',
      x: 64,
      y: 120,
      width: 560,
      align: 'left',
      titleSize: 54,
      titleColor: '#FFFFFF',
    });

    // Portrait frame on right-center with soft glow
    contentLayer.add(
      new Konva.Rect({
        x: 520,
        y: 230,
        width: 500,
        height: 760,
        cornerRadius: 24,
        fill: 'rgba(255,255,255,0.08)',
        stroke: accentColor,
        strokeWidth: 3,
        listening: false,
      })
    );

    const portrait = helpers.drawPhotoSlot(contentLayer, {
      id: 'portrait_photo',
      x: 534,
      y: 244,
      width: 472,
      height: 732,
      cornerRadius: 18,
      placeholderLabel: 'FOTO PROFIL',
      fillColor: '#0E2478',
      strokeColor: '#4E82FF',
    });

    drawGoldPillBadge(contentLayer, 64, 410, texts.person_name || 'Nama Lengkap, S.T., M.T.', {
      width: 420,
      bgColor: accentColor,
    });

    const roleNode = helpers.drawEditorialText(contentLayer, {
      id: 'role_desc',
      text:
        texts.role_desc ||
        'Semoga senantiasa amanah dan membawa kemajuan bersama.',
      x: 64,
      y: 495,
      width: 420,
      fontSize: 28,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fill: 'rgba(255,255,255,0.9)',
      lineHeight: 1.45,
    });

    // White rounded quote card at bottom
    contentLayer.add(
      new Konva.Rect({
        x: 64,
        y: 1030,
        width: width - 128,
        height: 150,
        cornerRadius: 14,
        fill: 'rgba(255, 255, 255, 0.94)',
        shadowColor: 'rgba(0,0,0,0.35)',
        shadowBlur: 20,
        shadowOffsetY: 8,
        listening: false,
      })
    );
    contentLayer.add(
      new Konva.Text({
        x: 96,
        y: 1060,
        width: width - 192,
        text: '“Dedikasi, integritas, dan kontribusi nyata untuk langkah ke depan.”',
        fontSize: 26,
        fontFamily: '"Fraunces", Georgia, serif',
        fill: '#0A1647',
        align: 'center',
        lineHeight: 1.38,
        listening: false,
      })
    );

    drawBrandFrameChrome(chromeLayer, width, height, {
      bottomLeftHandle: texts.handle || '@igmemory.studio',
      accentColor,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(chromeLayer);

    return [...headers, portrait, roleNode];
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
