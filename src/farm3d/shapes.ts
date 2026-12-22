import { PlaneGeometry, type BufferGeometry } from 'three';

/**
 * A hipped thatch roof over a `w` by `d` footprint, ridge along the long (x) side, `h` high.
 * Not flat planes: the slope bulges like a thick layer of straw, the eaves sag below the
 * wall-plate, and the surface ripples slightly.
 */
export function thatchRoof(w: number, d: number, h: number): BufferGeometry {
  const g = new PlaneGeometry(w, d, 16, 12);
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  const hw = w / 2;
  const hd = d / 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    // 0 at the eave, 1 on the ridge; the same pitch on all four sides.
    const t = Math.min(1, Math.max(0, Math.min(1 - Math.abs(z) / hd, (hw - Math.abs(x)) / hd)));
    const bulge = 1 - Math.pow(1 - t, 1.6);
    const sag = 0.14 * Math.pow(1 - t, 4);
    const ripple = Math.sin(x * 7 + z * 5) * 0.015 * t * (1 - t) * 4;
    p.setY(i, h * bulge - sag + ripple);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}
