import * as THREE from 'three';
import { createTiledTexture } from './blocks';

export interface MinecraftEnvironment {
  group: THREE.Group;
  groundPlate: THREE.Mesh;
  dispose: () => void;
}

/**
 * Generates a seamless 16x16 pixel-art Minecraft-style water texture
 * with smooth horizontal wave streaks and soft specular crests.
 */
function createMinecraftWaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const palette = [
    '#2257c7', // deep trough
    '#2b67de', // mid base
    '#3477ee', // wave body
    '#498df8', // crest
    '#66a7ff', // sparkle highlight
  ];

  // Deterministic tiled wave pattern inspired by classic Minecraft water
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const a = (x / size) * Math.PI * 2;
      const b = (y / size) * Math.PI * 2;
      const w1 = Math.sin(a * 1 + Math.sin(b) * 0.9 + b * 1);
      const w2 = Math.cos(a * 2 - b * 2 + 0.6);
      const ripple = Math.sin(b * 3 + Math.cos(a) * 0.7);
      const v = w1 * 0.48 + w2 * 0.3 + ripple * 0.22;

      let idx = 1;
      if (v < -0.52) idx = 0;
      else if (v < 0.08) idx = 1;
      else if (v < 0.48) idx = 2;
      else if (v < 0.74) idx = 3;
      else idx = 4;

      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Subtle horizontal wave-edge accents typical of Minecraft water blocks
  ctx.fillStyle = '#5a9eff';
  ctx.fillRect(2, 3, 4, 1);
  ctx.fillRect(10, 11, 5, 1);
  ctx.fillStyle = '#73b3ff';
  ctx.fillRect(3, 3, 2, 1);
  ctx.fillRect(12, 11, 2, 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a vertical Minecraft daytime sky dome gradient texture.
 */
function createMinecraftSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#4c86ff');  // zenith
  grad.addColorStop(0.28, '#6ca1ff'); // upper sky
  grad.addColorStop(0.45, '#92beff'); // mid sky
  grad.addColorStop(0.51, '#b8d7ff'); // horizon glow (matches scene.fog)
  grad.addColorStop(0.56, '#b8d7ff'); // sea horizon band
  grad.addColorStop(0.72, '#8db8ee'); // lower fade
  grad.addColorStop(1.0, '#2a5ec4');  // nadir ocean tint

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a pixelated square Minecraft sun texture with soft golden halo.
 */
function createMinecraftSunTexture(): THREE.CanvasTexture {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Soft translucent golden outer glow
  ctx.fillStyle = 'rgba(255, 232, 130, 0.22)';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = 'rgba(255, 238, 155, 0.45)';
  ctx.fillRect(2, 2, 12, 12);

  // Crisp Minecraft square sun body
  ctx.fillStyle = '#ffe994';
  ctx.fillRect(4, 4, 8, 8);
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(5, 5, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(6, 6, 4, 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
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

function hashCloud(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Generates a calm, balanced 16x16 pixel-art Minecraft grass-top texture calibrated
 * for top-down readability under ACESFilmicToneMapping (prevents neon saturation spike
 * and high-frequency moire shimmer when viewed from straight overhead).
 */
function createCalmGrassTopTexture(
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const palette = ['#61864b', '#668c4f', '#6b9254', '#709759', '#759d5e'];
  ctx.fillStyle = palette[2];
  ctx.fillRect(0, 0, size, size);

  // Deterministic organic Minecraft grass pixel speckles (gentle low-contrast range)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = hashCloud(x * 13.7 + y * 29.3 + 4.1);
      let idx = 2;
      if (h < 0.14) idx = 0;
      else if (h < 0.36) idx = 1;
      else if (h < 0.68) idx = 2;
      else if (h < 0.88) idx = 3;
      else idx = 4;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates the full Minecraft environment surrounding the 3D builder:
 * 1. Grass-block build island aligned pixel-for-pixel with the 32x32 build grid
 * 2. Seamless surrounding Minecraft water ocean extending to the horizon fog
 * 3. Minecraft gradient sky dome, square pixelated sun, and flat blocky clouds
 */
export function createMinecraftEnvironment(
  gridHalf: number,
  maxAnisotropy: number,
  sunDirection: THREE.Vector3,
): MinecraftEnvironment {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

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

  // ── 1. Grass Block Build Island (zero coplanar hidden faces, zero specular glare) ──
  const grassTopTex = createCalmGrassTopTexture(groundSize, groundSize, maxAnisotropy);
  const grassSideTex = createTiledTexture('grass_side', groundSize, 1, maxAnisotropy);
  grassSideTex.wrapT = THREE.ClampToEdgeWrapping;
  const dirtTex = createTiledTexture('dirt', groundSize, groundSize, maxAnisotropy);
  disposables.push(grassTopTex, grassSideTex, dirtTex);

  // MeshLambertMaterial is purely diffuse (view-independent): prevents overhead brightness/saturation shift
  const groundTopMat = new THREE.MeshLambertMaterial({
    map: grassTopTex,
    color: '#d4dbd0',
  });
  const grassSideMat = new THREE.MeshLambertMaterial({
    map: grassSideTex,
  });
  const dirtMat = new THREE.MeshLambertMaterial({
    map: dirtTex,
  });
  disposables.push(groundTopMat, grassSideMat, dirtMat);

  // Separate raycastable top grass surface at y = 0 (single unambiguous top face — no z-fighting possible)
  const groundTopGeo = new THREE.PlaneGeometry(groundSize, groundSize);
  groundTopGeo.rotateX(-Math.PI / 2);
  const groundPlate = new THREE.Mesh(groundTopGeo, groundTopMat);
  groundPlate.position.set(centerX, 0, centerZ);
  groundPlate.receiveShadow = true;
  group.add(groundPlate);
  disposables.push(groundTopGeo);

  // 4 outward-facing vertical grass_side walls spanning y = -1.0 to y = 0.0 (1:1 square pixels)
  const wallGeo = new THREE.PlaneGeometry(groundSize, 1.0);
  disposables.push(wallGeo);
  const walls: Array<{ x: number; z: number; rotY: number }> = [
    { x: centerX, z: maxZ, rotY: 0 },            // South (+Z)
    { x: centerX, z: minZ, rotY: Math.PI },      // North (-Z)
    { x: maxX, z: centerZ, rotY: Math.PI / 2 },  // East (+X)
    { x: minX, z: centerZ, rotY: -Math.PI / 2 }, // West (-X)
  ];
  for (const w of walls) {
    const wall = new THREE.Mesh(wallGeo, grassSideMat);
    wall.position.set(w.x, -0.5, w.z);
    wall.rotation.y = w.rotY;
    wall.receiveShadow = true;
    group.add(wall);
  }

  // Dirt underside cap at y = -1.0
  const bottomGeo = new THREE.PlaneGeometry(groundSize, groundSize);
  bottomGeo.rotateX(Math.PI / 2);
  const bottomMesh = new THREE.Mesh(bottomGeo, dirtMat);
  bottomMesh.position.set(centerX, -1.0, centerZ);
  group.add(bottomMesh);
  disposables.push(bottomGeo);

  // ── 2. Surrounding Minecraft Water Ocean & Seabed ──
  const waterTex = createMinecraftWaterTexture(maxAnisotropy);
  disposables.push(waterTex);

  const oceanMinX = centerX - oceanHalf;
  const oceanMaxX = centerX + oceanHalf;
  const oceanMinZ = centerZ - oceanHalf;
  const oceanMaxZ = centerZ + oceanHalf;

  // Lambert matte water keeps consistent Minecraft blue from both side and top-down angles
  const waterMat = new THREE.MeshLambertMaterial({
    map: waterTex,
    color: '#d8e8ff',
    transparent: true,
    opacity: 0.9,
  });
  const seabedMat = new THREE.MeshBasicMaterial({
    color: '#193d7d',
  });
  disposables.push(waterMat, seabedMat);

  // 4 seamless strips around the island so water never intersects or z-fights with the grass island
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
    group.add(stripMesh);
    disposables.push(stripGeo);
  }

  // Deep ocean floor below the water surface for authentic Minecraft underwater depth
  const seabedGeo = new THREE.PlaneGeometry(oceanHalf * 2, oceanHalf * 2);
  seabedGeo.rotateX(-Math.PI / 2);
  const seabedMesh = new THREE.Mesh(seabedGeo, seabedMat);
  seabedMesh.position.set(centerX, seabedY, centerZ);
  group.add(seabedMesh);
  disposables.push(seabedGeo);

  // ── 3. Minecraft Sky Dome, Square Sun & Blocky Clouds ──
  const skyTex = createMinecraftSkyTexture();
  const skyGeo = new THREE.SphereGeometry(280, 16, 12);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -10;
  group.add(skyDome);
  disposables.push(skyTex, skyGeo, skyMat);

  // Pixelated square Minecraft sun aligned with directional key light
  const sunTex = createMinecraftSunTexture();
  const sunGeo = new THREE.PlaneGeometry(30, 30);
  const sunMat = new THREE.MeshBasicMaterial({
    map: sunTex,
    transparent: true,
    fog: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.copy(sunDirection).normalize().multiplyScalar(225);
  sunMesh.lookAt(0, 0, 0);
  sunMesh.renderOrder = -9;
  group.add(sunMesh);
  disposables.push(sunTex, sunGeo, sunMat);

  // Authentic flat 3D Minecraft blocky clouds (single InstancedMesh draw call)
  const cloudCount = 52;
  const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 1,
    metalness: 0,
    envMapIntensity: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < cloudCount; i++) {
    const r1 = hashCloud(i * 3.1 + 1.0);
    const r2 = hashCloud(i * 7.3 + 2.0);
    const r3 = hashCloud(i * 11.7 + 4.0);
    const r4 = hashCloud(i * 17.9 + 5.0);

    // Arrange cloud slabs in natural flat clusters on a grid high above the ocean
    const angle = (i / cloudCount) * Math.PI * 2 + (r1 - 0.5) * 0.45;
    const dist = 34 + r2 * 145;
    const cx = Math.round((Math.cos(angle) * dist) / 4) * 4;
    const cz = Math.round((Math.sin(angle) * dist) / 4) * 4;
    const cw = (3 + Math.floor(r3 * 4)) * 4; // 12–24 blocks wide
    const cd = (2 + Math.floor(r4 * 3)) * 4; // 8–16 blocks deep

    dummy.position.set(cx, 44 + (i % 5) * 0.06, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(cw, 2.2, cd);
    dummy.updateMatrix();
    clouds.setMatrixAt(i, dummy.matrix);
  }
  clouds.instanceMatrix.needsUpdate = true;
  clouds.computeBoundingSphere();
  clouds.frustumCulled = false;
  group.add(clouds);
  disposables.push(cloudGeo, cloudMat);

  return {
    group,
    groundPlate,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
