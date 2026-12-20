import Konva from 'konva';
import {
  drawBrandFrameChrome,
  drawGoldPillBadge,
  drawPremiumCobaltBackdrop,
} from '../engine/premiumProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Premium Single-Post #2: Editorial Story & News (1080 x 1350)
 * Inspired by "Apa Kabar Indonesia?" & "Sumatra Blackout":
 * Bold Sunburst Gold headline, crisp white long-form narrative, atmospheric photo card,
 * and "Swipe left ->" indicator.
 */
export const premiumEditorialStoryTheme: ThemePlugin = {
  id: 'premium-editorial-01',
  name: 'Editorial Story & News',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1742DC',
  defaultBottomColor: '#051159',
  slots: [
    { id: 'bg_photo', label: 'Foto Ilustrasi / Suasana', required: true },
  ],
  fields: [
    { id: 'headline', label: 'Headline Utama (Emas)', default: 'Apa Kabar\nCerita Kita?' },
    { id: 'lead_tag', label: 'Sub-Tag Kuning', default: 'Sorotan Utama · Edisi Khusus' },
    {
      id: 'body',
      label: 'Paragraf Cerita',
      default:
        'Setiap perjalanan menyimpan sudut pandang yang layak diceritakan ulang dengan rapi.\n\nNarasi ini merangkum catatan singkat di balik layar agar tidak sekadar lewat di lini masa.',
    },
    { id: 'cta', label: 'Ajakan Slide', default: 'Swipe left →' },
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
      { spotlightX: width * 0.5, spotlightY: height * 0.3 }
    );

    // Atmospheric inset photo card at bottom-half with dark royal-blue overlay
    const photoSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'bg_photo',
      x: 72,
      y: 780,
      width: width - 144,
      height: 410,
      cornerRadius: 18,
      placeholderLabel: 'FOTO ILUSTRASI',
      fillColor: '#0D226E',
      strokeColor: accentColor,
    });

    const headlineNode = helpers.drawEditorialText(contentLayer, {
      id: 'headline',
      text: texts.headline || 'Apa Kabar\nCerita Kita?',
      x: 72,
      y: 132,
      width: width - 144,
      fontSize: 82,
      fontFamily: '"Fraunces", "Newsreader", Georgia, serif',
      fontStyle: 'bold',
      fill: accentColor,
      lineHeight: 1.05,
    });

    drawGoldPillBadge(
      contentLayer,
      72,
      328,
      texts.lead_tag || 'Sorotan Utama · Edisi Khusus',
      { width: 420, bgColor: accentColor }
    );

    const bodyNode = helpers.drawEditorialText(contentLayer, {
      id: 'body',
      text:
        texts.body ||
        'Setiap perjalanan menyimpan sudut pandang yang layak diceritakan ulang dengan rapi.\n\nNarasi ini merangkum catatan singkat di balik layar agar tidak sekadar lewat di lini masa.',
      x: 72,
      y: 412,
      width: width - 144,
      fontSize: 30,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fill: '#FFFFFF',
      lineHeight: 1.48,
    });

    const ctaNode = helpers.drawEditorialText(contentLayer, {
      id: 'cta',
      text: texts.cta || 'Swipe left →',
      x: 72,
      y: 1205,
      width: width - 144,
      fontSize: 24,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: accentColor,
      align: 'right',
    });

    drawBrandFrameChrome(chromeLayer, width, height, {
      bottomLeftHandle: texts.handle || '@igmemory.studio',
      accentColor,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(chromeLayer);

    return [photoSlot, headlineNode, bodyNode, ctaNode];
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
