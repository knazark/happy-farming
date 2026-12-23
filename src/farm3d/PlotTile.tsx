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
/** Weeds on a wild plot: [x, z, height]; the last is a stone. */
const WEEDS: [number, number, number][] = [[0.7, 0.5, 0.34], [-0.8, 0.2, 0.26], [0.2, -0.85, 0.3], [-0.45, -0.6, 0.22], [0.85, -0.3, 0.24], [-0.3, 0.9, 0]];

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

export const PlotTile = memo(function PlotTile({ index, x, z, plot, now, unlock, bare = false, wild = '#8fb04a', wildHover = '#a3c45c', weed = '#5f9a2c', soil: soilColor, onPlotClick }: {
  index: number;
  x: number;
  z: number;
  plot: PlotState;
  /** Clock for plots with a running timer; pass 0 for the rest so they skip re-rendering. */
  now: number;
  unlock?: UnlockInfo;
  /** Ground of a plot that is not bought yet, its lighter shade under the pointer, and its weeds. */
  wild?: string;
  wildHover?: string;
  weed?: string;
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
  const soil = hover ? '#8d6748' : bouncing ? '#7a5638' : soilColor;
  const ridge = hover ? '#9c7654' : '#845c3c';

  return (
    <group position={[x, 0, z]}>
      {/* What the pointer touches: a still, unseen block. The bed itself lifts under the pointer, and if it
          were its own target its edge would slip out from under the pointer and blink. */}
      <mesh
        position={[0, 0.2, 0]}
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
        <boxGeometry args={[TILE, 0.4, TILE]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={root}>
      {locked ? (
        // Not yours yet: a patch of rough meadow, with weeds and a stone or two.
        <>
          <RoundedBox
            args={[TILE, 0.06, TILE]}
            radius={0.025}
            smoothness={2}
            receiveShadow
            position={[0, 0.055, 0]}
          >
            <Mat color={hover ? wildHover : wild} />
          </RoundedBox>
          {WEEDS.map(([wx, wz, h], i) => {
            // every plot grows its weeds in its own places
            const turn = index * 2.399 + i * 1.7;
            const px = Math.cos(turn) * wx - Math.sin(turn) * wz;
            const pz = Math.sin(turn) * wx + Math.cos(turn) * wz;
            return i === WEEDS.length - 1 ? (
              <mesh key={i} castShadow position={[px, 0.13, pz]} scale={[1.2, 0.7, 1]}>
                <icosahedronGeometry args={[0.13, 1]} />
                <Mat color="#a8a6a0" />
              </mesh>
            ) : (
              <mesh key={i} castShadow position={[px, 0.08 + h / 2, pz]} rotation={[0, turn, (i % 2 ? 1 : -1) * 0.18]}>
                <coneGeometry args={[0.07, h, 4]} />
                <Mat color={weed} />
              </mesh>
            );
          })}
        </>
      ) : (
        // A bed as in a village garden: a low mound of dark earth, ridged for planting.
        <>
          <RoundedBox
            args={[TILE - 0.08, 0.22, TILE - 0.08]}
            radius={0.1}
            smoothness={3}
            receiveShadow
            position={[0, 0.11, 0]}
          >
            <Mat color={soil} />
          </RoundedBox>
          {FURROWS.map((fz) => (
            <mesh key={fz} position={[0, 0.205, fz]} rotation={[0, 0, Math.PI / 2]} scale={[0.55, 1, 1]} receiveShadow>
              <cylinderGeometry args={[0.16, 0.16, TILE - 0.34, 8]} />
              <Mat color={ridge} />
            </mesh>
          ))}
        </>
      )}

      {bouncing && <ReadyGlow />}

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
