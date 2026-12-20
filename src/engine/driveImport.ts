import { studioDb } from '../db/studioDb';
import type { DriveCachedMediaRecord } from '../types/studio';
import {
  base64ToBlob,
  loadCloudSyncConfig,
  resolveSyncGasUrl,
} from './cloudSync';

const SAVED_DRIVE_FOLDERS_KEY = 'ig_studio_drive_folders_v1';

const thumbFallbackCache = new Map<string, string>();
const downloadedFileCache = new Map<string, File>();

export interface DriveFolderItem {
  id: string;
  name: string;
}

export interface DriveFileItem {
  id: string;
  name: string;
  kind: 'image' | 'video';
  mimeType: string;
  size: number;
  modifiedTime: number;
  thumbnailUrl: string;
}

export interface DriveFolderListing {
  folderId: string;
  folderName: string;
  subfolders: DriveFolderItem[];
  files: DriveFileItem[];
}

export interface SavedDriveFolder {
  id: string;
  name: string;
  savedAt: number;
}

export function extractDriveFolderId(input: string): string {
  const text = String(input || '').trim();
  if (!text) return '';
  const matchFolder = text.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (matchFolder?.[1]) return matchFolder[1];
  const matchParam = text.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (matchParam?.[1]) return matchParam[1];
  return text.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function loadSavedDriveFolders(): SavedDriveFolder[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_DRIVE_FOLDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedDriveFolder[]) : [];
  } catch {
    return [];
  }
}

export function saveDriveFolderPreset(id: string, name: string): SavedDriveFolder[] {
  const cleanId = extractDriveFolderId(id);
  if (!cleanId) return loadSavedDriveFolders();
  const cleanName = name.trim() || 'Folder Drive';
  const current = loadSavedDriveFolders().filter((item) => item.id !== cleanId);
  const next: SavedDriveFolder[] = [
    { id: cleanId, name: cleanName, savedAt: Date.now() },
    ...current,
  ].slice(0, 12);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SAVED_DRIVE_FOLDERS_KEY, JSON.stringify(next));
  }
  return next;
}

export function removeSavedDriveFolder(id: string): SavedDriveFolder[] {
  const cleanId = extractDriveFolderId(id);
  const next = loadSavedDriveFolders().filter((item) => item.id !== cleanId);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SAVED_DRIVE_FOLDERS_KEY, JSON.stringify(next));
  }
  return next;
}

async function postDriveGas<T>(
  payload: Record<string, unknown>,
  timeoutMs = 20000
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const cfg = loadCloudSyncConfig();
  const gasUrl = resolveSyncGasUrl(cfg);
  if (!gasUrl || !cfg.igUsername || !cfg.pin) {
    return {
      ok: false,
      error: 'Hubungkan akun di tab Akun (Cloud Sync) terlebih dahulu untuk mengakses Google Drive.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        ...payload,
        igUsername: cfg.igUsername,
        pin: cfg.pin,
      }),
      signal: controller.signal,
    });
    const text = await res.text();
    const parsed = JSON.parse(text) as { ok?: boolean; error?: string } & T;
    if (!parsed.ok) {
      return { ok: false, error: parsed.error || 'Permintaan Google Drive gagal.' };
    }
    return { ok: true, data: parsed };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi server GAS.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function listCachedDriveMedia(): Promise<DriveCachedMediaRecord[]> {
  return studioDb.driveCache.orderBy('cachedAt').reverse().toArray();
}

export async function getCachedDriveMedia(
  fileId: string
): Promise<DriveCachedMediaRecord | undefined> {
  return studioDb.driveCache.get(fileId);
}

export async function deleteCachedDriveMedia(fileId: string): Promise<void> {
  downloadedFileCache.delete(fileId);
  await studioDb.driveCache.delete(fileId);
}

export async function listDriveFolderViaGas(
  folderIdOrUrl: string
): Promise<{ ok: true; listing: DriveFolderListing } | { ok: false; error: string }> {
  const cleanId = extractDriveFolderId(folderIdOrUrl);
  if (!cleanId || cleanId.length < 10) {
    return { ok: false, error: 'Link atau ID Folder Drive tidak valid.' };
  }

  const res = await postDriveGas<DriveFolderListing>(
    { action: 'list_drive_folder', folderId: cleanId },
    20000
  );
  if (!res.ok) return res;

  const rawFiles = Array.isArray(res.data.files) ? res.data.files : [];
  return {
    ok: true,
    listing: {
      folderId: res.data.folderId,
      folderName: res.data.folderName || 'Folder Drive',
      subfolders: Array.isArray(res.data.subfolders) ? res.data.subfolders : [],
      files: rawFiles.map((f) => ({
        ...f,
        kind: f.kind ?? (String(f.mimeType || '').startsWith('video/') ? 'video' : 'image'),
      })),
    },
  };
}

export async function fetchDriveThumbnailFallback(fileId: string): Promise<string | null> {
  const cached = thumbFallbackCache.get(fileId);
  if (cached) return cached;

  const res = await postDriveGas<{ mimeType: string; dataBase64: string }>(
    { action: 'get_drive_thumb', fileId },
    15000
  );
  if (!res.ok || !res.data.dataBase64) return null;

  const dataUrl = `data:${res.data.mimeType || 'image/png'};base64,${res.data.dataBase64}`;
  thumbFallbackCache.set(fileId, dataUrl);
  return dataUrl;
}

export async function downloadDriveFileToLocal(
  fileId: string,
  onProgress?: (pct: number, msg: string) => void
): Promise<
  | { ok: true; file: File }
  | { ok: false; error: string; tooLarge?: boolean; downloadUrl?: string }
> {
  const cached = downloadedFileCache.get(fileId);
  if (cached) {
    onProgress?.(100, 'Menggunakan salinan cache lokal...');
    return { ok: true, file: cached };
  }

  try {
    const dbCached = await studioDb.driveCache.get(fileId);
    if (dbCached) {
      const file = new File([dbCached.blob], dbCached.name, { type: dbCached.mimeType });
      downloadedFileCache.set(fileId, file);
      onProgress?.(100, 'Menggunakan salinan offline di perangkat...');
      return { ok: true, file };
    }
  } catch {
    // Ignore IndexedDB read fallback
  }

  const cfg = loadCloudSyncConfig();
  const gasUrl = resolveSyncGasUrl(cfg);
  if (!gasUrl || !cfg.igUsername || !cfg.pin) {
    return {
      ok: false,
      error: 'Hubungkan akun di tab Akun (Cloud Sync) terlebih dahulu untuk mengunduh dari Drive.',
    };
  }

  onProgress?.(12, 'Menghubungi Google Drive...');

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', gasUrl, true);
    xhr.setRequestHeader('Content-Type', 'text/plain;charset=utf-8');
    xhr.timeout = 45000;

    let simulatedPct = 15;
    const pulseTimer = setInterval(() => {
      if (simulatedPct < 65) {
        simulatedPct += 5;
        onProgress?.(simulatedPct, 'Mengunduh media dari Drive...');
      }
    }, 350);

    const stopPulse = () => clearInterval(pulseTimer);

    xhr.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        stopPulse();
        const pct = Math.min(95, Math.max(20, Math.round((event.loaded / event.total) * 90)));
        onProgress?.(pct, `Mengunduh... ${pct}%`);
      }
    };

    xhr.onload = async () => {
      stopPulse();
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as {
          ok?: boolean;
          error?: string;
          tooLarge?: boolean;
          downloadUrl?: string;
          name?: string;
          mimeType?: string;
          dataBase64?: string;
        };
        if (!parsed.ok || !parsed.dataBase64) {
          resolve({
            ok: false,
            error: parsed.error || 'Gagal mengunduh file dari Google Drive.',
            tooLarge: parsed.tooLarge,
            downloadUrl: parsed.downloadUrl,
          });
          return;
        }
        onProgress?.(96, 'Menyimpan ke cache perangkat...');
        const mimeType = parsed.mimeType || 'image/jpeg';
        const blob = base64ToBlob(parsed.dataBase64, mimeType);
        const fileName = parsed.name || `drive_${fileId}.jpg`;
        const file = new File([blob], fileName, { type: mimeType });
        downloadedFileCache.set(fileId, file);
        try {
          await studioDb.driveCache.put({
            id: fileId,
            name: fileName,
            kind: mimeType.startsWith('video/') ? 'video' : 'image',
            mimeType,
            size: blob.size,
            blob,
            cachedAt: Date.now(),
          });
        } catch {
          // Non-fatal if IndexedDB quota is tight
        }
        onProgress?.(100, 'Tersimpan offline!');
        resolve({ ok: true, file });
      } catch {
        resolve({ ok: false, error: 'Respons server Drive tidak valid.' });
      }
    };

    xhr.onerror = () => {
      stopPulse();
      resolve({ ok: false, error: 'Koneksi jaringan terputus saat mengunduh.' });
    };

    xhr.ontimeout = () => {
      stopPulse();
      resolve({ ok: false, error: 'Waktu unduh habis. Coba lagi atau pilih file lebih kecil.' });
    };

    xhr.send(
      JSON.stringify({
        action: 'download_drive_file',
        fileId,
        igUsername: cfg.igUsername,
        pin: cfg.pin,
      })
    );
  });
}
