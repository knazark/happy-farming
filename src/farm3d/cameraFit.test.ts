import { describe, it, expect } from 'vitest';
import { farmLayout } from './layout';
import { cameraFit, clampPan, clampPanX, cameraTarget, groundToScreen, PAN_SLACK } from './cameraFit';
import { decorSpots } from './layout';

const L = farmLayout(16, false);
const P = farmLayout(16, true);

describe('cameraFit', () => {
  it('landscape starts centred and lets the map be nudged a little every way', () => {
    const f = cameraFit(L, 1280, 800, false);
    expect(f.zoom).toBeGreaterThan(0);
    expect(f.panStart).toBe(0);
    expect(f.panMin).toBeCloseTo(-PAN_SLACK);
    expect(f.panMax).toBeCloseTo(PAN_SLACK);
    expect(f.panXMin).toBeCloseTo(-PAN_SLACK);
    expect(f.panXMax).toBeCloseTo(PAN_SLACK);
  });
  it('a short portrait viewport needs pan and keeps plots tappable', () => {
    const f = cameraFit(P, 375, 300, true);
    expect(f.panMax - f.panMin).toBeGreaterThan(2 * PAN_SLACK + 1); // real travel, not just the slack
    expect(f.panStart).toBeCloseTo(f.panMin + PAN_SLACK); // starts at the top, on the field
    expect(f.zoom).toBeGreaterThanOrEqual(22); // px per scene unit: a 1.9-unit tile is > 40 px wide
  });
  it('portrait is centred on the field horizontally', () => {
    const f = cameraFit(P, 375, 300, true);
    expect(f.origin).toEqual([P.field.cx, P.field.cz]);
  });
  it('wider viewport gives larger zoom', () =>
    expect(cameraFit(P, 750, 600, true).zoom).toBeGreaterThan(cameraFit(P, 375, 300, true).zoom));
  it('a tall enough portrait viewport only has the slack', () => {
    const f = cameraFit(P, 375, 5000, true);
    expect(f.panMax - f.panMin).toBeCloseTo(2 * PAN_SLACK);
    expect(f.panStart).toBeCloseTo((f.panMin + f.panMax) / 2);
  });
  it('pan is clamped after a resize shrinks the range', () => {
    const f = cameraFit(L, 1280, 800, false);
    expect(clampPan(99, f)).toBeCloseTo(PAN_SLACK);
    expect(clampPan(-99, f)).toBeCloseTo(-PAN_SLACK);
    expect(clampPanX(99, f)).toBeCloseTo(PAN_SLACK);
    expect(clampPanX(-99, f)).toBeCloseTo(-PAN_SLACK);
    const p = cameraFit(P, 375, 300, true);
    expect(clampPan(999, p)).toBe(p.panMax);
    expect(clampPan(-999, p)).toBe(p.panMin);
  });
  it('panning moves the target down the screen diagonal', () => {
    const p = cameraFit(P, 375, 300, true);
    const [x0, z0] = cameraTarget(p, p.panMin, 0);
    const [x1, z1] = cameraTarget(p, p.panMax, 0);
    expect(x1 - x0).toBeGreaterThan(0);
    expect(x1 - x0).toBeCloseTo(z1 - z0);
  });
  it('sideways pan moves the target straight across the screen', () => {
    const p = cameraFit(L, 1280, 800, false);
    const [ax, ay] = groundToScreen(...cameraTarget(p, 0, 0));
    const [bx, by] = groundToScreen(...cameraTarget(p, 0, 2));
    expect(bx - ax).toBeCloseTo(2);
    expect(by - ay).toBeCloseTo(0);
  });
  it('a zero-size viewport does not produce NaN or Infinity', () => {
    const f = cameraFit(P, 0, 0, true);
    expect(Number.isFinite(f.zoom)).toBe(true);
    expect(Number.isFinite(f.panMin) && Number.isFinite(f.panMax)).toBe(true);
  });
});

describe('cameraFit on a real phone', () => {
  it('375x560 portrait shows field and pen together: only the slack to move', () => {
    const f = cameraFit(P, 375, 560, true);
    expect(f.panMax - f.panMin).toBeCloseTo(2 * PAN_SLACK);
    expect(f.zoom).toBeGreaterThanOrEqual(22);
  });
});

describe('landscape framing', () => {
  it('puts the field in focus: field and pen fully on screen, field at least half the width', () => {
    const w = 1100, h = 620;
    const f = cameraFit(L, w, h, false);
    const [ox, oy] = groundToScreen(...cameraTarget(f, f.panStart, 0));
    const corners = (r: { cx: number; cz: number; w: number; d: number }): [number, number][] =>
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [r.cx + (a * r.w) / 2, r.cz + (b * r.d) / 2]);
    const px = ([x, z]: [number, number]) => (groundToScreen(x, z)[0] - ox) * f.zoom;
    const py = ([x, z]: [number, number]) => (groundToScreen(x, z)[1] - oy) * f.zoom;
    for (const p of [...corners(L.field), ...corners(L.pen)]) {
      expect(Math.abs(px(p)), `x of ${p}`).toBeLessThanOrEqual(w / 2);
      expect(Math.abs(py(p)), `y of ${p}`).toBeLessThanOrEqual(h / 2);
    }
    const fx = corners(L.field).map(px);
    expect((Math.max(...fx) - Math.min(...fx)) / w).toBeGreaterThanOrEqual(0.5);
    // The house behind the field still shows, so the farm does not float in empty grass.
    const house = decorSpots(L).house;
    expect(Math.abs(py(house))).toBeLessThanOrEqual(h / 2);
  });
});
