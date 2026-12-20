import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetLibraryView } from './components/AssetLibraryView';
import { CloudSyncView } from './components/CloudSyncView';
import { DriveLibraryView } from './components/DriveLibraryView';
import { FontManagerView } from './components/FontManagerView';
import { Header, type WorkspaceTab } from './components/Header';
import { ProjectList } from './components/ProjectList';
import { PromptBuilderView } from './components/PromptBuilderView';
import { StepCaptions } from './components/StepCaptions';
import { StepCanvasEditor } from './components/StepCanvasEditor';
import { StepNav, type StudioStep } from './components/StepNav';
import { StepPreviewExport } from './components/StepPreviewExport';
import { StepSetup } from './components/StepSetup';
import { StepSlidesEditor } from './components/StepSlidesEditor';
import { AppShellSkeleton } from './components/StudioSkeleton';
import { ThemeManagerView } from './components/ThemeManagerView';
import {
  createProject,
  deleteProject,
  duplicateProject,
  listProjects,
  pruneRemovedBuiltInThemeRecords,
  syncBuiltInThemeRecord,
  updateProject,
} from './db/studioDb';
import { seedBuiltInPixelStickers } from './engine/assetManager';
import {
  loadCloudSyncConfig,
  resolveSyncGasUrl,
  syncAllWithCloud,
} from './engine/cloudSync';
import { loadAllStoredFonts } from './engine/fontManager';
import { triggerHaptic } from './engine/haptics';
import { loadAllStoredCustomThemes } from './engine/themeLoader';
import { ThemeRegistry } from './engine/themeRegistry';
import { useThemeMode } from './hooks/useThemeMode';
import { BUILT_IN_THEMES, registerBuiltInThemes } from './themes/builtInThemes';
import { editorialWarmTheme } from './themes/editorialWarmTheme';
import type { ProjectRecord } from './types/studio';

registerBuiltInThemes();

export function App() {
  const { mode, toggleMode } = useThemeMode();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectRecord | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('projects');
  const [currentStep, setCurrentStep] = useState<StudioStep>(1);
  const [ready, setReady] = useState(false);
  const [exitToastVisible, setExitToastVisible] = useState(false);
  const lastBackPressRef = useRef<number>(0);
  const backHandlerRef = useRef<() => void>(() => {});
  const [, setThemeVersion] = useState(0);
  const [openImportSignal, setOpenImportSignal] = useState(0);

  const themes = ThemeRegistry.getAll();

  const refreshProjects = useCallback(async () => {
    const items = await listProjects();
    setProjects(items);
  }, []);

  useEffect(() => {
    Promise.all([
      pruneRemovedBuiltInThemeRecords(BUILT_IN_THEMES.map((t) => t.id)),
      ...BUILT_IN_THEMES.map((t) => syncBuiltInThemeRecord(t)),
      seedBuiltInPixelStickers(),
      loadAllStoredCustomThemes(),
      loadAllStoredFonts(),
      refreshProjects(),
    ]).finally(() => {
      setReady(true);
      const syncCfg = loadCloudSyncConfig();
      if (
        syncCfg.enabled &&
        syncCfg.autoSyncOnStartup &&
        resolveSyncGasUrl(syncCfg) &&
        syncCfg.igUsername.trim() &&
        syncCfg.pin.trim()
      ) {
        syncAllWithCloud(syncCfg)
          .then((res) => {
            if (res.ok) setThemeVersion((v) => v + 1);
          })
          .catch(() => {
            // Optional sync: silently stay offline if server is unreachable
          });
      }
    });
  }, [refreshProjects]);

  useEffect(() => {
    backHandlerRef.current = () => {
      const backEvent = new CustomEvent('studio-android-back', { cancelable: true });
      window.dispatchEvent(backEvent);
      if (backEvent.defaultPrevented) {
        triggerHaptic('selection');
        return;
      }

      if (activeProject) {
        triggerHaptic('selection');
        if (currentStep > 1) {
          setCurrentStep((currentStep - 1) as StudioStep);
        } else {
          setActiveProject(null);
        }
        return;
      }

      if (activeTab !== 'projects') {
        triggerHaptic('selection');
        setActiveTab('projects');
        return;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        void CapApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        triggerHaptic('light');
        setExitToastVisible(true);
      }
    };
  }, [activeProject, currentStep, activeTab]);

  useEffect(() => {
    if (!exitToastVisible) return;
    const timer = window.setTimeout(() => setExitToastVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, [exitToastVisible]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listenerPromise = CapApp.addListener('backButton', () => {
      backHandlerRef.current();
    });
    return () => {
      void listenerPromise.then((handle) => handle.remove());
    };
  }, []);

  const handleCreateProject = async (title: string) => {
    triggerHaptic('light');
    const defaultTheme = ThemeRegistry.getAll()[0] ?? editorialWarmTheme;
    const created = await createProject(title, defaultTheme);
    await refreshProjects();
    setActiveProject(created);
    setCurrentStep(1);
  };

  const handleCreateProjectWithTheme = async (themeId: string) => {
    triggerHaptic('light');
    const theme = ThemeRegistry.get(themeId) ?? editorialWarmTheme;
    const created = await createProject(theme.name, theme);
    await refreshProjects();
    setActiveProject(created);
    setCurrentStep(2);
  };

  const handleOpenProject = (project: ProjectRecord) => {
    triggerHaptic('selection');
    setActiveProject(project);
    setCurrentStep(2);
  };

  const handleDeleteProject = async (id: number) => {
    await deleteProject(id);
    if (activeProject?.id === id) {
      setActiveProject(null);
    }
    await refreshProjects();
  };

  const handleDuplicateProject = async (project: ProjectRecord) => {
    triggerHaptic('selection');
    await duplicateProject(project);
    await refreshProjects();
  };

  const handlePatchActiveProject = async (patch: Partial<ProjectRecord>) => {
    if (!activeProject || activeProject.id === undefined) return;
    const updated: ProjectRecord = {
      ...activeProject,
      ...patch,
      updatedAt: Date.now(),
    };
    setActiveProject(updated);
    await updateProject(activeProject.id, patch);
    await refreshProjects();
  };

  const activeTheme =
    (activeProject ? ThemeRegistry.get(activeProject.themeId) : undefined) ??
    editorialWarmTheme;

  if (!ready) {
    return <AppShellSkeleton />;
  }

  return (
    <div className="min-h-screen text-[var(--color-ink)]">
      <Header
        mode={mode}
        onToggleMode={toggleMode}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeProjectTitle={activeProject?.title}
        onBackToProjects={activeProject ? () => setActiveProject(null) : undefined}
        currentStep={activeProject ? currentStep : undefined}
        onSelectStep={activeProject ? setCurrentStep : undefined}
      />

      {!activeProject ? (
        <div
          key={`tab-${activeTab}`}
          className="studio-view-enter pb-[calc(5.25rem+var(--safe-bottom))] md:pb-[calc(2.5rem+var(--safe-bottom))] md:pl-[76px]"
        >
          {activeTab === 'projects' && (
            <ProjectList
              projects={projects}
              themes={themes}
              onCreateProject={handleCreateProject}
              onOpenProject={handleOpenProject}
              onDeleteProject={handleDeleteProject}
              onDuplicateProject={handleDuplicateProject}
            />
          )}
          {activeTab === 'themes' && (
            <ThemeManagerView
              onThemesChanged={() => setThemeVersion((v) => v + 1)}
              onUseTheme={handleCreateProjectWithTheme}
              openImportSignal={openImportSignal}
            />
          )}
          {activeTab === 'prompts' && (
            <PromptBuilderView
              onOpenImportTheme={() => {
                setActiveTab('themes');
                setOpenImportSignal((n) => n + 1);
              }}
            />
          )}
          {activeTab === 'drive' && (
            <DriveLibraryView onOpenSyncTab={() => setActiveTab('sync')} />
          )}
          {activeTab === 'fonts' && <FontManagerView />}
          {activeTab === 'assets' && <AssetLibraryView />}
          {activeTab === 'sync' && (
            <CloudSyncView onDataSynced={() => setThemeVersion((v) => v + 1)} />
          )}
        </div>
      ) : (
        <>
          <StepNav currentStep={currentStep} onSelectStep={setCurrentStep} />

          <main key={`step-${activeProject.id}-${currentStep}`} className="studio-view-enter pb-[var(--safe-bottom)]">
            {currentStep === 1 && (
              <StepSetup
                project={activeProject}
                themes={themes}
                allProjects={projects}
                onChange={handlePatchActiveProject}
                onNext={() => setCurrentStep(2)}
              />
            )}

            {currentStep === 2 && (
              <StepCanvasEditor
                project={activeProject}
                theme={activeTheme}
                onChange={handlePatchActiveProject}
                onNext={() => setCurrentStep(3)}
              />
            )}

            {currentStep === 3 && (
              <StepSlidesEditor
                project={activeProject}
                theme={activeTheme}
                onChange={handlePatchActiveProject}
                onNext={() => setCurrentStep(4)}
              />
            )}

            {currentStep === 4 && (
              <StepCaptions
                project={activeProject}
                onChange={handlePatchActiveProject}
                onNext={() => setCurrentStep(5)}
              />
            )}

            {currentStep === 5 && (
              <StepPreviewExport
                project={activeProject}
                theme={activeTheme}
                allProjects={projects}
              />
            )}
          </main>
        </>
      )}

      {exitToastVisible && (
        <div
          role="status"
          aria-live="polite"
          className="studio-toast-up fixed bottom-[calc(4.75rem+var(--safe-bottom))] left-1/2 z-50 rounded-full border border-[var(--color-rule-strong)] bg-[var(--color-ink)] px-4 py-2 text-xs font-medium text-[var(--color-paper)] shadow-lg"
        >
          Tekan kembali sekali lagi untuk keluar
        </div>
      )}
    </div>
  );
}

export default App;
