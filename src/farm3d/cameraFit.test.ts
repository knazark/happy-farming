import { describe, it, expect } from 'vitest';
import { farmLayout } from './layout';
import { cameraFit, clampPan, cameraTarget } from './cameraFit';

const L = farmLayout(16, false);
const P = farmLayout(16, true);

describe('cameraFit', () => {
  it('landscape fits everything without pan', () => {
    const f = cameraFit(L, 1280, 800, false);
    expect(f.panMin).toBe(0);
    expect(f.panMax).toBe(0);
    expect(f.zoom).toBeGreaterThan(0);
    expect(f.origin).toEqual([L.bounds.cx, L.bounds.cz]);
  });
  it('a short portrait viewport needs pan and keeps plots tappable', () => {
    const f = cameraFit(P, 375, 300, true);
    expect(f.panMax).toBeGreaterThan(f.panMin);
    expect(f.zoom).toBeGreaterThanOrEqual(22); // px per scene unit: a 1.9-unit tile is > 40 px wide
  });
  it('portrait is centred on the field horizontally', () => {
    const f = cameraFit(P, 375, 300, true);
    expect(f.origin).toEqual([P.field.cx, P.field.cz]);
  });
  it('wider viewport gives larger zoom', () =>
    expect(cameraFit(P, 750, 600, true).zoom).toBeGreaterThan(cameraFit(P, 375, 300, true).zoom));
  it('a tall enough portrait viewport needs no pan', () => {
    const f = cameraFit(P, 375, 5000, true);
    expect(f.panMax).toBe(f.panMin);
  });
  it('pan is clamped after a resize shrinks the range', () => {
    const f = cameraFit(L, 1280, 800, false);
    expect(clampPan(5, f)).toBe(0);
    expect(clampPan(-5, f)).toBe(0);
    const p = cameraFit(P, 375, 300, true);
    expect(clampPan(999, p)).toBe(p.panMax);
    expect(clampPan(-999, p)).toBe(p.panMin);
  });
  it('panning moves the target down the screen diagonal', () => {
    const p = cameraFit(P, 375, 300, true);
    const [x0, z0] = cameraTarget(p, p.panMin);
    const [x1, z1] = cameraTarget(p, p.panMax);
    expect(x1 - x0).toBeGreaterThan(0);
    expect(x1 - x0).toBeCloseTo(z1 - z0);
  });
  it('a zero-size viewport does not produce NaN or Infinity', () => {
    const f = cameraFit(P, 0, 0, true);
    expect(Number.isFinite(f.zoom)).toBe(true);
    expect(Number.isFinite(f.panMin) && Number.isFinite(f.panMax)).toBe(true);
  });
});

describe('cameraFit on a real phone', () => {
  it('375x560 portrait shows field and pen together, no pan needed', () => {
    const f = cameraFit(P, 375, 560, true);
    expect(f.panMax).toBe(f.panMin);
    expect(f.zoom).toBeGreaterThanOrEqual(22);
  });
});
