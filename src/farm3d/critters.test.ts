import { describe, it, expect } from 'vitest';
import type { AnimalId } from '../types';
import { ANIMALS } from '../constants/animals';
import { CRITTERS, stepPhase, blink } from './critters';

describe('critters', () => {
  it('every animal in the game has a body plan', () => {
    for (const id of Object.keys(ANIMALS) as AnimalId[]) {
      const c = CRITTERS[id];
      expect(c, id).toBeDefined();
      expect(['quad', 'bird', 'hive']).toContain(c.kind);
    }
  });
  it('four-legged animals have sane proportions and colours', () => {
    for (const [id, c] of Object.entries(CRITTERS)) {
      if (c.kind !== 'quad') continue;
      expect(c.body[0], id).toBeGreaterThan(c.body[2] * 0.9); // longer than wide
      expect(c.leg, id).toBeGreaterThan(0.1);
      expect(c.color, id).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
  it('birds walk on two legs, the rest of the walkers on four', () => {
    for (const id of ['chicken', 'duck', 'goose', 'turkey'] as const) expect(CRITTERS[id].kind).toBe('bird');
    for (const id of ['cow', 'pig', 'sheep', 'goat', 'horse', 'dog', 'cat', 'rabbit'] as const) expect(CRITTERS[id].kind).toBe('quad');
    expect(CRITTERS.bee.kind).toBe('hive');
  });
  it('the walk cycle advances with distance, one full cycle per two strides', () => {
    expect(stepPhase(0, 0, 0.4)).toBe(0);
    expect(stepPhase(0, 0.8, 0.4)).toBeCloseTo(Math.PI * 2);
    expect(stepPhase(1, 0.1, 0.4)).toBeGreaterThan(1);
  });
  it('eyes are open most of the time and shut briefly, at a time that differs per animal', () => {
    let closed = 0;
    for (let t = 0; t < 60; t += 0.02) if (blink(t, 0.3) < 0.5) closed++;
    const share = closed / 3000;
    expect(share).toBeGreaterThan(0.01);
    expect(share).toBeLessThan(0.1);
    const a = [], b = [];
    for (let t = 0; t < 20; t += 0.05) { a.push(blink(t, 0.1) < 0.5); b.push(blink(t, 0.7) < 0.5); }
    expect(a).not.toEqual(b);
  });
});
