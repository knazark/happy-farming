export type ViewMode = '2d' | '3d';

const KEY = 'hf_view';
export const VIEW_CHANGE_EVENT = 'hf-view-change';

export function resolveViewMode(saved: string | null, webglAvailable: boolean, unavailable = false): ViewMode {
  if (!webglAvailable || unavailable) return '2d';
  // The 2D farm is only a fallback now; a choice of it saved by an older version is ignored.
  void saved;
  return '3d';
}

export function loadViewMode(storage: Pick<Storage, 'getItem'> = localStorage): string | null {
  try {
    return storage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveViewMode(mode: ViewMode, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(KEY, mode);
  } catch {
    // Private mode or a full disk: the choice just does not persist.
  }
}

let webglCache: boolean | null = null;

export function detectWebGL(): boolean {
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement('canvas');
    webglCache = !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

// 3D broke in this session (lost WebGL context, failed chunk, render error). Not persisted:
// the next visit, or an explicit choice in the HUD, tries 3D again.
let unavailable = false;

export function is3dUnavailable(): boolean {
  return unavailable;
}

type EventSink = Pick<EventTarget, 'dispatchEvent'>;

/** Drops this session to 2D without touching the saved choice. */
export function markUnavailable(target: EventSink = window): void {
  unavailable = true;
  target.dispatchEvent(new Event(VIEW_CHANGE_EVENT));
}

/** Saves the choice and tells every mounted view to re-read it. Picking a view retries 3D. */
export function setViewMode(mode: ViewMode, storage: Pick<Storage, 'setItem'> = localStorage, target: EventSink = window): void {
  unavailable = false;
  saveViewMode(mode, storage);
  target.dispatchEvent(new Event(VIEW_CHANGE_EVENT));
}
