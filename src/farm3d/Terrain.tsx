import { useMemo } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute, MeshLambertMaterial, PlaneGeometry } from 'three';
import type { FarmLayout } from './layout';
import type { ScenePalette } from './palette';
import { earthMaterial, styled } from './style';
import { PATH_HALF, farmPaths, groundHeight, smoothPath, type Path } from './groundShape';

const SIZE = 320;
const CELLS = 160;

/** Smooth value noise in [0, 1], for patches of lighter and darker grass. */
function patch(x: number, z: number): number {
  const h = (ix: number, iz: number) => {
    const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = h(ix, iz) + (h(ix + 1, iz) - h(ix, iz)) * ux;
  const b = h(ix, iz + 1) + (h(ix + 1, iz + 1) - h(ix, iz + 1)) * ux;
  return a + (b - a) * uz;
}

const grounds = new Map<string, MeshLambertMaterial>();
function groundMaterial(color: string): MeshLambertMaterial {
  let m = grounds.get(color);
  if (!m) {
    m = styled(new MeshLambertMaterial({ color, vertexColors: true }));
    grounds.set(color, m);
  }
  return m;
}

/** A flat ribbon along a path, rounded at the corners and a little uneven, like a track worn by feet. */
function ribbon(path: Path, width: number, y: number): BufferGeometry {
  // The same rounded line the tests check against fences and yards, resampled a little finer.
  const coarse = smoothPath(path);
  const line: Path = [];
  for (let i = 0; i < coarse.length - 1; i++) {
    const [ax, az] = coarse[i];
    const [bx, bz] = coarse[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.45));
    for (let k = 0; k < n; k++) line.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  line.push(coarse[coarse.length - 1]);
  const pos: number[] = [];
  const idx: number[] = [];
  const last = line.length - 1;
  for (let i = 0; i <= last; i++) {
    const [x, z] = line[i];
    const [px, pz] = line[Math.max(0, i - 1)];
    const [qx, qz] = line[Math.min(last, i + 1)];
    const len = Math.hypot(qx - px, qz - pz) || 1;
    const tx = (qx - px) / len, tz = (qz - pz) / len;
    // taper to a point at both ends; never wider than planned, only narrower here and there
    const end = Math.min(1, Math.min(i, last - i) * 0.5);
    const w = (width / 2) * (0.72 + 0.28 * patch(x * 0.9, z * 0.9)) * (0.35 + 0.65 * end);
    pos.push(x - tz * w, y, z + tx * w, x + tz * w, y, z - tx * w);
    if (i < last) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  return g;
}

/**
 * The land: level where the farm is, rolling into low hills around it, with the grass lighter
 * and darker in patches and paths trodden between the places people walk.
 */
export function Terrain({ layout, palette }: { layout: FarmLayout; palette: ScenePalette }) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(SIZE, SIZE, CELLS, CELLS);
    g.rotateX(-Math.PI / 2);
    g.translate(layout.bounds.cx, 0, layout.bounds.cz);
    const pos = g.attributes.position;
    const colors: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = groundHeight(x, z, layout.bounds);
      pos.setY(i, h);
      // big soft patches, a finer mottling on top, and sunlit crowns on the hills
      const shade = 0.93 + 0.1 * patch(x * 0.07, z * 0.07) + 0.05 * patch(x * 0.31 + 9, z * 0.31) + Math.min(0.09, h * 0.035);
      colors.push(shade, shade * (1 + (patch(x * 0.05 + 40, z * 0.05) - 0.5) * 0.06), shade * 0.97);
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [layout]);

  const paths = useMemo(() => farmPaths(layout), [layout]);
  const tracks = useMemo(() => paths.map((path) => ({ soft: ribbon(path, PATH_HALF * 2, 0.012), worn: ribbon(path, 1.0, 0.02) })), [paths]);
  // Where grass thins into the track: halfway between the two colours.
  const [worn, soft] = useMemo(() => {
    const earth = palette.snow ? '#ece8e0' : '#d8c08c';
    const blend = `#${new Color(palette.grass).lerp(new Color(earth), 0.45).getHexString()}`;
    return [earth, blend];
  }, [palette]);

  return (
    <>
      <mesh geometry={geometry} material={groundMaterial(palette.grass)} receiveShadow />
      {tracks.map((t, i) => (
        <group key={i}>
          <mesh geometry={t.soft} material={earthMaterial(soft)} receiveShadow />
          <mesh geometry={t.worn} material={earthMaterial(worn)} receiveShadow />
        </group>
      ))}
    </>
  );
}
