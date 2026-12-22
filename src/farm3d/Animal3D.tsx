import { babyLook } from './animalAge';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import type { AnimalSlot } from '../types';
import { ANIMALS } from '../constants/animals';
import { getItemEmoji } from '../utils/items';
import type { AnimalStatus } from './animalStatus';
import { formatTime } from './plotVisual';
import type { Rect } from './layout';
import { ANIMAL_SCALE, RIGGED_HEIGHT, riggedUrl } from './models';
import { Boundary } from './ModelOrFallback';
import { RiggedAnimal } from './RiggedAnimal';
import { Critter, type Motion } from './Critter';
import { CRITTERS, stepPhase } from './critters';
import { Label } from './Label';
import { damp } from './motion';

const WALK_SPEED = 0.55;
const TIP_MS = 3000;

export function Animal3D({ slot, status, grown = 1, pen, start, rigged = true, onClick }: {
  slot: AnimalSlot;
  status: AnimalStatus;
  /** 0 newborn .. 1 grown-up. */
  grown?: number;
  pen: Rect;
  start: [number, number];
  /** Use the skinned Blender model when this species has one. */
  rigged?: boolean;
  onClick: () => void;
}) {
  const animal = ANIMALS[slot.animalId];
  const look = babyLook(grown);
  const scale = ANIMAL_SCALE[slot.animalId] * look.size;
  const playful = useRef(look.playful);
  useEffect(() => { playful.current = look.playful; }, [look.playful]);
  const plan = CRITTERS[slot.animalId];
  const skinned = rigged ? riggedUrl(slot.animalId) : null;
  const fixed = plan.kind === 'hive';
  const stride = (plan.kind === 'hive' ? 1 : plan.leg) * 1.5 * scale;
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const target = useRef<[number, number]>(start);
  const pause = useRef(0);
  const speed = useRef(0);
  const motion = useRef<Motion>({ phase: 0, walk: 0, hop: 0, mood: 'calm', seed: Math.abs(start[0] * 0.37 + start[1] * 0.61) % 1, rest: 0, run: 0 });
  const resting = useRef(false);
  const lean = useRef(0);
  const fast = plan.kind === 'quad' && !!plan.fast;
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
    const m = motion.current;
    m.mood = status.kind === 'ready' ? 'ready' : status.kind === 'hungry' ? 'hungry' : 'calm';
    m.hop = Math.max(0, m.hop - dt * 2.2);

    // Keep inside the fence even if the pen moved or shrank under us.
    const inset = 0.5 + scale * 0.4;
    const halfW = Math.max(0.1, pen.w / 2 - inset);
    const halfD = Math.max(0.1, pen.d / 2 - inset);
    g.position.x = MathUtils.clamp(g.position.x, pen.cx - halfW, pen.cx + halfW);
    g.position.z = MathUtils.clamp(g.position.z, pen.cz - halfD, pen.cz + halfD);

    const dx = target.current[0] - g.position.x;
    const dz = target.current[1] - g.position.z;
    const dist = Math.hypot(dx, dz);
    // An animal that wants attention stays where it is, so it is easy to tap; it still fidgets.
    const waiting = status.kind !== 'producing';
    const walking = !fixed && !waiting && pause.current <= 0 && dist > 0.08;
    if (walking) {
      // Ease into and out of a walk, slower when hungry, and slow down to arrive.
      // Those that can run do so when they have far to go.
      const run = fast && dist > 2.5 ? 2.1 : 1;
      const pace = WALK_SPEED * (0.6 + scale * 0.35) * run * Math.min(1, dist / 0.6 + 0.25);
      speed.current = damp(speed.current, pace, 3, dt);
      let turn = Math.atan2(dx, dz) - g.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      g.rotation.y += turn * (1 - Math.exp(-dt * 4));
      // Lean into the turn, like anything on legs does.
      lean.current = damp(lean.current, MathUtils.clamp(-turn * 0.35, -0.22, 0.22), 5, dt);
      // Step where it is facing, not straight at the target: it walks in arcs, like an animal.
      const step = speed.current * dt * Math.max(0.2, Math.cos(turn));
      g.position.x += Math.sin(g.rotation.y) * step;
      g.position.z += Math.cos(g.rotation.y) * step;
      m.phase = stepPhase(m.phase, step, stride);
    } else {
      speed.current = damp(speed.current, 0, 6, dt);
      lean.current = damp(lean.current, 0, 5, dt);
      // One that is waiting for you turns its face to you (the camera looks from +x, +z).
      if (waiting && !fixed) {
        let turn = Math.PI / 4 - g.rotation.y;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        g.rotation.y += turn * (1 - Math.exp(-dt * 3));
      }
      if (!fixed && !waiting) {
        if (pause.current <= 0) {
          // Young ones barely stop, never settle down, and now and then jump for joy.
          pause.current = playful.current ? 0.6 + Math.random() * 1.6 : 2 + Math.random() * 5;
          if (playful.current && Math.random() < 0.45) m.hop = 1;
          // Some stops are a proper rest: it lies or sits down, and stays a while longer.
          resting.current = !playful.current && Math.random() < 0.4;
          if (resting.current) pause.current += 5;
        }
        pause.current -= dt;
        if (pause.current <= 0) {
          target.current = [pen.cx + (Math.random() * 2 - 1) * halfW, pen.cz + (Math.random() * 2 - 1) * halfD];
        }
      }
    }
    m.walk = damp(m.walk, walking ? 1 : 0, 6, dt);
    m.run = damp(m.run, walking && fast && dist > 2.5 ? 1 : 0, 4, dt);
    // Up again a second before moving off, and at once when tapped.
    const settled = !walking && !waiting && resting.current && pause.current > 1 && m.hop === 0;
    m.rest = damp(m.rest, settled ? 1 : 0, 3.5, dt);

    // A tap makes it jump: stretch on the way up, squash on landing. Ready animals bounce on the spot.
    const air = Math.sin(m.hop * Math.PI);
    const eager = status.kind === 'ready' && !fixed ? Math.abs(Math.sin(t * 4 + m.seed * 6)) * 0.12 * scale : 0;
    b.position.y = air * 0.55 + eager;
    const stretch = m.hop > 0 ? 1 + air * 0.16 - (m.hop < 0.15 ? 0.12 : 0) : 1;
    b.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    b.rotation.z = lean.current;
  });

  return (
    <group
      ref={root}
      position={[start[0], 0, start[1]]}
      onClick={(e) => {
        e.stopPropagation();
        motion.current.hop = 1;
        resting.current = false;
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
          {skinned ? (
            // The Blender model, with the jointed animal standing in while it loads or if it fails.
            <Boundary key={skinned} fallback={<Critter id={slot.animalId} motion={motion} />}>
              <Suspense fallback={<Critter id={slot.animalId} motion={motion} />}>
                <group scale={(RIGGED_HEIGHT[slot.animalId] ?? ANIMAL_SCALE[slot.animalId]) / ANIMAL_SCALE[slot.animalId]}>
                  <RiggedAnimal url={skinned} motion={motion} head={look.head} />
                </group>
              </Suspense>
            </Boundary>
          ) : (
            <Critter id={slot.animalId} motion={motion} />
          )}
        </group>
      </group>
      {status.kind === 'ready' && (
        // A small bubble with the product, not a sign: the big badge got in the way.
        <Label position={[0, scale + 0.6, 0]} tone="ready" onClick={onClick}>
          <span className="f3d-dot">{animal.productEmoji}</span>
        </Label>
      )}
      {status.kind === 'hungry' && (
        <Label position={[0, scale + 0.6, 0]} tone="alert" onClick={onClick}>
          <span className="f3d-dot">{getItemEmoji(animal.feedCrop)}</span>
        </Label>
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
