import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { ArrowDown, ArrowUp, Eye, Video, X } from 'lucide-react';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import {
  BLOCK_MAP,
  buildBlockObject,
  cameraDirToFacing,
  facingToBedOffset,
  facingToRotationY,
  formatBlockSpec,
  getBlockConnectMap,
  getPottedBlockIdForPlant,
  getSameCellStackMax,
  getStackablePlantGroup,
  getTallPlantUpgradeId,
  isAxisRotatableId,
  isChestBlockId,
  isDoorBlockId,
  isFlowerPotBlockId,
  isSlabBlockId,
  isTrapdoorBlockId,
  isTwoBlockTallPlantId,
  isWaterloggablePlantId,
  normalToWallMount,
  parseBlockSpec,
  updateBlockConnectForKeys,
  type BlockAxis,
  type ConnectState,
  type BlockFacing,
  type BlockHalf,
  type BlockVertical,
  type BlockWallMount,
} from '../lib/blocks';
import { isSturdyFaceAt, validateBlockPlacement } from '../lib/placementRules';
import {
  BlockShapeCache,
  MinecraftChunkMesher,
  intersectGroundPlane,
  isVoxelCellOccupied,
  raycastVoxelsDDA,
} from '../lib/chunkMesher';
import { subscribeRealTextureUpdates } from '../lib/mcRealTextures';
import { makeBlockKey, parseBlockKey, type BlockEntry } from '../lib/scriptGenerator';
import { createMinecraftEnvironment } from '../lib/environment';
import { createFirstPersonHand } from '../lib/firstPersonHand';

export type BuilderMode = 'interact' | 'place' | 'delete' | 'select' | 'paste' | 'rotate' | 'replace' | 'move';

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
  movePreview?: BlockEntry[];
  onPlaceBlock: (x: number, y: number, z: number, ctx: PlacementContext) => void;
  onReplaceBlock?: (x: number, y: number, z: number, blockKey: string, ctx: PlacementContext) => void;
  onDeleteBlock: (x: number, y: number, z: number) => void;
  onToggleSelect: (key: string) => void;
  onSelectMany?: (keys: string[]) => void;
  onClearSelection?: () => void;
  onRotateBlock: (key: string) => void;
  onPasteAt: (x: number, y: number, z: number) => void;
  onMoveAt?: (x: number, y: number, z: number) => void;
  onInteractBlock?: (blockKey: string, undoPlacedKey?: string | null) => void;
  onPotBlock?: (potKey: string) => void;
  onHoverCoordChange?: (coord: [number, number, number] | null) => void;
  cameraPresetRef?: MutableRefObject<((preset: CameraPreset) => void) | null>;
  showFps: boolean;
  showGrid: boolean;
  importedFloorMode?: boolean;
  lockedFloorKeys?: string[];
  previewMode?: boolean;
  previewCameraMode?: 'fps' | 'free';
  previewPaused?: boolean;
  onExitPreview?: () => void;
  onPreviewCameraModeChange?: (mode: 'fps' | 'free') => void;
}

const GRID_HALF = 68;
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
  movePreview = [],
  onPlaceBlock,
  onReplaceBlock,
  onDeleteBlock,
  onToggleSelect,
  onSelectMany,
  onClearSelection,
  onRotateBlock,
  onPasteAt,
  onMoveAt,
  onInteractBlock,
  onPotBlock,
  onHoverCoordChange,
  cameraPresetRef,
  showFps,
  showGrid,
  importedFloorMode = false,
  lockedFloorKeys = [],
  previewMode = false,
  previewCameraMode = 'free',
  previewPaused = false,
  onExitPreview,
  onPreviewCameraModeChange,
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
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    const uaMobile = /Android|iPhone|iPad|iPod|Tablet/i.test(navigator.userAgent);
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || coarse || uaMobile;
  });
  const [isPortrait, setIsPortrait] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerHeight > window.innerWidth;
  });
  const [activeDpadDir, setActiveDpadDir] = useState<{ f: boolean; b: boolean; l: boolean; r: boolean }>({
    f: false,
    b: false,
    l: false,
    r: false,
  });
  const [jumpPressed, setJumpPressed] = useState(false);
  const [descendPressed, setDescendPressed] = useState(false);
  const dpadPointerIdRef = useRef<number | null>(null);
  const touchMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchJumpRef = useRef<boolean>(false);
  const touchDescendRef = useRef<boolean>(false);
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
    movePreview,
    onPlaceBlock,
    onReplaceBlock,
    onDeleteBlock,
    onToggleSelect,
    onSelectMany,
    onClearSelection,
    onRotateBlock,
    onPasteAt,
    onMoveAt,
    onInteractBlock,
    onPotBlock,
    onHoverCoordChange,
    showGrid,
    importedFloorMode,
    lockedFloorKeys,
    previewMode,
    previewCameraMode,
    previewPaused,
    onExitPreview,
    onPreviewCameraModeChange,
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
    movePreview,
    onPlaceBlock,
    onReplaceBlock,
    onDeleteBlock,
    onToggleSelect,
    onSelectMany,
    onClearSelection,
    onRotateBlock,
    onPasteAt,
    onMoveAt,
    onInteractBlock,
    onPotBlock,
    onHoverCoordChange,
    showGrid,
    importedFloorMode,
    lockedFloorKeys,
    previewMode,
    previewCameraMode,
    previewPaused,
    onExitPreview,
    onPreviewCameraModeChange,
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
    setPreviewCameraMode: (camMode: 'fps' | 'free') => void;
    triggerPreviewInteract: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let bootRaf = 0;
    let cleanupScene: (() => void) | null = null;

    const initScene = () => {
      if (disposed || !mountRef.current) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isWindows = /Windows/i.test(navigator.userAgent);
    const isIPadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const isMobileOrTablet =
      /Android|iPhone|iPad|iPod|Tablet/i.test(navigator.userAgent) ||
      isIPadOs ||
      (!isWindows &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches);
    const getTargetPixelRatio = () => {
      if (isSoftwareGl) return 1;
      const dpr = window.devicePixelRatio || 1;
      if (isMobileOrTablet) {
        const area = Math.max(container.clientWidth, 1) * Math.max(container.clientHeight, 1);
        return Math.min(dpr, area > 1_000_000 ? 1.5 : 2);
      }
      return Math.min(dpr, 2);
    };
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: isMobileOrTablet ? 'default' : 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(getTargetPixelRatio());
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

    const maxAniso = isMobileOrTablet
      ? Math.min(renderer.capabilities.getMaxAnisotropy(), 8)
      : Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
    let isContextLost = false;

    const scene = new THREE.Scene();
    const skyHorizonColor = new THREE.Color('#a6cdf2');
    const fogNear = 96;
    const fogFar = 280;
    scene.background = skyHorizonColor;
    scene.fog = new THREE.Fog(skyHorizonColor, fogNear, fogFar);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height, false);
    let lastCanvasW = width;
    let lastCanvasH = height;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.05, 480);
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
    const shadowMapSize = isMobileOrTablet ? 1024 : 2048;
    keyLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 90;
    const d = 42;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#a4c6f2', 0.32);
    rimLight.position.set(-20, 14, -20);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.05;
    controls.maxDistance = 68;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI - 0.01;
    controls.target.set(0, 1.5, 0);
    controls.update();

    // Camera physics: floor clamp in Edit Mode (free passage through walls for interior decorating) + solid boxes for Preview Mode.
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
      if (shape === 'slab' && !sp.double) {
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
    let prevCamDist = camera.position.distanceTo(controls.target);
    const _glideForward = new THREE.Vector3();

    const groundSize = GRID_HALF * 2;
    const sunDirNorm = keyLight.position.clone().normalize();
    const mcEnv = createMinecraftEnvironment(GRID_HALF, maxAniso, sunDirNorm, {
      horizonColor: skyHorizonColor,
      fogNear,
      fogFar,
      isMobile: isMobileOrTablet,
    });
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
    let lastSunOccX = Infinity;
    let lastSunOccY = Infinity;
    let lastSunOccZ = Infinity;
    let lastSunOccBlocks: Record<string, string> | null = null;
    let cachedSunOccluded = false;
    const updateDynamicAtmosphere = (nowMs: number) => {
      const elapsedSec = (nowMs - envStartTime) * 0.001;
      const curBlocks = propsRef.current.blocks;
      const cx = camera.position.x;
      const cy = camera.position.y;
      const cz = camera.position.z;
      if (
        curBlocks !== lastSunOccBlocks ||
        Math.abs(cx - lastSunOccX) > 0.35 ||
        Math.abs(cy - lastSunOccY) > 0.35 ||
        Math.abs(cz - lastSunOccZ) > 0.35
      ) {
        lastSunOccX = cx;
        lastSunOccY = cy;
        lastSunOccZ = cz;
        lastSunOccBlocks = curBlocks;
        cachedSunOccluded = isSunOccludedFrom(cx, cy, cz, curBlocks);
      }
      const flare = mcEnv.update(elapsedSec, camera, cachedSunOccluded);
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
        shape !== 'ladder' &&
        shape !== 'flower_pot'
      );
    };

    const chunkMesher = new MinecraftChunkMesher({
      maxAniso,
      isSoftwareGl,
      castsShadow: castsShadowId,
    });
    scene.add(chunkMesher.root);

    const shapeCache = new BlockShapeCache();

    const selectionGroup = new THREE.Group();
    scene.add(selectionGroup);
    const selectLineMat = new THREE.LineBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.82,
      depthTest: false,
      depthWrite: false,
    });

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

    const cubeLine2Geo = shapeCache.getShape('minecraft:stone').line2Geo;

    // 1-block crisp Minecraft-style wireframe indicator (2px screen-space LineSegments2) + subtle orientation helpers
    const indicatorGroup = new THREE.Group();
    indicatorGroup.visible = false;
    const indicatorEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01));
    const indicatorLineMat = new LineMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.82,
      linewidth: 2.0,
      resolution: new THREE.Vector2(width, height),
      depthTest: true,
      depthWrite: false,
    });
    const indicatorWireOccludedMat = new LineMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      linewidth: 1.8,
      resolution: new THREE.Vector2(width, height),
      depthTest: false,
      depthWrite: false,
    });
    const indicatorWire = new LineSegments2(cubeLine2Geo, indicatorLineMat);
    indicatorWire.renderOrder = 10;
    const indicatorWireOccluded = new LineSegments2(cubeLine2Geo, indicatorWireOccludedMat);
    indicatorWireOccluded.renderOrder = 9;
    const bedHeadLineMat = new THREE.LineBasicMaterial({
      color: '#0284c7',
      transparent: true,
      opacity: 0.65,
      depthTest: false,
      depthWrite: false,
    });
    const indicatorFillGeo = new THREE.BoxGeometry(1.002, 1.002, 1.002);
    const indicatorFillMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
    });
    const indicatorFill = new THREE.Mesh(indicatorFillGeo, indicatorFillMat);
    const indicatorShapeFillMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const indicatorShapeFill = new THREE.Mesh(indicatorFillGeo as THREE.BufferGeometry, indicatorShapeFillMat);
    indicatorShapeFill.visible = false;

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

    // Translucent miniature slab half preview (bottom / top) inside indicator cube
    const slabPreviewMesh = new THREE.Mesh(stairPrevSlabGeo, stairPrevMat);
    slabPreviewMesh.visible = false;

    // Translucent 2-block bed head cell preview inside indicatorGroup
    const bedHeadPreviewGroup = new THREE.Group();
    bedHeadPreviewGroup.visible = false;
    const bedHeadWire = new THREE.LineSegments(indicatorEdgesGeo, bedHeadLineMat);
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

    const selectionOutlineGroup = new THREE.Group();
    selectionOutlineGroup.visible = false;
    selectionOutlineGroup.add(indicatorWireOccluded, indicatorWire, indicatorFill, indicatorShapeFill);
    scene.add(selectionOutlineGroup);

    indicatorGroup.add(attachFace, facingArrow, stairPreviewGroup, slabPreviewMesh, bedHeadPreviewGroup);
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

    // Authentic Minecraft crisp 2px white block selection outline (with see-through occluded pass) for interactive blocks in Preview mode
    const previewOutlineMat = new LineMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.84,
      linewidth: 2.0,
      resolution: new THREE.Vector2(width, height),
      depthTest: true,
      depthWrite: false,
    });
    const previewOutlineOccludedMat = new LineMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.36,
      linewidth: 1.8,
      resolution: new THREE.Vector2(width, height),
      depthTest: false,
      depthWrite: false,
    });
    const previewOutline = new LineSegments2(cubeLine2Geo, previewOutlineMat);
    previewOutline.renderOrder = 10;
    previewOutline.visible = false;
    const previewOutlineOccluded = new LineSegments2(cubeLine2Geo, previewOutlineOccludedMat);
    previewOutlineOccluded.renderOrder = 9;
    previewOutlineOccluded.visible = false;
    scene.add(previewOutlineOccluded, previewOutline);

    // First-person Minecraft right arm rendered on an independent depth-cleared overlay pass
    const handController = createFirstPersonHand(width / height);

    let frameRafId = 0;
    let frameTimeoutId = 0;
    let previewRafId = 0;
    let previewTimeoutId = 0;
    let previewActive = false;
    let isFreeCam = false;
    let renderBusy = false;
    let renderDirty = false;
    let suppressOrbitChange = false;
    let lastOrbitFacing: BlockFacing | null = null;
    let lastOrbitVertical: BlockVertical | null = null;
    let previewExitRafA = 0;
    let previewExitRafB = 0;
    let previewExitTimers: number[] = [];
    const clearPreviewExitSchedule = () => {
      if (previewExitRafA) {
        cancelAnimationFrame(previewExitRafA);
        previewExitRafA = 0;
      }
      if (previewExitRafB) {
        cancelAnimationFrame(previewExitRafB);
        previewExitRafB = 0;
      }
      for (const id of previewExitTimers) window.clearTimeout(id);
      previewExitTimers = [];
    };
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
    const FLY_SPEED = 7.5;
    const FLY_SPRINT_SPEED = 14.0;
    const FLY_VERT_SPEED = 6.2;
    const FLY_VERT_SPRINT_SPEED = 10.5;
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
      return (
        isDoorBlockId(rawId) ||
        isTrapdoorBlockId(rawId) ||
        isChestBlockId(rawId) ||
        isFlowerPotBlockId(rawId)
      );
    };

    const isPreviewInteractableBlockId = (rawId: string | undefined): boolean => {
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

    const collectStandingLevels = (
      ix: number,
      iz: number,
      curBlocks: Record<string, string>,
      maxScanY: number,
    ): number[] => {
      const levels: number[] = [0];
      for (let iy = 0; iy <= maxScanY; iy++) {
        const rawId = curBlocks[`${ix},${iy},${iz}`];
        if (!rawId) continue;
        const b = getSolidCamBox(rawId, ix, iy, iz);
        if (!b) continue;
        const top = b[4];
        if (top > 0.05 && top <= maxScanY + 1) {
          levels.push(top);
        }
      }
      return levels;
    };

    const hasStandingSpaceAt = (
      x: number,
      y: number,
      z: number,
      curBlocks: Record<string, string>,
    ): boolean => !isAabbBlocked(x, y, z, PLAYER_RADIUS + 0.06, PLAYER_HEIGHT_STAND + 0.08, curBlocks);

    const hasCeilingAbove = (
      ix: number,
      standY: number,
      iz: number,
      curBlocks: Record<string, string>,
      maxY: number,
    ): boolean => {
      const startY = Math.floor(standY + PLAYER_HEIGHT_STAND);
      const endY = Math.min(maxY, startY + 8);
      for (let iy = startY; iy <= endY; iy++) {
        const rawId = curBlocks[`${ix},${iy},${iz}`];
        if (rawId && getSolidCamBox(rawId, ix, iy, iz)) return true;
      }
      return false;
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

      const boundMin = -GRID_HALF + 1;
      const boundMax = GRID_HALF - 2;
      let spawnX = THREE.MathUtils.clamp(cx, boundMin, boundMax);
      let spawnZ = THREE.MathUtils.clamp(maxZ + baseDist, boundMin, boundMax);
      let spawnY = 0;
      let found = false;
      let foundInside = false;
      let insideYaw = 0;

      const cardinals: Array<[number, number]> = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ];

      // 1) Try exterior front/yard ring candidates first (only when genuinely open & unblocked)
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

      for (const [rx, rz] of candidates) {
        if (rx < boundMin || rx > boundMax || rz < boundMin || rz > boundMax) continue;
        const floorY = findFloorAt(rx, rz, curBlocks);
        if (hasStandingSpaceAt(rx, floorY, rz, curBlocks)) {
          let openAdj = 0;
          for (const [dx, dz] of cardinals) {
            if (hasStandingSpaceAt(rx + dx, floorY, rz + dz, curBlocks)) openAdj++;
          }
          if (openAdj >= 2) {
            spawnX = rx;
            spawnY = floorY;
            spawnZ = rz;
            found = true;
            break;
          }
        }
      }

      // 2) If exterior spots are blocked or cramped, search INSIDE the build (rooms & open yards/courtyards)
      if (!found) {
        const scanMinX = Math.max(boundMin, Math.floor(minX));
        const scanMaxX = Math.min(boundMax, Math.ceil(maxX));
        const scanMinZ = Math.max(boundMin, Math.floor(minZ));
        const scanMaxZ = Math.min(boundMax, Math.ceil(maxZ));
        const scanMaxY = Math.min(maxY, 16);
        const stepX = Math.max(1, Math.floor((scanMaxX - scanMinX + 1) / 36));
        const stepZ = Math.max(1, Math.floor((scanMaxZ - scanMinZ + 1) / 36));
        let bestScore = -Infinity;
        let bestDirX = 0;
        let bestDirZ = -1;

        for (let ix = scanMinX; ix <= scanMaxX; ix += stepX) {
          for (let iz = scanMinZ; iz <= scanMaxZ; iz += stepZ) {
            const levels = collectStandingLevels(ix, iz, curBlocks, scanMaxY);
            for (const standY of levels) {
              if (!hasStandingSpaceAt(ix, standY, iz, curBlocks)) continue;
              // Require a real floor underneath (either ground y=0 or a solid block below)
              const supported =
                standY <= 0.05 ||
                isAabbBlocked(ix, standY - 0.12, iz, PLAYER_RADIUS * 0.85, 0.14, curBlocks);
              if (!supported) continue;

              let openAdj = 0;
              let dirSumX = 0;
              let dirSumZ = 0;
              for (const [dx, dz] of cardinals) {
                if (hasStandingSpaceAt(ix + dx, standY, iz + dz, curBlocks)) {
                  openAdj++;
                  // Bonus direction if 2 blocks ahead is also clear
                  const weight = hasStandingSpaceAt(ix + dx * 2, standY, iz + dz * 2, curBlocks) ? 2 : 1;
                  dirSumX += dx * weight;
                  dirSumZ += dz * weight;
                }
              }
              const indoor = hasCeilingAbove(ix, standY, iz, curBlocks, maxY);
              const distCenter = Math.hypot(ix - cx, iz - cz);
              // Strongly prefer spacious rooms/yards (openAdj >= 2), indoor or ground-level courtyards, close to center
              const score =
                openAdj * 14 +
                (openAdj >= 3 ? 12 : openAdj >= 2 ? 6 : -10) +
                (indoor ? 10 : standY <= 1.1 ? 8 : -2) -
                standY * 1.1 -
                distCenter * 0.25;

              if (score > bestScore) {
                bestScore = score;
                spawnX = ix;
                spawnY = standY;
                spawnZ = iz;
                found = true;
                foundInside = true;
                if (Math.hypot(dirSumX, dirSumZ) > 0.1) {
                  bestDirX = dirSumX;
                  bestDirZ = dirSumZ;
                } else {
                  bestDirX = 0;
                  bestDirZ = -1;
                }
              }
            }
          }
        }
        if (foundInside) {
          insideYaw = Math.atan2(-bestDirX, -bestDirZ);
        }
      }

      if (!found) {
        // 3) Guaranteed safe elevated fallback only when zero standing spaces exist anywhere
        spawnX = THREE.MathUtils.clamp(cx, boundMin, boundMax);
        spawnZ = THREE.MathUtils.clamp(maxZ + 2, boundMin, boundMax);
        spawnY = maxY + 1.05;
      }

      if (foundInside) {
        return { x: spawnX, y: spawnY, z: spawnZ, yaw: insideYaw, pitch: -0.04 };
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
      const hit = raycastVoxelsDDA(
        previewRaycaster.ray.origin,
        previewRaycaster.ray.direction,
        INTERACT_REACH,
        curBlocks,
        -GRID_HALF,
        GRID_HALF - 1,
        0,
        MAX_HEIGHT,
        -GRID_HALF,
        GRID_HALF - 1,
        shapeCache,
        connectCache,
      );
      let nextKey: string | null = null;
      let nextPrompt = '';

      if (hit) {
        const rawId = curBlocks[hit.blockKey];
        if (isPreviewInteractableBlockId(rawId) && rawId) {
          const label = getInteractPromptLabel(rawId);
          if (label) {
            nextKey = hit.blockKey;
            nextPrompt = label;
          }
        }
      }

      previewTargetKey = nextKey;
      if (nextKey) {
        const [bx, by, bz] = parseBlockKey(nextKey);
        const rawId = curBlocks[nextKey];
        if (rawId) {
          const shape = shapeCache.getShape(rawId, connectCache.get(nextKey));
          previewOutline.geometry = shape.line2Geo;
          previewOutlineOccluded.geometry = shape.line2Geo;
        } else {
          previewOutline.geometry = cubeLine2Geo;
          previewOutlineOccluded.geometry = cubeLine2Geo;
        }
        previewOutline.position.set(bx, by + 0.5, bz);
        previewOutlineOccluded.position.set(bx, by + 0.5, bz);
        previewOutline.visible = true;
        previewOutlineOccluded.visible = true;
      } else {
        previewOutline.visible = false;
        previewOutlineOccluded.visible = false;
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
      if (!isPreviewInteractableBlockId(rawId)) return;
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
      if (!previewActive || isContextLost) return;
      const now = performance.now();
      const dt = Math.min((now - previewLastTime) / 1000, 0.05);
      previewLastTime = now;
      if (autoJumpCooldown > 0) autoJumpCooldown -= dt;

      const paused = Boolean(propsRef.current.previewPaused);
      const curBlocks = propsRef.current.blocks;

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

      const sinY = Math.sin(playerState.yaw);
      const cosY = Math.cos(playerState.yaw);

      if (isFreeCam) {
        const isSprinting = !paused && (pressedKeys.has('ControlLeft') || pressedKeys.has('ControlRight'));
        const speed = isSprinting ? FLY_SPRINT_SPEED : FLY_SPEED;
        const vertSpeed = isSprinting ? FLY_VERT_SPRINT_SPEED : FLY_VERT_SPEED;
        const desiredVx = (-sinY * moveFwd + cosY * moveRight) * speed;
        const desiredVz = (-cosY * moveFwd - sinY * moveRight) * speed;
        let moveUp = 0;
        if (!paused) {
          if (pressedKeys.has('Space') || touchJumpRef.current) moveUp += 1;
          if (pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight') || touchDescendRef.current) moveUp -= 1;
        }
        const desiredVy = moveUp * vertSpeed;

        playerState.vx = THREE.MathUtils.damp(playerState.vx, desiredVx, 11, dt);
        playerState.vz = THREE.MathUtils.damp(playerState.vz, desiredVz, 11, dt);
        playerState.vy = THREE.MathUtils.damp(playerState.vy, desiredVy, 11, dt);

        const boundMin = -GRID_HALF + 0.5;
        const boundMax = GRID_HALF - 1.5;
        playerState.x = THREE.MathUtils.clamp(playerState.x + playerState.vx * dt, boundMin, boundMax);
        playerState.z = THREE.MathUtils.clamp(playerState.z + playerState.vz * dt, boundMin, boundMax);
        playerState.y = THREE.MathUtils.clamp(playerState.y + playerState.vy * dt, 0, MAX_HEIGHT + 12);
        playerState.eyeHeight = THREE.MathUtils.damp(playerState.eyeHeight, PLAYER_EYE_STAND, 14, dt);
        playerState.bobAmp = 0;
        playerState.onGround = false;

        camera.position.set(playerState.x, playerState.y + playerState.eyeHeight, playerState.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(playerState.pitch, playerState.yaw, 0);

        previewOutline.visible = false;
        previewOutlineOccluded.visible = false;
        if (previewPromptRef.current && previewPromptText !== '') {
          previewPromptText = '';
          previewPromptRef.current.textContent = '';
          previewPromptRef.current.style.opacity = '0';
        }

        if (!paused) {
          const lockedNow = document.pointerLockElement === renderer.domElement;
          const useCenterAim = lockedNow || isMobileOrTablet;
          if (useCenterAim) {
            const target = computeTargetCoordFromNdc(0, 0, true);
            applyHover(target, true);
          } else if (pointerInsideCanvas && !previewDragActive) {
            const rect = renderer.domElement.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              const nx = ((lastClientX - rect.left) / rect.width) * 2 - 1;
              const ny = -((lastClientY - rect.top) / rect.height) * 2 + 1;
              applyHover(computeTargetCoordFromNdc(nx, ny, true), true);
            }
          }
        }

        if (isContextLost || renderer.getContext().isContextLost()) {
          isContextLost = true;
          setContextLost(true);
          return;
        }
        updateDynamicAtmosphere(now);
        renderer.autoClear = true;
        try {
          renderer.render(scene, camera);
        } catch {
          isContextLost = true;
          setContextLost(true);
          return;
        }

        if (isSoftwareGl) {
          afterDraw(previewTick, true);
        } else {
          previewRafId = requestAnimationFrame(previewTick);
        }
        return;
      }

      const isSneaking = !paused && (pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight'));
      const isSprinting = !paused && !isSneaking && (pressedKeys.has('ControlLeft') || pressedKeys.has('ControlRight'));
      const curHeight = isSneaking ? PLAYER_HEIGHT_SNEAK : PLAYER_HEIGHT_STAND;
      const targetEye = isSneaking ? PLAYER_EYE_SNEAK : PLAYER_EYE_STAND;

      const speed = isSneaking ? PLAYER_SNEAK_SPEED : isSprinting ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;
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

      if (isContextLost || renderer.getContext().isContextLost()) {
        isContextLost = true;
        setContextLost(true);
        return;
      }
      renderer.autoClear = true;
      try {
        renderer.render(scene, camera);
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(handController.scene, handController.camera);
        renderer.autoClear = true;
      } catch {
        isContextLost = true;
        setContextLost(true);
        return;
      }

      if (isSoftwareGl) {
        afterDraw(previewTick, true);
      } else {
        previewRafId = requestAnimationFrame(previewTick);
      }
    };

    const renderImmediate = () => {
      if (isContextLost || renderer.getContext().isContextLost()) {
        isContextLost = true;
        setContextLost(true);
        return;
      }
      updateDynamicAtmosphere(performance.now());
      try {
        if (previewActive && !isFreeCam) {
          renderer.autoClear = true;
          renderer.render(scene, camera);
          renderer.autoClear = false;
          renderer.clearDepth();
          renderer.render(handController.scene, handController.camera);
          renderer.autoClear = true;
        } else {
          renderer.autoClear = true;
          renderer.render(scene, camera);
        }
      } catch {
        isContextLost = true;
        setContextLost(true);
      }
    };

    const syncSizeNow = (w?: number, h?: number, redraw = false) => {
      const nextW = Math.max(Math.floor(w ?? container.clientWidth), 1);
      const nextH = Math.max(Math.floor(h ?? container.clientHeight), 1);
      if ((nextW <= 1 || nextH <= 1) && lastCanvasW > 1 && lastCanvasH > 1) return;
      if (nextW === lastCanvasW && nextH === lastCanvasH) return;
      lastCanvasW = nextW;
      lastCanvasH = nextH;
      const aspect = nextW / nextH;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      handController.resize(aspect);
      renderer.setSize(nextW, nextH, false);
      indicatorLineMat.resolution.set(nextW, nextH);
      indicatorWireOccludedMat.resolution.set(nextW, nextH);
      previewOutlineMat.resolution.set(nextW, nextH);
      previewOutlineOccludedMat.resolution.set(nextW, nextH);
      if (redraw) renderImmediate();
    };

    const setPreviewCameraMode = (nextMode: 'fps' | 'free') => {
      if (!previewActive) {
        isFreeCam = false;
        return;
      }
      const nextFree = nextMode === 'free';
      if (nextFree === isFreeCam) return;
      isFreeCam = nextFree;
      pressedKeys.clear();
      touchMoveRef.current.x = 0;
      touchMoveRef.current.y = 0;
      touchJumpRef.current = false;
      touchDescendRef.current = false;
      resetPreviewDrag();
      playerState.vx = 0;
      playerState.vy = 0;
      playerState.vz = 0;
      lastHoverSig = '';

      if (isFreeCam) {
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock?.();
        }
        setPointerLocked(false);
        playerState.onGround = false;
        playerState.bobAmp = 0;
        previewOutline.visible = false;
        previewOutlineOccluded.visible = false;
        previewTargetKey = null;
        previewPromptText = '';
        if (previewPromptRef.current) {
          previewPromptRef.current.textContent = '';
          previewPromptRef.current.style.opacity = '0';
        }
        if (previewCrosshairRef.current) {
          previewCrosshairRef.current.dataset.interact = 'false';
        }
        selectionGroup.visible = true;
        updateIndicatorStyle();
      } else {
        indicatorGroup.visible = false;
        selectionOutlineGroup.visible = false;
        dropGuide.visible = false;
        pasteGhostGroup.visible = false;
        selectionGroup.visible = false;
        playerState.onGround = false;
        handController.resetEquip();
      }
      renderImmediate();
    };

    const setPreviewMode = (active: boolean) => {
      if (active === previewActive) return;
      clearPreviewExitSchedule();
      previewActive = active;
      isFreeCam = active && propsRef.current.previewCameraMode === 'free';
      pressedKeys.clear();
      touchMoveRef.current.x = 0;
      touchMoveRef.current.y = 0;
      touchJumpRef.current = false;
      touchDescendRef.current = false;
      resetPreviewDrag();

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
        selectionOutlineGroup.visible = false;
        dropGuide.visible = false;
        pasteGhostGroup.visible = false;
        selectionGroup.visible = isFreeCam;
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
        playerState.onGround = !isFreeCam;
        playerState.eyeHeight = PLAYER_EYE_STAND;
        playerState.bobPhase = 0;
        playerState.bobAmp = 0;

        camera.fov = 70;
        camera.near = 0.05;
        camera.far = savedEditorFar;
        camera.updateProjectionMatrix();
        syncSizeNow(undefined, undefined, false);
        handController.resetEquip();

        previewLastTime = performance.now();
        previewTargetKey = null;
        previewPromptText = '';
        lastHoverSig = '';
        if (previewPromptRef.current) {
          previewPromptRef.current.textContent = '';
          previewPromptRef.current.style.opacity = '0';
        }
        if (previewCrosshairRef.current) {
          previewCrosshairRef.current.dataset.interact = 'false';
        }
        previewTick();
      } else {
        camTransition = null;
        cancelAnimationFrame(previewRafId);
        cancelAnimationFrame(frameRafId);
        window.clearTimeout(previewTimeoutId);
        window.clearTimeout(frameTimeoutId);
        renderBusy = false;
        renderDirty = false;
        lastTime = performance.now();

        previewOutline.visible = false;
        previewOutlineOccluded.visible = false;
        indicatorGroup.visible = false;
        selectionOutlineGroup.visible = false;
        dropGuide.visible = false;
        pasteGhostGroup.visible = false;
        previewTargetKey = null;
        previewPromptText = '';
        if (previewPromptRef.current) {
          previewPromptRef.current.textContent = '';
          previewPromptRef.current.style.opacity = '0';
        }
        if (previewCrosshairRef.current) {
          previewCrosshairRef.current.dataset.interact = 'false';
        }
        handController.resetEquip();
        isFreeCam = false;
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

        // Silence OrbitControls change event and clear any residual damping velocity on exit
        suppressOrbitChange = true;
        const prevDamping = controls.enableDamping;
        controls.enableDamping = false;
        controls.enabled = true;
        controls.update();
        controls.enableDamping = prevDamping;
        suppressOrbitChange = false;
        lastOrbitFacing = null;
        lastOrbitVertical = null;
        prevCamDist = camera.position.distanceTo(controls.target);

        selectionGroup.visible = true;
        gridGroup.visible = propsRef.current.showGrid;
        lastHoverSig = '';

        // Resize + redraw synchronously before paint to eliminate wrong-aspect/FOV flash
        syncSizeNow(undefined, undefined, false);
        renderImmediate();

        // Settle canvas size after layout, exitFullscreen(), and orientation.unlock() animations finish
        const settleSize = () => {
          if (disposed || isContextLost || previewActive) return;
          syncSizeNow(undefined, undefined, true);
        };
        previewExitRafA = requestAnimationFrame(() => {
          previewExitRafA = 0;
          settleSize();
          previewExitRafB = requestAnimationFrame(() => {
            previewExitRafB = 0;
            settleSize();
          });
        });
        previewExitTimers = [
          window.setTimeout(settleSize, 180),
          window.setTimeout(settleSize, 400),
        ];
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
      if (previewActive || isContextLost) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameRafId = requestAnimationFrame(() => {
        if (previewActive || isContextLost) {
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
        if (camera.position.y < CAM_MIN_Y) {
          camera.position.y = CAM_MIN_Y;
        }
        const curCamDist = camera.position.distanceTo(controls.target);
        if (!wasTransitioning && curCamDist < 2.5 && curCamDist < prevCamDist - 0.005) {
          // Keep touch pinch-zoom gliding forward into rooms instead of slowing to a stop at controls.target
          const push = prevCamDist - curCamDist;
          camera.getWorldDirection(_glideForward).normalize();
          controls.target.addScaledVector(_glideForward, push);
          if (controls.target.y < 0) controls.target.y = 0;
          prevCamDist = camera.position.distanceTo(controls.target);
        } else {
          prevCamDist = curCamDist;
        }
        if ((didChange || !document.hidden) && !isSoftwareGl) {
          renderDirty = true;
        }
        if (isContextLost || renderer.getContext().isContextLost()) {
          isContextLost = true;
          renderBusy = false;
          renderDirty = false;
          setContextLost(true);
          return;
        }
        updateDynamicAtmosphere(now);
        try {
          renderer.render(scene, camera);
        } catch {
          isContextLost = true;
          renderBusy = false;
          renderDirty = false;
          setContextLost(true);
          return;
        }
        const done = () => {
          renderBusy = false;
          if (renderDirty && !previewActive && !isContextLost && !document.hidden) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('start', () => {
      camTransition = null;
    });
    controls.addEventListener('change', () => {
      if (previewActive || suppressOrbitChange) return;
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

    const MOBILE_SHADOW_BLOCK_LIMIT = 6000;
    function updateMobileShadowBudget(targetBlocks: Record<string, string>) {
      if (isSoftwareGl || !isMobileOrTablet) return;
      let count = 0;
      for (const k in targetBlocks) {
        if (targetBlocks[k]) count++;
        if (count > MOBILE_SHADOW_BLOCK_LIMIT) break;
      }
      const nextCast = count <= MOBILE_SHADOW_BLOCK_LIMIT;
      if (keyLight.castShadow !== nextCast) {
        keyLight.castShadow = nextCast;
        renderer.shadowMap.needsUpdate = true;
      }
    }

    function syncBlocks() {
      const targetBlocks = propsRef.current.blocks;
      let changed = false;
      let shadowChanged = false;

      if (!hasSyncedOnce) {
        hasSyncedOnce = true;
        updateMobileShadowBudget(targetBlocks);
        connectCache = getBlockConnectMap(targetBlocks);
        shadowChanged = chunkMesher.rebuildAll(targetBlocks, connectCache);
        prevBlocksSnapshot = targetBlocks;
        changed = true;
        if (shadowChanged && keyLight.castShadow) renderer.shadowMap.needsUpdate = true;
        requestRender();
        return;
      }

      if (targetBlocks === prevBlocksSnapshot) return;
      updateMobileShadowBudget(targetBlocks);

      // Diff changed keys (fast O(N) string reference check)
      const changedKeys: string[] = [];
      for (const key in prevBlocksSnapshot) {
        if (prevBlocksSnapshot[key] !== targetBlocks[key]) {
          changedKeys.push(key);
          if (changedKeys.length > 64) break;
        }
      }
      if (changedKeys.length <= 64) {
        for (const key in targetBlocks) {
          if (!(key in prevBlocksSnapshot)) {
            changedKeys.push(key);
            if (changedKeys.length > 64) break;
          }
        }
      }

      const oldSnapshot = prevBlocksSnapshot;
      prevBlocksSnapshot = targetBlocks;

      if (changedKeys.length > 0 && changedKeys.length <= 64) {
        // Fast O(1) incremental chunk rebuild: only rebuilds affected 16×16×16 chunk(s)
        const affected = new Set<string>();
        let hasChestChange = false;
        for (const k of changedKeys) {
          affected.add(k);
          const prevId = oldSnapshot[k];
          const nextId = targetBlocks[k];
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
          // Propagate vertical column updates for stacked plants (bamboo leaf heights, kelp tips, vines, dripleaf)
          const plantGroup =
            (nextId && getStackablePlantGroup(nextId)) ||
            (prevId && getStackablePlantGroup(prevId)) ||
            null;
          if (plantGroup === 'bamboo' || plantGroup === 'big_dripleaf' || plantGroup === 'small_dripleaf') {
            for (let dy = cy - 1; dy >= 0; dy--) {
              const nk = `${cx},${dy},${cz}`;
              if (!targetBlocks[nk] || getStackablePlantGroup(targetBlocks[nk]) !== plantGroup) break;
              affected.add(nk);
            }
            for (let dy = cy + 1; dy <= MAX_HEIGHT; dy++) {
              const nk = `${cx},${dy},${cz}`;
              if (!targetBlocks[nk] || getStackablePlantGroup(targetBlocks[nk]) !== plantGroup) break;
              affected.add(nk);
            }
          }
          // Propagate vertical column updates for pointed dripstone thickness stages (tip/frustum/middle/base/merge)
          const isDripstoneChange =
            (nextId && parseBlockSpec(nextId).baseId === 'minecraft:pointed_dripstone') ||
            (prevId && parseBlockSpec(prevId).baseId === 'minecraft:pointed_dripstone');
          if (isDripstoneChange) {
            for (let dy = cy - 1; dy >= 0; dy--) {
              const nk = `${cx},${dy},${cz}`;
              if (!targetBlocks[nk] || parseBlockSpec(targetBlocks[nk]).baseId !== 'minecraft:pointed_dripstone') break;
              affected.add(nk);
            }
            for (let dy = cy + 1; dy <= MAX_HEIGHT; dy++) {
              const nk = `${cx},${dy},${cz}`;
              if (!targetBlocks[nk] || parseBlockSpec(targetBlocks[nk]).baseId !== 'minecraft:pointed_dripstone') break;
              affected.add(nk);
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
        shadowChanged = chunkMesher.updateKeys(affected, targetBlocks, connectCache);
        changed = true;
      } else if (changedKeys.length > 64) {
        // Bulk path (project load, large paste, big undo/redo)
        connectCache = getBlockConnectMap(targetBlocks);
        shadowChanged = chunkMesher.rebuildAll(targetBlocks, connectCache);
        changed = true;
      }

      if (shadowChanged) {
        renderer.shadowMap.needsUpdate = true;
      }
      if (changed) {
        if (propsRef.current.selectedKeys.length > 0) {
          syncSelection();
        }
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
        const shape = shapeCache.getShape(rawId, connectCache.get(key));
        const wire = new THREE.LineSegments(shape.outlineGeo, selectLineMat);
        wire.position.set(x, y + 0.5, z);
        wire.renderOrder = 10;
        selectionGroup.add(wire);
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
      const isMoveMode = propsRef.current.mode === 'move';
      ghostEdgesMat.color.set(isMoveMode ? '#4f46e5' : '#059669');
      ghostBoundsMat.color.set(isMoveMode ? '#818cf8' : '#10b981');
      const clip = isMoveMode ? (propsRef.current.movePreview ?? []) : propsRef.current.clipboard;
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

    function getEffectiveFacing(forceAuto = false): BlockFacing {
      return forceAuto || propsRef.current.autoFace ? getCameraFacing() : propsRef.current.facing;
    }

    function getEffectiveVertical(normalY: number, forceAuto = false): BlockVertical {
      const id = propsRef.current.selectedBlockId;
      const effAuto = forceAuto || propsRef.current.autoFace;
      if (id === 'minecraft:hopper') {
        if (!effAuto) return propsRef.current.manualVertical;
        return Math.abs(normalY) < 0.5 ? 'none' : 'down';
      }
      const def = BLOCK_MAP.get(id);
      if (!def?.verticalRotatable) return 'none';
      if (!effAuto) return propsRef.current.manualVertical;
      camera.getWorldDirection(_camDir);
      // Match real Minecraft placement: head faces UP when looking down at floor/top,
      // DOWN when looking up or clicking an underside, otherwise sideways toward the camera.
      if (normalY < -0.5 || _camDir.y > 0.45) return 'down';
      if (_camDir.y < -0.45 || (normalY > 0.5 && _camDir.y < -0.3)) return 'up';
      return 'none';
    }

    function getEffectiveAxis(nx: number, nz: number, forceAuto = false): BlockAxis {
      if (!isAxisRotatableId(propsRef.current.selectedBlockId)) return 'y';
      if (forceAuto || propsRef.current.autoFace) {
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
      forceAuto = false,
    ) {
      const m = propsRef.current.mode;
      if (m !== 'select') cancelDragSelect();
      if (m !== 'place') attachFace.visible = false;
      const effAuto = forceAuto || isFreeCam || propsRef.current.autoFace;
      const selId = propsRef.current.selectedBlockId;
      const def = selId ? BLOCK_MAP.get(selId) : undefined;
      const isStair = def?.shape === 'stairs';
      const isSlab = selId ? isSlabBlockId(selId) : false;
      const isHopper = selId === 'minecraft:hopper';
      const isAxis = selId ? isAxisRotatableId(selId) : false;
      const curFacing = getEffectiveFacing(effAuto);
      const showDirPreview = (m === 'place' || m === 'replace') && Boolean(selId);
      const curHalf: BlockHalf = showDirPreview && (isStair || isSlab) ? (halfOverride ?? lastHalf) : 'bottom';
      const curVertical: BlockVertical =
        showDirPreview && (def?.verticalRotatable || isHopper)
          ? effAuto
            ? (verticalOverride ?? lastVertical)
            : propsRef.current.manualVertical
          : 'none';
      const curAxis: BlockAxis = showDirPreview && isAxis ? (axisOverride ?? lastAxis) : 'y';

      const isBed = def?.shape === 'bed';
      facingArrow.visible = showDirPreview && !isSlab;
      stairPreviewGroup.visible = showDirPreview && isStair;
      slabPreviewMesh.visible = showDirPreview && isSlab;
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
      } else if (slabPreviewMesh.visible) {
        const isTop = curHalf === 'top';
        slabPreviewMesh.position.set(0, isTop ? 0.25 : -0.25, 0);
        stairPrevMat.color.set(m === 'replace' ? '#22d3ee' : isTop ? '#fbbf24' : '#38bdf8');
      }

      const dirLabel = isAxis
        ? `AXIS ${curAxis.toUpperCase()}`
        : curVertical !== 'none'
        ? curVertical.toUpperCase()
        : isSlab
        ? curHalf === 'top'
          ? 'TOP'
          : 'BOTTOM'
        : isStair && curHalf === 'top'
        ? `${curFacing.toUpperCase()} · TOP`
        : curFacing.toUpperCase();
      const nextLabel =
        m === 'interact'
          ? 'INTERACT'
          : m === 'move'
          ? 'MOVE'
          : m === 'replace'
          ? `REPLACE · ${dirLabel}`
          : dirLabel;
      if (nextLabel !== lastLabelKey) {
        lastLabelKey = nextLabel;
        orientLabelRef.current = nextLabel;
        if (orientRef.current) {
          orientRef.current.textContent =
            m === 'interact' || m === 'move'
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
        indicatorLineMat.color.setHex(0xffffff);
        indicatorLineMat.opacity = 0.82;
        indicatorFillMat.color.set('#ffffff');
        indicatorFillMat.opacity = 0;
        dropGuideMat.color.set('#38bdf8');
      } else if (m === 'delete') {
        indicatorLineMat.color.set('#dc2626');
        indicatorLineMat.opacity = 0.85;
        indicatorFillMat.color.set('#fb7185');
        indicatorFillMat.opacity = 0.12;
        dropGuideMat.color.set('#e11d48');
      } else if (m === 'replace') {
        indicatorLineMat.color.set('#0284c7');
        indicatorLineMat.opacity = 0.82;
        indicatorFillMat.color.set('#22d3ee');
        indicatorFillMat.opacity = isStair || isSlab ? 0.04 : 0.07;
        arrowMat.color.set('#06b6d4');
        dropGuideMat.color.set('#06b6d4');
      } else if (m === 'select') {
        indicatorLineMat.color.set('#d97706');
        indicatorLineMat.opacity = 0.85;
        indicatorFillMat.color.set('#fbbf24');
        indicatorFillMat.opacity = 0.09;
        dropGuideMat.color.set('#d97706');
      } else if (m === 'paste') {
        indicatorLineMat.color.set('#059669');
        indicatorLineMat.opacity = 0.82;
        indicatorFillMat.color.set('#34d399');
        indicatorFillMat.opacity = 0.08;
        dropGuideMat.color.set('#059669');
      } else if (m === 'move') {
        indicatorLineMat.color.set('#6366f1');
        indicatorLineMat.opacity = 0.85;
        indicatorFillMat.color.set('#818cf8');
        indicatorFillMat.opacity = 0.09;
        dropGuideMat.color.set('#6366f1');
      } else if (m === 'rotate') {
        indicatorLineMat.color.set('#9333ea');
        indicatorLineMat.opacity = 0.82;
        indicatorFillMat.color.set('#c084fc');
        indicatorFillMat.opacity = 0.09;
        dropGuideMat.color.set('#9333ea');
      } else {
        const highlightTop = (isStair || isSlab) && curHalf === 'top';
        indicatorLineMat.color.set(highlightTop ? '#d97706' : '#ffffff');
        indicatorLineMat.opacity = highlightTop ? 0.82 : 0.78;
        indicatorFillMat.color.set(highlightTop ? '#fbbf24' : '#38bdf8');
        indicatorFillMat.opacity = isStair || isSlab ? 0.02 : 0.05;
        bedHeadLineMat.color.set(highlightTop ? '#d97706' : '#0284c7');
        arrowMat.color.set(highlightTop ? '#d97706' : '#0284c7');
        dropGuideMat.color.set(highlightTop ? '#d97706' : '#0284c7');
      }
      const activeGhostCount =
        m === 'move' ? (propsRef.current.movePreview?.length ?? 0) : propsRef.current.clipboard.length;
      pasteGhostGroup.visible = (m === 'paste' || m === 'move') && indicatorGroup.visible && activeGhostCount > 0;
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
      setPreviewCameraMode,
      triggerPreviewInteract,
    };
    if (cameraPresetRef) {
      cameraPresetRef.current = setCameraPreset;
    }

    const raycaster = new THREE.Raycaster();
    let lastCoordKey = '';

    function computeTargetCoordFromNdc(
      ndcX: number,
      ndcY: number,
      forceAuto = false,
    ): {
      coord: [number, number, number];
      hitBlockKey: string | null;
      ctx: PlacementContext;
    } | null {
      _pointerNdc.x = ndcX;
      _pointerNdc.y = ndcY;

      const curMode = propsRef.current.mode;
      const selIdForRay = propsRef.current.selectedBlockId;
      const preferInnerWaterlogged =
        curMode === 'delete' ||
        curMode === 'select' ||
        curMode === 'rotate' ||
        curMode === 'interact' ||
        (curMode === 'place' && (isWaterloggablePlantId(selIdForRay) || Boolean(getTallPlantUpgradeId(selIdForRay))));
      raycaster.setFromCamera(_pointerNdc, camera);
      const voxelHit = raycastVoxelsDDA(
        raycaster.ray.origin,
        raycaster.ray.direction,
        420,
        propsRef.current.blocks,
        -GRID_HALF,
        GRID_HALF - 1,
        0,
        MAX_HEIGHT,
        -GRID_HALF,
        GRID_HALF - 1,
        shapeCache,
        connectCache,
        preferInnerWaterlogged,
      );
      if ((curMode === 'place' || curMode === 'replace') && !propsRef.current.selectedBlockId) {
        return null;
      }
      const effFacing = getEffectiveFacing(forceAuto);

      if (voxelHit) {
        const { x, y, z, blockKey, isTall, normal, point } = voxelHit;
        if (curMode === 'replace') {
          const [bx, by, bz] = parseBlockKey(blockKey);
          let half: BlockHalf = 'bottom';
          if (normal[1] < -0.5) {
            half = 'top';
          } else if (Math.abs(normal[1]) < 0.5) {
            if (point.y - by >= 0.5) half = 'top';
          }
          const vertical = getEffectiveVertical(normal[1], forceAuto);
          const axis = getEffectiveAxis(normal[0], normal[2], forceAuto);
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
        if (curMode === 'place') {
          const hitRawId = propsRef.current.blocks[blockKey];
          const pottedForSelected = getPottedBlockIdForPlant(propsRef.current.selectedBlockId);
          if (
            hitRawId &&
            pottedForSelected &&
            isFlowerPotBlockId(hitRawId) &&
            parseBlockSpec(hitRawId).baseId !== pottedForSelected
          ) {
            const [bx, by, bz] = parseBlockKey(blockKey);
            return {
              coord: [bx, by, bz],
              hitBlockKey: blockKey,
              ctx: { normal: [0, 1, 0], facing: effFacing, half: 'bottom', vertical: 'none', axis: 'y' },
            };
          }
          if (
            hitRawId &&
            isSlabBlockId(propsRef.current.selectedBlockId) &&
            isSlabBlockId(hitRawId)
          ) {
            const hitSpec = parseBlockSpec(hitRawId);
            const canMergeSlab =
              !hitSpec.double &&
              hitSpec.baseId === propsRef.current.selectedBlockId;
            if (canMergeSlab) {
              const [bx, by, bz] = parseBlockKey(blockKey);
              return {
                coord: [bx, by, bz],
                hitBlockKey: blockKey,
                ctx: { normal, facing: effFacing, half: hitSpec.half, vertical: 'none', axis: 'y' },
              };
            }
          }
          const selId = propsRef.current.selectedBlockId;
          const isPlainWaterSpec = (r: string | undefined): boolean => {
            if (!r) return false;
            const b = parseBlockSpec(r).baseId;
            return b === 'minecraft:water' || b === 'minecraft:flowing_water';
          };
          const selIsPlainWater = selId === 'minecraft:water' || selId === 'minecraft:flowing_water';
          // Holding a waterloggable sea plant and clicking a water block -> place INSIDE water
          if (hitRawId && isPlainWaterSpec(hitRawId) && isWaterloggablePlantId(selId)) {
            const [bx, by, bz] = parseBlockKey(blockKey);
            let ty = by;
            if (normal[1] > 0.5) {
              while (ty > 0 && isPlainWaterSpec(propsRef.current.blocks[makeBlockKey(bx, ty - 1, bz)])) {
                ty--;
              }
            }
            if (selId === 'minecraft:seagrass' && ty > 0) {
              const belowKey = makeBlockKey(bx, ty - 1, bz);
              const belowRaw = propsRef.current.blocks[belowKey];
              if (belowRaw) {
                const belowSp = parseBlockSpec(belowRaw);
                if (belowSp.baseId === 'minecraft:seagrass' && belowSp.waterlogged) {
                  return {
                    coord: [bx, ty - 1, bz],
                    hitBlockKey: belowKey,
                    ctx: { normal: [0, 1, 0], facing: belowSp.facing, half: 'bottom', vertical: 'none', axis: 'y' },
                  };
                }
              }
            }
            const targetKey = makeBlockKey(bx, ty, bz);
            return {
              coord: [bx, ty, bz],
              hitBlockKey: targetKey,
              ctx: { normal, facing: effFacing, half: 'bottom', vertical: 'none', axis: 'y' },
            };
          }
          // Holding water and clicking a dry waterloggable plant -> waterlog it
          if (
            hitRawId &&
            selIsPlainWater &&
            isWaterloggablePlantId(hitRawId) &&
            !parseBlockSpec(hitRawId).waterlogged
          ) {
            const [bx, by, bz] = parseBlockKey(blockKey);
            return {
              coord: [bx, by, bz],
              hitBlockKey: blockKey,
              ctx: { normal: [0, 1, 0], facing: effFacing, half: 'bottom', vertical: 'none', axis: 'y' },
            };
          }
          // Same-cell stacking (snow layers, candles, sea pickles, turtle eggs, pink petals, wildflowers, leaf litter)
          const sameCellMax = getSameCellStackMax(selId);
          if (hitRawId && sameCellMax > 0) {
            const hitSpec = parseBlockSpec(hitRawId);
            if (hitSpec.baseId === selId && (hitSpec.count ?? 1) < sameCellMax) {
              const [bx, by, bz] = parseBlockKey(blockKey);
              return {
                coord: [bx, by, bz],
                hitBlockKey: blockKey,
                ctx: { normal: [0, 1, 0], facing: hitSpec.facing, half: 'bottom', vertical: 'none', axis: 'y' },
              };
            }
          }
          const tallUpgradeId = getTallPlantUpgradeId(selId);
          if (hitRawId && tallUpgradeId) {
            const hitSpec = parseBlockSpec(hitRawId);
            if (hitSpec.baseId === selId) {
              const [bx, by, bz] = parseBlockKey(blockKey);
              return {
                coord: [bx, by, bz],
                hitBlockKey: blockKey,
                ctx: { normal: [0, 1, 0], facing: hitSpec.facing, half: 'bottom', vertical: 'none', axis: 'y' },
              };
            }
          }
        }
        const hitRawId = propsRef.current.blocks[blockKey];
        const isBed = Boolean(hitRawId && BLOCK_MAP.get(parseBlockSpec(hitRawId).baseId)?.shape === 'bed');
        const baseX = isBed ? Math.floor(point.x - normal[0] * 0.01 + 0.5) : x;
        const baseY = isTall
          ? Math.max(y, Math.floor(point.y - normal[1] * 0.01))
          : y;
        const baseZ = isBed ? Math.floor(point.z - normal[2] * 0.01 + 0.5) : z;
        const nx = baseX + normal[0];
        const ny = baseY + normal[1];
        const nz = baseZ + normal[2];
        if (nx < -GRID_HALF || nx >= GRID_HALF || nz < -GRID_HALF || nz >= GRID_HALF || ny < 0 || ny > MAX_HEIGHT) {
          return null;
        }
        if (curMode === 'place') {
          const selIdCur = propsRef.current.selectedBlockId;
          const adjTallUpgrade = getTallPlantUpgradeId(selIdCur);
          if (adjTallUpgrade) {
            const adjKey = makeBlockKey(nx, ny, nz);
            const adjRaw = propsRef.current.blocks[adjKey];
            if (adjRaw) {
              const adjSp = parseBlockSpec(adjRaw);
              if (adjSp.baseId === selIdCur) {
                return {
                  coord: [nx, ny, nz],
                  hitBlockKey: adjKey,
                  ctx: { normal: [0, 1, 0], facing: adjSp.facing, half: 'bottom', vertical: 'none', axis: 'y' },
                };
              }
            }
          }
          if (isVoxelCellOccupied(propsRef.current.blocks, nx, ny, nz)) {
            return null;
          }
        }
        let half: BlockHalf = 'bottom';
        if (normal[1] < -0.5) {
          half = 'top';
        } else if (Math.abs(normal[1]) < 0.5) {
          if (point.y - baseY >= 0.5) half = 'top';
        }
        const vertical = getEffectiveVertical(normal[1], forceAuto);
        const axis = getEffectiveAxis(normal[0], normal[2], forceAuto);
        return {
          coord: [nx, ny, nz],
          hitBlockKey: blockKey,
          ctx: {
            normal,
            facing: effFacing,
            half,
            vertical,
            axis,
          },
        };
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
      const groundPoint = intersectGroundPlane(raycaster.ray.origin, raycaster.ray.direction, GRID_HALF);
      if (!groundPoint) return null;
      const gx = Math.round(groundPoint.x);
      const gz = Math.round(groundPoint.z);
      if (gx < -GRID_HALF || gx >= GRID_HALF || gz < -GRID_HALF || gz >= GRID_HALF) {
        return null;
      }
      if (curMode === 'place' && isVoxelCellOccupied(propsRef.current.blocks, gx, 0, gz)) {
        return null;
      }
      return {
        coord: [gx, 0, gz],
        hitBlockKey: null,
        ctx: {
          normal: [0, 1, 0],
          facing: effFacing,
          half: 'bottom',
          vertical: getEffectiveVertical(1, forceAuto),
          axis: getEffectiveAxis(0, 0, forceAuto),
        },
      };
    }

    function computeTargetCoord(clientX: number, clientY: number): {
      coord: [number, number, number];
      hitBlockKey: string | null;
      ctx: PlacementContext;
    } | null {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      return computeTargetCoordFromNdc(ndcX, ndcY, isFreeCam);
    }

    let lastHoverSig = '';
    function applyHover(
      target: { coord: [number, number, number]; hitBlockKey?: string | null; ctx: PlacementContext } | null,
      forceAuto = false,
    ) {
      if (!target) {
        if (lastHoverSig === '') return;
        lastHoverSig = '';
        indicatorGroup.visible = false;
        selectionOutlineGroup.visible = false;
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
      const potHitRaw =
        target.hitBlockKey && target.hitBlockKey === key
          ? propsRef.current.blocks[target.hitBlockKey]
          : undefined;
      const pottedForSelected = getPottedBlockIdForPlant(propsRef.current.selectedBlockId);
      const isPotTarget =
        propsRef.current.mode === 'place' &&
        !isLockedSlot &&
        Boolean(potHitRaw && pottedForSelected && isFlowerPotBlockId(potHitRaw) && parseBlockSpec(potHitRaw).baseId !== pottedForSelected);
      const isSlabMergeTarget =
        propsRef.current.mode === 'place' &&
        !isLockedSlot &&
        !isPotTarget &&
        Boolean(
          potHitRaw &&
            isSlabBlockId(propsRef.current.selectedBlockId) &&
            isSlabBlockId(potHitRaw) &&
            (() => {
              const sp = parseBlockSpec(potHitRaw);
              return (
                !sp.double &&
                sp.baseId === propsRef.current.selectedBlockId
              );
            })(),
        );
      const selIdForHover = propsRef.current.selectedBlockId;
      const isPlainWaterRaw = (r: string | undefined): boolean => {
        if (!r) return false;
        const b = parseBlockSpec(r).baseId;
        return b === 'minecraft:water' || b === 'minecraft:flowing_water';
      };
      const isSelPlainWater = selIdForHover === 'minecraft:water' || selIdForHover === 'minecraft:flowing_water';
      const isWaterPlaceTarget =
        propsRef.current.mode === 'place' &&
        !isLockedSlot &&
        !isPotTarget &&
        !isSlabMergeTarget &&
        Boolean(potHitRaw && isPlainWaterRaw(potHitRaw) && isWaterloggablePlantId(selIdForHover));
      const isWaterlogAddTarget =
        propsRef.current.mode === 'place' &&
        !isLockedSlot &&
        !isPotTarget &&
        !isSlabMergeTarget &&
        !isWaterPlaceTarget &&
        Boolean(
          potHitRaw &&
            isSelPlainWater &&
            isWaterloggablePlantId(potHitRaw) &&
            !parseBlockSpec(potHitRaw).waterlogged,
        );
      const isWaterlogTarget = isWaterPlaceTarget || isWaterlogAddTarget;
      const tallUpgradeId = getTallPlantUpgradeId(selIdForHover);
      const isTallPlantUpgradeTarget =
        propsRef.current.mode === 'place' &&
        !isLockedSlot &&
        !isPotTarget &&
        !isSlabMergeTarget &&
        !isWaterlogTarget &&
        Boolean(
          tallUpgradeId &&
            ((potHitRaw &&
              parseBlockSpec(potHitRaw).baseId === selIdForHover &&
              (!isTwoBlockTallPlantId(tallUpgradeId)
                ? true
                : tallUpgradeId === 'minecraft:tall_seagrass'
                ? y + 1 <= MAX_HEIGHT &&
                  (isPlainWaterRaw(propsRef.current.blocks[makeBlockKey(x, y + 1, z)]) ||
                    !isVoxelCellOccupied(propsRef.current.blocks, x, y + 1, z))
                : y + 1 <= MAX_HEIGHT && !isVoxelCellOccupied(propsRef.current.blocks, x, y + 1, z))) ||
              (!propsRef.current.blocks[key] &&
                y > 0 &&
                y <= MAX_HEIGHT &&
                (() => {
                  const belowRaw = propsRef.current.blocks[makeBlockKey(x, y - 1, z)];
                  return Boolean(belowRaw && parseBlockSpec(belowRaw).baseId === selIdForHover);
                })())),
        );
      const sameCellMaxHover = getSameCellStackMax(selIdForHover);
      let sameCellCurCount = 0;
      const isSameCellStackTarget =
        propsRef.current.mode === 'place' &&
        !isLockedSlot &&
        !isPotTarget &&
        !isSlabMergeTarget &&
        !isWaterlogTarget &&
        sameCellMaxHover > 0 &&
        Boolean(
          potHitRaw &&
            (() => {
              const sp = parseBlockSpec(potHitRaw);
              sameCellCurCount = sp.count ?? 1;
              return sp.baseId === selIdForHover && sameCellCurCount < sameCellMaxHover;
            })(),
        );
      const curMode = propsRef.current.mode;
      const isBlockedTallUpgrade =
        curMode === 'place' &&
        !isLockedSlot &&
        !isPotTarget &&
        !isSlabMergeTarget &&
        !isTallPlantUpgradeTarget &&
        Boolean(potHitRaw && tallUpgradeId && parseBlockSpec(potHitRaw).baseId === selIdForHover);
      let isInvalidPlacement = isBlockedTallUpgrade;
      if (
        curMode === 'place' &&
        !isLockedSlot &&
        !isPotTarget &&
        !isSlabMergeTarget &&
        !isTallPlantUpgradeTarget &&
        !isBlockedTallUpgrade &&
        !isWaterlogAddTarget &&
        !isSameCellStackTarget
      ) {
        const selId = propsRef.current.selectedBlockId;
        const selDef = BLOCK_MAP.get(selId);
        const effAutoFace = isFreeCam || propsRef.current.autoFace;
        const hitWall = normalToWallMount(target.ctx.normal[0], target.ctx.normal[1], target.ctx.normal[2]);
        let usedWall: BlockWallMount =
          selDef?.wallMountable && !effAutoFace ? propsRef.current.manualWall : hitWall;
        if (selId === 'minecraft:pointed_dripstone') {
          if (!effAutoFace) {
            usedWall = propsRef.current.manualWall === 'ceiling' ? 'ceiling' : 'floor';
          } else if (hitWall !== 'floor' && hitWall !== 'ceiling') {
            const belowRaw = y > 0 ? propsRef.current.blocks[makeBlockKey(x, y - 1, z)] : undefined;
            const belowSp = belowRaw ? parseBlockSpec(belowRaw) : null;
            const aboveRaw = y < MAX_HEIGHT ? propsRef.current.blocks[makeBlockKey(x, y + 1, z)] : undefined;
            const aboveSp = aboveRaw ? parseBlockSpec(aboveRaw) : null;
            const canFloor =
              isSturdyFaceAt(propsRef.current.blocks, x, y - 1, z, 'top') ||
              (belowSp?.baseId === 'minecraft:pointed_dripstone' && belowSp.wall !== 'ceiling');
            const canCeiling =
              isSturdyFaceAt(propsRef.current.blocks, x, y + 1, z, 'bottom') ||
              (aboveSp?.baseId === 'minecraft:pointed_dripstone' && aboveSp.wall === 'ceiling');
            usedWall = canFloor ? 'floor' : canCeiling ? 'ceiling' : 'floor';
          }
        }
        let usedFacing = effAutoFace ? target.ctx.facing : propsRef.current.facing;
        let usedVertical = effAutoFace
          ? target.ctx.vertical
          : selDef?.verticalRotatable || selId === 'minecraft:hopper'
          ? propsRef.current.manualVertical
          : 'none';
        if (effAutoFace && selId === 'minecraft:cocoa' && hitWall !== 'floor' && hitWall !== 'ceiling') {
          usedFacing = hitWall;
        } else if (effAutoFace && selId === 'minecraft:hopper') {
          if (hitWall === 'floor' || hitWall === 'ceiling') {
            usedVertical = 'down';
          } else {
            usedVertical = 'none';
            const opp: Record<BlockFacing, BlockFacing> = { north: 'south', south: 'north', east: 'west', west: 'east' };
            usedFacing = opp[hitWall];
          }
        }
        const wlSpec =
          isWaterPlaceTarget && potHitRaw
            ? parseBlockSpec(potHitRaw)
            : null;
        const wlKind = wlSpec
          ? wlSpec.baseId === 'minecraft:flowing_water'
            ? 'flowing_water'
            : 'water'
          : undefined;
        const previewSpec = formatBlockSpec(
          selId,
          usedFacing,
          usedWall,
          target.ctx.half,
          usedVertical,
          target.ctx.axis,
          false,
          false,
          wlSpec?.depth,
          wlKind,
        );
        isInvalidPlacement = !validateBlockPlacement(previewSpec, x, y, z, propsRef.current.blocks, {
          skipOccupancy: isWaterPlaceTarget,
        }).valid;
      }
      const outlineKey =
        target.hitBlockKey && propsRef.current.blocks[target.hitBlockKey]
          ? target.hitBlockKey
          : propsRef.current.blocks[key]
          ? key
          : null;
      const existingRawId = outlineKey ? propsRef.current.blocks[outlineKey] : undefined;
      const existingConnectKey = existingRawId && outlineKey ? (connectCache.get(outlineKey)?.key ?? '') : '';
      const sig = `${key}|${outlineKey ?? ''}|${target.ctx.normal[0]},${target.ctx.normal[1]},${target.ctx.normal[2]}|${target.ctx.half}|${target.ctx.vertical}|${target.ctx.axis}|${target.ctx.facing}|${curMode}|${propsRef.current.selectedBlockId}|${propsRef.current.autoFace ? 1 : 0}|${propsRef.current.facing}|${propsRef.current.manualWall}|${propsRef.current.manualVertical}|${isLockedSlot ? 1 : 0}|${isInvalidPlacement ? 1 : 0}|${isPotTarget ? 1 : 0}|${isSlabMergeTarget ? 1 : 0}|${isTallPlantUpgradeTarget ? 1 : 0}|${isSameCellStackTarget ? sameCellCurCount : 0}|${isWaterPlaceTarget ? 1 : 0}|${isWaterlogAddTarget ? 1 : 0}|${existingRawId ?? ''}|${existingConnectKey}`;
      if (sig === lastHoverSig) return;
      lastHoverSig = sig;

      indicatorGroup.position.set(x, y + 0.5, z);
      indicatorGroup.visible = true;

      if (curMode === 'place' && !isLockedSlot && !isInvalidPlacement && !isPotTarget && !isSlabMergeTarget && !isTallPlantUpgradeTarget && !isSameCellStackTarget && !isWaterlogTarget) {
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

      const previewHalf: BlockHalf = isSlabMergeTarget
        ? target.ctx.half === 'bottom'
          ? 'top'
          : 'bottom'
        : target.ctx.half;
      lastHalf = previewHalf;
      lastVertical = target.ctx.vertical;
      lastNormalY = target.ctx.normal[1];
      lastAxis = target.ctx.axis;
      updateIndicatorStyle(previewHalf, target.ctx.vertical, target.ctx.axis, forceAuto);
      if (isLockedSlot || isInvalidPlacement) {
        indicatorLineMat.color.set('#dc2626');
        indicatorLineMat.opacity = 0.88;
        indicatorFillMat.color.set('#ef4444');
        indicatorFillMat.opacity = 0.16;
        stairPrevMat.color.set('#ef4444');
        dropGuideMat.color.set('#ef4444');
      } else if (isPotTarget) {
        indicatorLineMat.color.set('#16a34a');
        indicatorLineMat.opacity = 0.85;
        indicatorFillMat.color.set('#22c55e');
        indicatorFillMat.opacity = 0.08;
        dropGuideMat.color.set('#22c55e');
      } else if (isSlabMergeTarget) {
        indicatorLineMat.color.set('#10b981');
        indicatorLineMat.opacity = 0.88;
        indicatorFillMat.color.set('#10b981');
        indicatorFillMat.opacity = 0.06;
        stairPrevMat.color.set('#10b981');
        dropGuideMat.color.set('#10b981');
        if (orientRef.current) {
          orientRef.current.textContent = 'FULL SLAB';
        }
        lastLabelKey = 'FULL SLAB';
      } else if (isWaterlogTarget) {
        indicatorLineMat.color.set('#06b6d4');
        indicatorLineMat.opacity = 0.9;
        indicatorFillMat.color.set('#06b6d4');
        indicatorFillMat.opacity = 0.09;
        dropGuideMat.color.set('#06b6d4');
        const wlLabel = isWaterlogAddTarget ? 'WATERLOG' : 'IN WATER';
        if (orientRef.current) {
          orientRef.current.textContent = wlLabel;
        }
        lastLabelKey = wlLabel;
      } else if (isSameCellStackTarget) {
        indicatorLineMat.color.set('#10b981');
        indicatorLineMat.opacity = 0.88;
        indicatorFillMat.color.set('#10b981');
        indicatorFillMat.opacity = 0.08;
        dropGuideMat.color.set('#10b981');
        const nextCount = sameCellCurCount + 1;
        const stackLabel =
          selIdForHover === 'minecraft:snow_layer'
            ? `LAYER ${nextCount}/8`
            : `STACK ${nextCount}/${sameCellMaxHover}`;
        if (orientRef.current) {
          orientRef.current.textContent = stackLabel;
        }
        lastLabelKey = stackLabel;
      } else if (isTallPlantUpgradeTarget) {
        indicatorLineMat.color.set('#10b981');
        indicatorLineMat.opacity = 0.88;
        indicatorFillMat.color.set('#10b981');
        indicatorFillMat.opacity = 0.08;
        dropGuideMat.color.set('#10b981');
        if (orientRef.current) {
          orientRef.current.textContent = 'TALL PLANT';
        }
        lastLabelKey = 'TALL PLANT';
      }

      // Sync occluded X-ray pass color & opacity so edges hidden behind other blocks remain visible
      indicatorWireOccludedMat.color.copy(indicatorLineMat.color);
      indicatorWireOccludedMat.opacity = Math.max(0.28, indicatorLineMat.opacity * 0.42);

      // Anchor selection outline strictly on the hovered existing block and conform to its VoxelShape
      if (outlineKey && existingRawId) {
        const [ox, oy, oz] = parseBlockKey(outlineKey);
        selectionOutlineGroup.position.set(ox, oy + 0.5, oz);
        selectionOutlineGroup.visible = true;
        const shape = shapeCache.getShape(existingRawId, connectCache.get(outlineKey));
        indicatorWire.geometry = shape.line2Geo;
        indicatorWireOccluded.geometry = shape.line2Geo;
        const hideFillOnPlainPlace =
          curMode === 'place' && !isLockedSlot && !isInvalidPlacement && !isPotTarget && !isSlabMergeTarget && !isTallPlantUpgradeTarget && !isSameCellStackTarget && !isWaterlogTarget;
        if (!hideFillOnPlainPlace && indicatorFillMat.opacity > 0.001) {
          if (!shape.isFullCube) {
            indicatorShapeFill.geometry = shape.fillGeo;
            indicatorShapeFillMat.color.copy(indicatorFillMat.color);
            indicatorShapeFillMat.opacity = indicatorFillMat.opacity;
            indicatorShapeFill.visible = true;
            indicatorFill.visible = false;
          } else {
            indicatorShapeFill.visible = false;
            indicatorFill.visible = true;
          }
        } else {
          indicatorShapeFill.visible = false;
          indicatorFill.visible = false;
        }
      } else {
        selectionOutlineGroup.visible = false;
        indicatorWire.geometry = cubeLine2Geo;
        indicatorWireOccluded.geometry = cubeLine2Geo;
        indicatorShapeFill.visible = false;
        indicatorFill.visible = false;
      }

      const activeGhostItems =
        curMode === 'move' ? (propsRef.current.movePreview ?? []) : propsRef.current.clipboard;
      if ((curMode === 'paste' || curMode === 'move') && activeGhostItems.length > 0) {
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
    let downTime = 0;
    let downButton = 0;
    let pointerActive = false;
    let multiTouchUsed = false;
    let lastEditorMultiTouchEnd = 0;
    const activePointers = new Set<number>();
    let lastHoverTime = 0;
    let lastPointerX = -999;
    let lastPointerY = -999;
    let lastClientX = 0;
    let lastClientY = 0;
    let pointerInsideCanvas = false;

    let previewDragActive = false;
    let previewDragMoved = false;
    let previewDragDownX = 0;
    let previewDragDownY = 0;
    let previewDragDownTime = 0;
    let previewTotalMoved = 0;
    let previewDragLastX = 0;
    let previewDragLastY = 0;
    let previewDownButton = 0;
    let previewDragPointerId: number | null = null;
    let previewMultiTouch = false;
    let lastPreviewMultiTouchEnd = 0;
    const previewActivePointers = new Set<number>();

    let lastTouchPlaceTime = 0;
    let lastTouchDeleteTime = 0;

    const TOUCH_MIN_TAP_MS = 40;
    const TOUCH_MAX_TAP_MS = 420;
    const TOUCH_MULTITOUCH_COOLDOWN_MS = 320;
    const TOUCH_PLACE_COOLDOWN_MS = 200;
    const TOUCH_DELETE_COOLDOWN_MS = 320;
    const TOUCH_MAX_TAP_DRIFT_PX = 5;
    const TOUCH_MAX_TOTAL_PATH_PX = 8;

    const canFireTouchPlaceOrDelete = (
      mode: BuilderMode,
      now: number,
      heldMs: number,
      lastMultiTouchEnd: number,
    ): boolean => {
      if (mode !== 'place' && mode !== 'delete') return true;
      if (now - lastMultiTouchEnd < TOUCH_MULTITOUCH_COOLDOWN_MS) return false;
      if (heldMs < TOUCH_MIN_TAP_MS || heldMs > TOUCH_MAX_TAP_MS) return false;
      if (mode === 'delete' && now - lastTouchDeleteTime < TOUCH_DELETE_COOLDOWN_MS) return false;
      if (mode === 'place' && now - lastTouchPlaceTime < TOUCH_PLACE_COOLDOWN_MS) return false;
      return true;
    };

    const stampTouchPlaceOrDelete = (mode: BuilderMode, now: number) => {
      if (mode === 'delete') lastTouchDeleteTime = now;
      else if (mode === 'place') lastTouchPlaceTime = now;
    };

    const resetPreviewDrag = () => {
      previewDragActive = false;
      previewDragMoved = false;
      previewTotalMoved = 0;
      previewDragPointerId = null;
      previewMultiTouch = false;
      previewActivePointers.clear();
    };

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
        const matchedKey = dragMatchedKeys[i];
        const rawId = propsRef.current.blocks[matchedKey];
        if (!rawId) continue;
        const [bx, by, bz] = parseBlockKey(matchedKey);
        const shape = shapeCache.getShape(rawId, connectCache.get(matchedKey));
        const wire = new THREE.LineSegments(shape.outlineGeo, selectLineMat);
        wire.position.set(bx, by + 0.5, bz);
        wire.renderOrder = 10;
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
      selectionOutlineGroup.visible = false;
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
      const voxelHit = raycastVoxelsDDA(
        raycaster.ray.origin,
        raycaster.ray.direction,
        420,
        propsRef.current.blocks,
        -GRID_HALF,
        GRID_HALF - 1,
        0,
        MAX_HEIGHT,
        -GRID_HALF,
        GRID_HALF - 1,
        shapeCache,
        connectCache,
      );
      if (voxelHit) {
        const [bx, by, bz] = parseBlockKey(voxelHit.blockKey);
        return [bx, by, bz];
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

    const triggerFreeCamAction = (button: number, useCenterAim: boolean, clientX?: number, clientY?: number) => {
      if (!previewActive || !isFreeCam || propsRef.current.previewPaused) return;
      const target = useCenterAim
        ? computeTargetCoordFromNdc(0, 0, true)
        : clientX !== undefined && clientY !== undefined
        ? computeTargetCoord(clientX, clientY)
        : computeTargetCoordFromNdc(0, 0, true);
      if (!target) return;
      applyHover(target, true);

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

      const [x, y, z] = target.coord;
      const rawHitKey = target.hitBlockKey;
      const rawHitId = rawHitKey ? curBlocks[rawHitKey] : undefined;

      if (button === 2) {
        if (rawHitKey) {
          if (curMode === 'interact') {
            if (interactFn && isInteractableBlockId(rawHitId)) {
              interactFn(rawHitKey, null);
            }
            return;
          }
          const [bx, by, bz] = parseBlockKey(rawHitKey);
          delFn(bx, by, bz);
        }
        return;
      }

      if (curMode === 'interact') {
        if (interactFn && isInteractableBlockId(rawHitId) && rawHitKey) {
          interactFn(rawHitKey, null);
        }
        return;
      }
      if (curMode === 'place') {
        const pottedForSelected = getPottedBlockIdForPlant(propsRef.current.selectedBlockId);
        if (
          rawHitKey &&
          rawHitId &&
          pottedForSelected &&
          isFlowerPotBlockId(rawHitId) &&
          parseBlockSpec(rawHitId).baseId !== pottedForSelected &&
          propsRef.current.onPotBlock
        ) {
          propsRef.current.onPotBlock(rawHitKey);
          return;
        }
        placeFn(x, y, z, target.ctx);
      } else if (curMode === 'replace' && rawHitKey) {
        propsRef.current.onReplaceBlock?.(x, y, z, rawHitKey, target.ctx);
      } else if (curMode === 'delete' && rawHitKey) {
        delFn(x, y, z);
      } else if (curMode === 'select' && rawHitKey) {
        selFn(rawHitKey);
      } else if (curMode === 'rotate' && rawHitKey) {
        rotFn(rawHitKey);
      } else if (curMode === 'paste') {
        pasteFn(x, y, z);
      } else if (curMode === 'move') {
        propsRef.current.onMoveAt?.(x, y, z);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (previewActive) {
        if (propsRef.current.previewPaused) return;
        if (e.pointerType !== 'touch') pointerInsideCanvas = true;
        if (document.pointerLockElement !== renderer.domElement) {
          previewActivePointers.add(e.pointerId);
          if (previewActivePointers.size > 1) {
            previewMultiTouch = true;
            lastPreviewMultiTouchEnd = performance.now();
          }
          // Lock camera look to the first active canvas finger so simultaneous touches never jump the camera
          if (previewDragPointerId === null) {
            previewDragPointerId = e.pointerId;
            previewDragActive = true;
            previewDragMoved = false;
            previewTotalMoved = 0;
            previewDragDownX = e.clientX;
            previewDragDownY = e.clientY;
            previewDragDownTime = performance.now();
            previewMultiTouch = previewActivePointers.size > 1;
            previewDownButton = e.button;
            previewDragLastX = e.clientX;
            previewDragLastY = e.clientY;
            lastClientX = e.clientX;
            lastClientY = e.clientY;
          }
        } else if (isFreeCam) {
          triggerFreeCamAction(e.button, true);
        } else {
          triggerPreviewInteract();
        }
        return;
      }
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        cancelDragSelect();
        multiTouchUsed = true;
        lastEditorMultiTouchEnd = performance.now();
        pointerActive = false;
        return;
      }
      multiTouchUsed = false;
      pointerActive = true;
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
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
        if (e.pointerType !== 'touch') {
          lastClientX = e.clientX;
          lastClientY = e.clientY;
          pointerInsideCanvas = true;
        } else if (e.pointerId === previewDragPointerId) {
          lastClientX = e.clientX;
          lastClientY = e.clientY;
        }
        if (document.pointerLockElement === renderer.domElement) {
          playerState.yaw -= e.movementX * 0.0022;
          playerState.pitch = THREE.MathUtils.clamp(
            playerState.pitch - e.movementY * 0.0022,
            -Math.PI / 2 + 0.04,
            Math.PI / 2 - 0.04,
          );
          return;
        }
        if (previewDragActive && e.pointerId === previewDragPointerId) {
          const dx = e.clientX - previewDragLastX;
          const dy = e.clientY - previewDragLastY;
          previewDragLastX = e.clientX;
          previewDragLastY = e.clientY;
          previewTotalMoved += Math.hypot(dx, dy);
          const totalDrift = Math.hypot(e.clientX - previewDragDownX, e.clientY - previewDragDownY);
          if (e.pointerType === 'touch') {
            if (totalDrift > TOUCH_MAX_TAP_DRIFT_PX || previewTotalMoved > TOUCH_MAX_TOTAL_PATH_PX) {
              previewDragMoved = true;
            }
          } else if (Math.hypot(dx, dy) > 2 || totalDrift > 4) {
            previewDragMoved = true;
          }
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

    const onPreviewWindowPointerEnd = (e: PointerEvent) => {
      if (!previewActive) return;
      previewActivePointers.delete(e.pointerId);
      if (previewMultiTouch) lastPreviewMultiTouchEnd = performance.now();
      if (e.pointerId === previewDragPointerId) {
        previewDragPointerId = null;
        previewDragActive = false;
        previewDragMoved = false;
        previewTotalMoved = 0;
      }
      if (previewActivePointers.size === 0) {
        previewMultiTouch = false;
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      previewActivePointers.delete(e.pointerId);
      if (previewMultiTouch) lastPreviewMultiTouchEnd = performance.now();
      if (e.pointerId === previewDragPointerId) {
        previewDragPointerId = null;
        previewDragActive = false;
        previewDragMoved = false;
        previewTotalMoved = 0;
      }
      if (previewActivePointers.size === 0) {
        previewMultiTouch = false;
      }
      if (e.pointerId === selectPointerId) {
        cancelDragSelect();
      }
      activePointers.delete(e.pointerId);
      if (multiTouchUsed) lastEditorMultiTouchEnd = performance.now();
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
          resetPreviewDrag();
          return;
        }
        const wasDragPointer = e.pointerId === previewDragPointerId;
        const wasMultiTouch = previewMultiTouch || previewActivePointers.size > 1;
        const now = performance.now();
        if (wasMultiTouch) lastPreviewMultiTouchEnd = now;
        previewActivePointers.delete(e.pointerId);
        if (!wasDragPointer) {
          if (previewActivePointers.size === 0) previewMultiTouch = false;
          return;
        }
        const wasUnlocked = document.pointerLockElement !== renderer.domElement;
        const finalDrift = Math.hypot(e.clientX - previewDragDownX, e.clientY - previewDragDownY);
        const maxFinalDrift = e.pointerType === 'touch' ? TOUCH_MAX_TAP_DRIFT_PX : 4;
        const wasTap =
          !previewDragMoved &&
          finalDrift <= maxFinalDrift &&
          (e.pointerType !== 'touch' || previewTotalMoved <= TOUCH_MAX_TOTAL_PATH_PX);
        const heldMs = now - previewDragDownTime;
        previewDragPointerId = null;
        previewDragActive = false;
        previewDragMoved = false;
        previewTotalMoved = 0;
        if (previewActivePointers.size === 0) previewMultiTouch = false;
        if (wasUnlocked && wasTap && !wasMultiTouch && (previewDownButton === 0 || previewDownButton === 2)) {
          if (isFreeCam) {
            const useCenterAim = e.pointerType === 'touch';
            if (
              e.pointerType === 'touch' &&
              !canFireTouchPlaceOrDelete(propsRef.current.mode, now, heldMs, lastPreviewMultiTouchEnd)
            ) {
              return;
            }
            if (e.pointerType === 'touch') stampTouchPlaceOrDelete(propsRef.current.mode, now);
            triggerFreeCamAction(previewDownButton, useCenterAim, e.clientX, e.clientY);
          } else {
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
        }
        return;
      }
      activePointers.delete(e.pointerId);
      const wasMultiTouch = multiTouchUsed;
      if (wasMultiTouch) lastEditorMultiTouchEnd = performance.now();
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
      const nowEditor = performance.now();
      const heldMsEditor = nowEditor - downTime;
      const isTouchPlaceOrDelete =
        e.pointerType === 'touch' && (propsRef.current.mode === 'place' || propsRef.current.mode === 'delete');
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > (isTouchPlaceOrDelete ? TOUCH_MAX_TAP_DRIFT_PX : 7)) return;
      if (
        isTouchPlaceOrDelete &&
        !canFireTouchPlaceOrDelete(propsRef.current.mode, nowEditor, heldMsEditor, lastEditorMultiTouchEnd)
      ) {
        return;
      }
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
        const voxelHit = raycastVoxelsDDA(
          raycaster.ray.origin,
          raycaster.ray.direction,
          420,
          curBlocks,
          -GRID_HALF,
          GRID_HALF - 1,
          0,
          MAX_HEIGHT,
          -GRID_HALF,
          GRID_HALF - 1,
          shapeCache,
          connectCache,
          true,
        );
        if (voxelHit) {
          const { blockKey } = voxelHit;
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
        const pottedForSelected = getPottedBlockIdForPlant(propsRef.current.selectedBlockId);
        if (
          rawHitKey &&
          rawHitId &&
          pottedForSelected &&
          isFlowerPotBlockId(rawHitId) &&
          parseBlockSpec(rawHitId).baseId !== pottedForSelected &&
          propsRef.current.onPotBlock
        ) {
          lastTapTime = 0;
          lastTapHitKey = null;
          lastTapPlacedKey = null;
          lastSelectTapWasSelected = false;
          propsRef.current.onPotBlock(rawHitKey);
          return;
        }
        const placedKey = makeBlockKey(x, y, z);
        const existedBefore = Boolean(curBlocks[placedKey]);
        lastTapTime = now;
        lastTapHitKey = rawHitKey;
        lastTapPlacedKey = !existedBefore ? placedKey : null;
        lastSelectTapWasSelected = false;
        if (e.pointerType === 'touch') stampTouchPlaceOrDelete('place', now);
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
        if (e.pointerType === 'touch') stampTouchPlaceOrDelete('delete', now);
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
      } else if (curMode === 'move') {
        lastTapTime = 0;
        lastTapHitKey = null;
        lastTapPlacedKey = null;
        lastSelectTapWasSelected = false;
        propsRef.current.onMoveAt?.(x, y, z);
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

    const onPointerLeave = (e: PointerEvent) => {
      if (previewActive) {
        if (e.pointerId === previewDragPointerId && e.pointerType !== 'touch') {
          previewDragActive = false;
          previewDragPointerId = null;
          previewActivePointers.delete(e.pointerId);
          if (previewActivePointers.size === 0) previewMultiTouch = false;
        }
        return;
      }
      if (selectDragActive) return;
      pointerInsideCanvas = false;
      applyHover(null);
    };

    const onPreviewKeyDown = (e: KeyboardEvent) => {
      if (!previewActive || propsRef.current.previewPaused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) {
        e.preventDefault();
      }
      pressedKeys.add(e.code);
      if (e.code === 'KeyE' && !e.repeat) {
        if (isFreeCam) {
          triggerFreeCamAction(0, true);
        } else {
          triggerPreviewInteract();
        }
      }
    };
    const onPreviewKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };
    const onPreviewBlur = () => {
      pressedKeys.clear();
      resetPreviewDrag();
      cancelDragSelect();
    };
    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      renderBusy = false;
      renderDirty = false;
      cancelAnimationFrame(frameRafId);
      cancelAnimationFrame(previewRafId);
      window.clearTimeout(frameTimeoutId);
      window.clearTimeout(previewTimeoutId);
      setContextLost(true);
    };
    const onContextRestored = () => {
      isContextLost = false;
      setContextLost(false);
      renderer.shadowMap.needsUpdate = true;
      lastCanvasW = 0;
      lastCanvasH = 0;
      syncSizeNow(undefined, undefined, false);
      if (previewActive) {
        previewLastTime = performance.now();
        previewTick();
      } else {
        renderImmediate();
        requestRender();
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !isContextLost) {
        if (previewActive) {
          previewLastTime = performance.now();
        } else {
          requestRender();
        }
      }
    };
    let viewportResizeRaf = 0;
    let viewportResizeTimers: number[] = [];
    const clearViewportResizeSchedule = () => {
      if (viewportResizeRaf) {
        cancelAnimationFrame(viewportResizeRaf);
        viewportResizeRaf = 0;
      }
      for (const id of viewportResizeTimers) window.clearTimeout(id);
      viewportResizeTimers = [];
    };
    const onViewportChange = () => {
      clearViewportResizeSchedule();
      const apply = () => {
        if (disposed || isContextLost) return;
        const targetDpr = getTargetPixelRatio();
        if (Math.abs(renderer.getPixelRatio() - targetDpr) > 0.01) {
          renderer.setPixelRatio(targetDpr);
          lastCanvasW = 0;
          lastCanvasH = 0;
        }
        syncSizeNow(undefined, undefined, true);
      };
      viewportResizeRaf = requestAnimationFrame(() => {
        viewportResizeRaf = 0;
        apply();
      });
      viewportResizeTimers = [
        window.setTimeout(apply, 150),
        window.setTimeout(apply, 360),
      ];
    };
    const _wheelForward = new THREE.Vector3();
    const _wheelOffset = new THREE.Vector3();
    const onEditorWheel = (e: WheelEvent) => {
      if (previewActive || !controls.enabled) return;
      e.preventDefault();
      e.stopPropagation();
      camTransition = null;
      const normDelta =
        e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 120 : e.deltaY;
      const notch = THREE.MathUtils.clamp(normDelta / 100, -2.5, 2.5);
      if (Math.abs(notch) < 1e-4) return;
      camera.getWorldDirection(_wheelForward).normalize();
      _wheelOffset.subVectors(controls.target, camera.position);
      const dist = _wheelOffset.length();
      const boundPad = 8;
      const minX = -GRID_HALF - boundPad;
      const maxX = GRID_HALF + boundPad;
      const minZ = -GRID_HALF - boundPad;
      const maxZ = GRID_HALF + boundPad;
      const maxY = MAX_HEIGHT + 24;

      if (notch < 0) {
        const amount = -notch;
        const glidePivotDist = 3.0;
        const totalStep = Math.max(0.85, dist * 0.16) * amount;
        let targetAdvance = 0;
        if (dist <= glidePivotDist) {
          targetAdvance = totalStep;
        } else if (dist - totalStep < glidePivotDist) {
          targetAdvance = glidePivotDist - (dist - totalStep);
        }
        const nextCamX = THREE.MathUtils.clamp(camera.position.x + _wheelForward.x * totalStep, minX, maxX);
        const nextCamY = THREE.MathUtils.clamp(camera.position.y + _wheelForward.y * totalStep, CAM_MIN_Y, maxY);
        const nextCamZ = THREE.MathUtils.clamp(camera.position.z + _wheelForward.z * totalStep, minZ, maxZ);
        const actualDx = nextCamX - camera.position.x;
        const actualDy = nextCamY - camera.position.y;
        const actualDz = nextCamZ - camera.position.z;
        camera.position.set(nextCamX, nextCamY, nextCamZ);
        if (targetAdvance > 0) {
          const ratio = totalStep > 1e-5 ? Math.min(1, targetAdvance / totalStep) : 0;
          controls.target.x = THREE.MathUtils.clamp(controls.target.x + actualDx * ratio, minX, maxX);
          controls.target.y = THREE.MathUtils.clamp(controls.target.y + actualDy * ratio, 0, maxY);
          controls.target.z = THREE.MathUtils.clamp(controls.target.z + actualDz * ratio, minZ, maxZ);
        }
      } else {
        const remaining = controls.maxDistance - dist;
        if (remaining <= 1e-3) return;
        const step = Math.min(remaining, Math.max(0.85, dist * 0.16) * notch);
        camera.position.addScaledVector(_wheelForward, -step);
        if (camera.position.y < CAM_MIN_Y) camera.position.y = CAM_MIN_Y;
      }
      prevCamDist = camera.position.distanceTo(controls.target);
      requestRender();
    };
    const dom = renderer.domElement;
    dom.addEventListener('wheel', onEditorWheel, { passive: false, capture: true });
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerCancel);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('pointerup', onPreviewWindowPointerEnd);
    window.addEventListener('pointercancel', onPreviewWindowPointerEnd);
    window.addEventListener('keydown', onPreviewKeyDown);
    window.addEventListener('keyup', onPreviewKeyUp);
    window.addEventListener('blur', onPreviewBlur);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('fullscreenchange', onViewportChange);
    window.addEventListener('orientationchange', onViewportChange);
    window.visualViewport?.addEventListener('resize', onViewportChange);

    let resizeRafId = 0;
    let pendingW = 0;
    let pendingH = 0;
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const w = Math.floor(entry.contentRect.width);
      const h = Math.floor(entry.contentRect.height);
      if ((w <= 1 || h <= 1) && lastCanvasW > 1 && lastCanvasH > 1) return;
      pendingW = Math.max(w, 1);
      pendingH = Math.max(h, 1);
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        syncSizeNow(pendingW, pendingH, true);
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

    indicatorLineMat.resolution.set(lastCanvasW, lastCanvasH);
    indicatorWireOccludedMat.resolution.set(lastCanvasW, lastCanvasH);
    previewOutlineMat.resolution.set(lastCanvasW, lastCanvasH);
    previewOutlineOccludedMat.resolution.set(lastCanvasW, lastCanvasH);
    handController.resize(lastCanvasW / lastCanvasH);
    syncBlocks();
    syncSelection();
    syncPasteGhost();
    updateIndicatorStyle();
    if (!isSoftwareGl && !isMobileOrTablet) {
      renderer.compile(scene, camera);
    }
    if (propsRef.current.previewMode) {
      setPreviewMode(true);
    } else {
      renderImmediate();
      requestRender();
    }

    return () => {
      previewActive = false;
      unsubscribeTex();
      if (texRedrawTimer !== null) window.clearTimeout(texRedrawTimer);
      clearPreviewExitSchedule();
      clearViewportResizeSchedule();
      cancelAnimationFrame(frameRafId);
      cancelAnimationFrame(previewRafId);
      cancelAnimationFrame(resizeRafId);
      window.clearTimeout(frameTimeoutId);
      window.clearTimeout(previewTimeoutId);
      resizeObserver.disconnect();
      dom.removeEventListener('wheel', onEditorWheel, true);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerCancel);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('pointerup', onPreviewWindowPointerEnd);
      window.removeEventListener('pointercancel', onPreviewWindowPointerEnd);
      window.removeEventListener('keydown', onPreviewKeyDown);
      window.removeEventListener('keyup', onPreviewKeyUp);
      window.removeEventListener('blur', onPreviewBlur);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('fullscreenchange', onViewportChange);
      window.removeEventListener('orientationchange', onViewportChange);
      window.visualViewport?.removeEventListener('resize', onViewportChange);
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
      chunkMesher.dispose();
      shapeCache.dispose();
      cancelDragSelect();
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
      indicatorWireOccludedMat.dispose();
      bedHeadLineMat.dispose();
      indicatorFillGeo.dispose();
      indicatorFillMat.dispose();
      indicatorShapeFillMat.dispose();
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
      previewOutlineMat.dispose();
      previewOutlineOccludedMat.dispose();
      handController.dispose();
      envTex.dispose();
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore if context was already released
      }
      apiRef.current = null;
    };
    };

    bootRaf = requestAnimationFrame(() => {
      cleanupScene = initScene() ?? null;
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(bootRaf);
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
  }, [clipboard, movePreview, mode]);

  useEffect(() => {
    apiRef.current?.updateIndicatorStyle();
  }, [mode, facing, manualVertical, manualWall, autoFace, selectedBlockId]);

  useEffect(() => {
    apiRef.current?.setGridVisible(showGrid);
  }, [showGrid]);

  useEffect(() => {
    apiRef.current?.syncGridMask();
  }, [importedFloorMode, lockedFloorKeys, blocks]);

  useLayoutEffect(() => {
    apiRef.current?.setPreviewMode(previewMode);
    if (!previewMode) {
      resetDpad();
      touchJumpRef.current = false;
      touchDescendRef.current = false;
      setJumpPressed(false);
      setDescendPressed(false);
    }
  }, [previewMode]);

  useLayoutEffect(() => {
    apiRef.current?.setPreviewCameraMode(previewCameraMode);
    resetDpad();
    touchJumpRef.current = false;
    touchDescendRef.current = false;
    setJumpPressed(false);
    setDescendPressed(false);
  }, [previewCameraMode]);

  useEffect(() => {
    if (previewPaused) {
      resetDpad();
      touchJumpRef.current = false;
      touchDescendRef.current = false;
      setJumpPressed(false);
      setDescendPressed(false);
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
          ? 'fixed inset-0 z-40 overflow-hidden bg-[#a6cdf2] select-none'
          : 'relative h-full w-full overflow-hidden bg-[#a6cdf2] select-none'
      }
    >
      <div
        ref={mountRef}
        className={`h-full w-full ${previewMode ? (pointerLocked ? 'cursor-none' : 'cursor-pointer') : 'cursor-crosshair'}`}
      />

      {contextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-slate-950/85 p-6 text-center text-white">
          <p className="text-sm font-semibold">Restoring 3D WebGL context...</p>
          <p className="max-w-xs text-xs text-slate-300">
            Large structures can temporarily exceed mobile GPU memory during preview.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-1 cursor-pointer rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
          >
            Reload 3D View
          </button>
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
          {!previewPaused && (previewCameraMode === 'fps' || isTouchDevice || pointerLocked) && (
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

          {/* Top-right Camera Switch (Tour Mode / Build Mode) + Exit Preview buttons */}
          <div className="pointer-events-none absolute top-3 right-3 z-50 flex items-center gap-1.5">
            {onPreviewCameraModeChange && (
              <button
                type="button"
                onClick={() => onPreviewCameraModeChange(previewCameraMode === 'fps' ? 'free' : 'fps')}
                title={
                  previewCameraMode === 'fps'
                    ? 'Ganti ke Build Mode [C]'
                    : 'Ganti ke Tour Mode [C]'
                }
                aria-label={previewCameraMode === 'fps' ? 'Switch to Build Mode' : 'Switch to Tour Mode'}
                className={`pointer-events-auto flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold shadow-lg transition-colors ${
                  previewCameraMode === 'free'
                    ? 'border-sky-400/70 bg-sky-500/85 text-slate-950 hover:bg-sky-400'
                    : 'border-white/30 bg-slate-950/75 text-white hover:bg-slate-800/90'
                }`}
              >
                {previewCameraMode === 'free' ? (
                  <>
                    <Video className="h-3.5 w-3.5" />
                    <span>Build Mode</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Tour Mode</span>
                  </>
                )}
              </button>
            )}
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

          {/* Authentic Minecraft PE / Bedrock Touch Controls (Left: D-Pad, Right: Jump or Free-Cam Up/Down) */}
          {isTouchDevice && !previewPaused && (
            <>
              {isPortrait && (
                <div
                  className={`pointer-events-none fixed left-1/2 z-30 -translate-x-1/2 rounded border-2 border-[#1e1e1f] bg-[#252628]/90 px-3 py-1 font-mc-ui text-[10px] tracking-wide text-amber-300 shadow-lg ${
                    previewCameraMode === 'free' ? 'top-24 sm:top-14' : 'top-14'
                  }`}
                >
                  Putar ke horizontal (landscape)
                </div>
              )}

              {/* Left side: Classic Minecraft PE cross D-Pad with multi-touch thumb slide */}
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (dpadPointerIdRef.current !== null && dpadPointerIdRef.current !== e.pointerId) return;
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
                className={
                  previewCameraMode === 'free'
                    ? 'fixed bottom-14 left-4 z-20 grid touch-none grid-cols-3 grid-rows-3 gap-0.5 select-none sm:bottom-6 sm:left-6'
                    : 'fixed bottom-5 left-5 z-20 grid touch-none grid-cols-3 grid-rows-3 gap-0.5 select-none sm:bottom-6 sm:left-6'
                }
                style={previewCameraMode === 'free' ? { width: '132px', height: '132px' } : { width: '156px', height: '156px' }}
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

              {/* Right side: Classic Minecraft PE Jump button (FPS) or Up/Down Fly controls (Free Cam) */}
              {previewCameraMode === 'free' ? (
                <div className="fixed right-4 bottom-14 z-20 flex flex-col gap-2 select-none sm:right-6 sm:bottom-6">
                  <button
                    type="button"
                    aria-label="Fly Up"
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
                    className={`flex h-12 w-12 touch-none items-center justify-center border-2 border-[#1c1c1c]/80 transition-colors sm:h-14 sm:w-14 ${
                      jumpPressed
                        ? 'bg-[#b4b4b4]/78 shadow-[inset_2px_2px_0_rgba(255,255,255,0.55),inset_-2px_-2px_0_rgba(0,0,0,0.35)]'
                        : 'bg-[#7c7c7c]/52 shadow-[inset_2px_2px_0_rgba(255,255,255,0.32),inset_-2px_-2px_0_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    <ArrowUp className="h-6 w-6 text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.65)]" />
                  </button>
                  <button
                    type="button"
                    aria-label="Fly Down"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      touchDescendRef.current = true;
                      setDescendPressed(true);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      touchDescendRef.current = false;
                      setDescendPressed(false);
                    }}
                    onPointerCancel={() => {
                      touchDescendRef.current = false;
                      setDescendPressed(false);
                    }}
                    onPointerLeave={() => {
                      touchDescendRef.current = false;
                      setDescendPressed(false);
                    }}
                    className={`flex h-12 w-12 touch-none items-center justify-center border-2 border-[#1c1c1c]/80 transition-colors sm:h-14 sm:w-14 ${
                      descendPressed
                        ? 'bg-[#b4b4b4]/78 shadow-[inset_2px_2px_0_rgba(255,255,255,0.55),inset_-2px_-2px_0_rgba(0,0,0,0.35)]'
                        : 'bg-[#7c7c7c]/52 shadow-[inset_2px_2px_0_rgba(255,255,255,0.32),inset_-2px_-2px_0_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    <ArrowDown className="h-6 w-6 text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.65)]" />
                  </button>
                </div>
              ) : (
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
              )}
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
