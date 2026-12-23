import './gltfSetup';
import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Color, Matrix4, Quaternion, Vector3, type BufferGeometry, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solidMaterial } from './style';

const UNRIPE = new Color('#9bbf3b');
const WHITE = new Color('#ffffff');
const UP = new Vector3(0, 1, 0);

type Piece = { geometry: BufferGeometry; color: Color; fruit: boolean };

/** Merged plots, shared by every plot growing the same crop at the same size. */
const cache = new Map<string, Piece[]>();

function isFruit(o: Object3D | null): boolean {
  for (; o; o = o.parent) if (o.name.startsWith('fruit')) return true;
  return false;
}

/** A steady pseudo-random number in [0, 1) for plant i. */
function rand(i: number, salt: number): number {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * All the plants of one plot as a handful of meshes: every copy of the model is baked into one
 * geometry per colour, each plant turned, nudged and sized a little differently.
 */
function plotPieces(scene: Object3D, key: string, spots: [number, number][], size: number, vary: boolean): Piece[] {
  const hit = cache.get(key);
  if (hit) return hit;
  scene.updateMatrixWorld(true);
  const pieces: Piece[] = [];
  const spacing = spots.length > 1 ? Math.abs(spots[1][0] - spots[0][0]) || Math.abs(spots[1][1] - spots[0][1]) : 0;
  scene.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const copies = spots.map(([x, z], i) => {
      const k = vary ? size * (0.88 + rand(i, 1) * 0.24) : size;
      const jitter = vary ? spacing * 0.22 : 0;
      const place = new Matrix4().compose(
        new Vector3(x + (rand(i, 2) - 0.5) * jitter, 0, z + (rand(i, 3) - 0.5) * jitter),
        new Quaternion().setFromAxisAngle(UP, vary ? rand(i, 4) * Math.PI * 2 : 0),
        new Vector3(k, k, k),
      );
      return mesh.geometry.clone().applyMatrix4(place.multiply(mesh.matrixWorld));
    });
    const geometry = copies.length === 1 ? copies[0] : mergeGeometries(copies);
    if (!geometry) return;
    pieces.push({ geometry, color: ((mesh.material as MeshStandardMaterial).color ?? WHITE).clone(), fruit: isFruit(mesh) });
  });
  cache.set(key, pieces);
  return pieces;
}

/**
 * Everything growing on one plot, from the plant library. The fruit appears when the crop starts
 * fruiting, greenish, and takes its real colour when ripe.
 */
export function PlotPlants({ url, spots, size, vary, fruiting, ripe }: {
  url: string; spots: [number, number][]; size: number; vary: boolean; fruiting: boolean; ripe: boolean;
}) {
  const { scene } = useGLTF(url);
  const pieces = useMemo(() => plotPieces(scene, `${url}|${spots.length}|${size}|${vary}`, spots, size, vary), [scene, url, spots, size, vary]);
  return (
    <>
      {pieces.map((p, i) => (p.fruit && !fruiting ? null : (
        <mesh
          key={i}
          castShadow
          geometry={p.geometry}
          material={solidMaterial(`#${(p.fruit && !ripe ? p.color.clone().lerp(UNRIPE, 0.7) : p.color).getHexString()}`)}
        />
      )))}
    </>
  );
}
