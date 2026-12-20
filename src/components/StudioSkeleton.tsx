interface SkeletonBoxProps {
  className?: string;
}

export function SkeletonBox({ className = '' }: SkeletonBoxProps) {
  return (
    <div
      aria-hidden="true"
      className={`studio-skeleton rounded-[var(--radius-xs)] ${className}`}
    />
  );
}

export function AppShellSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--color-paper)]" aria-busy="true" aria-label="Memuat IG Memory Studio">
      <header className="border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]/90 pt-[var(--safe-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <SkeletonBox className="h-9 w-9 rounded-[var(--radius-sm)]" />
            <div className="space-y-1.5">
              <SkeletonBox className="h-4 w-36" />
              <SkeletonBox className="h-2.5 w-24" />
            </div>
          </div>
          <div className="hidden items-center gap-2 md:flex">
            {[0, 1, 2, 3, 4].map((idx) => (
              <SkeletonBox key={idx} className="h-8 w-24 rounded-full" />
            ))}
          </div>
          <SkeletonBox className="h-8 w-20 rounded-full" />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
        <div className="flex flex-col gap-4 border-b border-[var(--color-rule)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2.5">
            <SkeletonBox className="h-8 w-64" />
            <SkeletonBox className="h-4 w-96 max-w-full" />
          </div>
          <SkeletonBox className="h-10 w-36 rounded-[var(--radius-sm)]" />
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <ThemeCardSkeleton key={idx} />
          ))}
        </div>
      </main>
    </div>
  );
}

export function ThemeCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-3">
      <SkeletonBox className="aspect-[4/5] w-full rounded-[var(--radius-sm)]" />
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <SkeletonBox className="h-4 w-3/4" />
          <SkeletonBox className="h-3 w-1/2" />
        </div>
        <SkeletonBox className="h-6 w-12 rounded-full" />
      </div>
    </div>
  );
}

export function AssetGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-2.5"
        >
          <SkeletonBox className="aspect-square w-full rounded-[var(--radius-xs)]" />
          <div className="mt-2.5 space-y-1.5">
            <SkeletonBox className="h-3.5 w-4/5" />
            <SkeletonBox className="h-2.5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FontListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <SkeletonBox className="h-5 w-44" />
            <SkeletonBox className="h-3 w-28" />
          </div>
          <SkeletonBox className="h-8 w-8 rounded-[var(--radius-xs)]" />
        </div>
      ))}
    </div>
  );
}

export function PromptHistorySkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <SkeletonBox className="h-4 w-36" />
            <SkeletonBox className="h-5 w-14 rounded-full" />
          </div>
          <SkeletonBox className="mt-2 h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function CanvasStageSkeleton() {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[var(--color-mat)]/90 p-6 backdrop-blur-[2px]"
      aria-busy="true"
      aria-label="Menyiapkan kanvas studio"
    >
      <div className="w-full max-w-[340px] overflow-hidden rounded-[var(--radius-md)] border border-white/10 bg-[var(--color-paper-2)]/10 p-3">
        <SkeletonBox className="aspect-[4/5] w-full rounded-[var(--radius-sm)] opacity-75" />
      </div>
      <div className="flex items-center gap-2">
        <SkeletonBox className="h-2.5 w-2.5 rounded-full opacity-80" />
        <span className="font-mono-tech text-[11px] tracking-wider text-white/75 uppercase">
          Menyiapkan kanvas & aset...
        </span>
      </div>
    </div>
  );
}
