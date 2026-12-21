import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkPlus,
  ChevronRight,
  Cloud,
  CloudDownload,
  Film,
  Folder,
  HardDrive,
  Image as ImageIcon,
  Play,
  X,
} from 'lucide-react';
import { loadCloudSyncConfig, resolveSyncGasUrl } from '../engine/cloudSync';
import {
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
import type { DriveCachedMediaRecord } from '../types/studio';

interface DriveMediaPickerModalProps {
  open: boolean;
  title?: string;
  mediaFilter?: 'image' | 'all';
  onClose: () => void;
  onSelectFile: (file: File) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function DriveThumbTile({
  file,
  large = false,
}: {
  file: DriveFileItem;
  large?: boolean;
}) {
  const [src, setSrc] = useState<string>(file.thumbnailUrl);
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
    const fallbackUrl = await fetchDriveThumbnailFallback(file.id);
    if (fallbackUrl) {
      setSrc(fallbackUrl);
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
            <Film className={large ? 'h-8 w-8' : 'h-5 w-5'} />
          ) : (
            <ImageIcon className={large ? 'h-8 w-8' : 'h-5 w-5'} />
          )}
          <span className="font-mono-tech text-[9px]">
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

export function DriveMediaPickerModal({
  open,
  title = 'Import Media dari Google Drive',
  mediaFilter = 'image',
  onClose,
  onSelectFile,
}: DriveMediaPickerModalProps) {
  const [sourceTab, setSourceTab] = useState<'drive' | 'cache'>('drive');
  const [folderInput, setFolderInput] = useState('');
  const [savedFolders, setSavedFolders] = useState<SavedDriveFolder[]>(() =>
    loadSavedDriveFolders()
  );
  const [cachedItems, setCachedItems] = useState<DriveCachedMediaRecord[]>([]);
  const [cachedUrls, setCachedUrls] = useState<Record<string, string>>({});
  const [breadcrumbs, setBreadcrumbs] = useState<{ id: string; name: string }[]>([]);
  const [listing, setListing] = useState<DriveFolderListing | null>(null);
  const [loadingFolder, setLoadingFolder] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<DriveFileItem | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadPct, setDownloadPct] = useState(0);
  const [downloadMsg, setDownloadMsg] = useState('');

  const cfg = loadCloudSyncConfig();
  const isConnected = Boolean(resolveSyncGasUrl(cfg) && cfg.igUsername && cfg.pin);

  useEffect(() => {
    if (!open) return;
    const list = loadSavedDriveFolders();
    setSavedFolders(list);
    setError(null);
    setSelectedFile(null);
    setDownloading(false);
    void listCachedDriveMedia().then(setCachedItems);
    if (!listing && list.length > 0 && isConnected) {
      void openFolder(list[0].id, false);
    } else if (!isConnected) {
      setSourceTab('cache');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, cachedItems]);

  useEffect(() => {
    if (!open) return;
    const handleAndroidBack = (e: Event) => {
      e.preventDefault();
      if (downloading) return;
      if (selectedFile) {
        setSelectedFile(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('studio-android-back', handleAndroidBack);
    return () => window.removeEventListener('studio-android-back', handleAndroidBack);
  }, [open, downloading, selectedFile, onClose]);

  if (!open) return null;

  const filteredCached = cachedItems.filter(
    (c) => mediaFilter === 'all' || c.kind === 'image'
  );
  const filteredRemote = (listing?.files ?? []).filter(
    (f) => mediaFilter === 'all' || f.kind === 'image'
  );

  const openFolder = async (idOrUrl: string, pushCrumb = true) => {
    const cleanId = extractDriveFolderId(idOrUrl);
    if (!cleanId) {
      setError('Masukkan link atau ID Folder Google Drive terlebih dahulu.');
      return;
    }
    setLoadingFolder(true);
    setError(null);
    setSelectedFile(null);
    const res = await listDriveFolderViaGas(cleanId);
    setLoadingFolder(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }

    setListing(res.listing);
    setFolderInput(res.listing.folderId);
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

  const handleSaveCurrentFolder = () => {
    if (!listing) return;
    const next = saveDriveFolderPreset(listing.folderId, listing.folderName);
    setSavedFolders(next);
  };

  const handleRemoveSaved = (id: string) => {
    setSavedFolders(removeSavedDriveFolder(id));
  };

  const handleConfirmDownload = async () => {
    if (!selectedFile || downloading) return;
    setDownloading(true);
    setError(null);
    setDownloadPct(8);
    setDownloadMsg('Mempersiapkan unduhan...');

    const res = await downloadDriveFileToLocal(selectedFile.id, (pct, msg) => {
      setDownloadPct(pct);
      setDownloadMsg(msg);
    });

    if (!res.ok) {
      setDownloading(false);
      setError(res.error);
      return;
    }

    onSelectFile(res.file);
    setDownloading(false);
    onClose();
  };

  return (
    <div
      className="studio-backdrop-enter fixed inset-0 z-[110] flex items-end justify-center bg-black/70 p-0 backdrop-blur-xs md:items-center md:p-6"
      onClick={() => {
        if (!downloading) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="studio-drawer-enter flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[20px] border border-b-0 border-[var(--color-rule-strong)] bg-[var(--color-paper)] pb-[var(--safe-bottom)] shadow-2xl md:max-h-[90vh] md:rounded-[var(--radius-md)] md:border-b md:pb-0"
      >
        <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden">
          <span className="h-1 w-10 rounded-full bg-[var(--color-ink-3)]/40" aria-hidden="true" />
        </div>
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]/70 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] bg-[var(--color-accent)]/12 text-[var(--color-accent)]">
              <Cloud className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
                {title}
              </h3>
              <p className="text-[11px] text-[var(--color-ink-3)]">
                Preview thumbnail ringan — foto terpilih otomatis diunduh lokal ke perangkat Anda.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={downloading}
            onClick={onClose}
            aria-label="Tutup Google Drive Picker"
            className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-xs)] px-2 py-1"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* Source Switcher: Jelajah Drive vs Cache HP */}
          <div className="mb-4 flex items-center gap-2 border-b border-[var(--color-rule)] pb-3">
            <button
              type="button"
              onClick={() => {
                setSourceTab('drive');
                setSelectedFile(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] px-3 py-1.5 text-xs font-medium cursor-pointer ${
                sourceTab === 'drive'
                  ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                  : 'border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
              }`}
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>Jelajah Drive</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSourceTab('cache');
                setSelectedFile(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] px-3 py-1.5 text-xs font-medium cursor-pointer ${
                sourceTab === 'cache'
                  ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                  : 'border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
              }`}
            >
              <HardDrive className="h-3.5 w-3.5" />
              <span>Tersimpan di HP ({filteredCached.length})</span>
            </button>
          </div>

          {sourceTab === 'cache' ? (
            filteredCached.length === 0 ? (
              <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--color-rule)] p-8 text-center text-xs text-[var(--color-ink-3)]">
                Belum ada media Drive yang tersimpan di cache HP. Unduh dari tab{' '}
                <strong>Jelajah Drive</strong> atau menu <strong>Drive</strong> terlebih dahulu.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {filteredCached.map((item) => {
                  const url = cachedUrls[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        const file = new File([item.blob], item.name, { type: item.mimeType });
                        onSelectFile(file);
                        onClose();
                      }}
                      className="group overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] text-left transition-all hover:border-[var(--color-accent)] cursor-pointer"
                    >
                      <div className="relative aspect-square w-full overflow-hidden border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]">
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
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[11px] font-medium text-[var(--color-ink)]">
                          {item.name}
                        </p>
                        <p className="font-mono-tech text-[9px] text-[var(--color-ink-3)]">
                          {formatBytes(item.size)} · OFFLINE
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : !isConnected ? (
            <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-paper-2)]/50 p-6 text-center">
              <Cloud className="mx-auto h-7 w-7 text-[var(--color-accent)]" />
              <p className="mt-2 text-sm font-semibold text-[var(--color-ink)]">
                Akun Cloud Sync Belum Terhubung
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-2)]">
                Buka tab <strong>Akun</strong> di panel kiri dan masuk dengan Username IG &amp; PIN
                untuk mengakses folder Google Drive lewat backend GAS.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Folder Link/ID Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void openFolder(folderInput, false);
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <input
                  type="text"
                  value={folderInput}
                  onChange={(e) => setFolderInput(e.target.value)}
                  placeholder="Tempel link folder Google Drive atau ID folder..."
                  className="studio-input flex-1 font-mono-tech text-xs"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={loadingFolder || !folderInput.trim()}
                    className="studio-btn-primary min-h-[38px] rounded-[var(--radius-sm)] px-4"
                  >
                    {loadingFolder ? 'Membuka...' : 'Buka Folder'}
                  </button>
                  {listing && (
                    <button
                      type="button"
                      onClick={handleSaveCurrentFolder}
                      title="Simpan folder ini ke daftar cepat"
                      className="studio-btn-ghost min-h-[38px] rounded-[var(--radius-sm)] px-3 text-xs"
                    >
                      <BookmarkPlus className="h-4 w-4 text-[var(--color-accent)]" />
                      <span className="hidden sm:inline">Simpan</span>
                    </button>
                  )}
                </div>
              </form>

              {/* Saved Folders */}
              {savedFolders.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                    Tersimpan:
                  </span>
                  {savedFolders.map((sf) => (
                    <div
                      key={sf.id}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] ${
                        listing?.folderId === sf.id
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-ink)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void openFolder(sf.id, false)}
                        className="flex items-center gap-1 font-medium cursor-pointer"
                      >
                        <Folder className="h-3 w-3 text-[var(--color-accent)]" />
                        <span className="max-w-[140px] truncate">{sf.name}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${sf.name}`}
                        onClick={() => handleRemoveSaved(sf.id)}
                        className="ml-0.5 text-[var(--color-ink-3)] hover:text-[var(--color-danger)] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-3.5 py-2.5 text-xs text-[var(--color-danger)]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Detail Preview & Download Confirmation */}
              {selectedFile ? (
                <div className="grid gap-5 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-4 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                  <div className="drafting-mat flex aspect-[4/5] max-h-[360px] w-full items-center justify-center overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)]">
                    <DriveThumbTile file={selectedFile} large />
                  </div>

                  <div className="flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <button
                        type="button"
                        disabled={downloading}
                        onClick={() => setSelectedFile(null)}
                        className="studio-btn-ghost min-h-[30px] rounded-[var(--radius-xs)] px-2.5 py-1 text-xs"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Kembali ke Grid</span>
                      </button>

                      <div>
                        <p className="font-mono-tech text-[10px] tracking-wider text-[var(--color-ink-3)] uppercase">
                          Detail Foto Drive
                        </p>
                        <h4 className="mt-1 break-words text-sm font-semibold text-[var(--color-ink)]">
                          {selectedFile.name}
                        </h4>
                      </div>

                      <dl className="grid grid-cols-2 gap-2 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3 text-xs">
                        <div>
                          <dt className="font-mono-tech text-[10px] text-[var(--color-ink-3)] uppercase">
                            Ukuran
                          </dt>
                          <dd className="font-semibold text-[var(--color-ink)]">
                            {formatBytes(selectedFile.size)}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-mono-tech text-[10px] text-[var(--color-ink-3)] uppercase">
                            Tipe
                          </dt>
                          <dd className="truncate font-mono-tech text-[11px] text-[var(--color-ink)]">
                            {selectedFile.mimeType}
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

                    <button
                      type="button"
                      disabled={downloading}
                      onClick={handleConfirmDownload}
                      className="studio-btn-primary w-full rounded-[var(--radius-sm)] py-2.5"
                    >
                      <CloudDownload className="h-4 w-4" />
                      <span>
                        {downloading
                          ? `Mengunduh (${downloadPct}%)...`
                          : 'Unduh ke Perangkat & Pakai Foto'}
                      </span>
                    </button>
                  </div>
                </div>
              ) : loadingFolder ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                    <div
                      key={idx}
                      aria-hidden="true"
                      className="overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-2"
                    >
                      <div className="studio-skeleton aspect-square w-full rounded-[4px]" />
                      <div className="studio-skeleton mt-2 h-3 w-3/4 rounded-[4px]" />
                    </div>
                  ))}
                </div>
              ) : listing ? (
                <div className="space-y-3">
                  {/* Breadcrumbs */}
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

                  {/* Subfolders */}
                  {listing.subfolders.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {listing.subfolders.map((sf) => (
                        <button
                          key={sf.id}
                          type="button"
                          onClick={() => void openFolder(sf.id, true)}
                          className="flex items-center gap-2 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 px-3 py-2 text-left text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] cursor-pointer"
                        >
                          <Folder className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                          <span className="truncate">{sf.name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Media Grid */}
                  {filteredRemote.length === 0 ? (
                    <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--color-rule)] p-8 text-center text-xs text-[var(--color-ink-3)]">
                      Tidak ada {mediaFilter === 'image' ? 'gambar' : 'foto atau video'} di dalam folder ini.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {filteredRemote.map((file) => (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => setSelectedFile(file)}
                          className="group overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] text-left transition-all hover:border-[var(--color-accent)] cursor-pointer"
                        >
                          <div className="relative aspect-square w-full overflow-hidden border-b border-[var(--color-rule)]">
                            <DriveThumbTile file={file} />
                            {file.kind === 'video' && (
                              <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 font-mono-tech text-[9px] text-white">
                                <Play className="h-2.5 w-2.5 fill-white" />
                                <span>VIDEO</span>
                              </span>
                            )}
                          </div>
                          <div className="p-2">
                            <p className="truncate text-[11px] font-medium text-[var(--color-ink)]">
                              {file.name}
                            </p>
                            <p className="font-mono-tech text-[9px] text-[var(--color-ink-3)]">
                              {formatBytes(file.size)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--color-rule)] bg-[var(--color-paper-2)]/30 p-8 text-center text-xs text-[var(--color-ink-3)]">
                  Tempel link folder Google Drive Anda di atas (misalnya folder foto berdua) lalu klik{' '}
                  <strong>Buka Folder</strong>.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
