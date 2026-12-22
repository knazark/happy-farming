import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Object3D, type InstancedMesh } from 'three';
import type { WeatherType } from '../types';
import type { FarmLayout } from './layout';

type Fall = { count: number; speed: number; top: number; slant: number; size: [number, number, number]; color: string; opacity: number; sway: number };

/** What falls from the sky in each weather. Streaks for rain, soft flakes for snow. */
const FALLS: Partial<Record<WeatherType, Fall>> = {
  rainy: { count: 520, speed: 17, top: 13, slant: 0.16, size: [0.035, 0.75, 0.035], color: '#d7ecff', opacity: 0.6, sway: 0 },
  stormy: { count: 900, speed: 24, top: 13, slant: 0.34, size: [0.04, 1.05, 0.04], color: '#c9dcf2', opacity: 0.65, sway: 0 },
  snowy: { count: 420, speed: 1.6, top: 10, slant: 0.05, size: [0.11, 0.11, 0.11], color: '#ffffff', opacity: 0.95, sway: 0.5 },
};

const dummy = new Object3D();

/** Rain, a storm's driving rain, or snow over the whole farm. Nothing in fair weather. */
export function Weather3D({ layout, weather }: { layout: FarmLayout; weather: WeatherType }) {
  const fall = FALLS[weather];
  const mesh = useRef<InstancedMesh>(null);
  // Where each drop is across the farm, and how far along its fall it started.
  const drops = useMemo(() => {
    if (!fall) return [];
    const b = layout.bounds;
    let seed = 9173;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: fall.count }, () => ({
      x: b.cx + (rnd() - 0.5) * (b.w + 16),
      z: b.cz + (rnd() - 0.5) * (b.d + 16),
      offset: rnd(),
      pace: 0.8 + rnd() * 0.4,
    }));
  }, [fall, layout]);

  useEffect(() => {
    if (mesh.current) mesh.current.count = drops.length;
  }, [drops]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m || !fall) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      // 1 at the top, 0 on the ground, round and round
      const life = 1 - (((t * fall.speed * d.pace) / fall.top + d.offset) % 1);
      const y = life * fall.top;
      const drift = fall.sway ? Math.sin(t * 0.9 + i) * fall.sway : 0;
      dummy.position.set(d.x + (fall.top - y) * fall.slant + drift, y, d.z + (fall.sway ? Math.cos(t * 0.7 + i * 1.3) * fall.sway : 0));
      dummy.rotation.set(0, 0, fall.slant);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  if (!fall) return null;
  return (
    <instancedMesh key={weather} ref={mesh} args={[undefined, undefined, fall.count]} frustumCulled={false} renderOrder={5}>
      {fall.sway ? <icosahedronGeometry args={[fall.size[0], 0]} /> : <boxGeometry args={fall.size} />}
      <meshBasicMaterial color={fall.color} transparent opacity={fall.opacity} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}
