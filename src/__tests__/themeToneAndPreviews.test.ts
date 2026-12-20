import { describe, expect, it, vi } from 'vitest';

vi.mock('konva', () => ({ default: {} }));

import { getFormatSpec } from '../engine/bannerEngine';
import { buildExportManifest } from '../engine/exportService';
import { PIXEL_SPRITES } from '../engine/pixelArtProps';
import { ROMANTIC_TONE_PRESETS } from '../engine/romanticProps';
import { CONTINUOUS_TONE_PRESETS, isHexDark, mixHex } from '../engine/tactileProps';
import type { ProjectRecord } from '../types/studio';

describe('Romantic Couple Tone Presets, Color Harmony & Single-Post Manifest', () => {
  it('computes hex luminance and blends mid-tones accurately', () => {
    expect(isHexDark('#5C1728')).toBe(true);
    expect(isHexDark('#F5E6E4')).toBe(false);
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });

  it('provides 10 cohesive blue-harmonized Romantic Tone Presets including pink, toska, and lilac', () => {
    expect(ROMANTIC_TONE_PRESETS.length).toBeGreaterThanOrEqual(10);
    expect(ROMANTIC_TONE_PRESETS[0]).toMatchObject({
      id: 'electric-azure',
      topColor: '#1D5BFF',
      bottomColor: '#0D32A8',
      accentColor: '#FFE14D',
    });
    const ids = ROMANTIC_TONE_PRESETS.map((p) => p.id);
    expect(ids).toContain('cotton-candy-sky');
    expect(ids).toContain('azure-tosca');
    expect(ids).toContain('periwinkle-lilac');
    expect(CONTINUOUS_TONE_PRESETS.length).toBe(6);
  });

  it('builds single-post 4:5 export manifest with 01_Slide1_Cover.png, extra slides, and caption.txt', () => {
    const dummyBlob = new Blob(['x'], { type: 'image/png' });
    const project: ProjectRecord = {
      id: 10,
      title: 'Dies Natalis',
      themeId: 'premium-celebration-01',
      format: 'single',
      seamTopConfig: { color: '#1742DC', type: 'smooth-gradient', height: 180 },
      seamBottomConfig: { color: '#051159', type: 'smooth-gradient', height: 180 },
      canvasOverrides: {},
      slotsMedia: {},
      texts: {},
      slides: {
        right: [{ id: 's2', kind: 'photo', blob: dummyBlob, styleMode: 'themed' }],
        center: [],
        left: [],
      },
      captions: { right: 'Single post caption', center: '', left: '' },
      updatedAt: Date.now(),
    };

    const manifest = buildExportManifest(project);
    expect(manifest.map((m) => m.fileName)).toEqual([
      '01_Slide1_Cover.png',
      '02_Slide2.png',
      'caption.txt',
    ]);
  });

  it('exposes crisp pixel-art sprites for zero-text romantic templates', () => {
    expect(Object.keys(PIXEL_SPRITES)).toEqual([
      'heart',
      'cloud',
      'sparkle',
      'camera',
      'flower',
      'bow',
      'star',
      'envelope',
    ]);
    for (const sprite of Object.values(PIXEL_SPRITES)) {
      expect(sprite.grid.length).toBeGreaterThanOrEqual(5);
      expect(Object.keys(sprite.palette).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('supports grid2 (2160x1350) and grid6 (3240x2700) format specs and export manifests', () => {
    const grid2 = getFormatSpec('grid2');
    expect(grid2.width).toBe(2160);
    expect(grid2.height).toBe(1350);
    expect(grid2.slices).toHaveLength(2);

    const grid6 = getFormatSpec('grid6');
    expect(grid6.width).toBe(3240);
    expect(grid6.height).toBe(2700);
    expect(grid6.slices.map((s) => s.fileName)).toEqual([
      '01_Bawah_Kanan.png',
      '02_Bawah_Tengah.png',
      '03_Bawah_Kiri.png',
      '04_Atas_Kanan.png',
      '05_Atas_Tengah.png',
      '06_Atas_Kiri.png',
    ]);

    const baseProject: ProjectRecord = {
      id: 12,
      title: 'Blue Toska Puzzle',
      themeId: 'couple-cinema-01',
      format: 'grid2',
      seamTopConfig: { color: '#2563EB', type: 'smooth-gradient', height: 180 },
      seamBottomConfig: { color: '#2DD4BF', type: 'smooth-gradient', height: 180 },
      canvasOverrides: {},
      slotsMedia: {},
      texts: {},
      slides: { right: [], center: [], left: [] },
      captions: { right: 'Caption', center: '', left: '' },
      updatedAt: Date.now(),
    };

    expect(buildExportManifest(baseProject).map((m) => m.fileName)).toEqual([
      '01_Slide1_Kiri.png',
      '02_Slide2_Kanan.png',
      'caption.txt',
    ]);

    expect(
      buildExportManifest({ ...baseProject, format: 'grid6' }).map((m) => m.fileName)
    ).toEqual([
      '01_Bawah_Kanan.png',
      '02_Bawah_Tengah.png',
      '03_Bawah_Kiri.png',
      '04_Atas_Kanan.png',
      '05_Atas_Tengah.png',
      '06_Atas_Kiri.png',
      'captions.txt',
    ]);
  });
});
