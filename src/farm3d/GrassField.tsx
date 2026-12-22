import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, ConeGeometry, MeshToonMaterial, Object3D, type InstancedMesh } from 'three';
import { grassBlades } from './grass';
import type { FarmLayout } from './layout';
import type { ScenePalette } from './palette';
import { toonGradient } from './toon';

/** Thousands of blades in one draw call, swaying in the wind. Hidden under snow. */
export function GrassField({ layout, palette }: { layout: FarmLayout; palette: ScenePalette }) {
  const mesh = useRef<InstancedMesh>(null);
  const blades = useMemo(() => grassBlades(layout), [layout]);

  const geometry = useMemo(() => {
    const g = new ConeGeometry(0.17, 1, 3, 1, true);
    g.translate(0, 0.5, 0); // base at the ground, so height doubles as the sway weight
    return g;
  }, []);

  const material = useMemo(() => {
    const m = new MeshToonMaterial({ color: '#ffffff', gradientMap: toonGradient });
    m.userData.uTime = { value: 0 };
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = m.userData.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float phase = instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.45;
            float bend = position.y * position.y * 0.16;
            transformed.x += sin(uTime * 1.7 + phase) * bend;
            transformed.z += cos(uTime * 1.3 + phase * 1.3) * bend * 0.6;
          #endif`,
        );
    };
    return m;
  }, []);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const dummy = new Object3D();
    const base = new Color(palette.blade);
    const other = new Color(palette.foliage2);
    const colour = new Color();
    blades.forEach((b, i) => {
      dummy.position.set(b.x, 0, b.z);
      dummy.rotation.set(0, b.rot, 0);
      dummy.scale.set(1, b.h, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, colour.copy(base).lerp(other, b.tint * 0.45));
    });
    m.count = blades.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [blades, palette.blade, palette.foliage2]);

  useFrame(({ clock }) => {
    const m = mesh.current?.material as MeshToonMaterial | undefined;
    // Advancing a shader uniform every frame is the point of useFrame; this is not React state.
    // eslint-disable-next-line react-hooks/immutability
    if (m) m.userData.uTime.value = clock.elapsedTime;
  });

  if (palette.snow) return null;
  return <instancedMesh ref={mesh} args={[geometry, material, blades.length]} frustumCulled={false} />;
}
