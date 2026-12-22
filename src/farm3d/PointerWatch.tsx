import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { lookAtSpot } from './attention';

const GROUND = new Plane(new Vector3(0, 1, 0), 0);

/** Tells the animals where on the ground the player's pointer or finger is, so they can look at it. */
export function PointerWatch() {
  const gl = useThree((s) => s.gl);
  const ndc = useRef(new Vector2());
  const moved = useRef(false);
  const ray = useRef(new Raycaster());
  const hit = useRef(new Vector3());

  useEffect(() => {
    const el = gl.domElement;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      ndc.current.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      moved.current = true;
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerdown', onMove);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', onMove);
    };
  }, [gl]);

  useFrame(({ camera }) => {
    if (!moved.current) return;
    moved.current = false;
    ray.current.setFromCamera(ndc.current, camera);
    if (ray.current.ray.intersectPlane(GROUND, hit.current)) lookAtSpot(hit.current.x, hit.current.z, performance.now());
  });
  return null;
}
