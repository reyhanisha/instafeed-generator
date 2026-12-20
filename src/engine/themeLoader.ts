import Konva from 'konva';
import { studioDb } from '../db/studioDb';
import type { AssetRecord, ThemePlugin, ThemeRecord } from '../types/studio';
import { savePixelGridAsSticker } from './assetManager';
import { getFormatSpec } from './bannerEngine';
import { createCanvasHelpers } from './canvasHelpers';
import { ThemeRegistry, validateThemeDefinition } from './themeRegistry';

export interface CapturedPixelGrid {
  grid: string[];
  palette: Record<string, string>;
}

export type ThemeValidationOutcome =
  | {
      ok: true;
      theme: ThemePlugin;
      capturedPixelGrids?: CapturedPixelGrid[];
      capturedStickers?: AssetRecord[];
    }
  | { ok: false; error: string; aiRepairPrompt: string };

function buildAiRepairPrompt(errorMessage: string): string {
  return [
    `Kode tema IG Memory Studio yang kamu buat gagal lolos Sandbox Validator dengan error berikut:`,
    ``,
    `ERROR:`,
    errorMessage,
    ``,
    `Tolong perbaiki kode tema tersebut agar:`,
    `1. Memanggil window.ThemeRegistry.register({ id, name, engine, format, defaultTopColor, defaultBottomColor, slots, fields, renderBanner }) tanpa syntax error atau import/export ES module (fields: [] valid untuk tema tanpa teks).`,
    `2. Fungsi renderBanner(stage, { width, height, photos, texts, seamTop, seamBottom, helpers }) berjalan bersih tanpa melempar exception saat dijalankan di Konva Stage sesuai format ('single' 1080×1350, 'grid2' 2160×1350, 'grid3' 3240×1350, atau 'grid6' 3240×2700).`,
    `3. Berikan ulang seluruh kode .js yang sudah diperbaiki.`,
  ].join('\n');
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:javascript|js)?\s*\n([\s\S]*?)\n```$/i);
  return match ? match[1].trim() : trimmed;
}

export function validateAndTestThemeCode(
  rawCode: string,
  options?: { skipOffscreenRender?: boolean }
): ThemeValidationOutcome {
  const code = stripMarkdownFences(rawCode);
  if (!code) {
    const error = 'Kode tema kosong.';
    return { ok: false, error, aiRepairPrompt: buildAiRepairPrompt(error) };
  }

  const captured: unknown[] = [];
  const sandboxWindow = {
    Konva,
    ThemeRegistry: {
      register(theme: unknown) {
        captured.push(theme);
        return theme;
      },
    },
  };

  try {
    const runner = new Function('window', 'Konva', code);
    runner(sandboxWindow, Konva);
  } catch (err) {
    const error = `Syntax / Runtime Error saat evaluasi kode: ${
      err instanceof Error ? err.message : String(err)
    }`;
    return { ok: false, error, aiRepairPrompt: buildAiRepairPrompt(error) };
  }

  if (captured.length === 0) {
    const error =
      'Kode tidak memanggil window.ThemeRegistry.register({...}). Pastikan tema didaftarkan lewat ThemeRegistry.register.';
    return { ok: false, error, aiRepairPrompt: buildAiRepairPrompt(error) };
  }

  const candidate = captured[captured.length - 1];
  const validation = validateThemeDefinition(candidate);
  if (!validation.valid) {
    const error = `Struktur tema tidak valid: ${validation.errors.join(' ')}`;
    return { ok: false, error, aiRepairPrompt: buildAiRepairPrompt(error) };
  }

  const theme = candidate as ThemePlugin;
  const normalized: ThemePlugin = {
    ...theme,
    defaultTopColor: theme.defaultTopColor || '#F5F0E6',
    defaultBottomColor: theme.defaultBottomColor || '#E5DDD0',
  };

  // Offscreen test render for 2D themes when DOM is available
  const capturedPixelGrids: CapturedPixelGrid[] = [];
  const seenPixelKeys = new Set<string>();

  if (
    normalized.engine === '2d' &&
    !options?.skipOffscreenRender &&
    typeof document !== 'undefined'
  ) {
    const spec = getFormatSpec(normalized.format ?? 'grid3');
    const testWidth = spec.width;
    const testHeight = spec.height;
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-99999px';
    container.style.top = '-99999px';
    container.style.width = `${testWidth}px`;
    container.style.height = `${testHeight}px`;
    document.body.appendChild(container);

    const stage = new Konva.Stage({
      container,
      width: testWidth,
      height: testHeight,
    });

    try {
      const sampleTexts: Record<string, string> = {};
      for (const field of normalized.fields) {
        sampleTexts[field.id] = field.default;
      }
      const samplePhotos: Record<string, HTMLImageElement | null> = {};
      for (const slot of normalized.slots) {
        samplePhotos[slot.id] = null;
      }

      const helpers = createCanvasHelpers({
        photos: samplePhotos,
        assets: {},
        overrides: {},
        interactive: false,
        onCustomPixelGrid: (item) => {
          const key = JSON.stringify({ grid: item.grid, palette: item.palette });
          if (!seenPixelKeys.has(key)) {
            seenPixelKeys.add(key);
            capturedPixelGrids.push(item);
          }
        },
      });

      normalized.renderBanner(stage, {
        width: testWidth,
        height: testHeight,
        photos: samplePhotos,
        texts: sampleTexts,
        seamTop: { color: normalized.defaultTopColor, type: 'smooth-gradient', height: 180 },
        seamBottom: { color: normalized.defaultBottomColor, type: 'smooth-gradient', height: 180 },
        helpers,
      });
    } catch (err) {
      const error = `Offscreen Test Render gagal di renderBanner(): ${
        err instanceof Error ? err.message : String(err)
      }`;
      return { ok: false, error, aiRepairPrompt: buildAiRepairPrompt(error) };
    } finally {
      stage.destroy();
      container.remove();
    }
  }

  return { ok: true, theme: normalized, capturedPixelGrids };
}

export async function importAndSaveCustomTheme(rawCode: string): Promise<ThemeValidationOutcome> {
  const outcome = validateAndTestThemeCode(rawCode);
  if (!outcome.ok) return outcome;

  const cleanCode = stripMarkdownFences(rawCode);
  const theme = outcome.theme;

  await studioDb.themes.put({
    id: theme.id,
    name: theme.name,
    engine: theme.engine,
    code: cleanCode,
    defaultTopColor: theme.defaultTopColor,
    defaultBottomColor: theme.defaultBottomColor,
    createdAt: Date.now(),
  });

  ThemeRegistry.register(theme);

  const capturedStickers: AssetRecord[] = [];
  if (outcome.capturedPixelGrids && outcome.capturedPixelGrids.length > 0) {
    for (let i = 0; i < outcome.capturedPixelGrids.length; i += 1) {
      const item = outcome.capturedPixelGrids[i];
      const saved = await savePixelGridAsSticker(
        `${theme.id}_pixel_${i + 1}`,
        `${theme.name} · Pixel #${i + 1}`,
        item.grid,
        item.palette
      );
      capturedStickers.push(saved);
    }
  }

  return { ...outcome, capturedStickers };
}

export async function listStoredThemeRecords(): Promise<ThemeRecord[]> {
  return studioDb.themes.orderBy('createdAt').reverse().toArray();
}

export async function loadAllStoredCustomThemes(): Promise<{ loaded: number; failed: string[] }> {
  const records = await listStoredThemeRecords();
  let loaded = 0;
  const failed: string[] = [];

  for (const rec of records) {
    if (!rec.code || rec.code === '// built-in theme') continue;

    try {
      const outcome = validateAndTestThemeCode(rec.code, { skipOffscreenRender: true });
      if (outcome.ok) {
        ThemeRegistry.register(outcome.theme);
        loaded++;
      } else {
        failed.push(`${rec.id}: ${outcome.error}`);
      }
    } catch (err) {
      failed.push(`${rec.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { loaded, failed };
}

export async function deleteCustomTheme(id: string): Promise<void> {
  await studioDb.themes.delete(id);
  ThemeRegistry.unregister(id);
}
