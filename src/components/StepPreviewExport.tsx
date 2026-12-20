import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  FolderArchive,
  Layers,
} from 'lucide-react';
import { renderFullResSlices } from '../engine/bannerEngine';
import {
  buildExportManifest,
  exportProjectFiles,
  exportSingleCoverPng,
  sanitizeFolderName,
} from '../engine/exportService';
import { triggerHaptic } from '../engine/haptics';
import { renderPhotoSlideToPngBlob } from '../engine/slideRenderer';
import type { ProjectRecord, ThemePlugin } from '../types/studio';
import { StudioSegmentedControl } from './StudioFormControls';

interface StepPreviewExportProps {
  project: ProjectRecord;
  theme: ThemePlugin;
}

interface PreviewThumb {
  key: string;
  label: string;
  fileName: string;
  url: string;
}

interface CarouselPreviewItem {
  id: string;
  label: string;
  fileName: string;
  kind: 'image' | 'video';
  url: string;
  posterUrl?: string;
}

type GridColumnsMode = 3 | 4 | 5;
type PreviewMode = 'grid' | 'carousel';
type FeedKey = 'right' | 'center' | 'left';

export function StepPreviewExport({ project, theme }: StepPreviewExportProps) {
  const totalExtraSlides =
    (project.slides?.right?.length ?? 0) +
    (project.slides?.center?.length ?? 0) +
    (project.slides?.left?.length ?? 0);
  const hasCarouselSlides = totalExtraSlides > 0 || project.format === 'grid2';

  const [thumbs, setThumbs] = useState<PreviewThumb[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [gridCols, setGridCols] = useState<GridColumnsMode>(3);
  const [previewMode, setPreviewMode] = useState<PreviewMode>(
    hasCarouselSlides ? 'carousel' : 'grid'
  );
  const [activeCarouselFeed, setActiveCarouselFeed] = useState<FeedKey>('right');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [carouselSlides, setCarouselSlides] = useState<CarouselPreviewItem[]>([]);
  const [loadingCarousel, setLoadingCarousel] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const swipeStartXRef = useRef<number | null>(null);

  // Render full-res cover slice thumbnails
  useEffect(() => {
    let cancelled = false;
    const urlsToRevoke: string[] = [];
    setLoadingPreview(true);

    renderFullResSlices(theme, project, { previewScale: 0.45 })
      .then((slices) => {
        if (cancelled) return;
        const order: Record<string, number> = {
          left: 0,
          center: 1,
          right: 2,
        };
        const mapped: PreviewThumb[] = slices
          .slice()
          .sort(
            (a, b) =>
              (order[a.region.key] ?? a.region.uploadOrder) -
              (order[b.region.key] ?? b.region.uploadOrder)
          )
          .map((s) => {
            const url = URL.createObjectURL(s.blob);
            urlsToRevoke.push(url);
            return {
              key: s.region.key,
              label: s.region.label,
              fileName: s.region.fileName,
              url,
            };
          });

        setThumbs(mapped);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });

    return () => {
      cancelled = true;
      for (const u of urlsToRevoke) {
        URL.revokeObjectURL(u);
      }
    };
  }, [project, theme]);

  // Build interactive Carousel Slides (Cover + extra photo/video slides)
  useEffect(() => {
    if (loadingPreview) return;

    let cancelled = false;
    const extraUrlsToRevoke: string[] = [];
    setLoadingCarousel(true);

    const buildSlides = async () => {
      const items: CarouselPreviewItem[] = [];
      const format = project.format ?? theme.format ?? 'grid3';

      if (format === 'grid2' || format === 'grid6') {
        const ordered = [...thumbs].sort((a, b) => a.fileName.localeCompare(b.fileName));
        ordered.forEach((t, idx) => {
          items.push({
            id: `cover-${t.key}`,
            label: `Slide ${idx + 1}`,
            fileName: t.fileName,
            kind: 'image',
            url: t.url,
          });
        });
      } else if (format === 'grid3') {
        const coverThumb = thumbs.find((t) => t.key === activeCarouselFeed) ?? thumbs[0];
        if (coverThumb) {
          items.push({
            id: `cover-${coverThumb.key}`,
            label: 'Slide 1 (Cover)',
            fileName: coverThumb.fileName,
            kind: 'image',
            url: coverThumb.url,
          });
        }
      } else if (thumbs[0]) {
        items.push({
          id: `cover-${thumbs[0].key}`,
          label: 'Slide 1 (Cover)',
          fileName: thumbs[0].fileName,
          kind: 'image',
          url: thumbs[0].url,
        });
      }

      const feedKey: FeedKey = format === 'grid3' ? activeCarouselFeed : 'right';
      const extraSlides = project.slides?.[feedKey] ?? [];
      const startNum = format === 'grid2' ? 3 : 2;

      for (let i = 0; i < extraSlides.length; i += 1) {
        if (cancelled) return;
        const slide = extraSlides[i];
        const slideNumber = startNum + i;
        if (slide.kind === 'photo') {
          const renderedBlob = await renderPhotoSlideToPngBlob(
            slide,
            theme,
            project.seamBottomConfig.color,
            {
              seamTop: project.seamTopConfig,
              seamBottom: project.seamBottomConfig,
              backdropStyle: project.backdropStyle,
              previewScale: 0.45,
            }
          );
          if (cancelled) return;
          const url = URL.createObjectURL(renderedBlob);
          extraUrlsToRevoke.push(url);
          items.push({
            id: slide.id,
            label: `Slide ${slideNumber}`,
            fileName: `${String(slideNumber).padStart(2, '0')}_Slide${slideNumber}.png`,
            kind: 'image',
            url,
          });
        } else {
          const videoUrl = URL.createObjectURL(slide.blob);
          extraUrlsToRevoke.push(videoUrl);
          let posterUrl: string | undefined;
          if (slide.coverBlob) {
            posterUrl = URL.createObjectURL(slide.coverBlob);
            extraUrlsToRevoke.push(posterUrl);
          }
          items.push({
            id: slide.id,
            label: `Slide ${slideNumber} · Video`,
            fileName: slide.fileName || `Slide${slideNumber}.mp4`,
            kind: 'video',
            url: videoUrl,
            posterUrl,
          });
        }
      }

      if (!cancelled) {
        setCarouselSlides(items);
        setActiveSlideIndex((prev) =>
          items.length === 0 ? 0 : Math.min(prev, items.length - 1)
        );
      }
    };

    buildSlides().finally(() => {
      if (!cancelled) setLoadingCarousel(false);
    });

    return () => {
      cancelled = true;
      for (const u of extraUrlsToRevoke) {
        URL.revokeObjectURL(u);
      }
    };
  }, [
    thumbs,
    loadingPreview,
    project.slides,
    project.format,
    project.seamTopConfig,
    project.seamBottomConfig,
    project.backdropStyle,
    theme,
    activeCarouselFeed,
  ]);

  // Arrow keys navigation in Carousel Simulator
  useEffect(() => {
    if (previewMode !== 'carousel' || carouselSlides.length <= 1) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setActiveSlideIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        setActiveSlideIndex((i) => Math.min(carouselSlides.length - 1, i + 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewMode, carouselSlides.length]);

  const handleExport = async () => {
    setExporting(true);
    setExportStatus(null);
    setExportError(null);
    try {
      const res = await exportProjectFiles(project, theme);
      triggerHaptic('medium');
      setExportStatus(`Berhasil menyimpan ${res.fileCount} file ke ${res.savedLocation}`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal mengekspor proyek.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportSinglePng = async () => {
    setExporting(true);
    setExportStatus(null);
    setExportError(null);
    try {
      const savedPath = await exportSingleCoverPng(project, theme);
      triggerHaptic('medium');
      setExportStatus(`Berhasil menyimpan ${savedPath} (1080×1350 bersih metadata)`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal mengunduh PNG.');
    } finally {
      setExporting(false);
    }
  };

  const folderName = sanitizeFolderName(project.title);
  const manifest = buildExportManifest(project);
  const isSingle = project.format === 'single';
  const isGrid3 = (project.format ?? theme.format ?? 'grid3') === 'grid3';

  const neighborBeforeCount = isSingle
    ? gridCols === 3
      ? 1
      : gridCols === 4
        ? 1
        : 2
    : gridCols === 3
      ? 0
      : gridCols === 4
        ? 1
        : 2;
  const neighborAfterCount = isSingle
    ? gridCols === 3
      ? 4
      : gridCols === 4
        ? 6
        : 7
    : 0;

  const activeSlide = carouselSlides[activeSlideIndex] ?? null;
  const activeCaptionKey: FeedKey = isGrid3 ? activeCarouselFeed : 'right';
  const activeCaption = project.captions?.[activeCaptionKey]?.trim();

  const handleTilePointerDown = (e: React.PointerEvent) => {
    swipeStartXRef.current = e.clientX;
  };
  const handleTilePointerUp = (e: React.PointerEvent) => {
    if (swipeStartXRef.current === null) return;
    const dx = e.clientX - swipeStartXRef.current;
    swipeStartXRef.current = null;
    if (Math.abs(dx) < 36) return;
    if (dx < 0 && activeSlideIndex < carouselSlides.length - 1) {
      setActiveSlideIndex((i) => i + 1);
    } else if (dx > 0 && activeSlideIndex > 0) {
      setActiveSlideIndex((i) => i - 1);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-rule)] pb-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--color-ink)] sm:text-3xl">
            Simulasi Feed, Slide &amp; Export Bersih
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Uji tampilan grid profil IG maupun simulasi geser (swipe) antar slide sebelum export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-64">
            <StudioSegmentedControl<PreviewMode>
              value={previewMode}
              onChange={setPreviewMode}
              options={[
                { value: 'carousel', label: `Simulasi Slide (${carouselSlides.length})` },
                { value: 'grid', label: 'Grid Profil' },
              ]}
            />
          </div>

          {previewMode === 'grid' && (
            <div className="flex border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
              {(
                [
                  { cols: 3, label: '3 Kolom · HP' },
                  { cols: 4, label: '4 Kolom' },
                  { cols: 5, label: '5 Kolom · Web' },
                ] as const
              ).map((item) => {
                const active = gridCols === item.cols;
                return (
                  <button
                    key={item.cols}
                    type="button"
                    onClick={() => setGridCols(item.cols)}
                    className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                        : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* Left Stage: Grid Simulator OR Interactive Carousel Slide Simulator */}
        {previewMode === 'carousel' ? (
          <section className="drafting-mat flex flex-col items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-rule)] p-4 sm:p-6">
            {isGrid3 && (
              <div className="mb-4 w-full max-w-[390px]">
                <StudioSegmentedControl<FeedKey>
                  value={activeCarouselFeed}
                  onChange={(f) => {
                    setActiveCarouselFeed(f);
                    setActiveSlideIndex(0);
                  }}
                  options={[
                    { value: 'right', label: `Kanan (${1 + (project.slides?.right?.length ?? 0)})` },
                    { value: 'center', label: `Tengah (${1 + (project.slides?.center?.length ?? 0)})` },
                    { value: 'left', label: `Kiri (${1 + (project.slides?.left?.length ?? 0)})` },
                  ]}
                />
              </div>
            )}

            {/* Authentic Instagram 4:5 Carousel Card */}
            <div className="w-full max-w-[390px] overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-rule-strong)] bg-[var(--color-paper)] shadow-md">
              {/* Mini Post Header */}
              <div className="flex items-center justify-between border-b border-[var(--color-rule)] px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                    style={{
                      background: `linear-gradient(135deg, ${project.seamTopConfig.color}, ${project.seamBottomConfig.color})`,
                    }}
                  />
                  <span className="truncate text-xs font-semibold text-[var(--color-ink)]">
                    {project.title}
                  </span>
                </div>
                <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--color-ink-2)]">
                  {carouselSlides.length > 0
                    ? `${activeSlideIndex + 1} / ${carouselSlides.length}`
                    : '0 / 0'}
                </span>
              </div>

              {/* 4:5 Swipeable Slide Viewport */}
              <div
                onPointerDown={handleTilePointerDown}
                onPointerUp={handleTilePointerUp}
                className="relative aspect-[4/5] w-full select-none bg-[var(--color-paper-2)]"
              >
                {loadingPreview || loadingCarousel || !activeSlide ? (
                  <div aria-hidden="true" className="studio-skeleton h-full w-full" />
                ) : activeSlide.kind === 'video' ? (
                  <video
                    key={activeSlide.id}
                    src={activeSlide.url}
                    poster={activeSlide.posterUrl}
                    controls
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={activeSlide.url}
                    alt={activeSlide.label}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                )}

                {carouselSlides.length > 1 && activeSlideIndex > 0 && (
                  <button
                    type="button"
                    aria-label="Slide sebelumnya"
                    onClick={() => setActiveSlideIndex((i) => Math.max(0, i - 1))}
                    className="absolute top-1/2 left-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white transition-transform hover:scale-105 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}

                {carouselSlides.length > 1 && activeSlideIndex < carouselSlides.length - 1 && (
                  <button
                    type="button"
                    aria-label="Slide berikutnya"
                    onClick={() =>
                      setActiveSlideIndex((i) => Math.min(carouselSlides.length - 1, i + 1))
                    }
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white transition-transform hover:scale-105 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Instagram Carousel Dots */}
              {carouselSlides.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 border-t border-[var(--color-rule)] py-2.5">
                  {carouselSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Pilih ${s.label}`}
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeSlideIndex
                          ? 'w-4 bg-[var(--color-accent)]'
                          : 'w-1.5 bg-[var(--color-rule-strong)] hover:bg-[var(--color-ink-3)]'
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Caption Preview */}
              <div className="border-t border-[var(--color-rule)] bg-[var(--color-paper-2)]/35 px-3.5 py-2.5 text-xs text-[var(--color-ink-2)]">
                <p className="line-clamp-3 whitespace-pre-line">
                  <span className="mr-1.5 font-semibold text-[var(--color-ink)]">
                    {project.title}
                  </span>
                  {activeCaption || '(Belum ada caption)'}
                </p>
              </div>
            </div>

            {/* Horizontal Slide Filmstrip */}
            {(loadingPreview || loadingCarousel) && carouselSlides.length === 0 ? (
              <div className="mt-4 flex w-full max-w-[390px] gap-2 overflow-x-auto pb-1">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    aria-hidden="true"
                    className="studio-skeleton h-16 w-12 shrink-0 rounded-[var(--radius-xs)]"
                  />
                ))}
              </div>
            ) : carouselSlides.length > 0 && (
              <div className="mt-4 flex w-full max-w-[390px] gap-2 overflow-x-auto pb-1">
                {carouselSlides.map((s, idx) => {
                  const active = idx === activeSlideIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`flex w-16 shrink-0 flex-col overflow-hidden rounded-[var(--radius-xs)] border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]'
                          : 'border-[var(--color-rule)] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="relative aspect-[4/5] w-full bg-[var(--color-paper-2)]">
                        {s.kind === 'video' ? (
                          s.posterUrl ? (
                            <img
                              src={s.posterUrl}
                              alt={s.label}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Film className="h-4 w-4 text-[var(--color-accent)]" />
                            </div>
                          )
                        ) : (
                          <img src={s.url} alt={s.label} className="h-full w-full object-cover" />
                        )}
                      </div>
                      <span className="truncate bg-[var(--color-paper)] px-1 py-0.5 text-center font-mono-tech text-[9px] text-[var(--color-ink-2)]">
                        #{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* Proof Sheet Grid Preview */
          <section className="drafting-mat border border-[var(--color-rule)] p-4 sm:p-6">
            <div
              className="mx-auto max-w-2xl border border-b-0 border-[var(--color-rule-strong)] py-1.5 text-center font-mono-tech text-[10px] tracking-widest text-[var(--color-ink-2)] uppercase"
              style={{ backgroundColor: project.seamTopConfig.color }}
            >
              SEAM ATAS · {project.seamTopConfig.color}
            </div>

            <div
              className="mx-auto grid max-w-2xl gap-0.5 border-x border-[var(--color-rule-strong)] bg-[var(--color-rule-strong)]"
              style={{
                gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: neighborBeforeCount }).map((_, idx) => (
                <div
                  key={`before-${idx}`}
                  className="flex aspect-[4/5] items-center justify-center p-2 text-center font-mono-tech text-[9px] text-white/70"
                  style={{
                    background: `linear-gradient(to bottom, ${project.seamTopConfig.color}, ${project.seamBottomConfig.color})`,
                  }}
                >
                  POST BARU
                </div>
              ))}

              {loadingPreview
                ? [0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      aria-hidden="true"
                      className="studio-skeleton aspect-[4/5]"
                    />
                  ))
                : thumbs.map((t) => {
                    const feedSlideCount =
                      isGrid3 && (t.key === 'right' || t.key === 'center' || t.key === 'left')
                        ? 1 + (project.slides?.[t.key]?.length ?? 0)
                        : carouselSlides.length;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => {
                          if (isGrid3 && (t.key === 'right' || t.key === 'center' || t.key === 'left')) {
                            setActiveCarouselFeed(t.key);
                          }
                          setActiveSlideIndex(0);
                          setPreviewMode('carousel');
                        }}
                        title="Klik untuk buka Simulasi Slide"
                        className="group relative aspect-[4/5] bg-[var(--color-paper-2)] cursor-pointer"
                      >
                        <img
                          src={t.url}
                          alt={t.label}
                          className="h-full w-full object-cover"
                        />
                        {feedSlideCount > 1 && (
                          <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-[var(--radius-xs)] bg-black/65 px-1.5 py-0.5 font-mono-tech text-[9px] text-white">
                            <Layers className="h-2.5 w-2.5" />
                            <span>{feedSlideCount}</span>
                          </span>
                        )}
                      </button>
                    );
                  })}

              {Array.from({ length: neighborAfterCount }).map((_, idx) => (
                <div
                  key={`after-${idx}`}
                  className="flex aspect-[4/5] items-center justify-center p-2 text-center font-mono-tech text-[9px] text-white/70"
                  style={{
                    background: `linear-gradient(to bottom, ${project.seamTopConfig.color}, ${project.seamBottomConfig.color})`,
                  }}
                >
                  POST LAMA
                </div>
              ))}
            </div>

            <div
              className="mx-auto max-w-2xl border border-t-0 border-[var(--color-rule-strong)] py-1.5 text-center font-mono-tech text-[10px] tracking-widest text-[var(--color-ink-2)] uppercase"
              style={{ backgroundColor: project.seamBottomConfig.color }}
            >
              SEAM BAWAH · {project.seamBottomConfig.color}
            </div>
          </section>
        )}

        {/* Export Manifest & Trigger */}
        <aside className="flex flex-col justify-between border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink)]">
              <FolderArchive className="h-4 w-4 text-[var(--color-accent)]" />
              <span>Output File ({folderName}/)</span>
            </div>

            <pre className="max-h-56 overflow-auto border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-3 font-mono-tech text-[11px] leading-relaxed text-[var(--color-ink-2)]">
{`${folderName}/\n${manifest
  .map((m, idx) => `${idx === manifest.length - 1 ? '└──' : '├──'} ${m.fileName}`)
  .join('\n')}`}
            </pre>
          </div>

          <div className="mt-6 space-y-2.5">
            {isSingle && (
              <button
                type="button"
                disabled={exporting}
                data-state={exporting ? 'loading' : undefined}
                onClick={handleExportSinglePng}
                className="studio-btn-primary w-full py-3"
              >
                <Download className="h-4 w-4" />
                <span>{exporting ? 'Merender 1080×1350...' : 'Download PNG (1-Klik)'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={exporting}
              data-state={exporting ? 'loading' : undefined}
              onClick={handleExport}
              className={`${isSingle ? 'studio-btn-ghost' : 'studio-btn-primary'} w-full py-3`}
            >
              <Download className="h-4 w-4" />
              <span>
                {exporting
                  ? 'Merender Gambar...'
                  : isSingle
                    ? 'Download Semua Slide + Caption (Gambar)'
                    : 'Download Semua Gambar & Slide'}
              </span>
            </button>

            {exportStatus && (
              <div className="flex items-center gap-2 border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 px-3 py-2.5 text-xs text-[var(--color-ink)]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
                <span>{exportStatus}</span>
              </div>
            )}

            {exportError && (
              <div className="flex items-center gap-2 border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-3 py-2.5 text-xs text-[var(--color-danger)]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{exportError}</span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
