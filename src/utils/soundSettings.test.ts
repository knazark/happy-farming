import { describe, it, expect } from 'vitest';
import { noteHz, isSoundOn, setSoundOn } from './soundSettings';

describe('sound settings', () => {
  it('notes climb a major pentatonic scale, an octave every five steps', () => {
    expect(noteHz(0)).toBeCloseTo(523.25, 1);
    expect(noteHz(5)).toBeCloseTo(1046.5, 1);
    expect(noteHz(1) / noteHz(0)).toBeCloseTo(Math.pow(2, 2 / 12), 4);
    expect(noteHz(3) / noteHz(0)).toBeCloseTo(Math.pow(2, 7 / 12), 4);
    for (let i = -5; i < 10; i++) expect(noteHz(i + 1)).toBeGreaterThan(noteHz(i));
  });
  it('sound is on by default, and the choice is remembered', () => {
    const data: Record<string, string> = {};
    const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
    expect(isSoundOn(storage)).toBe(true);
    setSoundOn(false, storage);
    expect(data).toEqual({ hf_sound: '0' });
    expect(isSoundOn(storage)).toBe(false);
    setSoundOn(true, storage);
    expect(isSoundOn(storage)).toBe(true);
  });
  it('a broken storage means sound stays on and nothing throws', () => {
    const bad = { getItem(): string | null { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(isSoundOn(bad)).toBe(true);
    expect(() => setSoundOn(false, bad)).not.toThrow();
  });
});
