// ЧЕРНЕТКА НА ВИКИД: перевірка стилю 3D-ферми. Не пов'язана зі станом гри.
import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrthographicCamera, ContactShadows, useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';

const GROW_SECONDS = 8;
const COLS = 3;
const ROWS = 2;
const CELL = 2.2;

type Plot = { status: 'empty' } | { status: 'growing'; plantedAt: number };
type CropKind = 'carrot' | 'pumpkin';

function Mat({ color }: { color: string }) {
  return <meshStandardMaterial color={color} flatShading roughness={0.9} />;
}

function Carrot({ progress }: { progress: number }) {
  const leaves = 0.25 + progress * 0.75;
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            castShadow
            position={[Math.cos(a) * 0.09, 0.28 * leaves, Math.sin(a) * 0.09]}
            rotation={[Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45]}
            scale={[leaves, leaves, leaves]}
          >
            <coneGeometry args={[0.09, 0.6, 5]} />
            <Mat color="#4caf50" />
          </mesh>
        );
      })}
      {progress > 0.6 && (
        <mesh castShadow position={[0, 0.02 + (progress - 0.6) * 0.2, 0]}>
          <cylinderGeometry args={[0.13, 0.1, 0.14, 7]} />
          <Mat color="#ff8a2a" />
        </mesh>
      )}
    </group>
  );
}

function Pumpkin({ progress }: { progress: number }) {
  const s = 0.15 + progress * 0.85;
  const ripe = new THREE.Color('#7cb342').lerp(new THREE.Color('#f57c00'), Math.max(0, (progress - 0.4) / 0.6));
  return (
    <group>
      <mesh castShadow position={[0, 0.26 * s, 0]} scale={[s, s * 0.75, s]}>
        <icosahedronGeometry args={[0.38, 1]} />
        <meshStandardMaterial color={ripe} flatShading roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 0.56 * s, 0]} rotation={[0, 0, 0.25]} scale={s}>
        <cylinderGeometry args={[0.035, 0.05, 0.16, 5]} />
        <Mat color="#5d4037" />
      </mesh>
      <mesh castShadow position={[0.34 * s, 0.05, 0.1]} rotation={[-Math.PI / 2, 0, 0.6]} scale={s}>
        <circleGeometry args={[0.2, 5]} />
        <meshStandardMaterial color="#43a047" flatShading side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function PlotTile({
  x, z, plot, kind, onClick,
}: { x: number; z: number; plot: Plot; kind: CropKind; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  const [progress, setProgress] = useState(0);
  const plant = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const p = plot.status === 'growing'
      ? Math.min(1, (performance.now() - plot.plantedAt) / 1000 / GROW_SECONDS)
      : 0;
    if (Math.abs(p - progress) > 0.01 || (p === 1 && progress !== 1) || (p === 0 && progress !== 0)) setProgress(p);
    if (plant.current) {
      // готовий врожай злегка підстрибує
      plant.current.position.y = 0.2 + (p >= 1 ? Math.abs(Math.sin(clock.elapsedTime * 4)) * 0.08 : 0);
    }
  });

  const ready = progress >= 1;
  return (
    <group position={[x, 0, z]}>
      <mesh
        receiveShadow
        castShadow
        position={[0, 0.1, 0]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = 'auto'; }}
      >
        <boxGeometry args={[1.9, 0.2, 1.9]} />
        <Mat color={hover ? '#8d6748' : ready ? '#7a5638' : '#6d4c33'} />
      </mesh>
      {/* борозни */}
      {[-0.6, -0.2, 0.2, 0.6].map((fz) => (
        <mesh key={fz} position={[0, 0.215, fz]} receiveShadow>
          <boxGeometry args={[1.7, 0.04, 0.16]} />
          <Mat color="#5a3d28" />
        </mesh>
      ))}
      {plot.status === 'growing' && (
        <group ref={plant} position={[0, 0.2, 0]}>
          {[[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.4], [0.45, 0.4]].map(([px, pz], i) => (
            <group key={i} position={[px, 0, pz]} rotation={[0, i * 1.3, 0]}>
              {kind === 'carrot' ? <Carrot progress={progress} /> : <Pumpkin progress={progress} />}
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

function Chicken({ onEgg, url, label, start }: { onEgg: (pos: THREE.Vector3) => void; url: string; label: string; start: [number, number] }) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const target = useRef(new THREE.Vector3(start[0], 0, start[1]));
  const pause = useRef(0);
  const hop = useRef(0);
  const { scene } = useGLTF(url);
  useMemo(() => scene.traverse((o) => { o.castShadow = true; }), [scene]);

  useFrame(({ clock }, dt) => {
    const g = root.current;
    if (!g || !body.current || !head.current) return;
    const t = clock.elapsedTime;
    hop.current = Math.max(0, hop.current - dt * 2.2);
    const to = target.current.clone().sub(g.position);
    const walking = pause.current <= 0 && to.length() > 0.05;
    if (walking) {
      const dir = to.normalize();
      g.position.addScaledVector(dir, dt * 0.55);
      const want = Math.atan2(dir.x, dir.z);
      let d = want - g.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      g.rotation.y += d * Math.min(1, dt * 6);
      body.current.position.y = Math.abs(Math.sin(t * 11)) * 0.05;
      head.current.rotation.x = Math.sin(t * 11) * 0.06;
    } else {
      if (pause.current <= 0) pause.current = 1.2 + Math.random() * 2;
      pause.current -= dt;
      // клює зерно
      head.current.rotation.x = Math.max(0, Math.sin(t * 5)) * 0.45;
      body.current.position.y = 0;
      if (pause.current <= 0) {
        target.current.set((Math.random() - 0.5) * 2.4, 0, (Math.random() - 0.5) * 2.4);
      }
    }
    body.current.position.y += Math.sin(hop.current * Math.PI) * 0.6;
  });

  return (
    <group
      ref={root}
      position={[start[0], 0, start[1]]}
      onClick={(e) => {
        e.stopPropagation();
        if (hop.current > 0 || !root.current) return;
        hop.current = 1;
        onEgg(root.current.getWorldPosition(new THREE.Vector3()));
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    >
      <group ref={body}>
        <group ref={head}>
          <primitive object={scene} scale={1.25} />
        </group>
      </group>
      <Html position={[0, 1.75, 0]} center style={{ pointerEvents: 'none', whiteSpace: 'nowrap', font: '600 12px system-ui', background: 'rgba(255,255,255,0.9)', padding: '2px 8px', borderRadius: 8 }}>
        {label}
      </Html>
    </group>
  );
}

function Egg({ start }: { start: THREE.Vector3 }) {
  const ref = useRef<THREE.Mesh>(null);
  const born = useRef(performance.now());
  useFrame(() => {
    if (!ref.current) return;
    const t = (performance.now() - born.current) / 1000;
    ref.current.position.set(start.x, 0.9 + t * 1.6, start.z);
    ref.current.rotation.z = t * 3;
    const s = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.7) / 0.4);
    ref.current.scale.set(s, s * 1.25, s);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.16, 8, 8]} />
      <Mat color="#fffdf5" />
    </mesh>
  );
}

function Fence({ size }: { size: number }) {
  const posts = useMemo(() => {
    const out: [number, number][] = [];
    const h = size / 2;
    for (let i = 0; i <= 4; i++) {
      const p = -h + (i / 4) * size;
      out.push([p, -h], [p, h], [-h, p], [h, p]);
    }
    return out;
  }, [size]);
  const h = size / 2;
  return (
    <group>
      {posts.map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 0.3, z]}>
          <boxGeometry args={[0.12, 0.6, 0.12]} />
          <Mat color="#c9a26b" />
        </mesh>
      ))}
      {[0.22, 0.44].map((y) => (
        <group key={y}>
          {[-h, h].map((p) => (
            <group key={p}>
              <mesh castShadow position={[0, y, p]}>
                <boxGeometry args={[size, 0.07, 0.05]} />
                <Mat color="#dbb67f" />
              </mesh>
              <mesh castShadow position={[p, y, 0]}>
                <boxGeometry args={[0.05, 0.07, size]} />
                <Mat color="#dbb67f" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function Tree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 0.8, 6]} />
        <Mat color="#795548" />
      </mesh>
      <mesh castShadow position={[0, 1.2, 0]}>
        <icosahedronGeometry args={[0.65, 0]} />
        <Mat color="#66bb6a" />
      </mesh>
      <mesh castShadow position={[0.3, 1.6, 0.1]}>
        <icosahedronGeometry args={[0.4, 0]} />
        <Mat color="#81c784" />
      </mesh>
    </group>
  );
}

function Scene() {
  const [plots, setPlots] = useState<Plot[]>(() =>
    Array.from({ length: COLS * ROWS }, (_, i) =>
      i < 3 ? { status: 'growing', plantedAt: performance.now() - i * 3000 } : { status: 'empty' },
    ),
  );
  const [eggs, setEggs] = useState<{ id: number; pos: THREE.Vector3 }[]>([]);

  const clickPlot = (i: number) =>
    setPlots((prev) => prev.map((p, j) => {
      if (j !== i) return p;
      if (p.status === 'empty') return { status: 'growing', plantedAt: performance.now() };
      const done = (performance.now() - p.plantedAt) / 1000 >= GROW_SECONDS;
      return done ? { status: 'empty' } : p;
    }));

  const fieldX = -2.6;
  const penX = 4.2;

  return (
    <>
      <color attach="background" args={['#bfe3f5']} />
      <OrthographicCamera makeDefault position={[10, 11, 10]} zoom={62} near={0.1} far={100}
        onUpdate={(c) => c.lookAt(0.6, 0, 0)} />
      <hemisphereLight args={['#ffffff', '#9ccc65', 0.9]} />
      <directionalLight
        castShadow position={[6, 10, 3]} intensity={2.2} color="#fff3d6"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10} shadow-camera-right={10}
        shadow-camera-top={10} shadow-camera-bottom={-10}
      />

      {/* острів-газон */}
      <mesh receiveShadow position={[0.6, -0.3, 0]}>
        <cylinderGeometry args={[8.2, 7.6, 0.6, 9]} />
        <Mat color="#8bc34a" />
      </mesh>
      <mesh position={[0.6, -1.0, 0]}>
        <cylinderGeometry args={[7.6, 5.5, 0.8, 9]} />
        <Mat color="#8d6e63" />
      </mesh>

      {plots.map((plot, i) => (
        <PlotTile
          key={i}
          x={fieldX + ((i % COLS) - (COLS - 1) / 2) * CELL}
          z={(Math.floor(i / COLS) - (ROWS - 1) / 2) * CELL}
          plot={plot}
          kind={i % 2 === 0 ? 'carrot' : 'pumpkin'}
          onClick={() => clickPlot(i)}
        />
      ))}

      <group position={[penX, 0, 0]}>
        <mesh receiveShadow position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.4, 3.4]} />
          <Mat color="#d7c79a" />
        </mesh>
        <Fence size={3.4} />
        <Chicken url="/models/chicken.glb" label="Hugging Face + Blender" start={[-0.8, 0.6]} onEgg={(pos) => {
          const id = Date.now();
          setEggs((e) => [...e, { id, pos }]);
          setTimeout(() => setEggs((e) => e.filter((x) => x.id !== id)), 1200);
        }} />
        <Chicken url="/models/chicken_blender.glb" label="Лише Blender" start={[0.8, -0.6]} onEgg={(pos) => {
          const id = Date.now();
          setEggs((e) => [...e, { id, pos }]);
          setTimeout(() => setEggs((e) => e.filter((x) => x.id !== id)), 1200);
        }} />
      </group>
      {eggs.map((e) => <Egg key={e.id} start={e.pos} />)}

      <Tree position={[-5.2, 0, -3.6]} />
      <Tree position={[1.2, 0, -4.6]} />
      <Tree position={[5.6, 0, 4]} />
      <ContactShadows position={[0.6, 0.005, 0]} scale={18} opacity={0.25} blur={2.5} far={3} />
    </>
  );
}

export default function Spike3D() {
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas shadows dpr={[1, 2]}>
        <Scene />
      </Canvas>
      <div style={{
        position: 'absolute', left: 16, top: 16, padding: '10px 14px', borderRadius: 12,
        background: 'rgba(255,255,255,0.85)', font: '14px system-ui', color: '#1A2E1A',
      }}>
        <b>3D-чернетка</b><br />
        Клік по порожній грядці — посадити (росте 8 с)<br />
        Клік по стиглій — зібрати · Клік по курці — яйце
      </div>
    </div>
  );
}
