import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import type { Group } from 'three';
import { haloTexture } from './glow';
import { Mat } from './Mat';
import { thatchRoof } from './shapes';
import { shellMaterial } from './style';

type P2 = [x: number, z: number];

const SNOW = '#ffffff';
const THATCH = '#d8b15a';
const THATCH_LIGHT = '#e6c874';
const THATCH_DARK = '#a8823a';
const WHITEWASH = '#fbf7ee';
const BLUE = '#3b78c4';
const DEEP_BLUE = '#2c5b9c';
const CLAY = '#c9713c';
const STONE = '#a59c92';
const WOOD = '#9a7650';
const DARK_WOOD = '#6d4c35';

/** Soft dark pool under something heavy, so it sits on the ground instead of floating over it. */
function Grounding({ size }: { size: [number, number] }) {
  return (
    <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={haloTexture()} color="#1b1440" transparent opacity={0.4} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Thatch({ size, y, color, snow }: { size: [number, number, number]; y: number; color: string; snow: boolean }) {
  const [w, d, h] = size;
  const geometry = useMemo(() => thatchRoof(w, d, h), [w, d, h]);
  return <mesh castShadow receiveShadow position={[0, y, 0]} geometry={geometry} material={shellMaterial(snow ? SNOW : color)} />;
}

function Window({ at, turn = 0 }: { at: [number, number, number]; turn?: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <RoundedBox args={[0.82, 0.86, 0.1]} radius={0.05} smoothness={2} castShadow>
        <Mat color={BLUE} />
      </RoundedBox>
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[0.6, 0.64, 0.08]} />
        <Mat color="#cfe9f8" />
      </mesh>
      {/* glazing bars */}
      <mesh position={[0, 0, 0.075]}>
        <boxGeometry args={[0.05, 0.64, 0.02]} />
        <Mat color={WHITEWASH} />
      </mesh>
      <mesh position={[0, 0.08, 0.075]}>
        <boxGeometry args={[0.6, 0.05, 0.02]} />
        <Mat color={WHITEWASH} />
      </mesh>
      {/* shutters folded back against the wall, each with a painted flower */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.43, 0, 0.02]} rotation={[0, side * -0.5, 0]}>
          <RoundedBox args={[0.36, 0.84, 0.05]} radius={0.02} smoothness={2} position={[side * 0.18, 0, 0]} castShadow>
            <Mat color={DEEP_BLUE} />
          </RoundedBox>
          <mesh position={[side * 0.18, 0.12, 0.035]} scale={[1, 1, 0.3]}>
            <icosahedronGeometry args={[0.07, 1]} />
            <Mat color="#e53935" />
          </mesh>
          <mesh position={[side * 0.18, -0.12, 0.035]} scale={[1, 1, 0.3]}>
            <icosahedronGeometry args={[0.05, 1]} />
            <Mat color="#fbc02d" />
          </mesh>
        </group>
      ))}
      <RoundedBox args={[0.9, 0.08, 0.2]} radius={0.03} smoothness={2} position={[0, -0.48, 0.08]} castShadow>
        <Mat color={WHITEWASH} />
      </RoundedBox>
    </group>
  );
}

/**
 * A whitewashed khata: rounded clay walls on a stone footing with a clay bench around it,
 * deep thatch in two layers with crossed ridge poles, a porch, blue shuttered windows.
 * Children are placed in the house's own space (stork, flowers).
 */
export function Khata({ at, snow, children }: { at: P2; snow: boolean; children?: ReactNode }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <Grounding size={[9, 7]} />
      <RoundedBox args={[4.6, 0.3, 3.4]} radius={0.12} smoothness={3} position={[0, 0.15, 0]} castShadow receiveShadow>
        <Mat color={STONE} />
      </RoundedBox>
      <RoundedBox args={[4.45, 0.3, 3.25]} radius={0.13} smoothness={3} position={[0, 0.42, 0]} castShadow>
        <Mat color={CLAY} />
      </RoundedBox>
      {/* walls take no cast shadow: under deep eaves they would lose the whitewash that makes a khata */}
      <RoundedBox args={[4.1, 1.7, 2.9]} radius={0.16} smoothness={4} position={[0, 1.35, 0]} castShadow>
        <Mat color={WHITEWASH} />
      </RoundedBox>

      {/* thatch: a dark soffit, a wide sagging skirt, a lighter cap, and crossed poles holding the ridge */}
      <mesh position={[0, 2.12, 0]}>
        <boxGeometry args={[4.9, 0.08, 3.7]} />
        <Mat color={snow ? '#d9d9d9' : THATCH_DARK} />
      </mesh>
      <Thatch size={[5.8, 4.6, 2.0]} y={2.2} color={THATCH} snow={snow} />
      <Thatch size={[4.3, 3.2, 1.6]} y={2.78} color={THATCH_LIGHT} snow={snow} />
      {[-0.7, -0.25, 0.2, 0.65].map((x) => (
        <group key={x} position={[x, 4.3, 0]}>
          {[-1, 1].map((side) => (
            <mesh key={side} castShadow rotation={[side * 0.75, 0, 0]}>
              <boxGeometry args={[0.06, 0.7, 0.06]} />
              <Mat color={DARK_WOOD} />
            </mesh>
          ))}
        </group>
      ))}
      <RoundedBox args={[0.5, 1.3, 0.5]} radius={0.08} smoothness={2} position={[1.25, 3.7, -0.55]} castShadow>
        <Mat color={WHITEWASH} />
      </RoundedBox>
      <RoundedBox args={[0.62, 0.14, 0.62]} radius={0.05} smoothness={2} position={[1.25, 4.38, -0.55]} castShadow>
        <Mat color={CLAY} />
      </RoundedBox>

      {/* door under its own little porch roof */}
      <group position={[-1.1, 0, 1.46]}>
        <RoundedBox args={[0.86, 1.5, 0.1]} radius={0.08} smoothness={3} position={[0, 1.3, 0]} castShadow>
          <Mat color={DEEP_BLUE} />
        </RoundedBox>
        <mesh position={[0, 1.3, 0.04]}>
          <boxGeometry args={[0.04, 1.4, 0.04]} />
          <Mat color={BLUE} />
        </mesh>
        <mesh position={[0.26, 1.25, 0.08]}>
          <icosahedronGeometry args={[0.045, 1]} />
          <Mat color="#f2c14e" />
        </mesh>
        {[-0.62, 0.62].map((x) => (
          <mesh key={x} castShadow position={[x, 1.15, 0.75]}>
            <cylinderGeometry args={[0.06, 0.07, 1.2, 6]} />
            <Mat color={WOOD} />
          </mesh>
        ))}
        <group position={[0, 0, 0.42]}>
          <Thatch size={[1.9, 1.5, 0.55]} y={1.78} color={THATCH_LIGHT} snow={snow} />
        </group>
        <RoundedBox args={[1.5, 0.16, 1.0]} radius={0.06} smoothness={2} position={[0, 0.5, 0.55]} castShadow receiveShadow>
          <Mat color={WOOD} />
        </RoundedBox>
        <RoundedBox args={[1.1, 0.14, 0.5]} radius={0.06} smoothness={2} position={[0, 0.2, 1.2]} castShadow receiveShadow>
          <Mat color={STONE} />
        </RoundedBox>
      </group>

      <Window at={[0.35, 1.45, 1.47]} />
      <Window at={[1.45, 1.45, 1.47]} />
      <Window at={[2.07, 1.45, 0.2]} turn={Math.PI / 2} />

      {/* a bench under the windows */}
      <group position={[0.9, 0, 1.95]}>
        <RoundedBox args={[1.4, 0.08, 0.34]} radius={0.03} smoothness={2} position={[0, 0.72, 0]} castShadow>
          <Mat color={WOOD} />
        </RoundedBox>
        {[-0.5, 0.5].map((x) => (
          <mesh key={x} castShadow position={[x, 0.64, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 0.14, 7]} />
            <Mat color={DARK_WOOD} />
          </mesh>
        ))}
      </group>
      {children}
    </group>
  );
}

export function Doghouse({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, 0.3, 0]}>
      <Grounding size={[3.2, 3.2]} />
      <RoundedBox args={[1.05, 0.85, 1.25]} radius={0.1} smoothness={3} position={[0, 0.45, 0]} castShadow>
        <Mat color={WHITEWASH} />
      </RoundedBox>
      <group rotation={[0, Math.PI / 2, 0]}>
        <Thatch size={[1.75, 1.55, 0.75]} y={0.84} color={THATCH} snow={snow} />
      </group>
      {/* arched doorway */}
      <mesh position={[0, 0.3, 0.62]}>
        <boxGeometry args={[0.44, 0.44, 0.06]} />
        <Mat color="#33211a" />
      </mesh>
      <mesh position={[0, 0.52, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.06, 12]} />
        <Mat color="#33211a" />
      </mesh>
      <mesh castShadow position={[0.95, 0.07, 0.75]}>
        <cylinderGeometry args={[0.2, 0.15, 0.14, 10]} />
        <Mat color={CLAY} />
      </mesh>
    </group>
  );
}

/** Krynytsia-zhuravel: a round stone well with a wooden rim and a tall counterweighted sweep. */
export function Well({ at, snow }: { at: P2; snow: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <Grounding size={[3.6, 3.6]} />
      <mesh castShadow position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.66, 0.74, 0.72, 14]} />
        <Mat color={STONE} />
      </mesh>
      {/* courses of stone, a wooden rim, dark water */}
      {[0.2, 0.44].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.03, 14]} />
          <Mat color="#8b8279" />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.09, 6, 16]} />
        <Mat color={snow ? SNOW : WOOD} />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.54, 0.54, 0.02, 14]} />
        <Mat color="#1d2a33" />
      </mesh>
      <mesh castShadow position={[-1.05, 1.3, 0]}>
        <cylinderGeometry args={[0.07, 0.11, 2.6, 6]} />
        <Mat color={DARK_WOOD} />
      </mesh>
      <group position={[-1.05, 2.6, 0]} rotation={[0, 0, -0.42]}>
        <mesh castShadow position={[0.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.065, 3.3, 6]} />
          <Mat color={WOOD} />
        </mesh>
        <RoundedBox args={[0.34, 0.3, 0.3]} radius={0.07} smoothness={2} position={[-1.2, 0, 0]} castShadow>
          <Mat color={STONE} />
        </RoundedBox>
      </group>
      <mesh position={[0.78, 1.5, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.0, 3]} />
        <Mat color={DARK_WOOD} />
      </mesh>
      <mesh castShadow position={[0.78, 0.95, 0]}>
        <cylinderGeometry args={[0.18, 0.14, 0.28, 9]} />
        <Mat color={WOOD} />
      </mesh>
    </group>
  );
}

/** A wooden post mill on a mound, its four sails turning in the wind. */
export function Windmill({ at, snow }: { at: P2; snow: boolean }) {
  const sails = useRef<Group>(null);
  useFrame(({ clock }) => {
    // Never quite steady: the wind picks up and drops.
    const t = clock.elapsedTime;
    if (sails.current) sails.current.rotation.z = t * 0.55 + Math.sin(t * 0.3) * 0.4;
  });
  return (
    // Turned to face the camera, so the sails show full on.
    <group position={[at[0], 0, at[1]]} rotation={[0, Math.PI / 4, 0]}>
      <Grounding size={[8, 8]} />
      <mesh receiveShadow position={[0, 0.12, 0]} scale={[1, 0.22, 1]}>
        <icosahedronGeometry args={[2.2, 2]} />
        <Mat color={snow ? SNOW : '#8fbf4a'} />
      </mesh>
      {[[1.5, 0.9], [-1.2, 1.4], [0.4, -1.7]].map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 0.3, z]} scale={[1, 0.7, 1]}>
          <icosahedronGeometry args={[0.26, 1]} />
          <Mat color={STONE} />
        </mesh>
      ))}
      {/* tapering eight-sided tower of planks */}
      <mesh castShadow position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.85, 1.35, 3.6, 8]} />
        <Mat color={WOOD} />
      </mesh>
      {[1.0, 2.0, 3.0].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[1.37 - (y / 3.6) * 0.5 + 0.02, 1.37 - ((y - 0.06) / 3.6) * 0.5 + 0.02, 0.06, 8]} />
          <Mat color={DARK_WOOD} />
        </mesh>
      ))}
      <RoundedBox args={[0.6, 1.1, 0.1]} radius={0.08} smoothness={2} position={[0, 0.95, 1.22]} rotation={[-0.14, 0, 0]} castShadow>
        <Mat color={DEEP_BLUE} />
      </RoundedBox>
      <RoundedBox args={[0.4, 0.4, 0.1]} radius={0.05} smoothness={2} position={[0, 2.5, 0.98]} rotation={[-0.14, 0, 0]}>
        <Mat color="#cfe9f8" />
      </RoundedBox>
      {/* cap */}
      <mesh castShadow position={[0, 4.55, 0]}>
        <coneGeometry args={[1.25, 1.3, 8]} />
        <Mat color={snow ? SNOW : THATCH} />
      </mesh>
      <mesh castShadow position={[0, 4.02, 0]}>
        <cylinderGeometry args={[1.12, 0.95, 0.16, 8]} />
        <Mat color={THATCH_DARK} />
      </mesh>
      {/* axle and sails */}
      <mesh castShadow position={[0, 3.75, 1.0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.7, 8]} />
        <Mat color={DARK_WOOD} />
      </mesh>
      <group ref={sails} position={[0, 3.75, 1.38]}>
        <mesh>
          <icosahedronGeometry args={[0.16, 1]} />
          <Mat color={DARK_WOOD} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
            <mesh castShadow position={[0, 1.35, 0]}>
              <boxGeometry args={[0.09, 2.7, 0.07]} />
              <Mat color={DARK_WOOD} />
            </mesh>
            <mesh castShadow position={[0.3, 1.6, 0.01]} rotation={[0, 0.18, 0]}>
              <boxGeometry args={[0.52, 2.0, 0.03]} />
              <Mat color="#f3e7c9" />
            </mesh>
            {[0.8, 1.4, 2.0].map((y) => (
              <mesh key={y} position={[0.3, y, 0.04]}>
                <boxGeometry args={[0.56, 0.04, 0.03]} />
                <Mat color={WOOD} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

/** A small outbuilding under thatch: hen-house, rabbit hutch, pig shelter. */
export function Shed({ at, size, wall, snow, turn = 0 }: { at: P2; size: [number, number, number]; wall: string; snow: boolean; turn?: number }) {
  const [w, h, d] = size;
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, turn, 0]}>
      <RoundedBox args={[w, h, d]} radius={0.08} smoothness={3} position={[0, h / 2, 0]} castShadow>
        <Mat color={wall} />
      </RoundedBox>
      <Thatch size={[w + 0.6, d + 0.6, h * 0.75]} y={h - 0.04} color={THATCH} snow={snow} />
      <mesh position={[0, h * 0.32, d / 2 + 0.01]}>
        <boxGeometry args={[w * 0.34, h * 0.6, 0.05]} />
        <Mat color="#33211a" />
      </mesh>
    </group>
  );
}
