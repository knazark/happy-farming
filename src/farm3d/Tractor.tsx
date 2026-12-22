import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import type { Group, Mesh } from 'three';
import type { Rect } from './layout';
import { Mat } from './Mat';

const RED = '#e53935';
const DARK_RED = '#b71c1c';
const TYRE = '#2b2b2f';
const HUB = '#ffd54f';

function Wheel({ at, r, spin }: { at: [number, number, number]; r: number; spin: (el: Group | null) => void }) {
  return (
    <group position={at} ref={spin}>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r, r, r * 0.55, 14]} />
        <Mat color={TYRE} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r * 0.5, r * 0.5, r * 0.6, 10]} />
        <Mat color={HUB} />
      </mesh>
      {/* a lug, so the turning shows */}
      <mesh position={[r * 0.72, 0, 0]}>
        <boxGeometry args={[r * 0.3, r * 0.3, r * 0.62]} />
        <Mat color="#3a3a40" />
      </mesh>
    </group>
  );
}

/**
 * The farm's tractor. With fuel it drives up and down its lane by the field, wheels turning and
 * the exhaust puffing; out of fuel it stands parked at the end of the lane.
 */
export function Tractor({ lane, working }: { lane: Rect; working: boolean }) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const wheels = useRef<(Group | null)[]>([]);
  const puff = useRef<Mesh>(null);
  const travel = useRef(0);
  const half = lane.w / 2 - 1.2;

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (!root.current || !body.current) return;
    if (working) travel.current += dt * 0.22;
    // There and back along the lane, easing into each turn.
    const along = working ? Math.sin(travel.current) : -1;
    const heading = working ? Math.cos(travel.current) : 1;
    root.current.position.set(lane.cx + along * half, 0, lane.cz);
    // Turn round at each end rather than reverse.
    const target = heading >= 0 ? 0 : Math.PI;
    root.current.rotation.y += (target - root.current.rotation.y) * Math.min(1, dt * 4);
    const speed = working ? Math.abs(heading) * 0.22 * half : 0;
    for (const [i, w] of wheels.current.entries()) if (w) w.rotation.z -= (speed * dt) / (i < 2 ? 0.52 : 0.3);
    // The engine shakes the whole machine a little.
    body.current.position.y = working ? Math.sin(t * 26) * 0.012 : 0;
    if (puff.current) {
      const k = working ? (t * 1.6) % 1 : 0;
      puff.current.visible = working;
      puff.current.position.set(0.62, 1.75 + k * 0.7, 0.22);
      puff.current.scale.setScalar(0.5 + k * 1.1);
    }
  });

  return (
    <group ref={root}>
      <group ref={body}>
        {/* bonnet and chassis */}
        <RoundedBox castShadow args={[1.15, 0.5, 0.72]} radius={0.12} position={[0.5, 0.72, 0]}>
          <Mat color={RED} />
        </RoundedBox>
        <RoundedBox castShadow args={[1.0, 0.36, 0.8]} radius={0.1} position={[-0.42, 0.62, 0]}>
          <Mat color={DARK_RED} />
        </RoundedBox>
        {/* grille and lamps */}
        <mesh position={[1.09, 0.72, 0]}>
          <boxGeometry args={[0.04, 0.32, 0.5]} />
          <Mat color="#37474f" />
        </mesh>
        {[-0.22, 0.22].map((z) => (
          <mesh key={z} position={[1.1, 0.9, z]}>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshBasicMaterial color="#fff3b0" toneMapped={false} />
          </mesh>
        ))}
        {/* cab: posts, glass and roof */}
        {[[-0.08, -0.36], [-0.08, 0.36], [-0.8, -0.36], [-0.8, 0.36]].map(([x, z], i) => (
          <mesh key={i} castShadow position={[x, 1.2, z]}>
            <boxGeometry args={[0.07, 0.85, 0.07]} />
            <Mat color={DARK_RED} />
          </mesh>
        ))}
        <mesh position={[-0.44, 1.2, 0]}>
          <boxGeometry args={[0.7, 0.7, 0.7]} />
          <meshBasicMaterial color="#b3e5fc" transparent opacity={0.35} />
        </mesh>
        <RoundedBox castShadow args={[0.95, 0.12, 0.95]} radius={0.05} position={[-0.44, 1.68, 0]}>
          <Mat color={RED} />
        </RoundedBox>
        {/* seat and steering wheel */}
        <RoundedBox args={[0.32, 0.3, 0.4]} radius={0.06} position={[-0.6, 0.95, 0]}>
          <Mat color="#4e342e" />
        </RoundedBox>
        <mesh position={[-0.16, 1.12, 0]} rotation={[0, 0, 1.0]}>
          <torusGeometry args={[0.13, 0.025, 6, 12]} />
          <Mat color="#263238" />
        </mesh>
        {/* exhaust */}
        <mesh castShadow position={[0.62, 1.25, 0.22]}>
          <cylinderGeometry args={[0.045, 0.045, 0.7, 6]} />
          <Mat color="#455a64" />
        </mesh>
      </group>
      <mesh ref={puff} visible={false}>
        <sphereGeometry args={[0.14, 8, 6]} />
        <meshBasicMaterial color="#eceff1" transparent opacity={0.55} />
      </mesh>
      <Wheel at={[-0.5, 0.52, 0.5]} r={0.52} spin={(el) => { wheels.current[0] = el; }} />
      <Wheel at={[-0.5, 0.52, -0.5]} r={0.52} spin={(el) => { wheels.current[1] = el; }} />
      <Wheel at={[0.72, 0.3, 0.42]} r={0.3} spin={(el) => { wheels.current[2] = el; }} />
      <Wheel at={[0.72, 0.3, -0.42]} r={0.3} spin={(el) => { wheels.current[3] = el; }} />
    </group>
  );
}
