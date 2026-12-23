import { describe, it, expect } from 'vitest';
import { decorSpots, farmLayout, zoneRects } from './layout';
import { FLAT_MARGIN, PATH_HALF, farmPaths, groundHeight, routeLength, routePoint, smoothPath, tractorRoute } from './groundShape';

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
  it('paths keep clear of every fence, yard, bed and thing along their whole width', () => {
    const paths = farmPaths(L);
    const zones = zoneRects(L);
    const d = decorSpots(L);
    const fenced = [L.pen, zones.poultry, zones.pigsty, zones.hutch, zones.apiary];
    const things: [number, number, number][] = [
      [...d.haystack, 1.5], [...d.scarecrow, 0.9], [...d.flowerbed, 1.2], [...d.barrel, 0.8], [...d.kalyna, 0.9],
      [...d.doghouse, 1.1], [...d.well, 1.0], [...d.windmill, 1.6], [...d.house, 2.6],
    ];
    const gap = (x: number, z: number, r: { cx: number; cz: number; w: number; d: number }) =>
      Math.hypot(Math.max(0, Math.abs(x - r.cx) - r.w / 2), Math.max(0, Math.abs(z - r.cz) - r.d / 2));
    expect(paths.length).toBeGreaterThanOrEqual(4);
    for (const path of paths) {
      const line = smoothPath(path);
      expect(line.length).toBeGreaterThan(path.length);
      for (const [x, z] of line) {
        expect(inside(x, z, b)).toBe(true);
        // the soft edge of a path reaches PATH_HALF from its middle
        for (const r of fenced) expect(gap(x, z, r), `fence at ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(PATH_HALF + 0.1);
        expect(gap(x, z, L.field), 'bed').toBeGreaterThan(0.3);
        for (const [tx, tz, r] of things) expect(Math.hypot(x - tx, z - tz), `thing at ${tx.toFixed(1)},${tz.toFixed(1)}`).toBeGreaterThan(r);
      }
    }
  });
});

describe('routePoint', () => {
  const L = farmLayout(16, false);
  const ring = tractorRoute(L);
  const length = routeLength(ring);

  it('the tractor road is the closed ring round the garden', () => {
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    expect(length).toBeGreaterThan(2 * (L.field.w + L.field.d));
  });
  it('a full lap comes back to where it started', () => {
    const a = routePoint(ring, 0);
    const b = routePoint(ring, length);
    expect(b.x).toBeCloseTo(a.x);
    expect(b.z).toBeCloseTo(a.z);
  });
  it('sets off along the back of the garden, nose first', () => {
    const p = routePoint(ring, 3);
    const q = routePoint(ring, 3.5);
    expect(q.x).toBeGreaterThan(p.x);
    expect(p.yaw).toBeCloseTo(0, 1);
  });
  it('the road keeps a tractor\'s width clear of the porch and its step', () => {
    const d = decorSpots(L);
    // the porch step reaches 3.15 in front of the house's middle; the tractor is 0.7 wide each side
    const porchEnd = d.house[1] + 3.15;
    for (const [x, z] of ring) {
      if (Math.abs(x - (d.house[0] - 1.1)) < 1.6) expect(z - porchEnd).toBeGreaterThan(0.7);
    }
  });
  it('never leaves the road, whatever the distance', () => {
    for (const dist of [-4, 0.1, length * 0.37, length * 3.2]) {
      const p = routePoint(ring, dist);
      const near = Math.min(...ring.map(([x, z]) => Math.hypot(p.x - x, p.z - z)));
      expect(near).toBeLessThan(1.5);
    }
  });
});
