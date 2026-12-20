import Konva from 'konva';
import {
  drawBrandFrameChrome,
  drawPremiumCobaltBackdrop,
} from '../engine/premiumProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Premium Single-Post #5: Poster & Media Partner (1080 x 1350)
 * Inspired by "Media Partner / Technova":
 * Bold white + Sunburst Gold headline above a crisp floating white showcase frame
 * with sweeping gold ribbon accent behind it.
 */
export const premiumPosterShowcaseTheme: ThemePlugin = {
  id: 'premium-poster-01',
  name: 'Poster & Media Partner',
  engine: '2d',
  format: 'single',
  defaultTopColor: '#1742DC',
  defaultBottomColor: '#051159',
  slots: [
    { id: 'poster_photo', label: 'Poster / Pamflet / Foto 4:5', required: true },
  ],
  fields: [
    { id: 'title', label: 'Judul Besar', default: 'Media Partner' },
    { id: 'subtitle', label: 'Subjudul / Event', default: 'PROUDLY SUPPORTED BY IG MEMORY' },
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
      { spotlightX: width * 0.5, spotlightY: height * 0.55 }
    );

    // Dynamic curved Sunburst Gold accent ring behind showcase frame
    bgLayer.add(
      new Konva.Ring({
        x: 240,
        y: 1020,
        innerRadius: 190,
        outerRadius: 235,
        fill: accentColor,
        opacity: 0.92,
        listening: false,
      })
    );
    bgLayer.add(
      new Konva.Ring({
        x: width - 160,
        y: 420,
        innerRadius: 110,
        outerRadius: 140,
        fill: accentColor,
        opacity: 0.75,
        listening: false,
      })
    );

    const titleNode = helpers.drawEditorialText(contentLayer, {
      id: 'title',
      text: texts.title || 'Media Partner',
      x: 64,
      y: 114,
      width: width - 128,
      fontSize: 84,
      fontFamily: '"Plus Jakarta Sans", "Bricolage Grotesque", sans-serif',
      fontStyle: 'bold',
      fill: '#FFFFFF',
      align: 'center',
    });

    const subNode = helpers.drawEditorialText(contentLayer, {
      id: 'subtitle',
      text: (texts.subtitle || 'PROUDLY SUPPORTED BY IG MEMORY').toUpperCase(),
      x: 64,
      y: 218,
      width: width - 128,
      fontSize: 22,
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontStyle: 'bold',
      fill: accentColor,
      align: 'center',
      letterSpacing: 3,
    });

    // Floating white showcase device/poster bezel
    contentLayer.add(
      new Konva.Rect({
        x: 180,
        y: 280,
        width: 720,
        height: 900,
        cornerRadius: 28,
        fill: '#FFFFFF',
        shadowColor: 'rgba(0,0,0,0.45)',
        shadowBlur: 36,
        shadowOffsetY: 16,
        listening: false,
      })
    );

    const posterSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'poster_photo',
      x: 204,
      y: 304,
      width: 672,
      height: 852,
      cornerRadius: 18,
      placeholderLabel: 'POSTER / PAMFLET 4:5',
      fillColor: '#EBF0FA',
      strokeColor: '#94A3B8',
    });

    drawBrandFrameChrome(chromeLayer, width, height, {
      bottomLeftHandle: texts.handle || '@igmemory.studio',
      accentColor,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(chromeLayer);

    return [titleNode, subNode, posterSlot];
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
