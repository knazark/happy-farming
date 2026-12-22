import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Color, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import type { Motion } from './Critter';
import { feeding } from './critters';
import { damp } from './motion';
import { solidMaterial } from './style';

const WHITE = new Color('#ffffff');
const CLIPS = ['Walk', 'Idle', 'Graze'] as const;

/**
 * An animal with a real skeleton, modelled and animated in Blender. Its three clips are blended
 * from the same `motion` the jointed animals use: the walk is driven by distance covered, so
 * feet do not slide; standing still it idles, and now and then lowers its head to graze.
 */
export function RiggedAnimal({ url, motion }: { url: string; motion: RefObject<Motion> }) {
  const { scene, animations } = useGLTF(url);
  const group = useRef<Group>(null);
  // Each animal needs its own skeleton, so the model is cloned bone by bone.
  const model = useMemo(() => {
    const copy = cloneSkinned(scene);
    copy.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.frustumCulled = false; // bounds do not follow the bones
      const old = mesh.material as MeshStandardMaterial;
      mesh.material = solidMaterial(`#${(old.color ?? WHITE).getHexString()}`);
    });
    return copy;
  }, [scene]);
  const { actions } = useAnimations(animations, group);
  const graze = useRef(0);

  useEffect(() => {
    for (const name of CLIPS) {
      const action = actions[name];
      if (!action) continue;
      action.reset().play();
      action.setEffectiveWeight(name === 'Idle' ? 1 : 0);
    }
    return () => {
      for (const name of CLIPS) actions[name]?.stop();
    };
  }, [actions]);

  useFrame(({ clock }, dt) => {
    const m = motion.current;
    if (!m) return;
    graze.current = damp(graze.current, feeding(clock.elapsedTime, m.seed, m.walk) && m.rest < 0.5 ? 1 : 0, 3, dt);
    const walk = actions.Walk;
    if (walk) {
      walk.setEffectiveWeight(m.walk);
      // One clip loop per walk cycle, taken from the distance covered rather than from the clock.
      const length = walk.getClip().duration;
      // Scrubbing an animation action every frame is what useFrame is for; this is not React state.
      /* eslint-disable react-hooks/immutability */
      walk.time = ((((m.phase / (Math.PI * 2)) % 1) + 1) % 1) * length;
      walk.timeScale = 0;
      /* eslint-enable react-hooks/immutability */
    }
    const still = 1 - m.walk;
    actions.Graze?.setEffectiveWeight(still * graze.current);
    actions.Idle?.setEffectiveWeight(still * (1 - graze.current));
  });

  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}
