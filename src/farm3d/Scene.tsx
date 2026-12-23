import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { OrthographicCamera } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { damp } from './motion';
import { farmUniforms } from './style';
import { Ambience } from './Ambience';
import type { OrthographicCamera as ThreeOrthographicCamera } from 'three';
import type { FarmLayout } from './layout';
import { CAMERA_DIR } from './cameraFit';
import type { ScenePalette } from './palette';
import type { Season } from '../types';
import { Farmstead } from './Farmstead';
import { GrassField } from './GrassField';

const CAMERA_DISTANCE = 40;
/** How quickly the camera catches up with a drag or a resize (per second). */
const CAMERA_EASE = 9;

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

  // The camera glides to where it should be instead of jumping there.
  const goal = useRef({ x: target[0], z: target[1], zoom });
  const current = useRef<{ x: number; z: number; zoom: number } | null>(null);
  useLayoutEffect(() => {
    goal.current = { x: target[0], z: target[1], zoom };
  }, [target, zoom]);
  useFrame(({ clock }, dt) => {
    farmUniforms.uFarmTime.value = clock.elapsedTime;
    const cam = camera.current;
    if (!cam) return;
    const g = goal.current;
    const c = current.current ?? (current.current = { ...g });
    c.x = damp(c.x, g.x, CAMERA_EASE, dt);
    c.z = damp(c.z, g.z, CAMERA_EASE, dt);
    c.zoom = damp(c.zoom, g.zoom, CAMERA_EASE, dt);
    cam.position.set(c.x + CAMERA_DIR[0] * CAMERA_DISTANCE, CAMERA_DIR[1] * CAMERA_DISTANCE, c.z + CAMERA_DIR[2] * CAMERA_DISTANCE);
    cam.lookAt(c.x, 0, c.z);
    if (cam.zoom !== c.zoom) {
      cam.zoom = c.zoom;
      cam.updateProjectionMatrix();
    }
    // Labels are HTML placed from the camera each frame: have the camera's new place ready for them.
    cam.updateMatrixWorld();
  }, -1); // before every other per-frame step, so labels never trail the picture by a frame

  useLayoutEffect(() => {
    farmUniforms.uFarmLit.value.set(palette.sun).multiplyScalar(palette.sunIntensity);
    farmUniforms.uFarmShade.value.set(palette.shade).multiplyScalar(palette.shadeIntensity);
    farmUniforms.uFarmClouds.value = night ? 0.25 : 0.6;
    farmUniforms.uFarmDay.value = night ? 0 : 1;
  }, [palette, night]);

  const half = Math.max(bounds.w, bounds.d) / 2 + 2;
  return (
    <>
      {/* The camera only ever sees ground, so the backdrop matches the meadow; night still darkens it. */}
      <color attach="background" args={[palette.grass]} />
      <OrthographicCamera ref={camera} makeDefault near={0.1} far={200} />
      <directionalLight
        castShadow
        position={[tx + 5, 14, tz + 8]}
        target-position={[tx, 0, tz]}
        // White and 1: the styled material reads this light only as direction and cast shadow.
        intensity={1}
        color="#ffffff"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-far={60}
        shadow-radius={3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      <Farmstead layout={layout} palette={palette} season={season} night={night} />
      <GrassField layout={layout} palette={palette} />
      <Ambience layout={layout} season={season} night={night} />

      {children}
    </>
  );
}
