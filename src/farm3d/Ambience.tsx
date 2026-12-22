import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, DoubleSide, Object3D, type Group, type InstancedMesh, type Mesh, type MeshBasicMaterial } from 'three';
import type { Season } from '../types';
import { seeded } from './grass';
import { HOT_FIREFLY } from './glow';
import { decorSpots, type FarmLayout } from './layout';

const COUNT = 110;
const CEILING = 9;

type Drift = { colors: string[]; fall: number; sway: number; spin: number; size: number; glow?: boolean };

// What hangs in the air: petals, butterflies, falling leaves, snow; fireflies after dark.
const BY_SEASON: Record<Season, Drift> = {
  spring: { colors: ['#ffd1e3', '#ffffff', '#f8a9c7'], fall: 0.5, sway: 0.9, spin: 1.5, size: 0.11 },
  summer: { colors: ['#fff59d', '#ffffff', '#ffcc80'], fall: 0.0, sway: 1.6, spin: 6, size: 0.1 },
  autumn: { colors: ['#e0341f', '#f2b21d', '#f08a24'], fall: 0.8, sway: 1.2, spin: 2.2, size: 0.15 },
  winter: { colors: ['#ffffff'], fall: 1.1, sway: 0.5, spin: 0.6, size: 0.07 },
};
const FIREFLIES: Drift = { colors: ['#fff59d', '#d4ff7a'], fall: 0, sway: 1.3, spin: 0, size: 0.07, glow: true };

function Particles({ layout, drift }: { layout: FarmLayout; drift: Drift }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const seeds = useMemo(() => {
    const rnd = seeded(4242);
    const b = layout.bounds;
    return Array.from({ length: COUNT }, () => ({
      x: b.cx + (rnd() - 0.5) * (b.w + 10),
      z: b.cz + (rnd() - 0.5) * (b.d + 10),
      y: rnd() * CEILING,
      phase: rnd() * Math.PI * 2,
      speed: 0.6 + rnd() * 0.8,
    }));
  }, [layout]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime;
    seeds.forEach((p, i) => {
      // Stateless motion: where each one is depends only on the time, so nothing drifts or leaks.
      const fallen = drift.fall > 0 ? (p.y - t * drift.fall * p.speed) % CEILING : 0;
      const y = drift.fall > 0 ? (fallen + CEILING) % CEILING : 0.6 + (p.y % 2.2) + Math.sin(t * 0.8 + p.phase) * 0.4;
      dummy.position.set(
        p.x + Math.sin(t * 0.5 * p.speed + p.phase) * drift.sway,
        y,
        p.z + Math.cos(t * 0.4 * p.speed + p.phase * 1.7) * drift.sway,
      );
      dummy.rotation.set(t * drift.spin * 0.5 + p.phase, t * drift.spin * p.speed, p.phase);
      // Butterflies flap, fireflies pulse, the rest keep their size.
      const beat = drift.glow ? 0.6 + Math.sin(t * 3 + p.phase) * 0.4 : drift.fall === 0 ? 0.55 + Math.abs(Math.sin(t * 9 + p.phase)) * 0.45 : 1;
      dummy.scale.set(beat, 1, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  // One colour per system keeps this to a single cheap draw call; variety comes from three systems' worth of seasons.
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <planeGeometry args={[drift.size, drift.size]} />
      <meshBasicMaterial
        color={drift.glow ? HOT_FIREFLY : drift.colors[0]}
        side={DoubleSide}
        toneMapped={false}
        transparent={!!drift.glow}
        blending={drift.glow ? AdditiveBlending : undefined}
        depthWrite={!drift.glow}
      />
    </instancedMesh>
  );
}

/** Smoke curling out of the khata's chimney. */
function Smoke({ at }: { at: [number, number, number] }) {
  const puffs = useRef<(Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    puffs.current.forEach((p, i) => {
      if (!p) return;
      const life = (t * 0.22 + i / 5) % 1;
      p.position.set(Math.sin(life * 5 + i) * 0.25 + life * 0.7, life * 2.6, Math.cos(life * 4 + i) * 0.15);
      p.scale.setScalar(0.16 + life * 0.42);
      (p.material as MeshBasicMaterial).opacity = (1 - life) * 0.55;
    });
  });
  return (
    <group position={at}>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} ref={(el) => { puffs.current[i] = el; }}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Rings spreading over the pond. */
function Ripples({ at }: { at: [number, number] }) {
  const rings = useRef<(Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    rings.current.forEach((r, i) => {
      if (!r) return;
      const life = (t * 0.28 + i / 3) % 1;
      r.scale.setScalar(0.2 + life * 1.5);
      (r.material as MeshBasicMaterial).opacity = (1 - life) * 0.5;
    });
  });
  return (
    <group position={[at[0] - 0.6, 0.07, at[1] - 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
      {Array.from({ length: 3 }, (_, i) => (
        <mesh key={i} ref={(el) => { rings.current[i] = el; }}>
          <ringGeometry args={[0.86, 1, 20]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

const BIRDS = [[0, 0, 0], [-0.9, 0.15, 0.7], [0.9, -0.1, 0.8], [-1.8, 0.3, 1.5], [1.9, 0.2, 1.6]];

/** A small flock crossing the farm now and then, with its shadows running along the ground. */
function Birds({ layout }: { layout: FarmLayout }) {
  const flock = useRef<Group>(null);
  const shadows = useRef<Group>(null);
  const wings = useRef<(Group | null)[]>([]);
  const b = layout.bounds;
  const span = Math.max(b.w, b.d) + 24;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // One pass every 26 s, on a slightly different line each time.
    const pass = Math.floor(t / 26);
    const along = ((t % 26) / 13) * span - span / 2 - 6;
    const tilt = (pass % 3) * 0.5 - 0.4;
    const x = b.cx + along * Math.cos(tilt) - 3;
    const z = b.cz + along * Math.sin(tilt) + ((pass * 7) % 9) - 4;
    const yaw = Math.atan2(Math.cos(tilt), Math.sin(tilt));
    if (flock.current) {
      flock.current.position.set(x, 7.5 + Math.sin(t * 0.7) * 0.4, z);
      flock.current.rotation.y = yaw;
    }
    if (shadows.current) {
      shadows.current.position.set(x - 2.2, 0.06, z - 3.4);
      shadows.current.rotation.y = yaw;
    }
    wings.current.forEach((w, i) => {
      if (w) w.rotation.z = Math.sin(t * 9 + i) * 0.75 * (i % 2 ? 1 : -1);
    });
  });
  return (
    <>
      <group ref={flock}>
        {BIRDS.map(([bx, by, bz], i) => (
          <group key={i} position={[bx, by, -bz]}>
            <mesh>
              <coneGeometry args={[0.07, 0.36, 4]} />
              <meshBasicMaterial color="#2b2a3a" toneMapped={false} />
            </mesh>
            {[0, 1].map((side) => (
              <group key={side} ref={(el) => { wings.current[i * 2 + side] = el; }}>
                <mesh position={[side ? 0.2 : -0.2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.4, 0.16]} />
                  <meshBasicMaterial color="#2b2a3a" side={DoubleSide} toneMapped={false} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>
      <group ref={shadows}>
        {BIRDS.map(([bx, , bz], i) => (
          <mesh key={i} position={[bx, 0, -bz]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.22, 8]} />
            <meshBasicMaterial color="#1b1440" transparent opacity={0.28} depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** Bees working the flowers. */
function Bees({ around }: { around: [number, number][] }) {
  const bees = useRef<(Mesh | null)[]>([]);
  const perSpot = 3;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    bees.current.forEach((bee, i) => {
      if (!bee) return;
      const [cx, cz] = around[Math.floor(i / perSpot) % around.length];
      const k = i * 1.7;
      bee.position.set(
        cx + Math.sin(t * 1.3 + k) * 0.7 + Math.sin(t * 5.1 + k) * 0.08,
        0.9 + Math.sin(t * 2.1 + k) * 0.35 + Math.sin(t * 7 + k) * 0.05,
        cz + Math.cos(t * 1.1 + k * 1.3) * 0.6,
      );
    });
  });
  return (
    <>
      {Array.from({ length: around.length * perSpot }, (_, i) => (
        <mesh key={i} ref={(el) => { bees.current[i] = el; }}>
          <icosahedronGeometry args={[0.045, 0]} />
          <meshBasicMaterial color="#ffc107" toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

/** Every so often a fish jumps in the pond. */
function Fish({ at }: { at: [number, number] }) {
  const fish = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const f = fish.current;
    if (!f) return;
    const t = clock.elapsedTime;
    const life = (t % 9) / 0.9; // a 0.9 s jump every 9 s
    f.visible = life < 1;
    if (!f.visible) return;
    const hop = Math.floor(t / 9);
    const ox = ((hop * 5) % 7) / 7 - 0.5;
    f.position.set(at[0] + ox * 2.4 + life * 0.7, Math.sin(life * Math.PI) * 0.75, at[1] + ((hop * 3) % 5) / 5 - 0.5);
    f.rotation.z = Math.PI / 2 - life * Math.PI;
  });
  return (
    <mesh ref={fish} scale={[1, 1, 0.45]}>
      <coneGeometry args={[0.09, 0.36, 5]} />
      <meshBasicMaterial color="#ffb38a" toneMapped={false} />
    </mesh>
  );
}

/** Everything that moves on its own: the air, the chimney, the water. */
export function Ambience({ layout, season, night }: { layout: FarmLayout; season: Season; night: boolean }) {
  const d = useMemo(() => decorSpots(layout), [layout]);
  const drift = night && season !== 'winter' ? FIREFLIES : BY_SEASON[season];
  return (
    <>
      <Particles key={`${season}-${night}`} layout={layout} drift={drift} />
      <Smoke at={[d.house[0] + 1.0, 3.75, d.house[1] - 0.4]} />
      {season !== 'winter' && <Ripples at={d.pond} />}
      {season !== 'winter' && <Fish at={d.pond} />}
      {!night && <Birds layout={layout} />}
      {!night && (season === 'spring' || season === 'summer') && (
        <Bees around={[d.flowerbed, [d.house[0] + 2.8, d.house[1] + 0.4], d.kalyna]} />
      )}
    </>
  );
}
