import './gltfSetup';
import { Suspense, useMemo, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Color, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import { haloTexture } from './glow';
import { Boundary } from './ModelOrFallback';
import { bakedMaterial } from './style';

const WHITE = new Color('#ffffff');
/** Parts that lie under snow in winter. */
const SNOWED = /^(thatch(?!_stack)|mound)/;

type Look = {
  /** Colours for named materials, in place of the model's own: a crown takes the season's green. */
  tint?: Record<string, string>;
  /** Name of a part that sways in the breeze, and a number that sets its own beat. */
  sway?: string;
  seed?: number;
  /** Materials (by the start of their name) whose parts are left out: blossom out of season, flowers under snow. */
  hide?: string[];
};

function Model({ url, snow, pool, spin, tint, sway, seed = 0, hide }: { url: string; snow: boolean; pool: [number, number]; spin?: string } & Look) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const old = mesh.material as MeshStandardMaterial;
      if (hide?.some((name) => old.name.startsWith(name))) {
        mesh.visible = false;
        return;
      }
      mesh.material = bakedMaterial(tint?.[old.name] ?? (snow && SNOWED.test(old.name) ? '#f4f7fb' : `#${(old.color ?? WHITE).getHexString()}`));
      mesh.castShadow = true;
    });
    return copy;
  }, [scene, snow, tint, hide]);
  const swaying = useMemo<Object3D | null>(() => (sway ? model.getObjectByName(sway) ?? null : null), [model, sway]);
  const turning = useMemo<Object3D | null>(() => (spin ? model.getObjectByName(spin) ?? null : null), [model, spin]);
  useFrame(({ clock }) => {
    // Never quite steady: the wind picks up and drops.
    const t = clock.elapsedTime;
    // eslint-disable-next-line react-hooks/immutability -- a scene object, turned every frame
    if (turning) turning.rotation.z = t * 0.55 + Math.sin(t * 0.3) * 0.4;
    if (swaying) {
      // eslint-disable-next-line react-hooks/immutability -- a scene object, moved every frame
      swaying.rotation.z = Math.sin(t * 0.9 + seed) * 0.04;
      swaying.rotation.x = Math.cos(t * 0.7 + seed * 2) * 0.03;
    }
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
export function Baked({ url, at, lift = 0, turn = 0, scale = 1, snow, pool, spin, tint, sway, seed, hide, fallback, children }: {
  url: string;
  at: [number, number];
  turn?: number;
  snow: boolean;
  /** Size of the shadow pool under it. */
  pool: [number, number];
  /** Name of a part that turns in the wind. */
  spin?: string;
  scale?: number;
  /** Height of the ground it stands on. */
  lift?: number;
  fallback: ReactNode;
  /** Extra things standing with it, in its own space. */
  children?: ReactNode;
} & Look) {
  return (
    <Boundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <group position={[at[0], lift, at[1]]} rotation={[0, turn, 0]} scale={scale}>
          <Model url={url} snow={snow} pool={pool} spin={spin} tint={tint} sway={sway} seed={seed} hide={hide} />
          {children}
        </group>
      </Suspense>
    </Boundary>
  );
}
