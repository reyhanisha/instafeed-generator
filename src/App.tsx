import { useCallback, useEffect, useState } from 'react';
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
  const [, setThemeVersion] = useState(0);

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

  const handleCreateProject = async (title: string) => {
    const defaultTheme = ThemeRegistry.getAll()[0] ?? editorialWarmTheme;
    const created = await createProject(title, defaultTheme);
    await refreshProjects();
    setActiveProject(created);
    setCurrentStep(1);
  };

  const handleCreateProjectWithTheme = async (themeId: string) => {
    const theme = ThemeRegistry.get(themeId) ?? editorialWarmTheme;
    const created = await createProject(theme.name, theme);
    await refreshProjects();
    setActiveProject(created);
    setCurrentStep(2);
  };

  const handleOpenProject = (project: ProjectRecord) => {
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
        <div className="pb-20 md:pb-10 md:pl-[76px]">
          {activeTab === 'projects' && (
            <ProjectList
              projects={projects}
              themes={themes}
              onCreateProject={handleCreateProject}
              onOpenProject={handleOpenProject}
              onDeleteProject={handleDeleteProject}
            />
          )}
          {activeTab === 'themes' && (
            <ThemeManagerView
              onThemesChanged={() => setThemeVersion((v) => v + 1)}
              onUseTheme={handleCreateProjectWithTheme}
            />
          )}
          {activeTab === 'prompts' && <PromptBuilderView />}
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

          <main>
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
              <StepPreviewExport project={activeProject} theme={activeTheme} />
            )}
          </main>
        </>
      )}
    </div>
  );
}

export default App;
