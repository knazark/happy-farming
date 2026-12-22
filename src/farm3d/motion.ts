/** Exponential approach to a target; `lambda` is how fast (per second), independent of frame rate. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt);
}

export type Spring = { value: number; velocity: number };

const MAX_STEP = 1 / 30;

/** One step of a springy approach: overshoots a little, then settles. Safe for long frames. */
export function springStep(s: Spring, target: number, dt: number, stiffness = 170, damping = 14): Spring {
  let { value, velocity } = s;
  // Integrate in small sub-steps so a stalled tab cannot make the spring explode.
  let left = Math.min(dt, 0.25);
  while (left > 0) {
    const h = Math.min(left, MAX_STEP);
    velocity += (stiffness * (target - value) - damping * velocity) * h;
    value += velocity * h;
    left -= h;
  }
  return { value, velocity };
}

/** Size of a plant for its growth progress in [0, 1]: smooth, from a sprout to full size. */
export function growthScale(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return 0.35 + 0.65 * (1 - (1 - p) * (1 - p) * 0.4 - (1 - p) * 0.6);
}
