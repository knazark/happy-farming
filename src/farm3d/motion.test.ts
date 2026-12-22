import { describe, it, expect } from 'vitest';
import { damp, springStep, growthScale } from './motion';

describe('motion', () => {
  it('damp moves towards the target and never past it', () => {
    let v = 0;
    for (let i = 0; i < 200; i++) {
      const next = damp(v, 10, 8, 1 / 60);
      expect(next).toBeGreaterThanOrEqual(v);
      expect(next).toBeLessThanOrEqual(10);
      v = next;
    }
    expect(v).toBeCloseTo(10, 2);
  });
  it('damp is frame-rate independent', () => {
    let a = 0, b = 0;
    for (let i = 0; i < 60; i++) a = damp(a, 1, 6, 1 / 60);
    for (let i = 0; i < 20; i++) b = damp(b, 1, 6, 1 / 20);
    expect(a).toBeCloseTo(b, 5);
  });
  it('a spring overshoots, then settles on the target', () => {
    let s = { value: 0, velocity: 0 };
    let peak = 0;
    for (let i = 0; i < 600; i++) {
      s = springStep(s, 1, 1 / 60);
      peak = Math.max(peak, s.value);
    }
    expect(peak).toBeGreaterThan(1.02);
    expect(s.value).toBeCloseTo(1, 3);
    expect(s.velocity).toBeCloseTo(0, 3);
  });
  it('a long frame (tab was in the background) does not blow the spring up', () => {
    const s = springStep({ value: 0, velocity: 0 }, 1, 5);
    expect(Number.isFinite(s.value)).toBe(true);
    expect(Math.abs(s.value)).toBeLessThan(3);
  });
  it('plants grow continuously, not in jumps', () => {
    expect(growthScale(0)).toBeCloseTo(0.35);
    expect(growthScale(1)).toBeCloseTo(1);
    for (let p = 0; p < 1; p += 0.05) expect(growthScale(p + 0.05)).toBeGreaterThan(growthScale(p));
    expect(growthScale(-1)).toBeCloseTo(0.35);
    expect(growthScale(9)).toBeCloseTo(1);
  });
});
