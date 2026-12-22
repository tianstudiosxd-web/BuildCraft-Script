import * as THREE from 'three';
import { createTiledTexture } from './blocks';

export interface MinecraftEnvironment {
  group: THREE.Group;
  groundPlate: THREE.Mesh;
  update: (timeSec: number, camera: THREE.PerspectiveCamera, sunOccluded?: boolean) => number;
  dispose: () => void;
}

export interface EnvironmentOptions {
  horizonColor?: THREE.Color;
  fogNear?: number;
  fogFar?: number;
}

// Pre-allocated scratch math helpers so render-loop updates generate zero GC pressure
const _sunDir = new THREE.Vector3();
const _sunWorldPos = new THREE.Vector3();
const _sunNdc = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

/**
 * Generates a crisp layered square sun texture matching the initial tool menu thumbnail
 * (rendered rotated 45° in 3D space so diagonal diamond edges remain razor-sharp).
 */
function createMinecraftSunTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Subtle warm outer golden halo hugging the square frame
  ctx.fillStyle = 'rgba(255, 224, 140, 0.20)';
  ctx.fillRect(10, 10, 108, 108);

  // Crisp outer golden-amber square frame (matches tilted diamond border in ToolsMenu thumbnail)
  ctx.fillStyle = '#ffe59c';
  ctx.fillRect(18, 18, 92, 92);

  // Luminous warm ivory-white inner square core
  ctx.fillStyle = '#fff8e2';
  ctx.fillRect(30, 30, 68, 68);
  ctx.fillStyle = '#fffdf4';
  ctx.fillRect(38, 38, 52, 52);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.anisotropy = maxAnisotropy;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a silky radial Gaussian glow texture for atmospheric sun corona and veiling glare.
 * Strictly fades to zero alpha before the edges so no square quad outline is ever visible.
 */
function createSoftGlowTexture(
  stops: Array<[number, string]>,
  size = 128,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  for (const [pos, color] of stops) {
    grad.addColorStop(pos, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a subtle soft optical ring bokeh texture for delicate sun lens flare ghosts.
 */
function createBokehRingTexture(
  innerColor: string,
  ringColor: string,
  size = 96,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.58, innerColor);
  grad.addColorStop(0.76, ringColor);
  grad.addColorStop(0.92, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Builds a world-UV-aligned horizontal plane so 1 UV unit equals exactly 1 Minecraft block
 * seamlessly across all ocean strips around the build island.
 */
function createWorldUVStrip(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  y: number,
): THREE.BufferGeometry {
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  geo.translate((minX + maxX) / 2, y, (minZ + maxZ) / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    uv.setXY(i, wx + 0.5, wz + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}


const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(worldPos.xyz - cameraPosition);
    // Center the sky dome visually around the camera direction while keeping geometry safely inside far plane
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyNadir;
  uniform vec3 uSunGlowColor;
  uniform float uTime;

  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = dir.y;

    // Rich Rayleigh vertical sky gradient
    float tUp = clamp(elev, 0.0, 1.0);
    float midFactor = pow(max(tUp, 0.0001), 0.42);
    float zenithFactor = pow(max(tUp, 0.0001), 1.15);

    vec3 sky = mix(uSkyHorizon, uSkyMid, midFactor);
    sky = mix(sky, uSkyZenith, zenithFactor);

    // Lower hemisphere blend below horizon so grazing angles feel lush and deep
    if (elev < 0.0) {
      float tDown = pow(max(-elev, 0.0001), 0.65);
      sky = mix(uSkyHorizon, uSkyNadir, clamp(tDown, 0.0, 1.0));
    }

    // Soft atmospheric horizon mist band
    float horizonBand = exp(-abs(elev) * 9.5);
    sky = mix(sky, uSkyHorizon * 1.05, horizonBand * 0.42);

    // Subtle high-altitude wispy haze variation for atmospheric depth
    float wispPhase = uTime * 0.012;
    float wispAz = dir.x * 2.4 + dir.z * 1.7 + wispPhase;
    float wisp = sin(wispAz * 1.8) * cos((dir.z * 2.1 - dir.x * 1.5) * 1.6 - wispPhase * 0.7);
    float wispMask = smoothstep(0.06, 0.34, tUp) * (1.0 - smoothstep(0.55, 0.92, tUp));
    sky += vec3(0.032, 0.038, 0.045) * max(wisp, 0.0) * wispMask;

    // Mie forward scattering: warm golden atmospheric bloom around the sun
    float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
    float horizonWarmth = exp(-max(elev, 0.0) * 4.4);
    float wideScatter = pow(max(sunCos, 0.0001), 3.2) * (0.14 + 0.24 * horizonWarmth);
    float midCorona = pow(max(sunCos, 0.0001), 18.0) * 0.26;
    float tightCorona = pow(max(sunCos, 0.0001), 96.0) * 0.34;
    float innerSheen = pow(max(sunCos, 0.0001), 360.0) * 0.30;

    // Keep glow softly tapered beneath the horizon so underwater angles stay clean
    float aboveHorizon = smoothstep(-0.18, 0.08, elev);
    sky += uSunGlowColor * (wideScatter + midCorona + tightCorona) * aboveHorizon;
    sky += vec3(1.0, 0.97, 0.88) * innerSheen * aboveHorizon;

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const WATER_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

// Shared precision-safe trig-free noise & analytical derivatives (Adreno/Mali/iOS friendly)
const WATER_NOISE_GLSL = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Quintic value noise returning vec3(height, dH/dx, dH/dz) for C2-smooth wave normals
  vec3 noised(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    float k0 = a;
    float k1 = b - a;
    float k2 = c - a;
    float k3 = a - b - c + d;

    float val = k0 + k1 * u.x + k2 * u.y + k3 * u.x * u.y;
    vec2 grad = vec2(k1 + k3 * u.y, k2 + k3 * u.x) * du;
    return vec3(val, grad);
  }

  // Fast smooth scalar noise for clouds, shore foam & caustics
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float islandShoreDist(vec2 xz, vec4 bounds) {
    float dxOut = max(max(bounds.x - xz.x, xz.x - bounds.y), 0.0);
    float dzOut = max(max(bounds.z - xz.y, xz.y - bounds.w), 0.0);
    return length(vec2(dxOut, dzOut));
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlowColor;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform vec4 uIslandBounds; // minX, maxX, minZ, maxZ

  varying vec3 vWorldPos;

  ${WATER_NOISE_GLSL}

  // 4-octave rotated smooth liquid wave surface (Complementary Unbound style — zero grid streaks)
  // Returns vec3(normalizedHeight, dH/dx, dH/dz)
  vec3 waterSurface(vec2 p, float t, float microAtten, float swellAtten) {
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    mat2 rotT = mat2(0.80, 0.60, -0.60, 0.80);

    // Octave 1: broad slow rolling ocean swells
    vec2 p1 = p * 0.23 + vec2(t * 0.16, t * 0.10);
    vec3 n1 = noised(p1);
    float h = n1.x * 0.45;
    vec2 g = n1.yz * (0.095 * (0.35 + 0.65 * swellAtten));

    // Octave 2: cross-direction medium waves
    vec2 p2 = (rot * p) * 0.56 + vec2(-t * 0.22, t * 0.15);
    vec3 n2 = noised(p2);
    h += n2.x * 0.30;
    vec2 g2 = (rotT * n2.yz) * (0.072 * (0.30 + 0.70 * swellAtten));
    g += g2;

    // Octave 3: crisp sunlit surface chop
    vec2 p3 = (rot * (rot * p)) * 1.38 + vec2(t * 0.34, -t * 0.26);
    vec3 n3 = noised(p3);
    h += n3.x * 0.16;
    vec2 g3 = (rotT * (rotT * n3.yz)) * (0.044 * (0.20 + 0.80 * microAtten));
    g += g3;

    // Octave 4: fine micro-ripples that break sun specular into diamond glints
    vec2 p4 = (rot * p) * 3.15 + vec2(-t * 0.48, -t * 0.36);
    vec3 n4 = noised(p4);
    h += n4.x * 0.09;
    vec2 g4 = (rotT * n4.yz) * (0.025 * microAtten);
    g += g4;

    return vec3(h, g);
  }

  void main() {
    vec3 toCam = cameraPosition - vWorldPos;
    float dist = length(toCam);
    vec3 V = toCam / max(dist, 0.0001);
    vec3 L = normalize(uSunDir);

    float microAtten = 1.0 - smoothstep(12.0, 92.0, dist);
    float swellAtten = 1.0 - smoothstep(42.0, 210.0, dist);

    // Distance to grass island edge (used for shallow water tint, wave damping & foam lace)
    float shoreDist = islandShoreDist(vWorldPos.xz, uIslandBounds);
    float shoreCalm = mix(0.55, 1.0, smoothstep(0.0, 4.5, shoreDist));

    vec3 surf = waterSurface(vWorldPos.xz, uTime, microAtten, swellAtten);
    float waveH = surf.x;
    vec2 grad = surf.yz * shoreCalm;
    vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));

    // Complementary Unbound depth-tinted crystal water body (aquamarine shallows → cerulean → royal deep)
    float shallowFactor = exp(-shoreDist * 0.14);
    vec3 shallowCol = vec3(0.08, 0.50, 0.60);
    vec3 midCol = vec3(0.045, 0.27, 0.51);
    vec3 deepCol = vec3(0.025, 0.12, 0.28);
    vec3 waterBody = mix(deepCol, midCol, smoothstep(0.0, 0.55, shallowFactor + 0.28));
    waterBody = mix(waterBody, shallowCol, shallowFactor * 0.85);

    // Subtle sunlit wave crest subsurface scattering (signature glowing aqua crest feel)
    vec3 sssDir = normalize(-L + N * 0.55);
    float sss = pow(max(dot(V, sssDir), 0.0001), 3.2);
    float crestMask = smoothstep(0.42, 0.88, waveH);
    vec3 sssTint = vec3(0.11, 0.62, 0.64);
    waterBody += sssTint * (sss * 0.48 + 0.10) * crestMask * (0.35 + 0.65 * microAtten);

    // Subtle caustic shimmer dancing right near the surface of shallow water
    float caust1 = vnoise(vWorldPos.xz * 0.95 + vec2(uTime * 0.26, uTime * 0.18));
    float caust2 = vnoise(vWorldPos.xz * 1.15 - vec2(uTime * 0.20, -uTime * 0.24));
    float caust = pow(max(1.0 - abs(caust1 - caust2), 0.0001), 6.0);
    waterBody += vec3(0.16, 0.56, 0.68) * caust * (0.14 + 0.34 * shallowFactor) * microAtten;

    // Fresnel sky & cloud reflection (physically inspired Schlick curve with crisp grazing mirror)
    float NdotV = clamp(dot(N, V), 0.001, 1.0);
    float fresnel = 0.035 + 0.94 * pow(max(1.0 - NdotV, 0.0001), 4.2);
    fresnel = clamp(fresnel, 0.06, 0.94);

    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 skyRefl = mix(uSkyHorizon, uSkyMid, pow(max(reflElev, 0.0001), 0.42));
    skyRefl = mix(skyRefl, uSkyZenith, pow(max(reflElev, 0.0001), 1.18));

    // Soft reflected sunlit cloud wisps gliding across the rippling ocean mirror
    float cloudProj = 44.0 / max(R.y, 0.09);
    vec2 cloudUv = (vWorldPos.xz + R.xz * min(cloudProj, 360.0)) * 0.016;
    float cA = vnoise(cloudUv + vec2(uTime * 0.018, 0.0));
    float cB = vnoise(cloudUv * 2.1 - vec2(uTime * 0.012, uTime * 0.009));
    float cloudMask = smoothstep(0.56, 0.78, cA * 0.68 + cB * 0.32);
    float cloudFade = smoothstep(0.05, 0.24, R.y) * (1.0 - smoothstep(0.72, 0.98, R.y));
    vec3 cloudReflColor = mix(vec3(0.88, 0.94, 1.0), vec3(1.0, 0.95, 0.86), 0.35);
    skyRefl = mix(skyRefl, cloudReflColor, cloudMask * cloudFade * 0.48);

    // Warm golden atmospheric glow reflected beneath the sun azimuth
    float sunReflDot = max(dot(R, L), 0.0);
    float sunBroadGlow = pow(max(sunReflDot, 0.0001), 4.0) * 0.32;
    float sunMidGlow = pow(max(sunReflDot, 0.0001), 22.0) * 0.34;
    skyRefl += uSunGlowColor * (sunBroadGlow + sunMidGlow);

    // Blend crystal water volume with glossy sky/cloud reflection
    vec3 color = mix(waterBody, skyRefl, fresnel * 0.74);

    // Complementary Unbound signature dual-lobe sun specular + dancing diamond sparkles
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float sunTrail = pow(max(NdotH, 0.0001), 48.0) * 0.38;
    float sunCore = pow(max(sunReflDot, 0.0001), 240.0) * 1.45;
    float slopeSpark = smoothstep(0.025, 0.14, length(grad));
    float diamondSpark = pow(max(sunReflDot, 0.0001), 680.0) * (1.55 + slopeSpark * 1.9);
    vec3 specTint = mix(uSunGlowColor, vec3(1.0, 0.99, 0.94), 0.62);
    color += specTint * (sunTrail + sunCore + diamondSpark) * (0.48 + 0.52 * microAtten);

    // Organic frothy white-aqua shoreline foam lace hugging the grass island walls
    float foamNoise = vnoise(vWorldPos.xz * 2.6 + vec2(uTime * 0.32, -uTime * 0.24));
    float foamDetail = vnoise(vWorldPos.xz * 6.4 - vec2(uTime * 0.48, uTime * 0.42));
    float lap = sin(shoreDist * 7.2 - uTime * 2.4 + foamNoise * 2.6) * 0.5 + 0.5;
    float edgeMask = 1.0 - smoothstep(0.04, 1.05, shoreDist);
    float contactBand = 1.0 - smoothstep(0.02, 0.34, shoreDist);
    float foam = (edgeMask * (0.28 + 0.72 * lap) * smoothstep(0.32, 0.72, foamNoise * 0.65 + foamDetail * 0.35))
               + contactBand * (0.45 + 0.40 * foamDetail);
    foam = clamp(foam, 0.0, 1.0);
    color = mix(color, vec3(0.88, 0.96, 1.0), foam * 0.62);

    // Seamless atmospheric horizon fog matching sky dome & sun warmth
    float fogFactor = smoothstep(uFogNear, uFogFar, dist);
    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    float fogSunGlow = pow(max(dot(viewDir, L), 0.0001), 3.2) * 0.29;
    vec3 dynamicFog = uFogColor + uSunGlowColor * fogSunGlow;
    color = mix(color, dynamicFog, fogFactor);

    // Crystal-clear transparency straight down so seabed caustics shine through, silky mirror at grazing angles
    float baseAlpha = mix(0.40, 0.60, smoothstep(0.0, 14.0, shoreDist));
    float alpha = mix(baseAlpha, 0.93, clamp(fresnel * 0.76 + fogFactor * 0.48, 0.0, 1.0));
    alpha = max(alpha, foam * 0.86);

    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const SEABED_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlowColor;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform vec4 uIslandBounds;

  varying vec3 vWorldPos;

  ${WATER_NOISE_GLSL}

  void main() {
    float dist = length(cameraPosition - vWorldPos);
    float shoreDist = islandShoreDist(vWorldPos.xz, uIslandBounds);

    // Smooth sunlit sandy/pebble floor near the island transitioning into deep ocean bed
    float nSand = vnoise(vWorldPos.xz * 1.45) * 0.6 + vnoise(vWorldPos.xz * 3.8) * 0.4;
    vec3 warmSand = vec3(0.42, 0.44, 0.36) * (0.82 + 0.32 * nSand);
    vec3 aquaFloor = vec3(0.07, 0.27, 0.40) * (0.85 + 0.25 * nSand);
    vec3 deepFloor = vec3(0.025, 0.095, 0.21);

    float nearMask = exp(-shoreDist * 0.22);
    float midMask = exp(-shoreDist * 0.065);
    vec3 floorCol = mix(deepFloor, aquaFloor, midMask);
    floorCol = mix(floorCol, warmSand, nearMask * 0.72);

    // Intersecting sunlit water caustics projected across the seabed
    float c1 = vnoise(vWorldPos.xz * 0.82 + vec2(uTime * 0.24, uTime * 0.16));
    float c2 = vnoise(vWorldPos.xz * 0.96 - vec2(uTime * 0.19, -uTime * 0.23));
    float c3 = vnoise(vWorldPos.xz * 1.68 + vec2(-uTime * 0.28, uTime * 0.21));
    float causticA = pow(max(1.0 - abs(c1 - c2), 0.0001), 7.5);
    float causticB = pow(max(1.0 - abs(c2 - c3), 0.0001), 6.0);
    float caustics = (causticA * 0.65 + causticB * 0.45) * (0.28 + 0.72 * midMask);

    vec3 causticTint = mix(vec3(0.24, 0.80, 0.88), uSunGlowColor, 0.30);
    floorCol += causticTint * caustics * 0.72;

    float fogFactor = smoothstep(uFogNear, uFogFar, dist);
    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    vec3 L = normalize(uSunDir);
    float fogSunGlow = pow(max(dot(viewDir, L), 0.0001), 3.2) * 0.29;
    vec3 dynamicFog = uFogColor + uSunGlowColor * fogSunGlow;
    floorCol = mix(floorCol, dynamicFog, fogFactor);

    gl_FragColor = vec4(floorCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const VOLUMETRIC_CLOUD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlowColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyMid;

  varying vec3 vWorldDir;

  // Precision-safe trig-free 2D & 3D hashes (Android Adreno/Mali/iOS safe)
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, u.x);
    float nx10 = mix(n010, n110, u.x);
    float nx01 = mix(n001, n101, u.x);
    float nx11 = mix(n011, n111, u.x);

    float nxy0 = mix(nx00, nx10, u.y);
    float nxy1 = mix(nx01, nx11, u.y);
    return mix(nxy0, nxy1, u.z);
  }

  // Henyey-Greenstein forward scattering phase for bright sunlit silver-lining edges
  float hgPhase(float cosTheta, float g) {
    float g2 = g * g;
    float denom = max(1.0 + g2 - 2.0 * g * cosTheta, 0.0001);
    return (1.0 - g2) / (4.0 * 3.14159265 * pow(denom, 1.5));
  }

  // Volumetric cumulus density between CLOUD_BASE (46) and CLOUD_TOP (94)
  float cloudDensity(vec3 p, float timeSec, bool withDetail) {
    float h = clamp((p.y - 46.0) / 48.0, 0.0, 1.0);
    // Flatter natural cloud bottoms with billowing domed tops
    float heightProfile = smoothstep(0.0, 0.16, h) * (1.0 - smoothstep(0.46, 1.0, h));
    if (heightProfile <= 0.001) return 0.0;

    vec3 drift = vec3(timeSec * 1.15, 0.0, timeSec * 0.42);
    vec3 q = (p - drift) * vec3(0.0125, 0.022, 0.0125);

    // 2-octave base volume shape
    float n1 = noise3(q);
    float n2 = noise3(q * 2.13 + vec3(7.3, 1.9, 13.7));
    float baseShape = n1 * 0.68 + n2 * 0.32;

    float coverage = 0.44 + h * 0.14;
    float d = smoothstep(coverage, coverage + 0.34, baseShape) * heightProfile;

    // Fine billowing edge erosion only inside active cloud volume
    if (withDetail && d > 0.01) {
      float det = noise3(q * 4.45 + vec3(timeSec * 0.02, -1.7, 5.2));
      d = max(d - (1.0 - det) * 0.28 * (1.0 - h * 0.35), 0.0);
    }
    return d * 1.45;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    if (dir.y <= 0.012) discard;

    vec3 L = normalize(uSunDir);

    // Intersect world-space ray with horizontal atmospheric cloud slab [46..94]
    float t0 = (46.0 - cameraPosition.y) / dir.y;
    float t1 = (94.0 - cameraPosition.y) / dir.y;
    float tEnter = max(min(t0, t1), 0.0);
    float tExit = max(t0, t1);
    if (tExit <= tEnter) discard;

    // Clamp grazing ray length to keep Android/tablet performance smooth & distant mist clean
    tEnter = min(tEnter, 430.0);
    tExit = min(tExit, tEnter + 185.0);
    float marchLen = tExit - tEnter;
    if (marchLen <= 0.01) discard;

    const int STEPS = 16;
    float stepLen = marchLen / float(STEPS);
    float jitter = hash21(gl_FragCoord.xy) * 0.85;
    float t = tEnter + stepLen * jitter;

    float cosTheta = dot(dir, L);
    float phase = mix(0.72, clamp(hgPhase(cosTheta, 0.58) * 2.2, 0.0, 2.4), 0.58);

    vec3 sunTint = mix(vec3(1.0, 0.96, 0.88), uSunGlowColor, 0.28);
    vec3 shadowBase = mix(vec3(0.45, 0.60, 0.78), uSkyMid * 0.95, 0.35);

    vec3 accumLight = vec3(0.0);
    float transmittance = 1.0;

    for (int i = 0; i < STEPS; i++) {
      vec3 p = cameraPosition + dir * t;
      float d = cloudDensity(p, uTime, true);

      if (d > 0.004) {
        float h = clamp((p.y - 46.0) / 48.0, 0.0, 1.0);

        // Dual directional shadow samples toward the sun (Beer-Lambert + sugar powder effect)
        float sunDepth =
          cloudDensity(p + L * 11.0, uTime, false) * 0.85 +
          cloudDensity(p + L * 26.0, uTime, false) * 1.15;
        float beer = exp(-sunDepth * 2.15);
        float powder = 1.0 - exp(-d * 3.6);
        float lightEnergy = mix(beer, beer * (0.48 + 0.52 * powder), 0.52);

        // Warm sunlit tops, cool soft sky-lit undersides, dazzling silver-lining rim near sun
        vec3 ambient = mix(shadowBase, uSkyHorizon, 0.36) * (0.66 + 0.52 * h);
        vec3 direct = sunTint * lightEnergy * (1.26 + phase * 0.95);
        vec3 sampleCol = ambient + direct;

        float alphaStep = 1.0 - exp(-d * stepLen * 0.056);
        accumLight += transmittance * sampleCol * alphaStep;
        transmittance *= (1.0 - alphaStep);
        if (transmittance < 0.03) break;
      }

      t += stepLen;
    }

    float rawAlpha = 1.0 - transmittance;
    if (rawAlpha < 0.003) discard;

    // Straight alpha avoids dark edges around soft translucent cloud wisps
    vec3 cloudColor = accumLight / max(rawAlpha, 0.0001);

    // Seamless atmospheric horizon mist fade & distant golden Mie warmth
    float horizonFade = smoothstep(0.012, 0.14, dir.y) * exp(-max(tEnter - 135.0, 0.0) * 0.0042);
    vec3 mistColor = uSkyHorizon + uSunGlowColor * pow(max(cosTheta, 0.0001), 3.2) * 0.24;
    float mistMix = clamp(1.0 - exp(-max(tEnter - 90.0, 0.0) * 0.0032), 0.0, 0.65);
    cloudColor = mix(cloudColor, mistColor, mistMix);

    float finalAlpha = clamp(rawAlpha * horizonFade, 0.0, 0.96);
    gl_FragColor = vec4(cloudColor, finalAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface FlareGhost {
  sprite: THREE.Sprite;
  offset: number; // Position along line from sun (+1) through screen center (0) to opposite (-1)
  scale: number;
  baseOpacity: number;
}

/**
 * Creates the full Minecraft environment surrounding the 3D builder:
 * 1. Grass-block build island aligned pixel-for-pixel with the 48x48 build grid
 * 2. Animated shimmering Minecraft ocean with Fresnel sky reflection, sun specular path & shore foam
 * 3. Atmospheric Rayleigh/Mie sky dome, pixelated sun with soft golden corona & gentle optical flare
 * 4. Sunlit drifting flat 3D Minecraft blocky clouds
 */
export function createMinecraftEnvironment(
  gridHalf: number,
  maxAnisotropy: number,
  sunDirection: THREE.Vector3,
  options?: EnvironmentOptions,
): MinecraftEnvironment {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  _sunDir.copy(sunDirection).normalize();

  const horizonColor = options?.horizonColor ? options.horizonColor.clone() : new THREE.Color('#a6cdf2');
  const skyZenithColor = new THREE.Color('#2d67c9');
  const skyMidColor = new THREE.Color('#5f9fe8');
  const skyNadirColor = new THREE.Color('#3b73b5');
  const sunGlowColor = new THREE.Color('#ffd994');
  const fogNear = options?.fogNear ?? 68;
  const fogFar = options?.fogFar ?? 225;

  const groundSize = gridHalf * 2;
  const centerX = -0.5;
  const centerZ = -0.5;
  const minX = -gridHalf - 0.5;
  const maxX = gridHalf - 0.5;
  const minZ = -gridHalf - 0.5;
  const maxZ = gridHalf - 0.5;

  const waterY = -0.38;
  const seabedY = -0.99;
  const oceanHalf = 240;

  // ── 1. Grass Block Build Island (matte Lambert, zero coplanar faces, zero glare) ──
  const grassTopTex = createTiledTexture('grass_top', groundSize, groundSize, maxAnisotropy);
  const grassSideTex = createTiledTexture('grass_side', groundSize, 1, maxAnisotropy);
  grassSideTex.wrapT = THREE.ClampToEdgeWrapping;
  const dirtTex = createTiledTexture('dirt', groundSize, groundSize, maxAnisotropy);
  disposables.push(grassTopTex, grassSideTex, dirtTex);

  const groundTopMat = new THREE.MeshLambertMaterial({
    map: grassTopTex,
    color: '#d8e2ce',
  });
  const grassSideMat = new THREE.MeshLambertMaterial({
    map: grassSideTex,
    color: '#ebede9',
  });
  const dirtMat = new THREE.MeshLambertMaterial({
    map: dirtTex,
    color: '#e8e8e8',
  });
  disposables.push(groundTopMat, grassSideMat, dirtMat);

  const groundTopGeo = new THREE.PlaneGeometry(groundSize, groundSize);
  groundTopGeo.rotateX(-Math.PI / 2);
  const groundPlate = new THREE.Mesh(groundTopGeo, groundTopMat);
  groundPlate.position.set(centerX, 0, centerZ);
  groundPlate.receiveShadow = true;
  group.add(groundPlate);
  disposables.push(groundTopGeo);

  const wallGeo = new THREE.PlaneGeometry(groundSize, 1.0);
  disposables.push(wallGeo);
  const walls: Array<{ x: number; z: number; rotY: number }> = [
    { x: centerX, z: maxZ, rotY: 0 },
    { x: centerX, z: minZ, rotY: Math.PI },
    { x: maxX, z: centerZ, rotY: Math.PI / 2 },
    { x: minX, z: centerZ, rotY: -Math.PI / 2 },
  ];
  for (const w of walls) {
    const wall = new THREE.Mesh(wallGeo, grassSideMat);
    wall.position.set(w.x, -0.5, w.z);
    wall.rotation.y = w.rotY;
    wall.receiveShadow = true;
    group.add(wall);
  }

  const bottomGeo = new THREE.PlaneGeometry(groundSize, groundSize);
  bottomGeo.rotateX(Math.PI / 2);
  const bottomMesh = new THREE.Mesh(bottomGeo, dirtMat);
  bottomMesh.position.set(centerX, -1.0, centerZ);
  group.add(bottomMesh);
  disposables.push(bottomGeo);

  // ── 2. Realistic Liquid Ocean Water & Caustic Seabed (Complementary Unbound inspired) ──
  const oceanMinX = centerX - oceanHalf;
  const oceanMaxX = centerX + oceanHalf;
  const oceanMinZ = centerZ - oceanHalf;
  const oceanMaxZ = centerZ + oceanHalf;
  const islandBoundsVec = new THREE.Vector4(minX, maxX, minZ, maxZ);

  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: _sunDir.clone() },
      uSunGlowColor: { value: sunGlowColor.clone() },
      uSkyZenith: { value: skyZenithColor.clone() },
      uSkyMid: { value: skyMidColor.clone() },
      uSkyHorizon: { value: horizonColor.clone() },
      uFogColor: { value: horizonColor.clone() },
      uFogNear: { value: fogNear },
      uFogFar: { value: fogFar },
      uIslandBounds: { value: islandBoundsVec.clone() },
    },
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
  });

  const seabedMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: _sunDir.clone() },
      uSunGlowColor: { value: sunGlowColor.clone() },
      uFogColor: { value: horizonColor.clone() },
      uFogNear: { value: fogNear },
      uFogFar: { value: fogFar },
      uIslandBounds: { value: islandBoundsVec.clone() },
    },
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: SEABED_FRAGMENT_SHADER,
  });
  disposables.push(waterMat, seabedMat);

  const waterBounds: Array<[number, number, number, number]> = [
    [oceanMinX, oceanMaxX, oceanMinZ, minZ], // North
    [oceanMinX, oceanMaxX, maxZ, oceanMaxZ], // South
    [oceanMinX, minX, minZ, maxZ],           // West
    [maxX, oceanMaxX, minZ, maxZ],           // East
  ];

  for (const [sx0, sx1, sz0, sz1] of waterBounds) {
    const stripGeo = createWorldUVStrip(sx0, sx1, sz0, sz1, waterY);
    const stripMesh = new THREE.Mesh(stripGeo, waterMat);
    stripMesh.receiveShadow = false;
    stripMesh.renderOrder = 1;
    group.add(stripMesh);
    disposables.push(stripGeo);
  }

  const seabedGeo = new THREE.PlaneGeometry(oceanHalf * 2, oceanHalf * 2);
  seabedGeo.rotateX(-Math.PI / 2);
  const seabedMesh = new THREE.Mesh(seabedGeo, seabedMat);
  seabedMesh.position.set(centerX, seabedY, centerZ);
  group.add(seabedMesh);
  disposables.push(seabedGeo);

  // ── 3. Atmospheric Scattering Sky Dome (radius 280, safely inside far plane 420) ──
  const skyGeo = new THREE.SphereGeometry(280, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: _sunDir.clone() },
      uSkyZenith: { value: skyZenithColor.clone() },
      uSkyMid: { value: skyMidColor.clone() },
      uSkyHorizon: { value: horizonColor.clone() },
      uSkyNadir: { value: skyNadirColor.clone() },
      uSunGlowColor: { value: sunGlowColor.clone() },
      uTime: { value: 0 },
    },
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -10;
  group.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // ── 4. Pixelated Minecraft Sun + Soft Layered Golden Corona ──
  const sunWorldRadius = 225;
  const sunPosVec = _sunDir.clone().multiplyScalar(sunWorldRadius);

  const coronaTex = createSoftGlowTexture([
    [0.0, 'rgba(255, 248, 212, 0.56)'],
    [0.16, 'rgba(255, 228, 152, 0.34)'],
    [0.42, 'rgba(255, 204, 122, 0.12)'],
    [0.72, 'rgba(255, 186, 108, 0.03)'],
    [1.0, 'rgba(255, 186, 108, 0.0)'],
  ]);
  const coronaGeo = new THREE.PlaneGeometry(116, 116);
  const coronaMat = new THREE.MeshBasicMaterial({
    map: coronaTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    fog: false,
    depthWrite: false,
    toneMapped: false,
  });
  const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
  coronaMesh.position.copy(sunPosVec);
  coronaMesh.lookAt(0, 0, 0);
  coronaMesh.renderOrder = -9.5;
  group.add(coronaMesh);
  disposables.push(coronaTex, coronaGeo, coronaMat);

  const sunTex = createMinecraftSunTexture(maxAnisotropy);
  const sunGeo = new THREE.PlaneGeometry(24, 24);
  const sunMat = new THREE.MeshBasicMaterial({
    map: sunTex,
    transparent: true,
    fog: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.copy(sunPosVec);
  sunMesh.lookAt(0, 0, 0);
  sunMesh.rotateZ(Math.PI / 4);
  sunMesh.renderOrder = -9;
  group.add(sunMesh);
  disposables.push(sunTex, sunGeo, sunMat);

  // ── 5. Subtle Camera-View Atmospheric Sun Glare & Optical Bokeh Flare ──
  const flareGroup = new THREE.Group();
  flareGroup.renderOrder = 60;
  group.add(flareGroup);

  const veilTex = createSoftGlowTexture([
    [0.0, 'rgba(255, 240, 195, 0.34)'],
    [0.25, 'rgba(255, 218, 148, 0.16)'],
    [0.6, 'rgba(255, 198, 128, 0.04)'],
    [1.0, 'rgba(255, 198, 128, 0.0)'],
  ]);
  const warmBokehTex = createBokehRingTexture('rgba(255, 224, 152, 0.18)', 'rgba(255, 200, 125, 0.34)');
  const coolBokehTex = createBokehRingTexture('rgba(165, 228, 255, 0.12)', 'rgba(135, 214, 255, 0.28)');
  const dotBokehTex = createSoftGlowTexture([
    [0.0, 'rgba(255, 244, 208, 0.42)'],
    [0.45, 'rgba(255, 212, 140, 0.16)'],
    [1.0, 'rgba(255, 200, 120, 0.0)'],
  ], 64);
  disposables.push(veilTex, warmBokehTex, coolBokehTex, dotBokehTex);

  const makeFlareSprite = (tex: THREE.CanvasTexture, offset: number, scale: number, baseOpacity: number): FlareGhost => {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 60;
    sprite.visible = false;
    flareGroup.add(sprite);
    disposables.push(mat);
    return { sprite, offset, scale, baseOpacity };
  };

  const flareGhosts: FlareGhost[] = [
    makeFlareSprite(veilTex, 1.0, 2.25, 0.48),       // Soft golden veiling bloom around the sun
    makeFlareSprite(warmBokehTex, 0.42, 0.26, 0.16), // Subtle warm ghost near sun
    makeFlareSprite(dotBokehTex, 0.08, 0.12, 0.18),  // Tiny bright sparkle dot near center
    makeFlareSprite(coolBokehTex, -0.34, 0.22, 0.15),// Delicate sky-aqua opposite bokeh ring
    makeFlareSprite(warmBokehTex, -0.68, 0.34, 0.10),// Wide faint golden outer ghost
  ];

  // ── 6. Full 3D Raymarched Volumetric Cumulus Cloud Dome ──
  // Rendered just in front of the sun & corona (-8.5 vs -9/-9.5) so thick clouds naturally dim the sun
  // with bright golden silver-lining scattering around their fluffy edges.
  const cloudGeo = new THREE.SphereGeometry(272, 32, 20);
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: _sunDir.clone() },
      uSunGlowColor: { value: sunGlowColor.clone() },
      uSkyHorizon: { value: horizonColor.clone() },
      uSkyMid: { value: skyMidColor.clone() },
    },
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: VOLUMETRIC_CLOUD_FRAGMENT_SHADER,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const cloudDome = new THREE.Mesh(cloudGeo, cloudMat);
  cloudDome.renderOrder = -8.5;
  group.add(cloudDome);
  disposables.push(cloudGeo, cloudMat);

  let smoothedFlare = 0;
  let lastTimeSec = 0;

  const update = (timeSec: number, camera: THREE.PerspectiveCamera, sunOccluded = false): number => {
    const dt = Math.min(Math.max(timeSec - lastTimeSec, 0), 0.1);
    lastTimeSec = timeSec;

    waterMat.uniforms.uTime.value = timeSec;
    seabedMat.uniforms.uTime.value = timeSec;
    skyMat.uniforms.uTime.value = timeSec;
    cloudMat.uniforms.uTime.value = timeSec;

    // Keep sun corona/disc facing camera; tilt square sun 45° like the initial tool menu thumbnail
    _sunWorldPos.copy(camera.position).addScaledVector(_sunDir, sunWorldRadius);
    coronaMesh.position.copy(_sunWorldPos);
    coronaMesh.lookAt(camera.position);
    sunMesh.position.copy(_sunWorldPos);
    sunMesh.lookAt(camera.position);
    sunMesh.rotateZ(Math.PI / 4);

    // Camera-view atmospheric sun glare & subtle optical bokeh flare
    camera.getWorldDirection(_camFwd);
    const lookDot = _camFwd.dot(_sunDir);

    let targetFlare = 0;
    if (!sunOccluded && lookDot > 0.25) {
      _sunNdc.copy(_sunWorldPos).project(camera);
      const edgeDist = Math.max(Math.abs(_sunNdc.x), Math.abs(_sunNdc.y));
      const viewFade = THREE.MathUtils.clamp(1.0 - Math.max(edgeDist - 0.72, 0) / 0.55, 0, 1);
      const angleStrength = THREE.MathUtils.smoothstep(lookDot, 0.25, 0.96);
      targetFlare = angleStrength * viewFade;
    }

    const fadeRate = targetFlare > smoothedFlare ? 8.0 : 10.0;
    smoothedFlare = dt > 0 ? THREE.MathUtils.damp(smoothedFlare, targetFlare, fadeRate, dt) : targetFlare;
    if (smoothedFlare < 0.004) smoothedFlare = 0;

    if (smoothedFlare > 0) {
      _sunNdc.copy(_sunWorldPos).project(camera);
      const distInFront = 4.0;
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distInFront;
      const halfW = halfH * camera.aspect;
      _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
      _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);

      for (const ghost of flareGhosts) {
        const gx = _sunNdc.x * ghost.offset * halfW;
        const gy = _sunNdc.y * ghost.offset * halfH;
        _rayDir
          .copy(camera.position)
          .addScaledVector(_camFwd, distInFront)
          .addScaledVector(_camRight, gx)
          .addScaledVector(_camUp, gy);

        ghost.sprite.position.copy(_rayDir);
        const s = ghost.scale * halfH;
        ghost.sprite.scale.set(s, s, 1);
        (ghost.sprite.material as THREE.SpriteMaterial).opacity = ghost.baseOpacity * smoothedFlare;
        ghost.sprite.visible = true;
      }
    } else {
      for (const ghost of flareGhosts) {
        ghost.sprite.visible = false;
      }
    }

    return smoothedFlare;
  };

  return {
    group,
    groundPlate,
    update,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
