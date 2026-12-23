import { Suspense, useMemo, useRef, type ReactNode } from 'react';
import { KhataModel } from './KhataModel';
import { Baked } from './Baked';
import { Terrain } from './Terrain';
import { groundHeight } from './groundShape';
import { Boundary } from './ModelOrFallback';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Group } from 'three';
import { haloTexture, HOT_LAMP } from './glow';
import { decorSpots, type FarmLayout, type Rect } from './layout';
import type { ScenePalette } from './palette';
import type { Season } from '../types';
import { Mat } from './Mat';
import { Crown } from './Crown';
import { Pond } from './PondView';
import { Doghouse, Khata, Well, Windmill } from './Buildings';

type P2 = [x: number, z: number];

// What a baked model leaves out or recolours with the season: stable objects, so models are not rebuilt every frame.
const SNOWY_BED = { bedsoil: '#ffffff' };
const NO_FLOWERS = ['petal', 'stem'];
const SPRING_KALYNA = ['berry'];
const OTHER_KALYNA = ['blossom'];

// The house is a Blender model; ?khata=old brings back the one built in code, to compare.
const OLD_KHATA = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('khata') === 'old';

function House(props: { at: P2; snow: boolean; night: boolean; children?: ReactNode }) {
  if (OLD_KHATA) return <Khata {...props} />;
  return (
    // the code-built house stands in while the model loads, or if it fails to
    <Boundary fallback={<Khata {...props} />}>
      <Suspense fallback={<Khata {...props} />}>
        <KhataModel {...props} />
      </Suspense>
    </Boundary>
  );
}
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

/** A tree with a soft, lumpy crown modelled in Blender; the leaf-card tree stands in while it loads. */
function SoftTree({ at, lift = 0, colors, fruit, seed, snow }: { at: P2; lift?: number; colors: [string, string]; fruit?: string; seed: number; snow: boolean }) {
  const tint = useMemo(() => ({ leaf: colors[0] }), [colors]);
  const size = 0.95 + ((seed * 37) % 10) / 40;
  return (
    <Baked
      url={seed % 2 ? '/models/tree-a.glb' : '/models/tree-b.glb'}
      at={at}
      lift={lift}
      turn={seed * 1.9}
      scale={size}
      snow={snow}
      pool={[4.2, 4.2]}
      tint={tint}
      sway="crown"
      seed={seed}
      fallback={<Tree at={at} colors={colors} fruit={fruit} seed={seed} />}
    >
      {fruit && [[0.85, 1.9, 0.5], [-0.75, 2.2, 0.45], [0.2, 2.9, 0.7], [0.75, 2.75, -0.3], [-0.2, 1.75, 0.9], [-0.6, 2.7, -0.4]].map(([x, y, z], i) => (
        <mesh key={i} castShadow position={[x, y, z]}>
          <icosahedronGeometry args={[0.12, 1]} />
          <Mat color={fruit} />
        </mesh>
      ))}
    </Baked>
  );
}

const THATCH = '#d8b15a';
const THATCH_DARK = '#c29a45';
const WHITEWASH = '#fbf7ee';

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
  // Layered skirts of straw, each overhanging the one below, like a thatched stook.
  const skirts: [y: number, bottom: number, top: number, h: number, color: string][] = [
    [0.42, 1.12, 0.92, 0.84, THATCH_DARK],
    [1.0, 1.0, 0.66, 0.7, THATCH],
    [1.5, 0.76, 0.36, 0.62, THATCH_DARK],
    [1.95, 0.46, 0.05, 0.6, snow ? SNOW : THATCH],
  ];
  return (
    <group position={[at[0], 0, at[1]]}>
      {skirts.map(([y, bottom, top, h, color], i) => (
        <mesh key={i} castShadow position={[0, y, 0]} rotation={[0, i * 0.5, 0]}>
          <cylinderGeometry args={[top, bottom, h, 11]} />
          <Mat color={color} />
        </mesh>
      ))}
      {/* loose straws poking out of the skirts */}
      {[0.3, 1.5, 2.6, 3.9, 5.1].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * (1.0 - (i % 3) * 0.2), 0.62 + (i % 3) * 0.52, Math.sin(a) * (1.0 - (i % 3) * 0.2)]} rotation={[Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]}>
          <cylinderGeometry args={[0.02, 0.03, 0.5, 4]} />
          <Mat color="#f3d989" />
        </mesh>
      ))}
      <mesh position={[0, 2.4, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 4]} />
        <Mat color="#6d4c41" />
      </mesh>
      {/* a pitchfork leaning on it */}
      <group position={[1.0, 0, 0.75]} rotation={[0.28, 0, 0.3]}>
        <mesh castShadow position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 1.6, 5]} />
          <Mat color="#8d6748" />
        </mesh>
        {[-0.1, 0, 0.1].map((x) => (
          <mesh key={x} position={[x, 1.72, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.3, 4]} />
            <Mat color="#9aa3ab" />
          </mesh>
        ))}
        <mesh position={[0, 1.58, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 0.24, 4]} />
          <Mat color="#9aa3ab" />
        </mesh>
      </group>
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
        {night ? <meshBasicMaterial color={HOT_LAMP} toneMapped={false} /> : <Mat color="#f5e6b8" />}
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
      const x = b.cx + (rnd() - 0.5) * (b.w + 4);
      const z = b.cz + (rnd() - 0.5) * (b.d + 4);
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
  const keepOut = useMemo<P2[]>(() => [d.house, d.doghouse, d.pond, d.well, d.scarecrow, d.flowerbed, d.barrel, d.haystack, d.kalyna, d.windmill], [d]);
  const scatter = useMemo(() => scatterOver(layout, keepOut), [layout, keepOut]);
  const kalynaTint = useMemo(() => ({ leaf: palette.foliage }), [palette.foliage]);
  // Trees out on the hills, all round except the side the camera looks in from.
  const hillTrees = useMemo(() => {
    const b = layout.bounds;
    const out: { x: number; z: number; y: number }[] = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.2;
      if (Math.cos(a) + Math.sin(a) > 0.75) continue;
      const x = b.cx + Math.cos(a) * (b.w / 2 + 7 + ((i * 37) % 7)) * 1.1;
      const z = b.cz + Math.sin(a) * (b.d / 2 + 7 + ((i * 53) % 7)) * 1.1;
      out.push({ x, z, y: groundHeight(x, z, b) });
    }
    return out;
  }, [layout]);
  const { field } = layout;
  const snow = palette.snow;

  // Stepping stones from the door to the back edge of the field.
  const doorX = d.house[0] - 1.1;
  const doorZ = d.house[1] + 3.2;
  const fieldEdgeZ = field.cz - field.d / 2 - 0.5;
  // None when the porch already reaches the field: a stone there lay half inside the field's border and flickered.
  const steps = Math.max(0, Math.floor((fieldEdgeZ - doorZ) / 0.75));

  return (
    <>
      <Terrain layout={layout} palette={palette} />
      {/* tilled bed under the plots */}
      <mesh receiveShadow position={[field.cx, 0.02, field.cz]}>
        <boxGeometry args={[field.w + 0.5, 0.04, field.d + 0.5]} />
        <Mat color={snow ? '#dcd6cc' : '#c8a46c'} />
      </mesh>

      <House at={d.house} snow={snow} night={night}>
        <group position={[-1.3, 4.25, 0.1]}>
          <Stork />
        </group>
        {!snow && (
          <>
            <Malva x={0.9} z={2.45} color="#e91e63" />
            <Malva x={1.85} z={2.5} color="#f8bbd0" />
            <Malva x={2.35} z={2.2} color="#d81b60" />
            {season !== 'spring' && [2.75, 3.3, 3.85].map((x, i) => (
              <Sunflower key={x} x={x} z={0.9 - i * 0.5} h={1.45 + (i % 2) * 0.25} />
            ))}
          </>
        )}
      </House>
      <Baked url="/models/windmill.glb" at={d.windmill} turn={Math.PI / 4} snow={snow} pool={[8, 8]} spin="sails" fallback={<Windmill at={d.windmill} snow={snow} />} />
      <Baked url="/models/doghouse.glb" at={d.doghouse} turn={0.3} snow={snow} pool={[3.4, 3.4]} fallback={<Doghouse at={d.doghouse} snow={snow} />} />
      <Pond at={d.pond} snow={snow} night={night} foliage={palette.foliage} water={palette.water} />
      <Baked url="/models/well.glb" at={d.well} snow={snow} pool={[4, 4]} fallback={<Well at={d.well} snow={snow} />} />
      <Baked url="/models/scarecrow.glb" at={d.scarecrow} turn={Math.PI / 4} snow={snow} pool={[2.4, 2.4]} fallback={<Scarecrow at={d.scarecrow} />} />
      <Baked url="/models/flowerbed.glb" at={d.flowerbed} snow={snow} pool={[3.2, 2]} tint={snow ? SNOWY_BED : undefined} hide={snow ? NO_FLOWERS : undefined} fallback={<Flowerbed at={d.flowerbed} snow={snow} />} />
      <Baked url="/models/barrel.glb" at={d.barrel} snow={snow} pool={[1.8, 1.8]} fallback={<Barrel at={d.barrel} />} />
      <Baked url="/models/haystack.glb" at={d.haystack} snow={snow} pool={[4, 4]} fallback={<Haystack at={d.haystack} snow={snow} />} />
      <Lantern at={[d.house[0] - 2.6, d.house[1] + 2.1]} night={night} />
      {/* by the pen's side, clear of the haystack behind its corner */}
      <Lantern at={[layout.pen.cx - layout.pen.w / 2 - 0.5, layout.pen.cz - layout.pen.d / 2 + 2.6]} night={night} />
      <Baked url="/models/kalyna.glb" at={d.kalyna} snow={snow} pool={[2.6, 2.6]} tint={kalynaTint} hide={season === 'spring' ? SPRING_KALYNA : OTHER_KALYNA} sway="kalyna" seed={4} fallback={<Kalyna at={d.kalyna} foliage={palette.foliage} season={season} />} />
      {/* The two trees nearest the house are the cherry orchard: blossom in spring, cherries in summer. */}
      {d.trees.map((t, i) => {
        const cherry = i === 1 || i === 2;
        return (
          <SoftTree
            key={i}
            seed={i + 1}
            at={t}
            snow={snow}
            colors={cherry && season === 'spring' ? ['#f29cc0', '#ffe3ee'] : [palette.foliage, palette.foliage2]}
            fruit={cherry && season === 'summer' ? '#c62828' : undefined}
          />
        );
      })}

      {hillTrees.map((t, i) => (
        <SoftTree key={`hill-${i}`} seed={i + 11} at={[t.x, t.z]} lift={t.y} snow={snow} colors={[palette.foliage, palette.foliage2]} />
      ))}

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
