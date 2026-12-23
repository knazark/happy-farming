import type { FarmLayout, Rect } from './layout';
import { decorSpots } from './layout';

/** The ground stays level this far past the farm's bounds; beyond it the hills begin. */
export const FLAT_MARGIN = 2.5;
/** Distance over which the level ground swells into full-height hills. */
const RAMP = 11;

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Height of the land at (x, z). Everything the game plays on is level, so nothing there needs to
 * know about height; around it the meadow rolls up into low hills, never dipping below the farm.
 */
export function groundHeight(x: number, z: number, bounds: Rect): number {
  const dx = Math.max(0, Math.abs(x - bounds.cx) - bounds.w / 2 - FLAT_MARGIN);
  const dz = Math.max(0, Math.abs(z - bounds.cz) - bounds.d / 2 - FLAT_MARGIN);
  const away = Math.hypot(dx, dz);
  if (away <= 0) return 0;
  const rise = smooth(Math.min(1, away / RAMP));
  const roll = 1.5 + 1.1 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.4) + 0.7 * Math.sin((x - z) * 0.06);
  return rise * Math.max(0.2, roll);
}

export type Path = [x: number, z: number][];

/**
 * Trodden paths: a ring round the garden, and spurs to the door, the well, the pond's jetty and
 * the mill. Corner points; the scene rounds them off.
 */
export function farmPaths(layout: FarmLayout): Path[] {
  const f = layout.field;
  const d = decorSpots(layout);
  const off = 0.8;
  const left = f.cx - f.w / 2 - off;
  const right = f.cx + f.w / 2 + 0.6;
  const back = f.cz - f.d / 2 - 0.9;
  const front = f.cz + f.d / 2 + off;
  const doorX = d.house[0] - 1.1;
  return [
    // round the garden
    [[left, back], [right, back], [right, front], [left, front], [left, back]],
    // from the porch
    [[doorX, d.house[1] + 2.9], [doorX, back]],
    // to the well
    [[left, f.cz + 1.6], [d.well[0] + 1.2, d.well[1] - 0.1]],
    // to the jetty on the pond
    [[left, d.pond[1] + 0.5], [d.pond[0] + 3.3, d.pond[1] + 0.4]],
    // out to the mill
    [[right + 0.1, back], [right + 0.15, back - 2.3], [d.windmill[0] - 1.6, d.windmill[1] + 1.7]],
  ];
}
