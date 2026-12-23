import type { Season, WeatherType } from '../types';

export type AmbienceTrack = 'amb-birds' | 'amb-frogs' | 'amb-rain' | 'amb-storm';

/** Which background recording (public/sounds) suits the moment; null for silence. */
export function ambienceTrack(season: Season, night: boolean, weather: WeatherType): AmbienceTrack | null {
  if (weather === 'stormy') return 'amb-storm';
  if (weather === 'rainy') return 'amb-rain';
  if (season === 'winter') return null;
  return night ? 'amb-frogs' : 'amb-birds';
}
