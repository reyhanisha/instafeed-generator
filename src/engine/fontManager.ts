import { studioDb } from '../db/studioDb';
import type { FontRecord } from '../types/studio';

export interface BuiltInFontOption {
  id: string;
  label: string;
  familyName: string;
  category: string;
}

export const BUILTIN_FONTS: BuiltInFontOption[] = [
  {
    id: 'builtin-bricolage',
    label: 'Bricolage Playful',
    familyName: '"Bricolage Grotesque", sans-serif',
    category: 'Display Lucu',
  },
  {
    id: 'builtin-fredoka',
    label: 'Fredoka Bubbly',
    familyName: '"Fredoka", sans-serif',
    category: 'Rounded Gemas',
  },
  {
    id: 'builtin-pixel',
    label: 'Silkscreen Pixel',
    familyName: '"Silkscreen", monospace',
    category: 'Pixel Art',
  },
  {
    id: 'builtin-caveat',
    label: 'Caveat Diary',
    familyName: '"Caveat", cursive',
    category: 'Tulisan Tangan',
  },
  {
    id: 'builtin-patrick',
    label: 'Patrick Notebook',
    familyName: '"Patrick Hand", cursive',
    category: 'Catatan Manis',
  },
  {
    id: 'builtin-script',
    label: 'Great Vibes Script',
    familyName: '"Great Vibes", cursive',
    category: 'Kaligrafi Romantis',
  },
  {
    id: 'builtin-jakarta',
    label: 'Plus Jakarta Clean',
    familyName: '"Plus Jakarta Sans", sans-serif',
    category: 'Modern Bersih',
  },
  {
    id: 'builtin-fraunces',
    label: 'Fraunces Soft Serif',
    familyName: '"Fraunces", Georgia, serif',
    category: 'Serif Lembut',
  },
  {
    id: 'builtin-mono',
    label: 'JetBrains Mono',
    familyName: '"JetBrains Mono", ui-monospace, monospace',
    category: 'Monospace',
  },
];

export function detectFontFormat(fileName: string): 'truetype' | 'opentype' | 'woff2' | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.ttf')) return 'truetype';
  if (lower.endsWith('.otf')) return 'opentype';
  if (lower.endsWith('.woff2')) return 'woff2';
  return null;
}

export function sanitizeFontFamilyName(rawName: string): string {
  const cleaned = rawName
    .replace(/\.[^.]+$/, '')
    .replace(/["']/g, '')
    .trim();
  return cleaned || 'CustomStudioFont';
}

export async function loadFontRecordIntoDocument(record: FontRecord): Promise<void> {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return;

  const alreadyLoaded = Array.from(document.fonts).some(
    (f) => f.family === record.familyName && f.status === 'loaded'
  );
  if (alreadyLoaded) return;

  const buffer = await record.blob.arrayBuffer();
  const face = new FontFace(record.familyName, buffer);
  const loaded = await face.load();
  document.fonts.add(loaded);
}

export async function loadAllStoredFonts(): Promise<FontRecord[]> {
  const fonts = await studioDb.fonts.orderBy('createdAt').reverse().toArray();
  await Promise.all(
    fonts.map(async (font) => {
      try {
        await loadFontRecordIntoDocument(font);
      } catch {
        // Isolate broken font binary so startup never crashes
      }
    })
  );
  return fonts;
}

export async function listStoredFonts(): Promise<FontRecord[]> {
  return studioDb.fonts.orderBy('createdAt').reverse().toArray();
}

export async function importFontFile(file: File, customFamilyName?: string): Promise<FontRecord> {
  const format = detectFontFormat(file.name);
  if (!format) {
    throw new Error('Format font harus .ttf, .otf, atau .woff2');
  }

  const familyName = sanitizeFontFamilyName(customFamilyName || file.name);
  const id = `font_${familyName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()}`;

  const record: FontRecord = {
    id,
    familyName,
    format,
    blob: file,
    createdAt: Date.now(),
  };

  await loadFontRecordIntoDocument(record);
  await studioDb.fonts.put(record);
  return record;
}

export async function deleteStoredFont(id: string): Promise<void> {
  await studioDb.fonts.delete(id);
}
