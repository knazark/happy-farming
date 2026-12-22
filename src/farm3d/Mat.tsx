import { toonGradient } from './toon';

/** The scene's one material: flat colour, stepped light, shadows tinted by the ambient shade. */
export function Mat({ color }: { color: string }) {
  return <meshToonMaterial color={color} gradientMap={toonGradient} />;
}
