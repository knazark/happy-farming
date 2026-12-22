import { solidMaterial } from './style';

/** The scene's one lit material (see style.ts), shared between every mesh of the same colour. */
export function Mat({ color }: { color: string }) {
  return <primitive object={solidMaterial(color)} attach="material" />;
}
