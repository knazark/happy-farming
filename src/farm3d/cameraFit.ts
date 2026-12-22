import { decorSpots, zoneRects, type FarmLayout, type Rect } from './layout';

/** Unit vector from the scene towards the camera: the fixed isometric angle. */
export const CAMERA_DIR: [number, number, number] = [10 / Math.sqrt(321), 11 / Math.sqrt(321), 10 / Math.sqrt(321)];

const SIN_ELEVATION = CAMERA_DIR[1];
/** Screen-space room above the ground for buildings, trees and labels, in scene units. */
const HEAD = 3.2;
/** Room below the pen for its buttons. */
const FOOT = 1.4;
const SIDE = 1.2;
/** Footprint assumed for one farmstead object when measuring the farm. */
const DECOR_SIZE = 3;

/**
 * The camera works like a map. Positions are in "screen units": scene units as they land on
 * screen under the fixed camera (x right, y up). A view is the screen-unit point at the centre
 * of the viewport plus a zoom in pixels per unit.
 */
export type View = { cx: number; cy: number; zoom: number };
export type Extents = { minX: number; maxX: number; minY: number; maxY: number };
export type ViewModel = {
  /** Everything worth looking at; the view never leaves it. */
  extents: Extents;
  /** Whole farm on screen. */
  minZoom: number;
  maxZoom: number;
  /** Where the game opens: on the field, large. */
  start: View;
};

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

function extentsOf(rects: Rect[]): Extents {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const r of rects) {
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        const x = r.cx + (a * r.w) / 2;
        const z = r.cz + (b * r.d) / 2;
        minX = Math.min(minX, screenX(x, z));
        maxX = Math.max(maxX, screenX(x, z));
        minY = Math.min(minY, screenY(x, z));
        maxY = Math.max(maxY, screenY(x, z));
      }
    }
  }
  return { minX, maxX, minY, maxY };
}

export function viewModel(layout: FarmLayout, viewportW: number, viewportH: number, portrait: boolean): ViewModel {
  const w = Math.max(1, viewportW);
  const h = Math.max(1, viewportH);
  const d = decorSpots(layout);
  const decor: Rect[] = [d.house, d.doghouse, d.pond, d.well, d.scarecrow, d.flowerbed, d.barrel, d.haystack, d.kalyna, d.windmill, ...d.trees]
    .map(([x, z]) => ({ cx: x, cz: z, w: DECOR_SIZE, d: DECOR_SIZE }));
  const all = extentsOf([layout.field, ...Object.values(zoneRects(layout)), ...decor]);
  const extents: Extents = { minX: all.minX - SIDE, maxX: all.maxX + SIDE, minY: all.minY - FOOT, maxY: all.maxY + HEAD };

  const minZoom = Math.min(w / (extents.maxX - extents.minX), h / (extents.maxY - extents.minY));
  // Open on the field: as large as it goes while staying whole on screen (landscape),
  // or a little wider than the screen so plots are finger-sized (portrait).
  const field = extentsOf([layout.field]);
  const fieldW = field.maxX - field.minX;
  const fieldH = field.maxY - field.minY;
  const focus = portrait ? w / (fieldW * 0.82) : Math.min((w * 0.86) / fieldW, h / (fieldH + 2.6));
  const startZoom = Math.max(minZoom, focus);
  return {
    extents,
    minZoom,
    maxZoom: startZoom * 2.2,
    // A touch above the field's centre, so the house peeks in behind it.
    start: { cx: (field.minX + field.maxX) / 2, cy: (field.minY + field.maxY) / 2 + 0.9, zoom: startZoom },
  };
}

function clampAxis(c: number, min: number, max: number, half: number): number {
  // When the whole axis fits in the viewport there is nothing to pan: centre it.
  if (max - min <= half * 2) return (min + max) / 2;
  return Math.min(max - half, Math.max(min + half, c));
}

/** Keeps zoom in range and the viewport inside the farm. */
export function clampView(v: View, m: ViewModel, viewportW: number, viewportH: number): View {
  const zoom = Math.min(m.maxZoom, Math.max(m.minZoom, v.zoom));
  const halfW = Math.max(1, viewportW) / (2 * zoom);
  const halfH = Math.max(1, viewportH) / (2 * zoom);
  return {
    cx: clampAxis(v.cx, m.extents.minX, m.extents.maxX, halfW),
    cy: clampAxis(v.cy, m.extents.minY, m.extents.maxY, halfH),
    zoom,
  };
}

/** Zooms about the centre of the view. */
export function zoomBy(v: View, factor: number, m: ViewModel, viewportW: number, viewportH: number): View {
  return clampView({ ...v, zoom: v.zoom * factor }, m, viewportW, viewportH);
}

/** Ground point the camera looks at for a view. */
export function viewTarget(v: View): [x: number, z: number] {
  return screenToGround(v.cx, v.cy);
}
