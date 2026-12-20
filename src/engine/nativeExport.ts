import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { blobToBase64 } from './cloudSync';

export interface NativeSaveResult {
  savedPath: string;
  shared: boolean;
}

async function ensureLegacyStoragePermission(): Promise<void> {
  try {
    const status = await Filesystem.checkPermissions();
    if (status.publicStorage !== 'granted') {
      await Filesystem.requestPermissions();
    }
  } catch {
    // Android 11+ scoped storage does not require publicStorage permission for app-owned Documents
  }
}

export async function saveBlobToDevice(
  blob: Blob,
  fileName: string,
  options?: {
    subfolder?: string;
    share?: boolean;
    dialogTitle?: string;
  }
): Promise<NativeSaveResult> {
  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
    return { savedPath: fileName, shared: false };
  }

  await ensureLegacyStoragePermission();
  const base64Data = await blobToBase64(blob);
  const folderPrefix = options?.subfolder ? `IGMemoryStudio/${options.subfolder}` : 'IGMemoryStudio';
  const relPath = `${folderPrefix}/${fileName}`;

  let targetDir = Directory.Documents;
  let savedPathLabel = `Documents/${relPath}`;
  try {
    await Filesystem.writeFile({
      path: relPath,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });
  } catch {
    // Fallback to Directory.Cache if OEM restricts Documents
    targetDir = Directory.Cache;
    savedPathLabel = relPath;
    await Filesystem.writeFile({
      path: relPath,
      data: base64Data,
      directory: Directory.Cache,
      recursive: true,
    });
  }

  let shared = false;
  if (options?.share !== false) {
    try {
      const uriRes = await Filesystem.getUri({
        path: relPath,
        directory: targetDir,
      });
      await Share.share({
        title: fileName,
        files: [uriRes.uri],
        dialogTitle: options?.dialogTitle ?? `Simpan / Bagikan ${fileName}`,
      });
      shared = true;
    } catch {
      // User dismissed share sheet or share unavailable; file is still safely written on disk
    }
  }

  return { savedPath: savedPathLabel, shared };
}

export async function saveProjectFilesAndShareOnNative(
  items: { fileName: string; blob: Blob }[],
  folderName: string,
  zipBlob?: Blob | null
): Promise<{ savedLocation: string }> {
  await ensureLegacyStoragePermission();

  const shareUris: string[] = [];
  let savedBaseDir = `Documents/IGMemoryStudio/${folderName}`;

  for (const item of items) {
    const base64 = await blobToBase64(item.blob);
    const relPath = `IGMemoryStudio/${folderName}/${item.fileName}`;
    try {
      await Filesystem.writeFile({
        path: relPath,
        data: base64,
        directory: Directory.Documents,
        recursive: true,
      });
      if (!item.fileName.endsWith('.txt')) {
        const uriRes = await Filesystem.getUri({
          path: relPath,
          directory: Directory.Documents,
        });
        shareUris.push(uriRes.uri);
      }
    } catch {
      savedBaseDir = `Cache/${folderName}`;
      await Filesystem.writeFile({
        path: relPath,
        data: base64,
        directory: Directory.Cache,
        recursive: true,
      });
      if (!item.fileName.endsWith('.txt')) {
        const uriRes = await Filesystem.getUri({
          path: relPath,
          directory: Directory.Cache,
        });
        shareUris.push(uriRes.uri);
      }
    }
  }

  let zipUri: string | null = null;
  if (zipBlob) {
    const zipRelPath = `IGMemoryStudio/${folderName}.zip`;
    const zipBase64 = await blobToBase64(zipBlob);
    try {
      await Filesystem.writeFile({
        path: zipRelPath,
        data: zipBase64,
        directory: Directory.Documents,
        recursive: true,
      });
      const res = await Filesystem.getUri({
        path: zipRelPath,
        directory: Directory.Documents,
      });
      zipUri = res.uri;
    } catch {
      await Filesystem.writeFile({
        path: zipRelPath,
        data: zipBase64,
        directory: Directory.Cache,
        recursive: true,
      });
      const res = await Filesystem.getUri({
        path: zipRelPath,
        directory: Directory.Cache,
      });
      zipUri = res.uri;
    }
  }

  try {
    const filesToShare = shareUris.length > 0 ? shareUris : zipUri ? [zipUri] : [];
    if (filesToShare.length > 0) {
      await Share.share({
        title: `${folderName} (${items.length} file)`,
        files: filesToShare,
        dialogTitle: `Simpan / Bagikan ${folderName}`,
      });
    }
  } catch {
    // Ignore user dismissal; files are already saved to Documents/IGMemoryStudio/
  }

  return { savedLocation: savedBaseDir };
}
