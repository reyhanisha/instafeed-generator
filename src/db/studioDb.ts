import Dexie, { type Table } from 'dexie';
import type {
  AssetRecord,
  DriveCachedMediaRecord,
  FontRecord,
  ProjectRecord,
  PromptHistoryRecord,
  ThemePlugin,
  ThemeRecord,
} from '../types/studio';

class IGMemoryStudioDB extends Dexie {
  themes!: Table<ThemeRecord, string>;
  promptHistory!: Table<PromptHistoryRecord, number>;
  assets!: Table<AssetRecord, string>;
  fonts!: Table<FontRecord, string>;
  projects!: Table<ProjectRecord, number>;
  driveCache!: Table<DriveCachedMediaRecord, string>;

  constructor() {
    super('IGMemoryStudioDB');
    this.version(1).stores({
      themes: 'id, name, engine, createdAt',
      promptHistory: '++id, name, engine, createdAt, updatedAt',
      assets: 'id, label, type, createdAt',
      fonts: 'id, familyName, createdAt',
      projects: '++id, title, themeId, updatedAt',
    });
    this.version(2).stores({
      themes: 'id, name, engine, createdAt',
      promptHistory: '++id, name, engine, createdAt, updatedAt',
      assets: 'id, label, type, createdAt',
      fonts: 'id, familyName, createdAt',
      projects: '++id, title, themeId, updatedAt',
      driveCache: 'id, kind, cachedAt',
    });
  }
}

export const studioDb = new IGMemoryStudioDB();

export async function syncBuiltInThemeRecord(theme: ThemePlugin): Promise<void> {
  const existing = await studioDb.themes.get(theme.id);
  if (
    existing &&
    existing.name === theme.name &&
    existing.defaultTopColor === theme.defaultTopColor &&
    existing.defaultBottomColor === theme.defaultBottomColor
  ) {
    return;
  }

  await studioDb.themes.put({
    id: theme.id,
    name: theme.name,
    engine: theme.engine,
    code: '// built-in theme',
    defaultTopColor: theme.defaultTopColor,
    defaultBottomColor: theme.defaultBottomColor,
    createdAt: existing?.createdAt ?? Date.now(),
  });
}

export async function pruneRemovedBuiltInThemeRecords(
  activeBuiltInIds: string[]
): Promise<number> {
  const all = await studioDb.themes.toArray();
  const activeSet = new Set(activeBuiltInIds);
  const staleIds = all
    .filter((rec) => rec.code === '// built-in theme' && !activeSet.has(rec.id))
    .map((rec) => rec.id);

  if (staleIds.length > 0) {
    await studioDb.themes.bulkDelete(staleIds);
  }
  return staleIds.length;
}

export async function listProjects(): Promise<ProjectRecord[]> {
  return studioDb.projects.orderBy('updatedAt').reverse().toArray();
}

export async function getProject(id: number): Promise<ProjectRecord | undefined> {
  return studioDb.projects.get(id);
}

export async function createProject(
  title: string,
  theme: ThemePlugin
): Promise<ProjectRecord> {
  const initialTexts: Record<string, string> = {};
  for (const field of theme.fields) {
    initialTexts[field.id] = field.default;
  }

  const initialSlots: Record<string, Blob | null> = {};
  for (const slot of theme.slots) {
    initialSlots[slot.id] = null;
  }

  const project: Omit<ProjectRecord, 'id'> = {
    title: title.trim() || 'Proyek Tanpa Judul',
    themeId: theme.id,
    format: theme.format ?? 'single',
    seamTopConfig: {
      color: theme.defaultTopColor,
      type: 'smooth-gradient',
      height: 180,
    },
    seamBottomConfig: {
      color: theme.defaultBottomColor,
      type: 'smooth-gradient',
      height: 180,
    },
    canvasOverrides: {},
    slotsMedia: initialSlots,
    texts: initialTexts,
    slides: { right: [], center: [], left: [] },
    captions: { right: '', center: '', left: '' },
    updatedAt: Date.now(),
  };

  const id = await studioDb.projects.add(project as ProjectRecord);
  return { ...project, id };
}

export async function updateProject(
  id: number,
  patch: Partial<Omit<ProjectRecord, 'id'>>
): Promise<void> {
  await studioDb.projects.update(id, {
    ...patch,
    updatedAt: Date.now(),
  });
}

export async function deleteProject(id: number): Promise<void> {
  await studioDb.projects.delete(id);
}

export async function duplicateProject(source: ProjectRecord): Promise<ProjectRecord> {
  const copy: Omit<ProjectRecord, 'id'> = {
    title: `${source.title} (Copy)`,
    themeId: source.themeId,
    format: source.format,
    backdropStyle: source.backdropStyle,
    seamTopConfig: { ...source.seamTopConfig },
    seamBottomConfig: { ...source.seamBottomConfig },
    canvasOverrides: source.canvasOverrides ? { ...source.canvasOverrides } : {},
    slotsMedia: source.slotsMedia ? { ...source.slotsMedia } : {},
    texts: source.texts ? { ...source.texts } : {},
    placedAssets: source.placedAssets ? [...source.placedAssets] : undefined,
    placedTexts: source.placedTexts ? [...source.placedTexts] : undefined,
    camera3d: source.camera3d ? { ...source.camera3d } : undefined,
    slides: {
      right: source.slides?.right ? [...source.slides.right] : [],
      center: source.slides?.center ? [...source.slides.center] : [],
      left: source.slides?.left ? [...source.slides.left] : [],
    },
    captions: { ...source.captions },
    updatedAt: Date.now(),
  };

  const id = await studioDb.projects.add(copy as ProjectRecord);
  return { ...copy, id };
}
