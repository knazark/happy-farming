import { describe, it, expect } from 'vitest';
import { dragStart, dragMove, DRAG_THRESHOLD } from './dragPan';
import type { ViewModel, View } from './cameraFit';

const model: ViewModel = {
  extents: { minX: -50, maxX: 50, minY: -50, maxY: 50 },
  minZoom: 5, maxZoom: 80, start: { cx: 0, cy: 0, zoom: 20 },
};
const W = 400, H = 300;
const from: View = { cx: 0, cy: 0, zoom: 20 };
const start = () => dragStart(100, 100, from);

describe('dragPan', () => {
  it('a small movement is still a click', () => {
    const r = dragMove(start(), 100 + DRAG_THRESHOLD - 2, 100, 1, model, W, H);
    expect(r.drag?.moved).toBe(false);
    expect(r.view).toBeNull();
  });
  it('the map follows the finger: dragging left looks further right', () => {
    const r = dragMove(start(), 60, 100, 1, model, W, H);
    expect(r.drag?.moved).toBe(true);
    expect(r.view?.cx).toBeCloseTo(2); // 40 px at 20 px per unit
    expect(r.view?.cy).toBeCloseTo(0);
  });
  it('dragging up looks further down the screen', () => {
    const r = dragMove(start(), 100, 60, 1, model, W, H);
    expect(r.view?.cy).toBeCloseTo(-2);
    expect(r.view?.cx).toBeCloseTo(0);
  });
  it('the view stops at the edge of the farm', () => {
    const r = dragMove(start(), -100000, 100, 1, model, W, H);
    expect(r.view!.cx + W / 2 / 20).toBeCloseTo(50);
  });
  it('moving with no button held ends the drag instead of panning on hover', () => {
    const r = dragMove({ ...start(), moved: true }, 10, 10, 0, model, W, H);
    expect(r.drag).toBeNull();
    expect(r.view).toBeNull();
  });
  it('no drag in progress is a no-op', () => {
    expect(dragMove(null, 10, 10, 1, model, W, H)).toEqual({ drag: null, view: null });
  });
});
