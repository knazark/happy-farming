import { useEffect, useState } from 'react';

const isNight = () => document.documentElement.classList.contains('night-mode');

/** Follows the HUD's night switch, which toggles the `night-mode` class on <html>. */
export function useNightMode(): boolean {
  const [night, setNight] = useState(isNight);
  useEffect(() => {
    const observer = new MutationObserver(() => setNight(isNight()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return night;
}
