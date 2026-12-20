import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudDownload,
  Download,
  ExternalLink,
  Film,
  Folder,
  HardDrive,
  Image as ImageIcon,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { loadCloudSyncConfig, resolveSyncGasUrl } from '../engine/cloudSync';
import {
  deleteCachedDriveMedia,
  downloadDriveFileToLocal,
  extractDriveFolderId,
  fetchDriveThumbnailFallback,
  listCachedDriveMedia,
  listDriveFolderViaGas,
  loadSavedDriveFolders,
  removeSavedDriveFolder,
  saveDriveFolderPreset,
  type DriveFileItem,
  type DriveFolderListing,
  type SavedDriveFolder,
} from '../engine/driveImport';
import { saveBlobToDevice } from '../engine/nativeExport';
import type { DriveCachedMediaRecord } from '../types/studio';
import { StudioSegmentedControl } from './StudioFormControls';

interface DriveLibraryViewProps {
  onOpenSyncTab?: () => void;
}

type DriveMediaFilter = 'all' | 'image' | 'video' | 'cached';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function DriveThumb({
  file,
  large = false,
}: {
  file: DriveFileItem;
  large?: boolean;
}) {
  const [src, setSrc] = useState(file.thumbnailUrl);
  const [loaded, setLoaded] = useState(false);
  const [triedFallback, setTriedFallback] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(file.thumbnailUrl);
    setLoaded(false);
    setTriedFallback(false);
    setFailed(false);
  }, [file.id, file.thumbnailUrl]);

  const handleError = async () => {
    if (triedFallback) {
      setFailed(true);
      return;
    }
    setTriedFallback(true);
    const fb = await fetchDriveThumbnailFallback(file.id);
    if (fb) {
      setSrc(fb);
    } else {
      setFailed(true);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--color-paper-2)]">
      {!loaded && !failed && (
        <div aria-hidden="true" className="studio-skeleton absolute inset-0" />
      )}
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[var(--color-ink-3)]">
          {file.kind === 'video' ? (
            <Film className={large ? 'h-9 w-9' : 'h-6 w-6'} />
          ) : (
            <ImageIcon className={large ? 'h-9 w-9' : 'h-6 w-6'} />
          )}
          <span className="font-mono-tech text-[9px] uppercase">
            {file.kind === 'video' ? 'VIDEO DRIVE' : 'NO PREVIEW'}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={file.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className={`h-full w-full transition-opacity duration-200 ${
            large ? 'object-contain' : 'object-cover'
          } ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  );
}

export function DriveLibraryView({ onOpenSyncTab }: DriveLibraryViewProps) {
  const [folderInput, setFolderInput] = useState('');
  const [folderLabelInput, setFolderLabelInput] = useState('');
  const [savedFolders, setSavedFolders] = useState<SavedDriveFolder[]>(() =>
    loadSavedDriveFolders()
  );
  const [breadcrumbs, setBreadcrumbs] = useState<{ id: string; name: string }[]>([]);
  const [listing, setListing] = useState<DriveFolderListing | null>(null);
  const [loadingFolder, setLoadingFolder] = useState(false);

  const [filterMode, setFilterMode] = useState<DriveMediaFilter>('all');
  const [cachedItems, setCachedItems] = useState<DriveCachedMediaRecord[]>([]);
  const [cachedUrls, setCachedUrls] = useState<Record<string, string>>({});
  const [loadingCache, setLoadingCache] = useState(true);

  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [detailItem, setDetailItem] = useState<DriveFileItem | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadPct, setDownloadPct] = useState(0);
  const [downloadMsg, setDownloadMsg] = useState('');
  const [tooLargeUrl, setTooLargeUrl] = useState<string | null>(null);

  const cfg = loadCloudSyncConfig();
  const isConnected = Boolean(resolveSyncGasUrl(cfg) && cfg.igUsername && cfg.pin);

  const refreshCache = async () => {
    setLoadingCache(true);
    try {
      const items = await listCachedDriveMedia();
      setCachedItems(items);
    } finally {
      setLoadingCache(false);
    }
  };

  useEffect(() => {
    void refreshCache();
  }, []);

  useEffect(() => {
    const urls: Record<string, string> = {};
    for (const item of cachedItems) {
      urls[item.id] = URL.createObjectURL(item.blob);
    }
    setCachedUrls(urls);
    return () => {
      for (const u of Object.values(urls)) {
        URL.revokeObjectURL(u);
      }
    };
  }, [cachedItems]);

  useEffect(() => {
    if (!detailItem) return;
    const handleAndroidBack = (e: Event) => {
      e.preventDefault();
      if (!downloading) setDetailItem(null);
    };
    window.addEventListener('studio-android-back', handleAndroidBack);
    return () => window.removeEventListener('studio-android-back', handleAndroidBack);
  }, [detailItem, downloading]);

  useEffect(() => {
    if (isConnected && savedFolders.length > 0 && !listing) {
      void openFolder(savedFolders[0].id, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cachedMap = new Map(cachedItems.map((c) => [c.id, c]));

  const openFolder = async (idOrUrl: string, pushCrumb = true) => {
    const cleanId = extractDriveFolderId(idOrUrl);
    if (!cleanId) {
      setError('Masukkan link atau ID Folder Google Drive terlebih dahulu.');
      return;
    }
    setLoadingFolder(true);
    setError(null);
    setStatus(null);
    const res = await listDriveFolderViaGas(cleanId);
    setLoadingFolder(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    setListing(res.listing);
    setFolderInput(res.listing.folderId);
    if (filterMode === 'cached') setFilterMode('all');

    if (pushCrumb) {
      setBreadcrumbs((prev) => {
        const idx = prev.findIndex((c) => c.id === res.listing.folderId);
        if (idx >= 0) return prev.slice(0, idx + 1);
        return [...prev, { id: res.listing.folderId, name: res.listing.folderName }];
      });
    } else {
      setBreadcrumbs([{ id: res.listing.folderId, name: res.listing.folderName }]);
    }
  };

  const handleSaveFolder = () => {
    const targetId = extractDriveFolderId(folderInput || listing?.folderId || '');
    if (!targetId) {
      setError('Masukkan link atau ID Folder Drive terlebih dahulu sebelum menyimpan.');
      return;
    }
    const label =
      folderLabelInput.trim() ||
      (listing?.folderId === targetId ? listing.folderName : '') ||
      'Folder Drive';
    const next = saveDriveFolderPreset(targetId, label);
    setSavedFolders(next);
    setFolderLabelInput('');
    setStatus(`Folder "${label}" disimpan ke daftar cepat Drive.`);
  };

  const handleRemoveSaved = (id: string) => {
    setSavedFolders(removeSavedDriveFolder(id));
  };

  const handleDownloadToDevice = async (file: DriveFileItem) => {
    if (downloading) return;
    setDownloading(true);
    setTooLargeUrl(null);
    setError(null);
    setDownloadPct(10);
    setDownloadMsg('Mempersiapkan unduhan...');

    const res = await downloadDriveFileToLocal(file.id, (pct, msg) => {
      setDownloadPct(pct);
      setDownloadMsg(msg);
    });

    setDownloading(false);
    if (!res.ok) {
      setError(res.error);
      if (res.tooLarge && res.downloadUrl) {
        setTooLargeUrl(res.downloadUrl);
      }
      return;
    }

    await refreshCache();
    setStatus(`"${file.name}" berhasil diunduh & disimpan offline di perangkat.`);
  };

  const handleSaveToGallery = async (item: DriveCachedMediaRecord) => {
    setStatus(null);
    setError(null);
    try {
      const res = await saveBlobToDevice(item.blob, item.name, {
        subfolder: 'Drive_Offline',
        dialogTitle: `Simpan / Bagikan ${item.name}`,
      });
      setStatus(`"${item.name}" tersimpan ke ${res.savedPath}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan salinan media.');
    }
  };

  const handleDeleteCached = async (id: string) => {
    await deleteCachedDriveMedia(id);
    await refreshCache();
    if (detailItem?.id === id && filterMode === 'cached') {
      setDetailItem(null);
    }
  };

  const filteredRemoteFiles = (listing?.files ?? []).filter((f) => {
    if (filterMode === 'image') return f.kind === 'image';
    if (filterMode === 'video') return f.kind === 'video';
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-[var(--color-rule)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-3xl font-bold text-[var(--color-ink)] sm:text-4xl">
            Google Drive Media
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Setup folder Drive bersama, lihat preview ringan foto &amp; video, lalu unduh ke cache
            perangkat untuk dipakai kapan saja di Kanvas &amp; Slide.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/70 px-3 py-1.5 font-mono-tech text-[11px] text-[var(--color-ink-2)]">
            <HardDrive className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>{cachedItems.length} OFFLINE DI HP</span>
          </div>

          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/70 px-3 py-1.5 font-mono-tech text-[11px] text-[var(--color-ink-2)]">
            <Cloud
              className={`h-3.5 w-3.5 ${
                isConnected ? 'text-[var(--color-success)]' : 'text-[var(--color-ink-3)]'
              }`}
            />
            <span>{isConnected ? `@${cfg.igUsername}` : 'BELUM LOGIN AKUN'}</span>
          </div>
        </div>
      </header>

      {/* Setup Folder Drive Panel */}
      <section
        className="mt-6 space-y-4 rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-3">
          <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
            Setup &amp; Daftar Folder Google Drive
          </span>
          {!isConnected && onOpenSyncTab && (
            <button
              type="button"
              onClick={onOpenSyncTab}
              className="font-mono-tech text-[11px] font-medium text-[var(--color-accent)] underline cursor-pointer"
            >
              Hubungkan Akun di Tab Akun →
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void openFolder(folderInput, false);
          }}
          className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_200px_auto_auto]"
        >
          <input
            type="text"
            value={folderInput}
            onChange={(e) => setFolderInput(e.target.value)}
            placeholder="Tempel Link Folder Google Drive atau ID Folder..."
            className="studio-input font-mono-tech text-xs"
          />
          <input
            type="text"
            value={folderLabelInput}
            onChange={(e) => setFolderLabelInput(e.target.value)}
            placeholder="Label folder (opsional)"
            className="studio-input text-xs"
          />
          <button
            type="submit"
            disabled={!isConnected || loadingFolder || !folderInput.trim()}
            className="studio-btn-primary rounded-[var(--radius-sm)]"
          >
            {loadingFolder ? 'Membuka...' : 'Buka Folder'}
          </button>
          <button
            type="button"
            onClick={handleSaveFolder}
            disabled={!folderInput.trim() && !listing}
            className="studio-btn-ghost rounded-[var(--radius-sm)]"
          >
            <BookmarkPlus className="h-4 w-4 text-[var(--color-accent)]" />
            <span>Simpan</span>
          </button>
        </form>

        {savedFolders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
              Folder Tersimpan:
            </span>
            {savedFolders.map((sf) => (
              <div
                key={sf.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                  listing?.folderId === sf.id
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-ink)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
                }`}
              >
                <button
                  type="button"
                  disabled={!isConnected}
                  onClick={() => void openFolder(sf.id, false)}
                  className="flex items-center gap-1.5 font-medium cursor-pointer disabled:opacity-50"
                >
                  <Folder className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                  <span>{sf.name}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Hapus folder ${sf.name}`}
                  onClick={() => handleRemoveSaved(sf.id)}
                  className="text-[var(--color-ink-3)] hover:text-[var(--color-danger)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {status && (
        <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 px-4 py-2.5 text-xs text-[var(--color-ink)]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
          <span>{status}</span>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-4 py-2.5 text-xs text-[var(--color-danger)]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          {tooLargeUrl && (
            <a
              href={tooLargeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--color-danger)]/40 bg-white/80 px-2.5 py-1 font-medium text-[var(--color-ink)]"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Unduh dari Drive</span>
            </a>
          )}
        </div>
      )}

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="w-full sm:w-[430px]">
          <StudioSegmentedControl<DriveMediaFilter>
            value={filterMode}
            onChange={setFilterMode}
            options={[
              { value: 'all', label: 'Semua' },
              { value: 'image', label: 'Foto' },
              { value: 'video', label: 'Video' },
              { value: 'cached', label: `Di HP (${cachedItems.length})` },
            ]}
          />
        </div>

        {filterMode !== 'cached' && breadcrumbs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 text-xs text-[var(--color-ink-2)]">
            {breadcrumbs.map((crumb, idx) => (
              <span key={crumb.id} className="inline-flex items-center gap-1">
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[var(--color-ink-3)]" />}
                <button
                  type="button"
                  onClick={() => void openFolder(crumb.id, true)}
                  className={`rounded-[4px] px-1.5 py-0.5 hover:bg-[var(--color-paper-2)] cursor-pointer ${
                    idx === breadcrumbs.length - 1
                      ? 'font-semibold text-[var(--color-ink)]'
                      : 'text-[var(--color-ink-3)]'
                  }`}
                >
                  {crumb.name}
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Main Content */}
      <section className="mt-5">
        {filterMode === 'cached' ? (
          loadingCache ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-2.5"
                >
                  <div className="studio-skeleton aspect-square w-full rounded-[var(--radius-xs)]" />
                  <div className="studio-skeleton mt-2 h-3 w-3/4 rounded-[var(--radius-xs)]" />
                </div>
              ))}
            </div>
          ) : cachedItems.length === 0 ? (
            <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule)] bg-[var(--color-paper)] p-10 text-center text-xs text-[var(--color-ink-3)]">
              Belum ada foto/video Drive yang disimpan offline di perangkat ini. Buka folder Drive
              lalu klik <strong>Unduh ke Perangkat</strong> pada media yang ingin disimpan.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {cachedItems.map((item) => {
                const url = cachedUrls[item.id];
                return (
                  <div
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)]"
                    style={{ boxShadow: 'var(--shadow-card)' }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setDetailItem({
                          id: item.id,
                          name: item.name,
                          kind: item.kind,
                          mimeType: item.mimeType,
                          size: item.size,
                          modifiedTime: item.cachedAt,
                          thumbnailUrl: url || '',
                        })
                      }
                      className="relative aspect-square w-full overflow-hidden border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] cursor-pointer"
                    >
                      {url &&
                        (item.kind === 'video' ? (
                          <video src={url} className="h-full w-full object-cover" muted />
                        ) : (
                          <img src={url} alt={item.name} className="h-full w-full object-cover" />
                        ))}
                      {item.kind === 'video' && (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 font-mono-tech text-[9px] text-white">
                          <Play className="h-2.5 w-2.5 fill-white" />
                          <span>VIDEO</span>
                        </span>
                      )}
                      <span className="absolute right-2 bottom-2 rounded-full bg-[var(--color-success)] px-2 py-0.5 font-mono-tech text-[9px] font-semibold text-white">
                        OFFLINE
                      </span>
                    </button>

                    <div className="flex items-center justify-between gap-2 p-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-[var(--color-ink)]">
                          {item.name}
                        </p>
                        <p className="font-mono-tech text-[9px] text-[var(--color-ink-3)]">
                          {formatBytes(item.size)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSaveToGallery(item)}
                          title="Simpan ke perangkat"
                          className="studio-btn-ghost min-h-[28px] px-1.5 py-0.5"
                        >
                          <Download className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCached(item.id)}
                          title="Hapus dari cache HP"
                          className="studio-btn-ghost min-h-[28px] px-1.5 py-0.5 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : !isConnected ? (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-paper)] p-10 text-center">
            <Cloud className="mx-auto h-8 w-8 text-[var(--color-accent)]" />
            <p className="mt-2 text-sm font-semibold text-[var(--color-ink)]">
              Hubungkan Akun Terlebih Dahulu
            </p>
            <p className="mt-1 text-xs text-[var(--color-ink-2)]">
              Masuk dengan Username IG &amp; PIN di tab <strong>Akun</strong> untuk menjelajahi folder
              Google Drive lewat backend GAS.
            </p>
          </div>
        ) : loadingFolder ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((idx) => (
              <div
                key={idx}
                aria-hidden="true"
                className="rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-2.5"
              >
                <div className="studio-skeleton aspect-square w-full rounded-[var(--radius-xs)]" />
                <div className="studio-skeleton mt-2 h-3 w-3/4 rounded-[var(--radius-xs)]" />
              </div>
            ))}
          </div>
        ) : listing ? (
          <div className="space-y-4">
            {listing.subfolders.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
                {listing.subfolders.map((sf) => (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => void openFolder(sf.id, true)}
                    className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2.5 text-left text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] cursor-pointer"
                  >
                    <Folder className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                    <span className="truncate">{sf.name}</span>
                  </button>
                ))}
              </div>
            )}

            {filteredRemoteFiles.length === 0 ? (
              <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule)] bg-[var(--color-paper)] p-10 text-center text-xs text-[var(--color-ink-3)]">
                Tidak ada {filterMode === 'video' ? 'video' : 'foto/video'} di dalam folder ini.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {filteredRemoteFiles.map((file) => {
                  const isCached = cachedMap.has(file.id);
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => {
                        setTooLargeUrl(null);
                        setDetailItem(file);
                      }}
                      className="group overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] text-left transition-all hover:border-[var(--color-accent)] cursor-pointer"
                      style={{ boxShadow: 'var(--shadow-card)' }}
                    >
                      <div className="relative aspect-square w-full overflow-hidden border-b border-[var(--color-rule)]">
                        <DriveThumb file={file} />
                        {file.kind === 'video' && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 font-mono-tech text-[9px] text-white">
                            <Play className="h-2.5 w-2.5 fill-white" />
                            <span>VIDEO</span>
                          </span>
                        )}
                        {isCached && (
                          <span className="absolute right-2 bottom-2 rounded-full bg-[var(--color-success)] px-2 py-0.5 font-mono-tech text-[9px] font-semibold text-white">
                            OFFLINE
                          </span>
                        )}
                      </div>
                      <div className="p-2.5">
                        <p className="truncate text-[11px] font-semibold text-[var(--color-ink)]">
                          {file.name}
                        </p>
                        <p className="font-mono-tech text-[9px] text-[var(--color-ink-3)]">
                          {formatBytes(file.size)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule)] bg-[var(--color-paper)] p-10 text-center text-xs text-[var(--color-ink-3)]">
            Tempel link folder Google Drive Anda di atas lalu klik <strong>Buka Folder</strong>{' '}
            untuk melihat daftar foto dan video.
          </div>
        )}
      </section>

      {/* Detail Preview & Offline Cache Modal */}
      {detailItem && (
        <div
          className="studio-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-xs md:items-center md:p-4"
          onClick={() => {
            if (!downloading) setDetailItem(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="studio-drawer-enter flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-y-auto rounded-t-[20px] border border-b-0 border-[var(--color-rule-strong)] bg-[var(--color-paper)] pb-[var(--safe-bottom)] shadow-2xl md:grid md:max-h-[90vh] md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:rounded-[var(--radius-md)] md:border-b md:pb-0"
          >
            <div className="col-span-full flex shrink-0 justify-center pt-2.5 pb-1 md:hidden">
              <span className="h-1 w-10 rounded-full bg-[var(--color-ink-3)]/40" aria-hidden="true" />
            </div>
            <div className="drafting-mat flex aspect-[4/5] max-h-[420px] items-center justify-center overflow-hidden border-b border-[var(--color-rule)] sm:border-r sm:border-b-0">
              {cachedUrls[detailItem.id] && detailItem.kind === 'video' ? (
                <video
                  src={cachedUrls[detailItem.id]}
                  controls
                  playsInline
                  className="h-full w-full object-contain bg-black"
                />
              ) : (
                <DriveThumb file={detailItem} large />
              )}
            </div>

            <div className="flex flex-col justify-between space-y-4 p-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                      {detailItem.kind === 'video' ? 'Video Google Drive' : 'Foto Google Drive'}
                    </span>
                    <h3 className="mt-1 break-words text-sm font-semibold text-[var(--color-ink)]">
                      {detailItem.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => setDetailItem(null)}
                    className="studio-btn-ghost min-h-[28px] px-1.5 py-1"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <dl className="grid grid-cols-2 gap-2 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 p-3 text-xs">
                  <div>
                    <dt className="font-mono-tech text-[10px] text-[var(--color-ink-3)] uppercase">
                      Ukuran
                    </dt>
                    <dd className="font-semibold text-[var(--color-ink)]">
                      {formatBytes(detailItem.size)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono-tech text-[10px] text-[var(--color-ink-3)] uppercase">
                      Status
                    </dt>
                    <dd className="font-semibold text-[var(--color-ink)]">
                      {cachedMap.has(detailItem.id) ? 'Tersimpan Offline' : 'Di Google Drive'}
                    </dd>
                  </div>
                </dl>

                {downloading && (
                  <div className="space-y-1.5 rounded-[var(--radius-xs)] border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/8 p-3">
                    <div className="flex items-center justify-between font-mono-tech text-[11px] text-[var(--color-accent)]">
                      <span>{downloadMsg || 'Mengunduh...'}</span>
                      <span>{downloadPct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-paper-3)]">
                      <div
                        className="h-full rounded-full bg-[var(--color-accent)] transition-all duration-200"
                        style={{ width: `${downloadPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {cachedMap.has(detailItem.id) ? (
                  <button
                    type="button"
                    onClick={() => handleSaveToGallery(cachedMap.get(detailItem.id)!)}
                    className="studio-btn-primary w-full rounded-[var(--radius-sm)] py-2.5"
                  >
                    <Download className="h-4 w-4" />
                    <span>Simpan Salinan ke Galeri / File</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={downloading || !isConnected}
                    onClick={() => void handleDownloadToDevice(detailItem)}
                    className="studio-btn-primary w-full rounded-[var(--radius-sm)] py-2.5"
                  >
                    <CloudDownload className="h-4 w-4" />
                    <span>
                      {downloading
                        ? `Mengunduh (${downloadPct}%)...`
                        : 'Unduh & Simpan Offline di Perangkat'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
