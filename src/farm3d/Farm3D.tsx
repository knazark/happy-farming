import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGame } from '../state/GameContext';
import { getPerPlotUnlockInfo } from '../engine/economy';
import { MAX_ANIMALS } from '../constants/game';
import { decorSpots, farmLayout, plotPosition } from './layout';
import { cameraFit, cameraTarget, clampPan, clampPanX, panForDrag, panXForDrag } from './cameraFit';
import { needsClock } from './plotVisual';
import { dragMove, dragStart, type Drag, type Pan } from './dragPan';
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

export default function Farm3D({ onPlotClick, onAnimalClick, onOpenShop, onUnavailable }: Farm3DProps) {
  const { state } = useGame();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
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
  // null = not moved yet: the natural framing.
  const [rawPan, setRawPan] = useState<Pan | null>(null);
  const pan = clampPan(rawPan?.pan ?? fit.panStart, fit);
  const panX = clampPanX(rawPan?.panX ?? 0, fit);
  const target = useMemo(() => cameraTarget(fit, pan, panX), [fit, pan, panX]);
  const drag = useRef<Drag | null>(null);
  // Phones render at up to 1.5x: the difference from 2x is invisible on a low-poly scene and costs 40% more pixels.
  const maxDpr = useMemo(() => (window.matchMedia?.('(pointer: coarse)').matches ? 1.5 : 2), []);

  return (
    <div
      className="farm3d"
      ref={box}
      style={{ '--f3d-s': Math.min(1.15, Math.max(0.75, fit.zoom / 40)) } as CSSProperties}
      onPointerDown={(e) => {
        drag.current = dragStart(e.clientX, e.clientY, { pan, panX });
      }}
      onPointerMove={(e) => {
        const next = dragMove(drag.current, e.clientX, e.clientY, e.buttons, fit);
        drag.current = next.drag;
        if (next.pan !== null) setRawPan(next.pan);
      }}
      onPointerUp={() => {
        // A scroll stays marked until its trailing click is swallowed below; a plain press ends here.
        if (!drag.current?.moved) drag.current = null;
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
        setRawPan({
          pan: clampPan(pan + panForDrag(-e.deltaY, fit), fit),
          panX: clampPanX(panX + panXForDrag(-e.deltaX, fit), fit),
        });
      }}
    >
      {size.w > 0 && (
        <Canvas
          shadows="soft"
          dpr={[1, maxDpr]}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', () => onUnavailable?.(), { once: true });
          }}
        >
          <Scene layout={layout} zoom={fit.zoom} target={target} palette={palette} season={state.season} night={night}>
            {state.plots.map((plot, i) => {
              const [x, z] = plotPosition(i, layout);
              return (
                <PlotTile
                  key={i}
                  index={i}
                  x={x}
                  z={z}
                  plot={plot}
                  now={needsClock(plot) ? now : 0}
                  unlock={unlockMap.get(i)}
                  soil={palette.soil}
                  onPlotClick={onPlotClick}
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
