import type { CropDef, Season } from '../types';
import { CROP_LIST } from '../constants/crops';
import { SEASONAL_CROP_BONUS } from '../constants/seasons';

export type AvailableCrop = {
  crop: CropDef;
  affordable: boolean;
  /** Coins short of the seed price (0 when affordable). */
  missing: number;
  /** Highest profit per minute among the crops the player can pay for. */
  best: boolean;
  /** Shortest growth time among the crops the player can pay for. */
  fastest: boolean;
  /** Grows faster in the current season. */
  seasonBonus: boolean;
};

export type UnavailableCrop = { crop: CropDef; reason: 'season' | 'level' };

/** What the crop picker shows: what can be planted now, and what cannot and why. */
export function cropChoices({ level, season, coins, free }: {
  level: number;
  season: Season;
  coins: number;
  /** Auto-planting does not charge up front, so price is ignored. */
  free: boolean;
}): { available: AvailableCrop[]; unavailable: UnavailableCrop[] } {
  const available: AvailableCrop[] = [];
  const unavailable: UnavailableCrop[] = [];
  const bonus = SEASONAL_CROP_BONUS[season] ?? [];

  for (const crop of CROP_LIST) {
    if (crop.unlockLevel > level) unavailable.push({ crop, reason: 'level' });
    else if (crop.seasonOnly && crop.seasonOnly !== season) unavailable.push({ crop, reason: 'season' });
    else {
      const affordable = free || coins >= crop.seedPrice;
      available.push({
        crop,
        affordable,
        missing: affordable ? 0 : crop.seedPrice - coins,
        best: false,
        fastest: false,
        seasonBonus: bonus.includes(crop.id),
      });
    }
  }

  const payable = available.filter((c) => c.affordable);
  if (payable.length > 0) {
    const rate = (c: AvailableCrop) => (c.crop.sellPrice - c.crop.seedPrice) / c.crop.growthTime;
    payable.reduce((a, b) => (rate(b) > rate(a) ? b : a)).best = true;
    payable.reduce((a, b) => (b.crop.growthTime < a.crop.growthTime ? b : a)).fastest = true;
  }
  // Season-locked crops first: they come back by themselves; level-locked ones need play.
  unavailable.sort((a, b) => (a.reason === b.reason ? a.crop.unlockLevel - b.crop.unlockLevel : a.reason === 'season' ? -1 : 1));
  return { available, unavailable };
}
