import { ItemIcon } from '../components/ItemIcon';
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
import { inPond } from './pondShape';
import { herd, pushApart, type Body } from './herd';
import { attention, cheerDelay, lookYaw, petted } from './attention';

const WALK_SPEED = 0.55;
const TIP_MS = 3000;

export function Animal3D({ slot, status, grown = 1, pen, swim, start, rigged = true, quiet = false, onClick }: {
  slot: AnimalSlot;
  status: AnimalStatus;
  /** 0 newborn .. 1 grown-up. */
  grown?: number;
  pen: Rect;
  /** Centre of the pond, for those that swim. */
  swim?: [number, number];
  start: [number, number];
  /** Use the skinned Blender model when this species has one. */
  rigged?: boolean;
  /** Someone else's animal: it can be petted, but shows no timers. */
  quiet?: boolean;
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
  const motion = useRef<Motion>({ phase: 0, walk: 0, hop: 0, mood: 'calm', seed: Math.abs(start[0] * 0.37 + start[1] * 0.61) % 1, rest: 0, run: 0, look: 0 });
  const self = useRef<Body>({ x: start[0], z: start[1], r: 0.4, seed: 0 });
  useEffect(() => {
    const me = self.current;
    herd.add(me);
    return () => { herd.delete(me); };
  }, []);
  const seenTap = useRef(attention.tapAt);
  const cheerAt = useRef(0);
  const resting = useRef(false);
  const lean = useRef(0);
  const afloat = useRef(0);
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

    // Nobody stands inside anybody else: ease out of a neighbour's space.
    const me = self.current;
    me.r = scale * 0.5;
    me.seed = m.seed;
    me.x = g.position.x;
    me.z = g.position.z;
    const [pushX, pushZ] = fixed ? [0, 0] : pushApart(me, herd);
    const crowded = pushX !== 0 || pushZ !== 0;
    if (crowded) {
      const ease = Math.min(1, dt * 6);
      g.position.x += pushX * ease;
      g.position.z += pushZ * ease;
      // Where it was heading is taken: stop here instead of shoving.
      if (Math.hypot(target.current[0] - g.position.x, target.current[1] - g.position.z) < me.r * 3) {
        target.current = [g.position.x, g.position.z];
      }
    }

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

    // Curious: the head follows the player's pointer, or whoever was just petted.
    const nowMs = performance.now();
    const eye = nowMs < attention.until && !fixed ? lookYaw(g.position.x, g.position.z, g.rotation.y, attention.x, attention.z) : 0;
    m.look = damp(m.look, eye, 5, dt);
    // Joy spreads: when a neighbour is petted, this one jumps too, a beat later the further it is.
    if (attention.tapAt !== seenTap.current) {
      seenTap.current = attention.tapAt;
      const wait = fixed ? null : cheerDelay(Math.hypot(attention.tapX - g.position.x, attention.tapZ - g.position.z));
      cheerAt.current = wait === null ? 0 : attention.tapAt + wait * 1000;
    }
    if (cheerAt.current && nowMs >= cheerAt.current) {
      cheerAt.current = 0;
      if (m.hop === 0) m.hop = 1;
      resting.current = false;
    }

    // A tap makes it jump: stretch on the way up, squash on landing. Ready animals bounce on the spot.
    const air = Math.sin(m.hop * Math.PI);
    const eager = status.kind === 'ready' && !fixed ? Math.abs(Math.sin(t * 4 + m.seed * 6)) * 0.12 * scale : 0;
    // On the pond it swims: sunk to the belly, rocking on the water.
    const wet = !!swim && inPond(g.position.x - swim[0], g.position.z - swim[1], 0.1);
    afloat.current = damp(afloat.current, wet ? 1 : 0, 5, dt);
    const bob = afloat.current * (Math.sin(t * 2.2 + m.seed * 9) * 0.025 - 0.24 * scale);
    b.position.y = air * 0.55 + eager * (1 - afloat.current) + bob;
    b.rotation.x = afloat.current * Math.sin(t * 1.7 + m.seed * 5) * 0.05;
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
        if (root.current) {
          petted(root.current.position.x, root.current.position.z, performance.now());
          seenTap.current = attention.tapAt; // its own jump is already under way
        }
        if (status.kind === 'producing' && !quiet) setTip(true);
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
          <span className="f3d-dot"><ItemIcon id={`${slot.animalId}_product`} fallback={animal.productEmoji} /></span>
        </Label>
      )}
      {status.kind === 'hungry' && (
        <Label position={[0, scale + 0.6, 0]} tone="alert" onClick={onClick}>
          <span className="f3d-dot"><ItemIcon id={animal.feedCrop} fallback={getItemEmoji(animal.feedCrop)} /></span>
        </Label>
      )}
      {status.kind === 'producing' && tip && (
        <Label position={[0, scale + 0.55, 0]}>
          <span><ItemIcon id={`${slot.animalId}_product`} fallback={animal.productEmoji} /> {formatTime(status.remaining)}</span>
          <small><ItemIcon id={animal.feedCrop} fallback={getItemEmoji(animal.feedCrop)} /> ×{slot.feedsLeft ?? 0}</small>
        </Label>
      )}
    </group>
  );
}
