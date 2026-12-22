import { describe, it, expect } from 'vitest';
import type { CropId } from '../types';
import { CROPS } from '../constants/crops';
import { CROP_PLANS, plantSpots, meshBudget } from './crops3d';
import { TILE } from './layout';

describe('crop plans', () => {
  it('every crop in the game has its own look', () => {
    for (const id of Object.keys(CROPS) as CropId[]) {
      const p = CROP_PLANS[id];
      expect(p, id).toBeDefined();
      expect(p.fruit, id).toMatch(/^#[0-9a-f]{6}$/);
      expect(p.count, id).toBeGreaterThanOrEqual(1);
    }
  });
  it('crops do not all look alike: at least six different growth habits', () => {
    expect(new Set(Object.values(CROP_PLANS).map((p) => p.kind)).size).toBeGreaterThanOrEqual(6);
  });
  it('plants stand inside the plot, apart from each other', () => {
    for (const count of [1, 2, 4, 9]) {
      const spots = plantSpots(count);
      expect(spots.length).toBe(count);
      expect(new Set(spots.map(String)).size).toBe(count);
      for (const [x, z] of spots) {
        expect(Math.abs(x)).toBeLessThan(TILE / 2 - 0.2);
        expect(Math.abs(z)).toBeLessThan(TILE / 2 - 0.2);
      }
    }
  });
  it('library plants stand thick on the plot: a grain plot reads as a field, not as a few stalks', () => {
    for (const [id, p] of Object.entries(CROP_PLANS)) expect(p.dense, id).toBeGreaterThanOrEqual(p.count);
    expect(CROP_PLANS.wheat.dense).toBeGreaterThanOrEqual(25);
    expect(CROP_PLANS.tomato.dense).toBeGreaterThanOrEqual(9);
    for (const count of [16, 25]) {
      const spots = plantSpots(count);
      expect(new Set(spots.map(String)).size).toBe(count);
      for (const [x, z] of spots) expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(TILE / 2 - 0.2);
    }
  });
  it('a full field stays cheap to draw: no plot needs more than 30 meshes', () => {
    for (const [id, p] of Object.entries(CROP_PLANS)) expect(meshBudget(p), id).toBeLessThanOrEqual(30);
  });
  it('the crop saved as "melon" now grows as an apple tree', () => {
    expect(CROP_PLANS.melon.kind).toBe('tree');
    expect(CROPS.melon.name).toBe('Яблуко');
  });
});
