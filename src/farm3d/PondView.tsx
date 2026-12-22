import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Shape, ShaderMaterial, type Group } from 'three';
import { Mat } from './Mat';
import { POND_STRETCH, pondOutline } from './pondShape';

type P2 = [x: number, z: number];

/** A flat shape following the pond's bank, `grow` wider than the water. Shape y is world -z. */
function bankShape(grow: number): Shape {
  const pts = pondOutline(56, grow);
  const s = new Shape();
  pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  return s;
}

const WATER_VERT = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;

// Painted water: deep in the middle, pale in the shallows, bands of light drifting over it,
// and foam lapping at the bank. Hard steps, to sit with the cel-shaded farm.
const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform float uStill;
uniform float uDim;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec2 uStretch;
varying vec2 vPos;
float rim( float a ) { return 2.5 * ( 1.0 + 0.1 * sin( 2.0 * a + 0.6 ) + 0.07 * sin( 3.0 * a + 1.9 ) ); }
void main() {
  vec2 p = vec2( vPos.x / uStretch.x, -vPos.y / uStretch.y );
  float a = atan( p.y, p.x );
  float d = length( p ) / rim( a );
  float t = uTime * ( 1.0 - uStill );
  vec3 col = mix( uDeep, uShallow, smoothstep( 0.35, 0.8, d ) * 0.55 + step( 0.74, d ) * 0.45 );
  float bands = sin( vPos.x * 2.6 + vPos.y * 1.3 + t * 1.1 ) + sin( vPos.x * -1.5 + vPos.y * 2.9 + t * 0.7 );
  col += step( 1.62, bands ) * 0.09 * ( 1.0 - uStill ) + step( 1.9, bands ) * 0.1 * uStill;
  float edge = d + sin( a * 11.0 + t * 1.6 ) * 0.012;
  float lap = 0.86 + 0.035 * sin( t * 0.9 + a * 2.0 );
  float foam = step( 0.945, edge ) + step( lap, edge ) * step( edge, lap + 0.022 ) * 0.7 * ( 1.0 - uStill );
  col = mix( col, vec3( 1.0 ), clamp( foam, 0.0, 1.0 ) );
  gl_FragColor = vec4( col * uDim, 1.0 );
  #include <colorspace_fragment>
}`;

const LILIES: [x: number, z: number, r: number, turn: number, flower: string | null][] = [
  [-1.3, 0.75, 0.34, 0.4, '#ff8fb5'],
  [-1.75, 0.3, 0.26, 2.1, null],
  [-0.9, 1.15, 0.22, 4.0, null],
  [1.5, -0.95, 0.32, 1.2, '#ffffff'],
  [1.95, -0.5, 0.24, 3.3, null],
  [0.3, -1.45, 0.28, 5.2, '#ffd54f'],
];

const REEDS: [x: number, z: number, n: number][] = [[-2.7, -1.1, 5], [-1.2, -2.05, 4], [2.5, -1.35, 4], [-3.0, 0.7, 3]];

const ROCKS: [x: number, z: number, r: number][] = [[2.95, 1.15, 0.42], [2.45, 1.75, 0.27], [-3.1, 1.35, 0.34], [-2.6, 1.75, 0.2], [0.6, -2.3, 0.3], [3.3, 0.4, 0.2]];

export function Pond({ at, snow, night, foliage, water }: { at: P2; snow: boolean; night: boolean; foliage: string; water: string }) {
  const bank = useMemo(() => bankShape(0.55), []);
  const wet = useMemo(() => bankShape(0.2), []);
  const surface = useMemo(() => bankShape(0), []);
  const material = useMemo(() => new ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uStill: { value: 0 },
      uDim: { value: 1 },
      uDeep: { value: new Color() },
      uShallow: { value: new Color() },
      uStretch: { value: POND_STRETCH },
    },
  }), []);
  const lilies = useRef<(Group | null)[]>([]);
  const reeds = useRef<(Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    /* eslint-disable react-hooks/immutability -- uniforms are per-frame state */
    const u = material.uniforms;
    u.uTime.value = t;
    u.uStill.value = snow ? 1 : 0;
    u.uDim.value = night ? 0.5 : 1;
    (u.uDeep.value as Color).set(water).multiplyScalar(snow ? 1 : 0.9);
    (u.uShallow.value as Color).set(water).lerp(snow ? WHITE : AQUA, snow ? 0.55 : 0.5);
    /* eslint-enable react-hooks/immutability */
    lilies.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = 0.062 + Math.sin(t * 1.3 + i * 1.9) * 0.008;
      g.rotation.z = Math.sin(t * 0.9 + i) * 0.03;
    });
    reeds.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 1.1 + i * 1.3) * 0.06;
      g.rotation.x = Math.cos(t * 0.8 + i * 2.1) * 0.04;
    });
  });

  return (
    <group position={[at[0], 0, at[1]]}>
      {/* sandy bank, then a darker wet strip, then the water */}
      <mesh receiveShadow position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <shapeGeometry args={[bank, 1]} />
        <Mat color={snow ? '#f4f1e6' : '#e2d2a4'} />
      </mesh>
      <mesh receiveShadow position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <shapeGeometry args={[wet, 1]} />
        <Mat color={snow ? '#e3eef7' : '#bfa877'} />
      </mesh>
      <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} material={material}>
        <shapeGeometry args={[surface, 1]} />
      </mesh>

      {ROCKS.map(([x, z, r], i) => (
        <mesh key={i} castShadow position={[x, r * 0.42, z]} scale={[1.15, 0.8, 1]} rotation={[0, i * 1.3, 0]}>
          <icosahedronGeometry args={[r, 1]} />
          <Mat color={snow ? '#dfe6ee' : i % 2 ? '#a8a6a0' : '#8f8d88'} />
        </mesh>
      ))}

      {/* кладка: a little plank jetty to wash the linen from */}
      <group position={[2.55, 0, 0.35]} rotation={[0, 0.25, 0]}>
        {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((x, i) => (
          <mesh key={x} castShadow position={[x, 0.2, 0]} rotation={[0, (i % 2 ? 1 : -1) * 0.03, 0]}>
            <boxGeometry args={[0.26, 0.05, 0.8]} />
            <Mat color={snow ? SNOWY : i % 2 ? '#b0875a' : '#9c7648'} />
          </mesh>
        ))}
        {[[-0.8, -0.34], [-0.8, 0.34], [0.1, -0.34], [0.1, 0.34]].map(([x, z], i) => (
          <mesh key={i} castShadow position={[x, 0.16, z]}>
            <cylinderGeometry args={[0.05, 0.06, 0.42, 6]} />
            <Mat color="#6f5234" />
          </mesh>
        ))}
      </group>

      {/* cattails, swaying in clumps along the far bank */}
      {!snow && REEDS.map(([x, z, n], c) => (
        <group key={c} position={[x, 0, z]}>
          {Array.from({ length: n }, (_, i) => {
            const h = 0.85 + ((i * 37 + c * 11) % 5) * 0.11;
            const ox = ((i * 53 + c * 7) % 7) / 7 * 0.5 - 0.25;
            const oz = ((i * 29 + c * 13) % 5) / 5 * 0.4 - 0.2;
            return (
              <group key={i} ref={(el) => { reeds.current[c * 8 + i] = el; }} position={[ox, 0, oz]}>
                <mesh castShadow position={[0, h / 2, 0]}>
                  <cylinderGeometry args={[0.018, 0.026, h, 5]} />
                  <Mat color={foliage} />
                </mesh>
                {i % 3 !== 2 ? (
                  <mesh castShadow position={[0, h + 0.04, 0]}>
                    <capsuleGeometry args={[0.045, 0.16, 3, 7]} />
                    <Mat color="#6b4226" />
                  </mesh>
                ) : (
                  <mesh position={[0.05, h * 0.6, 0]} rotation={[0, 0, -0.5]} scale={[0.25, 1, 1]}>
                    <coneGeometry args={[0.07, h * 0.8, 4]} />
                    <Mat color={foliage} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      ))}

      {/* water lilies */}
      {!snow && LILIES.map(([x, z, r, turn, flower], i) => (
        <group key={i} ref={(el) => { lilies.current[i] = el; }} position={[x, 0.062, z]} rotation={[0, turn, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[r, 14, 0.35, Math.PI * 2 - 0.7]} />
            <Mat color={i % 2 ? '#4caf50' : '#66bb6a'} />
          </mesh>
          {flower && (
            <group position={[r * 0.15, 0.03, 0]}>
              {Array.from({ length: 6 }, (_, k) => (
                <mesh key={k} rotation={[0, (k / 6) * Math.PI * 2, 0.75]} position={[Math.cos((k / 6) * Math.PI * 2) * 0.05, 0.03, -Math.sin((k / 6) * Math.PI * 2) * 0.05]}>
                  <coneGeometry args={[0.045, 0.15, 4]} />
                  <Mat color={flower} />
                </mesh>
              ))}
              <mesh position={[0, 0.05, 0]}>
                <icosahedronGeometry args={[0.035, 0]} />
                <Mat color="#ffca28" />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

const WHITE = new Color('#ffffff');
const AQUA = new Color('#6fe3dc');
const SNOWY = '#ffffff';
