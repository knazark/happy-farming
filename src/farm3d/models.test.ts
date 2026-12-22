import { describe, it, expect } from 'vitest';
import type { AnimalId, CropId } from '../types';
import { ANIMALS } from '../constants/animals';
import { CROPS } from '../constants/crops';
import { modelUrl, riggedUrl, AVAILABLE_MODELS, RIGGED_MODELS, RIGGED_HEIGHT, ANIMAL_SCALE, ANIMAL_COLOR, CROP_COLOR } from './models';

describe('models', () => {
  it('only shipped models get a url', () => {
    expect(modelUrl('chicken')).toBe('/models/chicken.glb');
    expect(modelUrl('definitely-missing')).toBeNull();
  });
  it('every listed model file exists in public/models', () => {
    const files = Object.keys(import.meta.glob('../../public/models/*.glb'));
    for (const id of AVAILABLE_MODELS) expect(files, id).toContain(`../../public/models/${id}.glb`);
  });
  it('rigged models are listed only when their file ships, and only they get a url', () => {
    const files = Object.keys(import.meta.glob('../../public/models/*.glb'));
    for (const id of RIGGED_MODELS) expect(files, id).toContain(`../../public/models/${id}.glb`);
    expect(riggedUrl('cow')).toBe('/models/cow.glb');
    expect(riggedUrl('chicken')).toBeNull();
    for (const id of ['cow', 'horse', 'pig', 'sheep', 'dog'] as const) {
      expect(RIGGED_MODELS.has(id), id).toBe(true);
      expect(RIGGED_HEIGHT[id], id).toBeGreaterThan(0.5);
    }
    // A horse stands taller than a cow, a cow than a pig, a pig than a dog.
    expect(RIGGED_HEIGHT.horse!).toBeGreaterThan(RIGGED_HEIGHT.cow!);
    expect(RIGGED_HEIGHT.cow!).toBeGreaterThan(RIGGED_HEIGHT.pig!);
    expect(RIGGED_HEIGHT.pig!).toBeGreaterThan(RIGGED_HEIGHT.dog!);
  });
  it('every animal has a scale and a fallback colour', () => {
    for (const id of Object.keys(ANIMALS) as AnimalId[]) {
      expect(ANIMAL_SCALE[id], id).toBeGreaterThan(0);
      expect(ANIMAL_COLOR[id], id).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
  it('every crop has a fallback colour', () => {
    for (const id of Object.keys(CROPS) as CropId[]) expect(CROP_COLOR[id], id).toMatch(/^#[0-9a-f]{6}$/);
  });
});
