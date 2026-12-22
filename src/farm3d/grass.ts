import { decorSpots, type FarmLayout, type Rect } from './layout';

export type Blade = { x: number; z: number; h: number; rot: number; tint: number };

/** Small deterministic generator, so the meadow looks the same on every render and device. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const inRect = (x: number, z: number, r: Rect, pad: number) =>
  Math.abs(x - r.cx) < r.w / 2 + pad && Math.abs(z - r.cz) < r.d / 2 + pad;

const CLUMPS = 130;
const MAX_BLADES = 7000;

/** Tall grass in clumps over the meadow, leaving the farm itself and the yard clear. */
export function grassBlades(layout: FarmLayout): Blade[] {
  const rnd = seeded(77123);
  const d = decorSpots(layout);
  const b = layout.bounds;
  const round: [number, number, number][] = [
    [d.pond[0], d.pond[1], 3.5],
    [d.house[0], d.house[1], 3.4],
    [d.doghouse[0], d.doghouse[1], 1.6],
    [d.well[0], d.well[1], 1.9],
    [d.scarecrow[0], d.scarecrow[1], 1.0],
    [d.flowerbed[0], d.flowerbed[1], 1.5],
    [d.barrel[0], d.barrel[1], 0.8],
    [d.haystack[0], d.haystack[1], 1.5],
    [d.kalyna[0], d.kalyna[1], 1.0],
    ...d.trees.map(([x, z]): [number, number, number] => [x, z, 0.5]),
  ];
  // The yard between the house and the field stays trodden bare.
  const yard: Rect = {
    cx: (d.house[0] + d.flowerbed[0]) / 2,
    cz: (d.house[1] + layout.field.cz - layout.field.d / 2) / 2,
    w: Math.abs(d.flowerbed[0] - d.house[0]) + 7,
    d: Math.abs(layout.field.cz - layout.field.d / 2 - d.house[1]) + 1,
  };
  const free = (x: number, z: number) =>
    !inRect(x, z, layout.field, 0.6) &&
    !inRect(x, z, layout.pen, 0.6) &&
    !inRect(x, z, d.petArea, 0.4) &&
    !inRect(x, z, yard, 0) &&
    !round.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

  const out: Blade[] = [];
  for (let c = 0; c < CLUMPS && out.length < MAX_BLADES; c++) {
    const cx = b.cx + (rnd() - 0.5) * (b.w + 18);
    const cz = b.cz + (rnd() - 0.5) * (b.d + 18);
    const radius = 0.8 + rnd() * 1.3;
    const count = 45 + Math.floor(rnd() * 55);
    for (let i = 0; i < count && out.length < MAX_BLADES; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * radius;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      const h = 0.4 + rnd() * 0.6;
      const rot = rnd() * Math.PI * 2;
      const tint = rnd();
      if (free(x, z)) out.push({ x, z, h, rot, tint });
    }
  }
  return out;
}
