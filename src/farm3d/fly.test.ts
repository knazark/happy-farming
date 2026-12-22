import { describe, it, expect } from 'vitest';
import { flightPath, floatPath } from './fly';

describe('flightPath', () => {
  const from = { x: 400, y: 600 };
  const to = { x: 900, y: 40 };

  it('starts where the tap was and ends on the target', () => {
    const p = flightPath(from, to, 0, 5);
    expect(p[0]).toMatchObject({ x: 400, y: 600 });
    expect(p[p.length - 1]).toMatchObject({ x: 900, y: 40 });
  });

  it('first pops outwards, each piece its own way, before flying off', () => {
    const a = flightPath(from, to, 0, 5)[1];
    const b = flightPath(from, to, 3, 5)[1];
    expect(Math.hypot(a.x - from.x, a.y - from.y)).toBeGreaterThan(20);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(20);
  });

  it('shrinks as it lands', () => {
    const p = flightPath(from, to, 1, 5);
    expect(p[p.length - 1].scale).toBeLessThan(p[1].scale);
  });
});

describe('floatPath', () => {
  it('drifts upwards and fades out', () => {
    const p = floatPath({ x: 100, y: 300 }, 2, 4);
    expect(p[p.length - 1].y).toBeLessThan(300 - 50);
    expect(p[p.length - 1].opacity).toBe(0);
    expect(p[0].opacity).toBe(1);
  });
});
