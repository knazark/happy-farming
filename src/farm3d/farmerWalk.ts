import { decorSpots, type FarmLayout } from './layout';
import { farmPaths } from './groundShape';

/** Somewhere the farmer stops on his round, and for how long (seconds). */
export type Stop = { x: number; z: number; wait: number };

/** An unhurried stroll, in units a second. */
export const FARMER_SPEED = 1.1;

/**
 * The farmer's round: up and down the strip of yard between the house and the garden road,
 * stopping by the pets, at his porch, at the flowerbed and at the scarecrow. He stays on the
 * yard side of the road, so the tractor never meets him.
 */
export function farmerStops(layout: FarmLayout): Stop[] {
  const d = decorSpots(layout);
  const roadZ = farmPaths(layout)[0][0][1];
  const z = roadZ - 1.1;
  return [
    { x: d.petArea.cx + d.petArea.w / 2 + 0.6, z, wait: 5 },
    { x: d.house[0] - 2.7, z, wait: 4 },
    { x: d.flowerbed[0], z, wait: 6 },
    { x: d.scarecrow[0] + 0.2, z, wait: 4 },
  ];
}

const leg = (a: Stop, b: Stop) => Math.hypot(b.x - a.x, b.z - a.z) / FARMER_SPEED;

/** How long one whole round takes: every wait and every walk, the walk home included. */
export function roundTime(stops: Stop[]): number {
  return stops.reduce((sum, s, i) => sum + s.wait + leg(s, stops[(i + 1) % stops.length]), 0);
}

/**
 * Where the farmer is `t` seconds into his rounds. `yaw` is a three.js rotation.y for a model
 * that looks along +z; standing, it is the way he last walked.
 */
export function farmerAt(stops: Stop[], t: number): { x: number; z: number; yaw: number; walking: boolean } {
  const total = roundTime(stops);
  let left = ((t % total) + total) % total;
  for (let i = 0; i < stops.length; i++) {
    const a = stops[i];
    const b = stops[(i + 1) % stops.length];
    const from = stops[(i - 1 + stops.length) % stops.length];
    if (left < a.wait) return { x: a.x, z: a.z, yaw: Math.atan2(a.x - from.x, a.z - from.z), walking: false };
    left -= a.wait;
    const walk = leg(a, b);
    if (left < walk) {
      const k = left / walk;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z), walking: true };
    }
    left -= walk;
  }
  return { x: stops[0].x, z: stops[0].z, yaw: 0, walking: false };
}
