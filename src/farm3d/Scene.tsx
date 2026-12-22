import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { OrthographicCamera } from '@react-three/drei';
import type { OrthographicCamera as ThreeOrthographicCamera } from 'three';
import type { FarmLayout } from './layout';
import { Mat } from './Mat';

/** Unit vector from the scene towards the camera: the fixed isometric angle. */
const CAMERA_DIR: [number, number, number] = [10 / Math.sqrt(321), 11 / Math.sqrt(321), 10 / Math.sqrt(321)];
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

export function Scene({ layout, zoom, children }: { layout: FarmLayout; zoom: number; children: ReactNode }) {
  const camera = useRef<ThreeOrthographicCamera>(null);
  const { bounds } = layout;
  const tx = bounds.cx;
  const tz = bounds.cz;

  useLayoutEffect(() => {
    const cam = camera.current;
    if (!cam) return;
    cam.position.set(tx + CAMERA_DIR[0] * CAMERA_DISTANCE, CAMERA_DIR[1] * CAMERA_DISTANCE, tz + CAMERA_DIR[2] * CAMERA_DISTANCE);
    cam.lookAt(tx, 0, tz);
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
  }, [tx, tz, zoom]);

  const half = Math.max(bounds.w, bounds.d) / 2 + 2;
  const left = bounds.cx - bounds.w / 2;
  const right = bounds.cx + bounds.w / 2;
  const back = bounds.cz - bounds.d / 2;
  const front = bounds.cz + bounds.d / 2;

  return (
    <>
      <color attach="background" args={['#bfe3f5']} />
      <OrthographicCamera ref={camera} makeDefault near={0.1} far={200} />
      <hemisphereLight args={['#ffffff', '#9ccc65', 0.9]} />
      <directionalLight
        castShadow
        position={[tx + 6, 14, tz + 3]}
        target-position={[tx, 0, tz]}
        intensity={2.2}
        color="#fff3d6"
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
        <Mat color="#8bc34a" />
      </mesh>
      <mesh position={[tx, -1.0, tz]}>
        <boxGeometry args={[bounds.w - 0.6, 0.8, bounds.d - 0.6]} />
        <Mat color="#8d6e63" />
      </mesh>

      <Tree position={[left + 0.8, 0, back + 0.8]} foliage="#66bb6a" />
      <Tree position={[right - 0.8, 0, back + 0.8]} foliage="#81c784" />
      <Tree position={[left + 0.8, 0, front - 0.8]} foliage="#81c784" />
      <Tree position={[tx, 0, back + 0.7]} foliage="#66bb6a" />

      {children}
    </>
  );
}
