/**
 * What the animals are paying attention to: the player's pointer or finger on the ground,
 * and the last animal that was petted. Shared by every animal, read once a frame.
 */

/** How far a head turns to either side, radians. */
export const LOOK_MAX = 0.9;
/** Animals notice the pointer within this distance, world units. */
export const LOOK_RANGE = 5;
/** Neighbours this close to a petted animal jump for joy too. */
export const CHEER_RANGE = 3.2;
/** How long a spot stays interesting after the pointer stops, ms. */
export const LOOK_MS = 2500;

const BEHIND = 2.5;

/**
 * Head turn (radians, + towards the animal's left, i.e. +x when it faces +z) for an animal at
 * (x, z) facing `facing` to look at (px, pz). Zero when there is nothing sensible to look at.
 */
export function lookYaw(x: number, z: number, facing: number, px: number, pz: number): number {
  const dx = px - x;
  const dz = pz - z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.3 || dist > LOOK_RANGE) return 0;
  const raw = Math.atan2(dx, dz) - facing;
  const angle = Math.atan2(Math.sin(raw), Math.cos(raw));
  if (Math.abs(angle) > BEHIND) return 0;
  return Math.max(-LOOK_MAX, Math.min(LOOK_MAX, angle));
}

/** Seconds before a neighbour `dist` away joins in after an animal is petted; null if too far. */
export function cheerDelay(dist: number): number | null {
  if (dist > CHEER_RANGE) return null;
  return 0.12 + dist * 0.16;
}

/** The live state. Times are `performance.now()` milliseconds. */
export const attention = {
  x: 0,
  z: 0,
  /** The spot is worth looking at until then. */
  until: 0,
  tapX: 0,
  tapZ: 0,
  /** When an animal was last petted; each animal reacts to a given tap once. */
  tapAt: 0,
};

export function lookAtSpot(x: number, z: number, now: number): void {
  attention.x = x;
  attention.z = z;
  attention.until = now + LOOK_MS;
}

export function petted(x: number, z: number, now: number): void {
  attention.tapX = x;
  attention.tapZ = z;
  attention.tapAt = now;
  lookAtSpot(x, z, now);
}
