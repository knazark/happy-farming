import { Suspense, useMemo, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Color, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import { haloTexture } from './glow';
import { Boundary } from './ModelOrFallback';
import { bakedMaterial } from './style';

const WHITE = new Color('#ffffff');
/** Parts that lie under snow in winter. */
const SNOWED = /^(thatch|mound)/;

function Model({ url, snow, pool, spin }: { url: string; snow: boolean; pool: [number, number]; spin?: string }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const old = mesh.material as MeshStandardMaterial;
      mesh.material = bakedMaterial(snow && SNOWED.test(old.name) ? '#f4f7fb' : `#${(old.color ?? WHITE).getHexString()}`);
      mesh.castShadow = true;
    });
    return copy;
  }, [scene, snow]);
  const turning = useMemo<Object3D | null>(() => (spin ? model.getObjectByName(spin) ?? null : null), [model, spin]);
  useFrame(({ clock }) => {
    // Never quite steady: the wind picks up and drops.
    const t = clock.elapsedTime;
    // eslint-disable-next-line react-hooks/immutability -- a scene object, turned every frame
    if (turning) turning.rotation.z = t * 0.55 + Math.sin(t * 0.3) * 0.4;
  });
  return (
    <>
      {/* the soft dark pool a building stands in */}
      <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={pool} />
        <meshBasicMaterial map={haloTexture()} color="#1b1440" transparent opacity={0.45} depthWrite={false} toneMapped={false} />
      </mesh>
      <primitive object={model} />
    </>
  );
}

/**
 * A building modelled and baked in Blender (assets-src/toybox/farmstead.blender.py), standing at
 * `at`. `fallback` (the same building made in code) shows while it loads, or if it cannot.
 */
export function Baked({ url, at, turn = 0, snow, pool, spin, fallback }: {
  url: string;
  at: [number, number];
  turn?: number;
  snow: boolean;
  /** Size of the shadow pool under it. */
  pool: [number, number];
  /** Name of a part that turns in the wind. */
  spin?: string;
  fallback: ReactNode;
}) {
  return (
    <Boundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <group position={[at[0], 0, at[1]]} rotation={[0, turn, 0]}>
          <Model url={url} snow={snow} pool={pool} spin={spin} />
        </group>
      </Suspense>
    </Boundary>
  );
}
