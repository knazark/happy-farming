import { describe, it, expect } from 'vitest';
import { POND_REACH, inPond, pondOutline, pondRim } from './pondShape';

describe('pond shape', () => {
  it('is not a circle: the bank wanders in and out', () => {
    const r = Array.from({ length: 24 }, (_, i) => pondRim((i / 24) * Math.PI * 2));
    expect(Math.max(...r) - Math.min(...r)).toBeGreaterThan(0.4);
  });
  it('holds its middle and none of the far bank', () => {
    expect(inPond(0, 0)).toBe(true);
    expect(inPond(1, 0.5)).toBe(true);
    expect(inPond(POND_REACH + 0.1, 0)).toBe(false);
    expect(inPond(0, POND_REACH + 0.1)).toBe(false);
  });
  it('a margin keeps swimmers off the very edge', () => {
    const [x, z] = pondOutline(40, -0.1)[7];
    expect(inPond(x, z)).toBe(true);
    expect(inPond(x, z, 0.4)).toBe(false);
  });
  it('the outline closes on the rim and stays within reach', () => {
    const pts = pondOutline(48);
    expect(pts).toHaveLength(48);
    for (const [x, z] of pts) {
      expect(Math.hypot(x, z)).toBeLessThanOrEqual(POND_REACH);
      expect(inPond(x * 0.97, z * 0.97)).toBe(true);
      expect(inPond(x * 1.03, z * 1.03)).toBe(false);
    }
  });
});
