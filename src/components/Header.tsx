import {
  ArrowLeft,
  Cloud,
  Code2,
  FolderKanban,
  HardDrive,
  Image as ImageIcon,
  Moon,
  Sun,
  Type,
  Wand2,
} from 'lucide-react';
import { triggerHaptic } from '../engine/haptics';
import type { ThemeMode } from '../hooks/useThemeMode';
import type { StudioStep } from './StepNav';
import { StudioLogo } from './StudioLogo';

export type WorkspaceTab =
  | 'projects'
  | 'themes'
  | 'prompts'
  | 'drive'
  | 'fonts'
  | 'assets'
  | 'sync';

interface HeaderProps {
  mode: ThemeMode;
  onToggleMode: () => void;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  activeProjectTitle?: string;
  onBackToProjects?: () => void;
  currentStep?: StudioStep;
  onSelectStep?: (step: StudioStep) => void;
}

const WORKSPACE_TABS: { id: WorkspaceTab; label: string; icon: typeof FolderKanban }[] = [
  { id: 'projects', label: 'Arsip', icon: FolderKanban },
  { id: 'themes', label: 'Tema', icon: Code2 },
  { id: 'prompts', label: 'Prompt', icon: Wand2 },
  { id: 'drive', label: 'Drive', icon: HardDrive },
  { id: 'fonts', label: 'Font', icon: Type },
  { id: 'assets', label: 'Aset', icon: ImageIcon },
  { id: 'sync', label: 'Akun', icon: Cloud },
];

const WORKBENCH_STEPS: { step: StudioStep; code: string; label: string }[] = [
  { step: 1, code: '01', label: 'Setup' },
  { step: 2, code: '02', label: 'Kanvas' },
  { step: 3, code: '03', label: 'Slide' },
  { step: 4, code: '04', label: 'Caption' },
  { step: 5, code: '05', label: 'Export' },
];

export function Header({
  mode,
  onToggleMode,
  activeTab,
  onSelectTab,
  activeProjectTitle,
  onBackToProjects,
  currentStep,
  onSelectStep,
}: HeaderProps) {
  // Active project mode: frosted modern Workbench Top Bar with pill stepper
  if (onBackToProjects) {
    return (
      <header className="sticky top-0 z-30 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/96 pt-[var(--safe-top)] backdrop-blur-xs">
        <div className="flex h-14 items-center justify-between gap-3 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToProjects}
              className="studio-btn-ghost min-h-[34px] rounded-[var(--radius-sm)] px-2.5 py-1 text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Arsip</span>
            </button>

            <span className="h-4 w-px bg-[var(--color-rule)]" aria-hidden="true" />

            <div className="flex min-w-0 items-center gap-2">
              <StudioLogo size={26} className="shadow-xs" />
              <h1 className="font-display truncate text-sm font-semibold tracking-tight text-[var(--color-ink)] sm:text-base">
                {activeProjectTitle || 'Tanpa Judul'}
              </h1>
              <span className="hidden items-center gap-1 rounded-full border border-[var(--color-success)]/30 bg-[var(--color-success)]/10 px-2 py-0.5 font-mono-tech text-[9px] font-medium text-[var(--color-success)] sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]" />
                Tersimpan
              </span>
            </div>
          </div>

          {currentStep && onSelectStep && (
            <nav
              aria-label="Langkah Editor"
              className="hidden items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-1 md:flex"
            >
              {WORKBENCH_STEPS.map((item) => {
                const active = item.step === currentStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                    triggerHaptic('selection');
                    onSelectStep(item.step);
                  }}
                    className={`flex items-center gap-1.5 rounded-[var(--radius-xs)] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'border border-[var(--color-rule-strong)] bg-[var(--color-paper)] text-[var(--color-ink)] shadow-xs'
                        : 'border border-transparent text-[var(--color-ink-3)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    <span
                      className={`font-mono-tech text-[10px] ${
                        active ? 'text-[var(--color-accent)] font-semibold' : 'text-[var(--color-ink-3)]'
                      }`}
                    >
                      {item.code}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          <button
            type="button"
            onClick={onToggleMode}
            aria-label="Ganti mode Light atau Dark"
            className="studio-btn-ghost min-h-[34px] rounded-[var(--radius-sm)] px-2.5 py-1 text-xs"
          >
            {mode === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </header>
    );
  }

  // Home workspace: Frosted Side-Rail on desktop + Top Bar & Bottom Dock on mobile
  return (
    <>
      {/* Desktop Frosted Side-Rail */}
      <aside
        aria-label="Navigasi Studio"
        className="hidden md:fixed md:top-0 md:bottom-0 md:left-0 md:z-30 md:flex md:w-[76px] md:flex-col md:items-center md:justify-between md:border-r md:border-[var(--color-rule)] md:bg-[var(--color-paper)]/90 md:py-4 md:backdrop-blur-md"
      >
        <div className="flex flex-col items-center gap-6">
          {/* Fresh Blue Polaroid Memory Studio Emblem */}
          <div className="flex flex-col items-center gap-1.5" title="IG Memory Studio">
            <StudioLogo size={40} className="shadow-sm" />
            <span className="font-mono-tech text-[9px] font-semibold tracking-[0.18em] text-[var(--color-ink-3)]">
              IMS
            </span>
          </div>

          <nav className="flex flex-col items-center gap-1.5">
            {WORKSPACE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    onSelectTab(tab.id);
                  }}
                  className={`flex w-[60px] flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] py-2.5 text-[10px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--color-accent)]/12 text-[var(--color-accent)]'
                      : 'text-[var(--color-ink-3)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={onToggleMode}
          aria-label="Ganti mode Light atau Dark"
          title={mode === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
          className="flex w-[60px] flex-col items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] py-2 text-[10px] font-semibold text-[var(--color-ink-2)] transition-colors hover:border-[var(--color-rule-strong)] hover:text-[var(--color-ink)] cursor-pointer"
        >
          {mode === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              <span>Dark</span>
            </>
          )}
        </button>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/96 pt-[var(--safe-top)] backdrop-blur-xs md:hidden">
        <div className="flex h-12 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <StudioLogo size={26} className="shadow-xs" />
            <span className="font-display text-sm font-semibold text-[var(--color-ink)]">
              IG Memory Studio
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleMode}
            aria-label="Ganti mode Light atau Dark"
            className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-sm)] px-2.5 py-1 text-xs"
          >
            {mode === 'dark' ? (
              <Sun className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Pinned Bottom Dock */}
      <nav
        aria-label="Navigasi Studio Mobile"
        className="fixed right-0 bottom-0 left-0 z-30 flex overflow-x-auto border-t border-[var(--color-rule)] bg-[var(--color-paper)]/96 pb-[var(--safe-bottom)] backdrop-blur-xs md:hidden"
      >
        {WORKSPACE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onSelectTab(tab.id);
              }}
              className={`relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold whitespace-nowrap transition-all duration-150 active:scale-95 ${
                active ? 'text-[var(--color-accent)]' : 'text-[var(--color-ink-3)]'
              }`}
            >
              {active && (
                <span className="absolute top-0 right-3 left-3 h-[2px] rounded-full bg-[var(--color-accent)]" />
              )}
              <Icon className={`h-4 w-4 transition-transform duration-200 ${active ? '-translate-y-0.5 scale-110' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
