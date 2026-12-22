import { describe, it, expect } from 'vitest';
import type { AnimalId } from '../types';
import { ANIMALS } from '../constants/animals';
import { CRITTERS, stepPhase, blink, legPose } from './critters';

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
  it('the rabbit hops; the dog, the cat and the horse can break into a run', () => {
    expect(CRITTERS.rabbit.kind === 'quad' && CRITTERS.rabbit.gait).toBe('hop');
    for (const id of ['dog', 'cat', 'horse'] as const) expect(CRITTERS[id].kind === 'quad' && CRITTERS[id].fast).toBe(true);
    expect(CRITTERS.cow.kind === 'quad' && CRITTERS.cow.fast).toBeFalsy();
  });
});

describe('legPose', () => {
  const legs = [0, 1, 2, 3] as const; // front-left, front-right, back-left, back-right
  it('knees only ever bend one way', () => {
    for (let phase = 0; phase < 7; phase += 0.1) {
      for (const i of legs) expect(legPose(phase, i, 'walk', 1, 0).knee).toBeGreaterThanOrEqual(0);
    }
  });
  it('walking moves diagonal pairs together and the others opposite', () => {
    const p = legs.map((i) => legPose(1, i, 'walk', 1, 0).hip);
    expect(p[0]).toBeCloseTo(p[3]);
    expect(p[1]).toBeCloseTo(p[2]);
    expect(p[0]).toBeCloseTo(-p[1]);
  });
  it('hopping moves both hind legs together, against both front legs', () => {
    const p = legs.map((i) => legPose(1, i, 'hop', 1, 0).hip);
    expect(p[2]).toBeCloseTo(p[3]);
    expect(p[0]).toBeCloseTo(p[1]);
    expect(Math.sign(p[0])).toBe(-Math.sign(p[2]));
  });
  it('standing still, legs are straight; the foot lifts on the forward swing', () => {
    for (const i of legs) expect(legPose(2, i, 'walk', 0, 0)).toEqual({ hip: 0, knee: 0 });
    const knees = Array.from({ length: 63 }, (_, k) => legPose(k / 10, 0, 'walk', 1, 0).knee);
    expect(Math.max(...knees)).toBeGreaterThan(0.5);
    expect(Math.min(...knees)).toBeCloseTo(0, 1);
  });
  it('lying down folds every leg under the body', () => {
    for (const i of legs) {
      const p = legPose(0, i, 'walk', 0, 1);
      expect(p.knee).toBeGreaterThan(1.5);
      expect(Math.abs(p.hip)).toBeGreaterThan(0.8);
    }
  });
});
