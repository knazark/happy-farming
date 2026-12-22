/** Every animal on the farm, so that they can keep out of each other's space. */
export type Body = { x: number; z: number; /** How much room it takes. */ r: number; /** Per-animal number in [0, 1). */ seed: number };

export const herd = new Set<Body>();

/** How far `me` should move this instant so it does not stand inside anyone: half of each overlap. */
export function pushApart(me: Body, others: Iterable<Body>): [number, number] {
  let px = 0;
  let pz = 0;
  for (const o of others) {
    if (o === me) continue;
    const dx = me.x - o.x;
    const dz = me.z - o.z;
    const d = Math.hypot(dx, dz);
    const overlap = me.r + o.r - d;
    if (overlap <= 0) continue;
    if (d > 1e-4) {
      px += (dx / d) * overlap * 0.5;
      pz += (dz / d) * overlap * 0.5;
    } else {
      // Exactly on top of each other: part along a line both agree on, the lower seed one way.
      const a = (Math.min(me.seed, o.seed) + Math.max(me.seed, o.seed)) * Math.PI;
      const side = me.seed <= o.seed ? 1 : -1;
      px += Math.cos(a) * overlap * 0.5 * side;
      pz += Math.sin(a) * overlap * 0.5 * side;
    }
  }
  return [px, pz];
}
