import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Group } from 'three';
import { Mat } from './Mat';
import { texturedMaterial } from './style';
import type { SignFace } from './signFace';

const W = 256;
const H = 160;
const faces = new Map<string, CanvasTexture>();

/** A painted board: price with a coin, or a padlock; green-rimmed and bright when you can buy. */
function faceTexture(face: SignFace): CanvasTexture {
  const key = `${face.price}|${face.note}|${face.tone}`;
  let tex = faces.get(key);
  if (tex) return tex;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const buy = face.tone === 'buy';
  // planks
  g.fillStyle = buy ? '#fff3cf' : '#d9bf93';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = buy ? 'rgba(160,110,40,0.35)' : 'rgba(90,60,25,0.35)';
  g.lineWidth = 3;
  for (const y of [H / 3, (2 * H) / 3]) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
  }
  g.lineWidth = 14;
  g.strokeStyle = buy ? '#58a52c' : '#8a5a2b';
  g.strokeRect(7, 7, W - 14, H - 14);
  // nails
  g.fillStyle = '#5b3a1e';
  for (const [x, y] of [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]]) {
    g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
  }
  const cy = face.note ? H * 0.42 : H * 0.52;
  g.textBaseline = 'middle';
  if (face.price) {
    const coin = 26;
    // the biggest lettering that still fits inside the frame
    let size = 76;
    let tw = 0;
    do {
      size -= 4;
      g.font = `900 ${size}px system-ui, sans-serif`;
      tw = g.measureText(face.price).width;
    } while (coin * 2 + 12 + tw > W - 52 && size > 28);
    const total = coin * 2 + 12 + tw;
    const x0 = (W - total) / 2;
    // coin
    g.fillStyle = '#b8791a'; g.beginPath(); g.arc(x0 + coin, cy + 3, coin, 0, Math.PI * 2); g.fill();
    g.fillStyle = buy ? '#ffcf3a' : '#e0b040'; g.beginPath(); g.arc(x0 + coin, cy, coin, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.65)'; g.beginPath(); g.arc(x0 + coin - 8, cy - 9, 7, 0, Math.PI * 2); g.fill();
    g.textAlign = 'left';
    g.fillStyle = buy ? '#2f6314' : '#5b3a1e';
    g.fillText(face.price, x0 + coin * 2 + 12, cy + 2);
  } else {
    // a padlock
    g.strokeStyle = '#5b3a1e'; g.lineWidth = 12;
    g.beginPath(); g.arc(W / 2, cy - 14, 24, Math.PI, 0); g.stroke();
    g.fillStyle = '#5b3a1e'; g.fillRect(W / 2 - 38, cy - 14, 76, 58);
  }
  if (face.note) {
    g.textAlign = 'center';
    g.font = '800 30px system-ui, sans-serif';
    g.fillStyle = '#8a3b1c';
    g.fillText(face.note, W / 2, H * 0.78);
  }
  tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  faces.set(key, tex);
  return tex;
}

/** A wooden sign stuck in a plot that is not yours yet. It faces the player, and nods when affordable. */
export function PlotSign({ face, seed }: { face: SignFace; seed: number }) {
  const material = useMemo(() => {
    const m = texturedMaterial(faceTexture(face));
    // the painted face lies right on the board: keep the two from fighting over the same depth
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -2;
    return m;
  }, [face]);
  const board = useRef<Group>(null);
  const buy = face.tone === 'buy';
  useFrame(({ clock }) => {
    if (!board.current) return;
    // Barely moving: a field of sixteen signs all hopping read as flicker.
    board.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + seed) * 0.012;
  });
  return (
    // the camera looks from +x, +z: turn the board to it; each sign leans its own way a little
    <group rotation={[0, Math.PI / 4 + (seed % 1 - 0.5) * 0.25, 0]} scale={1.4}>
      <group ref={board}>
        <mesh castShadow position={[0, 0.34, -0.03]}>
          <boxGeometry args={[0.09, 0.68, 0.07]} />
          <Mat color="#7a5a3a" />
        </mesh>
        <mesh castShadow position={[0, 0.66, 0]} rotation={[-0.12, 0, 0]}>
          <boxGeometry args={[0.92, 0.575, 0.06]} />
          <Mat color={buy ? '#c9a05c' : '#a8845a'} />
        </mesh>
        <mesh position={[0, 0.66, 0.04]} rotation={[-0.12, 0, 0]} material={material}>
          <planeGeometry args={[0.92, 0.575]} />
        </mesh>
      </group>
    </group>
  );
}
