import { describe, it, expect } from 'vitest';
import { resolveViewMode, loadViewMode, saveViewMode } from './viewMode';

describe('viewMode', () => {
  it('no WebGL forces 2d', () => expect(resolveViewMode('3d', false)).toBe('2d'));
  it('saved 2d is respected', () => expect(resolveViewMode('2d', true)).toBe('2d'));
  it('default is 3d', () => expect(resolveViewMode(null, true)).toBe('3d'));
  it('garbage in storage falls back to 3d', () => expect(resolveViewMode('banana', true)).toBe('3d'));
  it('round-trips through storage under hf_view', () => {
    const data: Record<string, string> = {};
    const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
    saveViewMode('2d', storage);
    expect(data).toEqual({ hf_view: '2d' });
    expect(loadViewMode(storage)).toBe('2d');
  });
  it('storage errors are swallowed', () => {
    const bad = { getItem(): string | null { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(loadViewMode(bad)).toBeNull();
    expect(() => saveViewMode('2d', bad)).not.toThrow();
  });
});
