import type { FarmLayout, Rect } from './layout';
import { decorSpots } from './layout';

/** The ground stays level this far past the farm's bounds; beyond it the hills begin. */
export const FLAT_MARGIN = 2.5;
/** Distance over which the level ground swells into full-height hills. */
const RAMP = 9;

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
  const roll = 2.6 + 1.9 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.4) + 1.1 * Math.sin((x - z) * 0.06);
  return rise * Math.max(0.3, roll);
}

export type Path = [x: number, z: number][];

/** How far from a corner its rounding starts. */
const CORNER = 0.9;

/** Half the width of a path, soft edge included. */
export const PATH_HALF = 0.85;

/**
 * Rounds a path's corners by cutting them (Chaikin): the result stays inside the corners given,
 * so a path planned clear of a fence cannot swing into it, and its ends stay where they were.
 */
export function smoothPath(path: Path, rounds = 3): Path {
  // Pin each corner between two near points first, so only its tip is cut, however long the legs are.
  let line: Path = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [px, pz] = path[i - 1];
    const [cx, cz] = path[i];
    const [nx, nz] = path[i + 1];
    const before = Math.hypot(cx - px, cz - pz);
    const after = Math.hypot(nx - cx, nz - cz);
    const kb = Math.min(CORNER, before / 3) / before;
    const ka = Math.min(CORNER, after / 3) / after;
    line.push([cx + (px - cx) * kb, cz + (pz - cz) * kb], [cx, cz], [cx + (nx - cx) * ka, cz + (nz - cz) * ka]);
  }
  line.push(path[path.length - 1]);
  for (let r = 0; r < rounds; r++) {
    const next: Path = [line[0]];
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i];
      const [bx, bz] = line[i + 1];
      next.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]);
    }
    next.push(line[line.length - 1]);
    line = next;
  }
  return line;
}

/**
 * Trodden paths: a ring right round the garden (the yards and the pasture stand back to leave
 * room for it), with spurs to the porch, the well, the pond's jetty and out to the mill.
 * Corner points; `smoothPath` rounds them off.
 */
export function farmPaths(layout: FarmLayout): Path[] {
  const f = layout.field;
  const d = decorSpots(layout);
  // tight to the garden at the back and on the left, where the scarecrow, flowerbed and barrel stand close
  const left = f.cx - f.w / 2 - 0.6;
  const back = f.cz - f.d / 2 - 0.55;
  const right = f.cx + f.w / 2 + 1.6;
  const front = f.cz + f.d / 2 + 1.6;
  const doorX = d.house[0] - 1.1;
  // where the mill path leaves the yard: between the scarecrow and the haystack
  const gapX = (d.scarecrow[0] + d.haystack[0]) / 2 - 0.2;
  return [
    // right round the garden
    [[left, back], [right, back], [right, front], [left, front], [left, back]],
    // from the porch
    [[doorX, d.house[1] + 2.9], [doorX, back]],
    // to the well
    [[left, d.well[1] - 0.6], [d.well[0] + 1.3, d.well[1] - 0.2]],
    // to the jetty on the pond
    [[left, d.pond[1] + 0.5], [d.pond[0] + 3.3, d.pond[1] + 0.4]],
    // out to the mill, round behind the haystack
    [[gapX, back], [gapX - 0.1, d.haystack[1] - 2.7], [d.windmill[0] - 3.2, d.windmill[1] + 0.4], [d.windmill[0] - 1.9, d.windmill[1] + 0.9]],
  ];
}

/** The road the tractor drives: the ring round the garden, rounded, ending where it began. */
export function tractorRoute(layout: FarmLayout): Path {
  return smoothPath(farmPaths(layout)[0]);
}

export function routeLength(route: Path): number {
  let total = 0;
  for (let i = 0; i < route.length - 1; i++) total += Math.hypot(route[i + 1][0] - route[i][0], route[i + 1][1] - route[i][1]);
  return total;
}

/**
 * Where something is after travelling `dist` along a closed route, and which way it faces
 * (`yaw` 0 looks along +x, turning as three.js rotation.y does). Any distance works: laps wrap.
 */
export function routePoint(route: Path, dist: number): { x: number; z: number; yaw: number } {
  const total = routeLength(route);
  let left = ((dist % total) + total) % total;
  for (let i = 0; i < route.length - 1; i++) {
    const [ax, az] = route[i];
    const [bx, bz] = route[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (left <= len || i === route.length - 2) {
      const k = len > 0 ? Math.min(1, left / len) : 0;
      return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, yaw: Math.atan2(-(bz - az), bx - ax) };
    }
    left -= len;
  }
  return { x: route[0][0], z: route[0][1], yaw: 0 };
}
