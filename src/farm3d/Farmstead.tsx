import { useMemo } from 'react';
import { decorSpots, type FarmLayout, type Rect } from './layout';
import type { ScenePalette } from './palette';
import { Mat } from './Mat';

type P2 = [x: number, z: number];
const SNOW = '#ffffff';

function Tree({ at, foliage }: { at: P2; foliage: string }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.13, 0.2, 1, 6]} />
        <Mat color="#795548" />
      </mesh>
      <mesh castShadow position={[0, 1.5, 0]}>
        <icosahedronGeometry args={[0.85, 0]} />
        <Mat color={foliage} />
      </mesh>
      <mesh castShadow position={[0.4, 2.05, 0.15]}>
        <icosahedronGeometry args={[0.52, 0]} />
        <Mat color={foliage} />
      </mesh>
    </group>
  );
}

function House({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow receiveShadow position={[0, 1, 0]}>
        <boxGeometry args={[3.4, 2, 2.6]} />
        <Mat color="#f3e2c0" />
      </mesh>
      {/* hip roof: a four-sided pyramid stretched over the walls */}
      <mesh castShadow position={[0, 2.75, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.28, 1, 1]}>
        <coneGeometry args={[2.35, 1.6, 4]} />
        <Mat color={snow ? SNOW : '#d9483b'} />
      </mesh>
      <mesh castShadow position={[0.9, 3.1, -0.3]}>
        <boxGeometry args={[0.4, 0.9, 0.4]} />
        <Mat color="#a1887f" />
      </mesh>
      {/* door and windows face the camera */}
      <mesh position={[-0.6, 0.7, 1.31]}>
        <boxGeometry args={[0.7, 1.4, 0.06]} />
        <Mat color="#8d5a3b" />
      </mesh>
      <mesh position={[0.8, 1.2, 1.31]}>
        <boxGeometry args={[0.7, 0.6, 0.06]} />
        <Mat color="#8fd3f4" />
      </mesh>
      <mesh position={[1.71, 1.2, 0]}>
        <boxGeometry args={[0.06, 0.6, 0.9]} />
        <Mat color="#8fd3f4" />
      </mesh>
      <mesh receiveShadow position={[-0.6, 0.06, 1.7]}>
        <boxGeometry args={[1.1, 0.12, 0.7]} />
        <Mat color="#bcaaa4" />
      </mesh>
    </group>
  );
}

function Doghouse({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, 0.3, 0]}>
      <mesh castShadow position={[0, 0.4, 0]}>
        <boxGeometry args={[1, 0.8, 1.1]} />
        <Mat color="#e0b070" />
      </mesh>
      <mesh castShadow position={[0, 1.05, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.95, 0.6, 4]} />
        <Mat color={snow ? SNOW : '#c0392b'} />
      </mesh>
      <mesh position={[0, 0.32, 0.56]}>
        <boxGeometry args={[0.45, 0.6, 0.04]} />
        <Mat color="#3e2723" />
      </mesh>
      {/* bowl */}
      <mesh castShadow position={[0.9, 0.07, 0.7]}>
        <cylinderGeometry args={[0.2, 0.15, 0.14, 8]} />
        <Mat color="#90a4ae" />
      </mesh>
    </group>
  );
}

function Pond({ at, snow, foliage }: { at: P2; snow: boolean; foliage: string }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh receiveShadow position={[0, 0.015, 0]} scale={[1.15, 1, 0.85]}>
        <cylinderGeometry args={[2.9, 2.9, 0.03, 9]} />
        <Mat color={snow ? '#f4f1e6' : '#d9c9a0'} />
      </mesh>
      <mesh position={[0, 0.04, 0]} scale={[1.15, 1, 0.85]}>
        <cylinderGeometry args={[2.5, 2.5, 0.03, 9]} />
        <meshStandardMaterial color={snow ? '#dff1fa' : '#5cc4e8'} flatShading roughness={0.3} />
      </mesh>
      {[[2.6, 1.3, 0.45], [2.1, 1.9, 0.3], [-2.9, 0.9, 0.38]].map(([x, z, r], i) => (
        <mesh key={i} castShadow position={[x, r * 0.5, z]}>
          <icosahedronGeometry args={[r, 0]} />
          <Mat color="#9e9e9e" />
        </mesh>
      ))}
      {!snow && [[-2.3, -1.2], [-2.0, -1.5], [-2.55, -0.9], [1.9, -1.6]].map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 0.45, z]}>
          <coneGeometry args={[0.07, 0.9, 4]} />
          <Mat color={foliage} />
        </mesh>
      ))}
    </group>
  );
}

function Well({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.65, 0.7, 0.7, 8]} />
        <Mat color="#b0bec5" />
      </mesh>
      <mesh position={[0, 0.71, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.02, 8]} />
        <Mat color="#37474f" />
      </mesh>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} castShadow position={[x, 1, 0]}>
          <boxGeometry args={[0.1, 1.4, 0.1]} />
          <Mat color="#8d6748" />
        </mesh>
      ))}
      <mesh castShadow position={[0, 1.85, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1, 0.5, 4]} />
        <Mat color={snow ? SNOW : '#8d5a3b'} />
      </mesh>
      <mesh castShadow position={[0.95, 0.18, 0.5]}>
        <cylinderGeometry args={[0.2, 0.16, 0.36, 7]} />
        <Mat color="#a1774f" />
      </mesh>
    </group>
  );
}

function Scarecrow({ at }: { at: P2 }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, Math.PI / 4, 0]}>
      <mesh castShadow position={[0, 0.9, 0]}>
        <boxGeometry args={[0.09, 1.8, 0.09]} />
        <Mat color="#8d6748" />
      </mesh>
      <mesh castShadow position={[0, 1.25, 0]}>
        <boxGeometry args={[1.5, 0.09, 0.09]} />
        <Mat color="#8d6748" />
      </mesh>
      <mesh castShadow position={[0, 1.1, 0]}>
        <boxGeometry args={[0.6, 0.75, 0.3]} />
        <Mat color="#5c8fd6" />
      </mesh>
      <mesh castShadow position={[0, 1.75, 0]}>
        <icosahedronGeometry args={[0.27, 1]} />
        <Mat color="#f1d9a7" />
      </mesh>
      <mesh castShadow position={[0, 2.05, 0]}>
        <coneGeometry args={[0.42, 0.4, 7]} />
        <Mat color="#d4a53c" />
      </mesh>
    </group>
  );
}

const PETALS = ['#ff7043', '#ffd54f', '#f06292', '#ffffff', '#ba68c8'];

function Flowerbed({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow position={[0, 0.15, 0]}>
        <boxGeometry args={[2, 0.3, 0.8]} />
        <Mat color="#a1774f" />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <boxGeometry args={[1.8, 0.04, 0.6]} />
        <Mat color={snow ? SNOW : '#5a3d28'} />
      </mesh>
      {!snow && PETALS.map((c, i) => (
        <group key={c} position={[-0.72 + i * 0.36, 0.3, i % 2 ? 0.12 : -0.12]}>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.28, 4]} />
            <Mat color="#4caf50" />
          </mesh>
          <mesh castShadow position={[0, 0.32, 0]}>
            <icosahedronGeometry args={[0.12, 0]} />
            <Mat color={c} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Barrel({ at }: { at: P2 }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.36, 0.32, 0.8, 9]} />
        <Mat color="#a1774f" />
      </mesh>
      {[0.2, 0.6].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.37, 0.37, 0.06, 9]} />
          <Mat color="#5d4037" />
        </mesh>
      ))}
    </group>
  );
}

const inRect = (x: number, z: number, r: Rect, pad: number) =>
  Math.abs(x - r.cx) < r.w / 2 + pad && Math.abs(z - r.cz) < r.d / 2 + pad;

/** Small things strewn over the meadow. Seeded, so they stay put between renders. */
function scatterOver(layout: FarmLayout, keepOut: P2[]) {
  {
    let seed = 20261222;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const out: { x: number; z: number; kind: 'tuft' | 'flower' | 'stone'; size: number; tint: number }[] = [];
    const b = layout.bounds;
    for (let i = 0; i < 260 && out.length < 90; i++) {
      const x = b.cx + (rnd() - 0.5) * (b.w + 14);
      const z = b.cz + (rnd() - 0.5) * (b.d + 14);
      const roll = rnd();
      const size = 0.6 + rnd() * 0.8;
      const tint = Math.floor(rnd() * PETALS.length);
      if (inRect(x, z, layout.field, 0.7) || inRect(x, z, layout.pen, 0.7)) continue;
      if (keepOut.some(([kx, kz]) => Math.hypot(x - kx, z - kz) < 3.2)) continue;
      out.push({ x, z, size, tint, kind: roll < 0.6 ? 'tuft' : roll < 0.88 ? 'flower' : 'stone' });
    }
    return out;
  }
}

export function Farmstead({ layout, palette }: { layout: FarmLayout; palette: ScenePalette }) {
  const d = useMemo(() => decorSpots(layout), [layout]);
  const keepOut = useMemo<P2[]>(() => [d.house, d.doghouse, d.pond, d.well, d.scarecrow, d.flowerbed, d.barrel], [d]);
  const scatter = useMemo(() => scatterOver(layout, keepOut), [layout, keepOut]);
  const { field } = layout;
  const snow = palette.snow;

  // Stepping stones from the door to the back edge of the field.
  const doorX = d.house[0] - 0.6;
  const doorZ = d.house[1] + 2.3;
  const fieldEdgeZ = field.cz - field.d / 2 - 0.5;
  const steps = Math.max(1, Math.round((fieldEdgeZ - doorZ) / 0.75));

  return (
    <>
      {/* meadow: reaches past every edge of the screen */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[layout.bounds.cx, 0, layout.bounds.cz]}>
        <planeGeometry args={[400, 400]} />
        <Mat color={palette.grass} />
      </mesh>
      {/* tilled bed under the plots */}
      <mesh receiveShadow position={[field.cx, 0.02, field.cz]}>
        <boxGeometry args={[field.w + 0.5, 0.04, field.d + 0.5]} />
        <Mat color={snow ? '#b9aca0' : '#7b5a3c'} />
      </mesh>

      <House at={d.house} snow={snow} />
      <Doghouse at={d.doghouse} snow={snow} />
      <Pond at={d.pond} snow={snow} foliage={palette.foliage} />
      <Well at={d.well} snow={snow} />
      <Scarecrow at={d.scarecrow} />
      <Flowerbed at={d.flowerbed} snow={snow} />
      <Barrel at={d.barrel} />
      {d.trees.map((t, i) => <Tree key={i} at={t} foliage={palette.foliage} />)}

      {Array.from({ length: steps }, (_, i) => (
        <mesh key={i} receiveShadow position={[doorX + (i % 2 ? 0.18 : -0.18), 0.02, doorZ + i * 0.75]}>
          <cylinderGeometry args={[0.3, 0.3, 0.04, 6]} />
          <Mat color={snow ? '#e8e8e8' : '#cfc7b8'} />
        </mesh>
      ))}

      {scatter.map((s, i) => {
        if (s.kind === 'stone') {
          return (
            <mesh key={i} castShadow position={[s.x, 0.08 * s.size, s.z]} scale={[s.size, s.size * 0.6, s.size]}>
              <icosahedronGeometry args={[0.2, 0]} />
              <Mat color="#a7a7a7" />
            </mesh>
          );
        }
        if (snow) return null;
        if (s.kind === 'flower') {
          return (
            <mesh key={i} position={[s.x, 0.12, s.z]}>
              <icosahedronGeometry args={[0.09, 0]} />
              <Mat color={PETALS[s.tint]} />
            </mesh>
          );
        }
        return (
          <mesh key={i} position={[s.x, 0.11 * s.size, s.z]} scale={s.size}>
            <coneGeometry args={[0.12, 0.24, 4]} />
            <Mat color={palette.foliage} />
          </mesh>
        );
      })}
    </>
  );
}
