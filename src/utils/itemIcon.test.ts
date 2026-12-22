import { describe, it, expect } from 'vitest';
import { iconUrl } from './itemIcon';

describe('iconUrl', () => {
  it('crops and animals have a picture made from their farm model', () => {
    expect(iconUrl('tomato')).toBe('/icons/crop-tomato.png');
    expect(iconUrl('cow')).toBe('/icons/animal-cow.png');
  });
  it('things without a model fall back to their emoji', () => {
    expect(iconUrl('bee')).toBeNull();
    expect(iconUrl('cow_product')).toBeNull();
    expect(iconUrl('firewood')).toBeNull();
    expect(iconUrl('bread')).toBeNull();
  });
});
