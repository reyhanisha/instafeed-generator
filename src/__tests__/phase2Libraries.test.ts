import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('konva', () => ({ default: {} }));

import { detectAssetType, sanitizeAssetId } from '../engine/assetManager';
import { detectFontFormat, sanitizeFontFamilyName } from '../engine/fontManager';
import { applyMaskClip, MASK_SHAPE_OPTIONS } from '../engine/maskShapes';
import {
  BUILT_IN_PIXEL_STICKERS,
  createPixelWashiSvg,
  pixelGridToSvg,
} from '../engine/pixelArtProps';
import { ThemeRegistry } from '../engine/themeRegistry';
import { registerBuiltInThemes } from '../themes/builtInThemes';

describe('Fase 2: Masking, Font Manager, Asset Library & Built-in Themes', () => {
  beforeEach(() => {
    ThemeRegistry.clear();
  });

  it('registers all 14 built-in themes with valid slots, fields, and 2D renderSlide support', () => {
    registerBuiltInThemes();
    const all = ThemeRegistry.getAll();
    expect(all.map((t) => t.id)).toEqual([
      'fullbleed-first-pict-01',
      'fullbleed-pixel-horizon-01',
      'fullbleed-arch-aura-01',
      'poster-sky-glow-01',
      'poster-cobalt-aura-01',
      'poster-pure-float-01',
      'couple-cinema-01',
      'couple-letter-01',
      'couple-polaroid-01',
      'couple-photobooth-01',
      'couple-arch-01',
      'couple-diary-01',
      'editorial-warm-01',
      'gallery-plinth-3d-01',
      'voxel-cloud-diorama-3d-01',
      'aqua-arch-pool-3d-01',
      'retro-crt-desk-3d-01',
    ]);

    for (const theme of all) {
      expect(theme.slots.length).toBeGreaterThanOrEqual(1);
      expect(Array.isArray(theme.fields)).toBe(true);
      expect(theme.defaultTopColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.defaultBottomColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      if (theme.engine === '2d') {
        expect(typeof theme.renderSlide).toBe('function');
      }
    }
  });

  it('sanitizes asset IDs and detects supported asset & font formats', () => {
    expect(sanitizeAssetId('Bunga Putih! (01).png')).toBe('bunga_putih_01');
    expect(detectAssetType('sticker.PNG')).toBe('sticker_png');
    expect(detectAssetType('ornamen.svg')).toBe('svg');
    expect(detectAssetType('camera.glb')).toBe('model_glb');
    expect(detectAssetType('notes.txt')).toBeNull();

    expect(detectFontFormat('Playfair.ttf')).toBe('truetype');
    expect(detectFontFormat('Inter.OTF')).toBe('opentype');
    expect(detectFontFormat('Mono.woff2')).toBe('woff2');
    expect(detectFontFormat('bad.exe')).toBeNull();
    expect(sanitizeFontFamilyName('Playfair-Bold.woff2')).toBe('Playfair-Bold');
  });

  it('invokes CanvasRenderingContext2D clip path for all mask presets', () => {
    expect(MASK_SHAPE_OPTIONS.map((o) => o.value)).toEqual([
      'rect',
      'arch',
      'wave',
      'torn',
      'stamp',
      'pill',
      'scallop',
      'blob',
    ]);

    for (const preset of MASK_SHAPE_OPTIONS) {
      const mockCtx = {
        beginPath: vi.fn(),
        closePath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        quadraticCurveTo: vi.fn(),
        bezierCurveTo: vi.fn(),
        arc: vi.fn(),
        rect: vi.fn(),
        roundRect: vi.fn(),
        clip: vi.fn(),
      } as unknown as CanvasRenderingContext2D;

      applyMaskClip(mockCtx, 400, 500, { maskShape: preset.value, cornerRadius: 12 });
      expect(mockCtx.beginPath).toHaveBeenCalledTimes(1);
      expect(mockCtx.closePath).toHaveBeenCalledTimes(1);
      expect(mockCtx.clip).toHaveBeenCalledTimes(1);
    }
  });

  it('converts pixel-art grids and built-in pixel stickers to crisp SVGs', () => {
    expect(BUILT_IN_PIXEL_STICKERS).toHaveLength(10);
    expect(BUILT_IN_PIXEL_STICKERS[0].id).toBe('pixel_heart');
    expect(BUILT_IN_PIXEL_STICKERS[9].id).toBe('pixel_washi_sky');

    for (const sticker of BUILT_IN_PIXEL_STICKERS) {
      expect(sticker.svg).toContain('shape-rendering="crispEdges"');
      expect(sticker.svg).toContain('<rect ');
    }

    const customSvg = pixelGridToSvg(['.o.', 'oao', '.o.'], { o: '#1E3A8A', a: '#60A5FA' }, 10);
    expect(customSvg).toContain('viewBox="0 0 30 30"');
    expect(customSvg).toContain('fill="#60A5FA"');

    const washiSvg = createPixelWashiSvg('#3B82F6', '#FFFFFF', 4, 2, 8);
    expect(washiSvg).toContain('viewBox="0 0 32 16"');
  });
});
