// Sounds of the farm, synthesised with Web Audio: nothing to download.
// Everything is gentle and in one pentatonic scale, so any combination sounds friendly.
import type { Season } from '../types';
import { playAnimalSound } from './sounds';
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

export const sfx = {
  /** A seed goes in: a soft pat of earth and a little rising pop. */
  plant() {
    const a = audio();
    if (!a || !on) return;
    puff(a.ctx.currentTime, 0.09, 0.25, 500);
    run([0, 2], 0.07, 0.22, 0.16, 'triangle');
  },
  /** Harvest: a bright climb, the sound of something earned. */
  harvest() {
    run([0, 2, 4, 7], 0.06, 0.4, 0.17, 'triangle');
  },
  /** A product from an animal: two plucked notes. */
  collect() {
    run([4, 7], 0.08, 0.35, 0.17, 'triangle');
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

let lastVoice = 0;

/** The animal's own voice, at most one every 0.6 s so tapping the pen does not turn into a din. */
export function voice(animalId: string): void {
  const a = audio();
  if (!a || !on) return;
  const now = a.ctx.currentTime;
  if (now - lastVoice < 0.6) return;
  lastVoice = now;
  playAnimalSound(animalId);
}

let ambienceTimer: ReturnType<typeof setInterval> | null = null;

function chirp(into: AudioNode) {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  const base = 9 + Math.floor(Math.random() * 6);
  const count = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    const at = t + i * 0.11;
    const hz = noteHz(base + (i % 2));
    osc.frequency.setValueAtTime(hz * 1.15, at);
    osc.frequency.exponentialRampToValueAtTime(hz, at + 0.06);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.05, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + 0.09);
    osc.connect(gain);
    gain.connect(into);
    osc.start(at);
    osc.stop(at + 0.11);
  }
}

function cricket(into: AudioNode) {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime;
  for (let i = 0; i < 4; i++) note(4200, t + i * 0.055, 0.04, 0.018, 'sine', into);
}

/**
 * Background life: birdsong by day, crickets at night, a breath of wind now and then.
 * Safe to call again whenever season or time of day changes; starts only once sound is allowed.
 */
export function setAmbience(season: Season, night: boolean): void {
  if (ambienceTimer) clearInterval(ambienceTimer);
  ambienceTimer = setInterval(() => {
    // Not before the first tap: until then the browser keeps the audio context suspended.
    if (!ctx || ctx.state !== 'running' || !on || !ambience || document.hidden) return;
    const roll = Math.random();
    if (night) {
      if (roll < 0.55) cricket(ambience);
    } else if (season !== 'winter') {
      if (roll < 0.3) chirp(ambience);
    }
    if (roll > 0.93) puff(ctx.currentTime, 1.6, season === 'winter' ? 0.07 : 0.04, 350, ambience);
  }, 900);
}

export function stopAmbience(): void {
  if (ambienceTimer) clearInterval(ambienceTimer);
  ambienceTimer = null;
}

/** Call from the first tap or click anywhere, so sound is ready by the time something plays. */
export function unlockAudio(): void {
  audio();
}
