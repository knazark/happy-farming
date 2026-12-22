import { GRID_COLS, GRID_ROWS } from '../constants/grid';

/** Distance between plot centres, in scene units. */
export const CELL = 2.2;
/** Side of one soil tile. */
export const TILE = 1.9;

const GAP = 1.2;
const MARGIN = 1.5;
const PEN_INSET = 0.5;

export type Rect = { cx: number; cz: number; w: number; d: number };
export type FarmLayout = { field: Rect; pen: Rect; bounds: Rect };

export function farmLayout(maxAnimals: number, portrait: boolean): FarmLayout {
  const field: Rect = { cx: 0, cz: 0, w: GRID_COLS * CELL, d: GRID_ROWS * CELL };
  const side = Math.max(3.4, 1.4 * Math.ceil(Math.sqrt(Math.max(1, maxAnimals))) + 1.2);
  // The camera looks along the (-x, -z) diagonal, so "down the screen" is (+x, +z).
  // In portrait the pen goes diagonally so it lands straight below the field on screen.
  const k = field.d / 2 + GAP + side / 2;
  const pen: Rect = portrait
    ? { cx: k, cz: k, w: side, d: side }
    : { cx: field.w / 2 + GAP + side / 2, cz: 0, w: side, d: side };
  const minX = Math.min(field.cx - field.w / 2, pen.cx - pen.w / 2) - MARGIN;
  const maxX = Math.max(field.cx + field.w / 2, pen.cx + pen.w / 2) + MARGIN;
  const minZ = Math.min(field.cz - field.d / 2, pen.cz - pen.d / 2) - MARGIN;
  const maxZ = Math.max(field.cz + field.d / 2, pen.cz + pen.d / 2) + MARGIN;
  const bounds: Rect = { cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, w: maxX - minX, d: maxZ - minZ };
  return { field, pen, bounds };
}

export function plotPosition(index: number, layout: FarmLayout): [x: number, z: number] {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return [
    layout.field.cx + (col - (GRID_COLS - 1) / 2) * CELL,
    layout.field.cz + (row - (GRID_ROWS - 1) / 2) * CELL,
  ];
}

export function penSpot(i: number, count: number, pen: Rect): [x: number, z: number] {
  const n = Math.max(1, Math.ceil(Math.sqrt(Math.max(1, count))));
  const innerW = pen.w - PEN_INSET * 2;
  const innerD = pen.d - PEN_INSET * 2;
  const col = i % n;
  const row = Math.floor(i / n) % n;
  return [
    pen.cx - innerW / 2 + ((col + 0.5) * innerW) / n,
    pen.cz - innerD / 2 + ((row + 0.5) * innerD) / n,
  ];
}
