import { memo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { haloTexture } from './glow';
import type { PlotState } from '../types';
import { CROPS } from '../constants/crops';
import { formatTime, plotVisual } from './plotVisual';
import { TILE } from './layout';
import { CropModel } from './CropModel';
import { Label } from './Label';
import { Mat } from './Mat';

export type UnlockInfo = { cost: number; level: number; playerLevel: number; playerCoins: number };

const PLANT_SPOTS: [number, number][] = [[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.4], [0.45, 0.4]];
const FURROWS = [-0.6, -0.2, 0.2, 0.6];

/** A ripe plot glows: a bright rim around the tile and a pulsing pool of light under it. */
function ReadyGlow() {
  const pool = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const m = pool.current?.material as MeshBasicMaterial | undefined;
    if (m) m.opacity = 0.5 + Math.sin(clock.elapsedTime * 3) * 0.2;
  });
  const edge = TILE / 2 + 0.06;
  return (
    <group>
      <mesh ref={pool} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[TILE * 2.1, TILE * 2.1]} />
        <meshBasicMaterial map={haloTexture()} color="#ffd54a" transparent opacity={0.6} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      {[[0, -edge, TILE + 0.2, 0.08], [0, edge, TILE + 0.2, 0.08], [-edge, 0, 0.08, TILE + 0.2], [edge, 0, 0.08, TILE + 0.2]].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.12, z]}>
          <boxGeometry args={[w, 0.24, d]} />
          <meshBasicMaterial color="#fff6c4" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function LogPile({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      {[[-0.22, 0.12, 0], [0.22, 0.12, 0], [0, 0.36, 0]].map(([x, y, z], i) => (
        <mesh key={i} castShadow position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 1.1, 7]} />
          <Mat color={i === 2 ? '#a1774f' : '#8d6748'} />
        </mesh>
      ))}
    </group>
  );
}

function Stump() {
  return (
    <group>
      <mesh castShadow position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.16, 0.24, 0.9, 7]} />
        <Mat color="#795548" />
      </mesh>
      <mesh castShadow position={[0, 1.15, 0]}>
        <icosahedronGeometry args={[0.55, 0]} />
        <Mat color="#cfd8dc" />
      </mesh>
    </group>
  );
}

function Badges({ plot }: { plot: PlotState }) {
  const soil = 'soilLevel' in plot ? plot.soilLevel ?? 0 : 0;
  const left = 'soilHarvestsLeft' in plot ? plot.soilHarvestsLeft : undefined;
  const auto = 'autoCropId' in plot ? plot.autoCropId : undefined;
  if (soil <= 0 && !auto) return null;
  return (
    <small>
      {soil > 0 && <>⚡{soil * 10}%{left != null && <> ×{left}</>} </>}
      {auto && <>🔄{CROPS[auto]?.emoji ?? ''}</>}
    </small>
  );
}

export const PlotTile = memo(function PlotTile({ index, x, z, plot, now, unlock, soil: soilColor, onPlotClick }: {
  index: number;
  x: number;
  z: number;
  plot: PlotState;
  /** Clock for plots with a running timer; pass 0 for the rest so they skip re-rendering. */
  now: number;
  unlock?: UnlockInfo;
  /** Base soil colour for the season. */
  soil: string;
  onPlotClick: (index: number) => void;
}) {
  const visual = plotVisual(plot, now);
  const onClick = () => onPlotClick(index);
  const [hover, setHover] = useState(false);
  const content = useRef<Group>(null);
  const bouncing = visual.kind === 'ready' || visual.kind === 'wood_ready';

  useFrame(({ clock }) => {
    if (content.current) {
      content.current.position.y = 0.2 + (bouncing ? Math.abs(Math.sin(clock.elapsedTime * 4)) * 0.08 : 0);
    }
  });

  const locked = visual.kind === 'locked';
  const canAfford = !!unlock && unlock.playerLevel >= unlock.level && unlock.playerCoins >= unlock.cost;
  const soil = locked ? (hover ? '#a9b8a0' : '#9aa892') : hover ? '#8d6748' : bouncing ? '#7a5638' : soilColor;

  return (
    <group position={[x, 0, z]}>
      <mesh
        receiveShadow
        castShadow={!locked}
        position={[0, locked ? 0.03 : 0.1, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <boxGeometry args={[TILE, locked ? 0.06 : 0.2, TILE]} />
        <Mat color={soil} />
      </mesh>

      {bouncing && <ReadyGlow />}

      {!locked && FURROWS.map((fz) => (
        <mesh key={fz} position={[0, 0.215, fz]} receiveShadow>
          <boxGeometry args={[TILE - 0.2, 0.04, 0.16]} />
          <Mat color="#5a3d28" />
        </mesh>
      ))}

      <group ref={content} position={[0, 0.2, 0]}>
        {(visual.kind === 'growing' || visual.kind === 'ready') && PLANT_SPOTS.map(([px, pz], i) => (
          <group key={i} position={[px, 0, pz]} rotation={[0, i * 1.3, 0]}>
            <CropModel
              cropId={visual.cropId}
              stage={visual.kind === 'ready' ? 5 : visual.stage}
              progress={visual.kind === 'ready' ? 1 : visual.progress}
            />
          </group>
        ))}
        {visual.kind === 'wood' && (visual.phase === 'chopping' ? <Stump /> : <LogPile scale={0.5 + visual.progress * 0.5} />)}
        {visual.kind === 'wood_ready' && <LogPile />}
      </group>

      {locked && unlock && (
        <Label position={[0, 0.5, 0]} tone={canAfford ? 'afford' : 'locked'} onClick={onClick}>
          <span>🔒 {unlock.cost}💰</span>
          {unlock.playerLevel < unlock.level && <small>Рів. {unlock.level}</small>}
        </Label>
      )}
      {locked && !unlock && <Label position={[0, 0.5, 0]} tone="locked">🔒</Label>}
      {visual.kind === 'empty' && <BadgeOnly plot={plot} />}
      {visual.kind === 'growing' && (
        <Label position={[0, 1.35, 0]}>
          <span>{formatTime(visual.remaining)}</span>
          <Badges plot={plot} />
        </Label>
      )}
      {visual.kind === 'ready' && (
        <Label position={[0, 1.5, 0]} tone="ready" onClick={onClick}>
          <span>{CROPS[visual.cropId].emoji} Зібрати</span>
          <Badges plot={plot} />
        </Label>
      )}
      {visual.kind === 'wood' && (
        <Label position={[0, 1.9, 0]}>
          {visual.phase === 'chopping' ? '🪓' : '🪵'} {formatTime(visual.remaining)}
        </Label>
      )}
      {visual.kind === 'wood_ready' && <Label position={[0, 1.3, 0]} tone="ready" onClick={onClick}>🪵 Зібрати</Label>}
    </group>
  );
});

function BadgeOnly({ plot }: { plot: PlotState }) {
  const soil = 'soilLevel' in plot ? plot.soilLevel ?? 0 : 0;
  const auto = 'autoCropId' in plot ? plot.autoCropId : undefined;
  if (soil <= 0 && !auto) return null;
  return (
    <Label position={[0, 0.7, 0]}>
      <Badges plot={plot} />
    </Label>
  );
}
