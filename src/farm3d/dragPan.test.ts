import { describe, it, expect } from 'vitest';
import { dragStart, dragMove, DRAG_THRESHOLD } from './dragPan';
import type { Fit } from './cameraFit';

const fit: Fit = { zoom: 20, panMin: -5, panMax: 5, panXMin: -3, panXMax: 3, panStart: 0, origin: [0, 0] };
const start = () => dragStart(100, 100, { pan: 0, panX: 0 });

describe('dragPan', () => {
  it('a small movement is still a click', () => {
    const r = dragMove(start(), 100 + DRAG_THRESHOLD - 2, 100, 1, fit);
    expect(r.drag?.moved).toBe(false);
    expect(r.pan).toBeNull();
  });
  it('dragging up scrolls down, and marks the gesture as a scroll', () => {
    const r = dragMove(start(), 100, 60, 1, fit);
    expect(r.drag?.moved).toBe(true);
    expect(r.pan?.pan).toBeGreaterThan(0);
    expect(r.pan?.panX).toBeCloseTo(0);
  });
  it('dragging left moves the view right: the map follows the finger', () => {
    const r = dragMove(start(), 60, 100, 1, fit);
    expect(r.pan?.panX).toBeCloseTo(2); // 40 px at 20 px per unit
    expect(r.pan?.pan).toBeCloseTo(0);
  });
  it('pan is clamped on both axes', () => {
    expect(dragMove(start(), -5000, -5000, 1, fit).pan).toEqual({ pan: 5, panX: 3 });
    expect(dragMove(start(), 5000, 5000, 1, fit).pan).toEqual({ pan: -5, panX: -3 });
  });
  it('moving with no button held ends the drag instead of panning on hover', () => {
    const r = dragMove({ ...start(), moved: true }, 10, 10, 0, fit);
    expect(r.drag).toBeNull();
    expect(r.pan).toBeNull();
  });
  it('no drag in progress is a no-op', () => {
    expect(dragMove(null, 10, 10, 1, fit)).toEqual({ drag: null, pan: null });
  });
});
