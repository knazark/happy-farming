import type { Season } from '../types';

export type ScenePalette = {
  sky: string;
  grass: string;
  foliage: string;
  soil: string;
  sun: string;
  sunIntensity: number;
  ambient: number;
  snow: boolean;
};

const SEASONS: Record<Season, Pick<ScenePalette, 'grass' | 'foliage' | 'soil' | 'snow'>> = {
  spring: { grass: '#8bc34a', foliage: '#66bb6a', soil: '#6d4c33', snow: false },
  summer: { grass: '#7cb342', foliage: '#43a047', soil: '#6d4c33', snow: false },
  autumn: { grass: '#c0a94a', foliage: '#e08a2e', soil: '#6b4a30', snow: false },
  winter: { grass: '#eef3f7', foliage: '#cfd8dc', soil: '#7a6658', snow: true },
};

const DAY = { sky: '#bfe3f5', sun: '#fff3d6', sunIntensity: 2.2, ambient: 0.9 };
const NIGHT = { sky: '#1b2440', sun: '#9db4ff', sunIntensity: 0.6, ambient: 0.35 };

export function scenePalette(season: Season, night: boolean): ScenePalette {
  return { ...(SEASONS[season] ?? SEASONS.spring), ...(night ? NIGHT : DAY) };
}
