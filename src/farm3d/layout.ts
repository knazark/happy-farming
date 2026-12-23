import { GRID_COLS, GRID_ROWS } from '../constants/grid';
import type { AnimalId } from '../types';

/** Distance between plot centres, in scene units. */
export const CELL = 3.0;
/** Side of one soil tile. */
export const TILE = 2.7;

/** Room between the garden and the pasture: wide enough for the path that rings the garden. */
const GAP = 3.2;
const MARGIN = 1.5;
const PEN_INSET = 0.5;

const DECOR_PAD = 2;

export type Rect = { cx: number; cz: number; w: number; d: number };
export type FarmLayout = { field: Rect; pen: Rect; bounds: Rect };

export type DecorSpots = {
  house: [x: number, z: number];
  doghouse: [x: number, z: number];
  pond: [x: number, z: number];
  well: [x: number, z: number];
  scarecrow: [x: number, z: number];
  flowerbed: [x: number, z: number];
  barrel: [x: number, z: number];
  haystack: [x: number, z: number];
  /** Viburnum bush by the pond. */
  kalyna: [x: number, z: number];
  windmill: [x: number, z: number];
  trees: [x: number, z: number][];
  /** Where the cat and the dog roam, by the doghouse. */
  petArea: Rect;
};

// The farmstead sits behind and to the left of the field (up the screen); the pen is
// always in front of it or to its right, so the two never meet.
function spotsFor(field: Rect): DecorSpots {
  const at = (dx: number, dz: number): [number, number] => [field.cx + dx, field.cz + dz];
  const back = -field.d / 2; // far edge of the field; the yard behind it leaves room for the road round the garden
  const left = -field.w / 2;
  return {
    house: at(-1.5, back - 5.5),
    doghouse: at(left + 0.1, back - 4.8),
    pond: at(left - 4.9, back + 0.9),
    well: at(left - 3.2, 2.5),
    scarecrow: at(5.2, back - 3.9),
    flowerbed: at(2.8, back - 3.8),
    barrel: at(left - 1.6, -0.5),
    haystack: at(8, back - 4.6),
    kalyna: at(left - 3.4, back - 4.6),
    // On the far side, behind the pen, where its sails show against open meadow.
    windmill: at(-left + 4.5, back - 7.8),
    trees: [at(left - 6.9, back - 6.1), at(left - 2.4, back - 8.1), at(4, back - 8.1), at(9, back - 6.1), at(left - 6.4, 3), at(left - 4.4, 6.5)],
    // The strip of yard in front of the doghouse, clear of the house and of everything else.
    petArea: { cx: field.cx + left - 0.3, cz: field.cz + back - 3.3, w: 5, d: 1.4 },
  };
}

/** Where each kind of animal lives. Different animals are not kept together. */
export type Zone = 'pasture' | 'poultry' | 'pigsty' | 'hutch' | 'water' | 'apiary' | 'pets';

const ZONE_OF: Record<AnimalId, Zone> = {
  cow: 'pasture', horse: 'pasture', sheep: 'pasture', goat: 'pasture',
  pig: 'pigsty',
  chicken: 'poultry', turkey: 'poultry',
  duck: 'water', goose: 'water',
  rabbit: 'hutch',
  bee: 'apiary',
  cat: 'pets', dog: 'pets',
};

export function animalZone(id: AnimalId): Zone {
  return ZONE_OF[id] ?? 'pasture';
}

function zonesFor(field: Rect, pen: Rect): Record<Zone, Rect> {
  const d = spotsFor(field);
  const front = field.cz + field.d / 2;
  const back = field.cz - field.d / 2;
  const left = field.cx - field.w / 2;
  const right = field.cx + field.w / 2;
  return {
    // Grazing animals: the big fenced pasture.
    pasture: pen,
    // Small yards in a row along the front of the field.
    // Set back from the garden's front edge, leaving room for the path round it.
    poultry: { cx: field.cx - 5.3, cz: front + 5.7, w: 6, d: 5 },
    pigsty: { cx: field.cx + 1.7, cz: front + 5.4, w: 5, d: 4.4 },
    hutch: { cx: left - 2.6, cz: front + 5.2, w: 3.6, d: 3.4 },
    // Ducks and geese keep to the pond and its near bank.
    water: { cx: d.pond[0], cz: d.pond[1] + 1.7, w: 5.6, d: 6 },
    // Hives stand in a row behind the pasture, by the orchard and the mill.
    apiary: { cx: right + 4.2, cz: back - 4.4, w: 6.4, d: 1.4 },
    pets: d.petArea,
  };
}

export function zoneRects(layout: FarmLayout): Record<Zone, Rect> {
  return zonesFor(layout.field, layout.pen);
}

export function decorSpots(layout: FarmLayout): DecorSpots {
  return spotsFor(layout.field);
}

export function farmLayout(maxAnimals: number, portrait: boolean): FarmLayout {
  const field: Rect = { cx: 0, cz: 0, w: GRID_COLS * CELL, d: GRID_ROWS * CELL };
  // A pasture with room to wander: about 2.2 units a side per animal across.
  const side = Math.max(9, 2.2 * Math.ceil(Math.sqrt(Math.max(1, maxAnimals))) + 3);
  // The camera looks along the (-x, -z) diagonal, so "down the screen" is (+x, +z).
  // In portrait the pen goes diagonally so it lands straight below the field on screen.
  const k = field.d / 2 + GAP + side / 2;
  const pen: Rect = portrait
    ? { cx: k, cz: k, w: side, d: side }
    // Beside the field, back edges level, so it never reaches into the farmstead behind.
    : { cx: field.w / 2 + GAP + side / 2, cz: -field.d / 2 + side / 2, w: side, d: side };
  // Bounds cover everything that should be visible: field, pen and the farmstead around them.
  const d = spotsFor(field);
  const points: [number, number][] = [d.house, d.doghouse, d.pond, d.well, d.scarecrow, d.flowerbed, d.barrel, d.haystack, d.kalyna, d.windmill, ...d.trees];
  let minX = Math.min(field.cx - field.w / 2, pen.cx - pen.w / 2) - MARGIN;
  let maxX = Math.max(field.cx + field.w / 2, pen.cx + pen.w / 2) + MARGIN;
  let minZ = Math.min(field.cz - field.d / 2, pen.cz - pen.d / 2) - MARGIN;
  let maxZ = Math.max(field.cz + field.d / 2, pen.cz + pen.d / 2) + MARGIN;
  for (const zone of Object.values(zonesFor(field, pen))) {
    minX = Math.min(minX, zone.cx - zone.w / 2 - MARGIN);
    maxX = Math.max(maxX, zone.cx + zone.w / 2 + MARGIN);
    minZ = Math.min(minZ, zone.cz - zone.d / 2 - MARGIN);
    maxZ = Math.max(maxZ, zone.cz + zone.d / 2 + MARGIN);
  }
  for (const [x, z] of points) {
    minX = Math.min(minX, x - DECOR_PAD);
    maxX = Math.max(maxX, x + DECOR_PAD);
    minZ = Math.min(minZ, z - DECOR_PAD);
    maxZ = Math.max(maxZ, z + DECOR_PAD);
  }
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

/** The strip the tractor drives up and down: along the front edge of the field. */
export function tractorLane(layout: FarmLayout): Rect {
  const f = layout.field;
  // The path between the field and the small yards in front of it.
  return { cx: f.cx, cz: f.cz + f.d / 2 + 0.85, w: f.w * 0.75, d: 1.3 };
}
