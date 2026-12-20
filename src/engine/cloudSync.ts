import { studioDb } from '../db/studioDb';
import type {
  AssetType,
  PromptHistoryRecord,
  ThemeRecord,
} from '../types/studio';
import { loadAllStoredFonts } from './fontManager';
import { BUILT_IN_PIXEL_STICKERS } from './pixelArtProps';
import { validateAndTestThemeCode } from './themeLoader';
import { ThemeRegistry } from './themeRegistry';

const CLOUD_SYNC_CONFIG_KEY = 'ig_studio_cloud_sync_v1';
const MAX_BLOB_SYNC_BYTES = 3 * 1024 * 1024;
const BUILTIN_PIXEL_IDS = new Set(BUILT_IN_PIXEL_STICKERS.map((s) => s.id));

const FALLBACK_SYNC_GAS_URL =
  'https://script.google.com/macros/s/AKfycbxGJkfofbf0BplEpnMsKY1SgvgMkGJceyQwAohbf8GEiwRztbdmlCS1RCA5VU9-Izkkwg/exec';

export const DEFAULT_SYNC_GAS_URL: string = (
  import.meta.env?.VITE_SYNC_GAS_URL || FALLBACK_SYNC_GAS_URL
).trim();

export function resolveSyncGasUrl(config: Pick<CloudSyncConfig, 'gasUrl'>): string {
  return (config.gasUrl || '').trim() || DEFAULT_SYNC_GAS_URL;
}

export function disconnectCloudAccount(): CloudSyncConfig {
  const current = loadCloudSyncConfig();
  const next: CloudSyncConfig = {
    ...current,
    enabled: false,
    igUsername: '',
    pin: '',
    lastError: undefined,
  };
  saveCloudSyncConfig(next);
  return next;
}

export interface CloudSyncConfig {
  enabled: boolean;
  gasUrl: string;
  igUsername: string;
  pin: string;
  autoSyncOnStartup: boolean;
  lastSyncedAt?: number;
  lastError?: string;
}

export interface CloudSyncStats {
  themes: number;
  assets: number;
  fonts: number;
  prompts: number;
}

export interface CloudSyncResult {
  ok: boolean;
  offline?: boolean;
  error?: string;
  pulled: CloudSyncStats;
  pushed: CloudSyncStats;
  syncedAt?: number;
}

interface RemoteAssetMeta {
  id: string;
  label: string;
  type: AssetType;
  mimeType: string;
  createdAt: number;
}

interface RemoteFontMeta {
  id: string;
  familyName: string;
  format: string;
  mimeType: string;
  createdAt: number;
}

interface RemotePromptItem {
  syncKey: string;
  name: string;
  engine: '2d' | '3d';
  formData: Record<string, unknown>;
  generatedPrompt: string;
  createdAt: number;
  updatedAt: number;
}

export function normalizeIgUsername(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 30);
}

export function buildPromptSyncKey(
  rec: Pick<PromptHistoryRecord, 'name' | 'engine' | 'createdAt'>
): string {
  const safeName = rec.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
  return `${rec.engine}_${rec.createdAt}_${safeName || 'prompt'}`;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

export function loadCloudSyncConfig(): CloudSyncConfig {
  const fallback: CloudSyncConfig = {
    enabled: false,
    gasUrl: '',
    igUsername: '',
    pin: '',
    autoSyncOnStartup: true,
  };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(CLOUD_SYNC_CONFIG_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<CloudSyncConfig>) };
  } catch {
    return fallback;
  }
}

export function saveCloudSyncConfig(cfg: CloudSyncConfig): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CLOUD_SYNC_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

async function postToGas<T extends Record<string, unknown>>(
  gasUrl: string,
  payload: Record<string, unknown>,
  timeoutMs = 15000
): Promise<{ ok: true; data: T } | { ok: false; offline: boolean; error: string }> {
  const cleanUrl = gasUrl.trim();
  if (!cleanUrl) {
    return { ok: false, offline: false, error: 'URL Web App GAS belum diisi.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(cleanUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        // text/plain avoids CORS preflight OPTIONS on Google Apps Script
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        offline: res.status >= 500,
        error: `Server merespons HTTP ${res.status}.`,
      };
    }

    const parsed = (await res.json()) as T & { ok?: boolean; error?: string };
    if (!parsed || parsed.ok === false) {
      return {
        ok: false,
        offline: false,
        error: parsed?.error || 'Permintaan ditolak oleh server GAS.',
      };
    }
    return { ok: true, data: parsed };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      offline: true,
      error: isAbort
        ? 'Koneksi ke server GAS timeout (mode offline tetap berjalan normal).'
        : 'Server GAS tidak dapat dijangkau / sedang offline (aplikasi tetap berjalan lokal).',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function connectCloudAccount(
  config: Pick<CloudSyncConfig, 'gasUrl' | 'igUsername' | 'pin'>
): Promise<{
  ok: boolean;
  mode?: 'created' | 'connected';
  igUsername?: string;
  stats?: CloudSyncStats;
  offline?: boolean;
  error?: string;
}> {
  const igUsername = normalizeIgUsername(config.igUsername);
  if (!igUsername || igUsername.length < 2) {
    return { ok: false, error: 'Username IG minimal 2 karakter.' };
  }
  if (!config.pin.trim() || config.pin.trim().length < 4) {
    return { ok: false, error: 'PIN rahasia minimal 4 karakter.' };
  }

  const cleanUrl = resolveSyncGasUrl(config);
  const res = await postToGas<{
    mode: 'created' | 'connected';
    igUsername: string;
    stats: CloudSyncStats;
  }>(cleanUrl, {
    action: 'connect',
    igUsername,
    pin: config.pin.trim(),
  });

  if (!res.ok) {
    return { ok: false, offline: res.offline, error: res.error };
  }

  return {
    ok: true,
    mode: res.data.mode,
    igUsername: res.data.igUsername,
    stats: res.data.stats,
  };
}

export async function renameCloudIgUsername(
  config: Pick<CloudSyncConfig, 'gasUrl' | 'igUsername' | 'pin'>,
  newUsernameRaw: string
): Promise<{
  ok: boolean;
  igUsername?: string;
  offline?: boolean;
  error?: string;
}> {
  const currentUsername = normalizeIgUsername(config.igUsername);
  const newIgUsername = normalizeIgUsername(newUsernameRaw);

  if (!newIgUsername || newIgUsername.length < 2) {
    return { ok: false, error: 'Username IG baru minimal 2 karakter.' };
  }
  if (newIgUsername === currentUsername) {
    return { ok: true, igUsername: newIgUsername };
  }

  const cleanUrl = resolveSyncGasUrl(config);
  const res = await postToGas<{ igUsername: string }>(cleanUrl, {
    action: 'rename_username',
    igUsername: currentUsername,
    pin: config.pin.trim(),
    newIgUsername,
  });

  if (!res.ok) {
    return { ok: false, offline: res.offline, error: res.error };
  }

  return { ok: true, igUsername: res.data.igUsername };
}

export async function syncAllWithCloud(
  config: CloudSyncConfig,
  onProgress?: (msg: string) => void
): Promise<CloudSyncResult> {
  const emptyStats = (): CloudSyncStats => ({ themes: 0, assets: 0, fonts: 0, prompts: 0 });
  const igUsername = normalizeIgUsername(config.igUsername);
  const pin = config.pin.trim();
  const cleanUrl = resolveSyncGasUrl(config);

  if (!config.enabled || !cleanUrl || !igUsername || !pin) {
    return {
      ok: false,
      error: 'Konfigurasi sinkronisasi belum aktif atau belum lengkap.',
      pulled: emptyStats(),
      pushed: emptyStats(),
    };
  }

  const pulled = emptyStats();
  const pushed = emptyStats();

  onProgress?.('Mengambil daftar tema, stiker, font & prompt dari Drive...');
  const manifestRes = await postToGas<{
    themes: ThemeRecord[];
    prompts: RemotePromptItem[];
    assetsMeta: RemoteAssetMeta[];
    fontsMeta: RemoteFontMeta[];
  }>(
    cleanUrl,
    { action: 'pull_manifest', igUsername, pin },
    20000
  );

  if (!manifestRes.ok) {
    saveCloudSyncConfig({ ...config, lastError: manifestRes.error });
    return {
      ok: false,
      offline: manifestRes.offline,
      error: manifestRes.error,
      pulled,
      pushed,
    };
  }

  const {
    themes: remoteThemes = [],
    prompts: remotePrompts = [],
    assetsMeta: remoteAssetsMeta = [],
    fontsMeta: remoteFontsMeta = [],
  } = manifestRes.data;

  // 1. Pull custom .js themes
  const localThemes = await studioDb.themes.toArray();
  const localThemeMap = new Map(localThemes.map((t) => [t.id, t]));
  for (const rt of remoteThemes) {
    if (!rt.id || !rt.code || rt.code === '// built-in theme') continue;
    const local = localThemeMap.get(rt.id);
    if (!local || (rt.createdAt || 0) > (local.createdAt || 0)) {
      const validated = validateAndTestThemeCode(rt.code, { skipOffscreenRender: true });
      if (validated.ok) {
        await studioDb.themes.put(rt);
        ThemeRegistry.register(validated.theme);
        pulled.themes += 1;
      }
    }
  }

  // 2. Pull prompt history
  const localPrompts = await studioDb.promptHistory.toArray();
  const localPromptKeys = new Set(localPrompts.map((p) => buildPromptSyncKey(p)));
  for (const rp of remotePrompts) {
    if (!rp.syncKey || localPromptKeys.has(rp.syncKey)) continue;
    await studioDb.promptHistory.add({
      name: rp.name,
      engine: rp.engine,
      formData: rp.formData,
      generatedPrompt: rp.generatedPrompt,
      createdAt: rp.createdAt,
      updatedAt: rp.updatedAt,
    });
    localPromptKeys.add(rp.syncKey);
    pulled.prompts += 1;
  }

  // 3. Pull missing assets
  const localAssets = await studioDb.assets.toArray();
  const localAssetIds = new Set(localAssets.map((a) => a.id));
  for (const meta of remoteAssetsMeta) {
    if (localAssetIds.has(meta.id)) continue;
    onProgress?.(`Mengunduh stiker "${meta.label}"...`);
    const blobRes = await postToGas<{ dataBase64: string }>(
      cleanUrl,
      { action: 'get_blob', igUsername, pin, kind: 'asset', id: meta.id },
      25000
    );
    if (blobRes.ok && blobRes.data.dataBase64) {
      await studioDb.assets.put({
        id: meta.id,
        label: meta.label,
        type: meta.type,
        blob: base64ToBlob(blobRes.data.dataBase64, meta.mimeType),
        createdAt: meta.createdAt,
      });
      pulled.assets += 1;
    }
  }

  // 4. Pull missing fonts
  const localFonts = await studioDb.fonts.toArray();
  const localFontIds = new Set(localFonts.map((f) => f.id));
  for (const meta of remoteFontsMeta) {
    if (localFontIds.has(meta.id)) continue;
    onProgress?.(`Mengunduh font "${meta.familyName}"...`);
    const blobRes = await postToGas<{ dataBase64: string }>(
      cleanUrl,
      { action: 'get_blob', igUsername, pin, kind: 'font', id: meta.id },
      25000
    );
    if (blobRes.ok && blobRes.data.dataBase64) {
      await studioDb.fonts.put({
        id: meta.id,
        familyName: meta.familyName,
        format: meta.format,
        blob: base64ToBlob(blobRes.data.dataBase64, meta.mimeType),
        createdAt: meta.createdAt,
      });
      pulled.fonts += 1;
    }
  }
  if (pulled.fonts > 0) {
    await loadAllStoredFonts();
  }

  // 5. Push local custom themes & prompts delta
  const remoteThemeMap = new Map(remoteThemes.map((t) => [t.id, t]));
  const themesToPush = localThemes.filter((lt) => {
    if (!lt.code || lt.code === '// built-in theme') return false;
    const rt = remoteThemeMap.get(lt.id);
    return !rt || (lt.createdAt || 0) > (rt.createdAt || 0);
  });

  const remotePromptKeys = new Set(remotePrompts.map((p) => p.syncKey));
  const promptsToPush: RemotePromptItem[] = localPrompts
    .map((lp) => ({
      syncKey: buildPromptSyncKey(lp),
      name: lp.name,
      engine: lp.engine,
      formData: lp.formData,
      generatedPrompt: lp.generatedPrompt,
      createdAt: lp.createdAt,
      updatedAt: lp.updatedAt,
    }))
    .filter((item) => !remotePromptKeys.has(item.syncKey));

  if (themesToPush.length > 0 || promptsToPush.length > 0) {
    onProgress?.('Mengunggah tema custom & riwayat prompt ke Drive...');
    const pushMetaRes = await postToGas(
      cleanUrl,
      {
        action: 'push_metadata',
        igUsername,
        pin,
        themes: themesToPush,
        prompts: promptsToPush,
      },
      20000
    );
    if (pushMetaRes.ok) {
      pushed.themes = themesToPush.length;
      pushed.prompts = promptsToPush.length;
    }
  }

  // 6. Push new custom assets (skipping built-in pixel stickers)
  const remoteAssetIds = new Set(remoteAssetsMeta.map((a) => a.id));
  for (const la of localAssets) {
    if (BUILTIN_PIXEL_IDS.has(la.id) || remoteAssetIds.has(la.id)) continue;
    if (la.blob.size > MAX_BLOB_SYNC_BYTES) continue;
    onProgress?.(`Mengunggah stiker "${la.label}"...`);
    const dataBase64 = await blobToBase64(la.blob);
    const putRes = await postToGas(
      cleanUrl,
      {
        action: 'put_blob',
        igUsername,
        pin,
        kind: 'asset',
        meta: {
          id: la.id,
          label: la.label,
          type: la.type,
          mimeType: la.blob.type || 'image/png',
          createdAt: la.createdAt,
        },
        dataBase64,
      },
      25000
    );
    if (putRes.ok) pushed.assets += 1;
  }

  // 7. Push new custom fonts
  const remoteFontIds = new Set(remoteFontsMeta.map((f) => f.id));
  for (const lf of localFonts) {
    if (remoteFontIds.has(lf.id)) continue;
    if (lf.blob.size > MAX_BLOB_SYNC_BYTES) continue;
    onProgress?.(`Mengunggah font "${lf.familyName}"...`);
    const dataBase64 = await blobToBase64(lf.blob);
    const putRes = await postToGas(
      cleanUrl,
      {
        action: 'put_blob',
        igUsername,
        pin,
        kind: 'font',
        meta: {
          id: lf.id,
          familyName: lf.familyName,
          format: lf.format,
          mimeType: lf.blob.type || 'font/ttf',
          createdAt: lf.createdAt,
        },
        dataBase64,
      },
      25000
    );
    if (putRes.ok) pushed.fonts += 1;
  }

  const syncedAt = Date.now();
  saveCloudSyncConfig({
    ...config,
    igUsername,
    lastSyncedAt: syncedAt,
    lastError: undefined,
  });

  onProgress?.('');
  return {
    ok: true,
    pulled,
    pushed,
    syncedAt,
  };
}
