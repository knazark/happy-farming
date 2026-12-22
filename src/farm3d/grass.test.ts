import { describe, it, expect } from 'vitest';
import { farmLayout, decorSpots, type Rect } from './layout';
import { grassBlades } from './grass';

const inside = (x: number, z: number, r: Rect, pad: number) =>
  Math.abs(x - r.cx) < r.w / 2 + pad && Math.abs(z - r.cz) < r.d / 2 + pad;

describe('grassBlades', () => {
  for (const portrait of [false, true]) {
    it(`covers the meadow but never the field, pen, yard or pond (${portrait ? 'portrait' : 'landscape'})`, () => {
      const L = farmLayout(16, portrait);
      const d = decorSpots(L);
      const blades = grassBlades(L);
      expect(blades.length).toBeGreaterThan(2500);
      expect(blades.length).toBeLessThanOrEqual(16000);
      expect(Math.max(...blades.map((b) => b.h))).toBeGreaterThan(0.7);
      // Counted in plain loops and asserted once: an assertion per blade made this test slow enough to time out.
      const bad = blades.filter((b) =>
        inside(b.x, b.z, L.field, 0.4) || inside(b.x, b.z, L.pen, 0.4) || inside(b.x, b.z, d.petArea, 0.2) ||
        Math.hypot(b.x - d.pond[0], b.z - d.pond[1]) <= 3.2 || Math.hypot(b.x - d.house[0], b.z - d.house[1]) <= 2.6 ||
        !(b.h > 0.2 && b.h < 1.2));
      expect(bad).toEqual([]);
    });
  }
  it('the farm stands on a mown lawn: grass starts a step away and gets taller further out', () => {
    const L = farmLayout(16, false);
    const blades = grassBlades(L);
    const gap = (b: { x: number; z: number }) =>
      Math.hypot(Math.max(0, Math.abs(b.x - L.field.cx) - L.field.w / 2), Math.max(0, Math.abs(b.z - L.field.cz) - L.field.d / 2));
    expect(blades.filter((b) => gap(b) <= 1.2)).toEqual([]);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    // Yards and the farmstead ring the field, each with its own lawn, so "near" starts a little further out.
    const near = blades.filter((b) => gap(b) < 6).map((b) => b.h);
    const far = blades.filter((b) => gap(b) > 13).map((b) => b.h);
    expect(near.length).toBeGreaterThan(20);
    expect(far.length).toBeGreaterThan(20);
    expect(mean(far)).toBeGreaterThan(mean(near) * 1.4);
    expect(mean(near)).toBeLessThan(0.4);
  });
  it('is the same every time', () => {
    const L = farmLayout(16, false);
    expect(grassBlades(L)).toEqual(grassBlades(L));
  });
  for (const style of ['dense', 'tufts'] as const) {
    it(`the ${style} style also keeps off everything built`, () => {
      const L = farmLayout(16, false);
      const d = decorSpots(L);
      const blades = grassBlades(L, style);
      expect(blades.length).toBeGreaterThan(1500);
      expect(blades.length).toBeLessThanOrEqual(30000);
      const bad = blades.filter((b) =>
        inside(b.x, b.z, L.field, 0.4) || inside(b.x, b.z, L.pen, 0.4) || Math.hypot(b.x - d.house[0], b.z - d.house[1]) <= 2.6);
      expect(bad).toEqual([]);
    });
  }
  it('dense grass is short and even; tufts stand in separate clumps', () => {
    const L = farmLayout(16, false);
    const dense = grassBlades(L, 'dense');
    expect(Math.max(...dense.map((b) => b.h))).toBeLessThan(0.55);
    const tufts = grassBlades(L, 'tufts');
    expect(tufts.length).toBeLessThan(dense.length / 2);
  });
});
