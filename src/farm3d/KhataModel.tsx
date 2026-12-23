import './gltfSetup';
import { useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { Color, MeshBasicMaterial, type Mesh, type MeshStandardMaterial } from 'three';
import { haloTexture, HOT_LAMP } from './glow';
import { bakedMaterial } from './style';

const URL = '/models/khata.glb';
const WHITE = new Color('#ffffff');
const LIT = new MeshBasicMaterial({ color: HOT_LAMP, toneMapped: false });

/**
 * The khata modelled in Blender (assets-src/toybox/khata.blender.py): rounded forms, layered
 * thatch, and soft shadow baked into its corners. Children are placed in the house's own space.
 */
export function KhataModel({ at, snow, night = false, children }: { at: [number, number]; snow: boolean; night?: boolean; children?: ReactNode }) {
  const { scene } = useGLTF(URL);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const old = mesh.material as MeshStandardMaterial;
      // under snow the thatch is white; everything else keeps its paint
      const straw = old.name.startsWith('thatch');
      // at night there is a lamp lit inside: the panes glow
      mesh.material = night && old.name === 'glass' ? LIT : bakedMaterial(snow && straw ? '#f4f7fb' : `#${(old.color ?? WHITE).getHexString()}`);
      mesh.castShadow = true;
      mesh.receiveShadow = false;
    });
    return copy;
  }, [scene, snow, night]);
  return (
    <group position={[at[0], 0, at[1]]}>
      {/* the soft dark pool a building stands in */}
      <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10.5, 8.5]} />
        <meshBasicMaterial map={haloTexture()} color="#1b1440" transparent opacity={0.5} depthWrite={false} toneMapped={false} />
      </mesh>
      <primitive object={model} />
      {children}
    </group>
  );
}
useGLTF.preload(URL);
