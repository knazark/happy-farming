import { Color, DataTexture, DoubleSide, LinearFilter, MeshLambertMaterial, RepeatWrapping, RGBAFormat, ShaderChunk, type ColorRepresentation, type Side, type Texture, MeshBasicMaterial, BackSide } from 'three';

/**
 * The look of every lit surface. There are no light bands and no grey ambient: a surface is a
 * smooth blend between its colour under the sun and its colour multiplied by a saturated shade,
 * driven by how far it turns from the light and by cast shadow. That is what tints the shadows.
 */
/** A 64x64 tile of smooth value noise (bilinear filtering does the smoothing between texels). */
function noiseTexture(): DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  let seed = 1234567;
  for (let i = 0; i < size * size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v = seed >>> 24;
    data.set([v, v, v, 255], i * 4);
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const farmUniforms = {
  uFarmLit: { value: new Color('#ffffff') },
  uFarmShade: { value: new Color('#6d3fff') },
  uFarmTime: { value: 0 },
  /** 1 by day, 0 at night: lets a material keep a warm shadow only while the sun is up. */
  uFarmDay: { value: 1 },
  /** How dark drifting cloud shadows get, 0..1. */
  uFarmClouds: { value: 0.6 },
  /** Smooth tiling noise, sampled instead of computed. */
  uFarmNoise: { value: noiseTexture() },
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
uniform sampler2D uFarmNoise;
varying vec3 vFarmWorld;
#ifdef FARM_GRASS
	varying float vFarmTip;
	varying vec2 vFarmSky;
#endif
// One texture fetch instead of hashing in the shader: this runs for every pixel on screen.
float farmNoise( vec2 p ) { return texture2D( uFarmNoise, p / 64.0 ).r; }`,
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
	// Cloud shadows drift over the whole farm, and colour wanders a little in strokes and blotches:
	// painted, not printed. Grass is far too dense to do this per pixel, so each blade computes
	// both once, where it stands, in the vertex shader.
	#ifdef FARM_GRASS
		float cloud = vFarmSky.x;
		float paint = vFarmSky.y;
	#else
		vec2 sky = vFarmWorld.xz * 0.05 + vec2( uFarmTime * 0.016, uFarmTime * 0.009 );
		float cloud = smoothstep( 0.5, 0.74, farmNoise( sky ) * 0.65 + farmNoise( sky * 2.3 + 7.0 ) * 0.35 );
		float paint = ( farmNoise( vFarmWorld.xz * vec2( 0.55, 2.8 ) + vFarmWorld.y ) - 0.5 ) * 0.11
			+ ( farmNoise( vFarmWorld.xz * 0.14 + 30.0 ) - 0.5 ) * 0.12;
	#endif
	shade = max( shade, cloud * uFarmClouds );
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
    shader.uniforms.uFarmNoise = farmUniforms.uFarmNoise;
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
        .replace(
          '#include <common>',
          `#include <common>
          varying float vFarmTip;
          varying vec2 vFarmSky;
          uniform sampler2D uFarmNoise;
          uniform float uFarmTime;
          float farmNoise( vec2 p ) { return texture2D( uFarmNoise, p / 64.0 ).r; }`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vFarmTip = position.y;
          #ifdef USE_INSTANCING
            vec2 root = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xz;
            vec2 sky = root * 0.05 + vec2( uFarmTime * 0.016, uFarmTime * 0.009 );
            vFarmSky = vec2(
              smoothstep( 0.5, 0.74, farmNoise( sky ) * 0.65 + farmNoise( sky * 2.3 + 7.0 ) * 0.35 ),
              ( farmNoise( root * 0.14 + 30.0 ) - 0.5 ) * 0.2 );
          #else
            vFarmSky = vec2( 0.0 );
          #endif`,
        );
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

const textured = new Map<string, MeshLambertMaterial>();

/** The farm's lighting over a model's own colour texture. */
export function texturedMaterial(map: Texture): MeshLambertMaterial {
  let m = textured.get(map.uuid);
  if (!m) {
    m = styled(new MeshLambertMaterial({ map }));
    textured.set(map.uuid, m);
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

const baked = new Map<string, MeshLambertMaterial>();

/**
 * For models that carry painted light in their vertex colours (soft shadow baked in Blender):
 * that light multiplies the colour, and the sun's shadow side stays gentle so it does not fight it.
 */
export function bakedMaterial(color: string): MeshLambertMaterial {
  let m = baked.get(color);
  if (!m) {
    m = styled(new MeshLambertMaterial({ color, vertexColors: true }), 'solid', (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('base * uFarmShade, shade', 'base * mix( uFarmShade, uFarmLit * vec3( 0.86, 0.82, 0.95 ), 0.6 ), shade');
    });
    m.customProgramCacheKey = () => 'farm-baked';
    baked.set(color, m);
  }
  return m;
}

const toys = new Map<string, MeshLambertMaterial>();

/**
 * For the animals: the farm's lighting with a gentler, warmer shadow side, so a white cow stays
 * white instead of taking the violet of the scene's shade.
 */
export function toyMaterial(color: string): MeshLambertMaterial {
  let m = toys.get(color);
  if (!m) {
    m = styled(new MeshLambertMaterial({ color }), 'solid', (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('base * uFarmShade, shade', 'base * mix( uFarmShade, uFarmLit * vec3( 1.0, 0.94, 0.9 ), 0.5 ), shade');
    });
    m.customProgramCacheKey = () => 'farm-toy';
    toys.set(color, m);
  }
  return m;
}

const earths = new Map<string, MeshLambertMaterial>();

/**
 * For trodden yards: shadows fall as darker, warmer earth. The scene's tinted shade on pale sand
 * read as a green stain under every animal.
 */
export function earthMaterial(color: string): MeshLambertMaterial {
  let m = earths.get(color);
  if (!m) {
    m = styled(new MeshLambertMaterial({ color }), 'solid', (shader) => {
      shader.uniforms.uFarmDay = farmUniforms.uFarmDay;
      // by day shadows on bare earth are warm; at night the yard goes as dark as the meadow
      shader.fragmentShader = `uniform float uFarmDay;\n${shader.fragmentShader.replace('base * uFarmShade, shade', 'base * mix( uFarmShade, uFarmLit * vec3( 0.68, 0.58, 0.6 ), 0.7 * uFarmDay ), shade').replace('base * uFarmLit,', 'base * uFarmLit * mix( vec3( 0.3, 0.31, 0.5 ), vec3( 1.0 ), uFarmDay ),')}`;
    });
    m.customProgramCacheKey = () => 'farm-earth-3';
    earths.set(color, m);
  }
  return m;
}

let outline: MeshBasicMaterial | null = null;

/** A drawn line around a model: its back faces, pushed out a little along the normals. */
export function outlineMaterial(): MeshBasicMaterial {
  if (!outline) {
    outline = new MeshBasicMaterial({ color: '#4a3326', side: BackSide });
    outline.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\ttransformed += normalize( normal ) * 0.017;');
    };
    outline.customProgramCacheKey = () => 'farm-outline';
  }
  return outline;
}
