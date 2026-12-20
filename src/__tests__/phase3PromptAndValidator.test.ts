import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('konva', () => ({
  default: {
    Group: class {
      add() {}
    },
    Rect: class {},
  },
}));

import { createCanvasHelpers } from '../engine/canvasHelpers';
import {
  buildThemePrompt,
  sanitizeThemeId,
  summarizeRegisteredThemes,
} from '../engine/promptBuilder';
import { validateAndTestThemeCode } from '../engine/themeLoader';
import { ThemeRegistry } from '../engine/themeRegistry';
import { BUILT_IN_THEMES } from '../themes/builtInThemes';

describe('Fase 3: AI Prompt Builder & Sandbox Theme Validator', () => {
  beforeEach(() => {
    ThemeRegistry.clear();
  });

  it('sanitizes theme IDs and injects Anti-AI Slop Ruleset + contract into generated prompt', () => {
    expect(sanitizeThemeId('Editorial Wave 01!')).toBe('editorial-wave-01');

    const prompt = buildThemePrompt({
      themeName: 'Risograph Memory',
      themeId: 'risograph-memory-01',
      engine: '2d',
      artDirection: 'risograph',
      seamTopColor: '#F3EFE6',
      seamBottomColor: '#E2D8C5',
      slotCount: 3,
      slotStyleNotes: 'Gunakan mask wave dan stamp.',
      textFields: [{ id: 'title', label: 'Judul', defaultValue: 'ISSUE 01' }],
      selectedAssetIds: ['stempel_01'],
      selectedFonts: ['Georgia, "Times New Roman", serif'],
      extraNotes: 'Tambahkan aksen vermilion tipis.',
    });

    expect(prompt).toContain('ANTI-AI SLOP RULESET');
    expect(prompt).toContain('30–40% ruang kosong (whitespace)');
    expect(prompt).toContain("id: 'risograph-memory-01'");
    expect(prompt).toContain("'stempel_01'");
    expect(prompt).toContain('window.ThemeRegistry.register');
    expect(prompt).toContain('#F3EFE6');
    expect(prompt).toContain('#E2D8C5');
  });

  it('validates valid custom theme code in sandbox without mutating live ThemeRegistry', () => {
    const validCode = `
      window.ThemeRegistry.register({
        id: 'sandbox-valid-01',
        name: 'Sandbox Valid',
        engine: '2d',
        defaultTopColor: '#F5F0E6',
        defaultBottomColor: '#E5DDD0',
        slots: [{ id: 'main_photo', label: 'Main', required: true }],
        fields: [{ id: 'title', label: 'Title', default: 'HELLO' }],
        renderBanner(stage, { helpers }) {}
      });
    `;

    const result = validateAndTestThemeCode(validCode, { skipOffscreenRender: true });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.theme.id).toBe('sandbox-valid-01');
    }
    // Live registry remains untouched by pure validation
    expect(ThemeRegistry.get('sandbox-valid-01')).toBeUndefined();
  });

  it('rejects broken syntax, missing register call, and missing renderBanner with aiRepairPrompt', () => {
    const syntaxErr = validateAndTestThemeCode('const x = {{{;', { skipOffscreenRender: true });
    expect(syntaxErr.ok).toBe(false);
    if (!syntaxErr.ok) {
      expect(syntaxErr.error).toContain('Syntax / Runtime Error');
      expect(syntaxErr.aiRepairPrompt).toContain('ERROR:');
    }

    const noRegister = validateAndTestThemeCode('const a = 1 + 1;', { skipOffscreenRender: true });
    expect(noRegister.ok).toBe(false);
    if (!noRegister.ok) {
      expect(noRegister.error).toContain('ThemeRegistry.register');
    }

    const missingRender = validateAndTestThemeCode(
      `window.ThemeRegistry.register({ id: 'bad', name: 'Bad', engine: '2d', slots: [], fields: [] });`,
      { skipOffscreenRender: true }
    );
    expect(missingRender.ok).toBe(false);
    if (!missingRender.ok) {
      expect(missingRender.error).toContain('renderBanner');
    }
  });

  it('injects existing system themes and zero-text pixel-art directives for 4:5 single themes', () => {
    const summaries = summarizeRegisteredThemes(BUILT_IN_THEMES);
    expect(summaries.length).toBe(BUILT_IN_THEMES.length);

    const prompt = buildThemePrompt(
      {
        themeName: 'Blue Pixel Cassette',
        themeId: 'blue-pixel-cassette-01',
        format: 'single',
        engine: '2d',
        artDirection: 'fresh-blue-pixel-couple',
        seamTopColor: '#1D5BFF',
        seamBottomColor: '#60A5FA',
        slotCount: 2,
        slotStyleNotes: '1 foto utama arch + 1 foto kecil stamp.',
        noTextMode: true,
        textFields: [],
        includeExistingThemes: true,
        selectedAssetIds: [],
        selectedFonts: [],
        extraNotes: '',
      },
      summaries
    );

    expect(prompt).toContain("format: 'single'");
    expect(prompt).toContain('1080 × 1350');
    expect(prompt).toContain('fields: []');
    expect(prompt).toContain('TANPA KATA-KATA');
    expect(prompt).toContain('helpers.drawCustomPixelGrid');
    expect(prompt).toContain('TEMA YANG SUDAH ADA DI SISTEM');
    expect(prompt).toContain('couple-cinema-01');
    expect(prompt).toContain('couple-diary-01');
  });

  it('validates zero-text format: single custom theme plugin cleanly', () => {
    const singleZeroTextCode = `
      window.ThemeRegistry.register({
        id: 'custom-blue-pixel-01',
        name: 'Custom Blue Pixel',
        engine: '2d',
        format: 'single',
        defaultTopColor: '#1D5BFF',
        defaultBottomColor: '#60A5FA',
        slots: [{ id: 'main_photo', label: 'Foto Utama', required: true }],
        fields: [],
        renderBanner(stage, { helpers }) {}
      });
    `;

    const result = validateAndTestThemeCode(singleZeroTextCode, { skipOffscreenRender: true });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.theme.format).toBe('single');
      expect(result.theme.fields).toEqual([]);
    }
  });

  it('captures custom pixel-art grids via onCustomPixelGrid callback in createCanvasHelpers', () => {
    const captured: { grid: string[]; palette: Record<string, string> }[] = [];
    const helpers = createCanvasHelpers({
      photos: {},
      assets: {},
      overrides: {},
      interactive: false,
      onCustomPixelGrid: (item) => captured.push(item),
    });

    const fakeLayer = { add: vi.fn() } as unknown as Parameters<typeof helpers.drawCustomPixelGrid>[0];
    helpers.drawCustomPixelGrid(fakeLayer, {
      grid: ['oo', 'oo'],
      palette: { o: '#1D5BFF' },
      x: 100,
      y: 100,
      pixelSize: 8,
    });

    expect(captured).toHaveLength(1);
    expect(captured[0].grid).toEqual(['oo', 'oo']);
    expect(captured[0].palette).toEqual({ o: '#1D5BFF' });
  });

  it('builds prompt instructions for grid2 (2160x1350) and grid6 (3240x2700) formats', () => {
    const prompt2 = buildThemePrompt({
      themeName: 'Two Slide Toska',
      themeId: 'two-slide-toska-01',
      format: 'grid2',
      engine: '2d',
      artDirection: 'fresh-blue-pixel-couple',
      seamTopColor: '#2563EB',
      seamBottomColor: '#2DD4BF',
      slotCount: 2,
      slotStyleNotes: 'Seamless bridge across x = 1080.',
      noTextMode: true,
      textFields: [],
      selectedAssetIds: [],
      selectedFonts: [],
      extraNotes: '',
    });
    expect(prompt2).toContain("format: 'grid2'");
    expect(prompt2).toContain('2160 × 1350');

    const prompt6 = buildThemePrompt({
      themeName: 'Six Grid Puzzle Pink',
      themeId: 'six-grid-puzzle-01',
      format: 'grid6',
      engine: '2d',
      artDirection: 'fresh-blue-scrapbook',
      seamTopColor: '#60A5FA',
      seamBottomColor: '#FBCFE8',
      slotCount: 6,
      slotStyleNotes: '3x2 puzzle feed.',
      noTextMode: true,
      textFields: [],
      selectedAssetIds: [],
      selectedFonts: [],
      extraNotes: '',
    });
    expect(prompt6).toContain("format: 'grid6'");
    expect(prompt6).toContain('3240 × 2700');
  });

  it('includes external image reference directives with mandatory system tone override', () => {
    const promptRef = buildThemePrompt({
      themeName: 'Editorial Ref Blue',
      themeId: 'editorial-ref-blue-01',
      format: 'single',
      engine: '2d',
      artDirection: 'full-bleed-pixel-mist',
      seamTopColor: '#29487D',
      seamBottomColor: '#2563EB',
      slotCount: 1,
      slotStyleNotes: 'Full-bleed mist',
      noTextMode: false,
      textFields: [{ id: 'title', label: 'Judul', defaultValue: 'First pict' }],
      selectedAssetIds: [],
      selectedFonts: [],
      extraNotes: '',
      externalImageMode: true,
      referenceCopyFocus: ['layout', 'frame', 'decor'],
      referenceImageNotes: 'Tiru foto full-bleed dan stiker pojok.',
    });

    expect(promptRef).toContain('MODE REFERENSI GAMBAR EKSTERNAL');
    expect(promptRef).toContain('PENYESUAIAN TONE WARNA WAJIB');
    expect(promptRef).toContain('#29487D');
    expect(promptRef).toContain('#2563EB');
    expect(promptRef).toContain('Tiru foto full-bleed dan stiker pojok.');
    expect(promptRef).toContain('window.ThemeRegistry.register');
  });
});
