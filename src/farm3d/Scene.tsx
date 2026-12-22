import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { OrthographicCamera } from '@react-three/drei';
import type { OrthographicCamera as ThreeOrthographicCamera } from 'three';
import type { FarmLayout } from './layout';
import { CAMERA_DIR } from './cameraFit';
import type { ScenePalette } from './palette';
import type { Season } from '../types';
import { Farmstead } from './Farmstead';
import { GrassField } from './GrassField';

const CAMERA_DISTANCE = 40;

export function Scene({ layout, zoom, target, palette, season, night, children }: {
  layout: FarmLayout;
  season: Season;
  night: boolean;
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
  return (
    <>
      {/* The camera only ever sees ground, so the backdrop matches the meadow; night still darkens it. */}
      <color attach="background" args={[palette.grass]} />
      <OrthographicCamera ref={camera} makeDefault near={0.1} far={200} />
      {/* Everything in shadow is lit by this alone, which is what tints the shadows. */}
      <ambientLight color={palette.shade} intensity={palette.shadeIntensity} />
      <directionalLight
        castShadow
        position={[tx + 5, 14, tz + 8]}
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

      <Farmstead layout={layout} palette={palette} season={season} night={night} />
      <GrassField layout={layout} palette={palette} />

      {children}
    </>
  );
}
