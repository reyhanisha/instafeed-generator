import * as THREE from 'three';
import { mixHex } from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

function buildVoxelGroup(
  grid: string[],
  palette: Record<string, string>,
  cubeSize: number,
  depth: number
): THREE.Group {
  const group = new THREE.Group();
  const geo = new THREE.BoxGeometry(cubeSize, cubeSize, depth);
  const materials = new Map<string, THREE.MeshStandardMaterial>();

  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  for (let r = 0; r < rows; r += 1) {
    const row = grid[r];
    for (let c = 0; c < row.length; c += 1) {
      const token = row[c];
      const hex = palette[token];
      if (token === '.' || !hex) continue;

      let mat = materials.get(hex);
      if (!mat) {
        mat = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.45,
          metalness: 0.05,
        });
        materials.set(hex, mat);
      }

      const cube = new THREE.Mesh(geo, mat);
      cube.position.set(
        (c - (cols - 1) / 2) * cubeSize,
        ((rows - 1) / 2 - r) * cubeSize,
        0
      );
      cube.castShadow = true;
      cube.receiveShadow = true;
      group.add(cube);
    }
  }

  return group;
}

/**
 * Built-in 3D Theme: Voxel Sky Diorama 3D (4:5 Single Post)
 * Stepped floating voxel island, voxel clouds, 3D voxel heart & sparkles
 * with dual tilted Polaroids over a Sky Blue & Blush Pink gradient backdrop.
 */
export const voxelCloudDiorama3dTheme: ThemePlugin = {
  id: 'voxel-cloud-diorama-3d-01',
  name: 'Voxel Sky Diorama 3D',
  engine: '3d',
  format: 'single',
  defaultTopColor: '#60A5FA',
  defaultBottomColor: '#FBCFE8',
  slots: [
    { id: 'hero_photo', label: 'Foto Utama (3D)', required: true },
    { id: 'mini_photo', label: 'Polaroid Mini (3D)', required: false },
  ],
  fields: [],

  renderBanner(sceneOrStage, { seamTop, seamBottom, threeHelpers }) {
    const scene = sceneOrStage as THREE.Scene;
    const bgHex = mixHex(seamTop.color, seamBottom.color, 0.45);
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 13, 26);

    scene.add(new THREE.AmbientLight('#FFFFFF', 1.2));

    const sunLight = new THREE.DirectionalLight('#FFF5FA', 1.4);
    sunLight.position.set(4.5, 8.5, 7);
    sunLight.castShadow = true;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#93C5FD', 0.65);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    // Stepped floating voxel island base
    const islandGroup = new THREE.Group();
    islandGroup.position.set(0, -1.75, -0.1);

    const islandLayers = [
      { w: 4.5, h: 0.28, d: 2.5, y: 0.22, color: '#EFF6FF' },
      { w: 3.9, h: 0.34, d: 2.1, y: -0.08, color: '#BAE6FD' },
      { w: 3.1, h: 0.38, d: 1.6, y: -0.44, color: '#60A5FA' },
      { w: 2.1, h: 0.32, d: 1.1, y: -0.78, color: '#3B82F6' },
    ];
    for (const layer of islandLayers) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(layer.w, layer.h, layer.d),
        new THREE.MeshStandardMaterial({
          color: layer.color,
          roughness: 0.62,
          metalness: 0.04,
        })
      );
      mesh.position.y = layer.y;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      islandGroup.add(mesh);
    }
    scene.add(islandGroup);

    // Voxel Clouds
    const cloudGrid = [
      '..www...',
      '.wwwww..',
      'wwwwwwww',
      '.bbbbbb.',
    ];
    const cloudPalette = { w: '#FFFFFF', b: '#DBEAFE' };
    const cloudLeft = buildVoxelGroup(cloudGrid, cloudPalette, 0.2, 0.36);
    cloudLeft.position.set(-1.95, 2.05, -0.9);
    cloudLeft.rotation.y = 0.22;
    scene.add(cloudLeft);

    const cloudRight = buildVoxelGroup(cloudGrid, cloudPalette, 0.16, 0.3);
    cloudRight.position.set(1.85, 1.55, -1.1);
    cloudRight.rotation.y = -0.25;
    scene.add(cloudRight);

    // Voxel Heart Sculpture in foreground-left
    const heartGrid = [
      '.oo..oo.',
      'orrhhrro',
      'orrrrrro',
      '.orrrro.',
      '..orro..',
      '...oo...',
    ];
    const heartVoxel = buildVoxelGroup(
      heartGrid,
      { o: '#1E3A8A', r: '#FB7185', h: '#FDA4AF' },
      0.13,
      0.24
    );
    heartVoxel.position.set(-1.45, -0.82, 0.95);
    heartVoxel.rotation.set(0.08, 0.32, 0.1);
    scene.add(heartVoxel);

    // Voxel Sparkle Stars
    const starGrid = [
      '..y..',
      '.ywy.',
      'ywwyy',
      '.ywy.',
      '..y..',
    ];
    const starPalette = { y: '#FDE047', w: '#FEF9C3' };
    const star1 = buildVoxelGroup(starGrid, starPalette, 0.11, 0.14);
    star1.position.set(1.65, 2.32, 0.2);
    star1.rotation.z = 0.15;
    scene.add(star1);

    const star2 = buildVoxelGroup(starGrid, starPalette, 0.08, 0.1);
    star2.position.set(-1.75, 0.55, 0.65);
    star2.rotation.z = -0.2;
    scene.add(star2);

    if (threeHelpers) {
      const f1 = threeHelpers.createPhotoFrame3D({
        id: 'hero_photo',
        width: 2.3,
        height: 2.8,
        position: [-0.22, 0.72, 0.15],
        rotation: [0, 0.14, 0.04],
        frameColor: '#FFFDF9',
      });
      const f2 = threeHelpers.createPhotoFrame3D({
        id: 'mini_photo',
        width: 1.24,
        height: 1.5,
        position: [1.28, -0.45, 0.78],
        rotation: [0, -0.22, -0.09],
        frameColor: '#FFE4EC',
      });
      scene.add(f1);
      scene.add(f2);
      return [f1, f2];
    }
  },
};
