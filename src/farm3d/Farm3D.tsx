import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGame } from '../state/GameContext';
import { getPerPlotUnlockInfo } from '../engine/economy';
import { MAX_ANIMALS } from '../constants/game';
import { decorSpots, farmLayout, plotPosition } from './layout';
import { cameraFit, cameraTarget, clampPan, panForDrag } from './cameraFit';
import { plotVisual } from './plotVisual';
import { scenePalette } from './palette';
import { useNightMode } from './useNightMode';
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

/** A press that moves less than this many pixels is a click, not a scroll. */
const DRAG_THRESHOLD = 6;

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

  const night = useNightMode();
  const palette = useMemo(() => scenePalette(state.season, night), [state.season, night]);
  const portrait = size.h > size.w;
  const maxAnimals = state.maxAnimals ?? MAX_ANIMALS;
  const layout = useMemo(() => farmLayout(maxAnimals, portrait), [maxAnimals, portrait]);
  const petArea = useMemo(() => decorSpots(layout).petArea, [layout]);
  const unlockMap = useMemo(
    () => getPerPlotUnlockInfo(state.plots, state.level, state.coins),
    [state.plots, state.level, state.coins],
  );

  const fit = useMemo(() => cameraFit(layout, size.w, size.h, portrait), [layout, size.w, size.h, portrait]);
  // null = not scrolled yet: start at the top, on the field.
  const [rawPan, setRawPan] = useState<number | null>(null);
  const pan = rawPan === null ? fit.panMin : clampPan(rawPan, fit);
  const target = useMemo(() => cameraTarget(fit, pan), [fit, pan]);
  const drag = useRef<{ y: number; pan: number; moved: boolean } | null>(null);
  const canPan = fit.panMax > fit.panMin;

  return (
    <div
      className="farm3d"
      ref={box}
      style={{ '--f3d-s': Math.min(1.15, Math.max(0.75, fit.zoom / 40)) } as CSSProperties}
      onPointerDown={(e) => {
        drag.current = { y: e.clientY, pan, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !canPan) return;
        const dy = e.clientY - d.y;
        if (!d.moved && Math.abs(dy) < DRAG_THRESHOLD) return;
        d.moved = true;
        setRawPan(clampPan(d.pan + panForDrag(dy, fit), fit));
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onClickCapture={(e) => {
        // The click that ends a scroll gesture must not plant or harvest.
        if (drag.current?.moved) e.stopPropagation();
        drag.current = null;
      }}
      onWheel={(e) => {
        if (canPan) setRawPan(clampPan(pan + panForDrag(-e.deltaY, fit), fit));
      }}
    >
      {size.w > 0 && (
        <Canvas
          shadows
          dpr={[1, 2]}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', () => onUnavailable?.(), { once: true });
          }}
        >
          <Scene layout={layout} zoom={fit.zoom} target={target} palette={palette} season={state.season}>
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
                  soil={palette.soil}
                  onClick={() => onPlotClick(i)}
                />
              );
            })}
            <AnimalPen pen={layout.pen} petArea={petArea} now={now} snow={palette.snow} onAnimalClick={onAnimalClick} onOpenShop={onOpenShop} />
          </Scene>
        </Canvas>
      )}
    </div>
  );
}
