import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('konva', () => ({ default: {} }));

import { reorderUserOverlayNode } from '../engine/bannerEngine';
import { buildThemePrompt } from '../engine/promptBuilder';
import { applyMagicFloodErase, computeOpaqueBounds } from '../engine/stickerCutout';
import { UNIQUE_ROMANTIC_STICKERS } from '../engine/uniqueStickers';
import type { PlacedAsset, PlacedText } from '../types/studio';

function createMockCanvas(width: number, height: number, pixels: Uint8ClampedArray) {
  let current = new Uint8ClampedArray(pixels);
  const ctx = {
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(current),
    }),
    putImageData: (imgData: { data: Uint8ClampedArray }) => {
      current = new Uint8ClampedArray(imgData.data);
    },
  };
  return {
    canvas: {
      width,
      height,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement,
    getPixels: () => current,
  };
}

function setRgba(
  buf: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a: number
) {
  const idx = (y * width + x) * 4;
  buf[idx] = r;
  buf[idx + 1] = g;
  buf[idx + 2] = b;
  buf[idx + 3] = a;
}

describe('Sticker Cutout Studio: bounds, flood erase & offline AI model bundle', () => {
  it('computes tight opaque bounds and ignores transparent padding', () => {
    const w = 6;
    const h = 5;
    const buf = new Uint8ClampedArray(w * h * 4);
    // Single barely visible pixel below threshold (alpha=8) at (0,0) should be ignored
    setRgba(buf, w, 0, 0, 255, 255, 255, 8);
    // Opaque rectangle from (2,1) to (4,3)
    for (let y = 1; y <= 3; y += 1) {
      for (let x = 2; x <= 4; x += 1) {
        setRgba(buf, w, x, y, 37, 99, 235, 255);
      }
    }

    const bounds = computeOpaqueBounds(buf, w, h);
    expect(bounds).toEqual({
      minX: 2,
      minY: 1,
      maxX: 4,
      maxY: 3,
      width: 3,
      height: 3,
    });

    const emptyBuf = new Uint8ClampedArray(w * h * 4);
    expect(computeOpaqueBounds(emptyBuf, w, h)).toBeNull();
  });

  it('erases contiguous matching background via Magic Tap while keeping contrasting foreground intact', () => {
    const w = 5;
    const h = 5;
    const buf = new Uint8ClampedArray(w * h * 4);

    // Fill 5x5 with white background (245, 245, 245, 255)
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        setRgba(buf, w, x, y, 245, 245, 245, 255);
      }
    }
    // Put a dark blue subject ring/bar separating top-left from an inner pocket or center pixel
    for (let y = 1; y <= 3; y += 1) {
      setRgba(buf, w, 2, y, 20, 40, 120, 255);
    }
    setRgba(buf, w, 3, 2, 20, 40, 120, 255);

    const { canvas, getPixels } = createMockCanvas(w, h, buf);

    // Out-of-bounds returns false safely
    expect(applyMagicFloodErase(canvas, -1, 0, 30)).toBe(false);

    // Tap background at (0,0)
    const changed = applyMagicFloodErase(canvas, 0, 0, 30);
    expect(changed).toBe(true);

    const next = getPixels();
    // Background pixel (0,0) became transparent
    expect(next[(0 * w + 0) * 4 + 3]).toBe(0);
    // Foreground blue pixels stayed fully opaque
    expect(next[(2 * w + 2) * 4 + 3]).toBe(255);
    expect(next[(2 * w + 3) * 4 + 3]).toBe(255);

    // Re-tapping transparent pixel returns false
    expect(applyMagicFloodErase(canvas, 0, 0, 30)).toBe(false);
  });

  it('ships complete offline AI model manifest in public/imgly/resources.json', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/imgly/resources.json');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<
      string,
      { chunks?: Array<{ name?: string }> }
    >;
    const keys = Object.keys(manifest);
    expect(keys).toContain('/models/isnet_quint8');
    expect(keys).toContain('/onnxruntime-web/ort-wasm-simd-threaded.wasm');
    expect(keys).toContain('/onnxruntime-web/ort-wasm-simd-threaded.mjs');

    // Verify every referenced chunk file actually exists in public/imgly
    for (const key of keys) {
      for (const chunk of manifest[key].chunks || []) {
        expect(chunk.name).toBeTruthy();
        const chunkFile = path.resolve(process.cwd(), 'public/imgly', String(chunk.name));
        expect(fs.existsSync(chunkFile)).toBe(true);
      }
    }
  });

  it('pins onnxruntime-web to the exact peerDependency version required by @imgly/background-removal', () => {
    const imglyPkg = JSON.parse(
      fs.readFileSync(
        path.resolve(process.cwd(), 'node_modules/@imgly/background-removal/package.json'),
        'utf8'
      )
    ) as { peerDependencies?: Record<string, string> };
    const ortPkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'node_modules/onnxruntime-web/package.json'), 'utf8')
    ) as { version?: string };

    expect(ortPkg.version).toBe(imglyPkg.peerDependencies?.['onnxruntime-web']);
  });

  it('reorders cutout stickers and custom texts across unified user-overlays layer', () => {
    const assets: PlacedAsset[] = [
      { instanceId: 'a1', assetId: 'cutout_1', x: 100, y: 100, width: 200, height: 200, zOrder: 10 },
    ];
    const texts: PlacedText[] = [
      { id: 't1', text: 'US', x: 100, y: 100, fontSize: 120, fontFamily: 'Georgia', fill: '#FFFFFF', zOrder: 20 },
    ];

    // Move cutout forward so it overlaps in front of custom text "US"
    const forward = reorderUserOverlayNode(assets, texts, 'asset:a1', 'forward');
    expect(forward).not.toBeNull();
    expect(forward!.placedAssets[0].zOrder).toBeGreaterThan(forward!.placedTexts[0].zOrder!);

    // Moving backward returns cutout behind the custom text again
    const backward = reorderUserOverlayNode(
      forward!.placedAssets,
      forward!.placedTexts,
      'asset:a1',
      'backward'
    );
    expect(backward).not.toBeNull();
    expect(backward!.placedAssets[0].zOrder).toBeLessThan(backward!.placedTexts[0].zOrder!);
  });

  it('generates minimal-text Romantic Blue-White Poster prompts without busy card bloat', () => {
    const prompt = buildThemePrompt({
      themeName: 'Sky Aura Minimal',
      themeId: 'sky-aura-minimal-01',
      format: 'single',
      engine: '2d',
      artDirection: 'romantic-blue-white-poster',
      seamTopColor: '#F3F8FF',
      seamBottomColor: '#60A5FA',
      backdropStyle: 'radial-halo',
      slotCount: 1,
      slotStyleNotes: 'Foto arch lembut + ruang stiker cutout',
      textFields: [{ id: 'note', label: 'Tanggal', defaultValue: '21 · 12' }],
      selectedAssetIds: [],
      selectedFonts: [],
      extraNotes: '',
    });

    expect(prompt).toContain('FULL-BLEED + AWAN & SHAPE OVERLAY');
    expect(prompt).toContain('DILARANG menaruh kotak checklist');
  });

  it('provides 14 unique self-contained SVG stickers beyond pixel sprites', () => {
    expect(UNIQUE_ROMANTIC_STICKERS).toHaveLength(14);
    const ids = new Set<string>();
    for (const sticker of UNIQUE_ROMANTIC_STICKERS) {
      expect(ids.has(sticker.id)).toBe(false);
      ids.add(sticker.id);
      expect(sticker.svg).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(sticker.svg).toContain('viewBox="0 0 256 256"');
      expect(sticker.svg).not.toContain('<image');
      expect(sticker.svg).not.toContain('https://');
    }
    expect(ids.has('awan_fluffy_putih')).toBe(true);
    expect(ids.has('pita_satin_biru')).toBe(true);
    expect(ids.has('musik_player_mini')).toBe(true);
    expect(ids.has('kilau_flare_putih')).toBe(true);
  });
});
