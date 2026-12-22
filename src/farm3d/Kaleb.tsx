import { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import type { Rect } from './layout';
import type { Motion } from './Critter';
import { RiggedAnimal } from './RiggedAnimal';
import { Boundary } from './ModelOrFallback';
import { Mat } from './Mat';

const HEIGHT = 1.3;
const SPEED = 2.6;
const INSET = 1.0;

/**
 * Kaleb, the farm dog who gathers what the animals give. Fed, he trots his round along the inside
 * of the pasture fence; with an empty bowl he sits by the corner and waits.
 */
export function Kaleb({ pen, working }: { pen: Rect; working: boolean }) {
  const root = useRef<Group>(null);
  const motion = useRef<Motion>({ phase: 0, walk: 0, hop: 0, mood: 'calm', seed: 0.42, rest: 0, run: 0, look: 0 });
  const lap = useRef(0);
  const w = pen.w - INSET * 2;
  const d = pen.d - INSET * 2;
  const round = (w + d) * 2;

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const m = motion.current;
    const go = working ? 1 : 0;
    m.walk += (go - m.walk) * Math.min(1, dt * 4);
    m.run += (go * 0.6 - m.run) * Math.min(1, dt * 4);
    m.rest += ((working ? 0 : 1) - m.rest) * Math.min(1, dt * 3);
    if (working) {
      lap.current = (lap.current + dt * SPEED) % round;
      m.phase += ((dt * SPEED) / (HEIGHT * 0.9)) * Math.PI * 2; // his steps keep pace with the ground
    }
    // Where he is on the round, and which way he faces (the model looks along +z).
    let s = working ? lap.current : 0;
    let x: number, z: number, face: number;
    if (s < w) { x = -w / 2 + s; z = d / 2; face = Math.PI / 2; }
    else if ((s -= w) < d) { x = w / 2; z = d / 2 - s; face = Math.PI; }
    else if ((s -= d) < w) { x = w / 2 - s; z = -d / 2; face = -Math.PI / 2; }
    else { s -= w; x = -w / 2; z = -d / 2 + s; face = 0; }
    if (!working) face = Math.PI / 4; // sitting, he looks at the player
    g.position.set(pen.cx + x, 0, pen.cz + z);
    let turn = face - g.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    g.rotation.y += turn * Math.min(1, dt * 8);
  });

  return (
    <group ref={root}>
      <Boundary fallback={null}>
        <Suspense fallback={null}>
          <group scale={HEIGHT}>
            <RiggedAnimal url="/models/toy-dog.glb" motion={motion} />
          </group>
        </Suspense>
      </Boundary>
      {/* his red neckerchief tells him from the pet dog */}
      <mesh position={[0, HEIGHT * 0.5, HEIGHT * 0.2]} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[HEIGHT * 0.2, HEIGHT * 0.05, 6, 12]} />
        <Mat color="#e53935" />
      </mesh>
    </group>
  );
}
