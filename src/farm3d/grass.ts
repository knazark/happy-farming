import { decorSpots, zoneRects, type FarmLayout, type Rect } from './layout';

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

const SPACING = 0.34;
const MAX_BLADES = 16000;
/** Width of the mown strip around everything built. */
const LAWN = 1.5;

// Cheap value noise from a hash: tall and short patches, and bare ground between them.
function hash(ix: number, iz: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const top = hash(ix, iz) + (hash(ix + 1, iz) - hash(ix, iz)) * ux;
  const bottom = hash(ix, iz + 1) + (hash(ix + 1, iz + 1) - hash(ix, iz + 1)) * ux;
  return top + (bottom - top) * uz;
}

/** Grass over the meadow, leaving the farm itself and the yard clear. */
/** `lawn`: mown near the farm, wild at the edges. `dense`: short even turf everywhere. `tufts`: separate clumps on bare lawn. */
export type GrassStyle = 'lawn' | 'dense' | 'tufts';

export function grassBlades(layout: FarmLayout, style: GrassStyle = 'lawn'): Blade[] {
  const rnd = seeded(77123);
  const d = decorSpots(layout);
  const zones = zoneRects(layout);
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
    [d.windmill[0], d.windmill[1], 2.4],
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
    !inRect(x, z, zones.poultry, 0.5) &&
    !inRect(x, z, zones.pigsty, 0.5) &&
    !inRect(x, z, zones.hutch, 0.5) &&
    !inRect(x, z, zones.apiary, 0.2) &&
    !inRect(x, z, d.petArea, 0.4) &&
    !inRect(x, z, yard, 0) &&
    !round.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

  const built: Rect[] = [layout.field, zones.pasture, zones.poultry, zones.pigsty, zones.hutch, zones.apiary, d.petArea, yard];
  const distanceToFarm = (x: number, z: number) => {
    let best = Infinity;
    for (const r of built) {
      best = Math.min(best, Math.hypot(Math.max(0, Math.abs(x - r.cx) - r.w / 2), Math.max(0, Math.abs(z - r.cz) - r.d / 2)));
    }
    for (const [cx, cz, radius] of round) best = Math.min(best, Math.max(0, Math.hypot(x - cx, z - cz) - radius + 1));
    return best;
  };

  const halfW = b.w / 2 + 9;
  const halfD = b.d / 2 + 9;
  const out: Blade[] = [];

  if (style === 'dense') {
    // Short, even turf right up to everything built: reads as a soft surface, not as blades.
    const step = 0.27;
    for (let gx = -halfW; gx < halfW && out.length < 30000; gx += step) {
      for (let gz = -halfD; gz < halfD && out.length < 30000; gz += step) {
        const x = b.cx + gx + (rnd() - 0.5) * step;
        const z = b.cz + gz + (rnd() - 0.5) * step;
        const tint = rnd();
        const rot = rnd() * Math.PI * 2;
        if (!free(x, z) || distanceToFarm(x, z) < 0.5) continue;
        out.push({ x, z, h: 0.22 + tint * 0.22, rot, tint });
      }
    }
    return out;
  }

  if (style === 'tufts') {
    // Bare lawn with separate clumps of a few blades each, like tufts in a drawing.
    const step = 1.25;
    for (let gx = -halfW; gx < halfW; gx += step) {
      for (let gz = -halfD; gz < halfD; gz += step) {
        const cx = b.cx + gx + (rnd() - 0.5) * step;
        const cz = b.cz + gz + (rnd() - 0.5) * step;
        const size = 0.7 + rnd() * 0.6;
        const keep = noise(cx * 0.2, cz * 0.2) > 0.3 && free(cx, cz) && distanceToFarm(cx, cz) > 0.8;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + rnd();
          const reach = 0.06 + rnd() * 0.16;
          const tint = rnd();
          if (keep) out.push({ x: cx + Math.cos(a) * reach, z: cz + Math.sin(a) * reach, h: (0.3 + tint * 0.35) * size, rot: rnd() * Math.PI * 2, tint });
        }
      }
    }
    return out;
  }

  // A jittered grid over the whole meadow, thinned by noise into drifts of tall and short grass.

  for (let gx = -halfW; gx < halfW && out.length < MAX_BLADES; gx += SPACING) {
    for (let gz = -halfD; gz < halfD && out.length < MAX_BLADES; gz += SPACING) {
      const x = b.cx + gx + (rnd() - 0.5) * SPACING;
      const z = b.cz + gz + (rnd() - 0.5) * SPACING;
      const tint = rnd();
      const rot = rnd() * Math.PI * 2;
      const lush = noise(x * 0.16, z * 0.16) * 0.7 + noise(x * 0.5 + 40, z * 0.5) * 0.3;
      if (!free(x, z)) continue;
      // The farm stands on a mown lawn: nothing right beside it, short and sparse turf near,
      // and the wild, tall grass only out towards the edges.
      const away = distanceToFarm(x, z);
      if (away < LAWN) continue;
      const wild = Math.min(1, (away - LAWN) / 7);
      const ease = wild * wild * (3 - 2 * wild);
      if (lush < 0.36 + (1 - ease) * 0.2) continue;
      const h = Math.min(1.1, 0.22 + tint * 0.14 + ease * (0.25 + lush * 0.5));
      out.push({ x, z, h, rot, tint });
    }
  }
  return out;
}
