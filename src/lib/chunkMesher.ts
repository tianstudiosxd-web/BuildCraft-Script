import * as THREE from 'three';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {
  BLOCK_MAP,
  DEFAULT_CONNECT,
  buildBlockObject,
  facingToBedOffset,
  facingToRotationY,
  getInstancedCubeInfo,
  isDoorBlockId,
  isOpaqueFullCubeId,
  isSlabBlockId,
  isTwoBlockTallPlantId,
  parseBlockSpec,
  resolveBlockDef,
  type BlockFacing,
  type BlockWallMount,
  type ConnectState,
} from './blocks';
import { parseBlockKey } from './scriptGenerator';

export const CHUNK_SIZE = 16;

export interface VoxelHit {
  blockKey: string;
  x: number;
  y: number;
  z: number;
  isTall: boolean;
  point: THREE.Vector3;
  normal: [number, number, number];
  distance: number;
}

interface ChunkBucket {
  material: THREE.Material;
  castShadow: boolean;
  renderOrder: number;
  positions: number[];
  normals: number[];
  uvs: number[];
  indices: number[];
  vertexCount: number;
}

interface BuiltChunk {
  key: string;
  cx: number;
  cy: number;
  cz: number;
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  castsShadow: boolean;
}

// Exact THREE.BoxGeometry(1, 1, 1) face definitions matching material array order [+X, -X, +Y, -Y, +Z, -Z]
// with outward CCW winding and authentic Minecraft upright UV orientation.
const CUBE_FACES: Array<{
  normal: [number, number, number];
  corners: Array<[number, number, number]>;
  uvs: Array<[number, number]>;
}> = [
  {
    // 0: +X
    normal: [1, 0, 0],
    corners: [
      [0.5, 0.5, 0.5],
      [0.5, -0.5, 0.5],
      [0.5, -0.5, -0.5],
      [0.5, 0.5, -0.5],
    ],
    uvs: [
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  },
  {
    // 1: -X
    normal: [-1, 0, 0],
    corners: [
      [-0.5, 0.5, -0.5],
      [-0.5, -0.5, -0.5],
      [-0.5, -0.5, 0.5],
      [-0.5, 0.5, 0.5],
    ],
    uvs: [
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  },
  {
    // 2: +Y
    normal: [0, 1, 0],
    corners: [
      [-0.5, 0.5, -0.5],
      [-0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [0.5, 0.5, -0.5],
    ],
    uvs: [
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  },
  {
    // 3: -Y
    normal: [0, -1, 0],
    corners: [
      [-0.5, -0.5, 0.5],
      [-0.5, -0.5, -0.5],
      [0.5, -0.5, -0.5],
      [0.5, -0.5, 0.5],
    ],
    uvs: [
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  },
  {
    // 4: +Z
    normal: [0, 0, 1],
    corners: [
      [-0.5, 0.5, 0.5],
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [0.5, 0.5, 0.5],
    ],
    uvs: [
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  },
  {
    // 5: -Z
    normal: [0, 0, -1],
    corners: [
      [0.5, 0.5, -0.5],
      [0.5, -0.5, -0.5],
      [-0.5, -0.5, -0.5],
      [-0.5, 0.5, -0.5],
    ],
    uvs: [
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  },
];

export function getChunkKeyFromCoords(x: number, y: number, z: number): string {
  const cx = Math.floor(x / CHUNK_SIZE);
  const cy = Math.floor(y / CHUNK_SIZE);
  const cz = Math.floor(z / CHUNK_SIZE);
  return `${cx},${cy},${cz}`;
}

function getBucket(
  buckets: Map<string, ChunkBucket>,
  mat: THREE.Material,
  castShadow: boolean,
  renderOrder: number,
): ChunkBucket {
  const isTransparent = Boolean(mat.transparent);
  const effShadow = castShadow && !isTransparent;
  const k = `${mat.uuid}|${effShadow ? 1 : 0}|${renderOrder}`;
  let b = buckets.get(k);
  if (!b) {
    b = {
      material: mat,
      castShadow: effShadow,
      renderOrder,
      positions: [],
      normals: [],
      uvs: [],
      indices: [],
      vertexCount: 0,
    };
    buckets.set(k, b);
  }
  return b;
}

const _vec = new THREE.Vector3();
const _norm = new THREE.Vector3();
const _normMat = new THREE.Matrix3();
const _faceDir = new THREE.Vector3();

function appendGeometrySlice(
  bucket: ChunkBucket,
  geo: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4,
  normalMatrix: THREE.Matrix3,
  flipWinding: boolean,
  start: number,
  count: number,
): void {
  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || count <= 0) return;
  const normAttr = geo.attributes.normal as THREE.BufferAttribute | undefined;
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute | undefined;
  const indexAttr = geo.index;

  const baseVert = bucket.vertexCount;
  const localIndexMap = new Map<number, number>();
  let nextVert = baseVert;

  const emitVertex = (srcIdx: number): number => {
    const existing = localIndexMap.get(srcIdx);
    if (existing !== undefined) return existing;

    _vec.set(posAttr.getX(srcIdx), posAttr.getY(srcIdx), posAttr.getZ(srcIdx));
    _vec.applyMatrix4(worldMatrix);
    bucket.positions.push(_vec.x, _vec.y, _vec.z);

    if (normAttr) {
      _norm.set(normAttr.getX(srcIdx), normAttr.getY(srcIdx), normAttr.getZ(srcIdx));
      _norm.applyMatrix3(normalMatrix).normalize();
      bucket.normals.push(_norm.x, _norm.y, _norm.z);
    } else {
      bucket.normals.push(0, 1, 0);
    }

    if (uvAttr) {
      bucket.uvs.push(uvAttr.getX(srcIdx), uvAttr.getY(srcIdx));
    } else {
      bucket.uvs.push(0, 0);
    }

    const outIdx = nextVert++;
    localIndexMap.set(srcIdx, outIdx);
    return outIdx;
  };

  const end = start + count;
  for (let i = start; i + 2 < end; i += 3) {
    const ia = indexAttr ? indexAttr.getX(i) : i;
    const ib = indexAttr ? indexAttr.getX(i + 1) : i + 1;
    const ic = indexAttr ? indexAttr.getX(i + 2) : i + 2;
    const oa = emitVertex(ia);
    const ob = emitVertex(ib);
    const oc = emitVertex(ic);
    if (flipWinding) {
      bucket.indices.push(oa, oc, ob);
    } else {
      bucket.indices.push(oa, ob, oc);
    }
  }
  bucket.vertexCount = nextVert;
}

export interface ChunkMesherOptions {
  maxAniso: number;
  isSoftwareGl: boolean;
  castsShadow: (rawId: string) => boolean;
}

export class MinecraftChunkMesher {
  readonly root = new THREE.Group();
  private chunks = new Map<string, BuiltChunk>();
  private chunkBlockKeys = new Map<string, Set<string>>();
  private opaqueCache = new Map<string, boolean>();
  private opts: ChunkMesherOptions;

  constructor(opts: ChunkMesherOptions) {
    this.opts = opts;
    this.root.matrixAutoUpdate = false;
  }

  private isOpaqueCached(rawId: string | undefined): boolean {
    if (!rawId) return false;
    let cached = this.opaqueCache.get(rawId);
    if (cached === undefined) {
      cached = isOpaqueFullCubeId(rawId);
      this.opaqueCache.set(rawId, cached);
    }
    return cached;
  }

  private disposeChunk(chunk: BuiltChunk): void {
    this.root.remove(chunk.group);
    for (const geo of chunk.geometries) {
      geo.dispose();
    }
    chunk.geometries.length = 0;
  }

  clear(): void {
    for (const chunk of this.chunks.values()) {
      this.disposeChunk(chunk);
    }
    this.chunks.clear();
    this.chunkBlockKeys.clear();
  }

  dispose(): void {
    this.clear();
    this.opaqueCache.clear();
  }

  /**
   * Re-indexes all block keys into 16×16×16 chunks and rebuilds every occupied chunk.
   * Returns whether any shadow-casting chunk changed.
   */
  rebuildAll(
    blocks: Record<string, string>,
    connectCache: Map<string, ConnectState>,
  ): boolean {
    this.clear();
    for (const key in blocks) {
      const [x, y, z] = parseBlockKey(key);
      const ck = getChunkKeyFromCoords(x, y, z);
      let set = this.chunkBlockKeys.get(ck);
      if (!set) {
        set = new Set();
        this.chunkBlockKeys.set(ck, set);
      }
      set.add(key);
    }
    let shadowChanged = false;
    for (const ck of this.chunkBlockKeys.keys()) {
      if (this.rebuildChunk(ck, blocks, connectCache)) {
        shadowChanged = true;
      }
    }
    return shadowChanged;
  }

  /**
   * Incrementally updates chunk membership and rebuilds only the dirty chunks
   * (plus boundary neighbor chunks for spotless hidden-face culling).
   * Returns whether any shadow-casting geometry changed.
   */
  updateKeys(
    dirtyBlockKeys: Iterable<string>,
    blocks: Record<string, string>,
    connectCache: Map<string, ConnectState>,
  ): boolean {
    const dirtyChunks = new Set<string>();
    for (const key of dirtyBlockKeys) {
      const [x, y, z] = parseBlockKey(key);
      const cx = Math.floor(x / CHUNK_SIZE);
      const cy = Math.floor(y / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      const ck = `${cx},${cy},${cz}`;
      if (key in blocks) {
        let set = this.chunkBlockKeys.get(ck);
        if (!set) {
          set = new Set();
          this.chunkBlockKeys.set(ck, set);
        }
        set.add(key);
      } else {
        const set = this.chunkBlockKeys.get(ck);
        if (set) {
          set.delete(key);
          if (set.size === 0) this.chunkBlockKeys.delete(ck);
        }
      }
      dirtyChunks.add(ck);

      // Mark adjacent chunk dirty when sitting on a chunk face so hidden-face culling stays exact
      const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const ly = ((y % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      if (lx === 0) dirtyChunks.add(`${cx - 1},${cy},${cz}`);
      else if (lx === CHUNK_SIZE - 1) dirtyChunks.add(`${cx + 1},${cy},${cz}`);
      if (ly === 0) dirtyChunks.add(`${cx},${cy - 1},${cz}`);
      else if (ly === CHUNK_SIZE - 1) dirtyChunks.add(`${cx},${cy + 1},${cz}`);
      if (lz === 0) dirtyChunks.add(`${cx},${cy},${cz - 1}`);
      else if (lz === CHUNK_SIZE - 1) dirtyChunks.add(`${cx},${cy},${cz + 1}`);
    }

    let shadowChanged = false;
    for (const ck of dirtyChunks) {
      if (this.rebuildChunk(ck, blocks, connectCache)) {
        shadowChanged = true;
      }
    }
    return shadowChanged;
  }

  private rebuildChunk(
    chunkKey: string,
    blocks: Record<string, string>,
    connectCache: Map<string, ConnectState>,
  ): boolean {
    const oldChunk = this.chunks.get(chunkKey);
    const hadShadow = oldChunk?.castsShadow ?? false;
    if (oldChunk) {
      this.disposeChunk(oldChunk);
      this.chunks.delete(chunkKey);
    }

    const keys = this.chunkBlockKeys.get(chunkKey);
    if (!keys || keys.size === 0) {
      return hadShadow;
    }

    const buckets = new Map<string, ChunkBucket>();
    const { maxAniso, isSoftwareGl, castsShadow } = this.opts;

    for (const key of keys) {
      const rawId = blocks[key];
      if (!rawId) continue;
      const [x, y, z] = parseBlockKey(key);

      if (this.isOpaqueCached(rawId)) {
        const info = getInstancedCubeInfo(rawId, maxAniso);
        if (!info) continue;
        const matOrArr = info.material;
        const quat = info.quaternion;
        const blockShadow = !isSoftwareGl && castsShadow(rawId);

        for (let f = 0; f < 6; f++) {
          const face = CUBE_FACES[f];
          _faceDir.set(face.normal[0], face.normal[1], face.normal[2]).applyQuaternion(quat);
          const nx = Math.round(_faceDir.x);
          const ny = Math.round(_faceDir.y);
          const nz = Math.round(_faceDir.z);

          // Hidden-face culling: skip faces sealed against opaque neighbor cubes or the ground floor
          if (y === 0 && ny === -1) continue;
          if (this.isOpaqueCached(blocks[`${x + nx},${y + ny},${z + nz}`])) continue;

          const mat = Array.isArray(matOrArr) ? matOrArr[f] : matOrArr;
          if (!mat || mat.colorWrite === false) continue;
          const bucket = getBucket(buckets, mat, blockShadow, mat.transparent ? 1 : 0);
          const base = bucket.vertexCount;
          const wy = y + 0.5;

          for (let c = 0; c < 4; c++) {
            const corner = face.corners[c];
            _vec.set(corner[0], corner[1], corner[2]).applyQuaternion(quat);
            bucket.positions.push(x + _vec.x, wy + _vec.y, z + _vec.z);
            bucket.normals.push(nx, ny, nz);
            bucket.uvs.push(face.uvs[c][0], face.uvs[c][1]);
          }
          bucket.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
          bucket.vertexCount += 4;
        }
      } else {
        const connect = connectCache.get(key) ?? 'none';
        const obj = buildBlockObject(rawId, key, x, y, z, maxAniso, false, connect);
        obj.updateMatrixWorld(true);
        const blockShadow = !isSoftwareGl && castsShadow(rawId);

        obj.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return;
          if (!node.visible || (node !== obj && node.userData?.isProxy)) return;
          const geo = node.geometry as THREE.BufferGeometry;
          if (!geo || !geo.attributes.position) return;

          const matProp = node.material;
          const matArr = Array.isArray(matProp) ? matProp : [matProp];
          const worldMat = node.matrixWorld;
          const flipWinding = worldMat.determinant() < 0;
          _normMat.getNormalMatrix(worldMat);

          if (Array.isArray(matProp) && geo.groups && geo.groups.length > 0) {
            for (const grp of geo.groups) {
              const mat = matArr[grp.materialIndex ?? 0];
              if (!mat || mat.colorWrite === false || grp.count <= 0) continue;
              const ro = node.renderOrder || (mat.transparent ? 1 : 0);
              const bucket = getBucket(buckets, mat, blockShadow, ro);
              appendGeometrySlice(bucket, geo, worldMat, _normMat, flipWinding, grp.start, grp.count);
            }
          } else {
            const mat = matArr[0];
            if (!mat || mat.colorWrite === false) return;
            const ro = node.renderOrder || (mat.transparent ? 1 : 0);
            const bucket = getBucket(buckets, mat, blockShadow, ro);
            const count = geo.index ? geo.index.count : geo.attributes.position.count;
            appendGeometrySlice(bucket, geo, worldMat, _normMat, flipWinding, 0, count);
          }
        });
      }
    }

    if (buckets.size === 0) {
      return hadShadow;
    }

    const [cx, cy, cz] = chunkKey.split(',').map(Number);
    const group = new THREE.Group();
    group.matrixAutoUpdate = false;
    const geometries: THREE.BufferGeometry[] = [];
    let chunkCastsShadow = false;

    for (const bucket of buckets.values()) {
      if (bucket.indices.length === 0 || bucket.vertexCount === 0) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(bucket.positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(bucket.normals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(bucket.uvs, 2));
      if (bucket.vertexCount > 65535) {
        geo.setIndex(new THREE.Uint32BufferAttribute(bucket.indices, 1));
      } else {
        geo.setIndex(new THREE.Uint16BufferAttribute(bucket.indices, 1));
      }
      geo.computeBoundingSphere();
      geometries.push(geo);

      const mesh = new THREE.Mesh(geo, bucket.material);
      const isTransparent = Boolean(bucket.material.transparent);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = !isSoftwareGl && !isTransparent;
      mesh.frustumCulled = true;
      mesh.renderOrder = bucket.renderOrder;
      mesh.matrixAutoUpdate = false;
      if (mesh.castShadow) chunkCastsShadow = true;
      group.add(mesh);
    }

    this.root.add(group);
    this.chunks.set(chunkKey, {
      key: chunkKey,
      cx: cx || 0,
      cy: cy || 0,
      cz: cz || 0,
      group,
      geometries,
      castsShadow: chunkCastsShadow,
    });
    return hadShadow || chunkCastsShadow;
  }

  getStats(): { chunks: number; drawCalls: number } {
    let drawCalls = 0;
    for (const c of this.chunks.values()) {
      drawCalls += c.group.children.length;
    }
    return { chunks: this.chunks.size, drawCalls };
  }
}

export interface ShapeOBB {
  localBox: THREE.Box3;
  worldMat: THREE.Matrix4;
  invMat: THREE.Matrix4;
  normalMat: THREE.Matrix3;
}

export interface BlockShapeData {
  isFullCube: boolean;
  obbs: ShapeOBB[];
  outlineGeo: THREE.BufferGeometry;
  line2Geo: LineSegmentsGeometry;
  fillGeo: THREE.BufferGeometry;
}

// Axis-aligned box in anchor-centered world coords (anchor voxel center = (0,0,0), spans [-0.5, 0.5]^3)
type AABB6 = [number, number, number, number, number, number];
// Pixel-coordinate box in Minecraft [0..16] space (x, y, z from min corner of anchor voxel)
type PixBox = [number, number, number, number, number, number];

function pixToWorld(b: PixBox): AABB6 {
  return [
    b[0] / 16 - 0.5,
    b[1] / 16 - 0.5,
    b[2] / 16 - 0.5,
    b[3] / 16 - 0.5,
    b[4] / 16 - 0.5,
    b[5] / 16 - 0.5,
  ];
}

function rotateBoxY(b: PixBox, facing: BlockFacing): PixBox {
  const rot = facingToRotationY(facing);
  // Rotate around voxel pixel center (8, 8, 8) by multiples of 90 degrees
  const cos = Math.round(Math.cos(rot));
  const sin = Math.round(Math.sin(rot));
  const pts: Array<[number, number]> = [
    [b[0] - 8, b[2] - 8],
    [b[3] - 8, b[2] - 8],
    [b[0] - 8, b[5] - 8],
    [b[3] - 8, b[5] - 8],
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, z] of pts) {
    // Three.js +Y rotation: x' = x*cos + z*sin, z' = -x*sin + z*cos
    const rx = x * cos + z * sin + 8;
    const rz = -x * sin + z * cos + 8;
    if (rx < minX) minX = rx;
    if (rx > maxX) maxX = rx;
    if (rz < minZ) minZ = rz;
    if (rz > maxZ) maxZ = rz;
  }
  return [minX, b[1], minZ, maxX, b[4], maxZ];
}

function isFullCubeBlockId(rawId: string): boolean {
  const { baseId, double: isDouble, count } = parseBlockSpec(rawId);
  if (baseId === 'minecraft:snow_layer' && (count ?? 1) >= 8) return true;
  const def = resolveBlockDef(baseId);
  const shape = def.shape ?? 'cube';
  if (shape === 'slab' && isSlabBlockId(rawId) && isDouble) return true;
  if (shape !== 'cube') return false;
  const shortBaseId = baseId.replace(/^minecraft:/, '');
  return (
    shortBaseId !== 'stonecutter' &&
    shortBaseId !== 'grass_path' &&
    shortBaseId !== 'dirt_path' &&
    shortBaseId !== 'farmland' &&
    shortBaseId !== 'farmland_wet' &&
    shortBaseId !== 'scaffolding'
  );
}

const _tmpBox = new THREE.Box3();
const _tmpSize = new THREE.Vector3();
const _rayOrigLocal = new THREE.Vector3();
const _hitNormalWorld = new THREE.Vector3();
const _idMat = new THREE.Matrix4();
const _idNorm = new THREE.Matrix3();

const _EPS_UNION = 1e-4;

function pointInsideAnyBox(px: number, py: number, pz: number, boxes: AABB6[]): boolean {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (px > b[0] && px < b[3] && py > b[1] && py < b[4] && pz > b[2] && pz < b[5]) {
      return true;
    }
  }
  return false;
}

/**
 * Exact boolean-union orthogonal outer edge extractor (matching Minecraft's VoxelShape outline).
 * Removes buried interior edges and flat coplanar seams (e.g. stair step meeting base,
 * fence rails meeting post, double chest halves), deduplicates overlapping segments,
 * and nudges each edge outward toward empty space to prevent Z-fighting.
 */
function buildVoxelShapeOutlinePositions(boxes: AABB6[], nudge = 0.0028): Float32Array {
  const segs: number[] = [];
  const seen = new Set<string>();
  const splits: number[] = [];

  const qKey = (v: number) => Math.round(v * 10000);

  const emitAxisEdge = (axis: 0 | 1 | 2, u: number, v: number, tStart: number, tEnd: number) => {
    const uAxis = axis === 0 ? 1 : 0;
    const vAxis = axis === 2 ? 1 : 2;
    splits.length = 0;
    splits.push(tStart, tEnd);
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const a0 = b[axis];
      const a1 = b[axis + 3];
      if (a0 > tStart + _EPS_UNION && a0 < tEnd - _EPS_UNION) splits.push(a0);
      if (a1 > tStart + _EPS_UNION && a1 < tEnd - _EPS_UNION) splits.push(a1);
    }
    splits.sort((a, b) => a - b);

    const p: [number, number, number] = [0, 0, 0];
    for (let s = 0; s + 1 < splits.length; s++) {
      const s0 = splits[s];
      const s1 = splits[s + 1];
      if (s1 - s0 < _EPS_UNION) continue;
      const sm = (s0 + s1) * 0.5;
      p[axis] = sm;

      p[uAxis] = u - _EPS_UNION; p[vAxis] = v - _EPS_UNION;
      const q00 = pointInsideAnyBox(p[0], p[1], p[2], boxes);
      p[uAxis] = u + _EPS_UNION; p[vAxis] = v - _EPS_UNION;
      const q10 = pointInsideAnyBox(p[0], p[1], p[2], boxes);
      p[uAxis] = u - _EPS_UNION; p[vAxis] = v + _EPS_UNION;
      const q01 = pointInsideAnyBox(p[0], p[1], p[2], boxes);
      p[uAxis] = u + _EPS_UNION; p[vAxis] = v + _EPS_UNION;
      const q11 = pointInsideAnyBox(p[0], p[1], p[2], boxes);

      const mask = (q00 ? 1 : 0) | (q10 ? 2 : 0) | (q01 ? 4 : 0) | (q11 ? 8 : 0);
      // Skip empty space, fully buried interior edges, and flat coplanar face seams
      if (
        mask === 0 ||
        mask === 15 ||
        mask === 3 ||
        mask === 12 ||
        mask === 5 ||
        mask === 10
      ) {
        continue;
      }

      const key = `${axis}|${qKey(u)}|${qKey(v)}|${qKey(s0)}|${qKey(s1)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      // Push edge outward toward empty quadrants (works for both convex and concave inner corners!)
      let pushU = 0;
      let pushV = 0;
      if (!q00) { pushU -= 1; pushV -= 1; }
      if (!q10) { pushU += 1; pushV -= 1; }
      if (!q01) { pushU -= 1; pushV += 1; }
      if (!q11) { pushU += 1; pushV += 1; }
      const pLen = Math.hypot(pushU, pushV);
      const offU = pLen > 0 ? (pushU / pLen) * nudge : 0;
      const offV = pLen > 0 ? (pushV / pLen) * nudge : 0;

      const a: [number, number, number] = [0, 0, 0];
      const b: [number, number, number] = [0, 0, 0];
      a[axis] = s0; a[uAxis] = u + offU; a[vAxis] = v + offV;
      b[axis] = s1; b[uAxis] = u + offU; b[vAxis] = v + offV;
      segs.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
  };

  for (let i = 0; i < boxes.length; i++) {
    const [x0, y0, z0, x1, y1, z1] = boxes[i];
    // 4 edges along X
    emitAxisEdge(0, y0, z0, x0, x1);
    emitAxisEdge(0, y1, z0, x0, x1);
    emitAxisEdge(0, y0, z1, x0, x1);
    emitAxisEdge(0, y1, z1, x0, x1);
    // 4 edges along Y
    emitAxisEdge(1, x0, z0, y0, y1);
    emitAxisEdge(1, x1, z0, y0, y1);
    emitAxisEdge(1, x0, z1, y0, y1);
    emitAxisEdge(1, x1, z1, y0, y1);
    // 4 edges along Z
    emitAxisEdge(2, x0, y0, z0, z1);
    emitAxisEdge(2, x1, y0, z0, z1);
    emitAxisEdge(2, x0, y1, z0, z1);
    emitAxisEdge(2, x1, y1, z0, z1);
  }

  return new Float32Array(segs);
}

function buildFillGeoFromBoxes(boxes: AABB6[], inflate = 0.0015): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  let vBase = 0;

  const pushQuad = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
  ) => {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
    idx.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
    vBase += 4;
  };

  for (let i = 0; i < boxes.length; i++) {
    const x0 = boxes[i][0] - inflate;
    const y0 = boxes[i][1] - inflate;
    const z0 = boxes[i][2] - inflate;
    const x1 = boxes[i][3] + inflate;
    const y1 = boxes[i][4] + inflate;
    const z1 = boxes[i][5] + inflate;
    // +X, -X, +Y, -Y, +Z, -Z
    pushQuad(x1, y1, z1, x1, y0, z1, x1, y0, z0, x1, y1, z0);
    pushQuad(x0, y1, z0, x0, y0, z0, x0, y0, z1, x0, y1, z1);
    pushQuad(x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0);
    pushQuad(x0, y0, z1, x0, y0, z0, x1, y0, z0, x1, y0, z1);
    pushQuad(x0, y1, z1, x0, y0, z1, x1, y0, z1, x1, y1, z1);
    pushQuad(x1, y1, z0, x1, y0, z0, x0, y0, z0, x0, y1, z0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (vBase > 65535) geo.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
  else geo.setIndex(new THREE.Uint16BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  return geo;
}

function buildShapeDataFromBoxes(boxes: AABB6[], isFullCube: boolean): BlockShapeData {
  const linePositions = buildVoxelShapeOutlinePositions(boxes, 0.0028);
  const outlineGeo = new THREE.BufferGeometry();
  outlineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  outlineGeo.computeBoundingSphere();

  const line2Geo = new LineSegmentsGeometry();
  if (linePositions.length >= 6) {
    line2Geo.setPositions(linePositions);
  }

  const fillGeo = buildFillGeoFromBoxes(boxes, 0.0015);
  const obbs: ShapeOBB[] = boxes.map((b) => ({
    localBox: new THREE.Box3(
      new THREE.Vector3(b[0], b[1], b[2]),
      new THREE.Vector3(b[3], b[4], b[5]),
    ),
    worldMat: _idMat,
    invMat: _idMat,
    normalMat: _idNorm,
  }));

  return { isFullCube, obbs, outlineGeo, line2Geo, fillGeo };
}

function makeVineBoxForWall(side: BlockWallMount): PixBox {
  if (side === 'east') return [0, 0, 0, 1, 16, 16];
  if (side === 'west') return [15, 0, 0, 16, 16, 16];
  if (side === 'south') return [0, 0, 0, 16, 16, 1];
  if (side === 'ceiling') return [0, 15, 0, 16, 16, 16];
  return [0, 0, 15, 16, 16, 16];
}

/**
 * Authentic Minecraft Java/Bedrock pixel-coordinate VoxelShape boxes for blocks whose
 * visual mesh contains decorative crossed planes, latches, rings, legs, or rounded parts.
 * Returns null for pure box-based shapes (stairs, slabs, fences, walls, doors, trapdoors, etc.)
 * which extract exact sub-mesh bounds from buildBlockObject and run through the same union clipper.
 */
function getExplicitVoxelShapeBoxes(rawId: string, connect: ConnectState): AABB6[] | null {
  const { baseId, facing, wall, axis, count } = parseBlockSpec(rawId);
  const stackCount = count ?? 1;
  const def = resolveBlockDef(baseId);
  const shape = def.shape ?? 'cube';
  const s = baseId.replace(/^minecraft:/, '');

  if (shape === 'flower_pot') {
    return [pixToWorld([5, 0, 5, 11, 6, 11])];
  }
  if (shape === 'bed') {
    return [
      pixToWorld(rotateBoxY([0, 0, 0, 16, 9, 16], facing)),
      pixToWorld(rotateBoxY([0, 0, -16, 16, 9, 0], facing)),
    ];
  }
  if (shape === 'chest') {
    const isEnder = s === 'ender_chest';
    const isDouble = connect.chest !== 'none' && !isEnder;
    if (!isDouble) return [pixToWorld([1, 0, 1, 15, 14, 15])];
    const box: PixBox = connect.chest === 'posX' ? [1, 0, 1, 16, 14, 15] : [0, 0, 1, 15, 14, 15];
    return [pixToWorld(rotateBoxY(box, facing))];
  }
  if (shape === 'lantern') {
    if (s === 'bell') return null; // bell uses clean box sub-meshes
    return [
      pixToWorld([5, 0, 5, 11, 7, 11]),
      pixToWorld([6, 7, 6, 10, 9, 10]),
    ];
  }
  if (shape === 'torch') {
    if (wall === 'floor' || wall === 'ceiling') {
      return [pixToWorld([6, 0, 6, 10, 10, 10])];
    }
    if (wall === 'east') return [pixToWorld([0, 3, 5.5, 5, 13, 10.5])];
    if (wall === 'west') return [pixToWorld([11, 3, 5.5, 16, 13, 10.5])];
    if (wall === 'south') return [pixToWorld([5.5, 3, 0, 10.5, 13, 5])];
    return [pixToWorld([5.5, 3, 11, 10.5, 13, 16])];
  }
  if (shape === 'ladder') {
    if (s === 'vine') {
      if (wall !== 'floor') return [pixToWorld(makeVineBoxForWall(wall))];
      if (connect.n || connect.e || connect.s || connect.w) {
        const list: AABB6[] = [];
        if (connect.n) list.push(pixToWorld(makeVineBoxForWall('south')));
        if (connect.s) list.push(pixToWorld(makeVineBoxForWall('north')));
        if (connect.w) list.push(pixToWorld(makeVineBoxForWall('east')));
        if (connect.e) list.push(pixToWorld(makeVineBoxForWall('west')));
        return list;
      }
      return [pixToWorld(makeVineBoxForWall(facing))];
    }
    if (wall === 'east') return [pixToWorld([0, 0, 0, 3, 16, 16])];
    if (wall === 'west') return [pixToWorld([13, 0, 0, 16, 16, 16])];
    if (wall === 'south') return [pixToWorld([0, 0, 0, 16, 16, 3])];
    return [pixToWorld([0, 0, 13, 16, 16, 16])];
  }
  if (shape === 'carpet') {
    return [pixToWorld([0, 0, 0, 16, 1, 16])];
  }
  if (shape === 'pressure_plate') {
    return [pixToWorld([1, 0, 1, 15, 1, 15])];
  }
  if (shape === 'button') {
    const isEW = facing === 'east' || facing === 'west';
    if (wall === 'floor') return [pixToWorld(isEW ? [6, 0, 5, 10, 2, 11] : [5, 0, 6, 11, 2, 10])];
    if (wall === 'ceiling') return [pixToWorld(isEW ? [6, 14, 5, 10, 16, 11] : [5, 14, 6, 11, 16, 10])];
    if (wall === 'east') return [pixToWorld([0, 6, 5, 2, 10, 11])];
    if (wall === 'west') return [pixToWorld([14, 6, 5, 16, 10, 11])];
    if (wall === 'south') return [pixToWorld([5, 6, 0, 11, 10, 2])];
    return [pixToWorld([5, 6, 14, 11, 10, 16])];
  }
  if (shape === 'lever') {
    if (wall === 'floor') return [pixToWorld([4, 0, 4, 12, 10, 12])];
    if (wall === 'ceiling') return [pixToWorld([4, 6, 4, 12, 16, 12])];
    if (wall === 'east') return [pixToWorld([0, 4, 5, 10, 12, 11])];
    if (wall === 'west') return [pixToWorld([6, 4, 5, 16, 12, 11])];
    if (wall === 'south') return [pixToWorld([5, 4, 0, 11, 12, 10])];
    return [pixToWorld([5, 4, 6, 11, 12, 16])];
  }
  if (shape === 'rail') {
    return [pixToWorld([0, 0, 0, 16, 2, 16])];
  }
  if (shape === 'redstone_wire') {
    return [pixToWorld([0, 0, 0, 16, 1, 16])];
  }
  if (shape === 'repeater' || shape === 'comparator') {
    return [pixToWorld([0, 0, 0, 16, 2, 16])];
  }
  if (shape === 'chain') {
    if (axis === 'x') return [pixToWorld([0, 6.5, 6.5, 16, 9.5, 9.5])];
    if (axis === 'z') return [pixToWorld([6.5, 6.5, 0, 9.5, 9.5, 16])];
    return [pixToWorld([6.5, 0, 6.5, 9.5, 16, 9.5])];
  }
  if (shape === 'end_rod' || shape === 'rod') {
    if (s === 'brewing_stand') {
      return [
        pixToWorld([1, 0, 1, 15, 2, 15]),
        pixToWorld([7, 0, 7, 9, 14, 9]),
      ];
    }
    if (wall === 'east' || wall === 'west') return [pixToWorld([0, 6, 6, 16, 10, 10])];
    if (wall === 'south' || wall === 'north') return [pixToWorld([6, 6, 0, 10, 10, 16])];
    return [pixToWorld([6, 0, 6, 10, 16, 10])];
  }
  if (shape === 'pane' && s.endsWith('_bars')) {
    const list: AABB6[] = [pixToWorld([7, 0, 7, 9, 16, 9])];
    if (connect.n) list.push(pixToWorld([7, 0, 0, 9, 16, 7]));
    if (connect.s) list.push(pixToWorld([7, 0, 9, 9, 16, 16]));
    if (connect.e) list.push(pixToWorld([9, 0, 7, 16, 16, 9]));
    if (connect.w) list.push(pixToWorld([0, 0, 7, 7, 16, 9]));
    return list;
  }
  if (shape === 'campfire') {
    return [pixToWorld([0, 0, 0, 16, 7, 16])];
  }
  if (shape === 'cactus') {
    return [pixToWorld([1, 0, 1, 15, 16, 15])];
  }
  if (shape === 'cake') {
    return [pixToWorld([1, 0, 1, 15, 8, 15])];
  }
  if (shape === 'candle') {
    const c = Math.max(1, Math.min(4, stackCount));
    if (s === 'sea_pickle') {
      if (c === 1) return [pixToWorld([6, 0, 6, 10, 7, 10])];
      if (c === 2) return [pixToWorld([3, 0, 4, 13, 7, 12])];
      return [pixToWorld([2, 0, 2, 14, 7, 14])];
    }
    if (c === 1) return [pixToWorld([7, 0, 7, 9, 6, 9])];
    if (c === 2) return [pixToWorld([5, 0, 6, 11, 6, 10])];
    if (c === 3) return [pixToWorld([5, 0, 5, 10, 6, 11])];
    return [pixToWorld([5, 0, 5, 11, 6, 11])];
  }
  if (s === 'turtle_egg') {
    const c = Math.max(1, Math.min(4, stackCount));
    return [pixToWorld(c === 1 ? [3, 0, 3, 8, 7, 8] : [2, 0, 2, 14, 7, 14])];
  }
  if (s === 'snow_layer') {
    const layers = Math.max(1, Math.min(8, stackCount));
    return [pixToWorld([0, 0, 0, 16, layers * 2, 16])];
  }
  if (shape === 'cross') {
    if (s === 'pointed_dripstone') return [pixToWorld([3, 0, 3, 13, 16, 13])];
    if (s === 'bamboo') return [pixToWorld([6.5, 0, 6.5, 9.5, 16, 9.5])];
    if (s === 'lily_pad' || s === 'waterlily') return [pixToWorld([1, 0, 1, 15, 1.5, 15])];
    if (s === 'sugar_cane' || s === 'reeds') return [pixToWorld([2, 0, 2, 14, 16, 14])];
    if (
      s === 'sunflower' ||
      s === 'lilac' ||
      s === 'rose_bush' ||
      s === 'peony' ||
      s === 'tall_grass' ||
      s === 'large_fern' ||
      s === 'tall_seagrass'
    ) {
      return [pixToWorld([2, 0, 2, 14, 32, 14])];
    }
    if (s.includes('mushroom') || s.includes('fungus') || s.includes('sprout')) {
      return [pixToWorld([4, 0, 4, 12, 9, 12])];
    }
    if (
      s === 'poppy' ||
      s === 'dandelion' ||
      s.includes('tulip') ||
      s === 'blue_orchid' ||
      s === 'allium' ||
      s === 'azure_bluet' ||
      s === 'oxeye_daisy' ||
      s === 'cornflower' ||
      s === 'lily_of_the_valley' ||
      s === 'wither_rose' ||
      s === 'torchflower' ||
      s.includes('eyeblossom')
    ) {
      return [pixToWorld([5, 0, 5, 11, 10, 11])];
    }
    return [pixToWorld([2, 0, 2, 14, 13, 14])];
  }

  return null;
}

function createFullCubeShapeData(): BlockShapeData {
  return buildShapeDataFromBoxes([[-0.5, -0.5, -0.5, 0.5, 0.5, 0.5]], true);
}

function buildNonCubeShapeData(rawId: string, connect: ConnectState): BlockShapeData {
  // 1) Authentic Minecraft explicit pixel-coordinate VoxelShape when defined
  const explicitBoxes = getExplicitVoxelShapeBoxes(rawId, connect);
  if (explicitBoxes && explicitBoxes.length > 0) {
    return buildShapeDataFromBoxes(explicitBoxes, false);
  }

  // 2) Extract clean axis-aligned boxes from buildBlockObject (stairs, slabs, fences, walls, panes, doors, trapdoors, etc.)
  const obj = buildBlockObject(rawId, '', 0, -0.5, 0, 1, false, connect);
  obj.updateMatrixWorld(true);

  const boxes: AABB6[] = [];
  obj.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    if (!node.visible || (node !== obj && node.userData?.isProxy)) return;
    const matProp = node.material;
    const firstMat = Array.isArray(matProp) ? matProp[0] : matProp;
    if (!firstMat || firstMat.colorWrite === false) return;
    const geo = node.geometry as THREE.BufferGeometry;
    if (!geo || !geo.attributes.position) return;

    if (!geo.boundingBox) geo.computeBoundingBox();
    if (!geo.boundingBox) return;

    _tmpBox.copy(geo.boundingBox).applyMatrix4(node.matrixWorld);
    _tmpBox.getSize(_tmpSize);
    if (_tmpSize.x < 0.04) {
      const mid = (_tmpBox.min.x + _tmpBox.max.x) * 0.5;
      _tmpBox.min.x = mid - 0.02;
      _tmpBox.max.x = mid + 0.02;
    }
    if (_tmpSize.y < 0.04) {
      const mid = (_tmpBox.min.y + _tmpBox.max.y) * 0.5;
      _tmpBox.min.y = mid - 0.02;
      _tmpBox.max.y = mid + 0.02;
    }
    if (_tmpSize.z < 0.04) {
      const mid = (_tmpBox.min.z + _tmpBox.max.z) * 0.5;
      _tmpBox.min.z = mid - 0.02;
      _tmpBox.max.z = mid + 0.02;
    }
    boxes.push([
      _tmpBox.min.x,
      _tmpBox.min.y,
      _tmpBox.min.z,
      _tmpBox.max.x,
      _tmpBox.max.y,
      _tmpBox.max.z,
    ]);
  });

  if (boxes.length === 0) {
    return createFullCubeShapeData();
  }
  return buildShapeDataFromBoxes(boxes, false);
}

/**
 * Caches exact Minecraft VoxelShape selection outlines (both BufferGeometry and crisp
 * 2px LineSegmentsGeometry), fill meshes, and raycast OBBs per (rawId, connectKey).
 * All full cubes share a single zero-overhead instance.
 */
export class BlockShapeCache {
  private fullCubeShape = createFullCubeShapeData();
  private fullCubeIdCache = new Map<string, boolean>();
  private cache = new Map<string, BlockShapeData>();

  isFullCube(rawId: string): boolean {
    let cached = this.fullCubeIdCache.get(rawId);
    if (cached === undefined) {
      cached = isFullCubeBlockId(rawId);
      this.fullCubeIdCache.set(rawId, cached);
    }
    return cached;
  }

  getShape(rawId: string, connect?: ConnectState): BlockShapeData {
    if (this.isFullCube(rawId)) return this.fullCubeShape;
    const effConnect = connect ?? DEFAULT_CONNECT;
    const key = `${rawId}|${effConnect.key}`;
    let data = this.cache.get(key);
    if (!data) {
      data = buildNonCubeShapeData(rawId, effConnect);
      this.cache.set(key, data);
    }
    return data;
  }

  dispose(): void {
    this.fullCubeShape.outlineGeo.dispose();
    this.fullCubeShape.line2Geo.dispose();
    this.fullCubeShape.fillGeo.dispose();
    for (const data of this.cache.values()) {
      data.outlineGeo.dispose();
      data.line2Geo.dispose();
      data.fillGeo.dispose();
    }
    this.cache.clear();
    this.fullCubeIdCache.clear();
  }
}

function quantizeCardinalNormal(v: THREE.Vector3): [number, number, number] {
  const ax = Math.abs(v.x);
  const ay = Math.abs(v.y);
  const az = Math.abs(v.z);
  if (ay >= ax && ay >= az) return [0, v.y >= 0 ? 1 : -1, 0];
  if (ax >= az) return [v.x >= 0 ? 1 : -1, 0, 0];
  return [0, 0, v.z >= 0 ? 1 : -1];
}

function intersectRayOBBs(
  originX: number,
  originY: number,
  originZ: number,
  dir: THREE.Vector3,
  maxT: number,
  obbs: ShapeOBB[],
): { t: number; normal: [number, number, number] } | null {
  let bestT = maxT;
  let found = false;
  let bestNx = 0;
  let bestNy = 1;
  let bestNz = 0;

  for (let i = 0; i < obbs.length; i++) {
    const obb = obbs[i];
    _rayOrigLocal.set(originX, originY, originZ).applyMatrix4(obb.invMat);
    // Keep unnormalized local ray direction so slab t matches world-space distance directly
    const e = obb.invMat.elements;
    const tx = e[0] * dir.x + e[4] * dir.y + e[8] * dir.z;
    const ty = e[1] * dir.x + e[5] * dir.y + e[9] * dir.z;
    const tz = e[2] * dir.x + e[6] * dir.y + e[10] * dir.z;

    _tmpBox.copy(obb.localBox);
    const mn = _tmpBox.min;
    const mx = _tmpBox.max;

    let tMin = 0;
    let tMax = bestT;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    let hit = true;

    // X slab
    if (Math.abs(tx) < 1e-8) {
      if (_rayOrigLocal.x < mn.x || _rayOrigLocal.x > mx.x) hit = false;
    } else {
      let t1 = (mn.x - _rayOrigLocal.x) / tx;
      let t2 = (mx.x - _rayOrigLocal.x) / tx;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tMin) {
        tMin = t1;
        nx = s;
        ny = 0;
        nz = 0;
      }
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) hit = false;
    }
    if (!hit) continue;

    // Y slab
    if (Math.abs(ty) < 1e-8) {
      if (_rayOrigLocal.y < mn.y || _rayOrigLocal.y > mx.y) hit = false;
    } else {
      let t1 = (mn.y - _rayOrigLocal.y) / ty;
      let t2 = (mx.y - _rayOrigLocal.y) / ty;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tMin) {
        tMin = t1;
        nx = 0;
        ny = s;
        nz = 0;
      }
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) hit = false;
    }
    if (!hit) continue;

    // Z slab
    if (Math.abs(tz) < 1e-8) {
      if (_rayOrigLocal.z < mn.z || _rayOrigLocal.z > mx.z) hit = false;
    } else {
      let t1 = (mn.z - _rayOrigLocal.z) / tz;
      let t2 = (mx.z - _rayOrigLocal.z) / tz;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tMin) {
        tMin = t1;
        nx = 0;
        ny = 0;
        nz = s;
      }
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) hit = false;
    }
    if (!hit || tMin > bestT) continue;

    bestT = tMin;
    found = true;
    if (nx === 0 && ny === 0 && nz === 0) {
      // Ray started inside this box: point normal opposite dominant ray direction
      const q = quantizeCardinalNormal(_hitNormalWorld.set(-dir.x, -dir.y, -dir.z));
      bestNx = q[0];
      bestNy = q[1];
      bestNz = q[2];
    } else {
      _hitNormalWorld.set(nx, ny, nz).applyMatrix3(obb.normalMat).normalize();
      const q = quantizeCardinalNormal(_hitNormalWorld);
      bestNx = q[0];
      bestNy = q[1];
      bestNz = q[2];
    }
  }

  if (!found) return null;
  return { t: bestT, normal: [bestNx, bestNy, bestNz] };
}

const BED_NEIGHBOR_OFFSETS: ReadonlyArray<[number, number]> = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

/**
 * Checks if integer cell (ix, iy, iz) belongs to a placed block,
 * including upper halves of 2-block-tall doors and head halves of 2-block beds.
 */
function resolveVoxelKey(
  blocks: Record<string, string>,
  ix: number,
  iy: number,
  iz: number,
): { blockKey: string; x: number; y: number; z: number; isTall: boolean } | null {
  const isTallDoublePlantId = (rawId: string): boolean => isTwoBlockTallPlantId(rawId);
  const directKey = `${ix},${iy},${iz}`;
  const directId = blocks[directKey];
  if (directId) {
    return {
      blockKey: directKey,
      x: ix,
      y: iy,
      z: iz,
      isTall: isDoorBlockId(directId) || isTallDoublePlantId(directId),
    };
  }
  // Upper half of a 2-block-tall door or tall seagrass anchored at (ix, iy - 1, iz)
  if (iy > 0) {
    const belowKey = `${ix},${iy - 1},${iz}`;
    const belowId = blocks[belowKey];
    if (belowId && (isDoorBlockId(belowId) || isTallDoublePlantId(belowId))) {
      return { blockKey: belowKey, x: ix, y: iy - 1, z: iz, isTall: true };
    }
  }
  // Head half of a 2-block bed anchored at an adjacent neighbor
  for (let i = 0; i < 4; i++) {
    const nx = ix + BED_NEIGHBOR_OFFSETS[i][0];
    const nz = iz + BED_NEIGHBOR_OFFSETS[i][1];
    const nKey = `${nx},${iy},${nz}`;
    const nId = blocks[nKey];
    if (!nId) continue;
    const sp = parseBlockSpec(nId);
    if (BLOCK_MAP.get(sp.baseId)?.shape !== 'bed') continue;
    const [dx, dz] = facingToBedOffset(sp.facing);
    if (nx + dx === ix && nz + dz === iz) {
      return { blockKey: nKey, x: nx, y: iy, z: nz, isTall: false };
    }
  }
  return null;
}

const VOXEL_AIR_IDS = new Set([
  'minecraft:air',
  'minecraft:cave_air',
  'minecraft:void_air',
  'minecraft:structure_void',
]);

/**
 * Returns true if integer cell (x, y, z) is occupied by a non-air block,
 * the upper half of a 2-block door, or the head half of a 2-block bed.
 */
export function isVoxelCellOccupied(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
): boolean {
  const hit = resolveVoxelKey(blocks, x, y, z);
  if (!hit) return false;
  const rawId = blocks[hit.blockKey];
  if (!rawId) return false;
  return !VOXEL_AIR_IDS.has(parseBlockSpec(rawId).baseId);
}

/**
 * O(distance) Amanatides & Woo 3D voxel grid raycast — identical algorithm used by Minecraft.
 * Takes ~0.01 ms regardless of whether the scene has 10 blocks or 500,000 blocks.
 */
export function raycastVoxelsDDA(
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  maxDist: number,
  blocks: Record<string, string>,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  shapeCache?: BlockShapeCache,
  connectCache?: Map<string, ConnectState>,
  preferWaterloggedInsideWater = false,
): VoxelHit | null {
  const dx = direction.x;
  const dy = direction.y;
  const dz = direction.z;

  // Clip ray to world bounds AABB [minX - 0.5, maxX + 0.5] x [minY, maxY + 1] x [minZ - 0.5, maxZ + 0.5]
  const bx0 = minX - 0.5;
  const bx1 = maxX + 0.5;
  const by0 = minY;
  const by1 = maxY + 1;
  const bz0 = minZ - 0.5;
  const bz1 = maxZ + 0.5;

  let tMin = 0;
  let tMax = maxDist;
  let enterNx = 0;
  let enterNy = 0;
  let enterNz = 0;

  const clipAxis = (o: number, d: number, mn: number, mx: number, axis: 0 | 1 | 2): boolean => {
    if (Math.abs(d) < 1e-8) {
      return o >= mn && o <= mx;
    }
    let t1 = (mn - o) / d;
    let t2 = (mx - o) / d;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      enterNx = axis === 0 ? sign : 0;
      enterNy = axis === 1 ? sign : 0;
      enterNz = axis === 2 ? sign : 0;
    }
    if (t2 < tMax) tMax = t2;
    return tMin <= tMax;
  };

  if (!clipAxis(origin.x, dx, bx0, bx1, 0)) return null;
  if (!clipAxis(origin.y, dy, by0, by1, 1)) return null;
  if (!clipAxis(origin.z, dz, bz0, bz1, 2)) return null;

  const startEps = tMin > 0 ? tMin + 1e-4 : 0;
  const sx = origin.x + dx * startEps;
  const sy = origin.y + dy * startEps;
  const sz = origin.z + dz * startEps;

  let ix = Math.floor(sx + 0.5);
  let iy = Math.floor(sy);
  let iz = Math.floor(sz + 0.5);

  const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
  const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
  const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

  const tDeltaX = stepX !== 0 ? Math.abs(1 / dx) : Infinity;
  const tDeltaY = stepY !== 0 ? Math.abs(1 / dy) : Infinity;
  const tDeltaZ = stepZ !== 0 ? Math.abs(1 / dz) : Infinity;

  const nextBoundaryX = stepX > 0 ? ix + 0.5 : ix - 0.5;
  const nextBoundaryY = stepY > 0 ? iy + 1 : iy;
  const nextBoundaryZ = stepZ > 0 ? iz + 0.5 : iz - 0.5;

  let tMaxX = stepX !== 0 ? startEps + (nextBoundaryX - sx) / dx : Infinity;
  let tMaxY = stepY !== 0 ? startEps + (nextBoundaryY - sy) / dy : Infinity;
  let tMaxZ = stepZ !== 0 ? startEps + (nextBoundaryZ - sz) / dz : Infinity;

  let curT = tMin;
  let nx = enterNx;
  let ny = enterNy;
  let nz = enterNz;
  let bestHit: VoxelHit | null = null;
  let fallbackWaterHit: VoxelHit | null = null;
  let testedMultiKeys: Set<string> | null = null;

  const isPlainWaterRaw = (rawId: string | undefined): boolean => {
    if (!rawId) return false;
    const base = parseBlockSpec(rawId).baseId;
    return base === 'minecraft:water' || base === 'minecraft:flowing_water';
  };

  const maxSteps = 300;
  for (let step = 0; step < maxSteps; step++) {
    if (bestHit && curT > bestHit.distance + 1e-4) {
      return bestHit;
    }

    if (ix >= minX && ix <= maxX && iy >= minY && iy <= maxY && iz >= minZ && iz <= maxZ) {
      const hit = resolveVoxelKey(blocks, ix, iy, iz);
      if (!hit) {
        if (fallbackWaterHit) {
          return bestHit ?? fallbackWaterHit;
        }
      } else {
        const rawId = blocks[hit.blockKey];
        const rawSpec = rawId ? parseBlockSpec(rawId) : null;
        const isPlainWater = isPlainWaterRaw(rawId);
        const isWaterlogged = Boolean(rawSpec?.waterlogged);

        if (preferWaterloggedInsideWater && isPlainWater) {
          if (iy > minY && shapeCache) {
            const tallBelowKey = `${ix},${iy - 1},${iz}`;
            const tallBelowId = blocks[tallBelowKey];
            if (tallBelowId && isTwoBlockTallPlantId(tallBelowId)) {
              const tallShape = shapeCache.getShape(tallBelowId, connectCache?.get(tallBelowKey));
              const obbHit = intersectRayOBBs(
                origin.x - ix,
                origin.y - (iy - 1 + 0.5),
                origin.z - iz,
                direction,
                tMax,
                tallShape.obbs,
              );
              if (obbHit) {
                return {
                  blockKey: tallBelowKey,
                  x: ix,
                  y: iy - 1,
                  z: iz,
                  isTall: true,
                  point: new THREE.Vector3(
                    origin.x + dx * obbHit.t,
                    origin.y + dy * obbHit.t,
                    origin.z + dz * obbHit.t,
                  ),
                  normal: obbHit.normal,
                  distance: obbHit.t,
                };
              }
            }
          }
          if (!fallbackWaterHit) {
            let fnx = nx;
            let fny = ny;
            let fnz = nz;
            if (fnx === 0 && fny === 0 && fnz === 0) {
              const ax = Math.abs(dx);
              const ay = Math.abs(dy);
              const az = Math.abs(dz);
              if (ay >= ax && ay >= az) fny = dy > 0 ? -1 : 1;
              else if (ax >= az) fnx = dx > 0 ? -1 : 1;
              else fnz = dz > 0 ? -1 : 1;
            }
            fallbackWaterHit = {
              blockKey: hit.blockKey,
              x: hit.x,
              y: hit.y,
              z: hit.z,
              isTall: hit.isTall,
              point: new THREE.Vector3(origin.x + dx * curT, origin.y + dy * curT, origin.z + dz * curT),
              normal: [fnx, fny, fnz],
              distance: curT,
            };
          }
        } else if (fallbackWaterHit && !isWaterlogged) {
          return bestHit ?? fallbackWaterHit;
        } else if (!shapeCache || !rawId || shapeCache.isFullCube(rawId)) {
          if (nx === 0 && ny === 0 && nz === 0) {
            const ax = Math.abs(dx);
            const ay = Math.abs(dy);
            const az = Math.abs(dz);
            if (ay >= ax && ay >= az) ny = dy > 0 ? -1 : 1;
            else if (ax >= az) nx = dx > 0 ? -1 : 1;
            else nz = dz > 0 ? -1 : 1;
          }
          const cellHit: VoxelHit = {
            blockKey: hit.blockKey,
            x: hit.x,
            y: hit.y,
            z: hit.z,
            isTall: hit.isTall,
            point: new THREE.Vector3(origin.x + dx * curT, origin.y + dy * curT, origin.z + dz * curT),
            normal: [nx, ny, nz],
            distance: curT,
          };
          if (!bestHit || cellHit.distance < bestHit.distance) {
            return cellHit;
          }
        } else {
          const skipDup = testedMultiKeys !== null && testedMultiKeys.has(hit.blockKey);
          if (!skipDup) {
            if (hit.isTall || hit.x !== ix || hit.y !== iy || hit.z !== iz) {
              if (!testedMultiKeys) testedMultiKeys = new Set();
              testedMultiKeys.add(hit.blockKey);
            }
            const shape = shapeCache.getShape(rawId, connectCache?.get(hit.blockKey));
            const maxAllowed = bestHit ? bestHit.distance : tMax;
            const obbHit = intersectRayOBBs(
              origin.x - hit.x,
              origin.y - (hit.y + 0.5),
              origin.z - hit.z,
              direction,
              maxAllowed,
              shape.obbs,
            );
            if (obbHit) {
              bestHit = {
                blockKey: hit.blockKey,
                x: hit.x,
                y: hit.y,
                z: hit.z,
                isTall: hit.isTall,
                point: new THREE.Vector3(
                  origin.x + dx * obbHit.t,
                  origin.y + dy * obbHit.t,
                  origin.z + dz * obbHit.t,
                ),
                normal: obbHit.normal,
                distance: obbHit.t,
              };
              if (fallbackWaterHit && isWaterlogged) {
                return bestHit;
              }
            }
          }
        }
      }
    }

    if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
      curT = tMaxX;
      if (curT > tMax) break;
      ix += stepX;
      tMaxX += tDeltaX;
      nx = -stepX;
      ny = 0;
      nz = 0;
    } else if (tMaxY <= tMaxZ) {
      curT = tMaxY;
      if (curT > tMax) break;
      iy += stepY;
      tMaxY += tDeltaY;
      nx = 0;
      ny = -stepY;
      nz = 0;
    } else {
      curT = tMaxZ;
      if (curT > tMax) break;
      iz += stepZ;
      tMaxZ += tDeltaZ;
      nx = 0;
      ny = 0;
      nz = -stepZ;
    }
  }

  return bestHit ?? fallbackWaterHit;
}

/**
 * Analytical intersection with the ground plane y = 0 inside [-gridHalf - 0.5, gridHalf - 0.5].
 */
export function intersectGroundPlane(
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  gridHalf: number,
): THREE.Vector3 | null {
  if (direction.y >= -1e-6) return null;
  const t = -origin.y / direction.y;
  if (t < 0) return null;
  const px = origin.x + direction.x * t;
  const pz = origin.z + direction.z * t;
  if (px < -gridHalf - 0.5 || px > gridHalf - 0.5 || pz < -gridHalf - 0.5 || pz > gridHalf - 0.5) {
    return null;
  }
  return new THREE.Vector3(px, 0, pz);
}
