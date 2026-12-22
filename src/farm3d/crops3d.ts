import type { CropId } from '../types';
import { TILE } from './layout';

/** How a crop grows, which decides its silhouette on the plot. */
export type CropKind = 'grain' | 'herb' | 'root' | 'bush' | 'tall' | 'vine' | 'head' | 'trellis' | 'tree';

export type CropPlan = {
  kind: CropKind;
  /** Colour of the ripe fruit, ear, root or head. */
  fruit: string;
  leaf: string;
  /** Plants (or rows, for a trellis) on one plot, when drawn piece by piece in code. */
  count: number;
  /** How many of the library model stand on the plot; they are merged into one mesh, so many is cheap. */
  dense: number;
  /** Low to the ground (strawberry) or long (cucumber, eggplant). */
  shape?: 'low' | 'long' | 'disc';
};

const LEAF = '#4caf50';
const DARK_LEAF = '#388e3c';

export const CROP_PLANS: Record<CropId, CropPlan> = {
  wheat: { kind: 'grain', fruit: '#e8c04f', leaf: '#9bbf3b', count: 9, dense: 25 },
  parsley: { kind: 'herb', fruit: '#5fbf4a', leaf: '#3f9e3a', count: 9, dense: 16 },
  carrot: { kind: 'root', fruit: '#ff8a2a', leaf: LEAF, count: 9, dense: 16 },
  potato: { kind: 'root', fruit: '#c8a165', leaf: DARK_LEAF, count: 4, dense: 9 },
  tomato: { kind: 'bush', fruit: '#e53935', leaf: DARK_LEAF, count: 4, dense: 9 },
  pepper: { kind: 'bush', fruit: '#d32f2f', leaf: LEAF, count: 4, dense: 9, shape: 'long' },
  eggplant: { kind: 'bush', fruit: '#6a1b9a', leaf: DARK_LEAF, count: 4, dense: 9, shape: 'long' },
  blueberry: { kind: 'bush', fruit: '#3949ab', leaf: '#5aa85a', count: 4, dense: 9 },
  strawberry: { kind: 'bush', fruit: '#d81b60', leaf: LEAF, count: 4, dense: 9, shape: 'low' },
  corn: { kind: 'tall', fruit: '#fdd835', leaf: '#6fae3c', count: 4, dense: 9 },
  sunflower: { kind: 'tall', fruit: '#fbc02d', leaf: '#4a9a3a', count: 4, dense: 9, shape: 'disc' },
  cabbage: { kind: 'head', fruit: '#b9de7a', leaf: '#6dab54', count: 4, dense: 9 },
  pumpkin: { kind: 'vine', fruit: '#f57c00', leaf: DARK_LEAF, count: 2, dense: 4 },
  watermelon: { kind: 'vine', fruit: '#2e7d32', leaf: LEAF, count: 2, dense: 4 },
  melon: { kind: 'tree', fruit: '#e53935', leaf: '#4f9f3f', count: 1, dense: 1 }, // the apple tree (see constants/crops)
  cucumber: { kind: 'vine', fruit: '#558b2f', leaf: LEAF, count: 4, dense: 4, shape: 'long' },
  grape: { kind: 'trellis', fruit: '#7b1fa2', leaf: '#5aa85a', count: 2, dense: 2 },
  peas: { kind: 'trellis', fruit: '#9ccc65', leaf: '#6dbf5a', count: 2, dense: 2 },
  cherry: { kind: 'tree', fruit: '#c62828', leaf: '#4caf50', count: 1, dense: 1 },
  peach: { kind: 'tree', fruit: '#ffab91', leaf: '#66bb6a', count: 1, dense: 1 },
};

/** Meshes one fully grown plant of each kind takes, for keeping a full field cheap to draw. */
const MESHES: Record<CropKind, number> = { grain: 2, herb: 2, root: 2, bush: 4, tall: 4, vine: 3, head: 2, trellis: 8, tree: 8 };

export function meshBudget(plan: CropPlan): number {
  return MESHES[plan.kind] * plan.count;
}

/** Where plants stand on a plot, centred on it: one, a row of two, or a square grid. */
export function plantSpots(count: number): [x: number, z: number][] {
  if (count <= 1) return [[0, 0]];
  const usable = TILE - 0.7;
  if (count === 2) return [[0, -usable / 4], [0, usable / 4]];
  const n = Math.ceil(Math.sqrt(count));
  const out: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const col = i % n;
    const row = Math.floor(i / n);
    out.push([-usable / 2 + ((col + 0.5) * usable) / n, -usable / 2 + ((row + 0.5) * usable) / n]);
  }
  return out;
}
