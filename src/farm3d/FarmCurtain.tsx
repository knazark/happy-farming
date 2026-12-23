import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { ItemIcon } from '../components/ItemIcon';

/**
 * Covers the farm while its models arrive, so the player sees a friendly picture with a filling
 * bar instead of a grey field that things pop into. Lifts once loading has gone quiet.
 */
export function FarmCurtain({ started }: { started: boolean }) {
  const { active, progress } = useProgress();
  const [gone, setGone] = useState(false);
  const [lifting, setLifting] = useState(false);

  useEffect(() => {
    if (gone || !started || active) return;
    // Loading comes in bursts (the scene, then each model): wait for a real pause before lifting.
    const quiet = setTimeout(() => setLifting(true), 500);
    return () => clearTimeout(quiet);
  }, [active, started, gone]);

  useEffect(() => {
    if (!lifting) return;
    const done = setTimeout(() => setGone(true), 600);
    return () => clearTimeout(done);
  }, [lifting]);

  // Never trap the player behind it if something stalls.
  useEffect(() => {
    const giveUp = setTimeout(() => setLifting(true), 15000);
    return () => clearTimeout(giveUp);
  }, []);

  if (gone) return null;
  const shown = started ? Math.max(8, Math.round(progress)) : 5;
  return (
    <div className={`f3d-curtain ${lifting ? 'f3d-curtain-lift' : ''}`} role="status" aria-live="polite">
      <div className="f3d-curtain-sun"><ItemIcon id="season-summer" fallback="🌻" size="100%" /></div>
      <div className="f3d-curtain-title">Ферма прокидається…</div>
      <div className="f3d-curtain-bar"><span style={{ width: `${shown}%` }} /></div>
    </div>
  );
}
