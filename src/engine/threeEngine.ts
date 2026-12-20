import Konva from 'konva';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { studioDb } from '../db/studioDb';
import type {
  BackdropGradientStyle,
  Camera3DState,
  NodeOverride,
  ProjectFormat,
  ProjectRecord,
  ThemePlugin,
  ThreeBannerHelpers,
  ThreePhotoFrameConfig,
} from '../types/studio';
import { mixHex, isHexDark } from './tactileProps';
import { loadAllAssetImages } from './assetManager';
import {
  getFormatSpec,
  loadSlotsMediaImages,
  type RenderedSlice,
} from './bannerEngine';
import { createCanvasHelpers } from './canvasHelpers';

export const PREVIEW_3D_WIDTH = 1080;
export const PREVIEW_3D_HEIGHT = 450;

export const DEFAULT_CAMERA_3D: Camera3DState = {
  x: 0,
  y: 1.4,
  z: 10.5,
  targetX: 0,
  targetY: 0.6,
  targetZ: 0,
};

export function getDefaultCamera3D(format: ProjectFormat = 'grid3'): Camera3DState {
  switch (format) {
    case 'single':
      return { x: 0, y: 1.0, z: 9.2, targetX: 0, targetY: 0.35, targetZ: 0 };
    case 'grid2':
      return { x: 0, y: 1.35, z: 10.2, targetX: 0, targetY: 0.5, targetZ: 0 };
    case 'grid6':
      return { x: 0, y: 1.6, z: 14.2, targetX: 0, targetY: 0.4, targetZ: 0 };
    case 'grid3':
    default:
      return DEFAULT_CAMERA_3D;
  }
}

function createBackdropGradientTexture(
  topColor: string,
  bottomColor: string,
  style: BackdropGradientStyle = 'vertical-smooth'
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const mid = mixHex(topColor, bottomColor, 0.5);
    const glow = mixHex(topColor, '#FFFFFF', 0.42);
    const dark = isHexDark(mid);

    if (style === 'diagonal-aurora') {
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, topColor);
      grad.addColorStop(0.5, mid);
      grad.addColorStop(1, bottomColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      const g1 = ctx.createRadialGradient(size * 0.2, size * 0.22, 8, size * 0.2, size * 0.22, size * 0.62);
      g1.addColorStop(0, glow);
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, size, size);

      const g2 = ctx.createRadialGradient(size * 0.82, size * 0.78, 8, size * 0.82, size * 0.78, size * 0.58);
      g2.addColorStop(0, mixHex(bottomColor, '#FFFFFF', 0.3));
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, size, size);
    } else if (style === 'mesh-dreamy') {
      ctx.fillStyle = mid;
      ctx.fillRect(0, 0, size, size);
      const orbs = [
        { x: size * 0.2, y: size * 0.22, c: topColor },
        { x: size * 0.8, y: size * 0.24, c: glow },
        { x: size * 0.24, y: size * 0.8, c: bottomColor },
        { x: size * 0.78, y: size * 0.78, c: mixHex(topColor, '#FFFFFF', 0.5) },
      ];
      for (const orb of orbs) {
        const rg = ctx.createRadialGradient(orb.x, orb.y, 10, orb.x, orb.y, size * 0.64);
        rg.addColorStop(0, orb.c);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, size, size);
      }
    } else if (style === 'radial-halo') {
      const rg = ctx.createRadialGradient(size * 0.5, size * 0.44, 12, size * 0.5, size * 0.44, size * 0.68);
      rg.addColorStop(0, mixHex(glow, '#FFFFFF', 0.35));
      rg.addColorStop(0.45, topColor);
      rg.addColorStop(1, bottomColor);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, size, size);
    } else if (style === 'tri-horizon') {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, topColor);
      grad.addColorStop(0.48, mixHex(mid, '#FFFFFF', 0.35));
      grad.addColorStop(1, bottomColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, topColor);
      grad.addColorStop(0.5, mid);
      grad.addColorStop(1, bottomColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      if (style === 'pastel-grid') {
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(14,35,86,0.09)';
        ctx.lineWidth = 1;
        for (let p = 32; p < size; p += 32) {
          ctx.beginPath();
          ctx.moveTo(p, 0);
          ctx.lineTo(p, size);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, p);
          ctx.lineTo(size, p);
          ctx.stroke();
        }
      } else if (style === 'film-grain') {
        for (let r = 0; r < 14; r += 1) {
          for (let c = 0; c < 14; c += 1) {
            const seed = (r * 31 + c * 17 + 7) % 97;
            const gx = ((c + ((seed * 19) % 100) / 100) * size) / 14;
            const gy = ((r + ((seed * 43) % 100) / 100) * size) / 14;
            ctx.fillStyle = seed % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(14,35,86,0.09)';
            ctx.beginPath();
            ctx.arc(gx, gy, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaceholderTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E6DFD2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#9D9383';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
    ctx.setLineDash([]);
    ctx.fillStyle = '#6A6256';
    ctx.font = '600 26px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label.toUpperCase(), canvas.width / 2, canvas.height / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export async function loadGlbModelFromAssets(assetId: string): Promise<THREE.Group | null> {
  const record = await studioDb.assets.get(assetId);
  if (!record || record.type !== 'model_glb') return null;

  const url = URL.createObjectURL(record.blob);
  const loader = new GLTFLoader();
  try {
    const gltf = await loader.loadAsync(url);
    return gltf.scene;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function createThreeHelpers(
  photos: Record<string, HTMLImageElement | null>,
  overrides: Record<string, NodeOverride>,
  disposables: { textures: THREE.Texture[] }
): ThreeBannerHelpers {
  return {
    createPhotoFrame3D(config: ThreePhotoFrameConfig) {
      const nodeId = `slot:${config.id}`;
      const group = new THREE.Group();
      group.name = nodeId;
      group.userData.nodeId = nodeId;

      const ov = overrides[nodeId];
      group.position.set(
        ov?.x ?? config.position[0],
        ov?.y ?? config.position[1],
        config.position[2]
      );
      group.rotation.set(
        config.rotation?.[0] ?? 0,
        ov?.rotation !== undefined ? (ov.rotation * Math.PI) / 180 : config.rotation?.[1] ?? 0,
        config.rotation?.[2] ?? 0
      );
      if (ov?.scaleX || ov?.scaleY) {
        const s = ov.scaleX ?? ov.scaleY ?? 1;
        group.scale.set(s, s, s);
      }

      const depth = config.depth ?? 0.14;
      const frameMat = new THREE.MeshStandardMaterial({
        color: config.frameColor ?? '#2A2622',
        roughness: 0.72,
        metalness: 0.08,
      });
      const frameGeo = new THREE.BoxGeometry(config.width + 0.18, config.height + 0.18, depth);
      const frameMesh = new THREE.Mesh(frameGeo, frameMat);
      frameMesh.castShadow = true;
      frameMesh.receiveShadow = true;
      group.add(frameMesh);

      const img = photos[config.id] ?? null;
      let tex: THREE.Texture;
      if (img && img.naturalWidth > 0) {
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = Math.round((768 * config.height) / config.width);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const scale = Math.max(
            canvas.width / img.naturalWidth,
            canvas.height / img.naturalHeight
          );
          const zoom = Math.max(1, Math.min(3, ov?.photoScale ?? 1));
          const drawW = img.naturalWidth * scale * zoom;
          const drawH = img.naturalHeight * scale * zoom;
          const panX = ((ov?.photoOffsetX ?? 0) / 100) * canvas.width;
          const panY = ((ov?.photoOffsetY ?? 0) / 100) * canvas.height;
          ctx.drawImage(
            img,
            (canvas.width - drawW) / 2 + panX,
            (canvas.height - drawH) / 2 + panY,
            drawW,
            drawH
          );
        }
        tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
      } else {
        tex = createPlaceholderTexture(config.id);
      }
      disposables.textures.push(tex);

      const planeGeo = new THREE.PlaneGeometry(config.width, config.height);
      const planeMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.55,
        metalness: 0.02,
      });
      const photoMesh = new THREE.Mesh(planeGeo, planeMat);
      photoMesh.position.z = depth / 2 + 0.01;
      group.add(photoMesh);

      return group;
    },

    loadModel(assetId: string) {
      return loadGlbModelFromAssets(assetId);
    },
  };
}

function disposeSceneResources(scene: THREE.Scene, textures: THREE.Texture[]): void {
  for (const tex of textures) {
    tex.dispose();
  }
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

export interface Preview3DController {
  setTransformMode: (mode: 'translate' | 'rotate' | 'scale') => void;
  resetCamera: () => void;
  dispose: () => void;
}

export function mount3DPreview(
  canvas: HTMLCanvasElement,
  theme: ThemePlugin,
  project: ProjectRecord,
  options: {
    images: Record<string, HTMLImageElement | null>;
    onSelectNode?: (nodeId: string | null) => void;
    onOverrideChange?: (nodeId: string, override: NodeOverride) => void;
    onCameraChange?: (cam: Camera3DState) => void;
  }
): Preview3DController {
  const spec = getFormatSpec(project.format ?? theme.format ?? 'grid3');
  const previewScale =
    spec.format === 'single' ? 0.5 : spec.format === 'grid2' ? 0.4 : 1 / 3;
  const previewW = Math.round(spec.width * previewScale);
  const previewH = Math.round(spec.height * previewScale);
  const defaultCam = getDefaultCamera3D(spec.format);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(previewW, previewH, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, previewW / previewH, 0.1, 100);

  const camState = project.camera3d ?? defaultCam;
  camera.position.set(camState.x, camState.y, camState.z);

  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;
  orbit.target.set(camState.targetX, camState.targetY, camState.targetZ);
  orbit.update();

  const transform = new TransformControls(camera, canvas);
  transform.addEventListener('dragging-changed', (event) => {
    orbit.enabled = !event.value;
  });
  transform.addEventListener('objectChange', () => {
    const obj = transform.object;
    if (!obj || !obj.userData.nodeId) return;
    options.onOverrideChange?.(obj.userData.nodeId as string, {
      ...(project.canvasOverrides?.[obj.userData.nodeId as string] || {}),
      x: Math.round(obj.position.x * 100) / 100,
      y: Math.round(obj.position.y * 100) / 100,
      rotation: Math.round(((obj.rotation.y * 180) / Math.PI) * 10) / 10,
      scaleX: Math.round(obj.scale.x * 100) / 100,
    });
  });
  scene.add(transform.getHelper());

  const disposables = { textures: [] as THREE.Texture[] };
  const threeHelpers = createThreeHelpers(
    options.images,
    project.canvasOverrides || {},
    disposables
  );
  const dummyHelpers = createCanvasHelpers({
    photos: options.images,
    overrides: project.canvasOverrides || {},
  });

  theme.renderBanner(scene, {
    width: spec.width,
    height: spec.height,
    photos: options.images,
    texts: project.texts || {},
    seamTop: project.seamTopConfig,
    seamBottom: project.seamBottomConfig,
    helpers: dummyHelpers,
    camera,
    threeHelpers,
    overrides: project.canvasOverrides,
  });

  const bgTex = createBackdropGradientTexture(
    project.seamTopConfig.color,
    project.seamBottomConfig.color,
    project.backdropStyle ?? theme.defaultBackdropStyle ?? 'vertical-smooth'
  );
  disposables.textures.push(bgTex);
  scene.background = bgTex;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const handlePointerDown = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(scene.children, true);
    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (cur.userData?.nodeId) {
          transform.attach(cur);
          options.onSelectNode?.(cur.userData.nodeId as string);
          return;
        }
        cur = cur.parent;
      }
    }
  };

  canvas.addEventListener('pointerdown', handlePointerDown);

  const handleOrbitEnd = () => {
    options.onCameraChange?.({
      x: Math.round(camera.position.x * 100) / 100,
      y: Math.round(camera.position.y * 100) / 100,
      z: Math.round(camera.position.z * 100) / 100,
      targetX: Math.round(orbit.target.x * 100) / 100,
      targetY: Math.round(orbit.target.y * 100) / 100,
      targetZ: Math.round(orbit.target.z * 100) / 100,
    });
  };
  orbit.addEventListener('end', handleOrbitEnd);

  let rafId = 0;
  const animate = () => {
    rafId = requestAnimationFrame(animate);
    orbit.update();
    renderer.render(scene, camera);
  };
  animate();

  return {
    setTransformMode(mode) {
      transform.setMode(mode);
    },
    resetCamera() {
      camera.position.set(defaultCam.x, defaultCam.y, defaultCam.z);
      orbit.target.set(defaultCam.targetX, defaultCam.targetY, defaultCam.targetZ);
      orbit.update();
      options.onCameraChange?.(defaultCam);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      orbit.removeEventListener('end', handleOrbitEnd);
      transform.dispose();
      orbit.dispose();
      disposeSceneResources(scene, disposables.textures);
      renderer.dispose();
    },
  };
}

export async function render3DFullResSlices(
  theme: ThemePlugin,
  project: ProjectRecord
): Promise<RenderedSlice[]> {
  const spec = getFormatSpec(project.format ?? theme.format ?? 'grid3');
  const fullW = spec.width;
  const fullH = spec.height;
  const defaultCam = getDefaultCamera3D(spec.format);

  const [loadedPhotos, loadedAssets] = await Promise.all([
    loadSlotsMediaImages(project.slotsMedia || {}),
    loadAllAssetImages(),
  ]);

  const glCanvas = document.createElement('canvas');
  glCanvas.width = fullW;
  glCanvas.height = fullH;

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(fullW, fullH, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, fullW / fullH, 0.1, 100);
  const camState = project.camera3d ?? defaultCam;
  camera.position.set(camState.x, camState.y, camState.z);
  camera.lookAt(camState.targetX, camState.targetY, camState.targetZ);

  const disposables = { textures: [] as THREE.Texture[] };
  const threeHelpers = createThreeHelpers(
    loadedPhotos.images,
    project.canvasOverrides || {},
    disposables
  );
  const dummyHelpers = createCanvasHelpers({
    photos: loadedPhotos.images,
    overrides: project.canvasOverrides || {},
  });

  // Render hybrid 2D overlay (seam + stickers + free-form texts) via offscreen Konva stage
  const overlayContainer = document.createElement('div');
  overlayContainer.style.position = 'fixed';
  overlayContainer.style.left = '-99999px';
  overlayContainer.style.top = '-99999px';
  document.body.appendChild(overlayContainer);

  const overlayStage = new Konva.Stage({
    container: overlayContainer,
    width: fullW,
    height: fullH,
  });

  try {
    theme.renderBanner(scene, {
      width: fullW,
      height: fullH,
      photos: loadedPhotos.images,
      texts: project.texts || {},
      seamTop: project.seamTopConfig,
      seamBottom: project.seamBottomConfig,
      helpers: dummyHelpers,
      camera,
      threeHelpers,
      overrides: project.canvasOverrides,
    });

    const bgTex = createBackdropGradientTexture(
      project.seamTopConfig.color,
      project.seamBottomConfig.color,
      project.backdropStyle ?? theme.defaultBackdropStyle ?? 'vertical-smooth'
    );
    disposables.textures.push(bgTex);
    scene.background = bgTex;

    renderer.render(scene, camera);

    // Hybrid 2D overlay: seam top/bottom + placed stickers + custom texts
    const helpers2d = createCanvasHelpers({
      photos: loadedPhotos.images,
      assets: loadedAssets.images,
      overrides: project.canvasOverrides || {},
    });
    if (project.placedAssets && project.placedAssets.length > 0) {
      const stickerLayer = new Konva.Layer();
      for (const placed of project.placedAssets) {
        helpers2d.drawAsset(stickerLayer, {
          id: placed.instanceId,
          assetId: placed.assetId,
          x: placed.x,
          y: placed.y,
          width: placed.width,
          height: placed.height,
          rotation: placed.rotation,
          opacity: placed.opacity,
        });
      }
      overlayStage.add(stickerLayer);
    }
    if (project.placedTexts && project.placedTexts.length > 0) {
      const customTextLayer = new Konva.Layer();
      for (const item of project.placedTexts) {
        helpers2d.drawEditorialText(customTextLayer, {
          id: item.id,
          text: item.text,
          x: item.x,
          y: item.y,
          width: item.width ?? (spec.isSingle ? 720 : 900),
          fontSize: item.fontSize,
          fontFamily: item.fontFamily,
          fontStyle: item.fontStyle ?? 'normal',
          fill: item.fill,
          align: item.align ?? 'center',
          letterSpacing: item.letterSpacing ?? 0,
          rotation: item.rotation ?? 0,
        });
      }
      overlayStage.add(customTextLayer);
    }
    const seamLayer = new Konva.Layer();
    helpers2d.drawSeam(
      seamLayer,
      fullW,
      fullH,
      project.seamTopConfig,
      project.seamBottomConfig
    );
    overlayStage.add(seamLayer);
    overlayStage.draw();

    const compositeCanvas = document.createElement('canvas');
    compositeCanvas.width = fullW;
    compositeCanvas.height = fullH;
    const compCtx = compositeCanvas.getContext('2d');
    if (!compCtx) {
      throw new Error('Canvas 2D composite tidak tersedia.');
    }
    compCtx.drawImage(glCanvas, 0, 0, fullW, fullH);
    const overlayCanvasEl = overlayStage.toCanvas();
    compCtx.drawImage(overlayCanvasEl, 0, 0, fullW, fullH);

    const results: RenderedSlice[] = [];
    for (const region of spec.slices) {
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = region.width;
      sliceCanvas.height = region.height;
      const sCtx = sliceCanvas.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(
          compositeCanvas,
          region.x,
          region.y,
          region.width,
          region.height,
          0,
          0,
          region.width,
          region.height
        );
      }

      const blob = await new Promise<Blob>((resolve, reject) => {
        sliceCanvas.toBlob((b) => {
          if (!b) reject(new Error(`Gagal merender slice 3D ${region.fileName}`));
          else resolve(b);
        }, 'image/png');
      });

      results.push({ region, blob });
    }

    return results;
  } finally {
    overlayStage.destroy();
    overlayContainer.remove();
    disposeSceneResources(scene, disposables.textures);
    renderer.dispose();
    loadedPhotos.revokeAll();
    loadedAssets.revokeAll();
  }
}

export function render3DThemeSnapshotDataUrl(
  theme: ThemePlugin,
  topColor: string,
  bottomColor: string,
  samplePhotos: Record<string, HTMLImageElement | null>,
  options?: { hiRes?: boolean; backdropStyle?: BackdropGradientStyle }
): string | null {
  const spec = getFormatSpec(theme.format ?? 'grid3');
  const scale = options?.hiRes
    ? spec.format === 'single'
      ? 0.6
      : spec.format === 'grid2'
        ? 0.44
        : 0.3
    : spec.format === 'single'
      ? 0.32
      : spec.format === 'grid2'
        ? 0.22
        : 0.16;
  const thumbW = Math.round(spec.width * scale);
  const thumbH = Math.round(spec.height * scale);

  const glCanvas = document.createElement('canvas');
  glCanvas.width = thumbW;
  glCanvas.height = thumbH;

  let renderer: THREE.WebGLRenderer | null = null;
  const scene = new THREE.Scene();
  const disposables = { textures: [] as THREE.Texture[] };

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(thumbW, thumbH, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;

    const cam = getDefaultCamera3D(spec.format);
    const camera = new THREE.PerspectiveCamera(36, thumbW / thumbH, 0.1, 100);
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(cam.targetX, cam.targetY, cam.targetZ);

    const threeHelpers = createThreeHelpers(samplePhotos, {}, disposables);
    const dummyHelpers = createCanvasHelpers({ photos: samplePhotos, overrides: {} });

    theme.renderBanner(scene, {
      width: spec.width,
      height: spec.height,
      photos: samplePhotos,
      texts: {},
      seamTop: { color: topColor, type: 'smooth-gradient', height: 160 },
      seamBottom: { color: bottomColor, type: 'smooth-gradient', height: 160 },
      helpers: dummyHelpers,
      camera,
      threeHelpers,
    });

    const bgTex = createBackdropGradientTexture(
      topColor,
      bottomColor,
      options?.backdropStyle ?? theme.defaultBackdropStyle ?? 'vertical-smooth'
    );
    disposables.textures.push(bgTex);
    scene.background = bgTex;

    renderer.render(scene, camera);
    return glCanvas.toDataURL('image/png');
  } catch {
    return null;
  } finally {
    disposeSceneResources(scene, disposables.textures);
    renderer?.dispose();
  }
}
