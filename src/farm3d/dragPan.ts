import { clampPan, clampPanX, panForDrag, panXForDrag, type Fit } from './cameraFit';

/** A press that moves less than this many pixels is a click, not a drag of the map. */
export const DRAG_THRESHOLD = 6;

export type Pan = { pan: number; panX: number };
export type Drag = { x: number; y: number; from: Pan; moved: boolean };

export function dragStart(x: number, y: number, from: Pan): Drag {
  return { x, y, from, moved: false };
}

/**
 * Advances a drag of the map. Returns the drag to keep (null = over) and the new pan,
 * or null when the camera should stay put.
 */
export function dragMove(drag: Drag | null, x: number, y: number, buttons: number, fit: Fit): { drag: Drag | null; pan: Pan | null } {
  if (!drag) return { drag: null, pan: null };
  // The button was released somewhere we could not see (outside the view): the gesture is over.
  if (buttons === 0) return { drag: null, pan: null };
  const dx = x - drag.x;
  const dy = y - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return { drag, pan: null };
  return {
    drag: { ...drag, moved: true },
    pan: {
      pan: clampPan(drag.from.pan + panForDrag(dy, fit), fit),
      panX: clampPanX(drag.from.panX + panXForDrag(dx, fit), fit),
    },
  };
}
