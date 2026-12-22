import { describe, it, expect } from 'vitest';
import { pushApart, type Body } from './herd';

const body = (x: number, z: number, r = 0.5, seed = 0.1): Body => ({ x, z, r, seed });

describe('pushApart', () => {
  it('leaves an animal alone when nobody is in its space', () => {
    const me = body(0, 0);
    expect(pushApart(me, [me, body(2, 0)])).toEqual([0, 0]);
  });
  it('moves it straight away from one that overlaps, by half the overlap', () => {
    const me = body(0, 0);
    const [dx, dz] = pushApart(me, [me, body(0.6, 0)]);
    expect(dx).toBeCloseTo(-0.2);
    expect(dz).toBeCloseTo(0);
  });
  it('adds up the pushes of several neighbours', () => {
    const me = body(0, 0);
    const [dx, dz] = pushApart(me, [body(0.6, 0), body(0, 0.6), me]);
    expect(dx).toBeCloseTo(-0.2);
    expect(dz).toBeCloseTo(-0.2);
  });
  it('two animals on the very same spot still part, in opposite directions', () => {
    const a = body(1, 1, 0.5, 0.1);
    const b = body(1, 1, 0.5, 0.6);
    const pa = pushApart(a, [a, b]);
    const pb = pushApart(b, [a, b]);
    expect(Math.hypot(...pa)).toBeGreaterThan(0.1);
    expect(pa[0]).toBeCloseTo(-pb[0]);
    expect(pa[1]).toBeCloseTo(-pb[1]);
  });
});
