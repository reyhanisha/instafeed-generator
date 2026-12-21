import { studioDb } from '../db/studioDb';
import { BUILT_IN_PIXEL_STICKERS, pixelGridToSvg } from './pixelArtProps';
import { UNIQUE_ROMANTIC_STICKERS } from './uniqueStickers';
import type { AssetRecord, AssetType } from '../types/studio';

export function sanitizeAssetId(raw: string): string {
  const cleaned = raw
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return cleaned || `asset_${Date.now()}`;
}

export function detectAssetType(fileName: string): AssetType | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.png') || lower.endsWith('.webp')) return 'sticker_png';
  if (lower.endsWith('.svg')) return 'svg';
  if (lower.endsWith('.glb')) return 'model_glb';
  return null;
}

export async function listStoredAssets(): Promise<AssetRecord[]> {
  return studioDb.assets.orderBy('createdAt').reverse().toArray();
}

export async function importAssetFile(
  file: File,
  aliasId?: string,
  label?: string
): Promise<AssetRecord> {
  const type = detectAssetType(file.name);
  if (!type) {
    throw new Error('Format aset harus .png, .webp, .svg, atau .glb');
  }

  const id = sanitizeAssetId(aliasId || file.name);
  const record: AssetRecord = {
    id,
    label: (label || file.name.replace(/\.[^.]+$/, '')).trim() || id,
    type,
    blob: file,
    createdAt: Date.now(),
  };

  await studioDb.assets.put(record);
  return record;
}

export async function deleteStoredAsset(id: string): Promise<void> {
  await studioDb.assets.delete(id);
}

const PIXEL_STICKERS_SEED_KEY = 'ig_studio_pixel_stickers_seeded_v1';
const UNIQUE_STICKERS_SEED_KEY = 'ig_studio_unique_stickers_seeded_v1';

/**
 * Converts a custom pixel-art grid & palette into an SVG sticker in Asset Library.
 */
export async function savePixelGridAsSticker(
  aliasId: string,
  label: string,
  grid: string[],
  palette: Record<string, string>
): Promise<AssetRecord> {
  const svg = pixelGridToSvg(grid, palette, 16);
  const id = sanitizeAssetId(aliasId);
  const record: AssetRecord = {
    id,
    label: label.trim() || id,
    type: 'svg',
    blob: new Blob([svg], { type: 'image/svg+xml' }),
    createdAt: Date.now(),
  };

  await studioDb.assets.put(record);
  return record;
}

async function upsertBuiltInStickerSpecs(
  specs: ReadonlyArray<{ id: string; label: string; svg: string }>,
  force: boolean
): Promise<number> {
  let inserted = 0;
  for (const spec of specs) {
    const existing = force ? undefined : await studioDb.assets.get(spec.id);
    if (force || !existing) {
      await studioDb.assets.put({
        id: spec.id,
        label: spec.label,
        type: 'svg',
        blob: new Blob([spec.svg], { type: 'image/svg+xml' }),
        createdAt: Date.now(),
      });
      inserted += 1;
    }
  }
  return inserted;
}

/**
 * Seeds built-in pixel-art sprites, washi strips, and unique vector/die-cut
 * romantic stickers into Asset Library once (or when forced).
 */
export async function seedBuiltInPixelStickers(options?: { force?: boolean }): Promise<number> {
  const force = options?.force === true;
  const pixelDone =
    !force &&
    typeof localStorage !== 'undefined' &&
    localStorage.getItem(PIXEL_STICKERS_SEED_KEY) === '1';
  const uniqueDone =
    !force &&
    typeof localStorage !== 'undefined' &&
    localStorage.getItem(UNIQUE_STICKERS_SEED_KEY) === '1';

  if (pixelDone && uniqueDone) {
    return 0;
  }

  let count = 0;

  if (!pixelDone) {
    count += await upsertBuiltInStickerSpecs(BUILT_IN_PIXEL_STICKERS, force);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PIXEL_STICKERS_SEED_KEY, '1');
    }
  }

  if (!uniqueDone) {
    count += await upsertBuiltInStickerSpecs(UNIQUE_ROMANTIC_STICKERS, force);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(UNIQUE_STICKERS_SEED_KEY, '1');
    }
  }

  return count;
}

export interface LoadedAssetsResult {
  images: Record<string, HTMLImageElement | null>;
  revokeAll: () => void;
}

export async function loadAllAssetImages(): Promise<LoadedAssetsResult> {
  const assets = await listStoredAssets();
  const objectUrls: string[] = [];
  const images: Record<string, HTMLImageElement | null> = {};

  await Promise.all(
    assets.map(async (asset) => {
      if (asset.type !== 'sticker_png' && asset.type !== 'svg') return;

      const url = URL.createObjectURL(asset.blob);
      objectUrls.push(url);

      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error(`Gagal memuat aset ${asset.id}`));
          el.src = url;
        });
        images[asset.id] = img;
      } catch {
        images[asset.id] = null;
      }
    })
  );

  return {
    images,
    revokeAll: () => {
      for (const u of objectUrls) {
        URL.revokeObjectURL(u);
      }
    },
  };
}
