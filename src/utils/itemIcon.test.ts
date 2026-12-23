import { describe, it, expect } from 'vitest';
import { iconUrl } from './itemIcon';
import { ANIMALS } from '../constants/animals';
import { RECIPES } from '../constants/recipes';

describe('iconUrl', () => {
  it('crops and animals have a picture made from their farm model', () => {
    expect(iconUrl('tomato')).toBe('/icons/crop-tomato.webp');
    expect(iconUrl('cow')).toBe('/icons/animal-cow.webp');
  });
  it('what animals give, the hive, firewood and the coin have pictures too', () => {
    expect(iconUrl('cow_product')).toBe('/icons/item-milk.webp');
    expect(iconUrl('goat_product')).toBe('/icons/item-milk.webp');
    expect(iconUrl('chicken_product')).toBe('/icons/item-egg.webp');
    expect(iconUrl('bee_product')).toBe('/icons/item-honey.webp');
    expect(iconUrl('bee')).toBe('/icons/item-hive.webp');
    expect(iconUrl('firewood')).toBe('/icons/item-firewood.webp');
    expect(iconUrl('coin')).toBe('/icons/item-coin.webp');
  });
  it('every animal has a product picture', () => {
    for (const id of Object.keys(ANIMALS)) expect(iconUrl(`${id}_product`), id).not.toBeNull();
  });
  it('every dish and crafted thing has a picture', () => {
    expect(iconUrl('bread')).toBe('/icons/dish-bread.webp');
    for (const id of Object.keys(RECIPES)) expect(iconUrl(id), id).toBe(`/icons/dish-${id}.webp`);
  });
  it('every picture it points to is a real file', () => {
    const ids = [...Object.keys(RECIPES), ...Object.keys(ANIMALS).map((id) => `${id}_product`), 'bee', 'coin', 'firewood', 'tomato', 'cow'];
    const files = Object.keys(import.meta.glob('../../public/icons/*.webp'));
    for (const id of ids) expect(files, id).toContain(`../../public${iconUrl(id)}`);
  });
  it('seasons, weather and the header buttons have pictures, and their files exist', () => {
    const files = Object.keys(import.meta.glob('../../public/icons/*.webp'));
    const ids = ['season-spring', 'season-summer', 'season-autumn', 'season-winter', 'weather-sunny', 'weather-rainy', 'weather-stormy', 'weather-snowy', 'ui-moon', 'ui-sun', 'ui-sound-on', 'ui-sound-off', 'ui-star', 'ui-lock'];
    for (const id of ids) {
      expect(iconUrl(id)).toBe(`/icons/${id}.webp`);
      expect(files, id).toContain(`../../public/icons/${id}.webp`);
    }
  });
  it('unknown things fall back to their emoji', () => {
    expect(iconUrl('no-such-thing')).toBeNull();
  });
});
