import { describe, it, expect } from 'vitest';
import { farmLayout, zoneRects } from './layout';
import { FLAT_MARGIN, farmPaths, groundHeight } from './groundShape';

const inside = (x: number, z: number, r: { cx: number; cz: number; w: number; d: number }, shrink = 0) =>
  Math.abs(x - r.cx) < r.w / 2 - shrink && Math.abs(z - r.cz) < r.d / 2 - shrink;

describe.each([false, true])('terrain (portrait=%s)', (portrait) => {
  const L = farmLayout(16, portrait);
  const b = L.bounds;

  it('the farm itself is dead flat, a little past its edge too', () => {
    for (const [x, z] of [[b.cx, b.cz], [b.cx + b.w / 2, b.cz], [b.cx - b.w / 2 - FLAT_MARGIN + 0.1, b.cz + b.d / 2], [L.pen.cx, L.pen.cz]]) {
      expect(groundHeight(x, z, b)).toBe(0);
    }
  });
  it('hills rise beyond it, never dipping below the farm', () => {
    let highest = 0;
    for (let a = 0; a < 40; a++) {
      const x = b.cx + Math.cos(a) * (b.w / 2 + 22);
      const z = b.cz + Math.sin(a) * (b.d / 2 + 22);
      const h = groundHeight(x, z, b);
      expect(h).toBeGreaterThan(0);
      highest = Math.max(highest, h);
    }
    expect(highest).toBeGreaterThan(1.5);
  });
  it('the slope starts gently: no step where flat meets hill', () => {
    const x0 = b.cx + b.w / 2 + FLAT_MARGIN;
    for (let i = 0; i < 40; i++) {
      const a = groundHeight(x0 + i * 0.25, b.cz, b);
      const c = groundHeight(x0 + (i + 1) * 0.25, b.cz, b);
      expect(Math.abs(c - a)).toBeLessThan(0.2);
    }
  });
  it('paths join the farm together without crossing a bed or a yard', () => {
    const paths = farmPaths(L);
    const zones = zoneRects(L);
    expect(paths.length).toBeGreaterThanOrEqual(4);
    for (const path of paths) {
      expect(path.length).toBeGreaterThanOrEqual(2);
      for (const [x, z] of path) {
        expect(inside(x, z, b)).toBe(true);
        expect(inside(x, z, L.field, 0.3)).toBe(false);
        expect(inside(x, z, L.pen, 0.3)).toBe(false);
        expect(inside(x, z, zones.poultry, 0.3)).toBe(false);
        expect(inside(x, z, zones.pigsty, 0.3)).toBe(false);
      }
    }
  });
});
