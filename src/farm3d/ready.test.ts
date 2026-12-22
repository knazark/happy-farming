import { describe, it, expect } from 'vitest';
import type { AnimalSlot, PlotState } from '../types';
import { readySummary } from './ready';

const plots: PlotState[] = [
  { status: 'ready', cropId: 'wheat' },
  { status: 'growing', cropId: 'corn', plantedAt: 0, growthTime: 300 },
  { status: 'ready', cropId: 'wheat' },
  { status: 'wood_ready' },
  { status: 'empty' },
  { status: 'locked' },
  { status: 'ready', cropId: 'carrot' },
];
const animals: AnimalSlot[] = [
  { animalId: 'chicken', lastCollectedAt: 0, feedsLeft: 3 }, // ready at 180 s
  { animalId: 'cow', lastCollectedAt: 0, feedsLeft: 0 }, // hungry
  { animalId: 'chicken', lastCollectedAt: 190_000, feedsLeft: 2 }, // still producing
  { animalId: 'duck', lastCollectedAt: 0, feedsLeft: 1 }, // 240 s: not yet at 200 s
];

describe('readySummary', () => {
  const s = readySummary(plots, animals, 200_000, 0);
  it('counts what can be collected right now, grouped by what it is', () => {
    expect(s.items).toEqual([
      { emoji: '🌾', count: 2 },
      { emoji: '🥕', count: 1 },
      { emoji: '🪵', count: 1 },
      { emoji: '🥚', count: 1 },
    ]);
    expect(s.total).toBe(5);
  });
  it('counts hungry animals separately: they need the player too', () => {
    expect(s.hungry).toBe(1);
  });
  it('lists where to go, plots first, in order', () => {
    expect(s.targets).toEqual([
      { kind: 'plot', index: 0 },
      { kind: 'plot', index: 2 },
      { kind: 'plot', index: 3 },
      { kind: 'plot', index: 6 },
      { kind: 'animal', index: 0 },
    ]);
  });
  it('nothing ready gives an empty summary', () => {
    const none = readySummary([{ status: 'empty' }], [], 0, 0);
    expect(none).toEqual({ items: [], total: 0, hungry: 0, targets: [] });
  });
});
