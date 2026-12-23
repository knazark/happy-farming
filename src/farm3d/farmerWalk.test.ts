import { describe, it, expect } from 'vitest';
import { decorSpots, farmLayout, zoneRects } from './layout';
import { tractorRoute } from './groundShape';
import { FARMER_SPEED, farmerAt, farmerStops, roundTime } from './farmerWalk';

describe.each([false, true])('the farmer\'s round (portrait=%s)', (portrait) => {
  const L = farmLayout(16, portrait);
  const stops = farmerStops(L);
  const total = roundTime(stops);

  it('has a few places to stop at, each for a moment', () => {
    expect(stops.length).toBeGreaterThanOrEqual(3);
    for (const s of stops) expect(s.wait).toBeGreaterThan(1);
  });
  it('keeps off the tractor road, out of the beds and yards, and clear of everything standing in the yard', () => {
    const d = decorSpots(L);
    const zones = zoneRects(L);
    const road = tractorRoute(L);
    const things: [number, number, number][] = [
      [...d.haystack, 1.5], [...d.scarecrow, 0.9], [...d.flowerbed, 1.2], [...d.barrel, 0.8], [...d.kalyna, 0.9],
      [...d.doghouse, 1.1], [...d.well, 1.0], [...d.windmill, 1.6], [...d.house, 2.6],
    ];
    const gap = (x: number, z: number, r: { cx: number; cz: number; w: number; d: number }) =>
      Math.hypot(Math.max(0, Math.abs(x - r.cx) - r.w / 2), Math.max(0, Math.abs(z - r.cz) - r.d / 2));
    for (let t = 0; t < total; t += 0.1) {
      const p = farmerAt(stops, t);
      const where = `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
      for (const [tx, tz, r] of things) expect(Math.hypot(p.x - tx, p.z - tz), `thing, at ${where}`).toBeGreaterThan(r);
      for (const r of [L.field, L.pen, zones.poultry, zones.pigsty, zones.hutch, zones.apiary, zones.pets]) expect(gap(p.x, p.z, r), `yard, at ${where}`).toBeGreaterThan(0.3);
      // the tractor is 0.7 wide each side of the road's middle
      for (let i = 0; i < road.length - 1; i++) {
        const [ax, az] = road[i];
        const [bx, bz] = road[i + 1];
        const k = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
        expect(Math.hypot(p.x - ax - (bx - ax) * k, p.z - az - (bz - az) * k), `road, at ${where}`).toBeGreaterThan(1.0);
      }
    }
  });
  it('starts by standing at the first stop', () => {
    const p = farmerAt(stops, 0);
    expect([p.x, p.z]).toEqual([stops[0].x, stops[0].z]);
    expect(p.walking).toBe(false);
    expect(farmerAt(stops, stops[0].wait - 0.01).walking).toBe(false);
  });
  it('then walks to the next one, facing where he goes', () => {
    const p = farmerAt(stops, stops[0].wait + 0.5);
    expect(p.walking).toBe(true);
    const want = Math.atan2(stops[1].x - stops[0].x, stops[1].z - stops[0].z);
    expect(p.yaw).toBeCloseTo(want);
    expect(Math.hypot(p.x - stops[0].x, p.z - stops[0].z)).toBeCloseTo(FARMER_SPEED * 0.5);
  });
  it('never jumps: every moment is a step from the last, and the round closes on itself', () => {
    let last = farmerAt(stops, 0);
    for (let t = 0.05; t <= total + 0.05; t += 0.05) {
      const p = farmerAt(stops, t);
      expect(Math.hypot(p.x - last.x, p.z - last.z)).toBeLessThanOrEqual(FARMER_SPEED * 0.05 + 1e-6);
      last = p;
    }
    const again = farmerAt(stops, total * 3 + 0.2);
    const first = farmerAt(stops, 0.2);
    expect(again.x).toBeCloseTo(first.x);
    expect(again.z).toBeCloseTo(first.z);
  });
});
