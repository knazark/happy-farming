import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ItemIcon } from './ItemIcon';
import { radio, STATIONS } from '../utils/radio';

/** The farm's radio: a round button in the header that opens a little wooden set with stations. */
export function Radio() {
  const state = useSyncExternalStore(radio.subscribe, radio.get);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const on = state.playing || state.loading;
  return (
    <div className="radio" ref={box}>
      <button
        type="button"
        className={`hud-night-btn radio-btn ${on ? 'radio-btn--on' : ''}`}
        onClick={() => setOpen((v) => !v)}
        title="Радіо"
        aria-label="Радіо"
        aria-expanded={open}
      >
        <ItemIcon id="radio" fallback="📻" size="1.5em" />
      </button>
      {open && (
        <div className="radio-pop" role="dialog" aria-label="Радіо">
          <div className="radio-head">
            <ItemIcon id="radio" fallback="📻" size="2.4em" />
            <div>
              <b>{state.station.name}</b>
              <small>
                {state.failed ? 'станція не відповідає' : state.loading ? 'налаштовуюсь…' : state.playing ? 'в ефірі' : state.station.about}
              </small>
            </div>
            <button type="button" className={`radio-play ${on ? 'radio-play--on' : ''}`} onClick={() => radio.toggle()} aria-label={on ? 'Вимкнути радіо' : 'Увімкнути радіо'}>
              {on ? '■' : '▶'}
            </button>
          </div>
          <div className="radio-stations">
            {STATIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`radio-station ${s.id === state.station.id ? 'radio-station--on' : ''}`}
                onClick={() => radio.play(s)}
              >
                <b>{s.name}</b>
                <small>{s.about}</small>
              </button>
            ))}
          </div>
          <label className="radio-volume">
            <span>Гучність</span>
            <input type="range" min={0} max={1} step={0.05} value={state.volume} onChange={(e) => radio.setVolume(Number(e.target.value))} />
          </label>
        </div>
      )}
    </div>
  );
}
