import * as THREE from 'three';
import { mixHex } from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

/**
 * Theme #8: Sunny Pastel Gallery 3D (3240 x 1350)
 * Bright sunlit architectural gallery with matte white plinths and pastel-framed
 * 3D photo prints over a continuous seamTop -> seamBottom sky/pastel backdrop.
 */
export const galleryPlinth3dTheme: ThemePlugin = {
  id: 'gallery-plinth-3d-01',
  name: 'Azure Gallery 3D (3-Grid)',
  engine: '3d',
  format: 'grid3',
  defaultTopColor: '#2F80ED',
  defaultBottomColor: '#CBE4FF',
  slots: [
    { id: 'left_frame', label: 'Frame Kiri (3D)', required: true },
    { id: 'center_frame', label: 'Frame Tengah (3D)', required: true },
    { id: 'right_frame', label: 'Frame Kanan (3D)', required: false },
  ],
  fields: [
    { id: 'exhibition', label: 'Nama Galeri', default: 'SUNNY GALLERY · 2026' },
  ],

  renderBanner(sceneOrStage, { seamTop, seamBottom, threeHelpers }) {
    const scene = sceneOrStage as THREE.Scene;
    const bgHex = mixHex(seamTop.color, seamBottom.color, 0.5);
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 14, 30);

    const ambient = new THREE.AmbientLight('#FFFFFF', 1.15);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#FFFBF0', 1.35);
    keyLight.position.set(4, 9, 8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 18),
      new THREE.MeshStandardMaterial({
        color: mixHex(seamBottom.color, '#FFFFFF', 0.35),
        roughness: 0.85,
        metalness: 0.02,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.6;
    floor.receiveShadow = true;
    scene.add(floor);

    const plinthConfigs = [
      { x: -3.5, h: 1.1 },
      { x: 0, h: 1.4 },
      { x: 3.5, h: 0.9 },
    ];
    for (const p of plinthConfigs) {
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, p.h, 1.15),
        new THREE.MeshStandardMaterial({
          color: '#FFFDF9',
          roughness: 0.7,
          metalness: 0.04,
        })
      );
      plinth.position.set(p.x, -1.6 + p.h / 2, 0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      scene.add(plinth);
    }

    if (threeHelpers) {
      const f1 = threeHelpers.createPhotoFrame3D({
        id: 'left_frame',
        width: 2.1,
        height: 2.65,
        position: [-3.5, 1.1, 0],
        rotation: [0, 0.16, 0],
        frameColor: '#FFFDF9',
      });
      const f2 = threeHelpers.createPhotoFrame3D({
        id: 'center_frame',
        width: 2.35,
        height: 2.95,
        position: [0, 1.45, 0.35],
        rotation: [0, 0, 0],
        frameColor: '#FFE4D6',
      });
      const f3 = threeHelpers.createPhotoFrame3D({
        id: 'right_frame',
        width: 2.0,
        height: 2.5,
        position: [3.5, 0.95, 0],
        rotation: [0, -0.16, 0],
        frameColor: '#FFFDF9',
      });

      scene.add(f1);
      scene.add(f2);
      scene.add(f3);
      return [f1, f2, f3];
    }
  },
};
