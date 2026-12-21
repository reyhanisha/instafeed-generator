import type Konva from 'konva';
import type * as THREE from 'three';

export type EngineType = '2d' | '3d';

export type ProjectFormat = 'single' | 'grid2' | 'grid3' | 'grid6';

export type SeamType = 'smooth-gradient' | 'grain-fade' | 'divider-line';

export type BackdropGradientStyle =
  | 'vertical-smooth'
  | 'diagonal-aurora'
  | 'mesh-dreamy'
  | 'radial-halo'
  | 'tri-horizon'
  | 'pastel-grid'
  | 'film-grain';

export interface SeamConfig {
  color: string;
  type: SeamType;
  height: number;
}

export interface ThemeSlotDef {
  id: string;
  label: string;
  required?: boolean;
}

export interface ThemeFieldDef {
  id: string;
  label: string;
  default: string;
}

export type MaskShapePreset =
  | 'rect'
  | 'arch'
  | 'wave'
  | 'torn'
  | 'stamp'
  | 'pill'
  | 'scallop'
  | 'blob';

export interface NodeOverride {
  x?: number;
  y?: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  photoScale?: number;
  photoOffsetX?: number;
  photoOffsetY?: number;
  maskShape?: MaskShapePreset;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontStyle?: string;
  fill?: string;
  align?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  stroke?: string;
  strokeWidth?: number;
  shadowColor?: string;
  shadowBlur?: number;
  textDecoration?: '' | 'underline' | 'line-through';
  opacity?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  blurRadius?: number;
}

export interface PhotoSlotDrawConfig {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  cornerRadius?: number;
  rotation?: number;
  maskShape?: MaskShapePreset;
  clipPathData?: string;
  clipPathViewBox?: { width: number; height: number };
  placeholderLabel?: string;
  strokeColor?: string;
  fillColor?: string;
}

export interface FrameOverlayDrawConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  style?: 'hairline' | 'double' | 'corners' | 'film';
  strokeColor?: string;
  strokeWidth?: number;
  cornerRadius?: number;
  rotation?: number;
}

export interface AssetDrawConfig {
  id?: string;
  assetId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
}

export interface EditorialTextDrawConfig {
  id: string;
  text: string;
  x: number;
  y: number;
  width?: number;
  fontSize: number;
  fontFamily?: string;
  fontStyle?: string;
  fill: string;
  align?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  rotation?: number;
  stroke?: string;
  strokeWidth?: number;
  shadowColor?: string;
  shadowBlur?: number;
}

export interface BannerHelpers {
  drawSeam: (
    layer: Konva.Layer,
    width: number,
    height: number,
    seamTop: SeamConfig,
    seamBottom: SeamConfig
  ) => void;
  drawPhotoSlot: (layer: Konva.Layer, config: PhotoSlotDrawConfig) => Konva.Group;
  drawEditorialText: (layer: Konva.Layer, config: EditorialTextDrawConfig) => Konva.Text;
  drawFrameOverlay: (layer: Konva.Layer, config: FrameOverlayDrawConfig) => Konva.Group;
  drawAsset: (layer: Konva.Layer, config: AssetDrawConfig) => Konva.Group;
  drawRomanticBackdrop: (
    layer: Konva.Layer,
    width: number,
    height: number,
    topColor: string,
    bottomColor: string,
    options?: {
      spotlightX?: number;
      spotlightY?: number;
      gradientStyle?: BackdropGradientStyle;
    }
  ) => {
    isDark: boolean;
    inkColor: string;
    mutedInk: string;
    glowColor: string;
    accentColor: string;
    surfaceColor: string;
  };
  drawRomanticPolaroid: (
    layer: Konva.Layer,
    config: {
      slotId: string;
      x: number;
      y: number;
      width: number;
      height: number;
      rotation?: number;
      chinNote?: string;
      tapeColor?: string;
      placeholderLabel?: string;
    }
  ) => Konva.Group;
  drawModernNoteCard: (
    layer: Konva.Layer,
    x: number,
    y: number,
    width: number,
    height: number,
    rotation?: number
  ) => void;
  drawLife4CutStrip: (
    layer: Konva.Layer,
    config: {
      slotIds: [string, string, string];
      x: number;
      y: number;
      width: number;
      height: number;
      rotation?: number;
      stripColor?: string;
      footerLabel?: string;
      tapeColor?: string;
    }
  ) => Konva.Group[];
  drawPixelSprite: (
    layer: Konva.Layer,
    name: 'heart' | 'cloud' | 'sparkle' | 'camera' | 'flower' | 'bow' | 'star' | 'envelope',
    options: {
      x: number;
      y: number;
      pixelSize?: number;
      rotation?: number;
      opacity?: number;
      paletteOverride?: Partial<Record<string, string>>;
    }
  ) => Konva.Group;
  drawCustomPixelGrid: (
    layer: Konva.Layer,
    options: {
      grid: string[];
      palette: Record<string, string>;
      x: number;
      y: number;
      pixelSize?: number;
      rotation?: number;
      opacity?: number;
    }
  ) => Konva.Group;
  drawPixelCornerAccents: (
    layer: Konva.Layer,
    width: number,
    height: number,
    options?: {
      primaryColor?: string;
      secondaryColor?: string;
      inset?: number;
      pixelSize?: number;
    }
  ) => void;
  drawPixelWashiStrip: (
    layer: Konva.Layer,
    options: {
      x: number;
      y: number;
      cols?: number;
      rows?: number;
      pixelSize?: number;
      rotation?: number;
      colorA?: string;
      colorB?: string;
      opacity?: number;
    }
  ) => Konva.Group;
}

export interface ThreePhotoFrameConfig {
  id: string;
  width: number;
  height: number;
  depth?: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  frameColor?: string;
}

export interface ThreeBannerHelpers {
  createPhotoFrame3D: (config: ThreePhotoFrameConfig) => THREE.Group;
  loadModel: (assetId: string) => Promise<THREE.Group | null>;
}

export interface RenderBannerContext {
  width: number;
  height: number;
  photos: Record<string, HTMLImageElement | null>;
  texts: Record<string, string>;
  seamTop: SeamConfig;
  seamBottom: SeamConfig;
  helpers: BannerHelpers;
  camera?: THREE.PerspectiveCamera;
  threeHelpers?: ThreeBannerHelpers;
  overrides?: Record<string, NodeOverride>;
}

export interface RenderSlideContext {
  width: number;
  height: number;
  photo: HTMLImageElement | null;
  seamColor: string;
  seamTop?: SeamConfig;
  seamBottom?: SeamConfig;
  helpers: BannerHelpers;
}

export interface ThemePlugin {
  id: string;
  name: string;
  engine: EngineType;
  format?: ProjectFormat;
  defaultTopColor: string;
  defaultBottomColor: string;
  defaultBackdropStyle?: BackdropGradientStyle;
  slots: ThemeSlotDef[];
  fields: ThemeFieldDef[];
  renderBanner: (
    stageOrScene: Konva.Stage | THREE.Scene,
    context: RenderBannerContext
  ) => Konva.Node[] | THREE.Object3D[] | void;
  renderSlide?: (stage: Konva.Stage, context: RenderSlideContext) => Konva.Node[] | void;
}

export interface ThemeRecord {
  id: string;
  name: string;
  engine: EngineType;
  code: string;
  defaultTopColor: string;
  defaultBottomColor: string;
  thumbnailBlob?: Blob;
  createdAt: number;
}

export interface PromptHistoryRecord {
  id?: number;
  name: string;
  engine: EngineType;
  formData: Record<string, unknown>;
  generatedPrompt: string;
  createdAt: number;
  updatedAt: number;
}

export type AssetType = 'sticker_png' | 'svg' | 'model_glb';

export interface AssetRecord {
  id: string;
  label: string;
  type: AssetType;
  blob: Blob;
  createdAt: number;
}

export interface FontRecord {
  id: string;
  familyName: string;
  format: string;
  blob: Blob;
  createdAt: number;
}

export interface DriveCachedMediaRecord {
  id: string;
  name: string;
  kind: 'image' | 'video';
  mimeType: string;
  size: number;
  blob: Blob;
  cachedAt: number;
}

export type SlideStyleMode = 'themed' | 'original';

export interface SlideItem {
  id: string;
  kind: 'photo' | 'video';
  blob: Blob;
  coverBlob?: Blob;
  fileName?: string;
  styleMode?: SlideStyleMode;
  canvasOverrides?: Record<string, NodeOverride>;
  placedAssets?: PlacedAsset[];
  placedTexts?: PlacedText[];
}

export interface ProjectSlides {
  right: SlideItem[];
  center: SlideItem[];
  left: SlideItem[];
}

export interface ProjectCaptions {
  right: string;
  center: string;
  left: string;
}

export interface PlacedAsset {
  instanceId: string;
  assetId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  zOrder?: number;
}

export interface PlacedText {
  id: string;
  text: string;
  x: number;
  y: number;
  width?: number;
  fontSize: number;
  fontFamily: string;
  fontStyle?: 'normal' | 'bold' | 'italic' | 'bold italic';
  fill: string;
  align?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  rotation?: number;
  zOrder?: number;
}

export interface Camera3DState {
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface ProjectRecord {
  id?: number;
  title: string;
  themeId: string;
  format?: ProjectFormat;
  backdropStyle?: BackdropGradientStyle;
  seamTopConfig: SeamConfig;
  seamBottomConfig: SeamConfig;
  canvasOverrides: Record<string, NodeOverride>;
  slotsMedia: Record<string, Blob | null>;
  texts: Record<string, string>;
  placedAssets?: PlacedAsset[];
  placedTexts?: PlacedText[];
  camera3d?: Camera3DState;
  slides: ProjectSlides;
  captions: ProjectCaptions;
  updatedAt: number;
}
