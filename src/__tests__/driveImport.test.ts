import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../db/studioDb', () => ({
  studioDb: {
    driveCache: {
      get: async () => undefined,
      put: async () => undefined,
      delete: async () => undefined,
      orderBy: () => ({ reverse: () => ({ toArray: async () => [] }) }),
    },
  },
}));

vi.mock('../engine/cloudSync', () => ({
  base64ToBlob: () => new Blob(),
  loadCloudSyncConfig: () => ({
    enabled: false,
    gasUrl: '',
    igUsername: '',
    pin: '',
    autoSyncOnStartup: true,
  }),
  resolveSyncGasUrl: () => '',
}));

import {
  extractDriveFolderId,
  loadSavedDriveFolders,
  removeSavedDriveFolder,
  saveDriveFolderPreset,
} from '../engine/driveImport';

describe('driveImport utilities', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, val: string) => {
          store.set(key, String(val));
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
        clear: () => store.clear(),
      },
    });
  });

  it('extracts Drive folder IDs from full URLs and raw IDs', () => {
    expect(
      extractDriveFolderId('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz?usp=sharing')
    ).toBe('1AbCdEfGhIjKlMnOpQrStUvWxYz');

    expect(
      extractDriveFolderId('https://drive.google.com/drive/u/0/folders/9XyZ_1234567890-abc')
    ).toBe('9XyZ_1234567890-abc');

    expect(
      extractDriveFolderId('https://drive.google.com/open?id=1FolderParamId987654321')
    ).toBe('1FolderParamId987654321');

    expect(extractDriveFolderId('  1RawFolderId_12345  ')).toBe('1RawFolderId_12345');
  });

  it('saves, deduplicates, and removes saved Drive folder presets', () => {
    saveDriveFolderPreset(
      'https://drive.google.com/drive/folders/1FolderAlpha123456',
      'Foto Liburan'
    );
    saveDriveFolderPreset('1FolderBeta654321', 'Kencan Sore');
    saveDriveFolderPreset('1FolderAlpha123456', 'Foto Liburan Update');

    const saved = loadSavedDriveFolders();
    expect(saved).toHaveLength(2);
    expect(saved[0].id).toBe('1FolderAlpha123456');
    expect(saved[0].name).toBe('Foto Liburan Update');

    const afterRemove = removeSavedDriveFolder('1FolderAlpha123456');
    expect(afterRemove).toHaveLength(1);
    expect(afterRemove[0].id).toBe('1FolderBeta654321');
  });
});
