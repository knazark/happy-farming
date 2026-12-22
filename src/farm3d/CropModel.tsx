import type { CropId } from '../types';
import type { GrowthStage } from './plotVisual';
import { CROP_COLOR, modelUrl } from './models';
import { ModelOrFallback } from './ModelOrFallback';
import { Mat } from './Mat';

const LEAF = '#4caf50';
const RIPE_SCALE: Record<3 | 4 | 5, number> = { 3: 0.6, 4: 0.8, 5: 1.0 };

function Leaves({ count, height }: { count: number; height: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        return (
          <mesh
            key={i}
            castShadow
            position={[Math.cos(a) * 0.08, height / 2, Math.sin(a) * 0.08]}
            rotation={[Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45]}
          >
            <coneGeometry args={[0.09, height, 5]} />
            <Mat color={LEAF} />
          </mesh>
        );
      })}
    </>
  );
}

/** Stand-in for a crop without its own model: a small bush carrying a fruit in the crop's colour. */
function FallbackCrop({ cropId }: { cropId: CropId }) {
  return (
    <group>
      <Leaves count={5} height={0.5} />
      <mesh castShadow position={[0, 0.42, 0]}>
        <icosahedronGeometry args={[0.2, 0]} />
        <Mat color={CROP_COLOR[cropId]} />
      </mesh>
    </group>
  );
}

export function CropModel({ cropId, stage }: { cropId: CropId; stage: GrowthStage; progress: number }) {
  if (stage === 0) {
    return (
      <mesh castShadow position={[0, 0.03, 0]} scale={[1, 0.45, 1]}>
        <icosahedronGeometry args={[0.16, 0]} />
        <Mat color="#5a3d28" />
      </mesh>
    );
  }
  if (stage === 1) return <Leaves count={2} height={0.26} />;
  if (stage === 2) return <Leaves count={4} height={0.42} />;
  return (
    <group scale={RIPE_SCALE[stage]}>
      <ModelOrFallback url={modelUrl(cropId)} fallback={<FallbackCrop cropId={cropId} />} />
    </group>
  );
}
