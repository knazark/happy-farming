import { describe, it, expect } from 'vitest';
import { iconUrl } from './itemIcon';
import { ANIMALS } from '../constants/animals';
import { RECIPES } from '../constants/recipes';

describe('iconUrl', () => {
  it('crops and animals have a picture made from their farm model', () => {
    expect(iconUrl('tomato')).toBe('/icons/crop-tomato.png');
    expect(iconUrl('cow')).toBe('/icons/animal-cow.png');
  });
  it('what animals give, the hive, firewood and the coin have pictures too', () => {
    expect(iconUrl('cow_product')).toBe('/icons/item-milk.png');
    expect(iconUrl('goat_product')).toBe('/icons/item-milk.png');
    expect(iconUrl('chicken_product')).toBe('/icons/item-egg.png');
    expect(iconUrl('bee_product')).toBe('/icons/item-honey.png');
    expect(iconUrl('bee')).toBe('/icons/item-hive.png');
    expect(iconUrl('firewood')).toBe('/icons/item-firewood.png');
    expect(iconUrl('coin')).toBe('/icons/item-coin.png');
  });
  it('every animal has a product picture', () => {
    for (const id of Object.keys(ANIMALS)) expect(iconUrl(`${id}_product`), id).not.toBeNull();
  });
  it('every dish and crafted thing has a picture', () => {
    expect(iconUrl('bread')).toBe('/icons/dish-bread.png');
    for (const id of Object.keys(RECIPES)) expect(iconUrl(id), id).toBe(`/icons/dish-${id}.png`);
  });
  it('every picture it points to is a real file', () => {
    const ids = [...Object.keys(RECIPES), ...Object.keys(ANIMALS).map((id) => `${id}_product`), 'bee', 'coin', 'firewood', 'tomato', 'cow'];
    const files = Object.keys(import.meta.glob('../../public/icons/*.png'));
    for (const id of ids) expect(files, id).toContain(`../../public${iconUrl(id)}`);
  });
  it('seasons, weather and the header buttons have pictures, and their files exist', () => {
    const files = Object.keys(import.meta.glob('../../public/icons/*.png'));
    const ids = ['season-spring', 'season-summer', 'season-autumn', 'season-winter', 'weather-sunny', 'weather-rainy', 'weather-stormy', 'weather-snowy', 'ui-moon', 'ui-sun', 'ui-sound-on', 'ui-sound-off', 'ui-star', 'ui-lock'];
    for (const id of ids) {
      expect(iconUrl(id)).toBe(`/icons/${id}.png`);
      expect(files, id).toContain(`../../public/icons/${id}.png`);
    }
  });
  it('unknown things fall back to their emoji', () => {
    expect(iconUrl('no-such-thing')).toBeNull();
  });
});
