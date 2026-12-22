import { useSyncExternalStore } from 'react';
import { detectWebGL, is3dUnavailable, loadViewMode, resolveViewMode, VIEW_CHANGE_EVENT, type ViewMode } from './viewMode';

const read = (): ViewMode => resolveViewMode(loadViewMode(), detectWebGL(), is3dUnavailable());

function subscribe(onChange: () => void): () => void {
  window.addEventListener(VIEW_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(VIEW_CHANGE_EVENT, onChange);
}

/**
 * Current farm view; follows the HUD switch and 3D failures. `canUse3d` is false when WebGL is missing.
 * An external-store subscription, so a change that lands before a component's effects run
 * (the 3D view failing on first mount) is still picked up.
 */
export function useViewMode(): { mode: ViewMode; canUse3d: boolean } {
  const mode = useSyncExternalStore(subscribe, read);
  return { mode, canUse3d: detectWebGL() };
}
