import { describe, it, expect } from 'vitest';
import { cropChoices } from './cropChoices';

const base = { level: 12, season: 'summer' as const, coins: 5000, free: false };

describe('cropChoices', () => {
  it('splits crops into plantable now and not available, keeping every crop exactly once', () => {
    const c = cropChoices(base);
    const ids = [...c.available.map((x) => x.crop.id), ...c.unavailable.map((x) => x.crop.id)];
    expect(new Set(ids).size).toBe(20);
    expect(ids.length).toBe(20);
  });
  it('a crop of another season is unavailable, with the season as the reason', () => {
    const c = cropChoices({ ...base, season: 'spring' });
    const tomato = c.unavailable.find((x) => x.crop.id === 'tomato');
    expect(tomato?.reason).toBe('season');
    expect(c.available.some((x) => x.crop.id === 'tomato')).toBe(false);
  });
  it('a crop above the player level is unavailable as locked', () => {
    const c = cropChoices({ ...base, level: 1 });
    expect(c.available.every((x) => x.crop.unlockLevel <= 1)).toBe(true);
    expect(c.unavailable.some((x) => x.reason === 'level')).toBe(true);
  });
  it('a crop the player cannot pay for stays visible but is marked, with what is missing', () => {
    const c = cropChoices({ ...base, coins: 6 });
    const wheat = c.available.find((x) => x.crop.id === 'wheat')!;
    const corn = c.available.find((x) => x.crop.id === 'corn')!;
    expect(wheat.affordable).toBe(true);
    expect(corn.affordable).toBe(false);
    expect(corn.missing).toBe(corn.crop.seedPrice - 6);
  });
  it('auto-planting ignores the price', () => {
    const c = cropChoices({ ...base, coins: 0, free: true });
    expect(c.available.every((x) => x.affordable)).toBe(true);
  });
  it('marks the most profitable per minute and the fastest among affordable crops', () => {
    const c = cropChoices(base);
    const best = c.available.filter((x) => x.best);
    const fastest = c.available.filter((x) => x.fastest);
    expect(best.length).toBe(1);
    expect(fastest.length).toBe(1);
    const rate = (x: (typeof c.available)[number]) => (x.crop.sellPrice - x.crop.seedPrice) / x.crop.growthTime;
    expect(Math.max(...c.available.map(rate))).toBeCloseTo(rate(best[0]));
    expect(Math.min(...c.available.map((x) => x.crop.growthTime))).toBe(fastest[0].crop.growthTime);
  });
  it('nothing is marked when nothing can be afforded', () => {
    const c = cropChoices({ ...base, coins: 0 });
    expect(c.available.some((x) => x.best || x.fastest)).toBe(false);
  });
  it('flags crops that grow faster this season', () => {
    const c = cropChoices({ ...base, season: 'spring' });
    expect(c.available.find((x) => x.crop.id === 'carrot')?.seasonBonus).toBe(true);
    expect(c.available.find((x) => x.crop.id === 'wheat')?.seasonBonus).toBe(false);
  });
});
