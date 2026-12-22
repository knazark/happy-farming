import { useEffect } from 'react';

/** Publishes the floating header's height as --hud-h, so the scene's own buttons can sit just under it. */
export function useHudHeight(): void {
  useEffect(() => {
    const hud = document.querySelector<HTMLElement>('.hud');
    const root = hud?.parentElement;
    if (!hud || !root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => root.style.setProperty('--hud-h', `${hud.offsetHeight}px`));
    ro.observe(hud);
    return () => ro.disconnect();
  }, []);
}
