import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, DoubleSide, Object3D, type InstancedMesh } from 'three';
import { seeded } from './grass';
import { solidMaterial, styledMaterial } from './style';

/**
 * A tree crown made of many small leaf cards scattered over a ball, in two mixed colours:
 * reads as foliage rather than as a green boulder.
 */
export function Crown({ radius, colors, seed, leaves = 150 }: {
  radius: number;
  colors: [string, string];
  seed: number;
  leaves?: number;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const cards = useMemo(() => {
    const rnd = seeded(seed * 7919 + 13);
    return Array.from({ length: leaves }, () => {
      // even spread over the sphere, pushed slightly in and out
      const u = rnd() * 2 - 1;
      const a = rnd() * Math.PI * 2;
      const r = radius * (0.78 + rnd() * 0.3);
      const s = Math.sqrt(1 - u * u);
      return {
        x: Math.cos(a) * s * r, y: u * r * 0.85, z: Math.sin(a) * s * r,
        rx: rnd() * Math.PI, ry: rnd() * Math.PI, rz: rnd() * Math.PI,
        size: 0.75 + rnd() * 0.6, mix: rnd(),
      };
    });
  }, [radius, seed, leaves]);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const dummy = new Object3D();
    const a = new Color(colors[0]);
    const b = new Color(colors[1]);
    const colour = new Color();
    cards.forEach((c, i) => {
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(c.rx, c.ry, c.rz);
      dummy.scale.setScalar(c.size);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, colour.copy(a).lerp(b, c.mix < 0.3 ? 1 : c.mix * 0.35));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [cards, colors]);

  const core = useMemo(() => solidMaterial(colors[0]), [colors]);
  const leaf = useMemo(() => styledMaterial('#ffffff', 'foliage', DoubleSide), []);
  return (
    <group>
      {/* solid core, so the ground never shows through the leaves */}
      <mesh castShadow material={core}>
        <icosahedronGeometry args={[radius * 0.8, 1]} />
      </mesh>
      <instancedMesh ref={mesh} args={[undefined, leaf, leaves]} castShadow>
        <planeGeometry args={[radius * 0.42, radius * 0.42]} />
      </instancedMesh>
    </group>
  );
}
