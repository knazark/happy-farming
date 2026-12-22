import { useSyncExternalStore } from 'react';

const isNight = () => document.documentElement.classList.contains('night-mode');

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

/**
 * Follows the HUD's night switch, which toggles the `night-mode` class on <html>.
 * An external-store subscription: the HUD restores a saved night mode in an effect that can
 * run before ours subscribes, and a plain effect would miss it.
 */
export function useNightMode(): boolean {
  return useSyncExternalStore(subscribe, isNight);
}
