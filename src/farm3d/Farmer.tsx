import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import type { FarmLayout } from './layout';
import type { Motion } from './Critter';
import { RiggedAnimal } from './RiggedAnimal';
import { Boundary } from './ModelOrFallback';
import { FARMER_SPEED, farmerAt, farmerStops } from './farmerWalk';

const HEIGHT = 1.75;
/** Standing still, he turns to face the player (the camera looks from +x, +z). */
const FACE_PLAYER = Math.PI / 4;

/**
 * The farmer himself, out on his round of the yard: from the pets to the porch, the flowerbed,
 * the scarecrow and back. Tap him and he stops to wave.
 */
export function Farmer({ layout }: { layout: FarmLayout }) {
  const root = useRef<Group>(null);
  const motion = useRef<Motion>({ phase: 0, walk: 0, hop: 0, mood: 'calm', seed: 0.17, rest: 0, run: 0, look: 0 });
  const stops = useMemo(() => farmerStops(layout), [layout]);
  const clock = useRef(0);

  useFrame((_, frame) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(frame, 0.1);
    const m = motion.current;
    // a wave takes a moment; he stands still for it
    m.hop = Math.max(0, m.hop - dt / 1.5);
    if (m.hop === 0) clock.current += dt;
    const at = farmerAt(stops, clock.current);
    const walking = at.walking && m.hop === 0;
    m.walk += ((walking ? 1 : 0) - m.walk) * Math.min(1, dt * 5);
    if (walking) m.phase += ((dt * FARMER_SPEED) / (HEIGHT * 0.75)) * Math.PI * 2; // two steps to a stride
    g.position.set(at.x, 0, at.z);
    let turn = (walking ? at.yaw : FACE_PLAYER) - g.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    g.rotation.y += turn * Math.min(1, dt * 6);
  });

  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation();
        if (motion.current.hop === 0) motion.current.hop = 1;
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    >
      <Boundary fallback={null}>
        <Suspense fallback={null}>
          <group scale={HEIGHT}>
            <RiggedAnimal url="/models/farmer.glb" motion={motion} />
          </group>
        </Suspense>
      </Boundary>
    </group>
  );
}
