import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { OrthographicCamera } from '@react-three/drei';
import type { OrthographicCamera as ThreeOrthographicCamera } from 'three';
import type { FarmLayout } from './layout';
import { CAMERA_DIR } from './cameraFit';
import type { ScenePalette } from './palette';
import { Mat } from './Mat';

const CAMERA_DISTANCE = 40;

function Tree({ position, foliage }: { position: [number, number, number]; foliage: string }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 0.8, 6]} />
        <Mat color="#795548" />
      </mesh>
      <mesh castShadow position={[0, 1.2, 0]}>
        <icosahedronGeometry args={[0.65, 0]} />
        <Mat color={foliage} />
      </mesh>
      <mesh castShadow position={[0.3, 1.6, 0.1]}>
        <icosahedronGeometry args={[0.4, 0]} />
        <Mat color={foliage} />
      </mesh>
    </group>
  );
}

export function Scene({ layout, zoom, target, palette, children }: {
  layout: FarmLayout;
  palette: ScenePalette;
  zoom: number;
  /** Ground point the camera looks at. */
  target: [x: number, z: number];
  children: ReactNode;
}) {
  const camera = useRef<ThreeOrthographicCamera>(null);
  const { bounds } = layout;
  const tx = bounds.cx;
  const tz = bounds.cz;

  useLayoutEffect(() => {
    const cam = camera.current;
    if (!cam) return;
    const [cx, cz] = target;
    cam.position.set(cx + CAMERA_DIR[0] * CAMERA_DISTANCE, CAMERA_DIR[1] * CAMERA_DISTANCE, cz + CAMERA_DIR[2] * CAMERA_DISTANCE);
    cam.lookAt(cx, 0, cz);
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
  }, [target, zoom]);

  const half = Math.max(bounds.w, bounds.d) / 2 + 2;
  const left = bounds.cx - bounds.w / 2;
  const right = bounds.cx + bounds.w / 2;
  const back = bounds.cz - bounds.d / 2;
  const front = bounds.cz + bounds.d / 2;

  return (
    <>
      <color attach="background" args={[palette.sky]} />
      <OrthographicCamera ref={camera} makeDefault near={0.1} far={200} />
      <hemisphereLight args={['#ffffff', palette.grass, palette.ambient]} />
      <directionalLight
        castShadow
        position={[tx + 6, 14, tz + 3]}
        target-position={[tx, 0, tz]}
        intensity={palette.sunIntensity}
        color={palette.sun}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-far={60}
      />

      {/* island */}
      <mesh receiveShadow position={[tx, -0.3, tz]}>
        <boxGeometry args={[bounds.w, 0.6, bounds.d]} />
        <Mat color={palette.grass} />
      </mesh>
      <mesh position={[tx, -1.0, tz]}>
        <boxGeometry args={[bounds.w - 0.6, 0.8, bounds.d - 0.6]} />
        <Mat color="#8d6e63" />
      </mesh>

      <Tree position={[left + 0.8, 0, back + 0.8]} foliage={palette.foliage} />
      <Tree position={[right - 0.8, 0, back + 0.8]} foliage={palette.foliage} />
      <Tree position={[left + 0.8, 0, front - 0.8]} foliage={palette.foliage} />
      <Tree position={[tx, 0, back + 0.7]} foliage={palette.foliage} />

      {children}
    </>
  );
}
