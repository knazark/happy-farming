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
      expect(blades.length).toBeGreaterThan(9000);
      expect(blades.length).toBeLessThanOrEqual(30000);
      // Fine grass, not a field of spikes: most blades are short.
      const short = blades.filter((b) => b.h < 0.6).length;
      expect(short / blades.length).toBeGreaterThan(0.75);
      for (const b of blades) {
        expect(inside(b.x, b.z, L.field, 0.4)).toBe(false);
        expect(inside(b.x, b.z, L.pen, 0.4)).toBe(false);
        expect(inside(b.x, b.z, d.petArea, 0.2)).toBe(false);
        expect(Math.hypot(b.x - d.pond[0], b.z - d.pond[1])).toBeGreaterThan(3.2);
        expect(Math.hypot(b.x - d.house[0], b.z - d.house[1])).toBeGreaterThan(2.6);
        expect(b.h).toBeGreaterThan(0.2);
        expect(b.h).toBeLessThan(1.2);
      }
    });
  }
  it('is the same every time', () => {
    const L = farmLayout(16, false);
    expect(grassBlades(L)).toEqual(grassBlades(L));
  });
});
