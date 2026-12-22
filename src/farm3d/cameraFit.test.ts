import { describe, it, expect } from 'vitest';
import { farmLayout, decorSpots, TILE, type Rect } from './layout';
import { viewModel, clampView, viewTarget, groundToScreen, zoomBy, type View } from './cameraFit';

const L = farmLayout(16, false);
const P = farmLayout(16, true);
const corners = (r: Rect): [number, number][] =>
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [r.cx + (a * r.w) / 2, r.cz + (b * r.d) / 2]);
/** Pixel offset of a ground point from the centre of the viewport. */
const px = (v: View, [x, z]: [number, number]) => {
  const [sx, sy] = groundToScreen(x, z);
  return [(sx - v.cx) * v.zoom, (sy - v.cy) * v.zoom];
};

describe('view model', () => {
  it('starts on the field, large: the whole field on screen and at least 70% of the width', () => {
    const w = 1100, h = 620;
    const m = viewModel(L, w, h, false);
    const v = clampView(m.start, m, w, h);
    const xs = corners(L.field).map((c) => px(v, c)[0]);
    for (const c of corners(L.field)) {
      expect(Math.abs(px(v, c)[0])).toBeLessThanOrEqual(w / 2);
      expect(Math.abs(px(v, c)[1])).toBeLessThanOrEqual(h / 2);
    }
    expect((Math.max(...xs) - Math.min(...xs)) / w).toBeGreaterThanOrEqual(0.7);
  });
  it('on a phone a plot is a comfortable tap target (at least 50 px across)', () => {
    const m = viewModel(P, 375, 560, true);
    expect(m.start.zoom * TILE).toBeGreaterThanOrEqual(50);
  });
  it('zooming all the way out shows field, pen and farmstead at once', () => {
    const w = 1100, h = 620;
    const m = viewModel(L, w, h, false);
    const v = clampView({ ...m.start, zoom: 0 }, m, w, h);
    expect(v.zoom).toBeCloseTo(m.minZoom);
    const d = decorSpots(L);
    for (const c of [...corners(L.field), ...corners(L.pen), d.house, d.pond, d.well]) {
      expect(Math.abs(px(v, c)[0]), `x ${c}`).toBeLessThanOrEqual(w / 2 + 1);
      expect(Math.abs(px(v, c)[1]), `y ${c}`).toBeLessThanOrEqual(h / 2 + 1);
    }
  });
  it('zoom is limited both ways and the start sits in between', () => {
    const m = viewModel(L, 1100, 620, false);
    expect(m.minZoom).toBeLessThanOrEqual(m.start.zoom);
    expect(m.maxZoom).toBeGreaterThan(m.start.zoom);
    expect(clampView({ ...m.start, zoom: 9999 }, m, 1100, 620).zoom).toBeCloseTo(m.maxZoom);
  });
  it('the map can be dragged to bring the pen to the middle, but not past the edge of the farm', () => {
    const w = 1100, h = 620;
    const m = viewModel(L, w, h, false);
    const [penX, penY] = groundToScreen(L.pen.cx, L.pen.cz);
    const toPen = clampView({ cx: penX, cy: penY, zoom: m.start.zoom }, m, w, h);
    expect(Math.abs(px(toPen, [L.pen.cx, L.pen.cz])[0])).toBeLessThan(w / 2 - 40);
    expect(Math.abs(px(toPen, [L.pen.cx, L.pen.cz])[1])).toBeLessThan(h / 2 - 40);
    const far = clampView({ cx: 9999, cy: -9999, zoom: m.start.zoom }, m, w, h);
    expect(far.cx + w / 2 / far.zoom).toBeCloseTo(m.extents.maxX);
    expect(far.cy - h / 2 / far.zoom).toBeCloseTo(m.extents.minY);
  });
  it('zooming keeps the view inside the farm', () => {
    const w = 1100, h = 620;
    const m = viewModel(L, w, h, false);
    const edge = clampView({ cx: 9999, cy: 9999, zoom: m.maxZoom }, m, w, h);
    const out = zoomBy(edge, 0.01, m, w, h);
    expect(out.zoom).toBeCloseTo(m.minZoom);
    expect(out.cx + w / 2 / out.zoom).toBeLessThanOrEqual(Math.max(m.extents.maxX, out.cx + w / 2 / out.zoom - 1e-9) + 1e-6);
    expect(out.cx).toBeCloseTo((m.extents.minX + m.extents.maxX) / 2, 0);
  });
  it('the camera target is the ground point under the centre of the view', () => {
    const v: View = { cx: 3.5, cy: -2.25, zoom: 40 };
    const [sx, sy] = groundToScreen(...viewTarget(v));
    expect(sx).toBeCloseTo(3.5);
    expect(sy).toBeCloseTo(-2.25);
  });
  it('a zero-size viewport does not produce NaN or Infinity', () => {
    const m = viewModel(P, 0, 0, true);
    const v = clampView(m.start, m, 0, 0);
    for (const n of [m.minZoom, m.maxZoom, v.cx, v.cy, v.zoom]) expect(Number.isFinite(n)).toBe(true);
  });
});
