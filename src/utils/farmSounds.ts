// Sounds of the farm: mostly synthesised with Web Audio, with recordings (public/sounds) replacing them one by one.
// Everything is gentle and in one pentatonic scale, so any combination sounds friendly.
import type { Season, WeatherType } from '../types';
import { ambienceTrack, type AmbienceTrack } from './ambienceTrack';
import { isSoundOn, noteHz, SOUND_CHANGE_EVENT } from './soundSettings';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambience: GainNode | null = null;
let on = true;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** The audio graph, created on first use: browsers only allow sound after a tap or click. */
function audio(): { ctx: AudioContext; master: GainNode; ambience: GainNode } | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.connect(ctx.destination);
    ambience = ctx.createGain();
    ambience.gain.value = 0.5;
    ambience.connect(master);
    on = isSoundOn();
    master.gain.value = on ? 0.6 : 0;
    window.addEventListener(SOUND_CHANGE_EVENT, () => {
      on = isSoundOn();
      master?.gain.setTargetAtTime(on ? 0.6 : 0, ctx!.currentTime, 0.05);
      applyAmbience();
    });
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, master: master!, ambience: ambience! };
}

/** One soft note: a sine with a quick attack and a bell-like fade. */
function note(hz: number, at: number, length: number, volume: number, type: OscillatorType = 'sine', into?: AudioNode) {
  const a = audio();
  if (!a) return;
  const osc = a.ctx.createOscillator();
  const gain = a.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, at);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0008, at + length);
  osc.connect(gain);
  gain.connect(into ?? a.master);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

function run(steps: number[], gap: number, length: number, volume: number, type: OscillatorType = 'sine') {
  const a = audio();
  if (!a || !on) return;
  steps.forEach((step, i) => note(noteHz(step), a.ctx.currentTime + i * gap, length, volume, type));
}

/** A burst of filtered noise: rustles, munches, puffs. */
function puff(at: number, length: number, volume: number, hz: number, into?: AudioNode) {
  const a = audio();
  if (!a) return;
  const frames = Math.max(1, Math.floor(a.ctx.sampleRate * length));
  const buffer = a.ctx.createBuffer(1, frames, a.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = a.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = a.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = hz;
  filter.Q.value = 1.2;
  const gain = a.ctx.createGain();
  gain.gain.value = volume;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(into ?? a.master);
  src.start(at);
}

// ---- recorded sounds (public/sounds): decoded once, then played through the same master volume
const samples = new Map<string, AudioBuffer | 'loading'>();
const lastPlayed = new Map<string, number>();

/**
 * Plays a recording. `rate` shifts its pitch a little so repeats do not sound stamped out, and
 * plays closer together than `gapMs` are dropped: ten plots harvested at once is one clink, not a jangle.
 */
function sample(name: string, volume = 1, gapMs = 110) {
  const a = audio();
  if (!a || !on) return;
  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? 0) < gapMs) return;
  const got = samples.get(name);
  if (got === 'loading') return;
  if (!got) {
    samples.set(name, 'loading');
    fetch(`/sounds/${name}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((data) => a.ctx.decodeAudioData(data))
      .then((buffer) => {
        samples.set(name, buffer);
        sample(name, volume, 0);
      })
      .catch(() => samples.delete(name));
    return;
  }
  lastPlayed.set(name, now);
  const src = a.ctx.createBufferSource();
  src.buffer = got;
  src.playbackRate.value = 0.94 + Math.random() * 0.16;
  const gain = a.ctx.createGain();
  gain.gain.value = volume;
  src.connect(gain);
  gain.connect(a.master);
  src.start();
}

export const sfx = {
  /** A seed goes in: a soft pat of earth and a little rising pop. */
  plant() {
    const a = audio();
    if (!a || !on) return;
    puff(a.ctx.currentTime, 0.09, 0.25, 500);
    run([0, 2], 0.07, 0.22, 0.16, 'triangle');
  },
  /** Harvest: a coin landing — a real recording, never stacked on itself. */
  harvest() {
    sample('coin', 0.9);
  },
  /** A product from an animal: the same coin. */
  collect() {
    sample('coin', 0.9);
  },
  /** A new plot opens: a small fanfare. */
  unlock() {
    run([0, 2, 4, 5, 7, 9], 0.07, 0.55, 0.15, 'triangle');
  },
  feed() {
    const a = audio();
    if (!a || !on) return;
    [0, 0.13, 0.26].forEach((d) => puff(a.ctx.currentTime + d, 0.07, 0.3, 900));
  },
  /** Not possible right now: two soft falling notes, never a harsh buzz. */
  nope() {
    run([1, -1], 0.09, 0.22, 0.12);
  },
  /** Something has just become ready to collect: a gentle two-note chime. */
  ready() {
    run([7, 9], 0.14, 0.6, 0.12);
  },
  /** A plain tap on something: one tiny tick. */
  tap() {
    run([5], 0, 0.12, 0.08);
  },
};


/** Animals with a recorded voice (public/sounds/voice-<id>.mp3). The rest stay quiet: silence beats a fake moo. */
const VOICES = new Set(['chicken', 'sheep', 'goat', 'horse', 'duck', 'goose', 'cat', 'dog']);

/** The animal's own voice, at most one every 0.6 s so tapping the pen does not turn into a din. */
export function voice(animalId: string): void {
  if (VOICES.has(animalId)) sample(`voice-${animalId}`, 0.85, 600);
}

// ---- background: a recording that loops for as long as it suits the season, hour and weather
let wanted: AmbienceTrack | null = null;
let playing: { name: AmbienceTrack; src: AudioBufferSourceNode; gain: GainNode } | null = null;
const loops = new Map<AmbienceTrack, AudioBuffer | 'loading'>();
const AMBIENCE_VOLUME = 0.55;

/** Brings what is heard in line with what is wanted; safe to call at any time, any number of times. */
function applyAmbience(): void {
  // Not before the first tap: until then the browser keeps the audio context suspended.
  if (!ctx || ctx.state !== 'running' || !ambience) return;
  const now = ctx.currentTime;
  const target = on ? wanted : null;
  if (playing && playing.name !== target) {
    // fade the old one out and let it go
    const old = playing;
    playing = null;
    old.gain.gain.cancelScheduledValues(now);
    old.gain.gain.setTargetAtTime(0, now, 0.5);
    old.src.stop(now + 2.5);
  }
  if (!target || playing) return;
  const got = loops.get(target);
  if (got === 'loading') return;
  if (!got) {
    loops.set(target, 'loading');
    const context = ctx;
    fetch(`/sounds/${target}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => {
        loops.set(target, buffer);
        applyAmbience();
      })
      .catch(() => loops.delete(target));
    return;
  }
  const src = ctx.createBufferSource();
  src.buffer = got;
  src.loop = true;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.setTargetAtTime(AMBIENCE_VOLUME, now, 0.9);
  src.connect(gain);
  gain.connect(ambience);
  src.start();
  playing = { name: target, src, gain };
}

/**
 * Background life, from recordings: birdsong by day, frogs at night, rain and thunder when the
 * weather turns; winter is quiet. Safe to call whenever season, hour or weather changes.
 */
export function setAmbience(season: Season, night: boolean, weather: WeatherType = 'sunny'): void {
  wanted = ambienceTrack(season, night, weather);
  applyAmbience();
}

export function stopAmbience(): void {
  wanted = null;
  applyAmbience();
}

/** Call from the first tap or click anywhere, so sound is ready by the time something plays. */
export function unlockAudio(): void {
  const a = audio();
  // the context may still be resuming: try now and once it reports running
  applyAmbience();
  if (a && a.ctx.state !== 'running') void a.ctx.resume().then(applyAmbience);
}
