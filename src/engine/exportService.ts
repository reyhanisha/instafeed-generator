import JSZip from 'jszip';
import { getFormatSpec, renderFullResSlices } from './bannerEngine';
import {
  blobToCleanPng,
  extractVideoExtension,
  renderPhotoSlideToPngBlob,
} from './slideRenderer';
import type { ProjectCaptions, ProjectRecord, SlideItem, ThemePlugin } from '../types/studio';

export function sanitizeFolderName(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return cleaned || 'IG_Memory_Project';
}

export function formatCaptionsFile(title: string, captions: ProjectCaptions): string {
  const sections = [
    `IG MEMORY STUDIO — CAPTIONS`,
    `Proyek: ${title || 'Proyek Tanpa Judul'}`,
    `============================================================`,
    ``,
    `[01] FEED KANAN (Upload #1)`,
    `------------------------------------------------------------`,
    captions.right?.trim() || '(Belum ada caption)',
    ``,
    `[02] FEED TENGAH (Upload #2)`,
    `------------------------------------------------------------`,
    captions.center?.trim() || '(Belum ada caption)',
    ``,
    `[03] FEED KIRI (Upload #3)`,
    `------------------------------------------------------------`,
    captions.left?.trim() || '(Belum ada caption)',
    ``,
  ];

  return sections.join('\n');
}

export type ManifestEntry =
  | {
      type: 'cover';
      feedKey: string;
      fileName: string;
    }
  | {
      type: 'slide-photo';
      feedKey: 'right' | 'center' | 'left';
      fileName: string;
      slide: SlideItem;
    }
  | {
      type: 'slide-video';
      feedKey: 'right' | 'center' | 'left';
      fileName: string;
      slide: SlideItem;
    }
  | {
      type: 'slide-video-cover';
      feedKey: 'right' | 'center' | 'left';
      fileName: string;
      coverBlob: Blob;
    }
  | {
      type: 'captions';
      fileName: 'captions.txt' | 'caption.txt';
    };

const FEED_ORDER: { key: 'right' | 'center' | 'left'; prefix: string }[] = [
  { key: 'right', prefix: '01_Kanan' },
  { key: 'center', prefix: '02_Tengah' },
  { key: 'left', prefix: '03_Kiri' },
];

export function buildExportManifest(project: ProjectRecord): ManifestEntry[] {
  const entries: ManifestEntry[] = [];

  if (project.format === 'single') {
    entries.push({
      type: 'cover',
      feedKey: 'right',
      fileName: '01_Slide1_Cover.png',
    });

    const extraSlides = project.slides?.right ?? [];
    extraSlides.forEach((slide, idx) => {
      const slideNumber = idx + 2;
      const numStr = String(slideNumber).padStart(2, '0');
      if (slide.kind === 'photo') {
        entries.push({
          type: 'slide-photo',
          feedKey: 'right',
          fileName: `${numStr}_Slide${slideNumber}.png`,
          slide,
        });
      } else {
        const ext = extractVideoExtension(slide.fileName, slide.blob?.type);
        entries.push({
          type: 'slide-video',
          feedKey: 'right',
          fileName: `${numStr}_Slide${slideNumber}_Video${ext}`,
          slide,
        });
        if (slide.coverBlob) {
          entries.push({
            type: 'slide-video-cover',
            feedKey: 'right',
            fileName: `${numStr}_Slide${slideNumber}_VideoCover.png`,
            coverBlob: slide.coverBlob,
          });
        }
      }
    });

    entries.push({
      type: 'captions',
      fileName: 'caption.txt',
    });
    return entries;
  }

  if (project.format === 'grid2') {
    const grid2Spec = getFormatSpec('grid2');
    for (const slice of grid2Spec.slices) {
      entries.push({
        type: 'cover',
        feedKey: slice.key,
        fileName: slice.fileName,
      });
    }

    const extraSlides = project.slides?.right ?? [];
    extraSlides.forEach((slide, idx) => {
      const slideNumber = idx + 3;
      const numStr = String(slideNumber).padStart(2, '0');
      if (slide.kind === 'photo') {
        entries.push({
          type: 'slide-photo',
          feedKey: 'right',
          fileName: `${numStr}_Slide${slideNumber}.png`,
          slide,
        });
      } else {
        const ext = extractVideoExtension(slide.fileName, slide.blob?.type);
        entries.push({
          type: 'slide-video',
          feedKey: 'right',
          fileName: `${numStr}_Slide${slideNumber}_Video${ext}`,
          slide,
        });
        if (slide.coverBlob) {
          entries.push({
            type: 'slide-video-cover',
            feedKey: 'right',
            fileName: `${numStr}_Slide${slideNumber}_VideoCover.png`,
            coverBlob: slide.coverBlob,
          });
        }
      }
    });

    entries.push({
      type: 'captions',
      fileName: 'caption.txt',
    });
    return entries;
  }

  if (project.format === 'grid6') {
    const grid6Spec = getFormatSpec('grid6');
    for (const slice of grid6Spec.slices) {
      entries.push({
        type: 'cover',
        feedKey: slice.key,
        fileName: slice.fileName,
      });
    }
    entries.push({
      type: 'captions',
      fileName: 'captions.txt',
    });
    return entries;
  }

  for (const feed of FEED_ORDER) {
    entries.push({
      type: 'cover',
      feedKey: feed.key,
      fileName: `${feed.prefix}_Slide1_Cover.png`,
    });

    const extraSlides = project.slides?.[feed.key] ?? [];
    extraSlides.forEach((slide, idx) => {
      const slideNumber = idx + 2;
      if (slide.kind === 'photo') {
        entries.push({
          type: 'slide-photo',
          feedKey: feed.key,
          fileName: `${feed.prefix}_Slide${slideNumber}.png`,
          slide,
        });
      } else {
        const ext = extractVideoExtension(slide.fileName, slide.blob?.type);
        entries.push({
          type: 'slide-video',
          feedKey: feed.key,
          fileName: `${feed.prefix}_Slide${slideNumber}_Video${ext}`,
          slide,
        });
        if (slide.coverBlob) {
          entries.push({
            type: 'slide-video-cover',
            feedKey: feed.key,
            fileName: `${feed.prefix}_Slide${slideNumber}_VideoCover.png`,
            coverBlob: slide.coverBlob,
          });
        }
      }
    });
  }

  entries.push({
    type: 'captions',
    fileName: 'captions.txt',
  });

  return entries;
}

export async function exportProjectAsZip(
  project: ProjectRecord,
  theme: ThemePlugin
): Promise<{ folderName: string; fileCount: number }> {
  const folderName = sanitizeFolderName(project.title);
  const slices = await renderFullResSlices(theme, project);
  const sliceMap = new Map(slices.map((s) => [s.region.key, s.blob]));
  const manifest = buildExportManifest(project);

  const zip = new JSZip();
  const folder = zip.folder(folderName);
  if (!folder) {
    throw new Error('Gagal membuat folder di dalam arsip ZIP.');
  }

  for (const entry of manifest) {
    if (entry.type === 'cover') {
      const coverBlob = sliceMap.get(entry.feedKey);
      if (coverBlob) {
        folder.file(entry.fileName, coverBlob);
      }
    } else if (entry.type === 'slide-photo') {
      const pngBlob = await renderPhotoSlideToPngBlob(
        entry.slide,
        theme,
        project.seamBottomConfig.color
      );
      folder.file(entry.fileName, pngBlob);
    } else if (entry.type === 'slide-video') {
      // Video pass-through: keep original video Blob & audio untouched
      folder.file(entry.fileName, entry.slide.blob);
    } else if (entry.type === 'slide-video-cover') {
      const cleanCover = await blobToCleanPng(entry.coverBlob);
      folder.file(entry.fileName, cleanCover);
    } else if (entry.type === 'captions') {
      const content =
        project.format === 'single' || project.format === 'grid2'
          ? project.captions.right?.trim() || '(Belum ada caption)'
          : formatCaptionsFile(project.title, project.captions);
      folder.file(entry.fileName, content);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const downloadUrl = URL.createObjectURL(zipBlob);

  try {
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${folderName}.zip`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  }

  return {
    folderName,
    fileCount: manifest.length,
  };
}

export async function exportSingleCoverPng(
  project: ProjectRecord,
  theme: ThemePlugin
): Promise<string> {
  const folderName = sanitizeFolderName(project.title);
  const slices = await renderFullResSlices(theme, project);
  const first = slices[0];
  if (!first) {
    throw new Error('Gagal merender PNG.');
  }

  const fileName = `${folderName}.png`;
  const url = URL.createObjectURL(first.blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return fileName;
}
