import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGame } from '../state/GameContext';
import { getPerPlotUnlockInfo } from '../engine/economy';
import { MAX_ANIMALS } from '../constants/game';
import { farmLayout, plotPosition } from './layout';
import { plotVisual } from './plotVisual';
import { PlotTile } from './PlotTile';
import { AnimalPen } from './AnimalPen';
import { Scene } from './Scene';
import './farm3d.css';

export interface Farm3DProps {
  onPlotClick: (plotIndex: number) => void;
  onAnimalClick: (animalIndex: number) => void;
  onOpenShop?: () => void;
  /** Called when the WebGL context is lost, so the caller can fall back to 2D. */
  onUnavailable?: () => void;
}

const SQRT2 = Math.SQRT2;
const SIN_ELEVATION = 11 / Math.sqrt(321);

export default function Farm3D({ onPlotClick, onAnimalClick, onOpenShop, onUnavailable }: Farm3DProps) {
  const { state } = useGame();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const portrait = size.h > size.w;
  const maxAnimals = state.maxAnimals ?? MAX_ANIMALS;
  const layout = useMemo(() => farmLayout(maxAnimals, portrait), [maxAnimals, portrait]);
  const unlockMap = useMemo(
    () => getPerPlotUnlockInfo(state.plots, state.level, state.coins),
    [state.plots, state.level, state.coins],
  );

  // Provisional fit: the whole island inside the viewport.
  const screenW = (layout.bounds.w + layout.bounds.d) / SQRT2;
  const screenH = screenW * SIN_ELEVATION + 2.5;
  const zoom = size.w > 0 ? Math.min(size.w / screenW, size.h / screenH) : 1;

  return (
    <div className="farm3d" ref={box}>
      {size.w > 0 && (
        <Canvas
          shadows
          dpr={[1, 2]}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', () => onUnavailable?.(), { once: true });
          }}
        >
          <Scene layout={layout} zoom={zoom}>
            {state.plots.map((plot, i) => {
              const [x, z] = plotPosition(i, layout);
              return (
                <PlotTile
                  key={i}
                  x={x}
                  z={z}
                  plot={plot}
                  visual={plotVisual(plot, now)}
                  unlock={unlockMap.get(i)}
                  onClick={() => onPlotClick(i)}
                />
              );
            })}
            <AnimalPen pen={layout.pen} now={now} onAnimalClick={onAnimalClick} onOpenShop={onOpenShop} />
          </Scene>
        </Canvas>
      )}
    </div>
  );
}
