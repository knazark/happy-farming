import { describe, it, expect } from 'vitest';
import { groupAnimals } from './AnimalCard';

describe('groupAnimals', () => {
  it('counts ready and hungry per species', () => {
    const groups = groupAnimals([
      { animalId: 'chicken', lastCollectedAt: 0, feedsLeft: 3 },       // ready at 180s
      { animalId: 'chicken', lastCollectedAt: 100_000, feedsLeft: 2 }, // still producing
      { animalId: 'chicken', lastCollectedAt: 0, feedsLeft: 0 },       // hungry, never ready
      { animalId: 'duck', lastCollectedAt: 0, feedsLeft: 1 },          // 240s, not ready
    ], 200_000, 0);
    expect(groups.map((g) => [g.animalId, g.count, g.readyCount, g.hungryCount, g.totalFeedsLeft]))
      .toEqual([['chicken', 3, 1, 1, 5], ['duck', 1, 0, 0, 1]]);
  });
  it('active feed halves production time', () => {
    const [g] = groupAnimals([{ animalId: 'duck', lastCollectedAt: 0, feedsLeft: 1 }], 120_000, 999_000);
    expect(g.readyCount).toBe(1);
  });
});
