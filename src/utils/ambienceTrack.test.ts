import { describe, it, expect } from 'vitest';
import { ambienceTrack } from './ambienceTrack';

describe('ambienceTrack', () => {
  it('weather comes first: rain and storms are heard over everything', () => {
    expect(ambienceTrack('summer', false, 'rainy')).toBe('amb-rain');
    expect(ambienceTrack('autumn', true, 'stormy')).toBe('amb-storm');
  });
  it('fair weather: birds by day, frogs at night', () => {
    expect(ambienceTrack('spring', false, 'sunny')).toBe('amb-birds');
    expect(ambienceTrack('summer', true, 'sunny')).toBe('amb-frogs');
  });
  it('winter is quiet: no birds, no frogs, and snow falls silently', () => {
    expect(ambienceTrack('winter', false, 'sunny')).toBeNull();
    expect(ambienceTrack('winter', true, 'snowy')).toBeNull();
  });
});
