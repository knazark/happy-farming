import { useEffect, useState } from 'react';
import { detectWebGL, loadViewMode, resolveViewMode, VIEW_CHANGE_EVENT, type ViewMode } from './viewMode';

const read = (): ViewMode => resolveViewMode(loadViewMode(), detectWebGL());

/** Current farm view; follows the HUD switch. `canUse3d` is false when WebGL is missing. */
export function useViewMode(): { mode: ViewMode; canUse3d: boolean } {
  const [mode, setMode] = useState<ViewMode>(read);
  useEffect(() => {
    const onChange = () => setMode(read());
    window.addEventListener(VIEW_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(VIEW_CHANGE_EVENT, onChange);
  }, []);
  return { mode, canUse3d: detectWebGL() };
}
