import { Color, DoubleSide, MeshLambertMaterial, ShaderChunk, type ColorRepresentation, type Side } from 'three';

/**
 * The look of every lit surface. There are no light bands and no grey ambient: a surface is a
 * smooth blend between its colour under the sun and its colour multiplied by a saturated shade,
 * driven by how far it turns from the light and by cast shadow. That is what tints the shadows.
 */
export const farmUniforms = {
  uFarmLit: { value: new Color('#ffffff') },
  uFarmShade: { value: new Color('#6d3fff') },
  uFarmTime: { value: 0 },
  /** How dark drifting cloud shadows get, 0..1. */
  uFarmClouds: { value: 0.6 },
};

export type Variant = 'solid' | 'grass' | 'foliage';

const LIGHTING = ShaderChunk.lights_lambert_pars_fragment
  .replace(
    'varying vec3 vViewPosition;',
    `varying vec3 vViewPosition;
uniform vec3 uFarmLit;
uniform vec3 uFarmShade;
uniform float uFarmTime;
uniform float uFarmClouds;
varying vec3 vFarmWorld;
#ifdef FARM_GRASS
	varying float vFarmTip;
#endif
float farmHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float farmNoise( vec2 p ) {
	vec2 i = floor( p ); vec2 f = fract( p ); vec2 u = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( farmHash( i ), farmHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( farmHash( i + vec2( 0.0, 1.0 ) ), farmHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}`,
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
	// Cloud shadows drift over the whole farm: the single biggest thing that makes it feel alive.
	vec2 sky = vFarmWorld.xz * 0.05 + vec2( uFarmTime * 0.016, uFarmTime * 0.009 );
	float cloud = smoothstep( 0.5, 0.74, farmNoise( sky ) * 0.65 + farmNoise( sky * 2.3 + 7.0 ) * 0.35 );
	shade = max( shade, cloud * uFarmClouds );
	// Painted, not printed: colour wanders a little in long strokes and in soft blotches.
	float paint = ( farmNoise( vFarmWorld.xz * vec2( 0.55, 2.8 ) + vFarmWorld.y ) - 0.5 ) * 0.11
		+ ( farmNoise( vFarmWorld.xz * 0.14 + 30.0 ) - 0.5 ) * 0.12;
	vec3 base = material.diffuseColor * ( 1.0 + paint );
	reflectedLight.directDiffuse += mix( base * uFarmLit, base * uFarmShade, shade );`,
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
    shader.uniforms.uFarmTime = farmUniforms.uFarmTime;
    shader.uniforms.uFarmClouds = farmUniforms.uFarmClouds;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFarmWorld;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 farmWorld = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          farmWorld = instanceMatrix * farmWorld;
        #endif
        vFarmWorld = ( modelMatrix * farmWorld ).xyz;`,
      );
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

const doubles = new Map<string, MeshLambertMaterial>();

/** Like `solidMaterial`, but visible from both sides: for thin shells such as a roof. */
export function shellMaterial(color: string): MeshLambertMaterial {
  let m = doubles.get(color);
  if (!m) {
    m = styled(new MeshLambertMaterial({ color, side: DoubleSide }));
    doubles.set(color, m);
  }
  return m;
}

export function styledMaterial(color: ColorRepresentation, variant: Variant, side?: Side, extra?: (shader: Shader) => void): MeshLambertMaterial {
  return styled(new MeshLambertMaterial({ color, ...(side !== undefined ? { side } : {}) }), variant, extra);
}
