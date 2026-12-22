import type { AnimalId } from '../types';

/**
 * Body plans. Animals are assembled from separate, jointed parts (body, head, legs, tail, ears,
 * wings) so that they can actually walk, look around, graze and blink, instead of sliding about
 * as one rigid shape. All sizes are relative to a height of about 1; `models.ANIMAL_SCALE` sizes
 * each species in the scene.
 */
export type Gait = 'walk' | 'hop';

export type Quad = {
  kind: 'quad';
  /** Body length, height, width. */
  body: [number, number, number];
  leg: number;
  legWidth: number;
  color: string;
  legColor: string;
  head: number;
  /** How far the muzzle sticks out, and its colour. */
  snout: number;
  snoutColor: string;
  ears: 'floppy' | 'pointy' | 'long' | 'side';
  earColor: string;
  tail: 'tuft' | 'curl' | 'puff' | 'hair' | 'long' | 'short';
  tailColor: string;
  horns?: string;
  /** Large patches of a second colour on the body (cow, dog). */
  patches?: string;
  /** Lumpy fleece over the body (sheep). */
  wool?: boolean;
  mane?: string;
  beard?: boolean;
  /** Sits upright when resting (cat, dog, rabbit). */
  sits?: boolean;
  /** How it moves: an ordinary walk, or hopping with both hind legs together. */
  gait?: Gait;
  /** Breaks into a run when it has far to go. */
  fast?: boolean;
};

export type Bird = {
  kind: 'bird';
  /** Body length, height, width. */
  body: [number, number, number];
  color: string;
  wingColor: string;
  neck: number;
  head: number;
  beak: number;
  beakColor: string;
  legColor: string;
  leg: number;
  comb?: string;
  wattle?: string;
  /** A fanned tail (turkey). */
  fan?: string;
};

export type Hive = { kind: 'hive'; color: string };

export type Critter = Quad | Bird | Hive;

export const CRITTERS: Record<AnimalId, Critter> = {
  chicken: { kind: 'bird', body: [0.6, 0.5, 0.48], color: '#fff6e3', wingColor: '#f0dfbe', neck: 0.22, head: 0.2, beak: 0.13, beakColor: '#ffa726', legColor: '#ffa726', leg: 0.24, comb: '#e53935', wattle: '#e53935' },
  duck: { kind: 'bird', body: [0.68, 0.42, 0.46], color: '#fafafa', wingColor: '#e6e6e6', neck: 0.26, head: 0.2, beak: 0.2, beakColor: '#ff9800', legColor: '#ff9800', leg: 0.16 },
  goose: { kind: 'bird', body: [0.72, 0.46, 0.46], color: '#ffffff', wingColor: '#dfe6ee', neck: 0.5, head: 0.19, beak: 0.18, beakColor: '#ff8f00', legColor: '#ff8f00', leg: 0.24 },
  turkey: { kind: 'bird', body: [0.7, 0.56, 0.56], color: '#5d4037', wingColor: '#795548', neck: 0.3, head: 0.17, beak: 0.12, beakColor: '#ffcc80', legColor: '#bca08a', leg: 0.26, wattle: '#d32f2f', fan: '#8d6e63' },
  rabbit: { kind: 'quad', body: [0.55, 0.42, 0.4], leg: 0.16, legWidth: 0.07, color: '#b79b8c', legColor: '#a48878', head: 0.26, snout: 0.08, snoutColor: '#e9dcd4', ears: 'long', earColor: '#f3b9c0', tail: 'puff', tailColor: '#ffffff', sits: true, gait: 'hop' },
  cat: { kind: 'quad', body: [0.62, 0.34, 0.3], leg: 0.24, legWidth: 0.06, color: '#f59a2e', legColor: '#f8f1e7', head: 0.27, snout: 0.06, snoutColor: '#fff3e0', ears: 'pointy', earColor: '#f59a2e', tail: 'long', tailColor: '#e0831d', sits: true, fast: true },
  dog: { kind: 'quad', body: [0.74, 0.4, 0.36], leg: 0.32, legWidth: 0.075, color: '#f5efe6', legColor: '#f5efe6', head: 0.3, snout: 0.17, snoutColor: '#f5efe6', ears: 'floppy', earColor: '#8d5a3b', tail: 'long', tailColor: '#f5efe6', patches: '#a9683b', sits: true, fast: true },
  sheep: { kind: 'quad', body: [0.8, 0.56, 0.56], leg: 0.28, legWidth: 0.07, color: '#f4f1ea', legColor: '#3e3a3a', head: 0.25, snout: 0.12, snoutColor: '#3e3a3a', ears: 'side', earColor: '#3e3a3a', tail: 'short', tailColor: '#f4f1ea', wool: true },
  goat: { kind: 'quad', body: [0.78, 0.44, 0.4], leg: 0.4, legWidth: 0.065, color: '#f1ece4', legColor: '#d9d0c3', head: 0.25, snout: 0.15, snoutColor: '#e7ded2', ears: 'side', earColor: '#d9d0c3', tail: 'short', tailColor: '#f1ece4', horns: '#8d7b6a', beard: true },
  pig: { kind: 'quad', body: [0.86, 0.54, 0.54], leg: 0.22, legWidth: 0.1, color: '#f6a5b6', legColor: '#e88ea1', head: 0.34, snout: 0.12, snoutColor: '#ef8fa3', ears: 'floppy', earColor: '#ef8fa3', tail: 'curl', tailColor: '#ef8fa3' },
  cow: { kind: 'quad', body: [1.0, 0.56, 0.5], leg: 0.4, legWidth: 0.09, color: '#fbfaf7', legColor: '#fbfaf7', head: 0.32, snout: 0.16, snoutColor: '#f4b6c0', ears: 'side', earColor: '#2f2b2b', tail: 'tuft', tailColor: '#2f2b2b', horns: '#e8dcc0', patches: '#2f2b2b' },
  horse: { kind: 'quad', body: [1.0, 0.5, 0.42], leg: 0.52, legWidth: 0.075, color: '#9a5f3c', legColor: '#6b3f26', head: 0.3, snout: 0.24, snoutColor: '#7c4a2d', ears: 'pointy', earColor: '#9a5f3c', tail: 'hair', tailColor: '#3b2416', mane: '#3b2416', fast: true },
  bee: { kind: 'hive', color: '#d8b15a' },
};

/** Advances a walk cycle: one full turn of the phase per two strides covered. */
export function stepPhase(phase: number, distance: number, stride: number): number {
  return phase + (distance / (stride * 2)) * Math.PI * 2;
}

/** Eye openness in [0, 1]: open, with a short blink every few seconds, offset per animal. */
export function blink(time: number, seed: number): number {
  const cycle = (time * 0.27 + seed * 3.7) % 1;
  return cycle > 0.955 ? 0.1 : 1;
}

/**
 * Angles of one leg of a four-legged animal. Legs are 0 front-left, 1 front-right, 2 back-left,
 * 3 back-right. `walk` is 0 standing .. 1 moving; `rest` is 0 up .. 1 lying down.
 * The hip swings the whole leg; the knee only bends backwards, lifting the foot as the leg
 * comes forward. Lying down folds the legs under the body.
 */
export function legPose(phase: number, leg: 0 | 1 | 2 | 3, gait: Gait, walk: number, rest: number): { hip: number; knee: number } {
  const front = leg < 2;
  // Walk: diagonal pairs together. Hop: front pair against hind pair.
  const offset = gait === 'hop' ? (front ? 0 : Math.PI) : leg === 0 || leg === 3 ? 0 : Math.PI;
  const swing = Math.sin(phase + offset);
  const reach = gait === 'hop' ? 0.8 : 0.62;
  const lift = Math.max(0, Math.cos(phase + offset)) * 0.95;
  const up = 1 - rest;
  const hip = swing * reach * walk * up + rest * (front ? 1.25 : -1.25);
  const knee = lift * walk * up + rest * 2.3;
  // Exact zeros when standing, so a still animal has perfectly straight legs.
  return { hip: hip === 0 ? 0 : hip, knee: knee === 0 ? 0 : knee };
}

/** True for a stretch of every cycle while the animal is standing: time to graze or peck. */
export function feeding(t: number, seed: number, walk: number): boolean {
  return walk < 0.15 && (t * 0.085 + seed * 1.9) % 1 > 0.5;
}
