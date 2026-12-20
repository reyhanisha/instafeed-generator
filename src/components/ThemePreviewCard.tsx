import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { getBackdropStyleCss } from '../engine/romanticProps';
import { renderThemePreviewDataUrl } from '../engine/themePreview';
import type { BackdropGradientStyle, ThemePlugin } from '../types/studio';

interface ThemePreviewCardProps {
  theme: ThemePlugin;
  selected?: boolean;
  onSelect?: () => void;
  seamTopOverride?: string;
  seamBottomOverride?: string;
  backdropStyle?: BackdropGradientStyle;
}

export function ThemePreviewCard({
  theme,
  selected = false,
  onSelect,
  seamTopOverride,
  seamBottomOverride,
  backdropStyle,
}: ThemePreviewCardProps) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [inView, setInView] = useState<boolean>(false);
  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '160px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    let cancelled = false;
    renderThemePreviewDataUrl(theme, seamTopOverride, seamBottomOverride, {
      backdropStyle,
    }).then((url) => {
      if (!cancelled && url) setPreviewUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [inView, theme, seamTopOverride, seamBottomOverride, backdropStyle]);

  const format = theme.format ?? 'grid3';
  const Wrapper = onSelect ? 'button' : 'div';
  const aspectClass =
    format === 'single'
      ? 'aspect-[4/5]'
      : format === 'grid2'
        ? 'aspect-[2160/1350]'
        : format === 'grid6'
          ? 'aspect-[3240/2700]'
          : 'aspect-[3240/1350]';
  const badgeLabel =
    format === 'single'
      ? theme.id.startsWith('fullbleed-')
        ? 'FULL · 4:5'
        : '4:5'
      : format === 'grid2'
        ? `2-SLIDE · ${theme.engine}`
        : format === 'grid6'
          ? `6-GRID · ${theme.engine}`
          : `3-GRID · ${theme.engine}`;

  return (
    <Wrapper
      ref={(node: HTMLElement | null) => {
        cardRef.current = node;
      }}
      {...(onSelect ? { type: 'button' as const, onClick: onSelect } : {})}
      className={`group studio-card-motion flex w-full flex-col overflow-hidden rounded-[var(--radius-sm)] text-left border ${
        onSelect ? 'cursor-pointer' : ''
      } ${
        selected
          ? 'border-[var(--color-accent)] bg-[var(--color-paper-2)] ring-2 ring-[var(--color-accent)]/25'
          : 'border-[var(--color-rule)] bg-[var(--color-paper)] hover:border-[var(--color-rule-strong)]'
      }`}
    >
      <div
        className={`relative w-full overflow-hidden border-b border-[var(--color-rule)] bg-[var(--color-mat)] ${aspectClass}`}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={`Preview tema ${theme.name}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div aria-hidden="true" className="studio-skeleton h-full w-full" />
        )}

        {/* Grid Divider Overlay on Hover */}
        {format === 'grid2' && (
          <span className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px border-l border-dashed border-white/45 opacity-0 transition-opacity group-hover:opacity-100" />
        )}
        {(format === 'grid3' || format === 'grid6') && (
          <>
            <span className="pointer-events-none absolute top-0 bottom-0 left-1/3 w-px border-l border-dashed border-white/45 opacity-0 transition-opacity group-hover:opacity-100" />
            <span className="pointer-events-none absolute top-0 bottom-0 left-2/3 w-px border-l border-dashed border-white/45 opacity-0 transition-opacity group-hover:opacity-100" />
          </>
        )}
        {format === 'grid6' && (
          <span className="pointer-events-none absolute top-1/2 right-0 left-0 h-px border-t border-dashed border-white/45 opacity-0 transition-opacity group-hover:opacity-100" />
        )}

        {selected && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[var(--color-accent)] px-2 py-0.5 font-mono-tech text-[9px] font-semibold uppercase text-[var(--color-accent-ink)] shadow-sm">
            <Check className="h-2.5 w-2.5" />
            <span>Dipilih</span>
          </span>
        )}

        <span className="absolute top-2 right-2 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)]/90 px-1.5 py-0.5 font-mono-tech text-[9px] uppercase text-[var(--color-ink)]">
          {badgeLabel}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 px-2.5 py-2 sm:px-3 sm:py-2.5">
        <div className="min-w-0">
          <p className="font-display truncate text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
            {theme.name}
          </p>
          <p className="truncate font-mono-tech text-[9px] text-[var(--color-ink-3)] sm:text-[10px]">
            {theme.slots.length} SLOT · {theme.id}
          </p>
        </div>

        <div
          className="h-5 w-8 shrink-0 rounded-[var(--radius-xs)] border border-[var(--color-rule-strong)]"
          title={`${seamTopOverride || theme.defaultTopColor} → ${seamBottomOverride || theme.defaultBottomColor}`}
          style={{
            background: getBackdropStyleCss(
              backdropStyle ?? theme.defaultBackdropStyle ?? 'vertical-smooth',
              seamTopOverride || theme.defaultTopColor,
              seamBottomOverride || theme.defaultBottomColor
            ),
          }}
        />
      </div>
    </Wrapper>
  );
}
