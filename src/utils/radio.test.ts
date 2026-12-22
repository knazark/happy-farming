import { describe, it, expect } from 'vitest';
import { STATIONS, stationById, nextStation } from './radio';

describe('radio stations', () => {
  it('each has its own id, a name and a secure stream address', () => {
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
    for (const s of STATIONS) {
      expect(s.name.length).toBeGreaterThan(2);
      expect(s.url.startsWith('https://')).toBe(true);
    }
  });
  it('an unknown or missing id falls back to the first station', () => {
    expect(stationById('nope')).toBe(STATIONS[0]);
    expect(stationById(null)).toBe(STATIONS[0]);
  });
  it('the dial goes round: after the last station comes the first', () => {
    expect(nextStation(STATIONS[0].id)).toBe(STATIONS[1]);
    expect(nextStation(STATIONS[STATIONS.length - 1].id)).toBe(STATIONS[0]);
  });
});
