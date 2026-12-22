/**
 * The farm's radio: live streams of real Ukrainian stations. Nothing is stored in the game;
 * the player's browser connects to the station when they press play.
 */
export type Station = { id: string; name: string; about: string; url: string };

export const STATIONS: Station[] = [
  { id: 'kultura', name: 'Радіо Культура', about: 'народна й класична музика', url: 'https://radio.ukr.radio/ur3-mp3' },
  { id: 'melodia', name: 'Мелодія FM', about: 'пісні минулих років', url: 'https://online.melodiafm.ua/MelodiaFM' },
  { id: 'promin', name: 'Радіо Промінь', about: 'сучасна українська музика', url: 'https://radio.ukr.radio/ur2-mp3' },
  { id: 'ukrainske', name: 'Українське радіо', about: 'розмови, новини, музика', url: 'https://radio.ukr.radio/ur1-mp3' },
];

export function stationById(id: string | null | undefined): Station {
  return STATIONS.find((s) => s.id === id) ?? STATIONS[0];
}

export function nextStation(id: string): Station {
  const i = STATIONS.findIndex((s) => s.id === id);
  return STATIONS[(i + 1) % STATIONS.length];
}

export type RadioState = { station: Station; playing: boolean; loading: boolean; failed: boolean; volume: number };

const KEY = 'hf_radio';
const listeners = new Set<() => void>();
let audio: HTMLAudioElement | null = null;

function saved(): { station?: string; volume?: number } {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as { station?: string; volume?: number };
  } catch {
    return {};
  }
}

const start = typeof localStorage === 'undefined' ? {} : saved();
let state: RadioState = {
  station: stationById(start.station),
  playing: false,
  loading: false,
  failed: false,
  volume: typeof start.volume === 'number' ? Math.min(1, Math.max(0, start.volume)) : 0.6,
};

function set(patch: Partial<RadioState>): void {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify({ station: state.station.id, volume: state.volume }));
  } catch {
    // private mode: the choice just does not persist
  }
  listeners.forEach((l) => l());
}

function player(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = 'none';
    audio.addEventListener('playing', () => set({ playing: true, loading: false, failed: false }));
    audio.addEventListener('waiting', () => set({ loading: true }));
    audio.addEventListener('error', () => {
      if (audio?.src) set({ playing: false, loading: false, failed: true });
    });
  }
  return audio;
}

export const radio = {
  get: (): RadioState => state,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  play(station: Station = state.station): void {
    const a = player();
    set({ station, loading: true, failed: false });
    a.src = station.url;
    a.volume = state.volume;
    a.play().catch(() => set({ playing: false, loading: false, failed: true }));
  },
  stop(): void {
    if (audio) {
      audio.pause();
      // drop the connection: a live stream should not keep downloading while silent
      audio.removeAttribute('src');
      audio.load();
    }
    set({ playing: false, loading: false });
  },
  toggle(): void {
    if (state.playing || state.loading) radio.stop();
    else radio.play();
  },
  setVolume(volume: number): void {
    const v = Math.min(1, Math.max(0, volume));
    if (audio) audio.volume = v;
    set({ volume: v });
  },
};
