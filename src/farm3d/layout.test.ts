import { describe, it, expect } from 'vitest';
import { farmLayout, plotPosition, penSpot, decorSpots, zoneRects, animalZone, CELL, type Rect, type Zone, tractorLane } from './layout';
import { ANIMALS } from '../constants/animals';
import type { AnimalId } from '../types';

describe('layout', () => {
  it('24 distinct plot positions inside the field', () => {
    const L = farmLayout(16, false);
    const ps = Array.from({ length: 24 }, (_, i) => plotPosition(i, L));
    expect(new Set(ps.map(String)).size).toBe(24);
    expect(ps[1][0] - ps[0][0]).toBeCloseTo(CELL);
    expect(ps[6][1] - ps[0][1]).toBeCloseTo(CELL);
    for (const [x, z] of ps) {
      expect(Math.abs(x - L.field.cx)).toBeLessThan(L.field.w / 2);
      expect(Math.abs(z - L.field.cz)).toBeLessThan(L.field.d / 2);
    }
  });
  it('pen is beside the field in landscape and below it in portrait', () => {
    const a = farmLayout(16, false), b = farmLayout(16, true);
    expect(a.pen.cx - a.pen.w / 2).toBeGreaterThan(a.field.cx + a.field.w / 2);
    expect(b.pen.cz - b.pen.d / 2).toBeGreaterThan(b.field.cz + b.field.d / 2);
  });
  it('pen grows with maxAnimals and keeps every animal inside', () => {
    const small = farmLayout(16, false), big = farmLayout(36, false);
    expect(big.pen.w).toBeGreaterThan(small.pen.w);
    const spots = new Set<string>();
    for (let i = 0; i < 36; i++) {
      const [x, z] = penSpot(i, 36, big.pen);
      spots.add(`${x},${z}`);
      expect(Math.abs(x - big.pen.cx)).toBeLessThanOrEqual(big.pen.w / 2 - 0.5 + 1e-9);
      expect(Math.abs(z - big.pen.cz)).toBeLessThanOrEqual(big.pen.d / 2 - 0.5 + 1e-9);
    }
    expect(spots.size).toBe(36);
  });
  it('the pen is a roomy pasture, not a box: at least 11 units a side for 16 animals', () => {
    expect(farmLayout(16, false).pen.w).toBeGreaterThanOrEqual(11);
    expect(farmLayout(16, true).pen.d).toBeGreaterThanOrEqual(11);
  });
  it('bounds contain field and pen', () => {
    for (const portrait of [false, true]) {
      const L = farmLayout(16, portrait);
      for (const r of [L.field, L.pen]) {
        expect(r.cx - r.w / 2).toBeGreaterThan(L.bounds.cx - L.bounds.w / 2);
        expect(r.cx + r.w / 2).toBeLessThan(L.bounds.cx + L.bounds.w / 2);
        expect(r.cz - r.d / 2).toBeGreaterThan(L.bounds.cz - L.bounds.d / 2);
        expect(r.cz + r.d / 2).toBeLessThan(L.bounds.cz + L.bounds.d / 2);
      }
    }
  });
});

describe('decorSpots', () => {
  const inside = ([x, z]: [number, number], r: Rect, pad: number) =>
    Math.abs(x - r.cx) < r.w / 2 + pad && Math.abs(z - r.cz) < r.d / 2 + pad;
  const overlaps = (a: Rect, b: Rect) =>
    Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 && Math.abs(a.cz - b.cz) < (a.d + b.d) / 2;

  for (const maxAnimals of [16, 36]) {
    for (const portrait of [false, true]) {
      it(`keeps decor off the field and pen (${maxAnimals} animals, ${portrait ? 'portrait' : 'landscape'})`, () => {
        const L = farmLayout(maxAnimals, portrait);
        const d = decorSpots(L);
        const points: [number, number][] = [d.house, d.doghouse, d.pond, d.well, d.scarecrow, d.flowerbed, d.barrel, d.haystack, d.kalyna, d.windmill, ...d.trees];
        expect(d.windmill).toBeDefined();
        expect(d.haystack).toBeDefined();
        expect(d.kalyna).toBeDefined();
        expect(d.trees.length).toBeGreaterThanOrEqual(4);
        for (const p of points) {
          expect(inside(p, L.field, 0.5), `field ${p}`).toBe(false);
          expect(inside(p, L.pen, 0.5), `pen ${p}`).toBe(false);
          expect(inside(p, L.bounds, 0), `bounds ${p}`).toBe(true);
        }
        // Pets must not wander through the house or the yard furniture.
        const house: Rect = { cx: d.house[0], cz: d.house[1], w: 3.7 + 0.8, d: 2.9 + 0.8 };
        expect(overlaps(d.petArea, house), 'pet area vs house').toBe(false);
        for (const p of [d.doghouse, d.well, d.barrel, d.kalyna, d.flowerbed, d.scarecrow, d.haystack]) {
          expect(inside(p, d.petArea, 0.3), `pet area vs ${p}`).toBe(false);
        }
        expect(overlaps(d.petArea, L.field)).toBe(false);
        expect(overlaps(d.petArea, L.pen)).toBe(false);
      });
    }
  }
});

describe('animal zones', () => {
  const overlaps = (a: Rect, b: Rect) =>
    Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 && Math.abs(a.cz - b.cz) < (a.d + b.d) / 2;
  const inside = ([x, z]: [number, number], r: Rect, pad: number) =>
    Math.abs(x - r.cx) < r.w / 2 + pad && Math.abs(z - r.cz) < r.d / 2 + pad;

  it('every animal lives somewhere that suits it, and bees are never in with livestock', () => {
    for (const id of Object.keys(ANIMALS) as AnimalId[]) expect(animalZone(id), id).toBeDefined();
    expect(animalZone('bee')).toBe('apiary');
    expect(animalZone('cow')).toBe('pasture');
    expect(animalZone('horse')).toBe('pasture');
    expect(animalZone('sheep')).toBe('pasture');
    expect(animalZone('goat')).toBe('pasture');
    expect(animalZone('pig')).toBe('pigsty');
    expect(animalZone('chicken')).toBe('poultry');
    expect(animalZone('turkey')).toBe('poultry');
    expect(animalZone('duck')).toBe('water');
    expect(animalZone('goose')).toBe('water');
    expect(animalZone('rabbit')).toBe('hutch');
    expect(animalZone('cat')).toBe('pets');
    expect(animalZone('dog')).toBe('pets');
  });

  for (const maxAnimals of [16, 36]) {
    for (const portrait of [false, true]) {
      it(`zones keep off the field and off each other (${maxAnimals} animals, ${portrait ? 'portrait' : 'landscape'})`, () => {
        const L = farmLayout(maxAnimals, portrait);
        const z = zoneRects(L);
        const names = Object.keys(z) as Zone[];
        expect(z.pasture).toEqual(L.pen);
        for (const a of names) {
          expect(overlaps(z[a], L.field), `${a} vs field`).toBe(false);
          // inside the area the camera can reach
          expect(overlaps(z[a], L.bounds), `${a} in bounds`).toBe(true);
          expect(Math.abs(z[a].cx - L.bounds.cx) + z[a].w / 2).toBeLessThanOrEqual(L.bounds.w / 2 + 1e-6);
          expect(Math.abs(z[a].cz - L.bounds.cz) + z[a].d / 2).toBeLessThanOrEqual(L.bounds.d / 2 + 1e-6);
          for (const b of names) if (a < b) expect(overlaps(z[a], z[b]), `${a} vs ${b}`).toBe(false);
        }
        // Fenced yards hold nothing but their animals.
        const d = decorSpots(L);
        for (const yard of ['poultry', 'pigsty', 'hutch'] as const) {
          for (const p of [d.house, d.doghouse, d.well, d.barrel, d.kalyna, d.flowerbed, d.scarecrow, d.haystack, d.windmill, ...d.trees]) {
            expect(inside(p, z[yard], 0.4), `${yard} vs ${p}`).toBe(false);
          }
        }
      });
    }
  }
  it('the tractor has a lane of its own along the front of the field', () => {
    const hit = (a: Rect, b: Rect) => Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 && Math.abs(a.cz - b.cz) < (a.d + b.d) / 2;
    for (const portrait of [false, true]) {
      for (const animals of [4, 9, 16, 25]) {
        const L = farmLayout(animals, portrait);
        const lane = tractorLane(L);
        expect(lane.w).toBeGreaterThan(6);
        expect(hit(lane, L.field), 'field').toBe(false);
        expect(hit(lane, L.pen), 'pen').toBe(false);
        for (const [name, zone] of Object.entries(zoneRects(L))) expect(hit(lane, zone), name).toBe(false);
      }
    }
  });
});
