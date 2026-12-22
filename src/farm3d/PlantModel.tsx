import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Color, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import { solidMaterial } from './style';

const UNRIPE = new Color('#9bbf3b');
const WHITE = new Color('#ffffff');

function paint(root: Object3D, tint: number) {
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    const one = (m: MeshStandardMaterial) => solidMaterial(`#${(m.color ?? WHITE).clone().lerp(UNRIPE, tint).getHexString()}`);
    mesh.material = Array.isArray(mesh.material) ? (mesh.material as MeshStandardMaterial[]).map(one) : one(mesh.material as MeshStandardMaterial);
  });
}

/**
 * One plant from the library. Its fruit appears when the crop starts fruiting, small and green,
 * and takes its real size and colour when ripe.
 */
export function PlantModel({ url, fruiting, ripe, turn }: { url: string; fruiting: boolean; ripe: boolean; turn: number }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const copy = scene.clone(true); // geometry is shared between copies
    const fruit = copy.getObjectByName('fruit');
    const plant = copy.getObjectByName('plant');
    if (plant) paint(plant, 0);
    if (fruit) {
      fruit.visible = fruiting;
      paint(fruit, ripe ? 0 : 0.7);
    }
    return copy;
  }, [scene, fruiting, ripe]);
  return <primitive object={model} rotation={[0, turn, 0]} />;
}
