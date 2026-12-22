import { describe, it, expect } from 'vitest';
import { iconUrl } from './itemIcon';
import { ANIMALS } from '../constants/animals';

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
  it('dishes still fall back to their emoji', () => {
    expect(iconUrl('bread')).toBeNull();
  });
});
