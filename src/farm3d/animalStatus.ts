import type { AnimalSlot } from '../types';
import { ANIMALS } from '../constants/animals';

export type AnimalStatus =
  | { kind: 'hungry' }
  | { kind: 'ready' }
  | { kind: 'producing'; remaining: number; progress: number };

export function animalStatus(slot: AnimalSlot, now: number, feedActiveUntil: number): AnimalStatus {
  if ((slot.feedsLeft ?? 0) <= 0) return { kind: 'hungry' };
  const base = ANIMALS[slot.animalId].productionTime;
  const total = now < feedActiveUntil ? base * 0.5 : base;
  const elapsed = Math.max(0, (now - slot.lastCollectedAt) / 1000);
  if (elapsed >= total) return { kind: 'ready' };
  return { kind: 'producing', remaining: total - elapsed, progress: elapsed / total };
}

export type AnimalClickAction = 'collect' | 'feed' | 'need-feed' | 'info';

/** What a click on one animal does, given how much of its feed crop is in the inventory. */
export function animalClickAction(status: AnimalStatus, feedInStock: number): AnimalClickAction {
  if (status.kind === 'ready') return 'collect';
  if (status.kind === 'hungry') return feedInStock >= 1 ? 'feed' : 'need-feed';
  return 'info';
}
