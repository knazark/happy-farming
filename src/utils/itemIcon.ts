import { CROPS } from '../constants/crops';

/** Animals that have a toybox model, and so a rendered icon (see assets-src/toybox/icons.blender.py). */
const ANIMAL_ICONS = new Set(['cow', 'pig', 'chicken', 'sheep', 'goat', 'rabbit', 'cat', 'dog', 'horse', 'duck', 'goose', 'turkey']);

/** Picture of a crop or an animal, rendered from its farm model; null for things that only have an emoji. */
export function iconUrl(itemId: string): string | null {
  if (itemId in CROPS) return `/icons/crop-${itemId}.png`;
  if (ANIMAL_ICONS.has(itemId)) return `/icons/animal-${itemId}.png`;
  return null;
}
