import { describe, it, expect } from 'vitest';
import { resolveViewMode, loadViewMode, saveViewMode, setViewMode, markUnavailable, is3dUnavailable } from './viewMode';

describe('viewMode', () => {
  it('no WebGL forces 2d', () => expect(resolveViewMode('3d', false)).toBe('2d'));
  it('an old saved choice of 2d no longer applies: the farm is 3D wherever it can run', () => expect(resolveViewMode('2d', true)).toBe('3d'));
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

describe('3D unavailable for this session', () => {
  it('an unavailable 3D view resolves to 2d even when 3d is saved', () =>
    expect(resolveViewMode('3d', true, true)).toBe('2d'));
  it('marking 3D unavailable is remembered until the player picks a view again', () => {
    const events: string[] = [];
    const target = { dispatchEvent: (e: Event) => { events.push(e.type); return true; } };
    const data: Record<string, string> = {};
    const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
    expect(is3dUnavailable()).toBe(false);
    markUnavailable(target);
    expect(is3dUnavailable()).toBe(true);
    expect(data).toEqual({}); // the saved choice is not touched
    setViewMode('3d', storage, target);
    expect(is3dUnavailable()).toBe(false); // an explicit choice retries 3D
    expect(data).toEqual({ hf_view: '3d' });
    expect(events).toEqual(['hf-view-change', 'hf-view-change']);
  });
});
