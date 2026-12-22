import { describe, it, expect } from 'vitest';
import type { AnimalSlot } from '../types';
import { animalStatus, animalClickAction } from './animalStatus';

const slot = (o: Partial<AnimalSlot> = {}): AnimalSlot => ({ animalId: 'chicken', lastCollectedAt: 0, feedsLeft: 3, ...o });

describe('animalStatus', () => {
  it('hungry wins over ready', () => expect(animalStatus(slot({ feedsLeft: 0 }), 999_000, 0)).toEqual({ kind: 'hungry' }));
  it('ready at production time', () => expect(animalStatus(slot(), 180_000, 0)).toEqual({ kind: 'ready' }));
  it('producing', () => expect(animalStatus(slot(), 90_000, 0)).toEqual({ kind: 'producing', remaining: 90, progress: 0.5 }));
  it('active feed halves the time', () => expect(animalStatus(slot(), 90_000, 100_000)).toEqual({ kind: 'ready' }));
  it('collected in the future clamps progress to zero', () =>
    expect(animalStatus(slot({ lastCollectedAt: 50_000 }), 0, 0)).toEqual({ kind: 'producing', remaining: 180, progress: 0 }));
});

describe('animalClickAction', () => {
  it('ready animal is collected', () => expect(animalClickAction({ kind: 'ready' }, 0)).toBe('collect'));
  it('hungry animal is fed when feed is in stock', () => expect(animalClickAction({ kind: 'hungry' }, 1)).toBe('feed'));
  it('hungry animal without feed asks for feed', () => expect(animalClickAction({ kind: 'hungry' }, 0)).toBe('need-feed'));
  it('producing animal shows its timer', () =>
    expect(animalClickAction({ kind: 'producing', remaining: 5, progress: 0.5 }, 9)).toBe('info'));
});
