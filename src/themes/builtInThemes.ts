import { ThemeRegistry } from '../engine/themeRegistry';
import type { ThemePlugin } from '../types/studio';
import { coupleArchWindowTheme } from './coupleArchWindowTheme';
import { coupleCinemaTheme } from './coupleCinemaTheme';
import { coupleDiaryCoverTheme } from './coupleDiaryCoverTheme';
import { coupleLetterTheme } from './coupleLetterTheme';
import { couplePhotoboothTheme } from './couplePhotoboothTheme';
import { couplePolaroidDateTheme } from './couplePolaroidDateTheme';
import { editorialWarmTheme } from './editorialWarmTheme';
import { fullBleedArchAuraTheme } from './fullBleedArchAuraTheme';
import { fullBleedFirstPictTheme } from './fullBleedFirstPictTheme';
import { fullBleedPixelHorizonTheme } from './fullBleedPixelHorizonTheme';
import { galleryPlinth3dTheme } from './galleryPlinth3dTheme';
import {
  posterCobaltAuraTheme,
  posterPureFloatTheme,
  posterSkyGlowTheme,
} from './romanticPosterThemes';
import { aquaArchPool3dTheme } from './aquaArchPool3dTheme';
import { retroCrtDesk3dTheme } from './retroCrtDesk3dTheme';
import { voxelCloudDiorama3dTheme } from './voxelCloudDiorama3dTheme';

export const BUILT_IN_THEMES: ThemePlugin[] = [
  fullBleedFirstPictTheme,
  fullBleedPixelHorizonTheme,
  fullBleedArchAuraTheme,
  posterSkyGlowTheme,
  posterCobaltAuraTheme,
  posterPureFloatTheme,
  coupleCinemaTheme,
  coupleLetterTheme,
  couplePolaroidDateTheme,
  couplePhotoboothTheme,
  coupleArchWindowTheme,
  coupleDiaryCoverTheme,
  editorialWarmTheme,
  galleryPlinth3dTheme,
  voxelCloudDiorama3dTheme,
  aquaArchPool3dTheme,
  retroCrtDesk3dTheme,
];

export function registerBuiltInThemes(): void {
  for (const theme of BUILT_IN_THEMES) {
    ThemeRegistry.register(theme);
  }
}
