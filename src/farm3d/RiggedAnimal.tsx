import './gltfSetup';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Color, Quaternion, Vector3, type AnimationAction, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import type { Motion } from './Critter';
import { feeding } from './critters';
import { damp } from './motion';
import { outlineMaterial, texturedMaterial, toyMaterial } from './style';

const WHITE = new Color('#ffffff');
const UP = new Vector3(0, 1, 0);
const turn = new Quaternion();
const parentWorld = new Quaternion();
const rootWorld = new Quaternion();

/** What the animal can be doing, and the clip names different packs use for it. */
const CLIP_NAMES = {
  idle: ['Idle_A', 'Idle'],
  walk: ['Walk'],
  run: ['Run'],
  eat: ['Eat', 'Graze'],
  sit: ['Sit'],
  clicked: ['Clicked', 'Bounce', 'Jump'],
} as const;
type Role = keyof typeof CLIP_NAMES;

/**
 * An animal with a real skeleton and artist-made animation. Its clips are blended from the same
 * `motion` the code-built animals use: idle, walk, run, eat now and then, sit down to rest,
 * and a little reaction when tapped. Roles a model has no clip for fall back to idle.
 */
export function RiggedAnimal({ url, motion, head = 1 }: { url: string; motion: RefObject<Motion>; /** Head size against the body: above 1 for babies. */ head?: number }) {
  const { scene, animations } = useGLTF(url);
  const group = useRef<Group>(null);
  // Each animal needs its own skeleton, so the model is cloned bone by bone.
  const model = useMemo(() => {
    const copy = cloneSkinned(scene);
    const meshes: Mesh[] = [];
    copy.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh) meshes.push(mesh);
    });
    for (const mesh of meshes) {
      mesh.castShadow = true;
      mesh.frustumCulled = false; // bounds do not follow the bones
      const old = mesh.material as MeshStandardMaterial;
      mesh.material = old.map ? texturedMaterial(old.map) : toyMaterial(`#${(old.color ?? WHITE).getHexString()}`);
      // A drawn outline, like a picture-book animal: the same skinned mesh again, back faces only.
      const line = mesh.clone();
      line.material = outlineMaterial();
      line.castShadow = false;
      mesh.parent?.add(line);
    }
    return copy;
  }, [scene]);
  const { actions } = useAnimations(animations, group);
  const clips = useMemo(() => {
    const found: Partial<Record<Role, AnimationAction>> = {};
    for (const role of Object.keys(CLIP_NAMES) as Role[]) {
      const name = CLIP_NAMES[role].find((n) => actions[n]);
      if (name) found[role] = actions[name] ?? undefined;
    }
    return found;
  }, [actions]);
  const eat = useRef(0);
  // The head's pose as the clips left it, and as we left it after turning it to look.
  const headBase = useRef(new Quaternion());
  const headTurned = useRef(new Quaternion());
  const turned = useRef(false);
  const headBone = useMemo(() => model.getObjectByName('head') ?? null, [model]);

  useEffect(() => {
    const all = Object.entries(clips) as [Role, AnimationAction][];
    all.forEach(([role, action], i) => {
      action.reset().play();
      action.setEffectiveWeight(role === 'idle' ? 1 : 0);
      // Start each animal at a different point of its clips, so a herd does not move in step.
      action.time = (((motion.current?.seed ?? 0) + i * 0.37) % 1) * action.getClip().duration;
    });
    return () => all.forEach(([, action]) => action.stop());
  }, [clips, motion]);

  useFrame(({ clock }, dt) => {
    const m = motion.current;
    if (!m) return;
    eat.current = damp(eat.current, clips.eat && feeding(clock.elapsedTime, m.seed, m.walk) ? 1 : 0, 4, dt);
    const tapped = clips.clicked ? Math.min(1, m.hop * 3) : 0;
    const moving = m.walk * (1 - tapped);
    const still = (1 - m.walk) * (1 - tapped);
    const sitting = clips.sit ? m.rest : 0;
    const eating = eat.current * (1 - sitting);
    clips.clicked?.setEffectiveWeight(tapped);
    clips.walk?.setEffectiveWeight(moving * (clips.run ? 1 - m.run : 1));
    clips.run?.setEffectiveWeight(moving * m.run);
    clips.sit?.setEffectiveWeight(still * sitting);
    clips.eat?.setEffectiveWeight(still * eating);
    clips.idle?.setEffectiveWeight(still * (1 - sitting) * (1 - eating));
    // Steps follow the ground covered, so feet do not slide; the jump follows the tap from start to landing.
    /* eslint-disable react-hooks/immutability */
    const cycle = (((m.phase / (Math.PI * 2)) % 1) + 1) % 1;
    for (const gait of [clips.walk, clips.run]) {
      if (!gait) continue;
      gait.timeScale = 0;
      gait.time = cycle * gait.getClip().duration;
    }
    if (clips.clicked) {
      clips.clicked.timeScale = 0;
      clips.clicked.time = Math.min(0.999, 1 - m.hop) * clips.clicked.getClip().duration;
    }
    /* eslint-enable react-hooks/immutability */
    // The clips never scale the head, so its size is ours to set (after the mixer has run this frame).
    headBone?.scale.setScalar(head);
    // Looking at something: turn the head about the animal's own up axis, on top of whatever the clip does.
    // The mixer only rewrites a bone when its pose changes, so last frame's turn may still be there:
    // take it off first, or the turns pile up and the head spins.
    if (headBone && turned.current) {
      if (headBone.quaternion.equals(headTurned.current)) headBone.quaternion.copy(headBase.current);
      turned.current = false;
    }
    const look = m.look * (1 - m.walk) * (1 - eat.current);
    if (headBone?.parent && group.current && Math.abs(look) > 0.002) {
      // head = parent⁻¹ · root · turn · root⁻¹ · parent · head, all in world terms
      headBone.parent.getWorldQuaternion(parentWorld);
      group.current.getWorldQuaternion(rootWorld);
      turn.setFromAxisAngle(UP, look);
      turn.premultiply(rootWorld).multiply(rootWorld.invert());
      turn.multiply(parentWorld).premultiply(rootWorld.copy(parentWorld).invert());
      headBase.current.copy(headBone.quaternion);
      headBone.quaternion.premultiply(turn);
      headTurned.current.copy(headBone.quaternion);
      turned.current = true;
    }
  });

  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}
