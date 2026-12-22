import { Color, MeshLambertMaterial, ShaderChunk, type ColorRepresentation, type Side } from 'three';

/**
 * The look of every lit surface. There are no light bands and no grey ambient: a surface is a
 * smooth blend between its colour under the sun and its colour multiplied by a saturated shade,
 * driven by how far it turns from the light and by cast shadow. That is what tints the shadows.
 */
export const farmUniforms = {
  uFarmLit: { value: new Color('#ffffff') },
  uFarmShade: { value: new Color('#6d3fff') },
};

export type Variant = 'solid' | 'grass' | 'foliage';

const LIGHTING = ShaderChunk.lights_lambert_pars_fragment
  .replace(
    'varying vec3 vViewPosition;',
    `varying vec3 vViewPosition;
uniform vec3 uFarmLit;
uniform vec3 uFarmShade;
#ifdef FARM_GRASS
	varying float vFarmTip;
#endif`,
  )
  .replace(
    /float dotNL = saturate[\s\S]*?BRDF_Lambert\( material\.diffuseColor \);/,
    `// The sun is white with intensity 1, so its colour here is just the cast-shadow factor.
	float drop = 1.0 - clamp( directLight.color.r, 0.0, 1.0 );
	float core = 1.0 - smoothstep( -0.25, 1.0, dot( geometryNormal, directLight.direction ) );
	float shade = max( core, drop );
	#ifdef FARM_GRASS
		// Blades are lit at the tip and take the shade at the root, so a field has depth.
		shade = max( drop, 1.0 - vFarmTip );
	#endif
	reflectedLight.directDiffuse += mix( material.diffuseColor * uFarmLit, material.diffuseColor * uFarmShade, shade );`,
  );

if (!LIGHTING.includes('uFarmShade, shade')) {
  // three.js changed its Lambert chunk: fail loudly in development rather than render unlit.
  console.error('farm3d/style: could not patch the Lambert lighting chunk');
}

type Shader = Parameters<MeshLambertMaterial['onBeforeCompile']>[0];

/** Turns a Lambert material into the farm's styled material. `extra` may patch the shader further. */
export function styled(material: MeshLambertMaterial, variant: Variant = 'solid', extra?: (shader: Shader) => void): MeshLambertMaterial {
  if (variant === 'grass') material.defines = { ...material.defines, FARM_GRASS: '' };
  if (variant === 'foliage') material.defines = { ...material.defines, FARM_FOLIAGE: '' };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFarmLit = farmUniforms.uFarmLit;
    shader.uniforms.uFarmShade = farmUniforms.uFarmShade;
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>', LIGHTING);
    if (variant === 'grass') {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vFarmTip;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFarmTip = position.y;');
    }
    if (variant === 'foliage') {
      // Leaf cards shade as one puffy ball: their normals point out from the crown's centre.
      shader.vertexShader = shader.vertexShader.replace(
        '#include <defaultnormal_vertex>',
        `#include <defaultnormal_vertex>
        #ifdef USE_INSTANCING
          transformedNormal = normalize( mix( transformedNormal, normalMatrix * normalize( instanceMatrix[3].xyz ), 0.85 ) );
        #endif`,
      );
    }
    extra?.(shader);
  };
  material.customProgramCacheKey = () => `farm-${variant}${extra ? '-x' : ''}`;
  return material;
}

const solids = new Map<string, MeshLambertMaterial>();

/** One shared material per colour: the whole scene compiles a single program and few materials. */
export function solidMaterial(color: string): MeshLambertMaterial {
  let m = solids.get(color);
  if (!m) {
    m = styled(new MeshLambertMaterial({ color }));
    solids.set(color, m);
  }
  return m;
}

export function styledMaterial(color: ColorRepresentation, variant: Variant, side?: Side, extra?: (shader: Shader) => void): MeshLambertMaterial {
  return styled(new MeshLambertMaterial({ color, ...(side !== undefined ? { side } : {}) }), variant, extra);
}
