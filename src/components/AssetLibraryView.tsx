import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Box,
  Check,
  CheckCircle2,
  Copy,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteStoredAsset,
  importAssetFile,
  listStoredAssets,
  sanitizeAssetId,
  seedBuiltInPixelStickers,
} from '../engine/assetManager';
import type { AssetRecord } from '../types/studio';
import { StickerMakerModal } from './StickerMakerModal';
import { AssetGridSkeleton } from './StudioSkeleton';

export function AssetLibraryView() {
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stickerMakerOpen, setStickerMakerOpen] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [aliasInput, setAliasInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const items = await listStoredAssets();
      setAssets(items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    const urls: Record<string, string> = {};
    for (const a of assets) {
      if (a.type === 'sticker_png' || a.type === 'svg') {
        urls[a.id] = URL.createObjectURL(a.blob);
      }
    }
    setPreviewUrls(urls);

    return () => {
      for (const u of Object.values(urls)) {
        URL.revokeObjectURL(u);
      }
    };
  }, [assets]);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setStatus(null);
    setError(null);
    try {
      const record = await importAssetFile(file, aliasInput || undefined, labelInput || undefined);
      setAliasInput('');
      setLabelInput('');
      setStatus(`Aset "${record.id}" disimpan ke Asset Library.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah aset.');
    }
  };

  const handleDelete = async (id: string) => {
    await deleteStoredAsset(id);
    await refresh();
  };

  const handleRestorePixelStickers = async () => {
    setStatus(null);
    setError(null);
    await seedBuiltInPixelStickers({ force: true });
    setStatus('Stiker pixel & vektor bawaan berhasil dipulihkan ke Asset Library.');
    await refresh();
  };

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--color-rule)] pb-5">
        <div>
          <h2 className="font-display text-3xl font-bold text-[var(--color-ink)] sm:text-4xl">
            Stiker &amp; Aset
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Simpan stiker PNG transparan, SVG, &amp; model 3D <span className="font-mono-tech">.glb</span> dengan ID pendek untuk kanvas atau tema AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStickerMakerOpen(true)}
            className="studio-btn-primary text-xs"
          >
            <Scissors className="h-3.5 w-3.5" />
            <span>Buat Stiker dari Foto</span>
          </button>

          <button
            type="button"
            onClick={handleRestorePixelStickers}
            className="studio-btn-ghost text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>Pulihkan Stiker Bawaan</span>
          </button>
        </div>
      </header>

      {/* Dedicated Balanced Upload Bar Card */}
      <section
        className="mt-5 rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3.5"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
          <input
            type="text"
            value={aliasInput}
            onChange={(e) => setAliasInput(e.target.value)}
            placeholder="ID pendek (misal: stempel_01)"
            className="studio-input font-mono-tech text-xs"
          />
          <input
            type="text"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="Label tampilan stiker"
            className="studio-input"
          />
          <label className="studio-btn-primary cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>Upload Aset</span>
            <input
              type="file"
              accept=".png,.webp,.svg,.glb"
              className="hidden"
              onChange={(e) => {
                handleUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {aliasInput && (
          <p className="mt-2 font-mono-tech text-[11px] text-[var(--color-ink-3)]">
            ID tersanitasi:{' '}
            <span className="text-[var(--color-accent)]">{sanitizeAssetId(aliasInput)}</span>
          </p>
        )}
      </section>

      {status && (
        <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 px-4 py-2.5 text-xs text-[var(--color-ink)]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
          <span>{status}</span>
        </div>
      )}
      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-4 py-2.5 text-xs text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="mt-6">
        {loading ? (
          <AssetGridSkeleton count={6} />
        ) : assets.length === 0 ? (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule)] bg-[var(--color-paper)] p-10 text-center text-xs text-[var(--color-ink-3)]">
            Belum ada aset tersimpan. Unggah stiker PNG transparan, SVG, atau model `.glb`.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => {
              const thumbUrl = previewUrls[asset.id];
              const isCopied = copiedId === asset.id;

              return (
                <div
                  key={asset.id}
                  className="flex flex-col justify-between rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 transition-all hover:border-[var(--color-rule-strong)]"
                  style={{ boxShadow: 'var(--shadow-card)' }}
                >
                  <div className="flex items-center gap-3">
                    <div className="drafting-mat flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-rule)]">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={asset.label}
                          className="h-full w-full object-contain p-1.5"
                        />
                      ) : (
                        <Box className="h-6 w-6 text-[var(--color-accent)]" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
                        {asset.label}
                      </p>
                      <p className="truncate font-mono-tech text-xs text-[var(--color-accent)]">
                        {asset.id}
                      </p>
                      <p className="mt-0.5 font-mono-tech text-[10px] uppercase text-[var(--color-ink-3)]">
                        {asset.type} · {Math.round(asset.blob.size / 1024)} KB
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-3">
                    <button
                      type="button"
                      onClick={() => handleCopyId(asset.id)}
                      className="studio-btn-ghost min-h-[30px] px-2.5 py-1 text-xs"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                          <span>ID Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Salin ID</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(asset.id)}
                      aria-label={`Hapus aset ${asset.id}`}
                      className="studio-btn-ghost min-h-[30px] px-2 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <StickerMakerModal
        open={stickerMakerOpen}
        onClose={() => setStickerMakerOpen(false)}
        onSaved={async (saved) => {
          setError(null);
          setStatus(`Stiker cutout "${saved.id}" berhasil disimpan ke Asset Library.`);
          await refresh();
        }}
      />
    </div>
  );
}
