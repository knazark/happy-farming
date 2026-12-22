import { DataTexture, NearestFilter, RedFormat } from 'three';

/** Three hard steps of light: the cel-shaded look every surface in the scene shares. */
export const toonGradient = (() => {
  const texture = new DataTexture(new Uint8Array([150, 205, 255]), 3, 1, RedFormat);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
})();
