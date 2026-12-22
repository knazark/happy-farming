import { describe, it, expect } from 'vitest';
import { scenePalette } from './palette';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

describe('scenePalette', () => {
  it('only winter has snow', () =>
    expect(SEASONS.map((s) => scenePalette(s, false).snow)).toEqual([false, false, false, true]));
  it('night is darker and changes the sky', () => {
    const d = scenePalette('summer', false), n = scenePalette('summer', true);
    expect(n.sunIntensity).toBeLessThan(d.sunIntensity);
    expect(n.ambient).toBeLessThan(d.ambient);
    expect(n.sky).not.toBe(d.sky);
  });
  it('seasons differ in grass', () =>
    expect(new Set(SEASONS.map((s) => scenePalette(s, false).grass)).size).toBe(4));
  it('pins the spec colours', () => {
    expect(scenePalette('spring', false)).toMatchObject({ grass: '#8bc34a', foliage: '#66bb6a', sky: '#bfe3f5', sunIntensity: 2.2, ambient: 0.9 });
    expect(scenePalette('winter', true)).toMatchObject({ grass: '#eef3f7', foliage: '#cfd8dc', sky: '#1b2440', sun: '#9db4ff', sunIntensity: 0.6, ambient: 0.35 });
  });
});
