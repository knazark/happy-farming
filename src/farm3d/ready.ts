import type { AnimalSlot, PlotState } from '../types';
import { ANIMALS } from '../constants/animals';
import { CROPS } from '../constants/crops';
import { animalStatus } from './animalStatus';

export type ReadyTarget = { kind: 'plot' | 'animal'; index: number };

export type ReadySummary = {
  /** What is waiting to be collected, grouped by its icon, in the order first seen. */
  items: { emoji: string; count: number }[];
  total: number;
  /** Animals that will not produce until fed. */
  hungry: number;
  /** Where each ready thing is, plots first. */
  targets: ReadyTarget[];
};

/** Everything on the farm that is ready for the player right now. */
export function readySummary(plots: PlotState[], animals: AnimalSlot[], now: number, feedActiveUntil: number): ReadySummary {
  const counts = new Map<string, number>();
  const targets: ReadyTarget[] = [];
  const add = (emoji: string, target: ReadyTarget) => {
    counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
    targets.push(target);
  };
  plots.forEach((plot, index) => {
    if (plot.status === 'ready') add(CROPS[plot.cropId]?.emoji ?? '🌱', { kind: 'plot', index });
    else if (plot.status === 'wood_ready') add('🪵', { kind: 'plot', index });
  });
  let hungry = 0;
  animals.forEach((slot, index) => {
    const status = animalStatus(slot, now, feedActiveUntil);
    if (status.kind === 'ready') add(ANIMALS[slot.animalId].productEmoji, { kind: 'animal', index });
    else if (status.kind === 'hungry') hungry++;
  });
  // Crops keep their place ahead of firewood and animal products.
  const order = [...counts.entries()];
  const rank = (emoji: string) => (emoji === '🪵' ? 1 : Object.values(ANIMALS).some((a) => a.productEmoji === emoji) ? 2 : 0);
  order.sort((a, b) => rank(a[0]) - rank(b[0]));
  const items = order.map(([emoji, count]) => ({ emoji, count }));
  return { items, total: targets.length, hungry, targets };
}
