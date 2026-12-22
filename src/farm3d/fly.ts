/**
 * Little rewards that fly across the screen: the harvest jumping into the purse, hearts over a
 * petted animal. Plain DOM over the 3D scene, so they stay crisp and can reach the HUD.
 */
export type Point = { x: number; y: number };
export type Frame = Point & { scale: number; opacity: number };

/** Pop out from the tap, each piece its own way, then fly to the target, shrinking as it lands. */
export function flightPath(from: Point, to: Point, i: number, n: number): Frame[] {
  const a = (i / Math.max(n, 1)) * Math.PI * 2 - Math.PI / 2;
  const out = { x: from.x + Math.cos(a) * 46, y: from.y + Math.sin(a) * 46 - 18 };
  return [
    { ...from, scale: 0.4, opacity: 1 },
    { ...out, scale: 1.25, opacity: 1 },
    { x: (out.x + to.x) / 2, y: Math.min(out.y, to.y) - 30, scale: 1, opacity: 1 },
    { ...to, scale: 0.45, opacity: 0.9 },
  ];
}

/** Drift up from the tap with a little sideways wobble, fading out. */
export function floatPath(from: Point, i: number, n: number): Frame[] {
  const side = (i - (n - 1) / 2) * 22;
  return [
    { ...from, scale: 0.4, opacity: 1 },
    { x: from.x + side, y: from.y - 40, scale: 1.2, opacity: 1 },
    { x: from.x + side * 1.4, y: from.y - 95, scale: 1, opacity: 0 },
  ];
}

const last: Point = { x: 0, y: 0 };
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => { last.x = e.clientX; last.y = e.clientY; }, { capture: true, passive: true });
}

function still(): boolean {
  return typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function launch(emoji: string, frames: Frame[], duration: number, delay: number, done?: () => void) {
  const el = document.createElement('span');
  el.textContent = emoji;
  el.className = 'f3d-fly';
  document.body.appendChild(el);
  const anim = el.animate(
    frames.map((f) => ({ transform: `translate(${f.x}px, ${f.y}px) translate(-50%, -50%) scale(${f.scale})`, opacity: f.opacity })),
    { duration, delay, easing: 'cubic-bezier(0.3, 0.1, 0.3, 1)', fill: 'both' },
  );
  anim.onfinish = () => { el.remove(); done?.(); };
}

/** The harvest jumps from where the player tapped into the coin counter, which bumps as each piece lands. */
export function flyToPurse(emoji: string, count = 5) {
  const purse = typeof document === 'undefined' ? null : document.querySelector('.hud-coins');
  if (!purse || still()) return;
  const r = purse.getBoundingClientRect();
  const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  for (let i = 0; i < count; i++) {
    launch(emoji, flightPath({ ...last }, to, i, count), 760, i * 55, () => {
      purse.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 180 });
    });
  }
}

/** Hearts (or anything) floating up from where the player tapped. */
export function floatUp(emoji: string, count = 3) {
  if (typeof document === 'undefined' || still()) return;
  for (let i = 0; i < count; i++) launch(emoji, floatPath({ ...last }, i, count), 900, i * 90);
}
