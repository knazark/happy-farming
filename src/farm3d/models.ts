import type { AnimalId, CropId } from '../types';

/** Ids that have a GLB in public/models. Everything else renders a fallback shape. */
export const AVAILABLE_MODELS: ReadonlySet<string> = new Set(['chicken']);

/**
 * Animals shown with a skinned, artist-animated model instead of the code-built body,
 * and the file each uses.
 *
 * TRIAL: the goat is standing in as the "Pudu" from omabuarts' free Quirky Series pack, so the
 * owner can judge that plush style in the scene. The pack ships no licence text: do not release
 * with it before the licence is confirmed or the farm pack is bought.
 */
export const RIGGED_FILE: Partial<Record<AnimalId, string>> = { goat: 'trial-pudu' };

/** How tall each of them stands in the scene (the models themselves are about one unit tall). */
export const RIGGED_HEIGHT: Partial<Record<AnimalId, number>> = { goat: 1.5, cow: 2.0, horse: 2.4, pig: 1.25, sheep: 1.45, dog: 1.0 };

export function riggedUrl(id: string): string | null {
  const file = RIGGED_FILE[id as AnimalId];
  return file ? `/models/${file}.glb` : null;
}

export function modelUrl(id: string): string | null {
  return AVAILABLE_MODELS.has(id) ? `/models/${id}.glb` : null;
}

/** Size of each animal in the scene, relative to its body plan in critters.ts. */
export const ANIMAL_SCALE: Record<AnimalId, number> = {
  chicken: 0.9, duck: 0.9, rabbit: 0.9, goose: 1.05, turkey: 1.1, cat: 1.0, dog: 1.2,
  bee: 1.2, sheep: 1.35, goat: 1.35, pig: 1.35, cow: 1.7, horse: 1.8,
};

export const ANIMAL_COLOR: Record<AnimalId, string> = {
  chicken: '#fff8e7', duck: '#f5f5f0', rabbit: '#a1887f', goose: '#fafafa', turkey: '#6d4c41',
  cat: '#ffa726', dog: '#b5763a', bee: '#fdd835', sheep: '#eceff1', goat: '#efebe9',
  pig: '#f8a5b8', cow: '#fafafa', horse: '#8d5a3b',
};

export const CROP_COLOR: Record<CropId, string> = {
  wheat: '#e6c35c', tomato: '#e53935', corn: '#fdd835', carrot: '#ff8a2a', potato: '#c8a165',
  sunflower: '#ffc107', parsley: '#43a047', cucumber: '#558b2f', cabbage: '#9ccc65', eggplant: '#6a1b9a',
  strawberry: '#d81b60', blueberry: '#3949ab', watermelon: '#2e7d32', melon: '#dce775', pumpkin: '#f57c00',
  grape: '#7b1fa2', cherry: '#c62828', peach: '#ffab91', peas: '#7cb342', pepper: '#d32f2f',
};
