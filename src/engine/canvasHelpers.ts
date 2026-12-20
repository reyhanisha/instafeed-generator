import Konva from 'konva';
import { drawLife4CutStrip } from './happyProps';
import { applyMaskClip } from './maskShapes';
import {
  drawCustomPixelGrid,
  drawPixelCornerAccents,
  drawPixelSprite,
  drawPixelWashiStrip,
} from './pixelArtProps';
import {
  drawModernNoteCard,
  drawRomanticBackdrop,
  drawRomanticPolaroid,
} from './romanticProps';
import type {
  AssetDrawConfig,
  BackdropGradientStyle,
  BannerHelpers,
  EditorialTextDrawConfig,
  FrameOverlayDrawConfig,
  NodeOverride,
  PhotoSlotDrawConfig,
  SeamConfig,
} from '../types/studio';

export interface HelperRuntimeOptions {
  photos: Record<string, HTMLImageElement | null>;
  assets?: Record<string, HTMLImageElement | null>;
  overrides: Record<string, NodeOverride>;
  backdropStyle?: BackdropGradientStyle;
  forceBackdropColors?: { top: string; bottom: string };
  interactive?: boolean;
  onOverrideChange?: (nodeId: string, override: NodeOverride) => void;
  onCustomPixelGrid?: (opts: { grid: string[]; palette: Record<string, string> }) => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);

  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) {
    return `rgba(245, 240, 230, ${alpha})`;
  }
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawSeamBand(
  layer: Konva.Layer,
  width: number,
  height: number,
  config: SeamConfig,
  edge: 'top' | 'bottom'
): void {
  const bandHeight = Math.max(24, Math.min(height * 0.45, config.height || 180));
  const y = edge === 'top' ? 0 : height - bandHeight;
  const colorOpaque = hexToRgba(config.color, 1);
  const colorTransparent = hexToRgba(config.color, 0);

  if (config.type === 'divider-line') {
    const lineY = edge === 'top' ? 2 : height - 2;
    layer.add(
      new Konva.Line({
        points: [0, lineY, width, lineY],
        stroke: colorOpaque,
        strokeWidth: 4,
        listening: false,
      })
    );
    return;
  }

  const gradStart = edge === 'top' ? { x: 0, y: 0 } : { x: 0, y: bandHeight };
  const gradEnd = edge === 'top' ? { x: 0, y: bandHeight } : { x: 0, y: 0 };

  layer.add(
    new Konva.Rect({
      x: 0,
      y,
      width,
      height: bandHeight,
      fillLinearGradientStartPoint: gradStart,
      fillLinearGradientEndPoint: gradEnd,
      fillLinearGradientColorStops: [0, colorOpaque, 1, colorTransparent],
      listening: false,
    })
  );

  if (config.type === 'grain-fade') {
    const dotsCount = 260;
    const grainGroup = new Konva.Group({ listening: false });
    for (let i = 0; i < dotsCount; i++) {
      const seedA = ((i * 9301 + 49297) % 233280) / 233280;
      const seedB = ((i * 4219 + 17389) % 233280) / 233280;
      const gx = seedA * width;
      const offsetRatio = Math.pow(seedB, 1.5);
      const gy =
        edge === 'top'
          ? offsetRatio * bandHeight
          : height - offsetRatio * bandHeight;
      const radius = 1.2 + (i % 3) * 0.9;
      grainGroup.add(
        new Konva.Circle({
          x: gx,
          y: gy,
          radius,
          fill: hexToRgba(config.color, 0.25 * (1 - offsetRatio)),
          listening: false,
        })
      );
    }
    layer.add(grainGroup);
  }
}

export function createCanvasHelpers(options: HelperRuntimeOptions): BannerHelpers {
  const {
    photos,
    assets = {},
    overrides,
    interactive = false,
    onOverrideChange,
  } = options;

  const bindOverride = (node: Konva.Node, nodeId: string) => {
    const ov = overrides[nodeId];
    if (ov) {
      if (typeof ov.x === 'number') node.x(ov.x);
      if (typeof ov.y === 'number') node.y(ov.y);
      if (typeof ov.rotation === 'number') node.rotation(ov.rotation);
      if (typeof ov.scaleX === 'number') node.scaleX(ov.scaleX);
      if (typeof ov.scaleY === 'number') node.scaleY(ov.scaleY);
      if (typeof ov.opacity === 'number') node.opacity(ov.opacity);
    }

    if (interactive) {
      node.addName('selectable');
      node.draggable(true);

      const commitTransform = () => {
        onOverrideChange?.(nodeId, {
          ...overrides[nodeId],
          x: Math.round(node.x()),
          y: Math.round(node.y()),
          rotation: Math.round(node.rotation() * 10) / 10,
          scaleX: Math.round(node.scaleX() * 1000) / 1000,
          scaleY: Math.round(node.scaleY() * 1000) / 1000,
        });
      };

      node.on('dragend', commitTransform);
      node.on('transformend', commitTransform);
    }
  };

  const helpers: BannerHelpers = {
    drawSeam(layer, width, height, seamTop, seamBottom) {
      drawSeamBand(layer, width, height, seamTop, 'top');
      drawSeamBand(layer, width, height, seamBottom, 'bottom');
    },

    drawPhotoSlot(layer, config: PhotoSlotDrawConfig) {
      const nodeId = `slot:${config.id}`;
      const ov = overrides[nodeId] || {};
      const activeMask = ov.maskShape ?? config.maskShape ?? 'rect';

      const group = new Konva.Group({
        id: nodeId,
        name: nodeId,
        x: config.x,
        y: config.y,
        width: config.width,
        height: config.height,
        rotation: config.rotation ?? 0,
        clipFunc: (ctx) => {
          applyMaskClip(ctx as unknown as CanvasRenderingContext2D, config.width, config.height, {
            maskShape: activeMask,
            cornerRadius: config.cornerRadius,
            clipPathData: ov.maskShape ? undefined : config.clipPathData,
            clipPathViewBox: ov.maskShape ? undefined : config.clipPathViewBox,
          });
        },
      });

      const img = photos[config.id] ?? null;

      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const baseScale = Math.max(
          config.width / img.naturalWidth,
          config.height / img.naturalHeight
        );
        const zoom = Math.max(1, Math.min(4, ov.photoScale ?? 1));
        const drawW = img.naturalWidth * baseScale * zoom;
        const drawH = img.naturalHeight * baseScale * zoom;

        const panX = ((ov.photoOffsetX ?? 0) / 100) * config.width;
        const panY = ((ov.photoOffsetY ?? 0) / 100) * config.height;
        const offsetX = (config.width - drawW) / 2 + panX;
        const offsetY = (config.height - drawH) / 2 + panY;

        const imgNode = new Konva.Image({
          image: img,
          x: offsetX,
          y: offsetY,
          width: drawW,
          height: drawH,
        });

        const hasBrightness = typeof ov.brightness === 'number' && ov.brightness !== 0;
        const hasContrast = typeof ov.contrast === 'number' && ov.contrast !== 0;
        const hasSaturation = typeof ov.saturation === 'number' && ov.saturation !== 0;
        const hasBlur = typeof ov.blurRadius === 'number' && ov.blurRadius > 0;

        if (hasBrightness || hasContrast || hasSaturation || hasBlur) {
          const filters: typeof Konva.Filters.Brighten[] = [];
          if (hasBrightness && Konva.Filters?.Brighten) {
            filters.push(Konva.Filters.Brighten);
            imgNode.brightness(ov.brightness!);
          }
          if (hasContrast && Konva.Filters?.Contrast) {
            filters.push(Konva.Filters.Contrast);
            imgNode.contrast(ov.contrast!);
          }
          if (hasSaturation && Konva.Filters?.HSL) {
            filters.push(Konva.Filters.HSL);
            imgNode.saturation(ov.saturation!);
          }
          if (hasBlur && Konva.Filters?.Blur) {
            filters.push(Konva.Filters.Blur);
            imgNode.blurRadius(ov.blurRadius!);
          }
          if (filters.length > 0) {
            imgNode.filters(filters);
            try {
              imgNode.cache({ pixelRatio: 1 });
            } catch {
              // Skip cache in headless/mocked environments
            }
          }
        }

        group.add(imgNode);
      } else {
        group.add(
          new Konva.Rect({
            x: 0,
            y: 0,
            width: config.width,
            height: config.height,
            fill: config.fillColor ?? '#EBE5D9',
            stroke: config.strokeColor ?? '#B8AFA0',
            strokeWidth: 3,
            dash: [14, 10],
          })
        );
        group.add(
          new Konva.Text({
            x: 24,
            y: config.height / 2 - 20,
            width: config.width - 48,
            text: config.placeholderLabel ?? `SLOT: ${config.id.toUpperCase()}`,
            fontSize: 28,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fill: '#7A7265',
            align: 'center',
          })
        );
      }

      bindOverride(group, nodeId);
      layer.add(group);
      return group;
    },

    drawEditorialText(layer, config: EditorialTextDrawConfig) {
      const nodeId = `text:${config.id}`;
      const ov = overrides[nodeId] || {};

      const resolvedShadowColor =
        ov.shadowColor !== undefined ? ov.shadowColor : config.shadowColor;
      const resolvedShadowBlur =
        ov.shadowBlur !== undefined ? ov.shadowBlur : config.shadowBlur ?? 0;

      const textNode = new Konva.Text({
        id: nodeId,
        name: nodeId,
        x: config.x,
        y: config.y,
        width: config.width,
        text: ov.text ?? config.text,
        fontSize: ov.fontSize ?? config.fontSize,
        fontFamily: ov.fontFamily ?? config.fontFamily ?? 'Georgia, "Times New Roman", serif',
        fontStyle: ov.fontStyle ?? config.fontStyle ?? 'normal',
        fill: ov.fill ?? config.fill,
        align: ov.align ?? config.align ?? 'left',
        letterSpacing: ov.letterSpacing ?? config.letterSpacing ?? 0,
        lineHeight: ov.lineHeight ?? config.lineHeight ?? 1.2,
        rotation: config.rotation ?? 0,
        stroke: ov.stroke ?? config.stroke,
        strokeWidth: ov.strokeWidth ?? config.strokeWidth ?? 0,
        textDecoration: ov.textDecoration ?? '',
        ...(resolvedShadowColor && resolvedShadowColor !== 'none'
          ? {
              shadowColor: resolvedShadowColor,
              shadowBlur: resolvedShadowBlur,
              shadowOffsetY: resolvedShadowBlur > 0 ? Math.max(2, Math.round(resolvedShadowBlur * 0.25)) : 0,
            }
          : {}),
      });

      bindOverride(textNode, nodeId);
      layer.add(textNode);
      return textNode;
    },

    drawFrameOverlay(layer, config: FrameOverlayDrawConfig) {
      const style = config.style ?? 'hairline';
      const stroke = config.strokeColor ?? '#2A2520';
      const strokeWidth = config.strokeWidth ?? 3;

      const group = new Konva.Group({
        x: config.x,
        y: config.y,
        rotation: config.rotation ?? 0,
        listening: false,
      });

      if (style === 'hairline' || style === 'double') {
        group.add(
          new Konva.Rect({
            x: 0,
            y: 0,
            width: config.width,
            height: config.height,
            stroke,
            strokeWidth,
            cornerRadius: config.cornerRadius ?? 0,
          })
        );
        if (style === 'double') {
          const inset = 14;
          group.add(
            new Konva.Rect({
              x: inset,
              y: inset,
              width: config.width - inset * 2,
              height: config.height - inset * 2,
              stroke,
              strokeWidth: Math.max(1.5, strokeWidth * 0.6),
              cornerRadius: Math.max(0, (config.cornerRadius ?? 0) - 4),
            })
          );
        }
      } else if (style === 'corners') {
        const len = Math.min(config.width, config.height) * 0.14;
        const w = config.width;
        const h = config.height;
        const corners = [
          [0, len, 0, 0, len, 0],
          [w - len, 0, w, 0, w, len],
          [w, h - len, w, h, w - len, h],
          [len, h, 0, h, 0, h - len],
        ];
        for (const pts of corners) {
          group.add(
            new Konva.Line({
              points: pts,
              stroke,
              strokeWidth: strokeWidth * 1.4,
            })
          );
        }
      } else if (style === 'film') {
        group.add(
          new Konva.Rect({
            x: 0,
            y: 0,
            width: config.width,
            height: config.height,
            stroke,
            strokeWidth: strokeWidth * 2,
          })
        );
        const holes = 8;
        const step = config.width / holes;
        for (let i = 0; i < holes; i++) {
          group.add(
            new Konva.Rect({
              x: i * step + step * 0.25,
              y: 10,
              width: step * 0.5,
              height: 14,
              cornerRadius: 3,
              fill: stroke,
            })
          );
          group.add(
            new Konva.Rect({
              x: i * step + step * 0.25,
              y: config.height - 24,
              width: step * 0.5,
              height: 14,
              cornerRadius: 3,
              fill: stroke,
            })
          );
        }
      }

      layer.add(group);
      return group;
    },

    drawAsset(layer, config: AssetDrawConfig) {
      const nodeId = config.id ? `asset:${config.id}` : `asset:${config.assetId}`;
      const group = new Konva.Group({
        id: nodeId,
        name: nodeId,
        x: config.x,
        y: config.y,
        width: config.width,
        height: config.height,
        rotation: config.rotation ?? 0,
        opacity: config.opacity ?? 1,
      });

      const img = assets[config.assetId] ?? null;
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        group.add(
          new Konva.Image({
            image: img,
            x: 0,
            y: 0,
            width: config.width,
            height: config.height,
          })
        );
      } else {
        group.add(
          new Konva.Rect({
            x: 0,
            y: 0,
            width: config.width,
            height: config.height,
            stroke: '#8C5E3C',
            strokeWidth: 2,
            dash: [8, 6],
            fill: 'rgba(140, 94, 60, 0.08)',
          })
        );
        group.add(
          new Konva.Text({
            x: 8,
            y: config.height / 2 - 12,
            width: config.width - 16,
            text: `[ASSET: ${config.assetId}]`,
            fontSize: 20,
            fontFamily: 'ui-monospace, Menlo, monospace',
            fill: '#8C5E3C',
            align: 'center',
          })
        );
      }

      bindOverride(group, nodeId);
      layer.add(group);
      return group;
    },

    drawRomanticBackdrop(layer, width, height, topColor, bottomColor, opts) {
      const effectiveTop = options.forceBackdropColors?.top ?? topColor;
      const effectiveBottom = options.forceBackdropColors?.bottom ?? bottomColor;
      return drawRomanticBackdrop(layer, width, height, effectiveTop, effectiveBottom, {
        ...opts,
        gradientStyle: opts?.gradientStyle ?? options.backdropStyle,
      });
    },

    drawRomanticPolaroid(layer, config) {
      return drawRomanticPolaroid(layer, helpers, config);
    },

    drawModernNoteCard(layer, x, y, width, height, rotation) {
      drawModernNoteCard(layer, x, y, width, height, rotation);
    },

    drawLife4CutStrip(layer, config) {
      return drawLife4CutStrip(layer, helpers, config);
    },

    drawPixelSprite(layer, name, opts) {
      return drawPixelSprite(layer, name, opts);
    },

    drawCustomPixelGrid(layer, opts) {
      options.onCustomPixelGrid?.({ grid: opts.grid, palette: opts.palette });
      return drawCustomPixelGrid(layer, opts);
    },

    drawPixelCornerAccents(layer, width, height, opts) {
      drawPixelCornerAccents(layer, width, height, opts);
    },

    drawPixelWashiStrip(layer, opts) {
      return drawPixelWashiStrip(layer, opts);
    },
  };

  return helpers;
}

export function computeAlignedNodePosition(
  stage: Konva.Stage | null,
  nodeId: string,
  canvasWidth: number,
  canvasHeight: number,
  axis: 'center-x' | 'center-y'
): { x?: number; y?: number } | null {
  if (!stage) return null;
  const target = stage.findOne(`#${nodeId}`);
  if (!target) return null;
  const scale = stage.scaleX() || 1;
  const rect = target.getClientRect({ skipShadow: true });
  const left = rect.x / scale;
  const top = rect.y / scale;
  const w = rect.width / scale;
  const h = rect.height / scale;

  if (axis === 'center-x') {
    return { x: Math.round(target.x() + (canvasWidth / 2 - (left + w / 2))) };
  }
  return { y: Math.round(target.y() + (canvasHeight / 2 - (top + h / 2))) };
}

export function computeNudgedNodePosition(
  stage: Konva.Stage | null,
  nodeId: string,
  dx: number,
  dy: number
): { x: number; y: number } | null {
  if (!stage) return null;
  const target = stage.findOne(`#${nodeId}`);
  if (!target) return null;
  return {
    x: Math.round(target.x() + dx),
    y: Math.round(target.y() + dy),
  };
}
