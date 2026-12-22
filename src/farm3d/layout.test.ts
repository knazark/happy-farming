import { describe, it, expect } from 'vitest';
import { farmLayout, plotPosition, penSpot, CELL } from './layout';

describe('layout', () => {
  it('24 distinct plot positions inside the field', () => {
    const L = farmLayout(16, false);
    const ps = Array.from({ length: 24 }, (_, i) => plotPosition(i, L));
    expect(new Set(ps.map(String)).size).toBe(24);
    expect(ps[1][0] - ps[0][0]).toBeCloseTo(CELL);
    expect(ps[6][1] - ps[0][1]).toBeCloseTo(CELL);
    for (const [x, z] of ps) {
      expect(Math.abs(x - L.field.cx)).toBeLessThan(L.field.w / 2);
      expect(Math.abs(z - L.field.cz)).toBeLessThan(L.field.d / 2);
    }
  });
  it('pen is beside the field in landscape and below it in portrait', () => {
    const a = farmLayout(16, false), b = farmLayout(16, true);
    expect(a.pen.cx - a.pen.w / 2).toBeGreaterThan(a.field.cx + a.field.w / 2);
    expect(b.pen.cz - b.pen.d / 2).toBeGreaterThan(b.field.cz + b.field.d / 2);
  });
  it('pen grows with maxAnimals and keeps every animal inside', () => {
    const small = farmLayout(16, false), big = farmLayout(36, false);
    expect(big.pen.w).toBeGreaterThan(small.pen.w);
    const spots = new Set<string>();
    for (let i = 0; i < 36; i++) {
      const [x, z] = penSpot(i, 36, big.pen);
      spots.add(`${x},${z}`);
      expect(Math.abs(x - big.pen.cx)).toBeLessThanOrEqual(big.pen.w / 2 - 0.5 + 1e-9);
      expect(Math.abs(z - big.pen.cz)).toBeLessThanOrEqual(big.pen.d / 2 - 0.5 + 1e-9);
    }
    expect(spots.size).toBe(36);
  });
  it('bounds contain field and pen', () => {
    for (const portrait of [false, true]) {
      const L = farmLayout(16, portrait);
      for (const r of [L.field, L.pen]) {
        expect(r.cx - r.w / 2).toBeGreaterThan(L.bounds.cx - L.bounds.w / 2);
        expect(r.cx + r.w / 2).toBeLessThan(L.bounds.cx + L.bounds.w / 2);
        expect(r.cz - r.d / 2).toBeGreaterThan(L.bounds.cz - L.bounds.d / 2);
        expect(r.cz + r.d / 2).toBeLessThan(L.bounds.cz + L.bounds.d / 2);
      }
    }
  });
});
