import { describe, it, expect } from 'vitest';
import type { AnimalSlot } from '../types';
import { GROW_MS, maturity, babyLook } from './animalAge';

const slot = (bornAt?: number): AnimalSlot => ({ animalId: 'cow', lastCollectedAt: 0, feedsLeft: 3, ...(bornAt === undefined ? {} : { bornAt }) });

describe('maturity', () => {
  it('animals from before birthdays were recorded are grown-ups', () => {
    expect(maturity(slot(), 1_000_000)).toBe(1);
  });
  it('a newly bought animal is a baby and grows up steadily', () => {
    expect(maturity(slot(5000), 5000)).toBe(0);
    expect(maturity(slot(5000), 5000 + GROW_MS / 2)).toBeCloseTo(0.5);
    expect(maturity(slot(5000), 5000 + GROW_MS * 3)).toBe(1);
  });
  it('a clock that jumped back does not make a negative age', () => {
    expect(maturity(slot(5000), 100)).toBe(0);
  });
  it('bees do not grow: a hive is a hive', () => {
    expect(maturity({ ...slot(5000), animalId: 'bee' }, 5000)).toBe(1);
  });
});

describe('babyLook', () => {
  it('a baby is about half size with a big head, and playful', () => {
    const b = babyLook(0);
    expect(b.size).toBeGreaterThan(0.45);
    expect(b.size).toBeLessThan(0.65);
    expect(b.head).toBeGreaterThan(1.2);
    expect(b.playful).toBe(true);
  });
  it('a grown-up is itself', () => {
    expect(babyLook(1)).toEqual({ size: 1, head: 1, playful: false });
  });
  it('grows without ever shrinking', () => {
    let last = 0;
    for (let m = 0; m <= 1.0001; m += 0.05) {
      const s = babyLook(Math.min(1, m)).size;
      expect(s).toBeGreaterThanOrEqual(last);
      last = s;
    }
  });
});
