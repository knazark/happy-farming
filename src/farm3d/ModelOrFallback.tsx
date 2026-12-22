import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Model({ url, scale }: { url: string; scale: number }) {
  const { scene } = useGLTF(url);
  // One GLB is shared by many instances, so each gets its own clone.
  const object = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      o.castShadow = true;
    });
    return clone;
  }, [scene]);
  return <primitive object={object} scale={scale} />;
}

/** Renders a GLB, or `fallback` while it loads, when there is none, or when loading fails. */
export function ModelOrFallback({ url, scale = 1, fallback }: { url: string | null; scale?: number; fallback: ReactNode }) {
  if (!url) return <>{fallback}</>;
  return (
    <Boundary key={url} fallback={fallback}>
      <Suspense fallback={fallback}>
        <Model url={url} scale={scale} />
      </Suspense>
    </Boundary>
  );
}
