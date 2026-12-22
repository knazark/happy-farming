import type { ReactNode } from 'react';
import { Html } from '@react-three/drei';

/** Crisp HTML text pinned to a point in the scene. Never intercepts clicks. */
export function Label({ position, tone = 'plain', onClick, children }: {
  position: [number, number, number];
  tone?: 'plain' | 'ready' | 'locked' | 'afford' | 'alert';
  /** Makes the label a tap target for its object; without it the label never intercepts clicks. */
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <Html
      position={position}
      center
      zIndexRange={[6, 2]}
      pointerEvents={onClick ? 'auto' : 'none'}
      style={{ pointerEvents: onClick ? 'auto' : 'none' }}
    >
      <div
        className={`f3d-label f3d-label-${tone}${onClick ? ' f3d-label-tap' : ''}`}
        // Keep the tap away from the canvas underneath: it would raycast to some other plot.
        onPointerDown={onClick ? (e) => e.stopPropagation() : undefined}
        onClick={onClick ? (e) => {
          e.stopPropagation();
          onClick();
        } : undefined}
      >
        {children}
      </div>
    </Html>
  );
}
