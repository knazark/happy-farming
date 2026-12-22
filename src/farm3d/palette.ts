import type { Season } from '../types';

/**
 * Colours for one season and time of day. The look is cel-shaded with tinted shadows:
 * lit surfaces get `sun`, surfaces in shadow get only `shade`, so shadows take a hue
 * (cool under a warm sun, red in autumn) instead of going grey.
 */
export type ScenePalette = {
  sky: string;
  grass: string;
  /** Grass blades standing on the meadow: a step away from the ground colour. */
  blade: string;
  foliage: string;
  /** Second leaf colour mixed into every crown. */
  foliage2: string;
  soil: string;
  water: string;
  sun: string;
  sunIntensity: number;
  shade: string;
  shadeIntensity: number;
  snow: boolean;
};

type SeasonColours = Pick<ScenePalette, 'grass' | 'blade' | 'foliage' | 'foliage2' | 'soil' | 'water' | 'shade' | 'snow'>;

const SEASONS: Record<Season, SeasonColours> = {
  spring: { grass: '#9ed24a', blade: '#74bf3a', foliage: '#4fbf5a', foliage2: '#a6dc5a', soil: '#7a4a2e', water: '#1f8fa0', shade: '#4aa8c8', snow: false },
  summer: { grass: '#b4d335', blade: '#86bd2a', foliage: '#2faa4c', foliage2: '#7fcf3e', soil: '#7a4a2e', water: '#1c8a9a', shade: '#3fb89a', snow: false },
  autumn: { grass: '#f08a24', blade: '#f6b62e', foliage: '#e0341f', foliage2: '#f2b21d', soil: '#6e3a26', water: '#1f6f78', shade: '#d8263a', snow: false },
  winter: { grass: '#e6f0ff', blade: '#c9dcf5', foliage: '#b9d2ee', foliage2: '#e9f2ff', soil: '#7d6a66', water: '#bfe4f5', shade: '#6f90e8', snow: true },
};

// `sun` times `sunIntensity` multiplies lit surfaces; `shade` times `shadeIntensity` multiplies shaded ones.
const DAY = { sky: '#bfe3f5', sun: '#fff1d6', sunIntensity: 1.15, shadeIntensity: 1.3 };
const NIGHT = { sky: '#141a3a', sun: '#cfcaff', sunIntensity: 1.0, shade: '#6f63e6', shadeIntensity: 0.9 };
/** Night is a colour grade, not just less light: every surface is pulled towards this violet. */
const NIGHT_TINT = '#4338b8';
const NIGHT_MIX = 0.7;

function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return '#' + [1, 3, 5]
    .map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0'))
    .join('');
}

export function scenePalette(season: Season, night: boolean): ScenePalette {
  const colours = SEASONS[season] ?? SEASONS.spring;
  if (!night) return { ...colours, ...DAY };
  const dusk = (hex: string) => mix(hex, NIGHT_TINT, NIGHT_MIX);
  return {
    ...colours,
    grass: dusk(colours.grass),
    blade: dusk(colours.blade),
    foliage: dusk(colours.foliage),
    foliage2: dusk(colours.foliage2),
    soil: dusk(colours.soil),
    water: dusk(colours.water),
    ...NIGHT,
  };
}
