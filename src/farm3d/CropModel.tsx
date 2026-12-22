import { Suspense, useMemo, type ReactNode } from 'react';
import type { CropId } from '../types';
import type { GrowthStage } from './plotVisual';
import { CROP_PLANS, plantSpots, type CropPlan } from './crops3d';
import { Mat } from './Mat';
import { plantUrl } from './models';
import { PlotPlants } from './PlantModel';
import { Boundary } from './ModelOrFallback';

const UNRIPE = '#9bbf3b';
const SOIL = '#5a3d28';
const WOOD = '#8d6748';
const SIZE: Record<3 | 4 | 5, number> = { 3: 0.62, 4: 0.82, 5: 1 };

type Grown = { plan: CropPlan; fruiting: boolean; ripe: boolean; index: number };

function Ball({ at, r, color, scale }: { at: [number, number, number]; r: number; color: string; scale?: [number, number, number] }) {
  return (
    <mesh castShadow position={at} scale={scale}>
      <icosahedronGeometry args={[r, 1]} />
      <Mat color={color} />
    </mesh>
  );
}

function Grain({ plan, ripe }: Grown) {
  return (
    <>
      <mesh castShadow position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.15, 0.04, 0.72, 6]} />
        <Mat color={ripe ? '#d6b548' : plan.leaf} />
      </mesh>
      <Ball at={[0, 0.82, 0]} r={0.17} color={ripe ? plan.fruit : UNRIPE} scale={[1, 1.5, 1]} />
    </>
  );
}

function Herb({ plan }: Grown) {
  return (
    <>
      <Ball at={[0, 0.2, 0]} r={0.24} color={plan.leaf} />
      <Ball at={[0.06, 0.4, 0.04]} r={0.17} color={plan.fruit} />
    </>
  );
}

function Root({ plan, fruiting, ripe, index }: Grown) {
  const carrot = plan.fruit === '#ff8a2a';
  return (
    <>
      <mesh castShadow position={[0, 0.3, 0]} rotation={[0, index, 0.12]}>
        <coneGeometry args={[carrot ? 0.17 : 0.3, carrot ? 0.56 : 0.5, 6]} />
        <Mat color={plan.leaf} />
      </mesh>
      {fruiting && (carrot ? (
        <mesh castShadow position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.1, 0.07, 0.14, 7]} />
          <Mat color={ripe ? plan.fruit : '#ffb877'} />
        </mesh>
      ) : (
        <Ball at={[0.24, 0.06, 0.1]} r={0.13} color={plan.fruit} scale={[1.2, 0.7, 1]} />
      ))}
    </>
  );
}

function Bush({ plan, fruiting, ripe }: Grown) {
  const low = plan.shape === 'low';
  const y = low ? 0.16 : 0.34;
  const r = low ? 0.3 : 0.34;
  const stretch: [number, number, number] = plan.shape === 'long' ? [0.8, 1.9, 0.8] : [1, 1, 1];
  return (
    <>
      <Ball at={[0, y, 0]} r={r} color={plan.leaf} scale={low ? [1.2, 0.55, 1.2] : [1, 1, 1]} />
      {fruiting && [[0.24, 0.02, 0.2], [-0.22, 0.1, 0.22], [0.02, 0.22, 0.3]].map(([x, dy, z], i) => (
        <Ball key={i} at={[x, y + dy - (low ? 0.06 : 0), z]} r={0.085} color={ripe ? plan.fruit : UNRIPE} scale={stretch} />
      ))}
    </>
  );
}

function Tall({ plan, fruiting, ripe, index }: Grown) {
  const sunflower = plan.shape === 'disc';
  const h = sunflower ? 1.35 : 1.45;
  return (
    <group rotation={[0, index * 1.7, 0]}>
      <mesh castShadow position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.05, h, 5]} />
        <Mat color={plan.leaf} />
      </mesh>
      <mesh castShadow position={[0.17, h * 0.42, 0]} rotation={[0, 0, -1.0]}>
        <coneGeometry args={[0.09, 0.5, 4]} />
        <Mat color={plan.leaf} />
      </mesh>
      <mesh castShadow position={[-0.17, h * 0.62, 0]} rotation={[0, 0, 1.0]}>
        <coneGeometry args={[0.09, 0.5, 4]} />
        <Mat color={plan.leaf} />
      </mesh>
      {fruiting && (sunflower ? (
        // The head looks at the camera, which sits at 45 degrees; undo the plant's own turn first.
        <group rotation={[0, -index * 1.7 + Math.PI / 4, 0]}>
          <mesh castShadow position={[0, h, 0.05]} rotation={[Math.PI / 2 - 0.5, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.07, 10]} />
            <Mat color={ripe ? plan.fruit : UNRIPE} />
          </mesh>
        </group>
      ) : (
        <mesh castShadow position={[0.07, h * 0.56, 0.05]} rotation={[0, 0, -0.25]}>
          <capsuleGeometry args={[0.07, 0.24, 3, 7]} />
          <Mat color={ripe ? plan.fruit : UNRIPE} />
        </mesh>
      ))}
    </group>
  );
}

function Vine({ plan, fruiting, ripe, index }: Grown) {
  const long = plan.shape === 'long';
  return (
    <group rotation={[0, index * 2.1, 0]}>
      <Ball at={[0, 0.06, 0]} r={0.5} color={plan.leaf} scale={[1, 0.16, 1]} />
      <Ball at={[0.42, 0.09, 0.2]} r={0.26} color={plan.leaf} scale={[1, 0.22, 1]} />
      {fruiting && (long ? (
        <mesh castShadow position={[-0.1, 0.12, 0.26]} rotation={[0, 0.6, Math.PI / 2]}>
          <capsuleGeometry args={[0.075, 0.3, 3, 7]} />
          <Mat color={ripe ? plan.fruit : UNRIPE} />
        </mesh>
      ) : (
        <Ball at={[-0.08, 0.3, 0.1]} r={0.34} color={ripe ? plan.fruit : UNRIPE} scale={plan.fruit === '#2e7d32' ? [1, 0.9, 1.3] : [1, 0.82, 1]} />
      ))}
    </group>
  );
}

function Head({ plan, fruiting, ripe }: Grown) {
  return (
    <>
      <Ball at={[0, 0.16, 0]} r={0.4} color={plan.leaf} scale={[1, 0.5, 1]} />
      {fruiting && <Ball at={[0, 0.3, 0]} r={0.25} color={ripe ? plan.fruit : plan.leaf} />}
    </>
  );
}

/** One row of vines on posts and a wire, across the plot. */
function Trellis({ plan, fruiting, ripe }: Grown) {
  return (
    <>
      {[-0.95, 0.95].map((x) => (
        <mesh key={x} castShadow position={[x, 0.65, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 1.3, 5]} />
          <Mat color={WOOD} />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[1.95, 0.035, 0.035]} />
        <Mat color={WOOD} />
      </mesh>
      <mesh castShadow position={[0, 0.85, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.55]}>
        <capsuleGeometry args={[0.36, 1.3, 4, 8]} />
        <Mat color={plan.leaf} />
      </mesh>
      {fruiting && [-0.6, 0, 0.6].map((x, i) => (
        <mesh key={x} castShadow position={[x, 0.62 - (i % 2) * 0.08, 0.22]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.12, 0.3, 6]} />
          <Mat color={ripe ? plan.fruit : UNRIPE} />
        </mesh>
      ))}
    </>
  );
}

function FruitTree({ plan, fruiting, ripe }: Grown) {
  return (
    <>
      <mesh castShadow position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.09, 0.14, 1.1, 6]} />
        <Mat color="#6d4c41" />
      </mesh>
      <Ball at={[0, 1.45, 0]} r={0.75} color={plan.leaf} />
      <Ball at={[0.4, 1.95, 0.15]} r={0.42} color={plan.leaf} />
      {fruiting && [[0.55, 1.2, 0.5], [-0.5, 1.5, 0.55], [0.1, 1.85, 0.7], [0.72, 1.7, 0.2], [-0.15, 1.1, 0.72]].map(([x, y, z], i) => (
        <Ball key={i} at={[x, y, z]} r={0.1} color={ripe ? plan.fruit : UNRIPE} />
      ))}
    </>
  );
}

const BY_KIND: Record<CropPlan['kind'], (g: Grown) => ReactNode> = {
  grain: Grain, herb: Herb, root: Root, bush: Bush, tall: Tall, vine: Vine, head: Head, trellis: Trellis, tree: FruitTree,
};

/** Seed, sprout, seedling: the same for every crop, before it shows what it is. */
function Young({ stage, leaf }: { stage: 0 | 1 | 2; leaf: string }) {
  if (stage === 0) return <Ball at={[0, 0.04, 0]} r={0.15} color={SOIL} scale={[1, 0.45, 1]} />;
  const h = stage === 1 ? 0.24 : 0.4;
  return (
    <>
      {(stage === 1 ? [0.5, -0.5] : [0.55, -0.55, 0]).map((lean, i) => (
        <mesh key={i} castShadow position={[lean * 0.1, h / 2, i === 2 ? 0.08 : 0]} rotation={[i === 2 ? 0.4 : 0, 0, -lean * 0.7]}>
          <coneGeometry args={[0.08, h, 4]} />
          <Mat color={leaf} />
        </mesh>
      ))}
    </>
  );
}

/** Trellises keep their rows straight; everything else is turned and nudged so a plot does not look stamped. */
const STRAIGHT: Partial<Record<CropPlan['kind'], boolean>> = { trellis: true };

/** Everything growing on one plot: the right plant for the crop, at the right stage. */
export function PlotCrop({ cropId, stage }: { cropId: CropId; stage: GrowthStage }) {
  const plan = CROP_PLANS[cropId];
  const Plant = BY_KIND[plan.kind];
  const spots = useMemo(() => plantSpots(plan.dense), [plan.dense]);
  if (stage < 3) {
    return (
      <>
        {plantSpots(plan.count).map(([x, z], index) => (
          <group key={index} position={[x, 0, z]}>
            <Young stage={stage as 0 | 1 | 2} leaf={plan.leaf} />
          </group>
        ))}
      </>
    );
  }
  // The code-built plants show while the library model loads, or if it fails.
  const drawn = (
    <>
      {plantSpots(plan.count).map(([x, z], index) => (
        <group key={index} position={[x, 0, z]} scale={SIZE[stage as 3 | 4 | 5]}>
          <Plant plan={plan} fruiting={stage >= 4} ripe={stage === 5} index={index} />
        </group>
      ))}
    </>
  );
  return (
    <Boundary key={cropId} fallback={drawn}>
      <Suspense fallback={drawn}>
        <PlotPlants url={plantUrl(cropId)} spots={spots} size={SIZE[stage as 3 | 4 | 5]} vary={!STRAIGHT[plan.kind]} fruiting={stage >= 4} ripe={stage === 5} />
      </Suspense>
    </Boundary>
  );
}
