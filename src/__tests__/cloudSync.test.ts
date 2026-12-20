import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('konva', () => ({ default: {} }));

import {
  buildPromptSyncKey,
  connectCloudAccount,
  DEFAULT_SYNC_GAS_URL,
  disconnectCloudAccount,
  normalizeIgUsername,
  renameCloudIgUsername,
  resolveSyncGasUrl,
} from '../engine/cloudSync';

describe('Cloud Sync (GAS + Drive) Helpers & Graceful Offline Fallback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes IG usernames and builds deterministic prompt sync keys', () => {
    expect(normalizeIgUsername('  @Akun.Kita!! ')).toBe('akun.kita');
    expect(normalizeIgUsername('Couple_Studio_26')).toBe('couple_studio_26');

    const key1 = buildPromptSyncKey({
      name: 'Blue Pixel',
      engine: '2d',
      createdAt: 1700000000,
    });
    const key2 = buildPromptSyncKey({
      name: 'Blue Pixel',
      engine: '2d',
      createdAt: 1700000000,
    });
    expect(key1).toBe(key2);
    expect(key1).toBe('2d_1700000000_blue-pixel');
  });

  it('degrades gracefully when GAS server is offline/unreachable without throwing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));

    const res = await connectCloudAccount({
      gasUrl: 'https://script.google.com/macros/s/demo/exec',
      igUsername: '@pasangan.kita',
      pin: '1234',
    });

    expect(res.ok).toBe(false);
    expect(res.offline).toBe(true);
    expect(res.error).toContain('offline');
  });

  it('sends CORS-safe text/plain POST on connect and rename_username', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, igUsername: 'akun.baru' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const res = await renameCloudIgUsername(
      {
        gasUrl: 'https://script.google.com/macros/s/demo/exec',
        igUsername: '@akun.lama',
        pin: '9988',
      },
      '@Akun.Baru'
    );

    expect(res.ok).toBe(true);
    expect(res.igUsername).toBe('akun.baru');
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toEqual({ 'Content-Type': 'text/plain;charset=utf-8' });
    const parsedBody = JSON.parse(init.body as string);
    expect(parsedBody).toEqual({
      action: 'rename_username',
      igUsername: 'akun.lama',
      pin: '9988',
      newIgUsername: 'akun.baru',
    });
  });

  it('resolves custom vs default GAS URL and disconnects account cleanly', () => {
    expect(resolveSyncGasUrl({ gasUrl: ' https://script.google.com/custom ' })).toBe(
      'https://script.google.com/custom'
    );
    expect(resolveSyncGasUrl({ gasUrl: '' })).toBe(DEFAULT_SYNC_GAS_URL);

    const disconnected = disconnectCloudAccount();
    expect(disconnected.enabled).toBe(false);
    expect(disconnected.igUsername).toBe('');
    expect(disconnected.pin).toBe('');
  });
});
