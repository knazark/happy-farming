const KEY = 'hf_sound';
export const SOUND_CHANGE_EVENT = 'hf-sound-change';

const PENTATONIC = [0, 2, 4, 7, 9];

/** Frequency of a step on a major pentatonic scale from C5: any run of these sounds pleasant. */
export function noteHz(step: number, base = 523.25): number {
  const octave = Math.floor(step / 5);
  const degree = ((step % 5) + 5) % 5;
  return base * Math.pow(2, octave + PENTATONIC[degree] / 12);
}

export function isSoundOn(storage: Pick<Storage, 'getItem'> = localStorage): boolean {
  try {
    return storage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(KEY, on ? '1' : '0');
  } catch {
    // Private mode: the choice lasts for this visit only.
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SOUND_CHANGE_EVENT));
}
