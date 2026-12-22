/** Flat-shaded matte material: the whole scene uses this one look. */
export function Mat({ color }: { color: string }) {
  return <meshStandardMaterial color={color} flatShading roughness={0.9} />;
}
