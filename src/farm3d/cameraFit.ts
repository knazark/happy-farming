import { decorSpots, type FarmLayout, type Rect } from './layout';

/** Unit vector from the scene towards the camera: the fixed isometric angle. */
export const CAMERA_DIR: [number, number, number] = [10 / Math.sqrt(321), 11 / Math.sqrt(321), 10 / Math.sqrt(321)];

const SIN_ELEVATION = CAMERA_DIR[1];
/** Screen-space room above the ground for plants, animals and labels, in scene units. */
const HEAD = 2.2;
/** Room below the pen for its buttons. */
const FOOT = 1.2;
/** Headroom above the field in landscape: enough to show the house behind it. */
const YARD_HEAD = 3.7;

/** How far the map can be nudged past its natural framing, in scene units, every way. */
export const PAN_SLACK = 4;

export type Fit = {
  /** Pixels per scene unit. */
  zoom: number;
  /** Allowed camera travel down the screen, in scene units along the ground. */
  panMin: number;
  panMax: number;
  /** Allowed camera travel across the screen, in scene units. */
  panXMin: number;
  panXMax: number;
  /** Where the camera starts (down-the-screen pan). */
  panStart: number;
  /** Ground point the camera looks at when pan is 0. */
  origin: [x: number, z: number];
};

// Where a ground point lands on screen (scene units, y up), for the fixed camera.
const screenX = (x: number, z: number) => (x - z) / Math.SQRT2;
const screenY = (x: number, z: number) => (-(x + z) / Math.SQRT2) * SIN_ELEVATION;

/** Screen position (scene units, y up) of a ground point under the fixed camera. */
export function groundToScreen(x: number, z: number): [sx: number, sy: number] {
  return [screenX(x, z), screenY(x, z)];
}

function screenToGround(sx: number, sy: number): [x: number, z: number] {
  const diff = sx * Math.SQRT2; // x - z
  const sum = (-sy / SIN_ELEVATION) * Math.SQRT2; // x + z
  return [(sum + diff) / 2, (sum - diff) / 2];
}

function extents(rects: Rect[]) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const r of rects) {
    for (const sxSign of [-1, 1]) {
      for (const szSign of [-1, 1]) {
        const x = r.cx + (sxSign * r.w) / 2;
        const z = r.cz + (szSign * r.d) / 2;
        minX = Math.min(minX, screenX(x, z));
        maxX = Math.max(maxX, screenX(x, z));
        minY = Math.min(minY, screenY(x, z));
        maxY = Math.max(maxY, screenY(x, z));
      }
    }
  }
  return { minX, maxX, minY, maxY };
}

export function cameraFit(layout: FarmLayout, viewportW: number, viewportH: number, portrait: boolean): Fit {
  const w = Math.max(1, viewportW);
  const h = Math.max(1, viewportH);

  if (!portrait) {
    // The field is the point of the game, so frame field and pen as large as they go.
    // The farmstead behind them gets a strip of headroom and may run off the edges.
    const e = extents([layout.field, layout.pen]);
    const top = e.maxY + YARD_HEAD;
    const bottom = e.minY - FOOT;
    const zoom = Math.min(w / (e.maxX - e.minX + 1), h / (top - bottom));
    return { zoom, ...slack(0, 0, 0), origin: screenToGround((e.minX + e.maxX) / 2, (top + bottom) / 2) };
  }

  // Portrait: fill the width with the field, and let the camera travel down to the pen.
  const e = extents([layout.field, layout.pen]);
  const zoom = w / (e.maxX - e.minX + 0.8);
  const origin: [number, number] = [layout.field.cx, layout.field.cz];
  const originY = screenY(origin[0], origin[1]);
  // The farmstead behind the field (house, trees) must fit above it.
  const d = decorSpots(layout);
  const decorTop = Math.max(...[d.house, ...d.trees].map(([x, z]) => screenY(x, z)));
  const top = Math.max(e.maxY, decorTop) + HEAD;
  const bottom = e.minY - FOOT;
  const halfH = h / (2 * zoom);
  // Moving the target `pan` units down the screen diagonal lowers its screen Y by pan * sin(elevation).
  const panFor = (targetY: number) => (originY - targetY) / SIN_ELEVATION;
  if (top - bottom <= 2 * halfH) {
    const pan = panFor((top + bottom) / 2);
    return { zoom, ...slack(pan, pan, pan), origin };
  }
  const first = panFor(top - halfH);
  return { zoom, ...slack(first, panFor(bottom + halfH), first), origin };
}

function slack(min: number, max: number, start: number) {
  return { panMin: min - PAN_SLACK, panMax: max + PAN_SLACK, panXMin: -PAN_SLACK, panXMax: PAN_SLACK, panStart: start };
}

export function clampPanX(panX: number, fit: Fit): number {
  return Math.min(fit.panXMax, Math.max(fit.panXMin, panX));
}

export function clampPan(pan: number, fit: Fit): number {
  return Math.min(fit.panMax, Math.max(fit.panMin, pan));
}

/** Ground point the camera looks at: `pan` travels down the screen, `panX` across it. */
export function cameraTarget(fit: Fit, pan: number, panX: number): [x: number, z: number] {
  const k = Math.SQRT1_2;
  return [fit.origin[0] + (pan + panX) * k, fit.origin[1] + (pan - panX) * k];
}

/** How far the camera travels for a vertical drag of `dyPixels` (positive = finger moves down). */
export function panForDrag(dyPixels: number, fit: Fit): number {
  return -dyPixels / (fit.zoom * SIN_ELEVATION);
}

/** Sideways travel for a horizontal drag: the map follows the finger. */
export function panXForDrag(dxPixels: number, fit: Fit): number {
  return -dxPixels / fit.zoom;
}
