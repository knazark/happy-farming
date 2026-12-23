import { CROPS } from '../constants/crops';
import { RECIPES } from '../constants/recipes';

/** Animals that have a toybox model, and so a rendered icon (see assets-src/toybox/icons.blender.py). */
const ANIMAL_ICONS = new Set(['cow', 'pig', 'chicken', 'sheep', 'goat', 'rabbit', 'cat', 'dog', 'horse', 'duck', 'goose', 'turkey']);

/** What each animal gives, as an icon built in assets-src/toybox/items.blender.py. */
const PRODUCT_ICONS: Record<string, string> = {
  chicken: 'egg', duck: 'feather', rabbit: 'meat', sheep: 'wool', goat: 'milk', cow: 'milk', pig: 'mushroom',
  cat: 'fish', dog: 'bone', goose: 'down', turkey: 'drumstick', bee: 'honey', horse: 'horseshoe',
};

/** Other things with a picture of their own; the menu's signs are here too. */
const ITEM_ICONS: Record<string, string> = {
  bee: 'hive', firewood: 'firewood', coin: 'coin',
  radio: 'radio', tractor: 'tractor', 'auto-planter': 'seedbag', fuel: 'fuel', 'kaleb-food': 'bone',
  'menu-market': 'market', 'menu-craft': 'pot', 'menu-orders': 'scroll', 'menu-inventory': 'basket', 'menu-friends': 'hearts',
};

/** Seasons, weather and the header's buttons: their id is their file name. */
const HUD_ICON = /^(season-(spring|summer|autumn|winter)|weather-(sunny|rainy|stormy|snowy)|ui-(moon|sun|sound-on|sound-off|star|lock))$/;

/** Picture of a crop, an animal or one of the small things above; null for what only has an emoji. */
export function iconUrl(itemId: string): string | null {
  if (itemId in CROPS) return `/icons/crop-${itemId}.webp`;
  if (ANIMAL_ICONS.has(itemId)) return `/icons/animal-${itemId}.webp`;
  if (HUD_ICON.test(itemId)) return `/icons/${itemId}.webp`;
  if (itemId in ITEM_ICONS) return `/icons/item-${ITEM_ICONS[itemId]}.webp`;
  if (itemId in RECIPES) return `/icons/dish-${itemId}.webp`;
  if (itemId.endsWith('_product')) {
    const product = PRODUCT_ICONS[itemId.slice(0, -'_product'.length)];
    if (product) return `/icons/item-${product}.webp`;
  }
  return null;
}
