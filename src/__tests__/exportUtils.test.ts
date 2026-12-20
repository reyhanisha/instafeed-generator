import { describe, expect, it, vi } from 'vitest';

vi.mock('konva', () => ({ default: {} }));

import {
  BANNER_HEIGHT,
  BANNER_WIDTH,
  SLICE_HEIGHT,
  SLICE_REGIONS,
  SLICE_WIDTH,
} from '../engine/bannerEngine';
import { formatCaptionsFile, sanitizeFolderName } from '../engine/exportService';

describe('Banner Split-Grid & Export Utilities', () => {
  it('defines exact 3240x1350 banner and 3x 1080x1350 slice regions in Right -> Center -> Left upload order', () => {
    expect(BANNER_WIDTH).toBe(3240);
    expect(BANNER_HEIGHT).toBe(1350);
    expect(SLICE_WIDTH).toBe(1080);
    expect(SLICE_HEIGHT).toBe(1350);

    expect(SLICE_REGIONS).toHaveLength(3);

    const [right, center, left] = SLICE_REGIONS;
    expect(right).toMatchObject({
      key: 'right',
      uploadOrder: 1,
      fileName: '01_Kanan_Slide1_Cover.png',
      x: 2160,
      y: 0,
      width: 1080,
      height: 1350,
    });
    expect(center).toMatchObject({
      key: 'center',
      uploadOrder: 2,
      fileName: '02_Tengah_Slide1_Cover.png',
      x: 1080,
      y: 0,
      width: 1080,
      height: 1350,
    });
    expect(left).toMatchObject({
      key: 'left',
      uploadOrder: 3,
      fileName: '03_Kiri_Slide1_Cover.png',
      x: 0,
      y: 0,
      width: 1080,
      height: 1350,
    });
  });

  it('sanitizes project titles into safe folder names', () => {
    expect(sanitizeFolderName('19 Des - KKN Visit')).toBe('19_Des_KKN_Visit');
    expect(sanitizeFolderName('  ***  ')).toBe('IG_Memory_Project');
    expect(sanitizeFolderName('Liburan: Bali / 2026')).toBe('Liburan_Bali_2026');
  });

  it('formats captions.txt with Kanan, Tengah, and Kiri sections', () => {
    const output = formatCaptionsFile('19 Des - KKN Visit', {
      right: 'Caption kanan',
      center: 'Caption tengah',
      left: 'Caption kiri',
    });

    expect(output).toContain('Proyek: 19 Des - KKN Visit');
    expect(output).toContain('[01] FEED KANAN (Upload #1)');
    expect(output).toContain('Caption kanan');
    expect(output).toContain('[02] FEED TENGAH (Upload #2)');
    expect(output).toContain('Caption tengah');
    expect(output).toContain('[03] FEED KIRI (Upload #3)');
    expect(output).toContain('Caption kiri');
  });
});
