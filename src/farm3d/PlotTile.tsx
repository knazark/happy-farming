import { memo, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { haloTexture, HOT_GOLD } from './glow';
import { damp, growthScale, springStep, type Spring } from './motion';
import type { PlotState } from '../types';
import { CROPS } from '../constants/crops';
import { formatTime, plotVisual } from './plotVisual';
import { TILE } from './layout';
import { PlotCrop } from './CropModel';
import { Label } from './Label';
import { PlotSign } from './PlotSign';
import { signFace } from './signFace';
import { flyToPurse } from './fly';
import { Mat } from './Mat';

export type UnlockInfo = { cost: number; level: number; playerLevel: number; playerCoins: number };

const FURROW_COUNT = 5;
const FURROWS = Array.from({ length: FURROW_COUNT }, (_, i) => ((i + 0.5) / FURROW_COUNT - 0.5) * (TILE - 0.3));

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
          <meshBasicMaterial color={HOT_GOLD} toneMapped={false} />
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

export const PlotTile = memo(function PlotTile({ index, x, z, plot, now, unlock, bare = false, soil: soilColor, onPlotClick }: {
  index: number;
  x: number;
  z: number;
  plot: PlotState;
  /** Clock for plots with a running timer; pass 0 for the rest so they skip re-rendering. */
  now: number;
  unlock?: UnlockInfo;
  /** No sign on a locked plot: someone else's land is not for sale. */
  bare?: boolean;
  /** Base soil colour for the season. */
  soil: string;
  onPlotClick: (index: number) => void;
}) {
  const visual = plotVisual(plot, now);
  const onClick = () => {
    // The harvest jumps into the purse.
    if (visual.kind === 'ready') flyToPurse(CROPS[visual.cropId].emoji);
    else if (visual.kind === 'wood_ready') flyToPurse('🪵', 3);
    onPlotClick(index);
  };
  const [hover, setHover] = useState(false);
  const content = useRef<Group>(null);
  const root = useRef<Group>(null);
  const bouncing = visual.kind === 'ready' || visual.kind === 'wood_ready';

  // Whatever stands on the plot pops in with a little overshoot whenever it changes
  // (planted, next growth stage, ripe, harvested), sways in the wind, and the tile lifts under the pointer.
  const stageKey = visual.kind === 'growing' ? `growing-${visual.stage}` : visual.kind;
  const lastKey = useRef(stageKey);
  const pop = useRef<Spring>({ value: 1, velocity: 0 });
  const lift = useRef(0);
  const swaying = visual.kind === 'growing' || visual.kind === 'ready';
  const within = visual.kind === 'growing' ? growthScale(visual.progress) : 1;

  useFrame(({ clock }, dt) => {
    if (lastKey.current !== stageKey) {
      lastKey.current = stageKey;
      pop.current = { value: 0.55, velocity: 0 };
    }
    pop.current = springStep(pop.current, 1, dt);
    lift.current = damp(lift.current, hover ? 0.07 : 0, 14, dt);
    if (root.current) root.current.position.y = lift.current;
    const c = content.current;
    if (c) {
      const t = clock.elapsedTime;
      c.position.y = 0.2 + (bouncing ? Math.abs(Math.sin(t * 4)) * 0.08 : 0);
      // Stage models already step in size; `within` adds the smooth growth between steps.
      c.scale.setScalar(pop.current.value * (0.88 + 0.12 * within));
      c.rotation.z = swaying ? Math.sin(t * 1.4 + x * 0.7 + z * 0.4) * 0.035 : 0;
      c.rotation.x = swaying ? Math.cos(t * 1.1 + x * 0.5) * 0.025 : 0;
    }
  });

  const locked = visual.kind === 'locked';
  const price = unlock?.cost;
  const needLevel = unlock?.level;
  const haveLevel = unlock?.playerLevel;
  const enough = !!unlock && unlock.playerCoins >= unlock.cost;
  // Rebuilt only when what the sign says changes, not on every coin earned.
  const face = useMemo(
    () => signFace(price === undefined ? undefined : { cost: price, level: needLevel ?? 0, playerLevel: haveLevel ?? 0, playerCoins: enough ? price : -1 }),
    [price, needLevel, haveLevel, enough],
  );
  const soil = locked ? (hover ? '#a9b8a0' : '#9aa892') : hover ? '#8d6748' : bouncing ? '#7a5638' : soilColor;

  return (
    <group
      position={[x, 0, z]}
      // On the whole plot, sign included: passing from one to the other must not blink the hover.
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
      <group ref={root}>
      <RoundedBox
        args={[TILE, locked ? 0.08 : 0.24, TILE]}
        radius={locked ? 0.03 : 0.09}
        smoothness={3}
        receiveShadow
        castShadow={!locked}
        position={[0, locked ? 0.03 : 0.1, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <Mat color={soil} />
      </RoundedBox>

      {bouncing && <ReadyGlow />}

      {!locked && FURROWS.map((fz) => (
        <mesh key={fz} position={[0, 0.215, fz]} receiveShadow>
          <boxGeometry args={[TILE - 0.25, 0.04, 0.2]} />
          <Mat color="#5a3d28" />
        </mesh>
      ))}

      <group ref={content} position={[0, 0.2, 0]}>
        {(visual.kind === 'growing' || visual.kind === 'ready') && (
          <PlotCrop cropId={visual.cropId} stage={visual.kind === 'ready' ? 5 : visual.stage} />
        )}
        {visual.kind === 'wood' && (visual.phase === 'chopping' ? <Stump /> : <LogPile scale={0.5 + visual.progress * 0.5} />)}
        {visual.kind === 'wood_ready' && <LogPile />}
      </group>

      </group>

      {locked && !bare && (
        // a sign standing on the plot itself, in place of a floating price tag
        <group
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
        >
          <PlotSign face={face} seed={index * 0.731} />
        </group>
      )}
      {visual.kind === 'empty' && <BadgeOnly plot={plot} />}
      {visual.kind === 'growing' && (
        <Label position={[0, 1.35, 0]}>
          <span>{formatTime(visual.remaining)}</span>
          <span className="f3d-bar"><i style={{ width: `${Math.round(visual.progress * 100)}%` }} /></span>
          <Badges plot={plot} />
        </Label>
      )}
      {/* Ready plots carry no badge: it hid the crop. The bounce, the glow and the "Готово!" button say it. */}
      {visual.kind === 'wood' && (
        <Label position={[0, 1.9, 0]}>
          {visual.phase === 'chopping' ? '🪓' : '🪵'} {formatTime(visual.remaining)}
        </Label>
      )}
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
