import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { X } from 'lucide-react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  BLOCK_MAP,
  buildBlockObject,
  cameraDirToFacing,
  facingToBedOffset,
  facingToRotationY,
  getBlockConnectMap,
  getInstancedCubeInfo,
  isAxisRotatableId,
  isChestBlockId,
  isDoorBlockId,
  isOpaqueFullCubeId,
  isTrapdoorBlockId,
  parseBlockSpec,
  updateBlockConnectForKeys,
  type BlockAxis,
  type ConnectState,
  type BlockFacing,
  type BlockHalf,
  type BlockVertical,
  type BlockWallMount,
} from '../lib/blocks';
import { subscribeRealTextureUpdates } from '../lib/mcRealTextures';
import { makeBlockKey, parseBlockKey, type BlockEntry } from '../lib/scriptGenerator';
import { createMinecraftEnvironment } from '../lib/environment';
import { createFirstPersonHand } from '../lib/firstPersonHand';

export type BuilderMode = 'interact' | 'place' | 'delete' | 'select' | 'paste' | 'rotate' | 'replace';

export interface PlacementContext {
  normal: [number, number, number];
  facing: BlockFacing;
  half: BlockHalf;
  vertical: BlockVertical;
  axis: BlockAxis;
}

export type CameraPreset = 'iso' | 'top' | 'front';

interface BuilderViewportProps {
  blocks: Record<string, string>;
  selectedBlockId: string;
  facing: BlockFacing;
  manualVertical: BlockVertical;
  manualWall: BlockWallMount;
  autoFace: boolean;
  mode: BuilderMode;
  selectedKeys: string[];
  clipboard: BlockEntry[];
  onPlaceBlock: (x: number, y: number, z: number, ctx: PlacementContext) => void;
  onReplaceBlock?: (x: number, y: number, z: number, blockKey: string, ctx: PlacementContext) => void;
  onDeleteBlock: (x: number, y: number, z: number) => void;
  onToggleSelect: (key: string) => void;
  onSelectMany?: (keys: string[]) => void;
  onClearSelection?: () => void;
  onRotateBlock: (key: string) => void;
  onPasteAt: (x: number, y: number, z: number) => void;
  onInteractBlock?: (blockKey: string, undoPlacedKey?: string | null) => void;
  onHoverCoordChange?: (coord: [number, number, number] | null) => void;
  cameraPresetRef?: MutableRefObject<((preset: CameraPreset) => void) | null>;
  showFps: boolean;
  showGrid: boolean;
  importedFloorMode?: boolean;
  lockedFloorKeys?: string[];
  previewMode?: boolean;
  previewPaused?: boolean;
  onExitPreview?: () => void;
}

const GRID_HALF = 24;
const MAX_HEIGHT = 31;
const AIR_BLOCK_IDS = new Set([
  'minecraft:air',
  'minecraft:cave_air',
  'minecraft:void_air',
  'minecraft:structure_void',
]);
const MAX_DRAG_PREVIEW_OUTLINES = 120;

const _vec3 = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _hitNormal = new THREE.Vector3();
const _normalMatrix = new THREE.Matrix3();
const _pointerNdc = new THREE.Vector2();
const _dragPlane = new THREE.Plane();
const _dragPlaneHit = new THREE.Vector3();
const _dragPlaneNormal = new THREE.Vector3(0, 1, 0);

function collectNonAirKeysInBox(
  a: [number, number, number],
  b: [number, number, number],
  curBlocks: Record<string, string>,
): string[] {
  const minX = Math.min(a[0], b[0]);
  const maxX = Math.max(a[0], b[0]);
  const minY = Math.min(a[1], b[1]);
  const maxY = Math.max(a[1], b[1]);
  const minZ = Math.min(a[2], b[2]);
  const maxZ = Math.max(a[2], b[2]);
  const volume = (maxX - minX + 1) * (maxY - minY + 1) * (maxZ - minZ + 1);
  const result: string[] = [];
  if (volume <= 4096) {
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          const key = makeBlockKey(x, y, z);
          const rawId = curBlocks[key];
          if (rawId && !AIR_BLOCK_IDS.has(parseBlockSpec(rawId).baseId)) {
            result.push(key);
          }
        }
      }
    }
  } else {
    for (const [key, rawId] of Object.entries(curBlocks)) {
      if (!rawId || AIR_BLOCK_IDS.has(parseBlockSpec(rawId).baseId)) continue;
      const [x, y, z] = parseBlockKey(key);
      if (x >= minX && x <= maxX && y >= minY && y <= maxY && z >= minZ && z <= maxZ) {
        result.push(key);
      }
    }
  }
  return result;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const BuilderViewport = memo(function BuilderViewport({
  blocks,
  selectedBlockId,
  facing,
  manualVertical,
  manualWall,
  autoFace,
  mode,
  selectedKeys,
  clipboard,
  onPlaceBlock,
  onReplaceBlock,
  onDeleteBlock,
  onToggleSelect,
  onSelectMany,
  onClearSelection,
  onRotateBlock,
  onPasteAt,
  onInteractBlock,
  onHoverCoordChange,
  cameraPresetRef,
  showFps,
  showGrid,
  importedFloorMode = false,
  lockedFloorKeys = [],
  previewMode = false,
  previewPaused = false,
  onExitPreview,
}: BuilderViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const fpsRef = useRef<HTMLSpanElement>(null);
  const coordRef = useRef<HTMLSpanElement>(null);
  const orientRef = useRef<HTMLSpanElement>(null);
  const orientLabelRef = useRef<string>('NORTH');
  const dragSelectHudRef = useRef<HTMLDivElement>(null);
  const previewPromptRef = useRef<HTMLDivElement>(null);
  const previewCrosshairRef = useRef<HTMLDivElement>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [activeDpadDir, setActiveDpadDir] = useState<{ f: boolean; b: boolean; l: boolean; r: boolean }>({
    f: false,
    b: false,
    l: false,
    r: false,
  });
  const [jumpPressed, setJumpPressed] = useState(false);
  const dpadPointerIdRef = useRef<number | null>(null);
  const touchMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchJumpRef = useRef<boolean>(false);
  const [contextLost, setContextLost] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const blockCount = useMemo(() => Object.keys(blocks).length, [blocks]);

  useEffect(() => {
    const checkTouch = () => {
      const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
      const uaMobile = /Android|iPhone|iPad|iPod|Tablet/i.test(navigator.userAgent);
      setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0 || coarse || uaMobile);
    };
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    checkTouch();
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  const updateDpadFromPoint = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
    const dead = 0.24;
    const f = ny < -dead;
    const b = ny > dead;
    const l = nx < -dead;
    const r = nx > dead;
    touchMoveRef.current.x = (r ? 1 : 0) - (l ? 1 : 0);
    touchMoveRef.current.y = (b ? 1 : 0) - (f ? 1 : 0);
    setActiveDpadDir((prev) =>
      prev.f === f && prev.b === b && prev.l === l && prev.r === r ? prev : { f, b, l, r },
    );
  };

  const resetDpad = () => {
    dpadPointerIdRef.current = null;
    touchMoveRef.current.x = 0;
    touchMoveRef.current.y = 0;
    setActiveDpadDir({ f: false, b: false, l: false, r: false });
  };

  const propsRef = useRef({
    blocks,
    selectedBlockId,
    facing,
    manualVertical,
    manualWall,
    autoFace,
    mode,
    selectedKeys,
    clipboard,
    onPlaceBlock,
    onReplaceBlock,
    onDeleteBlock,
    onToggleSelect,
    onSelectMany,
    onClearSelection,
    onRotateBlock,
    onPasteAt,
    onInteractBlock,
    onHoverCoordChange,
    showGrid,
    importedFloorMode,
    lockedFloorKeys,
    previewMode,
    previewPaused,
    onExitPreview,
  });
  propsRef.current = {
    blocks,
    selectedBlockId,
    facing,
    manualVertical,
    manualWall,
    autoFace,
    mode,
    selectedKeys,
    clipboard,
    onPlaceBlock,
    onReplaceBlock,
    onDeleteBlock,
    onToggleSelect,
    onSelectMany,
    onClearSelection,
    onRotateBlock,
    onPasteAt,
    onInteractBlock,
    onHoverCoordChange,
    showGrid,
    importedFloorMode,
    lockedFloorKeys,
    previewMode,
    previewPaused,
    onExitPreview,
  };

  const apiRef = useRef<{
    syncBlocks: () => void;
    syncSelection: () => void;
    syncPasteGhost: () => void;
    syncGridMask: () => void;
    updateIndicatorStyle: () => void;
    setCameraPreset: (preset: 'iso' | 'top' | 'front') => void;
    setGridVisible: (visible: boolean) => void;
    setPreviewMode: (active: boolean) => void;
    triggerPreviewInteract: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let bootRaf = 0;
    let bootTimer = 0;
    let cleanupScene: (() => void) | null = null;

    const initScene = () => {
      if (disposed || !mountRef.current) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isMobileOrTablet =
      /Android|iPhone|iPad|iPod|Tablet/i.test(navigator.userAgent) ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
      ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isMobileOrTablet,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    // Smart DPR cap drastically cuts GPU fill-rate on high-DPI phones/tablets & Windows laptops while staying crisp
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobileOrTablet ? 1.05 : 1.25),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const skyHorizonColor = new THREE.Color('#a6cdf2');
    const fogNear = 68;
    const fogFar = 225;
    scene.background = skyHorizonColor;
    scene.fog = new THREE.Fog(skyHorizonColor, fogNear, fogFar);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.25, 420);
    camera.position.set(11, 10, 12);

    // Panel-free outdoor sky-to-grass gradient environment: keeps metals reflective without white softbox glare blobs
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 4;
    envCanvas.height = 64;
    const envCtx = envCanvas.getContext('2d');
    if (envCtx) {
      const grad = envCtx.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0.0, '#6ba0e2');
      grad.addColorStop(0.42, '#a2c9f2');
      grad.addColorStop(0.54, '#d8e8fa');
      grad.addColorStop(1.0, '#5f7354');
      envCtx.fillStyle = grad;
      envCtx.fillRect(0, 0, 4, 64);
    }
    const envSkyTex = new THREE.CanvasTexture(envCanvas);
    envSkyTex.colorSpace = THREE.SRGBColorSpace;
    const envScene = new THREE.Scene();
    const envGeo = new THREE.SphereGeometry(10, 12, 8);
    const envMat = new THREE.MeshBasicMaterial({ map: envSkyTex, side: THREE.BackSide });
    envScene.add(new THREE.Mesh(envGeo, envMat));
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(envScene, 0.08).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.34;
    pmremGenerator.dispose();
    envGeo.dispose();
    envMat.dispose();
    envSkyTex.dispose();

    const hemiLight = new THREE.HemisphereLight('#d4e8ff', '#6c7c63', 0.70);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff0d2', 1.06);
    // Warm afternoon sun elevation (~30°) so the sun disc, Mie glow & ocean reflection shimmer naturally in view
    keyLight.position.set(26, 19, 22);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 90;
    const d = 32;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#a4c6f2', 0.32);
    rimLight.position.set(-20, 14, -20);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 68;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI - 0.01;
    controls.target.set(0, 1.5, 0);
    controls.update();

    // Camera physics: swept-sphere collision against placed solid blocks & ground floor.
    const CAM_RADIUS = 0.32;
    const CAM_MIN_Y = 0.32;
    const NON_SOLID_CAM_SHAPES = new Set([
      'cross',
      'torch',
      'redstone_wire',
      'rail',
      'button',
      'pressure_plate',
      'carpet',
      'candle',
      'ladder',
      'sign',
      'hanging_sign',
      'banner',
      'vine',
      'flower_pot',
    ]);
    const NON_SOLID_CAM_IDS = new Set([
      'minecraft:water',
      'minecraft:flowing_water',
      'minecraft:lava',
      'minecraft:flowing_lava',
      'minecraft:fire',
      'minecraft:soul_fire',
      'minecraft:air',
      'minecraft:cave_air',
      'minecraft:void_air',
      'minecraft:light_block',
      'minecraft:structure_void',
    ]);
    type CamBox = [number, number, number, number, number, number];
    const rotateLocalRectByFacing = (
      xMin: number,
      xMax: number,
      zMin: number,
      zMax: number,
      facing: BlockFacing,
      bx: number,
      yMin: number,
      yMax: number,
      bz: number,
    ): CamBox => {
      if (facing === 'east') {
        return [bx - zMax, yMin, bz + xMin, bx - zMin, yMax, bz + xMax];
      }
      if (facing === 'west') {
        return [bx + zMin, yMin, bz - xMax, bx + zMax, yMax, bz - xMin];
      }
      if (facing === 'south') {
        return [bx - xMax, yMin, bz - zMax, bx - xMin, yMax, bz - zMin];
      }
      return [bx + xMin, yMin, bz + zMin, bx + xMax, yMax, bz + zMax];
    };
    const getSolidCamBox = (rawId: string, bx: number, by: number, bz: number): CamBox | null => {
      const sp = parseBlockSpec(rawId);
      if (NON_SOLID_CAM_IDS.has(sp.baseId)) return null;
      const def = BLOCK_MAP.get(sp.baseId);
      const shape = def?.shape ?? 'cube';
      if (NON_SOLID_CAM_SHAPES.has(shape)) return null;
      if (shape === 'door') {
        if (sp.open) {
          return rotateLocalRectByFacing(-0.5, -0.32, -0.5, 0.5, sp.facing, bx, by, by + 2, bz);
        }
        return rotateLocalRectByFacing(-0.5, 0.5, 0.32, 0.5, sp.facing, bx, by, by + 2, bz);
      }
      if (shape === 'trapdoor') {
        if (sp.open) {
          return rotateLocalRectByFacing(-0.5, 0.5, 0.3125, 0.5, sp.facing, bx, by, by + 1, bz);
        }
        return sp.half === 'top'
          ? [bx - 0.5, by + 0.8125, bz - 0.5, bx + 0.5, by + 1, bz + 0.5]
          : [bx - 0.5, by, bz - 0.5, bx + 0.5, by + 0.1875, bz + 0.5];
      }
      if (shape === 'slab') {
        if (sp.half === 'top') return [bx - 0.5, by + 0.5, bz - 0.5, bx + 0.5, by + 1, bz + 0.5];
        if (sp.half === 'bottom') return [bx - 0.5, by, bz - 0.5, bx + 0.5, by + 0.5, bz + 0.5];
      }
      if (shape === 'chest') return [bx - 0.5, by, bz - 0.5, bx + 0.5, by + 0.875, bz + 0.5];
      if (shape === 'bed') return [bx - 0.5, by, bz - 0.5, bx + 0.5, by + 0.5625, bz + 0.5];
      return [bx - 0.5, by, bz - 0.5, bx + 0.5, by + 1, bz + 0.5];
    };
    const collectExpandedBoxes = (
      blocks: Record<string, string>,
      minX: number,
      minY: number,
      minZ: number,
      maxX: number,
      maxY: number,
      maxZ: number,
      pad: number,
    ): CamBox[] => {
      const boxes: CamBox[] = [];
      const x0 = Math.floor(minX - pad - 0.5);
      const x1 = Math.ceil(maxX + pad + 0.5);
      const y0 = Math.max(0, Math.floor(minY - pad - 2));
      const y1 = Math.ceil(maxY + pad + 0.5);
      const z0 = Math.floor(minZ - pad - 0.5);
      const z1 = Math.ceil(maxZ + pad + 0.5);
      const vol = (x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1);
      if (vol <= 512) {
        for (let ix = x0; ix <= x1; ix++) {
          for (let iy = y0; iy <= y1; iy++) {
            for (let iz = z0; iz <= z1; iz++) {
              const rawId = blocks[`${ix},${iy},${iz}`];
              if (!rawId) continue;
              const b = getSolidCamBox(rawId, ix, iy, iz);
              if (!b) continue;
              boxes.push([b[0] - pad, b[1] - pad, b[2] - pad, b[3] + pad, b[4] + pad, b[5] + pad]);
            }
          }
        }
      } else {
        for (const [k, rawId] of Object.entries(blocks)) {
          const [ix, iy, iz] = parseBlockKey(k);
          if (ix < x0 || ix > x1 || iy < y0 || iy > y1 || iz < z0 || iz > z1) continue;
          const b = getSolidCamBox(rawId, ix, iy, iz);
          if (!b) continue;
          boxes.push([b[0] - pad, b[1] - pad, b[2] - pad, b[3] + pad, b[4] + pad, b[5] + pad]);
        }
      }
      return boxes;
    };
    const pushOutOfBlocks = (pos: THREE.Vector3, blocks: Record<string, string>) => {
      if (pos.y < CAM_MIN_Y) pos.y = CAM_MIN_Y;
      for (let iter = 0; iter < 4; iter++) {
        const boxes = collectExpandedBoxes(blocks, pos.x, pos.y, pos.z, pos.x, pos.y, pos.z, CAM_RADIUS);
        let moved = false;
        let bestPen = Infinity;
        let bestAxis = 0;
        let bestTarget = 0;
        for (const b of boxes) {
          if (
            pos.x > b[0] && pos.x < b[3] &&
            pos.y > b[1] && pos.y < b[4] &&
            pos.z > b[2] && pos.z < b[5]
          ) {
            const dxMin = pos.x - b[0];
            const dxMax = b[3] - pos.x;
            const dyMin = pos.y - b[1];
            const dyMax = b[4] - pos.y;
            const dzMin = pos.z - b[2];
            const dzMax = b[5] - pos.z;
            const candidates: Array<[number, number, number]> = [
              [dxMin, 0, b[0] - 0.001],
              [dxMax, 0, b[3] + 0.001],
              [dyMax, 1, b[4] + 0.001],
              [dzMin, 2, b[2] - 0.001],
              [dzMax, 2, b[5] + 0.001],
            ];
            if (b[1] >= CAM_MIN_Y) candidates.push([dyMin, 1, b[1] - 0.001]);
            for (const [pen, axis, target] of candidates) {
              if (pen < bestPen) {
                bestPen = pen;
                bestAxis = axis;
                bestTarget = target;
                moved = true;
              }
            }
          }
        }
        if (!moved) break;
        if (bestAxis === 0) pos.x = bestTarget;
        else if (bestAxis === 1) pos.y = Math.max(CAM_MIN_Y, bestTarget);
        else pos.z = bestTarget;
      }
      if (pos.y < CAM_MIN_Y) pos.y = CAM_MIN_Y;
    };
    const sweepBoxRay = (
      ox: number, oy: number, oz: number,
      dx: number, dy: number, dz: number,
      b: CamBox,
    ): { t: number; nx: number; ny: number; nz: number } | null => {
      let tMin = 0;
      let tMax = 1;
      let nx = 0;
      let ny = 0;
      let nz = 0;
      const checkAxis = (o: number, d: number, mn: number, mx: number, axis: 0 | 1 | 2): boolean => {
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
          nx = axis === 0 ? sign : 0;
          ny = axis === 1 ? sign : 0;
          nz = axis === 2 ? sign : 0;
        }
        if (t2 < tMax) tMax = t2;
        return tMin <= tMax;
      };
      if (!checkAxis(ox, dx, b[0], b[3], 0)) return null;
      if (!checkAxis(oy, dy, b[1], b[4], 1)) return null;
      if (!checkAxis(oz, dz, b[2], b[5], 2)) return null;
      if (tMin < 0 || tMin > 1 || (nx === 0 && ny === 0 && nz === 0)) return null;
      return { t: tMin, nx, ny, nz };
    };
    const resolveCameraCollision = (prevPos: THREE.Vector3, curPos: THREE.Vector3, blocks: Record<string, string>) => {
      if (curPos.y < CAM_MIN_Y) curPos.y = CAM_MIN_Y;
      const rem = new THREE.Vector3().subVectors(curPos, prevPos);
      if (rem.lengthSq() < 1e-9) {
        pushOutOfBlocks(curPos, blocks);
        return;
      }
      const pos = prevPos.clone();
      pushOutOfBlocks(pos, blocks);
      // After push-out, recompute remaining delta toward desired curPos.
      rem.subVectors(curPos, pos);
      const boxes = collectExpandedBoxes(
        blocks,
        Math.min(pos.x, curPos.x), Math.min(pos.y, curPos.y), Math.min(pos.z, curPos.z),
        Math.max(pos.x, curPos.x), Math.max(pos.y, curPos.y), Math.max(pos.z, curPos.z),
        CAM_RADIUS,
      );
      if (boxes.length === 0) {
        if (curPos.y < CAM_MIN_Y) curPos.y = CAM_MIN_Y;
        return;
      }
      for (let iter = 0; iter < 3; iter++) {
        if (rem.lengthSq() < 1e-8) break;
        let bestT = 2;
        let hitNx = 0;
        let hitNy = 0;
        let hitNz = 0;
        for (const b of boxes) {
          const hit = sweepBoxRay(pos.x, pos.y, pos.z, rem.x, rem.y, rem.z, b);
          if (hit && hit.t < bestT) {
            bestT = hit.t;
            hitNx = hit.nx;
            hitNy = hit.ny;
            hitNz = hit.nz;
          }
        }
        if (bestT > 1) {
          pos.add(rem);
          break;
        }
        const safeT = Math.max(0, bestT - 0.002);
        pos.addScaledVector(rem, safeT);
        pos.x += hitNx * 0.001;
        pos.y += hitNy * 0.001;
        pos.z += hitNz * 0.001;
        const left = 1 - safeT;
        rem.multiplyScalar(left);
        const dot = rem.x * hitNx + rem.y * hitNy + rem.z * hitNz;
        if (dot < 0) {
          rem.x -= hitNx * dot;
          rem.y -= hitNy * dot;
          rem.z -= hitNz * dot;
        }
      }
      pushOutOfBlocks(pos, blocks);
      curPos.copy(pos);
    };
    const prevCamPos = camera.position.clone();

    const groundSize = GRID_HALF * 2;
    const sunDirNorm = keyLight.position.clone().normalize();
    const mcEnv = createMinecraftEnvironment(GRID_HALF, maxAniso, sunDirNorm, {
      horizonColor: skyHorizonColor,
      fogNear,
      fogFar,
      isMobile: isMobileOrTablet,
    });
    const groundPlate = mcEnv.groundPlate;
    scene.add(mcEnv.group);

    const envStartTime = performance.now();
    const baseExposure = 0.94;
    const isSunOccludedFrom = (ox: number, oy: number, oz: number, curBlocks: Record<string, string>): boolean => {
      for (let step = 1; step <= 18; step++) {
        const dist = step * 0.85;
        const wx = Math.round(ox + sunDirNorm.x * dist);
        const wy = Math.round(oy + sunDirNorm.y * dist - 0.5);
        const wz = Math.round(oz + sunDirNorm.z * dist);
        if (wy > MAX_HEIGHT) return false;
        if (wy < 0) continue;
        const rawId = curBlocks[`${wx},${wy},${wz}`];
        if (!rawId) continue;
        const sp = parseBlockSpec(rawId);
        if (NON_SOLID_CAM_IDS.has(sp.baseId)) continue;
        const shape = BLOCK_MAP.get(sp.baseId)?.shape ?? 'cube';
        if (
          NON_SOLID_CAM_SHAPES.has(shape) ||
          shape === 'pane' ||
          shape === 'fence' ||
          shape === 'fence_gate'
        ) {
          continue;
        }
        if ((shape === 'door' || shape === 'trapdoor') && sp.open) continue;
        if (sp.baseId.includes('glass') || sp.baseId.includes('leaves')) continue;
        return true;
      }
      return false;
    };
    const updateDynamicAtmosphere = (nowMs: number) => {
      const elapsedSec = (nowMs - envStartTime) * 0.001;
      const occluded = isSunOccludedFrom(
        camera.position.x,
        camera.position.y,
        camera.position.z,
        propsRef.current.blocks,
      );
      const flare = mcEnv.update(elapsedSec, camera, occluded);
      // Subtle dynamic lighting warmth/adaptation when glancing toward the sunlit horizon
      renderer.toneMappingExposure = baseExposure + flare * 0.045;
    };

    // Crisp tiled 1x1 black grid (avoids WebGL's 1px GridHelper disappearing at distance)
    const createGridTileTexture = (
      repeatCount: number,
      lineWidth: number,
      color: string,
    ): THREE.CanvasTexture => {
      const size = 128;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, size, size);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.strokeRect(0, 0, size, size);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatCount, repeatCount);
      tex.anisotropy = maxAniso;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    };

    const gridGroup = new THREE.Group();
    gridGroup.position.set(-0.5, 0.02, -0.5);
    gridGroup.renderOrder = 2;

    const minorGridTex = createGridTileTexture(
      groundSize,
      5,
      'rgba(0, 0, 0, 0.85)',
    );
    const minorGridGeo = new THREE.PlaneGeometry(groundSize, groundSize);
    minorGridGeo.rotateX(-Math.PI / 2);
    const minorGridMat = new THREE.MeshBasicMaterial({
      map: minorGridTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const gridMaskSize = GRID_HALF * 2;
    const gridMaskData = new Uint8Array(gridMaskSize * gridMaskSize * 4);
    gridMaskData.fill(255);
    const gridMaskTex = new THREE.DataTexture(gridMaskData, gridMaskSize, gridMaskSize, THREE.RGBAFormat);
    gridMaskTex.minFilter = THREE.NearestFilter;
    gridMaskTex.magFilter = THREE.NearestFilter;
    gridMaskTex.generateMipmaps = false;
    gridMaskTex.flipY = false;
    gridMaskTex.needsUpdate = true;

    const minorGridMesh = new THREE.Mesh(minorGridGeo, minorGridMat);
    minorGridMesh.renderOrder = 2;
    gridGroup.add(minorGridMesh);

    const lockedFloorSet = new Set<string>();
    function syncGridMask() {
      const isImported = Boolean(propsRef.current.importedFloorMode);
      const curLocked = propsRef.current.lockedFloorKeys;
      lockedFloorSet.clear();
      for (let i = 0; i < curLocked.length; i++) {
        lockedFloorSet.add(curLocked[i]);
      }
      if (!isImported) {
        if (minorGridMat.alphaMap !== null) {
          minorGridMat.alphaMap = null;
          minorGridMat.needsUpdate = true;
          requestRender();
        }
        return;
      }
      const curBlocks = propsRef.current.blocks;
      for (let z = -GRID_HALF; z < GRID_HALF; z++) {
        const row = GRID_HALF - 1 - z;
        for (let x = -GRID_HALF; x < GRID_HALF; x++) {
          const col = x + GRID_HALF;
          const idx = (row * gridMaskSize + col) * 4;
          const key = `${x},0,${z}`;
          const showCell = lockedFloorSet.has(key) || !(key in curBlocks);
          const v = showCell ? 255 : 0;
          gridMaskData[idx] = v;
          gridMaskData[idx + 1] = v;
          gridMaskData[idx + 2] = v;
          gridMaskData[idx + 3] = 255;
        }
      }
      gridMaskTex.needsUpdate = true;
      if (minorGridMat.alphaMap !== gridMaskTex) {
        minorGridMat.alphaMap = gridMaskTex;
        minorGridMat.needsUpdate = true;
      }
      requestRender();
    }

    gridGroup.visible = propsRef.current.showGrid;
    scene.add(gridGroup);
    syncGridMask();

    const originXGeo = new THREE.BoxGeometry(1.1, 0.02, 0.08);
    const originX = new THREE.Mesh(originXGeo, new THREE.MeshBasicMaterial({ color: '#ef4444' }));
    originX.position.set(0.05, 0.022, -0.5);
    scene.add(originX);

    const originZGeo = new THREE.BoxGeometry(0.08, 0.02, 1.1);
    const originZ = new THREE.Mesh(originZGeo, new THREE.MeshBasicMaterial({ color: '#2563eb' }));
    originZ.position.set(-0.5, 0.022, 0.05);
    scene.add(originZ);

    const blocksGroup = new THREE.Group();
    scene.add(blocksGroup);
    const instancedGroup = new THREE.Group();
    scene.add(instancedGroup);
    const instancedMeshes: THREE.InstancedMesh[] = [];
    const objectByKey = new Map<string, THREE.Object3D>();
    const raycastTargets: THREE.Object3D[] = [];
    const opaqueIdCache = new Map<string, boolean>();
    const _instMatrix = new THREE.Matrix4();
    const _instPos = new THREE.Vector3();
    const _instOne = new THREE.Vector3(1, 1, 1);
    const _instWorldMat = new THREE.Matrix4();
    const _instNormalMat = new THREE.Matrix3();

    function isOpaqueCubeCached(rawId: string | undefined): boolean {
      if (!rawId) return false;
      let cached = opaqueIdCache.get(rawId);
      if (cached === undefined) {
        cached = isOpaqueFullCubeId(rawId);
        opaqueIdCache.set(rawId, cached);
      }
      return cached;
    }

    function isCubeOccluded(targetBlocks: Record<string, string>, x: number, y: number, z: number): boolean {
      if (!isOpaqueCubeCached(targetBlocks[`${x + 1},${y},${z}`])) return false;
      if (!isOpaqueCubeCached(targetBlocks[`${x - 1},${y},${z}`])) return false;
      if (!isOpaqueCubeCached(targetBlocks[`${x},${y + 1},${z}`])) return false;
      if (y > 0 && !isOpaqueCubeCached(targetBlocks[`${x},${y - 1},${z}`])) return false;
      if (!isOpaqueCubeCached(targetBlocks[`${x},${y},${z + 1}`])) return false;
      if (!isOpaqueCubeCached(targetBlocks[`${x},${y},${z - 1}`])) return false;
      return true;
    }

    function getHitBlockInfo(hit: THREE.Intersection): {
      x: number;
      y: number;
      z: number;
      blockKey: string;
      isTall?: boolean;
    } | null {
      const ud = hit.object.userData as {
        isInstancedBatch?: boolean;
        instanceKeys?: string[];
        x?: number;
        y?: number;
        z?: number;
        blockKey?: string;
        isTall?: boolean;
      };
      if (ud.isInstancedBatch) {
        if (hit.instanceId === undefined || !ud.instanceKeys) return null;
        const blockKey = ud.instanceKeys[hit.instanceId];
        if (!blockKey) return null;
        const [x, y, z] = parseBlockKey(blockKey);
        return { x, y, z, blockKey, isTall: false };
      }
      if (!ud.blockKey) return null;
      return {
        x: ud.x ?? 0,
        y: ud.y ?? 0,
        z: ud.z ?? 0,
        blockKey: ud.blockKey,
        isTall: ud.isTall,
      };
    }

    function getHitWorldNormal(hit: THREE.Intersection, out: THREE.Vector3): THREE.Vector3 {
      if (!hit.face) return out.set(0, 1, 0);
      const ud = hit.object.userData as { isInstancedBatch?: boolean };
      if (ud.isInstancedBatch && hit.instanceId !== undefined && hit.object instanceof THREE.InstancedMesh) {
        hit.object.getMatrixAt(hit.instanceId, _instMatrix);
        _instWorldMat.multiplyMatrices(hit.object.matrixWorld, _instMatrix);
        _instNormalMat.getNormalMatrix(_instWorldMat);
        return out.copy(hit.face.normal).applyMatrix3(_instNormalMat).normalize().round();
      }
      _normalMatrix.getNormalMatrix(hit.object.matrixWorld);
      return out.copy(hit.face.normal).applyMatrix3(_normalMatrix).normalize().round();
    }

    function clearInstancedCubes() {
      for (const inst of instancedMeshes) {
        instancedGroup.remove(inst);
        inst.dispose();
      }
      instancedMeshes.length = 0;
    }

    function rebuildInstancedCubes(targetBlocks: Record<string, string>) {
      clearInstancedCubes();
      const groups = new Map<string, Array<{ key: string; x: number; y: number; z: number }>>();
      for (const key in targetBlocks) {
        const rawId = targetBlocks[key];
        if (!isOpaqueCubeCached(rawId)) continue;
        const [x, y, z] = parseBlockKey(key);
        if (isCubeOccluded(targetBlocks, x, y, z)) continue;
        let bucket = groups.get(rawId);
        if (!bucket) {
          bucket = [];
          groups.set(rawId, bucket);
        }
        bucket.push({ key, x, y, z });
      }
      for (const [rawId, list] of groups.entries()) {
        const info = getInstancedCubeInfo(rawId, maxAniso);
        if (!info || list.length === 0) continue;
        const inst = new THREE.InstancedMesh(info.geometry, info.material, list.length);
        const instanceKeys: string[] = new Array(list.length);
        for (let i = 0; i < list.length; i++) {
          const entry = list[i];
          instanceKeys[i] = entry.key;
          _instPos.set(entry.x, entry.y + 0.5, entry.z);
          _instMatrix.compose(_instPos, info.quaternion, _instOne);
          inst.setMatrixAt(i, _instMatrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        inst.castShadow = !isSoftwareGl;
        inst.receiveShadow = !isSoftwareGl;
        inst.frustumCulled = true;
        inst.computeBoundingSphere();
        inst.userData = {
          isInstancedBatch: true,
          isProxy: true,
          instanceKeys,
        };
        instancedGroup.add(inst);
        instancedMeshes.push(inst);
      }
      instancedGroup.updateMatrixWorld(true);
    }

    function rebuildRaycastList() {
      raycastTargets.length = 0;
      for (const inst of instancedMeshes) {
        raycastTargets.push(inst);
      }
      for (const obj of objectByKey.values()) {
        if (obj.userData.isProxy) {
          raycastTargets.push(obj);
        } else {
          for (const child of obj.children) {
            if (child.userData.isProxy) raycastTargets.push(child);
          }
        }
      }
      raycastTargets.push(groundPlate);
    }

    const selectionGroup = new THREE.Group();
    scene.add(selectionGroup);
    const selectEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04));
    const selectLineMat = new THREE.LineBasicMaterial({ color: '#f59e0b' });

    const dragSelectGroup = new THREE.Group();
    dragSelectGroup.visible = false;
    scene.add(dragSelectGroup);
    const dragBoxFillGeo = new THREE.BoxGeometry(1, 1, 1);
    const dragBoxFillMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const dragBoxFillMesh = new THREE.Mesh(dragBoxFillGeo, dragBoxFillMat);
    dragBoxFillMesh.renderOrder = 2;
    dragSelectGroup.add(dragBoxFillMesh);
    const dragBoxEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const dragBoxEdgesMat = new THREE.LineBasicMaterial({ color: '#f59e0b' });
    const dragBoxEdgesMesh = new THREE.LineSegments(dragBoxEdgesGeo, dragBoxEdgesMat);
    dragBoxEdgesMesh.renderOrder = 3;
    dragSelectGroup.add(dragBoxEdgesMesh);
    const dragOutlinesGroup = new THREE.Group();
    dragSelectGroup.add(dragOutlinesGroup);

    const pasteGhostGroup = new THREE.Group();
    pasteGhostGroup.visible = false;
    scene.add(pasteGhostGroup);
    const ghostBoxGeo = new THREE.BoxGeometry(0.98, 0.98, 0.98);
    const ghostBoxMat = new THREE.MeshBasicMaterial({
      color: '#10b981',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const ghostEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01));
    const ghostEdgesMat = new THREE.LineBasicMaterial({ color: '#059669' });
    const ghostBoundsGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const ghostBoundsMat = new THREE.LineBasicMaterial({ color: '#10b981' });
    const ghostMatCache = new WeakMap<THREE.Material, THREE.Material>();
    const ghostClonedMats: THREE.Material[] = [];
    const _ghostTint = new THREE.Color('#34d399');
    const _ghostMatrix = new THREE.Matrix4();
    let ghostInstancedMesh: THREE.InstancedMesh | null = null;

    function getGhostMaterial(orig: THREE.Material): THREE.Material {
      const cached = ghostMatCache.get(orig);
      if (cached) return cached;
      const cloned = orig.clone();
      cloned.transparent = true;
      cloned.opacity = Math.min(orig.opacity ?? 1, 0.66);
      cloned.depthWrite = false;
      if ('color' in cloned && cloned.color instanceof THREE.Color) {
        cloned.color.lerp(_ghostTint, 0.34);
      }
      if ('emissive' in cloned && cloned.emissive instanceof THREE.Color) {
        cloned.emissive.set('#059669');
        if ('emissiveIntensity' in cloned && typeof cloned.emissiveIntensity === 'number') {
          cloned.emissiveIntensity = 0.25;
        }
      }
      ghostMatCache.set(orig, cloned);
      ghostClonedMats.push(cloned);
      return cloned;
    }

    function applyGhostStyle(obj: THREE.Object3D) {
      const toRemove: THREE.Object3D[] = [];
      obj.traverse((child) => {
        if (child.userData.isProxy) {
          toRemove.push(child);
          return;
        }
        if (child instanceof THREE.Mesh) {
          child.castShadow = false;
          child.receiveShadow = false;
          child.renderOrder = 2;
          if (Array.isArray(child.material)) {
            child.material = child.material.map((m) => getGhostMaterial(m));
          } else if (child.material instanceof THREE.Material) {
            child.material = getGhostMaterial(child.material);
          }
        }
      });
      for (const rem of toRemove) {
        rem.parent?.remove(rem);
      }
    }

    // 1-block wireframe indicator cube + small directional front marker for rotatable blocks
    const indicatorGroup = new THREE.Group();
    indicatorGroup.visible = false;
    const indicatorEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03));
    const indicatorLineMat = new THREE.LineBasicMaterial({ color: '#0284c7' });
    const indicatorWire = new THREE.LineSegments(indicatorEdgesGeo, indicatorLineMat);
    const indicatorFillGeo = new THREE.BoxGeometry(1.005, 1.005, 1.005);
    const indicatorFillMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const indicatorFill = new THREE.Mesh(indicatorFillGeo, indicatorFillMat);

    const arrowGeo = new THREE.ConeGeometry(0.14, 0.28, 4);
    arrowGeo.rotateX(-Math.PI / 2);
    const arrowMat = new THREE.MeshBasicMaterial({ color: '#0284c7' });
    const facingArrow = new THREE.Mesh(arrowGeo, arrowMat);
    facingArrow.position.set(0, -0.35, -0.38);

    // Translucent miniature stair orientation preview inside indicator cube
    const stairPreviewGroup = new THREE.Group();
    stairPreviewGroup.visible = false;
    const stairPrevMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const stairPrevSlabGeo = new THREE.BoxGeometry(0.96, 0.48, 0.96);
    const stairPrevStepGeo = new THREE.BoxGeometry(0.96, 0.48, 0.48);
    const stairPrevSlab = new THREE.Mesh(stairPrevSlabGeo, stairPrevMat);
    const stairPrevStep = new THREE.Mesh(stairPrevStepGeo, stairPrevMat);
    stairPreviewGroup.add(stairPrevSlab, stairPrevStep);

    // Translucent 2-block bed head cell preview inside indicatorGroup
    const bedHeadPreviewGroup = new THREE.Group();
    bedHeadPreviewGroup.visible = false;
    const bedHeadWire = new THREE.LineSegments(indicatorEdgesGeo, indicatorLineMat);
    const bedHeadFill = new THREE.Mesh(indicatorFillGeo, indicatorFillMat);
    const bedHeadPillowGeo = new THREE.BoxGeometry(0.84, 0.14, 0.30);
    const bedHeadPillowMat = new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const bedHeadPillow = new THREE.Mesh(bedHeadPillowGeo, bedHeadPillowMat);
    bedHeadPillow.position.set(0, -0.1, -0.26);
    bedHeadPreviewGroup.add(bedHeadWire, bedHeadFill, bedHeadPillow);

    const attachFaceGeo = new THREE.PlaneGeometry(0.96, 0.96);
    const attachFaceMat = new THREE.MeshBasicMaterial({
      color: '#0ea5e9',
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const attachFace = new THREE.Mesh(attachFaceGeo, attachFaceMat);
    attachFace.visible = false;

    indicatorGroup.add(indicatorWire, indicatorFill, attachFace, facingArrow, stairPreviewGroup, bedHeadPreviewGroup);
    scene.add(indicatorGroup);

    const dropGuideGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -1, 0),
    ]);
    const dropGuideMat = new THREE.LineBasicMaterial({
      color: '#0284c7',
      transparent: true,
      opacity: 0.55,
    });
    const dropGuide = new THREE.Line(dropGuideGeo, dropGuideMat);
    dropGuide.visible = false;
    scene.add(dropGuide);

    // Subtle Minecraft-style dark wireframe highlight for interactive blocks in Preview mode
    const previewOutlineUnitGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02));
    const previewOutlineTallGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 2.02, 1.02));
    const previewOutlineMat = new THREE.LineBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.78 });
    const previewOutlineUnit = new THREE.LineSegments(previewOutlineUnitGeo, previewOutlineMat);
    previewOutlineUnit.visible = false;
    const previewOutlineTall = new THREE.LineSegments(previewOutlineTallGeo, previewOutlineMat);
    previewOutlineTall.visible = false;
    scene.add(previewOutlineUnit, previewOutlineTall);

    // First-person Minecraft right arm rendered on an independent depth-cleared overlay pass
    const handController = createFirstPersonHand(width / height);

    let frameRafId = 0;
    let frameTimeoutId = 0;
    let previewRafId = 0;
    let previewTimeoutId = 0;
    let previewActive = false;
    let renderBusy = false;
    let renderDirty = false;
    let camTransition: { targetPos: THREE.Vector3; targetLook: THREE.Vector3 } | null = null;
    let lastTime = performance.now();

    const savedEditorCamPos = new THREE.Vector3();
    const savedEditorTarget = new THREE.Vector3();
    const savedEditorFov = camera.fov;
    const savedEditorNear = camera.near;
    const savedEditorFar = camera.far;

    const PLAYER_RADIUS = 0.3;
    const PLAYER_HEIGHT_STAND = 1.8;
    const PLAYER_HEIGHT_SNEAK = 1.5;
    const PLAYER_EYE_STAND = 1.62;
    const PLAYER_EYE_SNEAK = 1.27;
    const PLAYER_WALK_SPEED = 4.32;
    const PLAYER_SPRINT_SPEED = 5.65;
    const PLAYER_SNEAK_SPEED = 1.5;
    const PLAYER_GRAVITY = 28.0;
    const PLAYER_JUMP_VEL = 8.6;
    const PLAYER_STEP_HEIGHT = 0.56;
    const INTERACT_REACH = 5.0;

    const playerState = {
      x: 0,
      y: 0,
      z: 6,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: -0.06,
      onGround: true,
      eyeHeight: PLAYER_EYE_STAND,
      bobPhase: 0,
      bobAmp: 0,
    };
    const pressedKeys = new Set<string>();
    let previewTargetKey: string | null = null;
    let previewPromptText = '';
    let previewLastTime = performance.now();
    let autoJumpCooldown = 0;
    const centerNdc = new THREE.Vector2(0, 0);
    const previewRaycaster = new THREE.Raycaster();
    previewRaycaster.far = INTERACT_REACH;

    const isInteractableBlockId = (rawId: string | undefined): boolean => {
      if (!rawId) return false;
      return isDoorBlockId(rawId) || isTrapdoorBlockId(rawId) || isChestBlockId(rawId);
    };

    const getInteractPromptLabel = (rawId: string): string => {
      const spec = parseBlockSpec(rawId);
      if (isDoorBlockId(rawId)) return spec.open ? 'Close Door' : 'Open Door';
      if (isTrapdoorBlockId(rawId)) return spec.open ? 'Close Trapdoor' : 'Open Trapdoor';
      if (isChestBlockId(rawId)) return 'Open Chest';
      return '';
    };

    const isAabbBlocked = (
      x: number,
      y: number,
      z: number,
      radius: number,
      height: number,
      curBlocks: Record<string, string>,
    ): boolean => {
      const boxes = collectExpandedBoxes(
        curBlocks,
        x - radius,
        y,
        z - radius,
        x + radius,
        y + height,
        z + radius,
        0,
      );
      const minX = x - radius;
      const maxX = x + radius;
      const minY = y + 0.001;
      const maxY = y + height;
      const minZ = z - radius;
      const maxZ = z + radius;
      for (const b of boxes) {
        if (maxX > b[0] && minX < b[3] && maxY > b[1] && minY < b[4] && maxZ > b[2] && minZ < b[5]) {
          return true;
        }
      }
      return false;
    };

    const findFloorAt = (x: number, z: number, curBlocks: Record<string, string>): number => {
      let bestY = 0;
      const ix = Math.round(x);
      const iz = Math.round(z);
      for (let iy = 0; iy <= MAX_HEIGHT; iy++) {
        const rawId = curBlocks[`${ix},${iy},${iz}`];
        if (!rawId) continue;
        const b = getSolidCamBox(rawId, ix, iy, iz);
        if (!b) continue;
        if (x + 0.3 > b[0] && x - 0.3 < b[3] && z + 0.3 > b[2] && z - 0.3 < b[5]) {
          if (b[4] > bestY && b[4] <= 2.5) bestY = b[4];
        }
      }
      return bestY;
    };

    const computePlayerSpawn = (curBlocks: Record<string, string>) => {
      const entries = Object.entries(curBlocks);
      if (entries.length === 0) {
        return { x: 0, y: 0, z: 6, yaw: 0, pitch: -0.06 };
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const [k, rawId] of entries) {
        const [bx, by, bz] = parseBlockKey(k);
        minX = Math.min(minX, bx);
        maxX = Math.max(maxX, bx);
        minY = Math.min(minY, by);
        maxY = Math.max(maxY, isDoorBlockId(rawId) ? by + 1 : by);
        minZ = Math.min(minZ, bz);
        maxZ = Math.max(maxZ, bz);
      }
      const cx = (minX + maxX) * 0.5;
      const cz = (minZ + maxZ) * 0.5;
      const lookY = THREE.MathUtils.clamp((minY + maxY) * 0.5 + 0.5, 1.35, Math.max(1.5, maxY + 0.5));
      const span = Math.max(maxX - minX, maxZ - minZ);
      const baseDist = Math.max(4, Math.min(9, Math.round(span * 0.35) + 4));

      const candidates: Array<[number, number]> = [];
      const distSteps = [baseDist, baseDist + 2, baseDist + 4, 3, 2];
      const latSteps = [0, 2, -2, 4, -4];
      for (const dStep of distSteps) {
        for (const lat of latSteps) {
          candidates.push([cx + lat, maxZ + dStep]); // primary front (+Z)
        }
      }
      for (const dStep of distSteps) {
        candidates.push([cx, minZ - dStep]); // back (-Z)
        candidates.push([maxX + dStep, cz]); // right (+X)
        candidates.push([minX - dStep, cz]); // left (-X)
      }

      const boundMin = -GRID_HALF + 1;
      const boundMax = GRID_HALF - 2;
      let spawnX = THREE.MathUtils.clamp(cx, boundMin, boundMax);
      let spawnZ = THREE.MathUtils.clamp(maxZ + baseDist, boundMin, boundMax);
      let spawnY = 0;
      let found = false;

      for (const [rx, rz] of candidates) {
        if (rx < boundMin || rx > boundMax || rz < boundMin || rz > boundMax) continue;
        const floorY = findFloorAt(rx, rz, curBlocks);
        if (!isAabbBlocked(rx, floorY, rz, PLAYER_RADIUS + 0.08, PLAYER_HEIGHT_STAND + 0.1, curBlocks)) {
          spawnX = rx;
          spawnY = floorY;
          spawnZ = rz;
          found = true;
          break;
        }
      }

      if (!found) {
        // Guaranteed safe elevated fallback above the build
        spawnX = THREE.MathUtils.clamp(cx, boundMin, boundMax);
        spawnZ = THREE.MathUtils.clamp(maxZ + 2, boundMin, boundMax);
        spawnY = maxY + 1.05;
      }

      const dx = cx - spawnX;
      const dy = lookY - (spawnY + PLAYER_EYE_STAND);
      const dz = cz - spawnZ;
      const yaw = Math.atan2(-dx, -dz);
      const pitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.2, 1.2);
      return { x: spawnX, y: spawnY, z: spawnZ, yaw, pitch };
    };

    const updatePreviewRaycast = () => {
      if (!previewActive) return;
      const curBlocks = propsRef.current.blocks;
      previewRaycaster.setFromCamera(centerNdc, camera);
      const hits = previewRaycaster.intersectObjects(raycastTargets, false);
      const hit = hits.find((h) => h.object !== groundPlate);
      let nextKey: string | null = null;
      let nextPrompt = '';

      if (hit) {
        const info = getHitBlockInfo(hit);
        if (info) {
          const rawId = curBlocks[info.blockKey];
          if (isInteractableBlockId(rawId) && rawId) {
            nextKey = info.blockKey;
            nextPrompt = getInteractPromptLabel(rawId);
          }
        }
      }

      previewTargetKey = nextKey;
      if (nextKey) {
        const [bx, by, bz] = parseBlockKey(nextKey);
        const rawId = curBlocks[nextKey];
        const isTall = Boolean(rawId && isDoorBlockId(rawId));
        if (isTall) {
          previewOutlineTall.position.set(bx, by + 1, bz);
          previewOutlineTall.visible = true;
          previewOutlineUnit.visible = false;
        } else {
          previewOutlineUnit.position.set(bx, by + 0.5, bz);
          previewOutlineUnit.visible = true;
          previewOutlineTall.visible = false;
        }
      } else {
        previewOutlineUnit.visible = false;
        previewOutlineTall.visible = false;
      }

      if (nextPrompt !== previewPromptText) {
        previewPromptText = nextPrompt;
        if (previewPromptRef.current) {
          previewPromptRef.current.textContent = nextPrompt;
          previewPromptRef.current.style.opacity = nextPrompt ? '1' : '0';
        }
        if (previewCrosshairRef.current) {
          previewCrosshairRef.current.dataset.interact = nextPrompt ? 'true' : 'false';
        }
      }
    };

    const triggerPreviewInteract = () => {
      if (!previewActive || propsRef.current.previewPaused) return;
      handController.triggerSwing();
      updatePreviewRaycast();
      if (!previewTargetKey) return;
      const rawId = propsRef.current.blocks[previewTargetKey];
      if (!isInteractableBlockId(rawId)) return;
      if (rawId && isChestBlockId(rawId)) {
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock?.();
        }
      }
      propsRef.current.onInteractBlock?.(previewTargetKey, null);
    };

    const moveAxisWithStep = (
      axis: 'x' | 'z',
      delta: number,
      curHeight: number,
      curBlocks: Record<string, string>,
      allowAutoJump: boolean,
    ) => {
      if (Math.abs(delta) < 1e-6) return;
      const origX = playerState.x;
      const origZ = playerState.z;
      const targetX = axis === 'x' ? origX + delta : origX;
      const targetZ = axis === 'z' ? origZ + delta : origZ;

      const boundMin = -GRID_HALF + 0.5;
      const boundMax = GRID_HALF - 1.5;
      const clampedX = THREE.MathUtils.clamp(targetX, boundMin, boundMax);
      const clampedZ = THREE.MathUtils.clamp(targetZ, boundMin, boundMax);

      if (!isAabbBlocked(clampedX, playerState.y, clampedZ, PLAYER_RADIUS, curHeight, curBlocks)) {
        playerState.x = clampedX;
        playerState.z = clampedZ;
        return;
      }

      // Smooth Minecraft slab/stair step-up when grounded + Auto-Jump for 1-block-higher ledges
      if (playerState.onGround) {
        const boxes = collectExpandedBoxes(
          curBlocks,
          clampedX - PLAYER_RADIUS,
          playerState.y,
          clampedZ - PLAYER_RADIUS,
          clampedX + PLAYER_RADIUS,
          playerState.y + 1.08,
          clampedZ + PLAYER_RADIUS,
          0,
        );
        let stepY = playerState.y;
        let ledgeY = playerState.y;
        for (const b of boxes) {
          if (
            clampedX + PLAYER_RADIUS > b[0] &&
            clampedX - PLAYER_RADIUS < b[3] &&
            clampedZ + PLAYER_RADIUS > b[2] &&
            clampedZ - PLAYER_RADIUS < b[5] &&
            b[4] > playerState.y
          ) {
            if (b[4] <= playerState.y + PLAYER_STEP_HEIGHT && b[4] > stepY) {
              stepY = b[4];
            }
            if (b[4] <= playerState.y + 1.06 && b[4] > ledgeY) {
              ledgeY = b[4];
            }
          }
        }
        if (
          stepY > playerState.y &&
          !isAabbBlocked(clampedX, stepY, clampedZ, PLAYER_RADIUS, curHeight, curBlocks)
        ) {
          playerState.x = clampedX;
          playerState.z = clampedZ;
          playerState.y = stepY;
          return;
        }
        // Minecraft Auto-Jump: automatically hop onto a 1-block ledge with open headroom
        if (
          allowAutoJump &&
          autoJumpCooldown <= 0 &&
          ledgeY > playerState.y + PLAYER_STEP_HEIGHT &&
          ledgeY <= playerState.y + 1.06 &&
          !isAabbBlocked(clampedX, ledgeY, clampedZ, PLAYER_RADIUS, curHeight, curBlocks) &&
          !isAabbBlocked(playerState.x, playerState.y + 0.9, playerState.z, PLAYER_RADIUS, curHeight - 0.1, curBlocks)
        ) {
          playerState.vy = PLAYER_JUMP_VEL;
          playerState.onGround = false;
          autoJumpCooldown = 0.18;
          return;
        }
      }

      if (axis === 'x') playerState.vx = 0;
      else playerState.vz = 0;
    };

    // Gently push the player out horizontally if a door/trapdoor swings into them
    const pushPlayerOutHorizontally = (curHeight: number, curBlocks: Record<string, string>) => {
      if (!isAabbBlocked(playerState.x, playerState.y, playerState.z, PLAYER_RADIUS, curHeight, curBlocks)) {
        return;
      }
      const boxes = collectExpandedBoxes(
        curBlocks,
        playerState.x - PLAYER_RADIUS,
        playerState.y,
        playerState.z - PLAYER_RADIUS,
        playerState.x + PLAYER_RADIUS,
        playerState.y + curHeight,
        playerState.z + PLAYER_RADIUS,
        0,
      );
      const boundMin = -GRID_HALF + 0.5;
      const boundMax = GRID_HALF - 1.5;
      for (let iter = 0; iter < 3; iter++) {
        let bestPen = Infinity;
        let bestAxis: 0 | 2 = 0;
        let bestTarget = playerState.x;
        let hit = false;
        for (const b of boxes) {
          const xMin = b[0] - PLAYER_RADIUS;
          const xMax = b[3] + PLAYER_RADIUS;
          const zMin = b[2] - PLAYER_RADIUS;
          const zMax = b[5] + PLAYER_RADIUS;
          if (
            playerState.x > xMin && playerState.x < xMax &&
            playerState.y + curHeight > b[1] && playerState.y < b[4] &&
            playerState.z > zMin && playerState.z < zMax
          ) {
            const cands: Array<[number, 0 | 2, number]> = [
              [playerState.x - xMin, 0, xMin - 0.002],
              [xMax - playerState.x, 0, xMax + 0.002],
              [playerState.z - zMin, 2, zMin - 0.002],
              [zMax - playerState.z, 2, zMax + 0.002],
            ];
            for (const [pen, axis, target] of cands) {
              if (pen < bestPen) {
                bestPen = pen;
                bestAxis = axis;
                bestTarget = target;
                hit = true;
              }
            }
          }
        }
        if (!hit) break;
        if (bestAxis === 0) playerState.x = THREE.MathUtils.clamp(bestTarget, boundMin, boundMax);
        else playerState.z = THREE.MathUtils.clamp(bestTarget, boundMin, boundMax);
      }
    };

    const previewTick = () => {
      if (!previewActive) return;
      const now = performance.now();
      const dt = Math.min((now - previewLastTime) / 1000, 0.05);
      previewLastTime = now;
      if (autoJumpCooldown > 0) autoJumpCooldown -= dt;

      const paused = Boolean(propsRef.current.previewPaused);
      const curBlocks = propsRef.current.blocks;

      const isSneaking = !paused && (pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight'));
      const isSprinting = !paused && !isSneaking && (pressedKeys.has('ControlLeft') || pressedKeys.has('ControlRight'));
      const curHeight = isSneaking ? PLAYER_HEIGHT_SNEAK : PLAYER_HEIGHT_STAND;
      const targetEye = isSneaking ? PLAYER_EYE_SNEAK : PLAYER_EYE_STAND;

      let moveFwd = 0;
      let moveRight = 0;
      if (!paused) {
        if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) moveFwd += 1;
        if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) moveFwd -= 1;
        if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) moveRight += 1;
        if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) moveRight -= 1;
        if (Math.abs(touchMoveRef.current.y) > 0.05 || Math.abs(touchMoveRef.current.x) > 0.05) {
          moveFwd += -touchMoveRef.current.y;
          moveRight += touchMoveRef.current.x;
        }
      }

      const inputLen = Math.hypot(moveFwd, moveRight);
      if (inputLen > 1) {
        moveFwd /= inputLen;
        moveRight /= inputLen;
      }

      const speed = isSneaking ? PLAYER_SNEAK_SPEED : isSprinting ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;
      const sinY = Math.sin(playerState.yaw);
      const cosY = Math.cos(playerState.yaw);
      const desiredVx = (-sinY * moveFwd + cosY * moveRight) * speed;
      const desiredVz = (-cosY * moveFwd - sinY * moveRight) * speed;

      const accel = playerState.onGround ? 14 : 5;
      playerState.vx = THREE.MathUtils.damp(playerState.vx, desiredVx, accel, dt);
      playerState.vz = THREE.MathUtils.damp(playerState.vz, desiredVz, accel, dt);

      const allowAutoJump = !isSneaking && inputLen > 0.1;
      pushPlayerOutHorizontally(curHeight, curBlocks);
      moveAxisWithStep('x', playerState.vx * dt, curHeight, curBlocks, allowAutoJump);
      moveAxisWithStep('z', playerState.vz * dt, curHeight, curBlocks, allowAutoJump);

      if (!paused && (pressedKeys.has('Space') || touchJumpRef.current) && playerState.onGround) {
        playerState.vy = PLAYER_JUMP_VEL;
        playerState.onGround = false;
      }

      playerState.vy -= PLAYER_GRAVITY * dt;
      const nextY = playerState.y + playerState.vy * dt;
      if (playerState.vy <= 0) {
        if (nextY <= 0) {
          playerState.y = 0;
          playerState.vy = 0;
          playerState.onGround = true;
        } else if (isAabbBlocked(playerState.x, nextY, playerState.z, PLAYER_RADIUS, curHeight, curBlocks)) {
          // Land flush on top of highest intersected block
          const boxes = collectExpandedBoxes(
            curBlocks,
            playerState.x - PLAYER_RADIUS,
            nextY,
            playerState.z - PLAYER_RADIUS,
            playerState.x + PLAYER_RADIUS,
            playerState.y + 0.05,
            playerState.z + PLAYER_RADIUS,
            0,
          );
          let landY = 0;
          for (const b of boxes) {
            if (
              playerState.x + PLAYER_RADIUS > b[0] &&
              playerState.x - PLAYER_RADIUS < b[3] &&
              playerState.z + PLAYER_RADIUS > b[2] &&
              playerState.z - PLAYER_RADIUS < b[5] &&
              b[4] <= playerState.y + 0.08 &&
              b[4] > landY
            ) {
              landY = b[4];
            }
          }
          playerState.y = landY;
          playerState.vy = 0;
          playerState.onGround = true;
        } else {
          playerState.y = nextY;
          playerState.onGround = false;
        }
      } else {
        // Rising — check ceiling hit
        if (isAabbBlocked(playerState.x, nextY, playerState.z, PLAYER_RADIUS, curHeight, curBlocks)) {
          playerState.vy = 0;
        } else {
          playerState.y = nextY;
        }
        playerState.onGround = false;
      }

      // Smooth sneak eye height & subtle Minecraft walking head bob
      playerState.eyeHeight = THREE.MathUtils.damp(playerState.eyeHeight, targetEye, 14, dt);
      const horizSpeed = Math.hypot(playerState.vx, playerState.vz);
      const speedRatio = horizSpeed / PLAYER_WALK_SPEED;
      const targetBob = playerState.onGround ? Math.min(1, speedRatio) * (isSneaking ? 0.45 : 1) : 0;
      playerState.bobAmp = THREE.MathUtils.damp(playerState.bobAmp, targetBob, 10, dt);
      if (playerState.onGround && speedRatio > 0.05) {
        playerState.bobPhase += dt * (isSneaking ? 5.2 : 9.4) * Math.min(1.3, speedRatio);
      }
      const bobY = Math.sin(playerState.bobPhase * 2) * 0.032 * playerState.bobAmp;

      camera.position.set(playerState.x, playerState.y + playerState.eyeHeight + bobY, playerState.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.set(playerState.pitch, playerState.yaw, 0);

      updatePreviewRaycast();
      handController.update(dt, speedRatio, playerState.onGround, isSneaking);
      updateDynamicAtmosphere(now);

      renderer.autoClear = true;
      renderer.render(scene, camera);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(handController.scene, handController.camera);
      renderer.autoClear = true;

      if (isSoftwareGl) {
        afterDraw(previewTick, true);
      } else {
        previewRafId = requestAnimationFrame(previewTick);
      }
    };

    const setPreviewMode = (active: boolean) => {
      if (active === previewActive) return;
      previewActive = active;
      pressedKeys.clear();
      touchMoveRef.current.x = 0;
      touchMoveRef.current.y = 0;
      touchJumpRef.current = false;

      if (active) {
        camTransition = null;
        cancelAnimationFrame(frameRafId);
        window.clearTimeout(frameTimeoutId);
        renderBusy = false;
        renderDirty = false;

        savedEditorCamPos.copy(camera.position);
        savedEditorTarget.copy(controls.target);
        controls.enabled = false;

        indicatorGroup.visible = false;
        dropGuide.visible = false;
        pasteGhostGroup.visible = false;
        selectionGroup.visible = false;
        dragSelectGroup.visible = false;
        if (dragSelectHudRef.current) dragSelectHudRef.current.style.display = 'none';
        cancelDragSelect();
        gridGroup.visible = false;

        const spawn = computePlayerSpawn(propsRef.current.blocks);
        playerState.x = spawn.x;
        playerState.y = spawn.y;
        playerState.z = spawn.z;
        playerState.vx = 0;
        playerState.vy = 0;
        playerState.vz = 0;
        playerState.yaw = spawn.yaw;
        playerState.pitch = spawn.pitch;
        playerState.onGround = true;
        playerState.eyeHeight = PLAYER_EYE_STAND;
        playerState.bobPhase = 0;
        playerState.bobAmp = 0;

        camera.fov = 70;
        camera.near = 0.05;
        camera.far = savedEditorFar;
        camera.updateProjectionMatrix();
        handController.resize(Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1));
        handController.resetEquip();

        previewLastTime = performance.now();
        previewTargetKey = null;
        previewPromptText = '';
        if (previewPromptRef.current) {
          previewPromptRef.current.textContent = '';
          previewPromptRef.current.style.opacity = '0';
        }
        if (previewCrosshairRef.current) {
          previewCrosshairRef.current.dataset.interact = 'false';
        }
        previewTick();
      } else {
        cancelAnimationFrame(previewRafId);
        window.clearTimeout(previewTimeoutId);
        previewOutlineUnit.visible = false;
        previewOutlineTall.visible = false;
        previewTargetKey = null;
        previewPromptText = '';
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock?.();
        }
        setPointerLocked(false);

        camera.fov = savedEditorFov;
        camera.near = savedEditorNear;
        camera.far = savedEditorFar;
        camera.rotation.order = 'XYZ';
        camera.position.copy(savedEditorCamPos);
        camera.updateProjectionMatrix();
        controls.target.copy(savedEditorTarget);
        controls.enabled = true;
        controls.update();
        prevCamPos.copy(camera.position);

        selectionGroup.visible = true;
        gridGroup.visible = propsRef.current.showGrid;
        lastHoverSig = '';
        requestRender();
      }
    };

    function afterDraw(cb: () => void, isPreview = false) {
      const setTimer = (fn: () => void, ms: number) => {
        const id = window.setTimeout(fn, ms);
        if (isPreview) previewTimeoutId = id;
        else frameTimeoutId = id;
      };
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        setTimer(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isPreview && !previewActive) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          setTimer(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          setTimer(cb, 80);
        }
      };
      setTimer(poll, 5);
    }

    function requestRender() {
      // Never let editor renders compete with the first-person preview loop (prevents door/block flicker & hand blink)
      if (previewActive) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameRafId = requestAnimationFrame(() => {
        if (previewActive) {
          renderBusy = false;
          renderDirty = false;
          return;
        }
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (camTransition) {
          if (isSoftwareGl) {
            camera.position.copy(camTransition.targetPos);
            controls.target.copy(camTransition.targetLook);
            camTransition = null;
          } else {
            const lambda = 9;
            camera.position.x = THREE.MathUtils.damp(camera.position.x, camTransition.targetPos.x, lambda, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, camTransition.targetPos.y, lambda, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, camTransition.targetPos.z, lambda, dt);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, camTransition.targetLook.x, lambda, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, camTransition.targetLook.y, lambda, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, camTransition.targetLook.z, lambda, dt);
            const dist = camera.position.distanceTo(camTransition.targetPos) + controls.target.distanceTo(camTransition.targetLook);
            if (dist < 0.05) {
              camera.position.copy(camTransition.targetPos);
              controls.target.copy(camTransition.targetLook);
              camTransition = null;
            } else {
              renderDirty = true;
            }
          }
        }

        const wasTransitioning = camTransition !== null;
        const didChange = controls.update();
        if (hasSyncedOnce) {
          if (wasTransitioning) {
            pushOutOfBlocks(camera.position, propsRef.current.blocks);
          } else {
            resolveCameraCollision(prevCamPos, camera.position, propsRef.current.blocks);
          }
        } else if (camera.position.y < CAM_MIN_Y) {
          camera.position.y = CAM_MIN_Y;
        }
        prevCamPos.copy(camera.position);
        if ((didChange || !document.hidden) && !isSoftwareGl) {
          renderDirty = true;
        }
        updateDynamicAtmosphere(now);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !previewActive && !document.hidden) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    let lastOrbitFacing: BlockFacing | null = null;
    let lastOrbitVertical: BlockVertical | null = null;
    controls.addEventListener('start', () => {
      camTransition = null;
    });
    controls.addEventListener('change', () => {
      if (previewActive) return;
      if (propsRef.current.autoFace && (propsRef.current.mode === 'place' || propsRef.current.mode === 'replace')) {
        const nextFacing = getCameraFacing();
        const nextVertical = getEffectiveVertical(lastNormalY);
        if (nextFacing !== lastOrbitFacing || nextVertical !== lastOrbitVertical) {
          lastOrbitFacing = nextFacing;
          lastOrbitVertical = nextVertical;
          lastVertical = nextVertical;
          updateIndicatorStyle(undefined, nextVertical);
        }
      }
      requestRender();
    });

    let connectCache = new Map<string, ConnectState>();
    let prevBlocksSnapshot: Record<string, string> = {};
    let hasSyncedOnce = false;

    const addRaycastEntries = (obj: THREE.Object3D) => {
      if (obj.userData.isProxy) {
        raycastTargets.push(obj);
        return;
      }
      for (const child of obj.children) {
        if (child.userData.isProxy) raycastTargets.push(child);
      }
    };

    const removeRaycastEntries = (obj: THREE.Object3D) => {
      const toRemove = new Set<THREE.Object3D>();
      if (obj.userData.isProxy) toRemove.add(obj);
      else {
        for (const child of obj.children) {
          if (child.userData.isProxy) toRemove.add(child);
        }
      }
      if (toRemove.size === 0) return;
      for (let i = raycastTargets.length - 1; i >= 0; i--) {
        if (toRemove.has(raycastTargets[i])) raycastTargets.splice(i, 1);
      }
    };

    const castsShadowId = (rawId: string | undefined): boolean => {
      if (!rawId) return false;
      const spec = parseBlockSpec(rawId);
      const shape = BLOCK_MAP.get(spec.baseId)?.shape ?? 'cube';
      return (
        shape !== 'redstone_wire' &&
        shape !== 'carpet' &&
        shape !== 'rail' &&
        shape !== 'cross' &&
        shape !== 'torch' &&
        shape !== 'button' &&
        shape !== 'pressure_plate' &&
        shape !== 'ladder'
      );
    };

    function syncBlocks() {
      const targetBlocks = propsRef.current.blocks;
      let changed = false;
      let shadowChanged = false;
      let cubesDirty = false;

      if (!hasSyncedOnce) {
        hasSyncedOnce = true;
        connectCache = getBlockConnectMap(targetBlocks);
        let hasAnyCube = false;
        for (const [key, rawId] of Object.entries(targetBlocks)) {
          if (isOpaqueCubeCached(rawId)) {
            hasAnyCube = true;
            changed = true;
            shadowChanged = true;
            continue;
          }
          const connect = connectCache.get(key);
          const [x, y, z] = parseBlockKey(key);
          const obj = buildBlockObject(rawId, key, x, y, z, maxAniso, !isSoftwareGl, connect ?? 'none');
          blocksGroup.add(obj);
          obj.updateMatrixWorld(true);
          objectByKey.set(key, obj);
          changed = true;
          if (castsShadowId(rawId)) shadowChanged = true;
        }
        if (hasAnyCube) {
          rebuildInstancedCubes(targetBlocks);
        }
        prevBlocksSnapshot = targetBlocks;
        rebuildRaycastList();
        if (shadowChanged) renderer.shadowMap.needsUpdate = true;
        requestRender();
        return;
      }

      if (targetBlocks === prevBlocksSnapshot) return;

      // Diff only changed keys (O(N) cheap reference/string check)
      const changedKeys: string[] = [];
      for (const key in prevBlocksSnapshot) {
        if (prevBlocksSnapshot[key] !== targetBlocks[key]) {
          changedKeys.push(key);
          if (changedKeys.length > 24) break;
        }
      }
      if (changedKeys.length <= 24) {
        for (const key in targetBlocks) {
          if (!(key in prevBlocksSnapshot)) {
            changedKeys.push(key);
            if (changedKeys.length > 24) break;
          }
        }
      }

      const oldSnapshot = prevBlocksSnapshot;
      prevBlocksSnapshot = targetBlocks;

      if (changedKeys.length > 0 && changedKeys.length <= 24) {
        // Fast O(1) path for normal building: expand ±1 in X,Y,Z only
        const affected = new Set<string>();
        let hasChestChange = false;
        for (const k of changedKeys) {
          affected.add(k);
          const prevId = oldSnapshot[k];
          const nextId = targetBlocks[k];
          if (isOpaqueCubeCached(prevId) || isOpaqueCubeCached(nextId)) {
            cubesDirty = true;
            shadowChanged = true;
            changed = true;
          }
          if ((prevId && isChestBlockId(prevId)) || (nextId && isChestBlockId(nextId))) {
            hasChestChange = true;
          }
          const [cx, cy, cz] = parseBlockKey(k);
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dz = -1; dz <= 1; dz++) {
                const nk = `${cx + dx},${cy + dy},${cz + dz}`;
                if (nk in targetBlocks) affected.add(nk);
              }
            }
          }
        }
        // Placing or breaking a chest can shift double-chest pairing further down the row (>1 block away).
        if (hasChestChange) {
          for (const k in targetBlocks) {
            if (isChestBlockId(targetBlocks[k])) affected.add(k);
          }
        }

        updateBlockConnectForKeys(targetBlocks, affected, connectCache);

        for (const key of affected) {
          const rawId = targetBlocks[key];
          const existing = objectByKey.get(key);
          if (!rawId || isOpaqueCubeCached(rawId)) {
            if (existing) {
              if (castsShadowId(existing.userData.blockId as string | undefined)) shadowChanged = true;
              blocksGroup.remove(existing);
              removeRaycastEntries(existing);
              objectByKey.delete(key);
              changed = true;
            }
            continue;
          }
          const connect = connectCache.get(key);
          const connectKey = connect ? connect.key : 'none|straight|0000|1';
          if (existing && existing.userData.blockId === rawId && existing.userData.connectKey === connectKey) {
            continue;
          }
          if (existing) {
            if (castsShadowId(existing.userData.blockId as string | undefined)) shadowChanged = true;
            blocksGroup.remove(existing);
            removeRaycastEntries(existing);
            objectByKey.delete(key);
          }
          const [x, y, z] = parseBlockKey(key);
          const obj = buildBlockObject(rawId, key, x, y, z, maxAniso, !isSoftwareGl, connect ?? 'none');
          blocksGroup.add(obj);
          obj.updateMatrixWorld(true);
          addRaycastEntries(obj);
          objectByKey.set(key, obj);
          if (castsShadowId(rawId)) shadowChanged = true;
          changed = true;
        }
      } else if (changedKeys.length > 24) {
        // Bulk path (project load, large paste, big undo/redo)
        connectCache = getBlockConnectMap(targetBlocks);
        cubesDirty = true;
        for (const [key, obj] of objectByKey.entries()) {
          const nextId = targetBlocks[key];
          if (!nextId || isOpaqueCubeCached(nextId)) {
            blocksGroup.remove(obj);
            objectByKey.delete(key);
            changed = true;
            shadowChanged = true;
          }
        }
        for (const [key, rawId] of Object.entries(targetBlocks)) {
          if (isOpaqueCubeCached(rawId)) {
            changed = true;
            shadowChanged = true;
            continue;
          }
          const connect = connectCache.get(key);
          const connectKey = connect ? connect.key : 'none|straight|0000|1';
          const existing = objectByKey.get(key);
          if (existing) {
            if (existing.userData.blockId === rawId && existing.userData.connectKey === connectKey) continue;
            blocksGroup.remove(existing);
            objectByKey.delete(key);
          }
          const [x, y, z] = parseBlockKey(key);
          const obj = buildBlockObject(rawId, key, x, y, z, maxAniso, !isSoftwareGl, connect ?? 'none');
          blocksGroup.add(obj);
          obj.updateMatrixWorld(true);
          objectByKey.set(key, obj);
          changed = true;
          shadowChanged = true;
        }
      }

      if (cubesDirty) {
        rebuildInstancedCubes(targetBlocks);
        rebuildRaycastList();
      } else if (changedKeys.length > 24 && changed) {
        rebuildRaycastList();
      }

      if (raycastTargets.length === 0) {
        rebuildRaycastList();
      }
      if (shadowChanged) {
        renderer.shadowMap.needsUpdate = true;
      }
      if (changed) {
        refreshHoverAfterSync?.();
        requestRender();
      }
    }

    let refreshHoverAfterSync: (() => void) | null = null;

    function syncSelection() {
      while (selectionGroup.children.length > 0) {
        selectionGroup.remove(selectionGroup.children[0]);
      }
      const keys = propsRef.current.selectedKeys;
      for (const key of keys) {
        const rawId = propsRef.current.blocks[key];
        if (!rawId) continue;
        const [x, y, z] = parseBlockKey(key);
        const wire = new THREE.LineSegments(selectEdgesGeo, selectLineMat);
        wire.position.set(x, y + 0.5, z);
        selectionGroup.add(wire);

        const spec = parseBlockSpec(rawId);
        if (BLOCK_MAP.get(spec.baseId)?.shape === 'bed') {
          const [dx, dz] = facingToBedOffset(spec.facing);
          const headWire = new THREE.LineSegments(selectEdgesGeo, selectLineMat);
          headWire.position.set(x + dx, y + 0.5, z + dz);
          selectionGroup.add(headWire);
        }
      }
      requestRender();
    }

    function syncPasteGhost() {
      if (ghostInstancedMesh) {
        ghostInstancedMesh.dispose();
        ghostInstancedMesh = null;
      }
      while (pasteGhostGroup.children.length > 0) {
        pasteGhostGroup.remove(pasteGhostGroup.children[0]);
      }
      const clip = propsRef.current.clipboard;
      if (clip.length === 0) {
        requestRender();
        return;
      }

      // Compute exact bounding box (including bed heads) so outline matches the entire copied shape
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      const bedHeads: Array<[number, number, number]> = [];
      for (const entry of clip) {
        if (entry.x < minX) minX = entry.x;
        if (entry.x > maxX) maxX = entry.x;
        if (entry.y < minY) minY = entry.y;
        if (entry.y > maxY) maxY = entry.y;
        if (entry.z < minZ) minZ = entry.z;
        if (entry.z > maxZ) maxZ = entry.z;
        const spec = parseBlockSpec(entry.blockId);
        if (BLOCK_MAP.get(spec.baseId)?.shape === 'bed') {
          const [dx, dz] = facingToBedOffset(spec.facing);
          const hx = entry.x + dx;
          const hz = entry.z + dz;
          bedHeads.push([hx, entry.y, hz]);
          if (hx < minX) minX = hx;
          if (hx > maxX) maxX = hx;
          if (hz < minZ) minZ = hz;
          if (hz > maxZ) maxZ = hz;
        }
      }

      const boundsWire = new THREE.LineSegments(ghostBoundsGeo, ghostBoundsMat);
      boundsWire.position.set(
        (minX + maxX) * 0.5,
        (minY + maxY) * 0.5 + 0.5,
        (minZ + maxZ) * 0.5,
      );
      boundsWire.scale.set(maxX - minX + 1.04, maxY - minY + 1.04, maxZ - minZ + 1.04);
      boundsWire.renderOrder = 3;
      pasteGhostGroup.add(boundsWire);

      if (clip.length <= 240) {
        // Real 3D shape preview with full block connections (stairs, fences, walls, panes, chests, beds, etc.)
        const clipMap: Record<string, string> = {};
        for (const entry of clip) {
          clipMap[makeBlockKey(entry.x, entry.y, entry.z)] = entry.blockId;
        }
        const clipConnectMap = getBlockConnectMap(clipMap);
        const showPerBlockWire = clip.length <= 48;
        for (const entry of clip) {
          const key = makeBlockKey(entry.x, entry.y, entry.z);
          const obj = buildBlockObject(
            entry.blockId,
            key,
            entry.x,
            entry.y,
            entry.z,
            maxAniso,
            false,
            clipConnectMap.get(key) ?? 'none',
          );
          applyGhostStyle(obj);
          pasteGhostGroup.add(obj);
          if (showPerBlockWire) {
            const wire = new THREE.LineSegments(ghostEdgesGeo, ghostEdgesMat);
            wire.position.set(entry.x, entry.y + 0.5, entry.z);
            wire.renderOrder = 3;
            pasteGhostGroup.add(wire);
          }
        }
      } else {
        // Full-structure 1-draw-call InstancedMesh preview (no block cutoff) for huge selections
        const total = clip.length + bedHeads.length;
        const inst = new THREE.InstancedMesh(ghostBoxGeo, ghostBoxMat, total);
        inst.renderOrder = 2;
        let idx = 0;
        for (const entry of clip) {
          _ghostMatrix.makeTranslation(entry.x, entry.y + 0.5, entry.z);
          inst.setMatrixAt(idx++, _ghostMatrix);
        }
        for (const [hx, hy, hz] of bedHeads) {
          _ghostMatrix.makeTranslation(hx, hy + 0.5, hz);
          inst.setMatrixAt(idx++, _ghostMatrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        ghostInstancedMesh = inst;
        pasteGhostGroup.add(inst);
      }
      requestRender();
    }

    let lastHalf: BlockHalf = 'bottom';
    let lastVertical: BlockVertical = 'none';
    let lastNormalY = 1;
    let lastAxis: BlockAxis = 'y';
    let lastLabelKey = '';

    function getCameraFacing(): BlockFacing {
      camera.getWorldDirection(_camDir);
      return cameraDirToFacing(_camDir.x, _camDir.z);
    }

    function getEffectiveFacing(): BlockFacing {
      return propsRef.current.autoFace ? getCameraFacing() : propsRef.current.facing;
    }

    function getEffectiveVertical(normalY: number): BlockVertical {
      const id = propsRef.current.selectedBlockId;
      if (id === 'minecraft:hopper') {
        if (!propsRef.current.autoFace) return propsRef.current.manualVertical;
        return Math.abs(normalY) < 0.5 ? 'none' : 'down';
      }
      const def = BLOCK_MAP.get(id);
      if (!def?.verticalRotatable) return 'none';
      if (!propsRef.current.autoFace) return propsRef.current.manualVertical;
      camera.getWorldDirection(_camDir);
      // Match real Minecraft placement: head faces UP when looking down at floor/top,
      // DOWN when looking up or clicking an underside, otherwise sideways toward the camera.
      if (normalY < -0.5 || _camDir.y > 0.45) return 'down';
      if (_camDir.y < -0.45 || (normalY > 0.5 && _camDir.y < -0.3)) return 'up';
      return 'none';
    }

    function getEffectiveAxis(nx: number, nz: number): BlockAxis {
      if (!isAxisRotatableId(propsRef.current.selectedBlockId)) return 'y';
      if (propsRef.current.autoFace) {
        if (Math.abs(nx) > 0.5) return 'x';
        if (Math.abs(nz) > 0.5) return 'z';
        return 'y';
      }
      const f = propsRef.current.facing;
      if (f === 'east' || f === 'west') return 'x';
      if (f === 'south') return 'z';
      return 'y';
    }

    function updateIndicatorStyle(
      halfOverride?: BlockHalf,
      verticalOverride?: BlockVertical,
      axisOverride?: BlockAxis,
    ) {
      const m = propsRef.current.mode;
      if (m !== 'select') cancelDragSelect();
      const selId = propsRef.current.selectedBlockId;
      const def = BLOCK_MAP.get(selId);
      const isStair = def?.shape === 'stairs';
      const isHopper = selId === 'minecraft:hopper';
      const isAxis = isAxisRotatableId(selId);
      const curFacing = getEffectiveFacing();
      const showDirPreview = m === 'place' || m === 'replace';
      const curHalf: BlockHalf = showDirPreview && isStair ? (halfOverride ?? lastHalf) : 'bottom';
      const curVertical: BlockVertical =
        showDirPreview && (def?.verticalRotatable || isHopper)
          ? propsRef.current.autoFace
            ? (verticalOverride ?? lastVertical)
            : propsRef.current.manualVertical
          : 'none';
      const curAxis: BlockAxis = showDirPreview && isAxis ? (axisOverride ?? lastAxis) : 'y';

      const isBed = def?.shape === 'bed';
      facingArrow.visible = showDirPreview;
      stairPreviewGroup.visible = showDirPreview && isStair;
      bedHeadPreviewGroup.visible = showDirPreview && isBed;

      if (bedHeadPreviewGroup.visible) {
        const [dx, dz] = facingToBedOffset(curFacing);
        bedHeadPreviewGroup.position.set(dx, 0, dz);
        bedHeadPreviewGroup.rotation.y = facingToRotationY(curFacing);
      }

      if (isAxis && showDirPreview) {
        if (curAxis === 'x') {
          facingArrow.rotation.set(0, -Math.PI / 2, 0);
          facingArrow.position.set(0.36, 0, 0);
        } else if (curAxis === 'z') {
          facingArrow.rotation.set(0, Math.PI, 0);
          facingArrow.position.set(0, 0, 0.36);
        } else {
          facingArrow.rotation.set(Math.PI / 2, 0, 0);
          facingArrow.position.set(0, 0.36, 0);
        }
      } else if (curVertical === 'up') {
        facingArrow.rotation.set(Math.PI / 2, 0, 0);
        facingArrow.position.set(0, 0.36, 0);
      } else if (curVertical === 'down') {
        facingArrow.rotation.set(-Math.PI / 2, 0, 0);
        facingArrow.position.set(0, -0.36, 0);
      } else if (def?.wallMountable && !propsRef.current.autoFace) {
        const mw = propsRef.current.manualWall;
        if (mw === 'ceiling') {
          facingArrow.rotation.set(-Math.PI / 2, 0, 0);
          facingArrow.position.set(0, 0.36, 0);
        } else if (mw === 'floor') {
          const rot = facingToRotationY(curFacing);
          facingArrow.rotation.set(0, rot, 0);
          const dist = 0.36;
          facingArrow.position.set(-Math.sin(rot) * dist, -0.36, -Math.cos(rot) * dist);
        } else {
          const rot = facingToRotationY(mw);
          facingArrow.rotation.set(0, rot + Math.PI, 0);
          const dist = 0.36;
          facingArrow.position.set(Math.sin(rot) * dist, 0, Math.cos(rot) * dist);
        }
      } else if (def?.verticalRotatable || selId === 'minecraft:cocoa') {
        // Front face (piston head / observer face / dispenser mouth / cocoa stem / lid) sits on local +Z,
        // facing toward the camera (or attached log) when rotated by facingToRotationY(curFacing).
        const rot = facingToRotationY(curFacing);
        facingArrow.rotation.set(0, rot + Math.PI, 0);
        const dist = 0.36;
        facingArrow.position.set(Math.sin(rot) * dist, 0, Math.cos(rot) * dist);
      } else {
        const rot = facingToRotationY(curFacing);
        facingArrow.rotation.set(0, rot, 0);
        const dist = 0.36;
        facingArrow.position.set(
          -Math.sin(rot) * dist,
          curHalf === 'top' ? 0.36 : -0.36,
          -Math.cos(rot) * dist,
        );
      }

      if (stairPreviewGroup.visible) {
        const isTop = curHalf === 'top';
        stairPreviewGroup.rotation.y = facingToRotationY(curFacing);
        stairPrevSlab.position.set(0, isTop ? 0.25 : -0.25, 0);
        stairPrevStep.position.set(0, isTop ? -0.25 : 0.25, -0.25);
        stairPrevMat.color.set(m === 'replace' ? '#22d3ee' : isTop ? '#fbbf24' : '#38bdf8');
      }

      const dirLabel = isAxis
        ? `AXIS ${curAxis.toUpperCase()}`
        : curVertical !== 'none'
        ? curVertical.toUpperCase()
        : isStair && curHalf === 'top'
        ? `${curFacing.toUpperCase()} · TOP`
        : curFacing.toUpperCase();
      const nextLabel =
        m === 'interact' ? 'INTERACT' : m === 'replace' ? `REPLACE · ${dirLabel}` : dirLabel;
      if (nextLabel !== lastLabelKey) {
        lastLabelKey = nextLabel;
        orientLabelRef.current = nextLabel;
        if (orientRef.current) {
          orientRef.current.textContent =
            m === 'interact'
              ? nextLabel
              : m === 'replace'
              ? propsRef.current.autoFace
                ? `REPLACE · AUTO ${dirLabel}`
                : nextLabel
              : propsRef.current.autoFace
              ? `AUTO ${nextLabel}`
              : nextLabel;
        }
      }

      if (m === 'interact') {
        indicatorLineMat.color.set('#38bdf8');
        indicatorFillMat.color.set('#bae6fd');
        indicatorFillMat.opacity = 0.14;
        dropGuideMat.color.set('#38bdf8');
      } else if (m === 'delete') {
        indicatorLineMat.color.set('#e11d48');
        indicatorFillMat.color.set('#fb7185');
        indicatorFillMat.opacity = 0.28;
        dropGuideMat.color.set('#e11d48');
      } else if (m === 'replace') {
        indicatorLineMat.color.set('#0891b2');
        indicatorFillMat.color.set('#22d3ee');
        indicatorFillMat.opacity = isStair ? 0.1 : 0.24;
        arrowMat.color.set('#06b6d4');
        dropGuideMat.color.set('#06b6d4');
      } else if (m === 'select') {
        indicatorLineMat.color.set('#d97706');
        indicatorFillMat.color.set('#fbbf24');
        indicatorFillMat.opacity = 0.25;
        dropGuideMat.color.set('#d97706');
      } else if (m === 'paste') {
        indicatorLineMat.color.set('#059669');
        indicatorFillMat.color.set('#34d399');
        indicatorFillMat.opacity = 0.22;
        dropGuideMat.color.set('#059669');
      } else if (m === 'rotate') {
        indicatorLineMat.color.set('#9333ea');
        indicatorFillMat.color.set('#c084fc');
        indicatorFillMat.opacity = 0.28;
        dropGuideMat.color.set('#9333ea');
      } else {
        const highlightTop = isStair && curHalf === 'top';
        indicatorLineMat.color.set(highlightTop ? '#d97706' : '#0284c7');
        indicatorFillMat.color.set(highlightTop ? '#fbbf24' : '#38bdf8');
        indicatorFillMat.opacity = isStair ? 0.08 : 0.2;
        arrowMat.color.set(highlightTop ? '#d97706' : '#0284c7');
        dropGuideMat.color.set(highlightTop ? '#d97706' : '#0284c7');
      }
      pasteGhostGroup.visible = m === 'paste' && indicatorGroup.visible && propsRef.current.clipboard.length > 0;
      requestRender();
    }

    function setCameraPreset(preset: 'iso' | 'top' | 'front') {
      const look = new THREE.Vector3(0, 1.5, 0);
      const pos =
        preset === 'top'
          ? new THREE.Vector3(0, 26, 0.1)
          : preset === 'front'
          ? new THREE.Vector3(0, 5, 18)
          : new THREE.Vector3(11, 10, 12);
      camTransition = { targetPos: pos, targetLook: look };
      requestRender();
    }

    function setGridVisible(visible: boolean) {
      gridGroup.visible = visible;
      requestRender();
    }

    apiRef.current = {
      syncBlocks,
      syncSelection,
      syncPasteGhost,
      syncGridMask,
      updateIndicatorStyle,
      setCameraPreset,
      setGridVisible,
      setPreviewMode,
      triggerPreviewInteract,
    };
    if (cameraPresetRef) {
      cameraPresetRef.current = setCameraPreset;
    }

    const raycaster = new THREE.Raycaster();
    let lastCoordKey = '';

    function computeTargetCoord(clientX: number, clientY: number): {
      coord: [number, number, number];
      hitBlockKey: string | null;
      ctx: PlacementContext;
    } | null {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length === 0) return null;

      const hit = hits[0];
      const curMode = propsRef.current.mode;
      const effFacing = getEffectiveFacing();

      if (hit.object !== groundPlate) {
        const hitInfo = getHitBlockInfo(hit);
        if (hitInfo) {
          const { x, y, z, blockKey, isTall } = hitInfo;
          if (curMode === 'replace') {
            const [bx, by, bz] = parseBlockKey(blockKey);
            let normal: [number, number, number] = [0, 1, 0];
            let half: BlockHalf = 'bottom';
            if (hit.face) {
              getHitWorldNormal(hit, _hitNormal);
              normal = [_hitNormal.x, _hitNormal.y, _hitNormal.z];
              if (_hitNormal.y < -0.5) {
                half = 'top';
              } else if (Math.abs(_hitNormal.y) < 0.5) {
                const localY = hit.point.y - by;
                if (localY >= 0.5) half = 'top';
              }
            }
            const vertical = getEffectiveVertical(normal[1]);
            const axis = getEffectiveAxis(normal[0], normal[2]);
            return {
              coord: [bx, by, bz],
              hitBlockKey: blockKey,
              ctx: { normal, facing: effFacing, half, vertical, axis },
            };
          }
          if (
            curMode === 'interact' ||
            curMode === 'delete' ||
            curMode === 'select' ||
            curMode === 'rotate'
          ) {
            const [bx, by, bz] = parseBlockKey(blockKey);
            return {
              coord: [bx, by, bz],
              hitBlockKey: blockKey,
              ctx: { normal: [0, 1, 0], facing: effFacing, half: 'bottom', vertical: 'none', axis: 'y' },
            };
          }
          if (hit.face) {
            // Convert hit face normal from object-local space to world space so rotated cubes
            // (sideways logs, pistons, observers, dispensers, furnaces, etc.) always stack cleanly
            // on their true top/side world face instead of using local rotated axes.
            getHitWorldNormal(hit, _hitNormal);
            const baseY = isTall
              ? Math.max(y, Math.floor(hit.point.y - _hitNormal.y * 0.01))
              : y;
            const nx = x + _hitNormal.x;
            const ny = baseY + _hitNormal.y;
            const nz = z + _hitNormal.z;
            if (nx < -GRID_HALF || nx >= GRID_HALF || nz < -GRID_HALF || nz >= GRID_HALF || ny < 0 || ny > MAX_HEIGHT) {
              return null;
            }
            // Minecraft upside-down stair logic: clicking underside OR upper half of a side face
            let half: BlockHalf = 'bottom';
            if (_hitNormal.y < -0.5) {
              half = 'top';
            } else if (Math.abs(_hitNormal.y) < 0.5) {
              const localY = hit.point.y - baseY;
              if (localY >= 0.5) half = 'top';
            }
            const vertical = getEffectiveVertical(_hitNormal.y);
            const axis = getEffectiveAxis(_hitNormal.x, _hitNormal.z);
            return {
              coord: [nx, ny, nz],
              hitBlockKey: blockKey,
              ctx: {
                normal: [_hitNormal.x, _hitNormal.y, _hitNormal.z],
                facing: effFacing,
                half,
                vertical,
                axis,
              },
            };
          }
        }
      }

      if (
        curMode === 'interact' ||
        curMode === 'delete' ||
        curMode === 'select' ||
        curMode === 'rotate' ||
        curMode === 'replace'
      ) {
        return null;
      }
      _vec3.copy(hit.point);
      const gx = Math.round(_vec3.x);
      const gz = Math.round(_vec3.z);
      if (gx < -GRID_HALF || gx >= GRID_HALF || gz < -GRID_HALF || gz >= GRID_HALF) {
        return null;
      }
      return {
        coord: [gx, 0, gz],
        hitBlockKey: null,
        ctx: {
          normal: [0, 1, 0],
          facing: effFacing,
          half: 'bottom',
          vertical: getEffectiveVertical(1),
          axis: getEffectiveAxis(0, 0),
        },
      };
    }

    let lastHoverSig = '';
    function applyHover(target: { coord: [number, number, number]; ctx: PlacementContext } | null) {
      if (!target) {
        if (lastHoverSig === '') return;
        lastHoverSig = '';
        indicatorGroup.visible = false;
        dropGuide.visible = false;
        pasteGhostGroup.visible = false;
        if (lastCoordKey !== '') {
          lastCoordKey = '';
          if (coordRef.current) {
            coordRef.current.textContent = 'Hover 3D grid';
          }
          propsRef.current.onHoverCoordChange?.(null);
        }
        requestRender();
        return;
      }
      const [x, y, z] = target.coord;
      const key = makeBlockKey(x, y, z);
      const isLockedSlot =
        propsRef.current.mode === 'place' &&
        Boolean(propsRef.current.importedFloorMode) &&
        lockedFloorSet.has(key);
      const sig = `${key}|${target.ctx.normal[0]},${target.ctx.normal[1]},${target.ctx.normal[2]}|${target.ctx.half}|${target.ctx.vertical}|${target.ctx.axis}|${target.ctx.facing}|${propsRef.current.mode}|${propsRef.current.selectedBlockId}|${propsRef.current.autoFace ? 1 : 0}|${isLockedSlot ? 1 : 0}`;
      if (sig === lastHoverSig) return;
      lastHoverSig = sig;

      indicatorGroup.position.set(x, y + 0.5, z);
      indicatorGroup.visible = true;

      if (propsRef.current.mode === 'place' && !isLockedSlot) {
        const [hnx, hny, hnz] = target.ctx.normal;
        attachFace.visible = true;
        attachFace.position.set(-hnx * 0.495, -hny * 0.495, -hnz * 0.495);
        if (hny > 0.5) attachFace.rotation.set(-Math.PI / 2, 0, 0);
        else if (hny < -0.5) attachFace.rotation.set(Math.PI / 2, 0, 0);
        else if (hnx > 0.5) attachFace.rotation.set(0, Math.PI / 2, 0);
        else if (hnx < -0.5) attachFace.rotation.set(0, -Math.PI / 2, 0);
        else if (hnz > 0.5) attachFace.rotation.set(0, 0, 0);
        else attachFace.rotation.set(0, Math.PI, 0);
      } else {
        attachFace.visible = false;
      }

      lastHalf = target.ctx.half;
      lastVertical = target.ctx.vertical;
      lastNormalY = target.ctx.normal[1];
      lastAxis = target.ctx.axis;
      updateIndicatorStyle(target.ctx.half, target.ctx.vertical, target.ctx.axis);
      if (isLockedSlot) {
        indicatorLineMat.color.set('#ef4444');
        indicatorFillMat.color.set('#ef4444');
        indicatorFillMat.opacity = 0.28;
        dropGuideMat.color.set('#ef4444');
      }

      if (propsRef.current.mode === 'paste' && propsRef.current.clipboard.length > 0) {
        pasteGhostGroup.position.set(x, y, z);
        pasteGhostGroup.visible = true;
      } else {
        pasteGhostGroup.visible = false;
      }

      if (y > 0 && propsRef.current.mode !== 'interact') {
        const positions = dropGuide.geometry.attributes.position as THREE.BufferAttribute;
        positions.setXYZ(0, x, y, z);
        positions.setXYZ(1, x, 0.02, z);
        positions.needsUpdate = true;
        dropGuide.visible = true;
      } else {
        dropGuide.visible = false;
      }

      if (key !== lastCoordKey) {
        lastCoordKey = key;
        if (coordRef.current) {
          coordRef.current.textContent = `X:${x}  Y:${y}  Z:${z}`;
        }
        propsRef.current.onHoverCoordChange?.([x, y, z]);
      }
      requestRender();
    }

    let downX = 0;
    let downY = 0;
    let downButton = 0;
    let pointerActive = false;
    let multiTouchUsed = false;
    const activePointers = new Set<number>();
    let lastHoverTime = 0;
    let lastPointerX = -999;
    let lastPointerY = -999;
    let lastClientX = 0;
    let lastClientY = 0;
    let pointerInsideCanvas = false;

    let previewDragActive = false;
    let previewDragMoved = false;
    let previewDragLastX = 0;
    let previewDragLastY = 0;
    let previewDownButton = 0;

    let selectHoldTimer: number | null = null;
    let selectPending = false;
    let selectPointerId: number | null = null;
    let selectPointerType = 'mouse';
    let selectAnchor: [number, number, number] | null = null;
    let selectEnd: [number, number, number] | null = null;
    let selectDragActive = false;
    let dragMatchedKeys: string[] = [];
    let lastDragMoveTime = 0;

    function clearDragOutlines() {
      dragOutlinesGroup.clear();
    }

    function updateDragSelectVisuals() {
      if (!selectDragActive || !selectAnchor || !selectEnd) {
        dragSelectGroup.visible = false;
        if (dragSelectHudRef.current) dragSelectHudRef.current.style.display = 'none';
        return;
      }
      const curBlocks = propsRef.current.blocks;
      dragMatchedKeys = collectNonAirKeysInBox(selectAnchor, selectEnd, curBlocks);

      const minX = Math.min(selectAnchor[0], selectEnd[0]);
      const maxX = Math.max(selectAnchor[0], selectEnd[0]);
      const minY = Math.min(selectAnchor[1], selectEnd[1]);
      const maxY = Math.max(selectAnchor[1], selectEnd[1]);
      const minZ = Math.min(selectAnchor[2], selectEnd[2]);
      const maxZ = Math.max(selectAnchor[2], selectEnd[2]);

      const sx = maxX - minX + 1.06;
      const sy = maxY - minY + 1.06;
      const sz = maxZ - minZ + 1.06;
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5 + 0.5;
      const cz = (minZ + maxZ) * 0.5;

      dragBoxFillMesh.position.set(cx, cy, cz);
      dragBoxFillMesh.scale.set(sx, sy, sz);
      dragBoxEdgesMesh.position.set(cx, cy, cz);
      dragBoxEdgesMesh.scale.set(sx, sy, sz);

      clearDragOutlines();
      const outlineCount = Math.min(dragMatchedKeys.length, MAX_DRAG_PREVIEW_OUTLINES);
      for (let i = 0; i < outlineCount; i++) {
        const [bx, by, bz] = parseBlockKey(dragMatchedKeys[i]);
        const wire = new THREE.LineSegments(selectEdgesGeo, selectLineMat);
        wire.position.set(bx, by + 0.5, bz);
        dragOutlinesGroup.add(wire);
      }

      dragSelectGroup.visible = true;
      if (dragSelectHudRef.current) {
        dragSelectHudRef.current.style.display = 'block';
        dragSelectHudRef.current.textContent = `SELECT: ${dragMatchedKeys.length} ${
          dragMatchedKeys.length === 1 ? 'block' : 'blocks'
        }`;
      }
      requestRender();
    }

    function cancelDragSelect() {
      if (selectHoldTimer !== null) {
        window.clearTimeout(selectHoldTimer);
        selectHoldTimer = null;
      }
      const wasActive = selectDragActive;
      const pid = selectPointerId;
      selectPending = false;
      selectDragActive = false;
      selectPointerId = null;
      selectAnchor = null;
      selectEnd = null;
      dragMatchedKeys = [];
      clearDragOutlines();
      dragSelectGroup.visible = false;
      if (dragSelectHudRef.current) {
        dragSelectHudRef.current.style.display = 'none';
      }
      if (wasActive) {
        if (pid !== null) {
          try {
            renderer.domElement.releasePointerCapture?.(pid);
          } catch {
            // Pointer capture may already have been released
          }
        }
        if (!previewActive) {
          controls.enabled = true;
        }
        requestRender();
      }
    }

    function startDragSelect(anchor: [number, number, number], pointerId: number, pointerType: string) {
      if (previewActive || propsRef.current.mode !== 'select') return;
      if (selectHoldTimer !== null) {
        window.clearTimeout(selectHoldTimer);
        selectHoldTimer = null;
      }
      selectPending = false;
      selectDragActive = true;
      selectPointerId = pointerId;
      selectAnchor = anchor;
      selectEnd = anchor;
      if (pointerType === 'touch') {
        try {
          navigator.vibrate?.(20);
        } catch {
          // Ignore unsupported vibrate
        }
      }
      controls.enabled = false;
      indicatorGroup.visible = false;
      dropGuide.visible = false;
      try {
        renderer.domElement.setPointerCapture?.(pointerId);
      } catch {
        // Ignore capture failure on synthetic pointers
      }
      updateDragSelectVisuals();
    }

    function computeDragTargetCoord(
      clientX: number,
      clientY: number,
      anchorY: number,
    ): [number, number, number] | null {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      const blockHit = hits.find((h) => h.object !== groundPlate);
      if (blockHit) {
        const hitInfo = getHitBlockInfo(blockHit);
        if (hitInfo) {
          const [bx, by, bz] = parseBlockKey(hitInfo.blockKey);
          return [bx, by, bz];
        }
      }
      _dragPlane.set(_dragPlaneNormal, -(anchorY + 0.5));
      if (raycaster.ray.intersectPlane(_dragPlane, _dragPlaneHit)) {
        const gx = THREE.MathUtils.clamp(Math.round(_dragPlaneHit.x), -GRID_HALF, GRID_HALF - 1);
        const gz = THREE.MathUtils.clamp(Math.round(_dragPlaneHit.z), -GRID_HALF, GRID_HALF - 1);
        const gy = THREE.MathUtils.clamp(anchorY, 0, MAX_HEIGHT);
        return [gx, gy, gz];
      }
      return null;
    }

    const onPointerDown = (e: PointerEvent) => {
      if (previewActive) {
        if (propsRef.current.previewPaused) return;
        previewDownButton = e.button;
        if (document.pointerLockElement !== renderer.domElement) {
          previewDragActive = true;
          previewDragMoved = false;
          previewDragLastX = e.clientX;
          previewDragLastY = e.clientY;
        } else {
          triggerPreviewInteract();
        }
        return;
      }
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        cancelDragSelect();
        multiTouchUsed = true;
        pointerActive = false;
        return;
      }
      multiTouchUsed = false;
      pointerActive = true;
      downX = e.clientX;
      downY = e.clientY;
      downButton = e.button;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      pointerInsideCanvas = e.pointerType !== 'touch';

      if (propsRef.current.mode === 'select' && e.button === 0) {
        cancelDragSelect();
        const target = computeTargetCoord(e.clientX, e.clientY);
        const hitKey = target?.hitBlockKey;
        const hitRawId = hitKey ? propsRef.current.blocks[hitKey] : undefined;
        if (hitKey && hitRawId && !AIR_BLOCK_IDS.has(parseBlockSpec(hitRawId).baseId)) {
          const anchor = parseBlockKey(hitKey);
          selectPointerId = e.pointerId;
          selectPointerType = e.pointerType;
          if (e.pointerType !== 'touch' && e.shiftKey) {
            startDragSelect(anchor, e.pointerId, e.pointerType);
          } else {
            selectPending = true;
            const holdMs = e.pointerType === 'touch' ? 260 : 160;
            selectHoldTimer = window.setTimeout(() => {
              selectHoldTimer = null;
              if (!selectPending || selectPointerId !== e.pointerId) return;
              startDragSelect(anchor, e.pointerId, e.pointerType);
            }, holdMs);
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (previewActive) {
        if (propsRef.current.previewPaused) return;
        if (document.pointerLockElement === renderer.domElement) {
          playerState.yaw -= e.movementX * 0.0022;
          playerState.pitch = THREE.MathUtils.clamp(
            playerState.pitch - e.movementY * 0.0022,
            -Math.PI / 2 + 0.04,
            Math.PI / 2 - 0.04,
          );
          return;
        }
        if (previewDragActive) {
          const dx = e.clientX - previewDragLastX;
          const dy = e.clientY - previewDragLastY;
          previewDragLastX = e.clientX;
          previewDragLastY = e.clientY;
          if (Math.hypot(dx, dy) > 2) previewDragMoved = true;
          const lookSens = e.pointerType === 'touch' ? 0.0064 : 0.0045;
          playerState.yaw -= dx * lookSens;
          playerState.pitch = THREE.MathUtils.clamp(
            playerState.pitch - dy * lookSens,
            -Math.PI / 2 + 0.04,
            Math.PI / 2 - 0.04,
          );
        }
        return;
      }

      if (selectDragActive && e.pointerId === selectPointerId && selectAnchor) {
        const now = performance.now();
        if (now - lastDragMoveTime < 24) return;
        lastDragMoveTime = now;
        const nextEnd = computeDragTargetCoord(e.clientX, e.clientY, selectAnchor[1]);
        if (
          nextEnd &&
          (!selectEnd ||
            nextEnd[0] !== selectEnd[0] ||
            nextEnd[1] !== selectEnd[1] ||
            nextEnd[2] !== selectEnd[2])
        ) {
          selectEnd = nextEnd;
          updateDragSelectVisuals();
        }
        return;
      }

      if (selectPending && !selectDragActive && e.pointerId === selectPointerId) {
        const moveLimit = selectPointerType === 'touch' ? 10 : 8;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > moveLimit) {
          cancelDragSelect();
        }
      }

      if (e.pointerType === 'touch' || activePointers.size > 1 || e.buttons !== 0 || camTransition !== null) return;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      pointerInsideCanvas = true;
      if (Math.abs(e.clientX - lastPointerX) < 2 && Math.abs(e.clientY - lastPointerY) < 2) return;
      const now = performance.now();
      if (now - lastHoverTime < 36) return;
      lastHoverTime = now;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      const target = computeTargetCoord(e.clientX, e.clientY);
      applyHover(target);
    };

    const onPointerCancel = (e: PointerEvent) => {
      previewDragActive = false;
      if (e.pointerId === selectPointerId) {
        cancelDragSelect();
      }
      activePointers.delete(e.pointerId);
      pointerActive = false;
      if (activePointers.size === 0) multiTouchUsed = false;
    };

    let lastTapTime = 0;
    let lastTapHitKey: string | null = null;
    let lastTapPlacedKey: string | null = null;
    let lastSelectTapWasSelected = false;

    const onPointerUp = (e: PointerEvent) => {
      if (previewActive) {
        if (propsRef.current.previewPaused) {
          previewDragActive = false;
          return;
        }
        const wasUnlocked = document.pointerLockElement !== renderer.domElement;
        const wasTap = !previewDragMoved;
        previewDragActive = false;
        previewDragMoved = false;
        if (wasUnlocked && wasTap && (previewDownButton === 0 || previewDownButton === 2)) {
          updatePreviewRaycast();
          const aimedId = previewTargetKey ? propsRef.current.blocks[previewTargetKey] : undefined;
          const willOpenChest = Boolean(aimedId && isChestBlockId(aimedId));
          if (e.pointerType !== 'touch' && !willOpenChest) {
            try {
              renderer.domElement.requestPointerLock?.();
            } catch {
              // Ignore pointer lock rejection inside restricted iframes
            }
          }
          triggerPreviewInteract();
        }
        return;
      }
      activePointers.delete(e.pointerId);
      const wasMultiTouch = multiTouchUsed;
      if (activePointers.size === 0) multiTouchUsed = false;

      if (selectDragActive && e.pointerId === selectPointerId) {
        const finalKeys = dragMatchedKeys;
        const wasDrag =
          Boolean(selectAnchor && selectEnd) &&
          (selectAnchor![0] !== selectEnd![0] ||
            selectAnchor![1] !== selectEnd![1] ||
            selectAnchor![2] !== selectEnd![2]);
        cancelDragSelect();
        pointerActive = false;
        if (finalKeys.length > 0 && (wasDrag || e.pointerType === 'touch' || Math.hypot(e.clientX - downX, e.clientY - downY) <= 10)) {
          propsRef.current.onSelectMany?.(finalKeys);
        }
        return;
      }

      if (selectPending && e.pointerId === selectPointerId) {
        cancelDragSelect();
      }

      if (!pointerActive || wasMultiTouch) return;
      pointerActive = false;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 7) return;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (e.pointerType !== 'touch') pointerInsideCanvas = true;

      const {
        blocks: curBlocks,
        mode: curMode,
        onPlaceBlock: placeFn,
        onDeleteBlock: delFn,
        onToggleSelect: selFn,
        onRotateBlock: rotFn,
        onPasteAt: pasteFn,
        onInteractBlock: interactFn,
      } = propsRef.current;

      if (downButton === 2) {
        const rect = renderer.domElement.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_pointerNdc, camera);
        const hits = raycaster.intersectObjects(raycastTargets, false);
        const hit = hits.find((h) => h.object !== groundPlate);
        if (hit) {
          const hitInfo = getHitBlockInfo(hit);
          if (!hitInfo) return;
          const { blockKey } = hitInfo;
          if (curMode === 'interact') {
            const hitId = curBlocks[blockKey];
            if (interactFn && isInteractableBlockId(hitId)) {
              interactFn(blockKey, null);
            }
            return;
          }
          const [bx, by, bz] = parseBlockKey(blockKey);
          delFn(bx, by, bz);
        }
        return;
      }

      if (downButton !== 0) return;
      const target = computeTargetCoord(e.clientX, e.clientY);
      if (!target) return;
      applyHover(target);

      const [x, y, z] = target.coord;
      const now = performance.now();
      const rawHitKey = target.hitBlockKey;
      const rawHitId = rawHitKey ? curBlocks[rawHitKey] : undefined;
      const isInteractable = isInteractableBlockId(rawHitId);

      if (curMode === 'interact') {
        lastTapTime = 0;
        lastTapHitKey = null;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
        if (interactFn && isInteractable && rawHitKey) {
          interactFn(rawHitKey, null);
        }
        return;
      }

      if (
        curMode === 'select' &&
        rawHitKey &&
        lastTapHitKey === rawHitKey &&
        now - lastTapTime < 360 &&
        lastSelectTapWasSelected
      ) {
        lastTapTime = 0;
        lastTapHitKey = null;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
        propsRef.current.onClearSelection?.();
        return;
      }

      if (
        interactFn &&
        isInteractable &&
        rawHitKey &&
        curMode !== 'delete' &&
        curMode !== 'replace' &&
        lastTapHitKey === rawHitKey &&
        now - lastTapTime < 360
      ) {
        const undoKey = lastTapPlacedKey;
        lastTapTime = 0;
        lastTapHitKey = null;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
        interactFn(rawHitKey, undoKey);
        return;
      }

      if (curMode === 'place') {
        const placedKey = makeBlockKey(x, y, z);
        const existedBefore = Boolean(curBlocks[placedKey]);
        lastTapTime = now;
        lastTapHitKey = rawHitKey;
        lastTapPlacedKey = !existedBefore ? placedKey : null;
        lastSelectTapWasSelected = false;
        placeFn(x, y, z, target.ctx);
      } else if (curMode === 'replace' && rawHitKey) {
        lastTapTime = 0;
        lastTapHitKey = null;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
        propsRef.current.onReplaceBlock?.(x, y, z, rawHitKey, target.ctx);
      } else if (curMode === 'delete' && rawHitKey) {
        lastTapTime = 0;
        lastTapHitKey = null;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
        delFn(x, y, z);
      } else if (curMode === 'select' && rawHitKey) {
        const wasSelected = propsRef.current.selectedKeys.includes(rawHitKey);
        lastTapTime = now;
        lastTapHitKey = rawHitKey;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = wasSelected;
        selFn(rawHitKey);
      } else if (curMode === 'rotate' && rawHitKey) {
        lastTapTime = now;
        lastTapHitKey = rawHitKey;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
        rotFn(rawHitKey);
      } else if (curMode === 'paste') {
        lastTapTime = 0;
        lastTapHitKey = null;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
        pasteFn(x, y, z);
      } else {
        lastTapTime = 0;
        lastTapHitKey = null;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
      }
    };

    refreshHoverAfterSync = () => {
      if (previewActive) return;
      if (!pointerInsideCanvas || activePointers.size > 0 || camTransition !== null) return;
      lastHoverSig = '';
      applyHover(computeTargetCoord(lastClientX, lastClientY));
    };

    const onPointerLeave = () => {
      if (previewActive) {
        previewDragActive = false;
        return;
      }
      if (selectDragActive) return;
      pointerInsideCanvas = false;
      applyHover(null);
    };

    const onPreviewKeyDown = (e: KeyboardEvent) => {
      if (!previewActive || propsRef.current.previewPaused) return;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) {
        e.preventDefault();
      }
      pressedKeys.add(e.code);
      if (e.code === 'KeyE' && !e.repeat) {
        triggerPreviewInteract();
      }
    };
    const onPreviewKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };
    const onPreviewBlur = () => {
      pressedKeys.clear();
      previewDragActive = false;
      cancelDragSelect();
    };
    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !previewActive) {
        requestRender();
      }
    };
    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerCancel);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('keydown', onPreviewKeyDown);
    window.addEventListener('keyup', onPreviewKeyUp);
    window.addEventListener('blur', onPreviewBlur);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('visibilitychange', onVisibilityChange);

    let resizeRafId = 0;
    let pendingW = 0;
    let pendingH = 0;
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      pendingW = Math.max(Math.floor(entry.contentRect.width), 1);
      pendingH = Math.max(Math.floor(entry.contentRect.height), 1);
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        const aspect = pendingW / pendingH;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        handController.resize(aspect);
        renderer.setSize(pendingW, pendingH, false);
        if (!previewActive) requestRender();
      });
    });
    resizeObserver.observe(container);

    let texRedrawTimer: number | null = null;
    const unsubscribeTex = subscribeRealTextureUpdates(() => {
      if (texRedrawTimer !== null) return;
      texRedrawTimer = window.setTimeout(() => {
        texRedrawTimer = null;
        if (!previewActive) requestRender();
      }, 180);
    });

    rebuildRaycastList();
    syncBlocks();
    syncSelection();
    syncPasteGhost();
    updateIndicatorStyle();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    if (propsRef.current.previewMode) {
      setPreviewMode(true);
    } else {
      requestRender();
    }

    return () => {
      previewActive = false;
      unsubscribeTex();
      if (texRedrawTimer !== null) window.clearTimeout(texRedrawTimer);
      cancelAnimationFrame(frameRafId);
      cancelAnimationFrame(previewRafId);
      cancelAnimationFrame(resizeRafId);
      window.clearTimeout(frameTimeoutId);
      window.clearTimeout(previewTimeoutId);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerCancel);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', onPreviewKeyDown);
      window.removeEventListener('keyup', onPreviewKeyUp);
      window.removeEventListener('blur', onPreviewBlur);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (document.pointerLockElement === dom) {
        document.exitPointerLock?.();
      }
      controls.dispose();
      minorGridGeo.dispose();
      minorGridMat.dispose();
      minorGridTex.dispose();
      gridMaskTex.dispose();
      mcEnv.dispose();
      originXGeo.dispose();
      (originX.material as THREE.Material).dispose();
      originZGeo.dispose();
      (originZ.material as THREE.Material).dispose();
      clearInstancedCubes();
      cancelDragSelect();
      selectEdgesGeo.dispose();
      selectLineMat.dispose();
      dragBoxFillGeo.dispose();
      dragBoxFillMat.dispose();
      dragBoxEdgesGeo.dispose();
      dragBoxEdgesMat.dispose();
      if (ghostInstancedMesh) {
        ghostInstancedMesh.dispose();
        ghostInstancedMesh = null;
      }
      for (const m of ghostClonedMats) m.dispose();
      ghostClonedMats.length = 0;
      ghostBoxGeo.dispose();
      ghostBoxMat.dispose();
      ghostEdgesGeo.dispose();
      ghostEdgesMat.dispose();
      ghostBoundsGeo.dispose();
      ghostBoundsMat.dispose();
      indicatorEdgesGeo.dispose();
      indicatorLineMat.dispose();
      indicatorFillGeo.dispose();
      indicatorFillMat.dispose();
      attachFaceGeo.dispose();
      attachFaceMat.dispose();
      arrowGeo.dispose();
      arrowMat.dispose();
      stairPrevSlabGeo.dispose();
      stairPrevStepGeo.dispose();
      stairPrevMat.dispose();
      bedHeadPillowGeo.dispose();
      bedHeadPillowMat.dispose();
      dropGuideGeo.dispose();
      dropGuideMat.dispose();
      previewOutlineUnitGeo.dispose();
      previewOutlineTallGeo.dispose();
      previewOutlineMat.dispose();
      handController.dispose();
      envTex.dispose();
      renderer.dispose();
      apiRef.current = null;
    };
    };

    bootRaf = requestAnimationFrame(() => {
      bootTimer = window.setTimeout(() => {
        cleanupScene = initScene() ?? null;
      }, 0);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(bootRaf);
      window.clearTimeout(bootTimer);
      cleanupScene?.();
    };
  }, []);

  useEffect(() => {
    apiRef.current?.syncBlocks();
  }, [blocks]);

  useEffect(() => {
    apiRef.current?.syncSelection();
  }, [selectedKeys, blocks]);

  useEffect(() => {
    apiRef.current?.syncPasteGhost();
  }, [clipboard]);

  useEffect(() => {
    apiRef.current?.updateIndicatorStyle();
  }, [mode, facing, manualVertical, manualWall, autoFace, selectedBlockId]);

  useEffect(() => {
    apiRef.current?.setGridVisible(showGrid);
  }, [showGrid]);

  useEffect(() => {
    apiRef.current?.syncGridMask();
  }, [importedFloorMode, lockedFloorKeys, blocks]);

  useEffect(() => {
    apiRef.current?.setPreviewMode(previewMode);
    if (!previewMode) {
      resetDpad();
      touchJumpRef.current = false;
      setJumpPressed(false);
    }
  }, [previewMode]);

  useEffect(() => {
    if (previewPaused) {
      resetDpad();
      touchJumpRef.current = false;
      setJumpPressed(false);
    }
  }, [previewPaused]);

  useEffect(() => {
    if (!showFps || webglUnavailable) return;
    let rafId = 0;
    let frames = 0;
    let lastSample = performance.now();

    const tick = (now: number) => {
      frames += 1;
      const elapsed = now - lastSample;
      if (elapsed >= 500) {
        const fps = Math.round((frames * 1000) / elapsed);
        if (fpsRef.current) {
          fpsRef.current.textContent = `FPS: ${fps}`;
        }
        frames = 0;
        lastSample = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [showFps, webglUnavailable]);

  if (webglUnavailable) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-sky-100 p-6 text-center text-slate-800">
        <div className="max-w-sm rounded-2xl border-2 border-slate-900 bg-white p-6">
          <p className="font-display text-lg font-bold">WebGL Unavailable</p>
          <p className="mt-2 text-xs text-slate-600">
            Enable hardware acceleration in your browser to use the 3D Builder Sandbox.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        previewMode
          ? 'fixed inset-0 z-40 h-screen w-screen overflow-hidden bg-[#a6cdf2] select-none'
          : 'relative h-full w-full overflow-hidden bg-[#a6cdf2] select-none'
      }
    >
      <div
        ref={mountRef}
        className={`h-full w-full ${previewMode ? (pointerLocked ? 'cursor-none' : 'cursor-pointer') : 'cursor-crosshair'}`}
      />

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/75 text-white">
          <p className="text-sm font-medium">Restoring 3D WebGL context...</p>
        </div>
      )}

      {/* Crisp Minecraft-font live FPS counter at top-left */}
      {showFps && (
        <span
          ref={fpsRef}
          className="font-mc-ui pointer-events-none absolute top-3 left-3 z-10 text-[10px] leading-none font-normal tracking-tight text-white tabular-nums [text-shadow:1px_1px_0_#1e1e1f] sm:text-[11px]"
        >
          FPS: --
        </span>
      )}

      {previewMode ? (
        <>
          {/* Exact Minecraft-style centered + crosshair */}
          {!previewPaused && (
            <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center">
              <div
                ref={previewCrosshairRef}
                data-interact="false"
                className="relative h-4 w-4 mix-blend-difference transition-transform duration-75 data-[interact=true]:scale-115"
              >
                <span className="absolute top-1/2 left-0 h-[1.5px] w-full -translate-y-1/2 bg-white shadow-[0_0_2px_rgba(0,0,0,0.65)]" />
                <span className="absolute top-0 left-1/2 h-full w-[1.5px] -translate-x-1/2 bg-white shadow-[0_0_2px_rgba(0,0,0,0.65)]" />
              </div>
              <div
                ref={previewPromptRef}
                style={{ opacity: 0 }}
                className="mt-3 rounded-md border border-white/25 bg-slate-950/75 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-white shadow-md transition-opacity duration-100"
              />
            </div>
          )}

          {/* Top-right Exit Preview icon button */}
          <div className="pointer-events-none absolute top-3 right-3 z-20 flex items-start justify-end">
            <button
              type="button"
              onClick={() => onExitPreview?.()}
              title="Exit Preview"
              aria-label="Exit Preview"
              className="pointer-events-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/30 bg-slate-950/75 text-white shadow-lg transition-colors hover:bg-rose-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Authentic Minecraft PE / Bedrock Touch Controls (Left: D-Pad, Right: Jump) */}
          {isTouchDevice && !previewPaused && (
            <>
              {isPortrait && (
                <div className="pointer-events-none fixed top-14 left-1/2 z-30 -translate-x-1/2 rounded border-2 border-[#1e1e1f] bg-[#252628]/90 px-3 py-1 font-mc-ui text-[10px] tracking-wide text-amber-300 shadow-lg">
                  Putar ke horizontal (landscape)
                </div>
              )}

              {/* Left side: Classic Minecraft PE cross D-Pad with multi-touch thumb slide */}
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dpadPointerIdRef.current = e.pointerId;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateDpadFromPoint(e.clientX, e.clientY, e.currentTarget);
                }}
                onPointerMove={(e) => {
                  if (dpadPointerIdRef.current !== e.pointerId) return;
                  e.stopPropagation();
                  updateDpadFromPoint(e.clientX, e.clientY, e.currentTarget);
                }}
                onPointerUp={(e) => {
                  if (dpadPointerIdRef.current !== e.pointerId) return;
                  e.stopPropagation();
                  resetDpad();
                }}
                onPointerCancel={(e) => {
                  if (dpadPointerIdRef.current !== e.pointerId) return;
                  resetDpad();
                }}
                className="fixed bottom-5 left-5 z-20 grid touch-none grid-cols-3 grid-rows-3 gap-0.5 select-none sm:bottom-6 sm:left-6"
                style={{ width: '156px', height: '156px' }}
                aria-label="Movement D-Pad"
              >
                <div />
                {/* Forward (Up) */}
                <div
                  className={`flex items-center justify-center border-2 border-[#1c1c1c]/80 transition-colors ${
                    activeDpadDir.f
                      ? 'bg-[#b4b4b4]/78 shadow-[inset_2px_2px_0_rgba(255,255,255,0.55),inset_-2px_-2px_0_rgba(0,0,0,0.35)]'
                      : 'bg-[#7c7c7c]/52 shadow-[inset_2px_2px_0_rgba(255,255,255,0.32),inset_-2px_-2px_0_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <svg viewBox="0 0 16 16" className="h-7 w-7" shapeRendering="crispEdges" aria-hidden="true">
                    <path d="M7 4h2v2H7zM5 6h6v2H5zM3 8h10v2H3zM2 10h12v2H2z" fill="#000" fillOpacity="0.45" transform="translate(0 1)" />
                    <path d="M7 4h2v2H7zM5 6h6v2H5zM3 8h10v2H3zM2 10h12v2H2z" fill={activeDpadDir.f ? '#fff' : '#f2f2f2'} />
                  </svg>
                </div>
                <div />

                {/* Left */}
                <div
                  className={`flex items-center justify-center border-2 border-[#1c1c1c]/80 transition-colors ${
                    activeDpadDir.l
                      ? 'bg-[#b4b4b4]/78 shadow-[inset_2px_2px_0_rgba(255,255,255,0.55),inset_-2px_-2px_0_rgba(0,0,0,0.35)]'
                      : 'bg-[#7c7c7c]/52 shadow-[inset_2px_2px_0_rgba(255,255,255,0.32),inset_-2px_-2px_0_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <svg viewBox="0 0 16 16" className="h-7 w-7" shapeRendering="crispEdges" aria-hidden="true">
                    <path d="M10 2h2v12h-2zM8 3h2v10H8zM6 5h2v6H6zM4 7h2v2H4z" fill="#000" fillOpacity="0.45" transform="translate(0 1)" />
                    <path d="M10 2h2v12h-2zM8 3h2v10H8zM6 5h2v6H6zM4 7h2v2H4z" fill={activeDpadDir.l ? '#fff' : '#f2f2f2'} />
                  </svg>
                </div>

                {/* Center Minecraft PE square */}
                <div className="flex items-center justify-center border-2 border-[#1c1c1c]/75 bg-[#636363]/42 shadow-[inset_1px_1px_0_rgba(255,255,255,0.2),inset_-1px_-1px_0_rgba(0,0,0,0.4)]">
                  <div className="h-2.5 w-2.5 border border-[#1c1c1c]/60 bg-[#e8e8e8]/75" />
                </div>

                {/* Right */}
                <div
                  className={`flex items-center justify-center border-2 border-[#1c1c1c]/80 transition-colors ${
                    activeDpadDir.r
                      ? 'bg-[#b4b4b4]/78 shadow-[inset_2px_2px_0_rgba(255,255,255,0.55),inset_-2px_-2px_0_rgba(0,0,0,0.35)]'
                      : 'bg-[#7c7c7c]/52 shadow-[inset_2px_2px_0_rgba(255,255,255,0.32),inset_-2px_-2px_0_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <svg viewBox="0 0 16 16" className="h-7 w-7" shapeRendering="crispEdges" aria-hidden="true">
                    <path d="M4 2h2v12H4zM6 3h2v10H6zM8 5h2v6H8zM10 7h2v2h-2z" fill="#000" fillOpacity="0.45" transform="translate(0 1)" />
                    <path d="M4 2h2v12H4zM6 3h2v10H6zM8 5h2v6H8zM10 7h2v2h-2z" fill={activeDpadDir.r ? '#fff' : '#f2f2f2'} />
                  </svg>
                </div>

                <div />
                {/* Backward (Down) */}
                <div
                  className={`flex items-center justify-center border-2 border-[#1c1c1c]/80 transition-colors ${
                    activeDpadDir.b
                      ? 'bg-[#b4b4b4]/78 shadow-[inset_2px_2px_0_rgba(255,255,255,0.55),inset_-2px_-2px_0_rgba(0,0,0,0.35)]'
                      : 'bg-[#7c7c7c]/52 shadow-[inset_2px_2px_0_rgba(255,255,255,0.32),inset_-2px_-2px_0_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <svg viewBox="0 0 16 16" className="h-7 w-7" shapeRendering="crispEdges" aria-hidden="true">
                    <path d="M2 4h12v2H2zM3 6h10v2H3zM5 8h6v2H5zM7 10h2v2H7z" fill="#000" fillOpacity="0.45" transform="translate(0 1)" />
                    <path d="M2 4h12v2H2zM3 6h10v2H3zM5 8h6v2H5zM7 10h2v2H7z" fill={activeDpadDir.b ? '#fff' : '#f2f2f2'} />
                  </svg>
                </div>
                <div />
              </div>

              {/* Right side: Classic Minecraft PE Jump button */}
              <button
                type="button"
                aria-label="Jump"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  touchJumpRef.current = true;
                  setJumpPressed(true);
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  touchJumpRef.current = false;
                  setJumpPressed(false);
                }}
                onPointerCancel={() => {
                  touchJumpRef.current = false;
                  setJumpPressed(false);
                }}
                onPointerLeave={() => {
                  touchJumpRef.current = false;
                  setJumpPressed(false);
                }}
                className={`fixed right-6 bottom-12 z-20 flex h-16 w-16 touch-none items-center justify-center border-2 border-[#1c1c1c]/80 transition-colors select-none sm:right-8 sm:bottom-14 sm:h-[68px] sm:w-[68px] ${
                  jumpPressed
                    ? 'bg-[#b4b4b4]/78 shadow-[inset_2px_2px_0_rgba(255,255,255,0.55),inset_-2px_-2px_0_rgba(0,0,0,0.35)]'
                    : 'bg-[#7c7c7c]/52 shadow-[inset_2px_2px_0_rgba(255,255,255,0.32),inset_-2px_-2px_0_rgba(0,0,0,0.45)]'
                }`}
              >
                {/* Classic Minecraft Bedrock pixel jump arrow icon */}
                <svg viewBox="0 0 18 18" className="h-9 w-9" shapeRendering="crispEdges" aria-hidden="true">
                  <path
                    d="M8 2h2v2H8zM6 4h6v2H6zM4 6h10v2H4zM7 8h4v6H7zM6 14h6v2H6z"
                    fill="#000"
                    fillOpacity="0.45"
                    transform="translate(0 1)"
                  />
                  <path
                    d="M8 2h2v2H8zM6 4h6v2H6zM4 6h10v2H4zM7 8h4v6H7zM6 14h6v2H6z"
                    fill={jumpPressed ? '#fff' : '#f2f2f2'}
                  />
                </svg>
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <div
            ref={dragSelectHudRef}
            style={{ display: 'none' }}
            className="font-mc-ui pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 border border-[#f59e0b]/90 bg-[#1e1e1f]/85 px-2.5 py-1 text-[10px] leading-none font-normal tracking-tight whitespace-nowrap text-[#fbbf24] tabular-nums [text-shadow:1px_1px_0_#1e1e1f] sm:text-[11px]"
          />
          {/* Crisp Minecraft-font bottom-left coordinate & live orientation readout */}
          <div className="font-mc-ui pointer-events-none absolute bottom-3 left-2.5 z-10 flex max-w-[calc(100%-1.25rem)] items-center gap-1.5 overflow-hidden text-[9px] leading-none font-normal tracking-tight whitespace-nowrap text-white tabular-nums [text-shadow:1px_1px_0_#1e1e1f] sm:left-3 sm:gap-2 sm:text-[11px]">
            <span ref={coordRef} className="truncate">Hover 3D grid</span>
            <span className="shrink-0 text-white/75">|</span>
            <span ref={orientRef} className={`shrink-0 ${autoFace ? 'text-[#55ff55]' : 'text-[#ffaa00]'}`}>
              {autoFace ? `AUTO ${orientLabelRef.current}` : orientLabelRef.current}
            </span>
            <span className="shrink-0 text-white/75">|</span>
            <span className="shrink-0">{blockCount} blocks</span>
          </div>
        </>
      )}
    </div>
  );
});
