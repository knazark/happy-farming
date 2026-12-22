import type { AnimalSlot } from '../types';

/** How long an animal takes to grow up after it is bought. Looks only: it gives produce from day one. */
export const GROW_MS = 60 * 60 * 1000;

/** 0 newborn .. 1 grown. Animals bought before birthdays were recorded are grown-ups; a hive does not grow. */
export function maturity(slot: AnimalSlot, now: number): number {
  if (slot.bornAt === undefined || slot.animalId === 'bee') return 1;
  return Math.min(1, Math.max(0, (now - slot.bornAt) / GROW_MS));
}

export type BabyLook = {
  /** Body size against the grown animal. */
  size: number;
  /** Head size against the body: babies have big heads. */
  head: number;
  /** Young ones skip about instead of resting. */
  playful: boolean;
};

export function babyLook(m: number): BabyLook {
  const k = Math.min(1, Math.max(0, m));
  // Fast at first, then slowly filling out.
  const eased = 1 - (1 - k) * (1 - k);
  return { size: 0.55 + 0.45 * eased, head: 1.3 - 0.3 * eased, playful: k < 0.6 };
}
