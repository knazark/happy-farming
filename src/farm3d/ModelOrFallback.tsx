import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { Color, MeshToonMaterial, type Mesh, type MeshStandardMaterial } from 'three';
import { toonGradient } from './toon';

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
      // Re-skin with the scene's cel-shaded material, keeping each part's colour.
      const mesh = o as Mesh;
      if (mesh.isMesh) {
        const old = mesh.material as MeshStandardMaterial;
        mesh.material = new MeshToonMaterial({ color: old.color?.clone() ?? new Color('#ffffff'), gradientMap: toonGradient });
      }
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
