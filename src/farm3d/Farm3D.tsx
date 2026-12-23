import { ItemIcon } from '../components/ItemIcon';
import { CROPS } from '../constants/crops';
import { ANIMALS } from '../constants/animals';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Canvas } from '@react-three/fiber';
import { Color } from 'three';
import { PointerWatch } from './PointerWatch';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useGame } from '../state/GameContext';
import type { AnimalSlot, GameState } from '../types';
import { getPerPlotUnlockInfo } from '../engine/economy';
import { MAX_ANIMALS } from '../constants/game';
import { animalZone, decorSpots, farmLayout, plotPosition, zoneRects } from './layout';
import { tractorRoute } from './groundShape';
import { Tractor } from './Tractor';
import { Kaleb } from './Kaleb';
import { Farmer } from './Farmer';
import { readySummary } from './ready';
import { clampView, groundToScreen, viewModel, viewTarget, zoomBy, type View } from './cameraFit';
import { needsClock } from './plotVisual';
import { dragMove, dragStart, type Drag } from './dragPan';
import { scenePalette } from './palette';
import { useNightMode } from './useNightMode';
import { PlotTile } from './PlotTile';
import { FarmCurtain } from './FarmCurtain';
import { Weather3D } from './Weather3D';
import { AnimalPen } from './AnimalPen';
import { Scene } from './Scene';
import { setAmbience, sfx, stopAmbience, unlockAudio } from '../utils/farmSounds';
import './farm3d.css';

export interface Farm3DProps {
  onPlotClick: (plotIndex: number) => void;
  onAnimalClick: (animalIndex: number) => void;
  onOpenShop?: () => void;
  /** Called when the WebGL context is lost, so the caller can say the farm is unavailable. */
  onUnavailable?: () => void;
  /** Show this farm instead of the player's own (a friend's). */
  farm?: GameState;
  /** Visiting: no prices on locked plots, animals only to pet, and only crops count as ready. */
  visiting?: boolean;
}

const NO_ANIMALS: AnimalSlot[] = [];
const NO_PRICES: ReturnType<typeof getPerPlotUnlockInfo> = new Map();

const CROP_BY_EMOJI: Record<string, string> = {
  '🪵': 'firewood',
  ...Object.fromEntries(Object.values(ANIMALS).map((a) => [a.productEmoji, `${a.id}_product`])),
  ...Object.fromEntries(Object.values(CROPS).map((c) => [c.emoji, c.id])),
};

export default function Farm3D({ onPlotClick, onAnimalClick, onUnavailable, farm, visiting = false }: Farm3DProps) {
  const own = useGame().state;
  const state = farm ?? own;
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

  // Snow only ever falls in winter, whatever an old save says: out of season it shows as rain.
  const sky = state.weather.type === 'snowy' && state.season !== 'winter' ? 'rainy' : state.weather.type;
  const night = useNightMode();
  const palette = useMemo(() => scenePalette(state.season, night), [state.season, night]);
  // Birdsong by day, crickets at night; it stops with the 3D view.
  useEffect(() => {
    setAmbience(state.season, night, state.weather.type);
    return stopAmbience;
  }, [state.season, night, state.weather.type]);

  // What is waiting for the player: shown as one big button, and announced with a chime when it grows.
  const ready = useMemo(
    () => readySummary(state.plots, visiting ? NO_ANIMALS : state.animals, now, state.feedActiveUntil),
    [state.plots, state.animals, now, state.feedActiveUntil, visiting],
  );
  const lastReady = useRef(0);
  useEffect(() => {
    if (ready.total > lastReady.current) sfx.ready();
    lastReady.current = ready.total;
  }, [ready.total]);
  const nextTarget = useRef(0);

  const portrait = size.h > size.w;
  const maxAnimals = state.maxAnimals ?? MAX_ANIMALS;
  const layout = useMemo(() => farmLayout(maxAnimals, portrait), [maxAnimals, portrait]);
  const zones = useMemo(() => zoneRects(layout), [layout]);
  // Plots not bought yet are rough meadow: the season's grass, a shade off, so the lot still reads.
  const wild = useMemo(() => {
    const shade = (k: number) => `#${new Color(palette.grass).multiplyScalar(k).getHexString()}`;
    return palette.snow
      ? { ground: '#e3eaf2', hover: '#f2f6fb', weed: '#b9c7d6' }
      : { ground: shade(0.9), hover: shade(1.04), weed: shade(0.62) };
  }, [palette]);
  const pond = useMemo(() => decorSpots(layout).pond, [layout]);
  const road = useMemo(() => tractorRoute(layout), [layout]);
  const unlockMap = useMemo(
    () => (visiting ? NO_PRICES : getPerPlotUnlockInfo(state.plots, state.level, state.coins)),
    [state.plots, state.level, state.coins, visiting],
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
  // Full sharpness on desktop; phones stop at 1.5x, where 2x would cost 78% more pixels.
  const effects = useMemo(() => !window.matchMedia?.('(pointer: coarse)').matches, []);
  const maxDpr = effects ? 2 : 1.5;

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
      {(ready.total > 0 || ready.hungry > 0) && (
        <button
          type="button"
          className={`f3d-ready ${ready.total > 0 ? '' : 'f3d-ready-hungry'}`}
          onClick={() => {
            // Each press goes to the next thing that is ready (or to the pasture, if animals are only hungry).
            const t = ready.targets[nextTarget.current++ % Math.max(1, ready.targets.length)];
            const [gx, gz] = !t
              ? [zones.pasture.cx, zones.pasture.cz]
              : t.kind === 'plot'
                ? plotPosition(t.index, layout)
                : (() => {
                    const z = zones[animalZone(state.animals[t.index].animalId)];
                    return [z.cx, z.cz];
                  })();
            const [cx, cy] = groundToScreen(gx, gz);
            setRawView(clampView({ cx, cy, zoom: Math.max(view.zoom, model.start.zoom) }, model, size.w, size.h));
          }}
        >
          {ready.total > 0 ? (
            <>
              <span className="f3d-ready-title">Готово!</span>
              {ready.items.map((item) => (
                <span key={item.emoji} className="f3d-ready-item"><ItemIcon id={CROP_BY_EMOJI[item.emoji] ?? ''} fallback={item.emoji} size="1.4em" /><b>{item.count}</b></span>
              ))}
            </>
          ) : (
            <span className="f3d-ready-title">Тварини голодні ×{ready.hungry}</span>
          )}
        </button>
      )}
      {/* the sky's mood over the whole picture: overcast for rain, dark with lightning for a storm */}
      {sky !== 'sunny' && <div className={`f3d-sky f3d-sky-${sky}`} aria-hidden="true" />}
      <FarmCurtain started={size.w > 0} />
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
          <PointerWatch />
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
                  bare={visiting}
                  soil={palette.soil}
                  wild={wild.ground}
                  wildHover={wild.hover}
                  weed={wild.weed}
                  onPlotClick={onPlotClick}
                />
              );
            })}
            {/* Glow on anything brighter than white. No depth blur: the owner found the picture too soft with it.
                Desktop only: on phones the extra pass costs more than it gives. */}
            {effects && (
              <EffectComposer multisampling={4}>
                <Bloom mipmapBlur luminanceThreshold={1.25} intensity={0.7} radius={0.55} />
              </EffectComposer>
            )}
            {/* The farmer is out in the yard by day; at night and in a storm he is indoors, behind the lit windows. */}
            {!night && sky !== 'stormy' && <Farmer layout={layout} />}
            {state.hasTractor && <Tractor route={road} working={(state.tractorFuel ?? 0) > 0} />}
            {state.hasAutoCollector && <Kaleb pen={layout.pen} working={(state.kalebFood ?? 0) > 0} />}
            <Weather3D layout={layout} weather={sky} />
            <AnimalPen zones={zones} pond={pond} now={now} snow={palette.snow} onAnimalClick={onAnimalClick} farm={farm} visiting={visiting} />
          </Scene>
        </Canvas>
      )}
    </div>
  );
}
