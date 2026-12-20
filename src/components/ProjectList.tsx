import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Copy, Plus, Sparkles, Trash2 } from 'lucide-react';
import { getFormatSpec, renderFullResSlices } from '../engine/bannerEngine';
import type { ProjectRecord, ThemePlugin } from '../types/studio';

function ProjectCoverThumb({
  project,
  theme,
  aspectClass,
}: {
  project: ProjectRecord;
  theme?: ThemePlugin;
  aspectClass: string;
}) {
  const [sliceUrls, setSliceUrls] = useState<string[]>([]);
  const [inView, setInView] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: '140px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || !theme || theme.engine === '3d') return;
    let cancelled = false;
    const urls: string[] = [];

    renderFullResSlices(theme, project, { previewScale: 0.14 })
      .then((slices) => {
        if (cancelled) return;
        const ordered = slices
          .slice()
          .sort((a, b) => a.region.uploadOrder - b.region.uploadOrder);
        for (const sl of ordered) {
          urls.push(URL.createObjectURL(sl.blob));
        }
        setSliceUrls(urls);
      })
      .catch(() => {
        // Keep gradient fallback
      });

    return () => {
      cancelled = true;
      for (const u of urls) URL.revokeObjectURL(u);
    };
  }, [inView, project, theme]);

  const format = project.format ?? theme?.format ?? 'grid3';

  return (
    <div ref={hostRef} className={`relative w-full overflow-hidden ${aspectClass}`}>
      {sliceUrls.length > 0 ? (
        format === 'single' ? (
          <img
            src={sliceUrls[0]}
            alt={project.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="grid h-full w-full gap-0.5 bg-black/15"
            style={{
              gridTemplateColumns:
                format === 'grid2' ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))',
            }}
          >
            {sliceUrls.map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt={`${project.title} #${idx + 1}`}
                className="h-full w-full object-cover"
              />
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}

interface ProjectListProps {
  projects: ProjectRecord[];
  themes: ThemePlugin[];
  onCreateProject: (title: string) => void;
  onOpenProject: (project: ProjectRecord) => void;
  onDeleteProject: (id: number) => void;
  onDuplicateProject?: (project: ProjectRecord) => void;
}

export function ProjectList({
  projects,
  themes,
  onCreateProject,
  onOpenProject,
  onDeleteProject,
  onDuplicateProject,
}: ProjectListProps) {
  const [newTitle, setNewTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateProject(newTitle.trim() || 'Proyek Tanpa Judul');
    setNewTitle('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      {/* Modern Studio Header */}
      <header className="flex flex-col gap-4 border-b border-[var(--color-rule)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-0.5 font-mono-tech text-[10px] font-medium tracking-wider text-[var(--color-accent)] uppercase">
            <Sparkles className="h-3 w-3" />
            <span>Offline Studio</span>
          </span>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[var(--color-ink)] sm:text-4xl">
            Proyek Aktif
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            {projects.length} proyek tersimpan aman di perangkat · Siap edit dan ekspor kapan saja.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid gap-2.5 sm:grid-cols-[minmax(250px,1fr)_auto]"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Judul proyek baru (misal: 20 Des - Date)"
            className="studio-input"
          />

          <button type="submit" className="studio-btn-primary">
            <Plus className="h-4 w-4" />
            <span>Buat Proyek</span>
          </button>
        </form>
      </header>

      {/* Active Projects Grid */}
      <section className="mt-8">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-paper)] px-6 py-16 text-center shadow-xs">
            <div
              className="mb-3 flex h-12 w-12 items-center justify-center rounded-[var(--radius-sm)] text-white shadow-sm"
              style={{
                background: 'linear-gradient(135deg, #2563EB 0%, #60A5FA 65%, #F472B6 100%)',
              }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="font-display text-xl font-semibold text-[var(--color-ink)]">
              Belum ada proyek aktif.
            </p>
            <p className="mt-1 max-w-md text-xs text-[var(--color-ink-2)]">
              Ketik judul proyek di kanan atas lalu klik <strong>Buat Proyek</strong> untuk mulai memilih tema dan mendesain.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((proj, index) => {
              const theme = themes.find((t) => t.id === proj.themeId);
              const formatSpec = getFormatSpec(proj.format ?? theme?.format ?? 'grid3');
              const totalSlots = Math.max(1, theme?.slots.length ?? 3);
              const filledSlots = Object.values(proj.slotsMedia || {}).filter(Boolean).length;
              const progressPct = Math.min(100, Math.round((filledSlots / totalSlots) * 100));
              const rollCode = String(projects.length - index).padStart(2, '0');
              const aspectClass =
                formatSpec.format === 'single'
                  ? 'aspect-[4/3]'
                  : formatSpec.format === 'grid2'
                    ? 'aspect-[2160/1350]'
                    : formatSpec.format === 'grid6'
                      ? 'aspect-[3240/2700]'
                      : 'aspect-[3240/1350]';

              return (
                <article
                  key={proj.id}
                  className="flex min-w-0 flex-col justify-between rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--color-rule-strong)] hover:shadow-md"
                  style={{ boxShadow: 'var(--shadow-card)' }}
                >
                  <div>
                    {/* Top Index & Format Badge */}
                    <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px] text-[var(--color-ink-3)]">
                      <span>PROYEK #{rollCode}</span>
                      <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-accent)]">
                        {formatSpec.shortLabel}
                      </span>
                    </div>

                    {/* Proportional Live Cover / Tone Preview */}
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="group relative mt-3 block w-full overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-rule-strong)] text-left cursor-pointer"
                      style={{
                        background: `linear-gradient(135deg, ${proj.seamTopConfig.color} 0%, ${proj.seamBottomConfig.color} 100%)`,
                      }}
                    >
                      <ProjectCoverThumb project={proj} theme={theme} aspectClass={aspectClass} />
                      <span className="absolute bottom-2 left-2 rounded-[var(--radius-xs)] bg-black/55 px-2 py-0.5 font-mono-tech text-[9px] tracking-wider text-white uppercase backdrop-blur-xs">
                        {theme?.name ?? proj.themeId}
                      </span>
                    </button>

                    <h3 className="font-display mt-3.5 line-clamp-2 text-lg font-semibold leading-snug text-[var(--color-ink)]">
                      {proj.title}
                    </h3>

                    {/* Slot Fill Progress */}
                    <div className="mt-2.5 space-y-1">
                      <div className="flex items-center justify-between font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                        <span>
                          {filledSlots}/{totalSlots} foto terisi
                        </span>
                        <span>
                          {new Date(proj.updatedAt).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-paper-3)]">
                        <div
                          className="h-full rounded-full bg-[var(--color-accent)] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="studio-btn-ghost flex-1 justify-between"
                    >
                      <span>Buka Editor</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                    </button>

                    {onDuplicateProject && (
                      <button
                        type="button"
                        onClick={() => onDuplicateProject(proj)}
                        aria-label={`Duplikat proyek ${proj.title}`}
                        title="Duplikat proyek"
                        className="studio-btn-ghost px-2.5 text-[var(--color-ink-2)] hover:text-[var(--color-accent)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {proj.id !== undefined &&
                      (confirmDeleteId === proj.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(proj.id!);
                            setConfirmDeleteId(null);
                          }}
                          className="studio-btn-primary min-h-[36px] px-3 text-xs"
                          data-state="error"
                        >
                          Yakin?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(proj.id!)}
                          aria-label={`Hapus proyek ${proj.title}`}
                          className="studio-btn-ghost px-2.5 text-[var(--color-ink-3)] hover:text-[var(--color-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
