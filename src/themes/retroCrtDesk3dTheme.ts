import * as THREE from 'three';
import { mixHex } from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

function buildRetroMonitorShell(x: number, y: number, z: number, rotY: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const creamMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.5,
    metalness: 0.06,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: '#DBEAFE',
    roughness: 0.45,
    metalness: 0.08,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.7, 0.9), creamMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.35, 0.14), bezelMat);
  bezel.position.set(0, 0.06, 0.44);
  group.add(bezel);

  // Desk stand neck & base
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.45), creamMat);
  neck.position.set(0, -1.55, -0.05);
  group.add(neck);

  const foot = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.95), bezelMat);
  foot.position.set(0, -1.85, 0.05);
  group.add(foot);

  // Cute pastel LED dots
  const ledColors = ['#60A5FA', '#F472B6', '#FDE047'];
  ledColors.forEach((hex, idx) => {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, 0.08),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.3 })
    );
    led.position.set(0.65 + idx * 0.18, -1.18, 0.48);
    group.add(led);
  });

  return group;
}

function buildCassetteTape(x: number, y: number, z: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.set(-0.18, 0.32, 0.06);

  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.86, 0.18),
    new THREE.MeshStandardMaterial({ color: '#C4B5FD', roughness: 0.4, metalness: 0.08 })
  );
  shell.castShadow = true;
  group.add(shell);

  const label = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.46, 0.04),
    new THREE.MeshStandardMaterial({ color: '#EFF6FF', roughness: 0.65 })
  );
  label.position.set(0, 0.08, 0.095);
  group.add(label);

  const reelGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.07, 16);
  const reelMat = new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.5 });
  for (const rx of [-0.28, 0.28]) {
    const reel = new THREE.Mesh(reelGeo, reelMat);
    reel.rotation.x = Math.PI / 2;
    reel.position.set(rx, 0.06, 0.11);
    group.add(reel);
  }

  return group;
}

/**
 * Built-in 3D Theme: Y2K Mini Desk & Cassette 3D (2-Slide Seamless Carousel 2160×1350)
 * Left slide: chunky retro CRT monitor + pastel cassette tape.
 * Center bridge (x = 0): floating acrylic frame crossing Slide 1 -> Slide 2.
 * Right slide: Polaroid easel frame + pastel acrylic risers.
 */
export const retroCrtDesk3dTheme: ThemePlugin = {
  id: 'retro-crt-desk-3d-01',
  name: 'Y2K Mini Desk & Cassette 3D',
  engine: '3d',
  format: 'grid2',
  defaultTopColor: '#3B82F6',
  defaultBottomColor: '#C4B5FD',
  slots: [
    { id: 'left_photo', label: 'Foto Monitor Kiri (3D)', required: true },
    { id: 'bridge_photo', label: 'Foto Bridge Tengah (3D)', required: false },
    { id: 'right_photo', label: 'Foto Easel Kanan (3D)', required: true },
  ],
  fields: [],

  renderBanner(sceneOrStage, { seamTop, seamBottom, threeHelpers }) {
    const scene = sceneOrStage as THREE.Scene;
    const bgHex = mixHex(seamTop.color, seamBottom.color, 0.48);
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 15, 30);

    scene.add(new THREE.AmbientLight('#FFFFFF', 1.2));

    const keyLight = new THREE.DirectionalLight('#FFFBF5', 1.35);
    keyLight.position.set(4, 9, 8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const lilacLight = new THREE.DirectionalLight('#DDD6FE', 0.7);
    lilacLight.position.set(-5, 4, 4);
    scene.add(lilacLight);

    // Continuous pastel desk surface across Slide 1 & Slide 2
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.35, 6),
      new THREE.MeshStandardMaterial({
        color: mixHex(seamBottom.color, '#FFFFFF', 0.45),
        roughness: 0.75,
        metalness: 0.03,
      })
    );
    desk.position.set(0, -1.72, 0.2);
    desk.receiveShadow = true;
    scene.add(desk);

    // Left slide: Retro CRT monitor shell + cassette tape
    scene.add(buildRetroMonitorShell(-2.65, 0.38, -0.35, 0.16));
    scene.add(buildCassetteTape(-1.45, -1.12, 1.15));

    // Seamless bridge pedestal at x = 0
    const bridgePedestal = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.28, 1.1),
      new THREE.MeshStandardMaterial({ color: '#EDE9FE', roughness: 0.4, metalness: 0.08 })
    );
    bridgePedestal.position.set(0, -1.42, 0.55);
    bridgePedestal.castShadow = true;
    scene.add(bridgePedestal);

    // Right slide: Easel stand + pastel acrylic riser blocks
    const easelLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 2.5, 0.22),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.6 })
    );
    easelLeg.position.set(2.85, -0.35, -0.25);
    easelLeg.rotation.set(0.22, -0.2, 0);
    scene.add(easelLeg);

    const riser = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.52, 0.85),
      new THREE.MeshStandardMaterial({ color: '#93C5FD', roughness: 0.45, metalness: 0.05 })
    );
    riser.position.set(1.75, -1.3, 0.95);
    riser.rotation.y = -0.25;
    riser.castShadow = true;
    scene.add(riser);

    if (threeHelpers) {
      const f1 = threeHelpers.createPhotoFrame3D({
        id: 'left_photo',
        width: 1.95,
        height: 1.95,
        position: [-2.6, 0.46, 0.2],
        rotation: [0, 0.16, 0],
        frameColor: '#EFF6FF',
      });
      const f2 = threeHelpers.createPhotoFrame3D({
        id: 'bridge_photo',
        width: 1.45,
        height: 1.82,
        position: [0.02, -0.1, 0.85],
        rotation: [0, -0.05, -0.04],
        frameColor: '#EDE9FE',
      });
      const f3 = threeHelpers.createPhotoFrame3D({
        id: 'right_photo',
        width: 2.05,
        height: 2.55,
        position: [2.72, 0.58, 0.22],
        rotation: [0, -0.2, 0.03],
        frameColor: '#FFFDF9',
      });
      scene.add(f1);
      scene.add(f2);
      scene.add(f3);
      return [f1, f2, f3];
    }
  },
};
