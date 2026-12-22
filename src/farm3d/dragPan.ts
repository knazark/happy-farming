import { clampPan, panForDrag, type Fit } from './cameraFit';

/** A press that moves less than this many pixels is a click, not a scroll. */
export const DRAG_THRESHOLD = 6;

export type Drag = { y: number; pan: number; moved: boolean };

export function dragStart(y: number, pan: number): Drag {
  return { y, pan, moved: false };
}

/**
 * Advances a scroll gesture. Returns the drag to keep (null = over) and the new pan,
 * or null when the camera should stay put.
 */
export function dragMove(drag: Drag | null, y: number, buttons: number, fit: Fit): { drag: Drag | null; pan: number | null } {
  if (!drag) return { drag: null, pan: null };
  // The button was released somewhere we could not see (outside the view): the gesture is over.
  if (buttons === 0) return { drag: null, pan: null };
  if (fit.panMax <= fit.panMin) return { drag, pan: null };
  const dy = y - drag.y;
  if (!drag.moved && Math.abs(dy) < DRAG_THRESHOLD) return { drag, pan: null };
  return { drag: { ...drag, moved: true }, pan: clampPan(drag.pan + panForDrag(dy, fit), fit) };
}
