import Konva from 'konva';
import type { ThemePlugin } from '../types/studio';

/**
 * Built-in Theme #8: Raw Zine Broadsheet (3240 x 1350)
 * Kraft-bone paper (#EAE2D3), bold 4px charcoal structural rules (#171615),
 * solid ink headline ribbon, and dynamic tilted torn-paper center slot.
 */
export const brutalistPosterTheme: ThemePlugin = {
  id: 'brutalist-poster-01',
  name: 'Raw Zine Broadsheet',
  engine: '2d',
  defaultTopColor: '#EAE2D3',
  defaultBottomColor: '#DDD2BF',
  slots: [
    { id: 'lead_photo', label: 'Foto Utama (Kiri)', required: true },
    { id: 'mid_photo', label: 'Foto Tengah (Torn Miring)', required: false },
    { id: 'side_photo', label: 'Foto Kanan (Tinggi)', required: false },
  ],
  fields: [
    { id: 'vol', label: 'Volume', default: 'VOL. 03 / BROADSHEET' },
    { id: 'headline', label: 'Headline Pita Hitam', default: 'RAW MEMORY ARCHIVE' },
    { id: 'subline', label: 'Subjudul', default: 'DOKUMENTASI LAPANGAN · CETAKAN TERBATAS' },
    { id: 'credit', label: 'Kredit', default: 'PRINTED OFFLINE · 2026' },
  ],

  renderBanner(stageOrScene, { width, height, texts, seamTop, seamBottom, helpers }) {
    const stage = stageOrScene as Konva.Stage;
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });
    const seamLayer = new Konva.Layer({ name: 'seam', listening: false });

    bgLayer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fill: '#EAE2D3',
        listening: false,
      })
    );

    // Bold 4px charcoal structural rules
    bgLayer.add(
      new Konva.Line({
        points: [80, 120, width - 80, 120],
        stroke: '#171615',
        strokeWidth: 4,
        listening: false,
      })
    );
    bgLayer.add(
      new Konva.Line({
        points: [80, height - 108, width - 80, height - 108],
        stroke: '#171615',
        strokeWidth: 4,
        listening: false,
      })
    );

    // Solid black headline ribbon
    bgLayer.add(
      new Konva.Rect({
        x: 1120,
        y: 168,
        width: 1100,
        height: 112,
        fill: '#171615',
        listening: false,
      })
    );

    const leadSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'lead_photo',
      x: 100,
      y: 170,
      width: 920,
      height: 1010,
      placeholderLabel: '01 · LEAD PHOTO',
      fillColor: '#DDD2BF',
      strokeColor: '#171615',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 100,
      y: 170,
      width: 920,
      height: 1010,
      style: 'hairline',
      strokeColor: '#171615',
      strokeWidth: 4,
    });

    const midSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'mid_photo',
      x: 1230,
      y: 430,
      width: 820,
      height: 680,
      rotation: -2.2,
      maskShape: 'torn',
      placeholderLabel: '02 · TORN CUTOUT',
      fillColor: '#DDD2BF',
      strokeColor: '#171615',
    });

    const sideSlot = helpers.drawPhotoSlot(contentLayer, {
      id: 'side_photo',
      x: 2320,
      y: 170,
      width: 810,
      height: 920,
      placeholderLabel: '03 · SIDE PLATE',
      fillColor: '#DDD2BF',
      strokeColor: '#171615',
    });

    const volNode = helpers.drawEditorialText(contentLayer, {
      id: 'vol',
      text: (texts.vol || 'VOL. 03 / BROADSHEET').toUpperCase(),
      x: 100,
      y: 72,
      width: 680,
      fontSize: 26,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fontStyle: 'bold',
      fill: '#171615',
      letterSpacing: 3,
    });

    const headlineNode = helpers.drawEditorialText(contentLayer, {
      id: 'headline',
      text: (texts.headline || 'RAW MEMORY ARCHIVE').toUpperCase(),
      x: 1150,
      y: 196,
      width: 1040,
      fontSize: 56,
      fontFamily: '"IBM Plex Sans", Inter, system-ui, sans-serif',
      fontStyle: 'bold',
      fill: '#EAE2D3',
      letterSpacing: 2,
    });

    const sublineNode = helpers.drawEditorialText(contentLayer, {
      id: 'subline',
      text: (texts.subline || 'DOKUMENTASI LAPANGAN · CETAKAN TERBATAS').toUpperCase(),
      x: 1120,
      y: 306,
      width: 1080,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#B84A39',
      letterSpacing: 2,
    });

    const creditNode = helpers.drawEditorialText(contentLayer, {
      id: 'credit',
      text: (texts.credit || 'PRINTED OFFLINE · 2026').toUpperCase(),
      x: 2320,
      y: 1135,
      width: 810,
      fontSize: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fill: '#171615',
      align: 'right',
      letterSpacing: 3,
    });

    helpers.drawSeam(seamLayer, width, height, seamTop, seamBottom);

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);
    stage.add(seamLayer);

    return [leadSlot, midSlot, sideSlot, volNode, headlineNode, sublineNode, creditNode];
  },

  renderSlide(stage, { width, height, seamColor, helpers }) {
    const bgLayer = new Konva.Layer({ name: 'background' });
    const contentLayer = new Konva.Layer({ name: 'content' });
    const overlayLayer = new Konva.Layer({ name: 'overlay', listening: false });

    bgLayer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width,
        height,
        fill: seamColor || '#EAE2D3',
      })
    );

    const slot = helpers.drawPhotoSlot(contentLayer, {
      id: 'slide_photo',
      x: 84,
      y: 108,
      width: width - 168,
      height: height - 216,
      placeholderLabel: 'BROADSHEET SLIDE',
    });

    helpers.drawFrameOverlay(overlayLayer, {
      x: 84,
      y: 108,
      width: width - 168,
      height: height - 216,
      style: 'hairline',
      strokeColor: '#171615',
      strokeWidth: 4,
    });

    stage.add(bgLayer);
    stage.add(contentLayer);
    stage.add(overlayLayer);

    return [slot];
  },
};
