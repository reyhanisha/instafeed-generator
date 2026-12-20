import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CloudDownload,
  Film,
  ImagePlus,
  Layers,
  Sliders,
  Trash2,
  Video,
} from 'lucide-react';
import { captureVideoFrameAsPng, renderPhotoSlideToPngBlob } from '../engine/slideRenderer';
import type { ProjectRecord, ProjectSlides, SlideItem, ThemePlugin } from '../types/studio';
import { DriveMediaPickerModal } from './DriveMediaPickerModal';
import { SlideCanvasEditorModal } from './SlideCanvasEditorModal';

interface StepSlidesEditorProps {
  project: ProjectRecord;
  theme: ThemePlugin;
  onChange: (patch: Partial<ProjectRecord>) => void;
  onNext: () => void;
}

type FeedKey = keyof ProjectSlides;

const FEED_TABS: { key: FeedKey; code: string; label: string; coverFile: string }[] = [
  { key: 'right', code: '01', label: 'Feed Kanan (Upload #1)', coverFile: '01_Kanan_Slide1_Cover.png' },
  { key: 'center', code: '02', label: 'Feed Tengah (Upload #2)', coverFile: '02_Tengah_Slide1_Cover.png' },
  { key: 'left', code: '03', label: 'Feed Kiri (Upload #3)', coverFile: '03_Kiri_Slide1_Cover.png' },
];

export function StepSlidesEditor({
  project,
  theme,
  onChange,
  onNext,
}: StepSlidesEditorProps) {
  const [activeFeed, setActiveFeed] = useState<FeedKey>('right');
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [themedThumbUrls, setThemedThumbUrls] = useState<Record<string, string>>({});
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const isSingle = project.format === 'single';
  const currentFeed: FeedKey = isSingle ? 'right' : activeFeed;
  const currentSlides = project.slides?.[currentFeed] ?? [];

  useEffect(() => {
    const nextMedia: Record<string, string> = {};
    const nextCovers: Record<string, string> = {};

    for (const slide of currentSlides) {
      nextMedia[slide.id] = URL.createObjectURL(slide.blob);
      if (slide.coverBlob) {
        nextCovers[slide.id] = URL.createObjectURL(slide.coverBlob);
      }
    }

    setMediaUrls(nextMedia);
    setCoverUrls(nextCovers);

    return () => {
      for (const u of Object.values(nextMedia)) URL.revokeObjectURL(u);
      for (const u of Object.values(nextCovers)) URL.revokeObjectURL(u);
    };
  }, [currentFeed, currentSlides]);

  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    const buildThumbs = async () => {
      const next: Record<string, string> = {};
      for (const slide of currentSlides) {
        if (cancelled) break;
        if (slide.kind !== 'photo') continue;
        const hasEdits =
          Boolean(slide.placedTexts?.length) ||
          Boolean(slide.placedAssets?.length) ||
          Boolean(slide.canvasOverrides && Object.keys(slide.canvasOverrides).length > 0);
        if (slide.styleMode === 'original' && !hasEdits) continue;

        try {
          const blob = await renderPhotoSlideToPngBlob(
            slide,
            theme,
            project.seamBottomConfig.color,
            {
              seamTop: project.seamTopConfig,
              seamBottom: project.seamBottomConfig,
              backdropStyle: project.backdropStyle,
              previewScale: 0.25,
            }
          );
          if (cancelled) break;
          const url = URL.createObjectURL(blob);
          createdUrls.push(url);
          next[slide.id] = url;
          setThemedThumbUrls((prev) => ({ ...prev, [slide.id]: url }));
        } catch {
          // Fall back to raw mediaUrl thumbnail
        }
      }
      if (!cancelled) {
        setThemedThumbUrls(next);
      }
    };

    void buildThumbs();

    return () => {
      cancelled = true;
      for (const u of createdUrls) URL.revokeObjectURL(u);
    };
  }, [
    currentFeed,
    currentSlides,
    theme,
    project.seamTopConfig,
    project.seamBottomConfig,
    project.backdropStyle,
  ]);

  const updateFeedSlides = (nextList: SlideItem[]) => {
    onChange({
      slides: {
        ...project.slides,
        [currentFeed]: nextList,
      },
    });
  };

  const handleAddFiles = (files: FileList | null, kind: 'photo' | 'video') => {
    if (!files || files.length === 0) return;
    const added: SlideItem[] = Array.from(files).map((file, i) => ({
      id: `${currentFeed}_${kind}_${Date.now()}_${i}`,
      kind,
      blob: file,
      fileName: file.name,
      styleMode: kind === 'photo' ? 'themed' : undefined,
    }));
    updateFeedSlides([...currentSlides, ...added]);
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= currentSlides.length) return;
    const copy = currentSlides.slice();
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    updateFeedSlides(copy);
  };

  const handleRemove = (id: string) => {
    updateFeedSlides(currentSlides.filter((s) => s.id !== id));
  };

  const handleUpdateSlide = (id: string, patch: Partial<SlideItem>) => {
    updateFeedSlides(currentSlides.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleCaptureFrame = async (slideId: string) => {
    const videoEl = videoRefs.current[slideId];
    if (!videoEl) return;
    try {
      const pngBlob = await captureVideoFrameAsPng(videoEl);
      handleUpdateSlide(slideId, { coverBlob: pngBlob });
    } catch {
      // Ignore if video metadata is not loaded yet
    }
  };

  const activeTabInfo = FEED_TABS.find((t) => t.key === activeFeed) ?? FEED_TABS[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-rule)] pb-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--color-ink)] sm:text-3xl">
            Carousel Multi-Slide &amp; Video Pass-Through
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Slide 1 terkunci sebagai cover banner. Tambah slide foto (tema/original) atau video pass-through tanpa re-encode.
          </p>
        </div>

        <button type="button" onClick={onNext} className="studio-btn-primary">
          <span>Lanjut ke Caption</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      {/* 3 Hairline Feed Tabs (only for 3-grid mode) */}
      {!isSingle && (
        <div className="mt-6 grid grid-cols-3 border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
          {FEED_TABS.map((tab) => {
            const active = tab.key === activeFeed;
            const count = project.slides?.[tab.key]?.length ?? 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFeed(tab.key)}
                className={`relative flex items-center justify-between gap-2 px-4 py-3 text-left text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-paper)] text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-3)] hover:text-[var(--color-ink)]'
                }`}
              >
                {active && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-[var(--color-accent)]" />
                )}
                <span className="truncate">
                  <span className="font-mono-tech mr-1.5 text-[10px] text-[var(--color-accent)]">
                    {tab.code}
                  </span>
                  {tab.label}
                </span>
                <span className="font-mono-tech shrink-0 text-[10px] text-[var(--color-ink-3)]">
                  {1 + count} SLIDE
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Add Media Action Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 px-4 py-3">
        <span className="font-mono-tech text-[11px] text-[var(--color-ink-2)]">
          {isSingle
            ? `Carousel Post (${1 + currentSlides.length} Slide) · Slide 1: 01_Slide1_Cover.png`
            : `${activeTabInfo.label} · Slide 1: ${activeTabInfo.coverFile}`}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDrivePickerOpen(true)}
            className="studio-btn-ghost cursor-pointer"
          >
            <CloudDownload className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>+ Dari Drive</span>
          </button>

          <label className="studio-btn-ghost cursor-pointer">
            <ImagePlus className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>+ Tambah Foto</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleAddFiles(e.target.files, 'photo');
                e.target.value = '';
              }}
            />
          </label>

          <label className="studio-btn-ghost cursor-pointer">
            <Video className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>+ Tambah Video</span>
            <input
              type="file"
              accept="video/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleAddFiles(e.target.files, 'video');
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Slide Filmstrip Grid */}
      <div className="mt-4 grid grid-cols-1 gap-px border border-[var(--color-rule)] bg-[var(--color-rule)] sm:grid-cols-2 lg:grid-cols-3">
        {/* Locked Slide 1 Cover */}
        <div className="flex flex-col justify-between bg-[var(--color-paper)] p-4">
          <div>
            <div className="flex items-center justify-between font-mono-tech text-[10px] text-[var(--color-ink-3)]">
              <span>SLIDE 01 · COVER</span>
              <Layers className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            </div>
            <div className="drafting-mat mt-3 flex aspect-[4/5] items-center justify-center border border-[var(--color-rule)] p-4 text-center">
              <div>
                <p className="font-display text-base font-semibold text-[var(--color-ink)]">
                  Potongan Banner Utama
                </p>
                <p className="mt-1 font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                  {activeTabInfo.coverFile}
                </p>
              </div>
            </div>
          </div>
          <p className="mt-3 font-mono-tech text-[10px] text-[var(--color-ink-3)]">
            TERKUNCI · 1080×1350 PNG
          </p>
        </div>

        {/* Additional Slides */}
        {currentSlides.map((slide, index) => {
          const slideNumber = index + 2;
          const mediaUrl = mediaUrls[slide.id];
          const coverUrl = coverUrls[slide.id];

          return (
            <div
              key={slide.id}
              className="flex flex-col justify-between bg-[var(--color-paper)] p-4"
            >
              <div>
                <div className="flex items-center justify-between font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                  <span>
                    SLIDE {String(slideNumber).padStart(2, '0')} ·{' '}
                    {slide.kind === 'photo' ? 'FOTO' : 'VIDEO PASS-THROUGH'}
                  </span>
                  {slide.kind === 'video' && <Film className="h-3.5 w-3.5 text-[var(--color-accent)]" />}
                </div>

                <div className="mt-3 aspect-[4/5] overflow-hidden border border-[var(--color-rule-strong)] bg-[var(--color-mat)]">
                  {slide.kind === 'photo' ? (
                    (themedThumbUrls[slide.id] || mediaUrl) && (
                      <img
                        src={themedThumbUrls[slide.id] || mediaUrl}
                        alt={slide.fileName || `Slide ${slideNumber}`}
                        className="h-full w-full object-cover"
                      />
                    )
                  ) : (
                    mediaUrl && (
                      <video
                        ref={(el) => {
                          videoRefs.current[slide.id] = el;
                        }}
                        src={mediaUrl}
                        controls
                        playsInline
                        className="h-full w-full object-contain bg-black"
                      />
                    )
                  )}
                </div>

                {slide.kind === 'photo' ? (
                  <div className="mt-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--color-ink-2)]">Gaya Render:</span>
                      <div className="flex border border-[var(--color-rule)]">
                        {(['themed', 'original'] as const).map((mode) => {
                          const active = (slide.styleMode ?? 'themed') === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => handleUpdateSlide(slide.id, { styleMode: mode })}
                              className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                                active
                                  ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                                  : 'bg-[var(--color-paper-2)] text-[var(--color-ink-2)]'
                              }`}
                            >
                              {mode === 'themed' ? 'Tema' : 'Original'}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingSlideId(slide.id)}
                      className="studio-btn-ghost w-full min-h-[34px] justify-between rounded-[var(--radius-xs)] px-3 py-1.5 text-xs"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sliders className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                        <span>Edit Kanvas Slide</span>
                      </span>
                      {(slide.placedTexts?.length ||
                        slide.placedAssets?.length ||
                        Object.keys(slide.canvasOverrides || {}).length > 0) && (
                        <span className="rounded-full bg-[var(--color-accent)]/15 px-2 py-0.5 font-mono-tech text-[9px] text-[var(--color-accent)]">
                          DIEDIT
                        </span>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2 border-t border-[var(--color-rule)] pt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCaptureFrame(slide.id)}
                        className="studio-btn-ghost min-h-[28px] px-2 py-1 text-[11px]"
                      >
                        <Camera className="h-3 w-3" />
                        <span>Tangkap Frame</span>
                      </button>

                      <label className="studio-btn-ghost min-h-[28px] cursor-pointer px-2 py-1 text-[11px]">
                        <ImagePlus className="h-3 w-3" />
                        <span>Upload Cover</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUpdateSlide(slide.id, { coverBlob: f });
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {coverUrl && (
                      <div className="flex items-center justify-between gap-2 border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-1.5">
                        <div className="flex items-center gap-2">
                          <img
                            src={coverUrl}
                            alt="Cover video"
                            className="h-9 w-7 border border-[var(--color-rule)] object-cover"
                          />
                          <span className="font-mono-tech text-[10px] text-[var(--color-ink-2)]">
                            VideoCover.png siap
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUpdateSlide(slide.id, { coverBlob: undefined })}
                          className="text-[10px] text-[var(--color-danger)] underline cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[var(--color-rule)] pt-2.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => handleMove(index, -1)}
                    aria-label="Geser slide ke kiri"
                    className="studio-btn-ghost min-h-[28px] px-2"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={index === currentSlides.length - 1}
                    onClick={() => handleMove(index, 1)}
                    aria-label="Geser slide ke kanan"
                    className="studio-btn-ghost min-h-[28px] px-2"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(slide.id)}
                  aria-label="Hapus slide"
                  className="studio-btn-ghost min-h-[28px] px-2 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <DriveMediaPickerModal
        open={drivePickerOpen}
        title="Import Slide Foto / Video dari Google Drive"
        mediaFilter="all"
        onClose={() => setDrivePickerOpen(false)}
        onSelectFile={(file) => {
          const isVideo = file.type.startsWith('video/');
          const added: SlideItem = {
            id: `${currentFeed}_${isVideo ? 'video' : 'photo'}_${Date.now()}_drive`,
            kind: isVideo ? 'video' : 'photo',
            blob: file,
            fileName: file.name,
            styleMode: isVideo ? undefined : 'themed',
          };
          updateFeedSlides([...currentSlides, added]);
          setDrivePickerOpen(false);
        }}
      />

      <SlideCanvasEditorModal
        open={editingSlideId !== null}
        slide={currentSlides.find((s) => s.id === editingSlideId) ?? null}
        slideNumber={Math.max(2, currentSlides.findIndex((s) => s.id === editingSlideId) + 2)}
        project={project}
        theme={theme}
        onClose={() => setEditingSlideId(null)}
        onUpdateSlide={(patch) => {
          if (editingSlideId) handleUpdateSlide(editingSlideId, patch);
        }}
      />
    </div>
  );
}
