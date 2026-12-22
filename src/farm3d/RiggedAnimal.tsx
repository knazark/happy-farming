import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Color, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import type { Motion } from './Critter';
import { solidMaterial } from './style';

const WHITE = new Color('#ffffff');
const CLIPS = ['Idle', 'Walk', 'Run'] as const;
/** The pack's animals are realistically proportioned; the game wants them childlike. */
const HEAD_SCALE = 1.5;
const CHUBBY: [number, number, number] = [1.3, 0.92, 0.8];

/**
 * An animal with a real skeleton and artist-made animation. Its clips are blended from the same
 * `motion` the jointed animals use: idle when standing, walk when moving, run when hurrying.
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
  const head = useMemo(() => model.getObjectByName('Head') ?? null, [model]);

  useEffect(() => {
    CLIPS.forEach((name, i) => {
      const action = actions[name];
      if (!action) return;
      action.reset().play();
      action.setEffectiveWeight(name === 'Idle' ? 1 : 0);
      // Start each animal at a different point of its clips, so a herd does not move in step.
      action.time = ((motion.current?.seed ?? 0) + i * 0.37) % 1 * action.getClip().duration;
    });
    return () => {
      for (const name of CLIPS) actions[name]?.stop();
    };
  }, [actions, motion]);

  // Runs after the animation mixer (it was registered later), so these proportions win every frame.
  useFrame(() => {
    const m = motion.current;
    if (!m) return;
    // Toy proportions: a head half as big again as the artist drew it.
    head?.scale.setScalar(HEAD_SCALE);
    const moving = m.walk;
    actions.Idle?.setEffectiveWeight(1 - moving);
    actions.Walk?.setEffectiveWeight(moving * (1 - m.run));
    actions.Run?.setEffectiveWeight(moving * m.run);
  });

  return (
    // Shorter and rounder than life: squeezed nose-to-tail, widened, a touch lower.
    <group ref={group} scale={CHUBBY}>
      <primitive object={model} />
    </group>
  );
}
