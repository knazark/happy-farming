import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import type { AnimalId } from '../types';
import { blink, CRITTERS, legPose, type Bird, type Quad } from './critters';
import { damp } from './motion';
import { Mat } from './Mat';

/** What the animal is doing right now; written by whoever moves it, read here every frame. */
export type Motion = {
  /** Walk cycle, advanced by distance covered. */
  phase: number;
  /** 0 standing .. 1 walking, already smoothed. */
  walk: number;
  /** 1 at the start of a jump, falling to 0. */
  hop: number;
  mood: 'calm' | 'ready' | 'hungry';
  /** Per-animal offset so no two move in step. */
  seed: number;
  /** 0 on its feet .. 1 settled down (lying, or sitting for those that sit). */
  rest: number;
};

const EYE = '#1d1b1b';

const BLUSH = '#ff9fae';

/** A big friendly eye: white, a dark pupil looking forward, and a spark of light. */
function Eye({ size }: { size: number }) {
  return (
    <>
      <mesh>
        <icosahedronGeometry args={[size, 2]} />
        <Mat color="#ffffff" />
      </mesh>
      <mesh position={[0, 0, size * 0.5]}>
        <icosahedronGeometry args={[size * 0.68, 2]} />
        <Mat color={EYE} />
      </mesh>
      <mesh position={[size * 0.22, size * 0.3, size * 1.05]}>
        <icosahedronGeometry args={[size * 0.2, 1]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </>
  );
}

/** True for a stretch of every cycle while the animal is standing: time to graze or peck. */
function feeding(t: number, seed: number, walk: number): boolean {
  return walk < 0.15 && (t * 0.085 + seed * 1.9) % 1 > 0.5;
}

function QuadBody({ c, motion }: { c: Quad; motion: RefObject<Motion> }) {
  const [len, height, width] = c.body;
  const top = c.leg + height;
  // A slightly oversized head reads as young and friendly.
  const hs = c.head * 1.22;
  const upper = c.leg * 0.5;
  const lower = c.leg - upper;
  const gait = c.gait ?? 'walk';
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const tail = useRef<Group>(null);
  const legs = useRef<(Group | null)[]>([]);
  const knees = useRef<(Group | null)[]>([]);
  const whole = useRef<Group>(null);
  const ears = useRef<(Group | null)[]>([]);
  const eyes = useRef<(Group | null)[]>([]);
  const graze = useRef(0);

  useFrame(({ clock }, dt) => {
    const m = motion.current;
    if (!m) return;
    const t = clock.elapsedTime;
    // Animals that sit keep their front legs straight and fold only the hind ones.
    ([0, 1, 2, 3] as const).forEach((i) => {
      const settle = c.sits && i < 2 ? 0 : m.rest;
      const pose = legPose(m.phase, i, gait, m.walk, settle);
      const hip = legs.current[i];
      const knee = knees.current[i];
      if (hip) hip.rotation.x = pose.hip;
      if (knee) knee.rotation.x = pose.knee;
    });
    if (whole.current) {
      // Lying down lowers the whole animal; sitting drops only its rear.
      whole.current.position.y = -(c.sits ? 0.3 : 0.72) * c.leg * m.rest;
      whole.current.rotation.x = c.sits ? -0.42 * m.rest : 0;
    }
    if (body.current) {
      const stride = Math.abs(Math.sin(m.phase));
      body.current.position.y = stride * (gait === 'hop' ? 0.22 : 0.03) * m.walk + Math.sin(t * 2 + m.seed * 6) * 0.006;
      body.current.rotation.z = Math.sin(m.phase) * 0.035 * m.walk;
      body.current.rotation.x = gait === 'hop' ? Math.cos(m.phase) * 0.18 * m.walk : 0;
    }
    graze.current = damp(graze.current, feeding(t, m.seed, m.walk) ? 1 : 0, 4, dt);
    if (head.current) {
      const droop = m.mood === 'hungry' ? 0.4 : 0;
      const nibble = graze.current * Math.sin(t * 9) * 0.05;
      // A resting animal holds its head up and watches; it does not graze lying down.
      const grazing = graze.current * (1 - m.rest);
      head.current.rotation.x = grazing * 0.95 + droop * (1 - m.rest) + nibble * (1 - m.rest) + Math.sin(m.phase * 2) * 0.06 * m.walk - m.hop * 0.3 + (c.sits ? 0.42 * m.rest : 0);
      head.current.rotation.y = Math.sin(t * 0.6 + m.seed * 5) * 0.55 * (1 - m.walk) * (1 - graze.current);
    }
    // Ears flick now and then, and prick up on a jump.
    const flick = Math.sin(t * 1.3 + m.seed * 9) > 0.93 ? Math.sin(t * 28) * 0.35 : 0;
    ears.current.forEach((ear, i) => {
      if (ear) ear.rotation.z = (i ? -1 : 1) * (flick + m.hop * 0.5);
    });
    if (tail.current) {
      const eager = m.mood === 'ready';
      tail.current.rotation.y = Math.sin(t * (eager ? 11 : 2.6) + m.seed * 4) * (eager ? 0.7 : 0.35);
      if (c.tail === 'curl') tail.current.rotation.z = Math.sin(t * 3 + m.seed) * 0.4;
    }
    const open = blink(t, m.seed);
    eyes.current.forEach((eye) => {
      if (eye) eye.scale.y = open;
    });
  });

  const earShape = (side: number) => {
    if (c.ears === 'long') {
      return (
        <mesh castShadow position={[0, hs * 0.9, 0]} scale={[0.45, 1.7, 0.3]}>
          <icosahedronGeometry args={[hs * 0.42, 1]} />
          <Mat color={c.earColor} />
        </mesh>
      );
    }
    if (c.ears === 'pointy') {
      return (
        <mesh castShadow position={[0, hs * 0.3, 0]}>
          <coneGeometry args={[hs * 0.24, hs * 0.55, 4]} />
          <Mat color={c.earColor} />
        </mesh>
      );
    }
    if (c.ears === 'floppy') {
      return (
        <mesh castShadow position={[side * hs * 0.2, -hs * 0.28, 0]} rotation={[0, 0, side * 0.5]} scale={[0.42, 1, 0.7]}>
          <icosahedronGeometry args={[hs * 0.42, 1]} />
          <Mat color={c.earColor} />
        </mesh>
      );
    }
    return (
      <mesh castShadow position={[side * hs * 0.3, 0, 0]} scale={[1.1, 0.4, 0.6]}>
        <icosahedronGeometry args={[hs * 0.3, 1]} />
        <Mat color={c.earColor} />
      </mesh>
    );
  };

  return (
    <group>
      <group ref={whole}>
      <group ref={body}>
        {/* torso: a capsule lying along the direction of travel */}
        <mesh castShadow position={[0, c.leg + height / 2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[width / height, 1, 1]}>
          <capsuleGeometry args={[height / 2, Math.max(0.01, len - height), 6, 12]} />
          <Mat color={c.color} />
        </mesh>
        {c.wool && [[0, 0.3, 0.26], [0.26, 0.18, 0], [-0.26, 0.18, 0], [0, 0.32, -0.22], [0.2, 0.26, -0.3], [-0.2, 0.26, 0.28], [0, 0.1, -0.42]].map(([x, y, z], i) => (
          <mesh key={i} castShadow position={[x * width * 1.6, c.leg + height / 2 + y * height, z * len]}>
            <icosahedronGeometry args={[height * 0.3, 1]} />
            <Mat color={c.color} />
          </mesh>
        ))}
        {c.patches && [[0.42, 0.2, 0.18, 0.2], [-0.4, 0.12, -0.2, 0.24], [0.1, 0.44, -0.05, 0.22], [-0.2, 0.4, 0.3, 0.15]].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x * width, c.leg + height / 2 + y * height, z * len]} scale={[0.55, 0.55, 1]}>
            <icosahedronGeometry args={[r, 1]} />
            <Mat color={c.patches!} />
          </mesh>
        ))}

        <group ref={head} position={[0, top - height * 0.3, len / 2 - height * 0.15]}>
          {/* neck */}
          <mesh castShadow position={[0, hs * 0.25, hs * 0.12]} rotation={[0.6, 0, 0]}>
            <capsuleGeometry args={[hs * 0.32, hs * 0.5, 4, 8]} />
            <Mat color={c.color} />
          </mesh>
          {c.mane && (
            <mesh castShadow position={[0, hs * 0.45, -hs * 0.12]} rotation={[0.6, 0, 0]} scale={[0.3, 1, 0.6]}>
              <capsuleGeometry args={[hs * 0.3, hs * 0.8, 4, 6]} />
              <Mat color={c.mane} />
            </mesh>
          )}
          <group position={[0, hs * 0.62, hs * 0.42]}>
            <mesh castShadow>
              <icosahedronGeometry args={[hs * 0.5, 2]} />
              <Mat color={c.color} />
            </mesh>
            <mesh castShadow position={[0, -hs * 0.12, hs * 0.36 + c.snout / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <capsuleGeometry args={[hs * 0.3, c.snout, 4, 8]} />
              <Mat color={c.snoutColor} />
            </mesh>
            {[-1, 1].map((side, i) => (
              <group
                key={side}
                ref={(el) => { eyes.current[i] = el; }}
                position={[side * hs * 0.27, hs * 0.13, hs * 0.38]}
                rotation={[0, side * 0.35, 0]}
              >
                <Eye size={hs * 0.14} />
              </group>
            ))}
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * hs * 0.36, -hs * 0.08, hs * 0.3]} scale={[0.5, 0.7, 0.5]}>
                <icosahedronGeometry args={[hs * 0.15, 1]} />
                <Mat color={BLUSH} />
              </mesh>
            ))}
            {[-1, 1].map((side, i) => (
              <group key={side} ref={(el) => { ears.current[i] = el; }} position={[side * hs * 0.34, hs * 0.34, -hs * 0.08]}>
                {earShape(side)}
              </group>
            ))}
            {c.horns && [-1, 1].map((side) => (
              <mesh key={side} castShadow position={[side * hs * 0.2, hs * 0.56, -hs * 0.05]} rotation={[-0.3, 0, side * -0.5]}>
                <coneGeometry args={[hs * 0.09, hs * 0.5, 5]} />
                <Mat color={c.horns!} />
              </mesh>
            ))}
            {c.beard && (
              <mesh position={[0, -hs * 0.5, hs * 0.34]}>
                <coneGeometry args={[hs * 0.12, hs * 0.4, 4]} />
                <Mat color={c.snoutColor} />
              </mesh>
            )}
          </group>
        </group>

        <group ref={tail} position={[0, top - height * 0.25, -len / 2 + 0.02]}>
          {c.tail === 'puff' && (
            <mesh castShadow position={[0, 0, -0.05]}>
              <icosahedronGeometry args={[0.1, 1]} />
              <Mat color={c.tailColor} />
            </mesh>
          )}
          {c.tail === 'short' && (
            <mesh castShadow position={[0, -0.04, -0.06]} rotation={[-0.9, 0, 0]}>
              <capsuleGeometry args={[0.045, 0.1, 3, 6]} />
              <Mat color={c.tailColor} />
            </mesh>
          )}
          {c.tail === 'curl' && (
            <mesh castShadow position={[0, 0.02, -0.07]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.07, 0.025, 5, 10, Math.PI * 1.6]} />
              <Mat color={c.tailColor} />
            </mesh>
          )}
          {c.tail === 'long' && (
            <mesh castShadow position={[0, 0.16, -0.12]} rotation={[-0.7, 0, 0]}>
              <capsuleGeometry args={[0.04, 0.36, 3, 6]} />
              <Mat color={c.tailColor} />
            </mesh>
          )}
          {c.tail === 'tuft' && (
            <>
              <mesh castShadow position={[0, -0.2, -0.05]}>
                <capsuleGeometry args={[0.022, 0.36, 3, 5]} />
                <Mat color={c.color} />
              </mesh>
              <mesh castShadow position={[0, -0.44, -0.05]}>
                <icosahedronGeometry args={[0.06, 1]} />
                <Mat color={c.tailColor} />
              </mesh>
            </>
          )}
          {c.tail === 'hair' && (
            <mesh castShadow position={[0, -0.22, -0.08]} rotation={[0.25, 0, 0]} scale={[0.7, 1, 0.7]}>
              <capsuleGeometry args={[0.08, 0.4, 3, 6]} />
              <Mat color={c.tailColor} />
            </mesh>
          )}
        </group>
      </group>

      {/* legs: hip, knee, and a hoof or paw */}
      {[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([side, end], i) => (
        <group key={i} ref={(el) => { legs.current[i] = el; }} position={[side * width * 0.28, c.leg + 0.04, end * (len / 2 - height * 0.28)]}>
          <mesh castShadow position={[0, -upper / 2, 0]}>
            <capsuleGeometry args={[c.legWidth, Math.max(0.01, upper - c.legWidth), 3, 6]} />
            <Mat color={c.legColor} />
          </mesh>
          <group ref={(el) => { knees.current[i] = el; }} position={[0, -upper, 0]}>
            <mesh castShadow position={[0, -lower / 2, 0]}>
              <capsuleGeometry args={[c.legWidth * 0.88, Math.max(0.01, lower - c.legWidth), 3, 6]} />
              <Mat color={c.legColor} />
            </mesh>
            <mesh castShadow position={[0, -lower + 0.02, c.legWidth * 0.25]}>
              <cylinderGeometry args={[c.legWidth * 1.05, c.legWidth * 1.2, 0.07, 7]} />
              <Mat color={c.sits ? c.snoutColor : '#4a3b34'} />
            </mesh>
          </group>
        </group>
      ))}
      </group>
    </group>
  );
}

function BirdBody({ c, motion }: { c: Bird; motion: RefObject<Motion> }) {
  const [len, height, width] = c.body;
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const legs = useRef<(Group | null)[]>([]);
  const wings = useRef<(Group | null)[]>([]);
  const eyes = useRef<(Group | null)[]>([]);
  const whole = useRef<Group>(null);
  const peck = useRef(0);
  const headZ = len * 0.3;

  useFrame(({ clock }, dt) => {
    const m = motion.current;
    if (!m) return;
    const t = clock.elapsedTime;
    const swing = Math.sin(m.phase) * 0.75 * m.walk;
    legs.current.forEach((leg, i) => {
      if (!leg) return;
      leg.rotation.x = i ? -swing : swing;
      leg.scale.y = 1 - m.rest * 0.8; // tucked under when it settles down
    });
    if (whole.current) whole.current.position.y = -c.leg * 0.8 * m.rest;
    if (body.current) {
      body.current.rotation.z = Math.sin(m.phase) * 0.16 * m.walk; // waddle
      body.current.position.y = Math.abs(Math.sin(m.phase)) * 0.025 * m.walk + Math.sin(t * 2.4 + m.seed * 6) * 0.005;
    }
    peck.current = damp(peck.current, feeding(t, m.seed, m.walk) ? 1 : 0, 6, dt);
    if (head.current) {
      // Head darts forward on every step, the way hens walk; standing, it pecks at the ground.
      head.current.position.z = headZ + Math.sin(m.phase * 2) * 0.06 * m.walk;
      const jab = peck.current * (1 - m.rest) * (0.9 + Math.max(0, Math.sin(t * 7 + m.seed * 3)) * 0.5);
      head.current.rotation.x = jab + (m.mood === 'hungry' ? 0.3 : 0) - m.hop * 0.4;
      head.current.rotation.y = Math.sin(t * 0.9 + m.seed * 5) * 0.6 * (1 - m.walk) * (1 - peck.current);
    }
    // Wings beat on a jump, and now and then for a stretch.
    const stretch = Math.sin(t * 0.37 + m.seed * 8) > 0.985 ? Math.abs(Math.sin(t * 18)) * 0.9 : 0;
    const beat = m.hop > 0 ? Math.abs(Math.sin(m.hop * Math.PI * 5)) * 1.2 : stretch;
    wings.current.forEach((wing, i) => {
      if (wing) wing.rotation.z = (i ? 1 : -1) * beat;
    });
    const open = blink(t, m.seed);
    eyes.current.forEach((eye) => {
      if (eye) eye.scale.y = open;
    });
  });

  const y = c.leg + height / 2;
  return (
    <group>
      <group ref={whole}>
      <group ref={body}>
        <mesh castShadow position={[0, y, 0]} scale={[width, height, len]}>
          <icosahedronGeometry args={[0.5, 3]} />
          <Mat color={c.color} />
        </mesh>
        {/* tail */}
        {c.fan ? (
          <mesh castShadow position={[0, y + height * 0.35, -len * 0.42]} rotation={[-0.25, 0, 0]}>
            <circleGeometry args={[height * 0.85, 12, 0, Math.PI]} />
            <Mat color={c.fan} />
          </mesh>
        ) : (
          <mesh castShadow position={[0, y + height * 0.25, -len * 0.45]} rotation={[-1.0, 0, 0]}>
            <coneGeometry args={[width * 0.3, height * 0.6, 5]} />
            <Mat color={c.wingColor} />
          </mesh>
        )}
        {[-1, 1].map((side, i) => (
          <group key={side} ref={(el) => { wings.current[i] = el; }} position={[side * width * 0.46, y + height * 0.18, 0]}>
            <mesh castShadow position={[side * 0.02, -height * 0.16, -len * 0.04]} scale={[0.22, 0.62, 0.8]}>
              <icosahedronGeometry args={[height * 0.5, 2]} />
              <Mat color={c.wingColor} />
            </mesh>
          </group>
        ))}

        <group ref={head} position={[0, y + height * 0.25, headZ]}>
          <mesh castShadow position={[0, c.neck / 2, 0.02]} rotation={[0.2, 0, 0]}>
            <capsuleGeometry args={[c.head * 0.34, c.neck, 4, 8]} />
            <Mat color={c.color} />
          </mesh>
          <group position={[0, c.neck + c.head * 0.3, 0.06]}>
            <mesh castShadow>
              <icosahedronGeometry args={[c.head * 0.5, 2]} />
              <Mat color={c.color} />
            </mesh>
            <mesh castShadow position={[0, -c.head * 0.05, c.head * 0.42 + c.beak / 2]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.7]}>
              <coneGeometry args={[c.head * 0.2, c.beak, 5]} />
              <Mat color={c.beakColor} />
            </mesh>
            {c.comb && (
              <mesh castShadow position={[0, c.head * 0.5, 0]} scale={[0.3, 0.8, 1.2]}>
                <icosahedronGeometry args={[c.head * 0.32, 1]} />
                <Mat color={c.comb} />
              </mesh>
            )}
            {c.wattle && (
              <mesh position={[0, -c.head * 0.48, c.head * 0.3]} scale={[0.5, 1, 0.5]}>
                <icosahedronGeometry args={[c.head * 0.24, 1]} />
                <Mat color={c.wattle} />
              </mesh>
            )}
            {[-1, 1].map((side, i) => (
              <group
                key={side}
                ref={(el) => { eyes.current[i] = el; }}
                position={[side * c.head * 0.34, c.head * 0.1, c.head * 0.26]}
                rotation={[0, side * 0.6, 0]}
              >
                <Eye size={c.head * 0.17} />
              </group>
            ))}
          </group>
        </group>
      </group>

      </group>

      {[-1, 1].map((side, i) => (
        <group key={side} ref={(el) => { legs.current[i] = el; }} position={[side * width * 0.2, c.leg + 0.03, 0]}>
          <mesh castShadow position={[0, -c.leg / 2, 0]}>
            <cylinderGeometry args={[0.022, 0.022, c.leg, 5]} />
            <Mat color={c.legColor} />
          </mesh>
          <mesh castShadow position={[0, -c.leg + 0.012, 0.05]} scale={[1, 0.25, 1.5]}>
            <icosahedronGeometry args={[0.06, 0]} />
            <Mat color={c.legColor} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A straw skep on a stand, with its bees coming and going. */
function HiveBody({ color, motion }: { color: string; motion: RefObject<Motion> }) {
  const bees = useRef<(Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const busy = motion.current?.mood === 'ready' ? 1.6 : 1;
    bees.current.forEach((bee, i) => {
      if (!bee) return;
      const k = i * 2.1;
      const r = 0.55 + Math.sin(t * 0.7 * busy + k) * 0.35;
      bee.position.set(Math.sin(t * 1.9 * busy + k) * r, 0.75 + Math.sin(t * 2.6 + k) * 0.3, Math.cos(t * 1.6 * busy + k * 1.4) * r);
    });
  });
  return (
    <group>
      <mesh castShadow position={[0, 0.14, 0]}>
        <boxGeometry args={[0.8, 0.08, 0.8]} />
        <Mat color="#8d6748" />
      </mesh>
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} castShadow position={[x, 0.05, 0]}>
          <boxGeometry args={[0.08, 0.1, 0.7]} />
          <Mat color="#6d4c41" />
        </mesh>
      ))}
      {/* coils of straw, narrowing to the top */}
      {[[0.34, 0.3], [0.33, 0.48], [0.28, 0.66], [0.2, 0.82], [0.1, 0.94]].map(([r, y], i) => (
        <mesh key={i} castShadow position={[0, y, 0]} scale={[1, 0.62, 1]}>
          <icosahedronGeometry args={[r, 2]} />
          <Mat color={i % 2 ? '#c8a04a' : color} />
        </mesh>
      ))}
      <mesh position={[0, 0.3, 0.33]}>
        <icosahedronGeometry args={[0.07, 1]} />
        <Mat color="#3e2723" />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(el) => { bees.current[i] = el; }}>
          <icosahedronGeometry args={[0.04, 0]} />
          <meshBasicMaterial color="#ffc107" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** One animal, built from jointed parts and animated from `motion`. Faces +Z. */
export function Critter({ id, motion }: { id: AnimalId; motion: RefObject<Motion> }) {
  const c = CRITTERS[id];
  if (c.kind === 'quad') return <QuadBody c={c} motion={motion} />;
  if (c.kind === 'bird') return <BirdBody c={c} motion={motion} />;
  return <HiveBody color={c.color} motion={motion} />;
}
