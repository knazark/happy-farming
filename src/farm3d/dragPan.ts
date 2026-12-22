import { clampView, type View, type ViewModel } from './cameraFit';

/** A press that moves less than this many pixels is a click, not a drag of the map. */
export const DRAG_THRESHOLD = 6;

export type Drag = { x: number; y: number; from: View; moved: boolean };

export function dragStart(x: number, y: number, from: View): Drag {
  return { x, y, from, moved: false };
}

/**
 * Advances a drag of the map. Returns the drag to keep (null = over) and the new view,
 * or null when the camera should stay put.
 */
export function dragMove(
  drag: Drag | null, x: number, y: number, buttons: number,
  model: ViewModel, viewportW: number, viewportH: number,
): { drag: Drag | null; view: View | null } {
  if (!drag) return { drag: null, view: null };
  // The button was released somewhere we could not see (outside the view): the gesture is over.
  if (buttons === 0) return { drag: null, view: null };
  const dx = x - drag.x;
  const dy = y - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return { drag, view: null };
  const { zoom } = drag.from;
  return {
    drag: { ...drag, moved: true },
    // The map follows the finger; screen-unit y points up while pixel y points down.
    view: clampView({ cx: drag.from.cx - dx / zoom, cy: drag.from.cy + dy / zoom, zoom }, model, viewportW, viewportH),
  };
}
