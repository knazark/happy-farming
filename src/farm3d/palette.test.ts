import { describe, it, expect } from 'vitest';
import { scenePalette } from './palette';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

describe('scenePalette', () => {
  it('only winter has snow', () =>
    expect(SEASONS.map((s) => scenePalette(s, false).snow)).toEqual([false, false, false, true]));
  it('night is darker and changes the sky', () => {
    const d = scenePalette('summer', false), n = scenePalette('summer', true);
    expect(n.sunIntensity).toBeLessThan(d.sunIntensity);
    expect(n.shadeIntensity).toBeLessThanOrEqual(d.shadeIntensity);
    expect(n.sky).not.toBe(d.sky);
  });
  it('seasons differ in grass', () =>
    expect(new Set(SEASONS.map((s) => scenePalette(s, false).grass)).size).toBe(4));
  it('shadows are tinted, never grey: the shade colour is saturated and differs by season', () => {
    const shades = SEASONS.map((s) => scenePalette(s, false).shade);
    expect(new Set(shades).size).toBeGreaterThanOrEqual(3);
    for (const hex of shades) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      expect(Math.max(r, g, b) - Math.min(r, g, b), hex).toBeGreaterThan(60);
    }
  });
  it('autumn is the warm orange-and-red look, with teal water', () => {
    expect(scenePalette('autumn', false)).toMatchObject({ grass: '#f08a24', foliage: '#e0341f', foliage2: '#f2b21d', water: '#1f6f78' });
  });
  it('every palette carries the colours the scene needs', () => {
    for (const s of SEASONS) {
      for (const night of [false, true]) {
        const p = scenePalette(s, night);
        for (const key of ['sky', 'grass', 'blade', 'foliage', 'foliage2', 'soil', 'sun', 'shade', 'water'] as const) {
          expect(p[key], `${s} ${key}`).toMatch(/^#[0-9a-f]{6}$/);
        }
        expect(p.sunIntensity).toBeGreaterThan(0);
        expect(p.shadeIntensity).toBeGreaterThan(0);
      }
    }
  });
  it('night turns every season violet instead of black: ground stays readable and blue leads', () => {
    for (const s of SEASONS) {
      const hex = scenePalette(s, true).grass;
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      expect(b, `${s} ${hex}`).toBeGreaterThanOrEqual(r);
      expect(r + g + b, `${s} ${hex}`).toBeGreaterThan(260);
    }
  });
});
