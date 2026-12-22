/** The pond's outline: a soft, wandering bank instead of a polygon. Offsets are from its centre. */

const R = 2.5;
/** The pond is wider than it is deep. */
export const POND_STRETCH: [x: number, z: number] = [1.15, 0.85];
/** Nothing of the water lies further than this from the centre. */
export const POND_REACH = R * 1.17 * POND_STRETCH[0];

/** Radius of the bank in the direction `a`, before the stretch. The shader repeats this formula. */
export function pondRim(a: number): number {
  return R * (1 + 0.1 * Math.sin(2 * a + 0.6) + 0.07 * Math.sin(3 * a + 1.9));
}

/** Is the point on the water, at least `margin` in from the bank? */
export function inPond(dx: number, dz: number, margin = 0): boolean {
  const x = dx / POND_STRETCH[0];
  const z = dz / POND_STRETCH[1];
  return Math.hypot(x, z) < pondRim(Math.atan2(z, x)) - margin;
}

/** Points round the bank, pushed out (or in) by `grow`. */
export function pondOutline(n: number, grow = 0): [x: number, z: number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = pondRim(a) + grow;
    return [Math.cos(a) * r * POND_STRETCH[0], Math.sin(a) * r * POND_STRETCH[1]];
  });
}
