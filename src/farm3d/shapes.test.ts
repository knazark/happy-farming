import { describe, it, expect } from 'vitest';
import { thatchRoof } from './shapes';

describe('thatchRoof', () => {
  const g = thatchRoof(5, 4, 1.8);
  const p = g.getAttribute('position');
  const pts = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);

  it('covers the footprint it was asked for', () => {
    expect(Math.max(...pts.map((v) => v[0]))).toBeCloseTo(2.5, 1);
    expect(Math.min(...pts.map((v) => v[0]))).toBeCloseTo(-2.5, 1);
    expect(Math.max(...pts.map((v) => v[2]))).toBeCloseTo(2, 1);
  });
  it('rises from the eaves to a ridge along the long side', () => {
    const top = Math.max(...pts.map((v) => v[1]));
    expect(top).toBeCloseTo(1.8, 1);
    const ridge = pts.filter((v) => v[1] > top - 0.05);
    expect(Math.max(...ridge.map((v) => Math.abs(v[2])))).toBeLessThan(0.5); // on the centre line
    expect(Math.max(...ridge.map((v) => v[0])) - Math.min(...ridge.map((v) => v[0]))).toBeGreaterThan(0.5); // a ridge, not a point
  });
  it('the eaves droop below where the roof starts, like heavy thatch', () => {
    const corners = pts.filter((v) => Math.abs(v[0]) > 2.4 && Math.abs(v[2]) > 1.9);
    expect(corners.length).toBeGreaterThan(0);
    for (const c of corners) expect(c[1]).toBeLessThan(0);
  });
  it('is not a pyramid of flat planes: the slope is curved', () => {
    // Halfway from the eave to the ridge the roof is higher than a straight line would be.
    const mid = pts.filter((v) => Math.abs(v[0]) < 0.3 && Math.abs(Math.abs(v[2]) - 1) < 0.12);
    expect(mid.length).toBeGreaterThan(0);
    for (const m of mid) expect(m[1]).toBeGreaterThan(0.9 * 1.02);
  });
  it('has normals and no broken numbers', () => {
    expect(g.getAttribute('normal')).toBeDefined();
    for (const v of pts) for (const n of v) expect(Number.isFinite(n)).toBe(true);
  });
});
