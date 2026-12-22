import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, TiltShift2 } from '@react-three/postprocessing';
import { useGame } from '../state/GameContext';
import { getPerPlotUnlockInfo } from '../engine/economy';
import { MAX_ANIMALS } from '../constants/game';
import { decorSpots, farmLayout, plotPosition } from './layout';
import { clampView, viewModel, viewTarget, zoomBy, type View } from './cameraFit';
import { needsClock } from './plotVisual';
import { dragMove, dragStart, type Drag } from './dragPan';
import { scenePalette } from './palette';
import { useNightMode } from './useNightMode';
import { PlotTile } from './PlotTile';
import { AnimalPen } from './AnimalPen';
import { Scene } from './Scene';
import { setAmbience, stopAmbience, unlockAudio } from '../utils/farmSounds';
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
  // Birdsong by day, crickets at night; it stops with the 3D view.
  useEffect(() => {
    setAmbience(state.season, night);
    return stopAmbience;
  }, [state.season, night]);

  const portrait = size.h > size.w;
  const maxAnimals = state.maxAnimals ?? MAX_ANIMALS;
  const layout = useMemo(() => farmLayout(maxAnimals, portrait), [maxAnimals, portrait]);
  const petArea = useMemo(() => decorSpots(layout).petArea, [layout]);
  const unlockMap = useMemo(
    () => getPerPlotUnlockInfo(state.plots, state.level, state.coins),
    [state.plots, state.level, state.coins],
  );

  const model = useMemo(() => viewModel(layout, size.w, size.h, portrait), [layout, size.w, size.h, portrait]);
  // null = not moved yet: the opening view. Always clamped, so a resize can never strand it.
  const [rawView, setRawView] = useState<View | null>(null);
  const view = clampView(rawView ?? model.start, model, size.w, size.h);
  const target = useMemo(() => viewTarget({ cx: view.cx, cy: view.cy, zoom: 1 }), [view.cx, view.cy]);
  const drag = useRef<Drag | null>(null);
  // Second finger of a pinch: its id, and the finger spacing and zoom when the pinch began.
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ spacing: number; zoom: number } | null>(null);
  // At most 1.5x everywhere: the difference from 2x is invisible on this scene and costs 78% more pixels.
  const effects = useMemo(() => !window.matchMedia?.('(pointer: coarse)').matches, []);
  const maxDpr = 1.5;

  return (
    <div
      className="farm3d"
      ref={box}
      style={{ '--f3d-s': Math.min(1.25, Math.max(0.75, view.zoom / 44)) } as CSSProperties}
      onPointerDown={(e) => {
        unlockAudio();
        touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touches.current.size === 2) {
          const [a, b] = [...touches.current.values()];
          pinch.current = { spacing: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.zoom };
          drag.current = null;
        } else {
          drag.current = dragStart(e.clientX, e.clientY, view);
        }
      }}
      onPointerMove={(e) => {
        if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch.current && touches.current.size === 2) {
          const [a, b] = [...touches.current.values()];
          const spacing = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinch.current.spacing > 0) {
            setRawView(clampView({ ...view, zoom: (pinch.current.zoom * spacing) / pinch.current.spacing }, model, size.w, size.h));
          }
          return;
        }
        const next = dragMove(drag.current, e.clientX, e.clientY, e.buttons, model, size.w, size.h);
        drag.current = next.drag;
        if (next.view) setRawView(next.view);
      }}
      onPointerUp={(e) => {
        touches.current.delete(e.pointerId);
        if (touches.current.size < 2) pinch.current = null;
        // A drag stays marked until its trailing click is swallowed below; a plain press ends here.
        if (!drag.current?.moved) drag.current = null;
      }}
      onPointerCancel={(e) => {
        touches.current.delete(e.pointerId);
        pinch.current = null;
        drag.current = null;
      }}
      onPointerLeave={(e) => {
        touches.current.delete(e.pointerId);
      }}
      onClickCapture={(e) => {
        // The click that ends a drag of the map must not plant or harvest.
        if (drag.current?.moved) e.stopPropagation();
        drag.current = null;
      }}
      onWheel={(e) => {
        // Wheel and trackpad pinch zoom; a two-finger trackpad swipe (it has a sideways part) pans.
        if (e.ctrlKey || Math.abs(e.deltaX) < 1) {
          setRawView(zoomBy(view, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), model, size.w, size.h));
        } else {
          setRawView(clampView({ ...view, cx: view.cx + e.deltaX / view.zoom, cy: view.cy - e.deltaY / view.zoom }, model, size.w, size.h));
        }
      }}
    >
      <div className="f3d-zoom">
        <button type="button" aria-label="Наблизити" onClick={() => setRawView(zoomBy(view, 1.3, model, size.w, size.h))}>+</button>
        <button type="button" aria-label="Віддалити" onClick={() => setRawView(zoomBy(view, 1 / 1.3, model, size.w, size.h))}>−</button>
        <button type="button" aria-label="Показати город" title="Показати город" onClick={() => setRawView(null)}>⌂</button>
      </div>
      {size.w > 0 && (
        <Canvas
          shadows="soft"
          flat
          dpr={[1, maxDpr]}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', () => onUnavailable?.(), { once: true });
          }}
        >
          <Scene layout={layout} zoom={view.zoom} target={target} palette={palette} season={state.season} night={night}>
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
            {/* Glow on anything brighter than white, and a soft blur towards the top and bottom of the frame.
                Desktop only: on phones the extra passes cost more than they give. */}
            {effects && (
              <EffectComposer multisampling={4}>
                <Bloom mipmapBlur luminanceThreshold={1.25} intensity={0.9} radius={0.75} />
                <TiltShift2 blur={0.1} taper={0.6} samples={6} />
              </EffectComposer>
            )}
            <AnimalPen pen={layout.pen} petArea={petArea} now={now} snow={palette.snow} onAnimalClick={onAnimalClick} onOpenShop={onOpenShop} />
          </Scene>
        </Canvas>
      )}
    </div>
  );
}
