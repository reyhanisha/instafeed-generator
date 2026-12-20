import * as THREE from 'three';
import { mixHex } from '../engine/tactileProps';
import type { ThemePlugin } from '../types/studio';

function createArchPortalGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = outerW / 2;
  const hh = outerH / 2;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh - hw);
  shape.absarc(0, hh - hw, hw, 0, Math.PI, false);
  shape.lineTo(-hw, -hh);

  const hole = new THREE.Path();
  const ihw = innerW / 2;
  const ihh = innerH / 2;
  hole.moveTo(-ihw, -hh + 0.15);
  hole.lineTo(ihw, -hh + 0.15);
  hole.lineTo(ihw, ihh - ihw);
  hole.absarc(0, ihh - ihw, ihw, 0, Math.PI, false);
  hole.lineTo(-ihw, -hh + 0.15);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 28,
  });
  geo.center();
  return geo;
}

/**
 * Built-in 3D Theme: Toska Arch & Mirror Pool 3D (4:5 Single Post)
 * Sculptural Mediterranean porcelain arch over a glossy Azure & Hijau Toska pool
 * with stepped poolside plinths and floating portrait frames.
 */
export const aquaArchPool3dTheme: ThemePlugin = {
  id: 'aqua-arch-pool-3d-01',
  name: 'Toska Arch & Mirror Pool 3D',
  engine: '3d',
  format: 'single',
  defaultTopColor: '#2563EB',
  defaultBottomColor: '#2DD4BF',
  slots: [
    { id: 'main_photo', label: 'Foto Utama Arch (3D)', required: true },
    { id: 'accent_photo', label: 'Foto Detail (3D)', required: false },
  ],
  fields: [],

  renderBanner(sceneOrStage, { seamTop, seamBottom, threeHelpers }) {
    const scene = sceneOrStage as THREE.Scene;
    const bgHex = mixHex(seamTop.color, seamBottom.color, 0.42);
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 14, 28);

    scene.add(new THREE.AmbientLight('#FFFFFF', 1.15));

    const sunLight = new THREE.DirectionalLight('#FFFDF5', 1.45);
    sunLight.position.set(5, 9, 7.5);
    sunLight.castShadow = true;
    scene.add(sunLight);

    const aquaFill = new THREE.DirectionalLight('#5EEAD4', 0.75);
    aquaFill.position.set(-4, 2, 5);
    scene.add(aquaFill);

    // Glossy mirror-toska pool floor
    const poolColor = mixHex(seamBottom.color, '#14B8A6', 0.35);
    const poolMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 22),
      new THREE.MeshPhysicalMaterial({
        color: poolColor,
        roughness: 0.1,
        metalness: 0.12,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08,
      })
    );
    poolMesh.rotation.x = -Math.PI / 2;
    poolMesh.position.y = -1.78;
    poolMesh.receiveShadow = true;
    scene.add(poolMesh);

    // Stepped porcelain poolside platform
    const stepBase = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.28, 2.2),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.55, metalness: 0.04 })
    );
    stepBase.position.set(0, -1.64, -0.15);
    stepBase.castShadow = true;
    stepBase.receiveShadow = true;
    scene.add(stepBase);

    const stepTop = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.24, 1.65),
      new THREE.MeshStandardMaterial({ color: '#E0F2FE', roughness: 0.5, metalness: 0.05 })
    );
    stepTop.position.set(0, -1.4, -0.2);
    stepTop.castShadow = true;
    stepTop.receiveShadow = true;
    scene.add(stepTop);

    // Sculptural Mediterranean Arch Portal
    const archGeo = createArchPortalGeometry(3.65, 4.35, 2.65, 3.5, 0.38);
    const archMesh = new THREE.Mesh(
      archGeo,
      new THREE.MeshStandardMaterial({
        color: '#F8FAFC',
        roughness: 0.45,
        metalness: 0.05,
      })
    );
    archMesh.position.set(0, 0.85, -0.35);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    scene.add(archMesh);

    // Accent geometric stepped fin on the right
    const finMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.2, 0.45),
      new THREE.MeshStandardMaterial({
        color: mixHex(seamBottom.color, '#FFFFFF', 0.35),
        roughness: 0.35,
        metalness: 0.1,
      })
    );
    finMesh.position.set(1.95, -0.55, 0.45);
    finMesh.rotation.y = -0.25;
    finMesh.castShadow = true;
    scene.add(finMesh);

    if (threeHelpers) {
      const f1 = threeHelpers.createPhotoFrame3D({
        id: 'main_photo',
        width: 2.15,
        height: 2.8,
        position: [0, 0.68, 0.25],
        rotation: [0, -0.07, 0],
        frameColor: '#EFF6FF',
      });
      const f2 = threeHelpers.createPhotoFrame3D({
        id: 'accent_photo',
        width: 1.15,
        height: 1.4,
        position: [-1.25, -0.78, 1.05],
        rotation: [0, 0.26, 0.06],
        frameColor: '#CCFBF1',
      });
      scene.add(f1);
      scene.add(f2);
      return [f1, f2];
    }
  },
};
