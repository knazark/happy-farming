import { describe, it, expect } from 'vitest';
import { LOOK_MAX, LOOK_RANGE, CHEER_RANGE, lookYaw, cheerDelay } from './attention';

describe('lookYaw', () => {
  it('is zero when the point is straight ahead', () => {
    expect(lookYaw(0, 0, 0, 0, 2)).toBeCloseTo(0);
  });
  it('turns towards +x for a point on that side, whatever way the animal faces', () => {
    expect(lookYaw(0, 0, 0, 1, 1)).toBeCloseTo(Math.PI / 4);
    expect(lookYaw(0, 0, Math.PI / 2, 2, -2)).toBeCloseTo(Math.PI / 4);
    expect(lookYaw(0, 0, 0, -1, 1)).toBeCloseTo(-Math.PI / 4);
  });
  it('never turns the head further than a neck allows', () => {
    expect(lookYaw(0, 0, 0, 2, -1)).toBeCloseTo(LOOK_MAX);
    expect(lookYaw(0, 0, 0, -2, -1)).toBeCloseTo(-LOOK_MAX);
  });
  it('ignores what is right behind, too far away, or under its own feet', () => {
    expect(lookYaw(0, 0, 0, 0.05, -3)).toBe(0);
    expect(lookYaw(0, 0, 0, LOOK_RANGE + 1, 0)).toBe(0);
    expect(lookYaw(0, 0, 0, 0.1, 0.1)).toBe(0);
  });
});

describe('cheerDelay', () => {
  it('reaches nearer neighbours first, like a wave', () => {
    expect(cheerDelay(1)!).toBeLessThan(cheerDelay(2.5)!);
    expect(cheerDelay(1)!).toBeGreaterThan(0);
  });
  it('leaves far animals alone', () => {
    expect(cheerDelay(CHEER_RANGE + 0.1)).toBeNull();
  });
});
