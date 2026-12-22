import { describe, it, expect } from 'vitest';
import { dragStart, dragMove, DRAG_THRESHOLD } from './dragPan';
import type { Fit } from './cameraFit';

const fit: Fit = { zoom: 20, panMin: -5, panMax: 5, origin: [0, 0] };

describe('dragPan', () => {
  it('a small movement is still a click', () => {
    const r = dragMove(dragStart(100, 0), 100 + DRAG_THRESHOLD - 1, 1, fit);
    expect(r.drag?.moved).toBe(false);
    expect(r.pan).toBeNull();
  });
  it('dragging the finger up scrolls down, and marks the gesture as a scroll', () => {
    const r = dragMove(dragStart(100, 0), 60, 1, fit);
    expect(r.drag?.moved).toBe(true);
    expect(r.pan).toBeGreaterThan(0);
  });
  it('pan is clamped to the range', () => {
    expect(dragMove(dragStart(100, 0), -5000, 1, fit).pan).toBe(5);
    expect(dragMove(dragStart(100, 0), 5000, 1, fit).pan).toBe(-5);
  });
  it('moving with no button held ends the drag instead of panning on hover', () => {
    const r = dragMove({ y: 100, pan: 0, moved: true }, 10, 0, fit);
    expect(r.drag).toBeNull();
    expect(r.pan).toBeNull();
  });
  it('no drag in progress is a no-op', () => {
    expect(dragMove(null, 10, 1, fit)).toEqual({ drag: null, pan: null });
  });
  it('nothing scrolls when the view has no pan range', () => {
    const fixed: Fit = { ...fit, panMin: 0, panMax: 0 };
    const r = dragMove(dragStart(100, 0), 0, 1, fixed);
    expect(r.pan).toBeNull();
    expect(r.drag?.moved).toBe(false);
  });
});
