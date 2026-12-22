import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Object3D, type InstancedMesh, type MeshLambertMaterial } from 'three';
import { grassBlades } from './grass';
import type { FarmLayout } from './layout';
import type { ScenePalette } from './palette';
import { styledMaterial } from './style';

/**
 * The meadow: thousands of single-triangle blades in one draw call. Blades are the colour of the
 * ground they stand on, lit at the tip and shaded at the root, and gusts of wind roll across them.
 * Hidden under snow.
 */
export function GrassField({ layout, palette }: { layout: FarmLayout; palette: ScenePalette }) {
  const mesh = useRef<InstancedMesh>(null);
  const blades = useMemo(() => grassBlades(layout), [layout]);

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    // A slim blade in two segments, so it can curve in the wind instead of tipping over stiffly.
    g.setAttribute('position', new Float32BufferAttribute([-0.06, 0, 0, 0.06, 0, 0, -0.04, 0.55, 0, 0.04, 0.55, 0, 0, 1, 0], 3));
    g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    // Straight up, like the ground, so a field shades as one surface rather than as noise.
    g.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    return g;
  }, []);

  const material = useMemo(() => {
    const m = styledMaterial('#ffffff', 'grass', DoubleSide, (shader) => {
      shader.uniforms.uTime = m.userData.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            // Gusts travel across the meadow in one direction; a slower swell rides underneath.
            vec2 at = instanceMatrix[3].xz;
            float gust = sin( dot( at, vec2( 0.32, 0.22 ) ) - uTime * 1.9 ) + sin( dot( at, vec2( 0.11, 0.17 ) ) - uTime * 0.7 ) * 0.6;
            float bend = position.y * position.y * 0.22;
            transformed.x += gust * bend;
            transformed.z += gust * bend * 0.6;
          #endif`,
        );
    });
    m.userData.uTime = { value: 0 };
    return m;
  }, []);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const dummy = new Object3D();
    const ground = new Color(palette.grass);
    const tall = new Color(palette.blade);
    const colour = new Color();
    blades.forEach((b, i) => {
      dummy.position.set(b.x, 0, b.z);
      // Facing the fixed camera (45° yaw), give or take, so every blade shows its full width.
      dummy.rotation.set(0, Math.PI / 4 + (b.rot - Math.PI) * 0.12, 0);
      dummy.scale.set(0.9 + b.tint * 0.7, b.h, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      // Close to the ground colour, so turf reads as texture; taller blades drift towards the lighter green.
      m.setColorAt(i, colour.copy(ground).lerp(tall, 0.12 + b.tint * 0.2 + Math.max(0, b.h - 0.45) * 0.9));
    });
    m.count = blades.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [blades, palette.grass, palette.blade]);

  useFrame(({ clock }) => {
    const m = mesh.current?.material as MeshLambertMaterial | undefined;
    // Advancing a shader uniform every frame is the point of useFrame; this is not React state.
    // eslint-disable-next-line react-hooks/immutability
    if (m) m.userData.uTime.value = clock.elapsedTime;
  });

  if (palette.snow) return null;
  return <instancedMesh ref={mesh} args={[geometry, material, blades.length]} frustumCulled={false} />;
}
