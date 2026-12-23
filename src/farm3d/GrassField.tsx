import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Object3D, type InstancedMesh, type MeshLambertMaterial } from 'three';
import { grassBlades } from './grass';
import { groundHeight } from './groundShape';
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
  // The owner chose separate tufts over three other looks. ?grass=lawn|dense|none still shows the others.
  const style = useMemo(() => new URLSearchParams(window.location.search).get('grass') ?? 'tufts', []);
  const blades = useMemo(
    () => (style === 'none' ? [] : grassBlades(layout, style === 'dense' || style === 'lawn' ? style : 'tufts')),
    [layout, style],
  );

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([-0.085, 0, 0, 0.085, 0, 0, 0, 1, 0], 3));
    // Straight up, like the ground, so a field shades as one surface rather than as noise.
    g.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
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
    const tall = new Color(style === 'tufts' ? palette.foliage : palette.blade);
    const width = style === 'dense' ? 0.6 : style === 'tufts' ? 0.85 : 1;
    const colour = new Color();
    blades.forEach((b, i) => {
      dummy.position.set(b.x, groundHeight(b.x, b.z, layout.bounds), b.z);
      // Facing the fixed camera (45° yaw), give or take, so every blade shows its full width.
      dummy.rotation.set(0, Math.PI / 4 + (b.rot - Math.PI) * 0.12, 0);
      dummy.scale.set((0.8 + b.tint * 0.6) * width, b.h, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      // Short turf is nearly the colour of the lawn it grows from; only tall grass stands out.
      const mix = style === 'dense' ? 0.04 + b.tint * 0.1 : style === 'tufts' ? 0.45 + b.tint * 0.3 : 0.08 + b.tint * 0.15 + Math.max(0, b.h - 0.35) * 0.7;
      m.setColorAt(i, colour.copy(ground).lerp(tall, mix));
    });
    m.count = blades.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [blades, style, layout, palette.grass, palette.blade, palette.foliage]);

  useFrame(({ clock }) => {
    const m = mesh.current?.material as MeshLambertMaterial | undefined;
    // Advancing a shader uniform every frame is the point of useFrame; this is not React state.
    // eslint-disable-next-line react-hooks/immutability
    if (m) m.userData.uTime.value = clock.elapsedTime;
  });

  if (palette.snow || blades.length === 0) return null;
  return <instancedMesh ref={mesh} args={[geometry, material, blades.length]} frustumCulled={false} />;
}
