import type { ReactNode } from 'react';
import { Html } from '@react-three/drei';

/** Crisp HTML text pinned to a point in the scene. Never intercepts clicks. */
export function Label({ position, tone = 'plain', children }: {
  position: [number, number, number];
  tone?: 'plain' | 'ready' | 'locked' | 'afford' | 'alert';
  children: ReactNode;
}) {
  return (
    <Html position={position} center zIndexRange={[5, 0]} pointerEvents="none" style={{ pointerEvents: 'none' }}>
      <div className={`f3d-label f3d-label-${tone}`}>{children}</div>
    </Html>
  );
}
