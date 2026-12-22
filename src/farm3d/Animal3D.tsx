import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import type { AnimalSlot } from '../types';
import { ANIMALS } from '../constants/animals';
import { getItemEmoji } from '../utils/items';
import type { AnimalStatus } from './animalStatus';
import { formatTime } from './plotVisual';
import type { Rect } from './layout';
import { ANIMAL_COLOR, ANIMAL_SCALE, modelUrl } from './models';
import { ModelOrFallback } from './ModelOrFallback';
import { Label } from './Label';
import { Mat } from './Mat';
import { damp } from './motion';

const WALK_SPEED = 0.55;
const TIP_MS = 3000;

/** Stand-in for an animal without its own model. Height 1, facing +Z, like the real models. */
function FallbackAnimal({ color }: { color: string }) {
  return (
    <group>
      <mesh castShadow position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.26, 0.4, 2, 7]} />
        <Mat color={color} />
      </mesh>
      <mesh castShadow position={[0, 0.78, 0.38]}>
        <icosahedronGeometry args={[0.2, 0]} />
        <Mat color={color} />
      </mesh>
      {[[-0.14, 0.24], [0.14, 0.24], [-0.14, -0.24], [0.14, -0.24]].map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 0.13, z]}>
          <cylinderGeometry args={[0.05, 0.05, 0.26, 5]} />
          <Mat color="#5d4037" />
        </mesh>
      ))}
    </group>
  );
}

export function Animal3D({ slot, status, pen, start, onClick }: {
  slot: AnimalSlot;
  status: AnimalStatus;
  pen: Rect;
  start: [number, number];
  onClick: () => void;
}) {
  const animal = ANIMALS[slot.animalId];
  const scale = ANIMAL_SCALE[slot.animalId];
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const target = useRef<[number, number]>(start);
  const pause = useRef(0);
  const hop = useRef(0);
  const speed = useRef(0);
  const [tip, setTip] = useState(false);

  useEffect(() => {
    if (!tip) return;
    const id = setTimeout(() => setTip(false), TIP_MS);
    return () => clearTimeout(id);
  }, [tip]);

  useFrame(({ clock }, dt) => {
    const g = root.current;
    const b = body.current;
    if (!g || !b) return;
    const t = clock.elapsedTime;
    // Keep inside the fence even if the pen moved or shrank under us.
    const inset = 0.5 + scale * 0.15;
    const halfW = Math.max(0.1, pen.w / 2 - inset);
    const halfD = Math.max(0.1, pen.d / 2 - inset);
    g.position.x = MathUtils.clamp(g.position.x, pen.cx - halfW, pen.cx + halfW);
    g.position.z = MathUtils.clamp(g.position.z, pen.cz - halfD, pen.cz + halfD);

    hop.current = Math.max(0, hop.current - dt * 2.2);
    const dx = target.current[0] - g.position.x;
    const dz = target.current[1] - g.position.z;
    const dist = Math.hypot(dx, dz);
    // An animal that wants attention stands still, so it is easy to tap.
    const waiting = status.kind !== 'producing';
    if (waiting) {
      b.position.y = Math.abs(Math.sin(t * 4)) * 0.1 * scale;
      b.rotation.x = 0;
      b.rotation.z = damp(b.rotation.z, 0, 8, dt);
    } else if (pause.current <= 0 && dist > 0.05) {
      g.position.x += (dx / dist) * dt * speed.current;
      g.position.z += (dz / dist) * dt * speed.current;
      let turn = Math.atan2(dx, dz) - g.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      g.rotation.y += turn * (1 - Math.exp(-dt * 5));
      speed.current = damp(speed.current, WALK_SPEED, 4, dt);
      b.position.y = Math.abs(Math.sin(t * 9)) * 0.05 * scale;
      b.rotation.x = Math.sin(t * 9) * 0.04;
      b.rotation.z = Math.sin(t * 4.5) * 0.09; // waddle
      b.rotation.y = damp(b.rotation.y, 0, 6, dt);
    } else {
      speed.current = 0;
      b.rotation.z = damp(b.rotation.z, 0, 8, dt);
      if (pause.current <= 0) pause.current = 1.2 + Math.random() * 2.5;
      pause.current -= dt;
      b.position.y = 0;
      b.rotation.x = Math.max(0, Math.sin(t * 5 + start[0])) * 0.3; // nibbling
      b.rotation.y = damp(b.rotation.y, Math.sin(t * 0.8 + start[1]) * 0.5, 3, dt); // looking around
      if (pause.current <= 0) {
        target.current = [
          pen.cx + (Math.random() * 2 - 1) * halfW,
          pen.cz + (Math.random() * 2 - 1) * halfD,
        ];
      }
    }
    // A tap makes it jump: stretch on the way up, squash on landing; otherwise it just breathes.
    const air = Math.sin(hop.current * Math.PI);
    b.position.y += air * 0.5;
    const breathe = 1 + Math.sin(t * 2 + start[1]) * 0.015;
    const stretch = hop.current > 0 ? 1 + air * 0.16 - (hop.current < 0.15 ? 0.12 : 0) : breathe;
    b.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
  });

  return (
    <group
      ref={root}
      position={[start[0], 0, start[1]]}
      onClick={(e) => {
        e.stopPropagation();
        hop.current = 1;
        if (status.kind === 'producing') setTip(true);
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={body}>
        <group scale={scale}>
          <ModelOrFallback
            url={modelUrl(slot.animalId)}
            fallback={<FallbackAnimal color={ANIMAL_COLOR[slot.animalId]} />}
          />
        </group>
      </group>
      {status.kind === 'ready' && (
        <Label position={[0, scale + 0.55, 0]} tone="ready" onClick={onClick}>{animal.productEmoji}</Label>
      )}
      {status.kind === 'hungry' && (
        <Label position={[0, scale + 0.55, 0]} tone="alert" onClick={onClick}>{getItemEmoji(animal.feedCrop)}❗</Label>
      )}
      {status.kind === 'producing' && tip && (
        <Label position={[0, scale + 0.55, 0]}>
          <span>{animal.productEmoji} {formatTime(status.remaining)}</span>
          <small>{getItemEmoji(animal.feedCrop)} ×{slot.feedsLeft ?? 0}</small>
        </Label>
      )}
    </group>
  );
}
