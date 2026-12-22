import { CanvasTexture, Color } from 'three';

/** Brighter than white: with bloom on, anything in these colours glows. */
export const HOT_GOLD = new Color('#fff0b0').multiplyScalar(2.4);
export const HOT_LAMP = new Color('#ffc04d').multiplyScalar(3);
export const HOT_FIREFLY = new Color('#e9ff8a').multiplyScalar(3);

let texture: CanvasTexture | null = null;

/** Soft round falloff, for light pooled on the ground under something that glows. */
export function haloTexture(): CanvasTexture {
  if (!texture) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    texture = new CanvasTexture(canvas);
  }
  return texture;
}
