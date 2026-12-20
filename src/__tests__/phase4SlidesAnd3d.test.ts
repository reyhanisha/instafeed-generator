import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';

vi.mock('konva', () => ({ default: {} }));

import { createCanvasHelpers } from '../engine/canvasHelpers';
import { buildExportManifest } from '../engine/exportService';
import { buildThemePrompt } from '../engine/promptBuilder';
import { extractVideoExtension } from '../engine/slideRenderer';
import { ThemeRegistry } from '../engine/themeRegistry';
import { registerBuiltInThemes } from '../themes/builtInThemes';
import type { ProjectRecord } from '../types/studio';

describe('Fase 4: Multi-Slide Manifest, Video Pass-Through & 3D Engine', () => {
  beforeEach(() => {
    ThemeRegistry.clear();
  });

  it('builds complete PRD Section 6 export manifest with photos, pass-through videos, and video covers', () => {
    const dummyBlob = new Blob(['x'], { type: 'image/png' });
    const dummyVideo = new Blob(['v'], { type: 'video/mp4' });

    const project: ProjectRecord = {
      id: 1,
      title: '19 Des - KKN Visit',
      themeId: 'editorial-warm-01',
      seamTopConfig: { color: '#F4EFE6', type: 'smooth-gradient', height: 180 },
      seamBottomConfig: { color: '#E5DDD0', type: 'smooth-gradient', height: 180 },
      canvasOverrides: {},
      slotsMedia: {},
      texts: {},
      slides: {
        right: [
          { id: 'r2', kind: 'photo', blob: dummyBlob, styleMode: 'themed' },
          {
            id: 'r3',
            kind: 'video',
            blob: dummyVideo,
            coverBlob: dummyBlob,
            fileName: 'clip.mp4',
          },
        ],
        center: [],
        left: [{ id: 'l2', kind: 'photo', blob: dummyBlob, styleMode: 'original' }],
      },
      captions: { right: 'Kanan', center: 'Tengah', left: 'Kiri' },
      updatedAt: Date.now(),
    };

    const manifest = buildExportManifest(project);
    expect(manifest.map((m) => m.fileName)).toEqual([
      '01_Kanan_Slide1_Cover.png',
      '01_Kanan_Slide2.png',
      '01_Kanan_Slide3_Video.mp4',
      '01_Kanan_Slide3_VideoCover.png',
      '02_Tengah_Slide1_Cover.png',
      '03_Kiri_Slide1_Cover.png',
      '03_Kiri_Slide2.png',
      'captions.txt',
    ]);
  });

  it('extracts video extensions accurately from filename or MIME type', () => {
    expect(extractVideoExtension('clip.MOV', 'video/quicktime')).toBe('.mov');
    expect(extractVideoExtension('clip.webm', 'video/webm')).toBe('.webm');
    expect(extractVideoExtension(undefined, 'video/quicktime')).toBe('.mov');
    expect(extractVideoExtension(undefined, undefined)).toBe('.mp4');
  });

  it('registers built-in 3D theme gallery-plinth-3d-01 and emits Three.js prompt contract', () => {
    registerBuiltInThemes();
    const theme3d = ThemeRegistry.get('gallery-plinth-3d-01');
    expect(theme3d).toBeDefined();
    expect(theme3d?.engine).toBe('3d');

    const prompt3d = buildThemePrompt({
      themeName: 'Monolith 3D',
      themeId: 'monolith-3d-01',
      engine: '3d',
      artDirection: 'warm-minimalist',
      seamTopColor: '#F4EFE6',
      seamBottomColor: '#1B1917',
      slotCount: 3,
      slotStyleNotes: '3 frame 3D',
      textFields: [{ id: 'title', label: 'Judul', defaultValue: 'ACT 01' }],
      selectedAssetIds: [],
      selectedFonts: [],
      extraNotes: '',
    });

    expect(prompt3d).toContain('window.THREE');
    expect(prompt3d).toContain('threeHelpers.createPhotoFrame3D');
  });

  it('registers 3 new distinct built-in 3D themes and builds Three.js scene objects cleanly', () => {
    registerBuiltInThemes();
    const ids3d = [
      'gallery-plinth-3d-01',
      'voxel-cloud-diorama-3d-01',
      'aqua-arch-pool-3d-01',
      'retro-crt-desk-3d-01',
    ];

    const formats = new Set<string>();
    const dummyHelpers = createCanvasHelpers({ photos: {}, overrides: {} });

    for (const id of ids3d) {
      const theme = ThemeRegistry.get(id);
      expect(theme).toBeDefined();
      expect(theme?.engine).toBe('3d');
      formats.add(theme?.format ?? 'grid3');

      const scene = new THREE.Scene();
      theme?.renderBanner(scene, {
        width: 1080,
        height: 1350,
        photos: {},
        texts: {},
        seamTop: { color: theme.defaultTopColor, type: 'smooth-gradient', height: 180 },
        seamBottom: { color: theme.defaultBottomColor, type: 'smooth-gradient', height: 180 },
        helpers: dummyHelpers,
      });

      expect(scene.children.length).toBeGreaterThanOrEqual(4);
    }

    expect(formats.size).toBe(3); // single, grid2, grid3
  });
});
