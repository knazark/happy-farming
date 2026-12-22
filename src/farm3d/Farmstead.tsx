import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Group } from 'three';
import { haloTexture } from './glow';
import { decorSpots, type FarmLayout, type Rect } from './layout';
import type { ScenePalette } from './palette';
import type { Season } from '../types';
import { Mat } from './Mat';
import { Crown } from './Crown';

type P2 = [x: number, z: number];
const SNOW = '#ffffff';

function Tree({ at, colors, fruit, seed }: { at: P2; colors: [string, string]; fruit?: string; seed: number }) {
  const top = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!top.current) return;
    const t = clock.elapsedTime;
    top.current.rotation.z = Math.sin(t * 0.9 + seed) * 0.035;
    top.current.rotation.x = Math.cos(t * 0.7 + seed * 2) * 0.025;
  });
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.13, 0.22, 1.2, 6]} />
        <Mat color="#5d4037" />
      </mesh>
      <group ref={top}>
        <group position={[0, 1.75, 0]}>
          <Crown radius={1.0} colors={colors} seed={seed} />
        </group>
        <group position={[0.55, 2.45, 0.2]}>
          <Crown radius={0.6} colors={colors} seed={seed + 100} leaves={70} />
        </group>
      </group>
      {fruit && [[0.7, 1.5, 0.75], [-0.6, 1.9, 0.75], [0.1, 2.4, 0.9], [0.95, 2.3, 0.45], [-0.25, 1.3, 0.95]].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[0.11, 0]} />
          <Mat color={fruit} />
        </mesh>
      ))}
    </group>
  );
}

const THATCH = '#d8b15a';
const THATCH_DARK = '#c29a45';
const WHITEWASH = '#fbf7ee';
const BLUE = '#3b78c4';
const CLAY = '#c9713c';

/** Sways whatever it holds from its base, each one on its own beat. */
function Swaying({ at, amount = 0.06, children }: { at: [number, number, number]; amount?: number; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const phase = at[0] * 0.9 + at[2] * 0.6;
    ref.current.rotation.z = (Math.sin(t * 1.5 + phase) + Math.sin(t * 0.6 + phase * 2) * 0.6) * amount;
    ref.current.rotation.x = Math.cos(t * 1.1 + phase) * amount * 0.6;
  });
  return <group ref={ref} position={at}>{children}</group>;
}

function Sunflower({ x, z, h = 1.5 }: { x: number; z: number; h?: number }) {
  return (
    <Swaying at={[x, 0, z]}>
      <mesh castShadow position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.045, h, 5]} />
        <Mat color="#4a9a3a" />
      </mesh>
      <mesh castShadow position={[0.12, h * 0.45, 0]} rotation={[0, 0, -0.9]}>
        <coneGeometry args={[0.1, 0.3, 4]} />
        <Mat color="#4a9a3a" />
      </mesh>
      {/* head tilted towards the camera */}
      <group position={[0, h, 0.05]} rotation={[Math.PI / 2 - 0.5, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.05, 9]} />
          <Mat color="#fbc02d" />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.05, 8]} />
          <Mat color="#5d4037" />
        </mesh>
      </group>
    </Swaying>
  );
}

/** Hollyhock: a tall stem studded with blossoms, the flower under every khata window. */
function Malva({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <Swaying at={[x, 0, z]} amount={0.08}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.2, 4]} />
        <Mat color="#4a9a3a" />
      </mesh>
      {[0.45, 0.7, 0.95, 1.18].map((y, i) => (
        <mesh key={y} castShadow position={[i % 2 ? 0.07 : -0.07, y, 0.04]}>
          <icosahedronGeometry args={[0.11 - i * 0.012, 0]} />
          <Mat color={color} />
        </mesh>
      ))}
    </Swaying>
  );
}

function Stork() {
  const neck = useRef<Group>(null);
  const body = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // Looks around, and every so often clatters its bill at the sky.
    const clatter = Math.max(0, Math.sin(t * 0.23)) > 0.97 ? Math.sin(t * 22) * 0.25 - 0.5 : 0;
    if (neck.current) {
      neck.current.rotation.y = Math.sin(t * 0.45) * 0.7;
      neck.current.rotation.x = clatter + Math.sin(t * 0.9) * 0.05;
    }
    if (body.current) body.current.position.y = Math.sin(t * 1.6) * 0.015;
  });
  return (
    <group ref={body}>
      {/* nest */}
      <mesh castShadow position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.5, 0.38, 0.16, 8]} />
        <Mat color="#7a5a3a" />
      </mesh>
      {[-0.07, 0.07].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.55, 4]} />
          <Mat color="#e53935" />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0.82, -0.02]} scale={[0.7, 0.75, 1.25]}>
        <icosahedronGeometry args={[0.24, 1]} />
        <Mat color="#ffffff" />
      </mesh>
      <mesh castShadow position={[0, 0.84, -0.32]} scale={[0.6, 0.5, 1]}>
        <icosahedronGeometry args={[0.16, 0]} />
        <Mat color="#212121" />
      </mesh>
      <group ref={neck} position={[0, 0.9, 0.1]}>
        <mesh castShadow position={[0, 0.22, 0.1]} rotation={[0.35, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.06, 0.5, 5]} />
          <Mat color="#ffffff" />
        </mesh>
        <mesh castShadow position={[0, 0.48, 0.2]}>
          <icosahedronGeometry args={[0.09, 0]} />
          <Mat color="#ffffff" />
        </mesh>
        <mesh position={[0, 0.46, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.03, 0.32, 4]} />
          <Mat color="#e53935" />
        </mesh>
      </group>
    </group>
  );
}

/** A whitewashed khata under a thatched hip roof, with blue shutters and a clay-coloured plinth. */
function House({ at, snow, season }: { at: P2; snow: boolean; season: Season }) {
  const roof = snow ? SNOW : THATCH;
  return (
    <group position={[at[0], 0, at[1]]}>
      {/* pryzba: the clay bench around the base */}
      <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
        <boxGeometry args={[3.7, 0.36, 2.9]} />
        <Mat color={CLAY} />
      </mesh>
      {/* walls take no cast shadow: under deep eaves they would lose the whitewash that makes a khata */}
      <mesh castShadow position={[0, 1.05, 0]}>
        <boxGeometry args={[3.4, 1.7, 2.6]} />
        <Mat color={WHITEWASH} />
      </mesh>
      {/* thatch: a tall hip roof with deep eaves, in two tiers */}
      <mesh castShadow position={[0, 2.2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.3, 1, 1]}>
        <cylinderGeometry args={[1.5, 2.75, 0.7, 4]} />
        <Mat color={snow ? SNOW : THATCH_DARK} />
      </mesh>
      <mesh castShadow position={[0, 3.2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.3, 1, 1]}>
        <coneGeometry args={[1.62, 1.5, 4]} />
        <Mat color={roof} />
      </mesh>
      <mesh castShadow position={[1.0, 3.1, -0.4]}>
        <boxGeometry args={[0.4, 1.1, 0.4]} />
        <Mat color={WHITEWASH} />
      </mesh>
      <group position={[-1.1, 3.55, 0.1]}>
        <Stork />
      </group>

      {/* door and windows face the camera, trimmed in blue */}
      <mesh position={[-0.7, 0.95, 1.31]}>
        <boxGeometry args={[0.72, 1.3, 0.06]} />
        <Mat color={BLUE} />
      </mesh>
      {[[0.75, 1.31, 0], [1.71, 0, Math.PI / 2]].map(([px, pz, rot], i) => (
        <group key={i} position={[i === 0 ? px : 1.71, 1.2, i === 0 ? pz : 0]} rotation={[0, rot, 0]}>
          <mesh>
            <boxGeometry args={[0.78, 0.7, 0.05]} />
            <Mat color={BLUE} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.56, 0.48, 0.05]} />
            <Mat color="#cfe8f7" />
          </mesh>
          {/* embroidered-looking band under the window */}
          <mesh position={[0, -0.47, 0.01]}>
            <boxGeometry args={[0.78, 0.07, 0.04]} />
            <Mat color="#c62828" />
          </mesh>
        </group>
      ))}

      {!snow && (
        <>
          <Malva x={0.25} z={1.6} color="#e91e63" />
          <Malva x={1.3} z={1.62} color="#f8bbd0" />
          <Malva x={1.62} z={1.55} color="#d81b60" />
          {season !== 'spring' && [2.3, 2.85, 3.4].map((x, i) => (
            <Sunflower key={x} x={x} z={0.9 - i * 0.5} h={1.45 + (i % 2) * 0.25} />
          ))}
        </>
      )}
    </group>
  );
}

function Doghouse({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, 0.3, 0]}>
      <mesh castShadow position={[0, 0.4, 0]}>
        <boxGeometry args={[1, 0.8, 1.1]} />
        <Mat color={WHITEWASH} />
      </mesh>
      <mesh castShadow position={[0, 1.08, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1, 0.7, 4]} />
        <Mat color={snow ? SNOW : THATCH} />
      </mesh>
      <mesh position={[0, 0.32, 0.56]}>
        <boxGeometry args={[0.45, 0.6, 0.04]} />
        <Mat color="#3e2723" />
      </mesh>
      {/* bowl */}
      <mesh castShadow position={[0.9, 0.07, 0.7]}>
        <cylinderGeometry args={[0.2, 0.15, 0.14, 8]} />
        <Mat color={CLAY} />
      </mesh>
    </group>
  );
}

function Pond({ at, snow, foliage, water }: { at: P2; snow: boolean; foliage: string; water: string }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh receiveShadow position={[0, 0.015, 0]} scale={[1.15, 1, 0.85]}>
        <cylinderGeometry args={[2.9, 2.9, 0.03, 9]} />
        <Mat color={snow ? '#f4f1e6' : '#d9c9a0'} />
      </mesh>
      <mesh position={[0, 0.04, 0]} scale={[1.15, 1, 0.85]}>
        <cylinderGeometry args={[2.5, 2.5, 0.03, 9]} />
        <Mat color={water} />
      </mesh>
      {/* foam line where water meets the bank, and a lighter shallow patch */}
      <mesh position={[0, 0.03, 0]} scale={[1.15, 1, 0.85]}>
        <cylinderGeometry args={[2.62, 2.62, 0.03, 9]} />
        <meshBasicMaterial color="#f4fffb" toneMapped={false} />
      </mesh>
      {!snow && (
        <mesh position={[0.5, 0.05, 0.25]} scale={[1.15, 1, 0.85]}>
          <cylinderGeometry args={[1.3, 1.3, 0.03, 7]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.14} toneMapped={false} />
        </mesh>
      )}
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

/** Krynytsia-zhuravel: a log well with a tall counterweighted sweep. */
function Well({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow position={[0, 0.35, 0]}>
        <boxGeometry args={[1.1, 0.7, 1.1]} />
        <Mat color="#a1774f" />
      </mesh>
      <mesh position={[0, 0.71, 0]}>
        <boxGeometry args={[0.8, 0.02, 0.8]} />
        <Mat color="#263238" />
      </mesh>
      {snow && (
        <mesh position={[0, 0.74, 0.46]}>
          <boxGeometry args={[1.1, 0.06, 0.18]} />
          <Mat color={SNOW} />
        </mesh>
      )}
      {/* forked post */}
      <mesh castShadow position={[-1.0, 1.25, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 2.5, 5]} />
        <Mat color="#8d6748" />
      </mesh>
      {/* the sweep: long arm over the well, short weighted end behind */}
      <group position={[-1.0, 2.5, 0]} rotation={[0, 0, -0.42]}>
        <mesh castShadow position={[0.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.06, 3.1, 5]} />
          <Mat color="#8d6748" />
        </mesh>
        <mesh castShadow position={[-1.1, 0, 0]}>
          <boxGeometry args={[0.3, 0.26, 0.26]} />
          <Mat color="#6d4c41" />
        </mesh>
      </group>
      {/* rope and bucket */}
      <mesh position={[0.72, 1.45, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.95, 3]} />
        <Mat color="#5d4037" />
      </mesh>
      <mesh castShadow position={[0.72, 0.92, 0]}>
        <cylinderGeometry args={[0.17, 0.13, 0.26, 7]} />
        <Mat color="#a1774f" />
      </mesh>
    </group>
  );
}

/** Scarecrow in a vyshyvanka and a straw bryl. */
function Scarecrow({ at }: { at: P2 }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, Math.PI / 4, 0]}>
      <mesh castShadow position={[0, 0.9, 0]}>
        <boxGeometry args={[0.09, 1.8, 0.09]} />
        <Mat color="#8d6748" />
      </mesh>
      <mesh castShadow position={[0, 1.25, 0]}>
        <boxGeometry args={[1.5, 0.16, 0.16]} />
        <Mat color={WHITEWASH} />
      </mesh>
      {[-0.68, 0.68].map((x) => (
        <mesh key={x} position={[x, 1.25, 0]}>
          <boxGeometry args={[0.1, 0.18, 0.18]} />
          <Mat color="#c62828" />
        </mesh>
      ))}
      <mesh castShadow position={[0, 1.1, 0]}>
        <boxGeometry args={[0.6, 0.75, 0.3]} />
        <Mat color={WHITEWASH} />
      </mesh>
      {/* embroidery down the chest and a red sash */}
      <mesh position={[0, 1.22, 0.155]}>
        <boxGeometry args={[0.12, 0.5, 0.02]} />
        <Mat color="#c62828" />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[0.64, 0.1, 0.34]} />
        <Mat color="#c62828" />
      </mesh>
      <mesh castShadow position={[0, 1.75, 0]}>
        <icosahedronGeometry args={[0.27, 1]} />
        <Mat color="#f1d9a7" />
      </mesh>
      <mesh castShadow position={[0, 1.95, 0]}>
        <cylinderGeometry args={[0.52, 0.52, 0.04, 10]} />
        <Mat color={THATCH} />
      </mesh>
      <mesh castShadow position={[0, 2.06, 0]}>
        <cylinderGeometry args={[0.22, 0.26, 0.2, 8]} />
        <Mat color={THATCH} />
      </mesh>
    </group>
  );
}

function Haystack({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.85, 1.05, 1.1, 8]} />
        <Mat color={THATCH_DARK} />
      </mesh>
      <mesh castShadow position={[0, 1.6, 0]}>
        <coneGeometry args={[0.95, 1.1, 8]} />
        <Mat color={snow ? SNOW : THATCH} />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 4]} />
        <Mat color="#6d4c41" />
      </mesh>
    </group>
  );
}

/** Kalyna: a viburnum bush with clusters of red berries (they stay on through winter). */
function Kalyna({ at, foliage, season }: { at: P2; foliage: string; season: Season }) {
  const berries = season === 'autumn' || season === 'winter' || season === 'summer';
  return (
    <group position={[at[0], 0, at[1]]}>
      {[[0, 0.55, 0, 0.6], [0.4, 0.45, 0.2, 0.42], [-0.35, 0.42, -0.15, 0.4]].map(([x, y, z, r], i) => (
        <mesh key={i} castShadow position={[x, y, z]}>
          <icosahedronGeometry args={[r, 0]} />
          <Mat color={foliage} />
        </mesh>
      ))}
      {season === 'spring' && [[0.15, 1.0, 0.3], [-0.3, 0.8, 0.25], [0.5, 0.75, 0.35]].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[0.11, 0]} />
          <Mat color="#ffffff" />
        </mesh>
      ))}
      {berries && [[0.15, 1.0, 0.3], [-0.3, 0.8, 0.25], [0.5, 0.75, 0.35], [0.05, 0.6, 0.55], [-0.5, 0.55, 0.1]].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[0.1, 0]} />
          <Mat color="#d50000" />
        </mesh>
      ))}
    </group>
  );
}

// Chornobryvtsi (marigolds) first: the orange and yellow of every village flowerbed.
/** A yard lantern: plain by day, a warm pool of light at night. */
function Lantern({ at, night }: { at: P2; night: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh castShadow position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 1.7, 5]} />
        <Mat color="#37474f" />
      </mesh>
      <mesh position={[0, 1.85, 0]}>
        <boxGeometry args={[0.3, 0.36, 0.3]} />
        {night ? <meshBasicMaterial color="#ffc04d" toneMapped={false} /> : <Mat color="#f5e6b8" />}
      </mesh>
      <mesh castShadow position={[0, 2.1, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.3, 0.2, 4]} />
        <Mat color="#37474f" />
      </mesh>
      {night && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7, 7]} />
          <meshBasicMaterial map={haloTexture()} color="#ffb347" transparent opacity={0.55} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

const PETALS = ['#ff6f00', '#ffc107', '#ff8f00', '#ffeb3b', '#e65100'];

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

export function Farmstead({ layout, palette, season, night }: { layout: FarmLayout; palette: ScenePalette; season: Season; night: boolean }) {
  const d = useMemo(() => decorSpots(layout), [layout]);
  const keepOut = useMemo<P2[]>(() => [d.house, d.doghouse, d.pond, d.well, d.scarecrow, d.flowerbed, d.barrel, d.haystack, d.kalyna], [d]);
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

      <House at={d.house} snow={snow} season={season} />
      <Doghouse at={d.doghouse} snow={snow} />
      <Pond at={d.pond} snow={snow} foliage={palette.foliage} water={palette.water} />
      <Well at={d.well} snow={snow} />
      <Scarecrow at={d.scarecrow} />
      <Flowerbed at={d.flowerbed} snow={snow} />
      <Barrel at={d.barrel} />
      <Haystack at={d.haystack} snow={snow} />
      <Lantern at={[d.house[0] - 2.6, d.house[1] + 2.1]} night={night} />
      <Lantern at={[layout.pen.cx - layout.pen.w / 2 - 0.5, layout.pen.cz - layout.pen.d / 2 - 0.5]} night={night} />
      <Kalyna at={d.kalyna} foliage={palette.foliage} season={season} />
      {/* The two trees nearest the house are the cherry orchard: blossom in spring, cherries in summer. */}
      {d.trees.map((t, i) => {
        const cherry = i === 1 || i === 2;
        return (
          <Tree
            key={i}
            seed={i + 1}
            at={t}
            colors={cherry && season === 'spring' ? ['#f29cc0', '#ffe3ee'] : [palette.foliage, palette.foliage2]}
            fruit={cherry && season === 'summer' ? '#c62828' : undefined}
          />
        );
      })}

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
        return null;
      })}
    </>
  );
}
