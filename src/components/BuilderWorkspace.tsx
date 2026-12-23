import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ChevronUp,
  ClipboardPaste,
  Compass,
  Copy,
  CopyPlus,
  Download,
  FolderOpen,
  HardDrive,
  LogOut,
  MousePointerClick,
  Move,
  Play,
  PlusSquare,
  Redo2,
  Replace,
  RotateCcw,
  RotateCw,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { BuilderViewport, type BuilderMode, type CameraPreset, type PlacementContext } from './BuilderViewport';
import { BlockPalette } from './BlockPalette';
import { CodePanel } from './CodePanel';
import { CreateNewModal } from './CreateNewModal';
import { ProjectsModal } from './ProjectsModal';
import type { StructureTemplate } from '../lib/templates';
import type { ImportedStructure } from '../lib/structureImporter';
import { ChestInventoryModal } from './ChestInventoryModal';
import {
  BLOCK_MAP,
  facingToBedOffset,
  formatBlockSpec,
  getBlockThumbnail,
  getChestGroupInfo,
  getPottedBlockIdForPlant,
  getPottedPlantEntry,
  getRestoredWaterSpec,
  getSameCellStackMax,
  getStackablePlantGroup,
  getTallPlantUpgradeId,
  isAxisRotatableId,
  isBedBlockId,
  isChestBlockId,
  isDoorBlockId,
  isEmptyFlowerPotBlockId,
  isFlowerPotBlockId,
  isSlabBlockId,
  isTrapdoorBlockId,
  isTwoBlockTallPlantId,
  isWaterloggablePlantId,
  normalToWallMount,
  parseBlockSpec,
  rotateBlockSpecCW,
  rotateBlockSpecHorizontalCW,
  subscribeThumbReady,
  toggleDoorOpen,
  toggleTrapdoorOpen,
  withBlockCount,
  withWaterlogged,
  type BlockAxis,
  type BlockFacing,
  type BlockHalf,
  type BlockVertical,
  type BlockWallMount,
} from '../lib/blocks';
import { subscribeRealTextureUpdates } from '../lib/mcRealTextures';
import {
  deleteLocalProject,
  generateProjectId,
  listLocalProjects,
  saveLocalProject,
  type BuilderProject,
  type ChestSlotItem,
} from '../lib/projects';
import {
  downloadScriptFile,
  generateBedrockScript,
  makeBlockKey,
  parseBlockKey,
  sanitizeCommandName,
  sanitizeFileName,
  type BlockEntry,
  type ScriptMode,
} from '../lib/scriptGenerator';
import {
  downloadMcStructureFile,
  generateMcStructureBinary,
  generateMcStructurePreview,
  type ExportFormat,
} from '../lib/mcstructureGenerator';
import { isVoxelCellOccupied } from '../lib/chunkMesher';
import { cascadeRemoveUnsupportedBlocks, isSturdyFaceAt, validateBlockPlacement } from '../lib/placementRules';
import {
  collectNearbyLiquidKeys,
  LAVA_TICK_MS,
  stepLiquidPhysicsForFamily,
  WATER_TICK_MS,
  type LiquidFamily,
} from '../lib/liquidPhysics';

interface BuilderWorkspaceProps {
  onBackHome: () => void;
  showFps: boolean;
  onToggleShowFps: () => void;
  showGrid: boolean;
  onToggleShowGrid: () => void;
}

const DEFAULT_BLOCK_ID = '';
const FACING_ORDER: BlockFacing[] = ['north', 'east', 'south', 'west'];
const MAX_HISTORY = 40;
const GRID_MIN_XZ = -68;
const GRID_MAX_XZ = 67;
const GRID_MAX_Y = 31;

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    const uaMobile = /Android|iPhone|iPad|iPod|Tablet/i.test(navigator.userAgent);
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || coarse || uaMobile;
  });

  useEffect(() => {
    const check = () => {
      const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
      const uaMobile = /Android|iPhone|iPad|iPod|Tablet/i.test(navigator.userAgent);
      setIsTouch('ontouchstart' in window || navigator.maxTouchPoints > 0 || coarse || uaMobile);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  return isTouch;
}

function getConnectedPlantColumnKeys(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
  group: string,
): string[] {
  const keys: string[] = [makeBlockKey(x, y, z)];
  let cy = y + 1;
  while (cy <= GRID_MAX_Y) {
    const k = makeBlockKey(x, cy, z);
    const b = blocks[k];
    if (!b || getStackablePlantGroup(parseBlockSpec(b).baseId) !== group) break;
    keys.push(k);
    cy++;
  }
  cy = y - 1;
  while (cy >= 0) {
    const k = makeBlockKey(x, cy, z);
    const b = blocks[k];
    if (!b || getStackablePlantGroup(parseBlockSpec(b).baseId) !== group) break;
    keys.push(k);
    cy--;
  }
  return keys;
}

export function BuilderWorkspace({
  onBackHome,
  showFps,
  onToggleShowFps,
  showGrid,
  onToggleShowGrid,
}: BuilderWorkspaceProps) {
  const isMobile = useIsMobile();
  const isTouchDevice = useIsTouchDevice();

  const [projectId, setProjectId] = useState<string>(() => generateProjectId());
  const [isPersisted, setIsPersisted] = useState(false);
  const [title, setTitle] = useState('Untitled Build');
  const [commandName, setCommandName] = useState('my_build');
  const [scriptMode, setScriptMode] = useState<ScriptMode>('compact');
  const [blocks, setBlocks] = useState<Record<string, string>>({});
  const [chestInventories, setChestInventories] = useState<Record<string, (ChestSlotItem | null)[]>>({});
  const [medievalLootChests, setMedievalLootChests] = useState<string[]>([]);
  const [activeChestKey, setActiveChestKey] = useState<string | null>(null);
  const [importedFloorMode, setImportedFloorMode] = useState(false);
  const [lockedFloorKeys, setLockedFloorKeys] = useState<string[]>([]);
  const importedFloorModeRef = useRef(false);
  const importedFloorKeysRef = useRef<Set<string>>(new Set());
  const lockedFloorKeysRef = useRef<Set<string>>(new Set());

  const [history, setHistory] = useState<Record<string, string>[]>([]);
  const [future, setFuture] = useState<Record<string, string>[]>([]);
  const blocksRef = useRef(blocks);
  const historyRef = useRef(history);
  const futureRef = useRef(future);
  blocksRef.current = blocks;
  historyRef.current = history;
  futureRef.current = future;

  const [selectedBlockId, setSelectedBlockId] = useState<string>(DEFAULT_BLOCK_ID);
  const selectedBlockIdRef = useRef(selectedBlockId);
  selectedBlockIdRef.current = selectedBlockId;
  const [facing, setFacing] = useState<BlockFacing>('north');
  const [manualVertical, setManualVertical] = useState<BlockVertical>('none');
  const [manualWall, setManualWall] = useState<BlockWallMount>('floor');
  const [autoFace, setAutoFace] = useState<boolean>(true);
  const [mode, setMode] = useState<BuilderMode>('interact');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [clipboard, setClipboard] = useState<BlockEntry[]>([]);
  const [pasteRotation, setPasteRotation] = useState<0 | 90 | 180 | 270>(0);
  const [moveRotation, setMoveRotation] = useState<0 | 90 | 180 | 270>(0);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('js');
  const exportFormatRef = useRef<ExportFormat>(exportFormat);
  exportFormatRef.current = exportFormat;
  const cameraPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const hoverCoordRef = useRef<[number, number, number] | null>(null);
  const modeRef = useRef<BuilderMode>(mode);
  const selectActivatedBySelectAllRef = useRef(false);
  modeRef.current = mode;
  const handleHoverCoordChange = useCallback((coord: [number, number, number] | null) => {
    hoverCoordRef.current = coord;
  }, []);

  const [toast, setToast] = useState<{ message: string; variant?: 'default' | 'warning' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const activeWaterKeysRef = useRef<Set<string>>(new Set());
  const activeLavaKeysRef = useRef<Set<string>>(new Set());
  const waterTimerRef = useRef<number | null>(null);
  const lavaTimerRef = useRef<number | null>(null);

  const resetLiquidSimulation = useCallback(() => {
    if (waterTimerRef.current !== null) {
      window.clearTimeout(waterTimerRef.current);
      waterTimerRef.current = null;
    }
    if (lavaTimerRef.current !== null) {
      window.clearTimeout(lavaTimerRef.current);
      lavaTimerRef.current = null;
    }
    activeWaterKeysRef.current.clear();
    activeLavaKeysRef.current.clear();
  }, []);

  const scheduleLiquidFamily = useCallback((family: LiquidFamily) => {
    const isWater = family === 'water';
    const timerRef = isWater ? waterTimerRef : lavaTimerRef;
    const activeRef = isWater ? activeWaterKeysRef : activeLavaKeysRef;
    const delayMs = isWater ? WATER_TICK_MS : LAVA_TICK_MS;
    if (timerRef.current !== null || activeRef.current.size === 0) return;

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const curActive = activeRef.current;
      if (curActive.size === 0) return;
      const prevBlocks = blocksRef.current;
      const res = stepLiquidPhysicsForFamily(prevBlocks, curActive, family);
      activeRef.current = res.nextActiveKeys;

      if (res.changed) {
        blocksRef.current = res.nextBlocks;
        setBlocks(res.nextBlocks);
        setSaveState('dirty');
        // Wake the opposite liquid family near any newly updated cells so reactions stay synced
        const otherRef = isWater ? activeLavaKeysRef : activeWaterKeysRef;
        const nearby = collectNearbyLiquidKeys(res.nextBlocks, res.nextActiveKeys);
        const otherList = isWater ? nearby.lava : nearby.water;
        if (otherList.length > 0) {
          for (const k of otherList) otherRef.current.add(k);
          scheduleLiquidFamily(isWater ? 'lava' : 'water');
        }
      }

      if (activeRef.current.size > 0) {
        scheduleLiquidFamily(family);
      }
    }, delayMs);
  }, []);

  const wakeLiquidsNear = useCallback(
    (nextBlocks: Record<string, string>, seedKeys: Iterable<string>) => {
      const { water, lava } = collectNearbyLiquidKeys(nextBlocks, seedKeys);
      if (water.length > 0) {
        for (const k of water) activeWaterKeysRef.current.add(k);
        scheduleLiquidFamily('water');
      }
      if (lava.length > 0) {
        for (const k of lava) activeLavaKeysRef.current.add(k);
        scheduleLiquidFamily('lava');
      }
    },
    [scheduleLiquidFamily],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (waterTimerRef.current !== null) window.clearTimeout(waterTimerRef.current);
      if (lavaTimerRef.current !== null) window.clearTimeout(lavaTimerRef.current);
    };
  }, []);

  const [projects, setProjects] = useState<BuilderProject[]>(() => listLocalProjects());
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [startMenuOpen, setStartMenuOpen] = useState(true);
  const [startMenuClosable, setStartMenuClosable] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'dirty'>('idle');
  const [previewMode, setPreviewMode] = useState(false);
  const [previewCameraMode, setPreviewCameraMode] = useState<'fps' | 'free'>('free');
  const [freeCamBlocksOpen, setFreeCamBlocksOpen] = useState(false);
  const isFreeCam = previewMode && previewCameraMode === 'free';
  const isFreeCamRef = useRef(false);
  isFreeCamRef.current = isFreeCam;
  const [thumbRev, setThumbRev] = useState(0);
  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const trigger = () => {
      if (timerId !== null) return;
      timerId = setTimeout(() => {
        timerId = null;
        setThumbRev((r) => r + 1);
      }, 160);
    };
    const unsubTex = subscribeRealTextureUpdates(trigger);
    const unsubThumb = subscribeThumbReady(trigger);
    return () => {
      unsubTex();
      unsubThumb();
      if (timerId !== null) clearTimeout(timerId);
    };
  }, []);

  const selectedBlockInfo = useMemo(() => (selectedBlockId ? BLOCK_MAP.get(selectedBlockId) : undefined), [selectedBlockId]);
  const selectedBlockThumb = useMemo(() => {
    void thumbRev;
    return selectedBlockId ? getBlockThumbnail(selectedBlockId) : null;
  }, [selectedBlockId, thumbRev]);

  const workspaceRef = useRef<HTMLDivElement>(null);
  const [leftWidthPct, setLeftWidthPct] = useState(66);
  const [builderHeightPct, setBuilderHeightPct] = useState(68);
  const [blockCollapsed, setBlockCollapsed] = useState(false);
  const [codeCollapsed, setCodeCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'blocks' | 'code'>('blocks');
  const [mobileBuilderPct, setMobileBuilderPct] = useState(55);
  const [mobileBlockCollapsed, setMobileBlockCollapsed] = useState(false);
  const [paletteHeaderH, setPaletteHeaderH] = useState(44);
  const [isResizing, setIsResizing] = useState(false);
  const [suppressPanelTransition, setSuppressPanelTransition] = useState(false);
  const exitPreviewTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (exitPreviewTimerRef.current !== null) {
        window.clearTimeout(exitPreviewTimerRef.current);
      }
    };
  }, []);
  const disablePanelTransitions = isResizing || previewMode || suppressPanelTransition;

  const showToast = useCallback((message: string, variant: 'default' | 'warning' = 'default') => {
    setToast({ message, variant });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    const duration = variant === 'warning' ? 3200 : 2200;
    toastTimerRef.current = window.setTimeout(() => setToast(null), duration);
  }, []);

  const enterPreviewMode = useCallback(() => {
    setProjectsOpen(false);
    setActiveChestKey(null);
    setPreviewCameraMode('free');
    setMode('interact');
    setFreeCamBlocksOpen(false);
    setPreviewMode(true);
    const lockLandscape = () => {
      try {
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        if (orientation && typeof orientation.lock === 'function') {
          void orientation.lock('landscape').catch(() => {
            // Gracefully ignore when browser/iframe disallows orientation lock
          });
        }
      } catch {
        // Ignore Screen Orientation API restrictions
      }
    };
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && typeof el.requestFullscreen === 'function') {
        void el
          .requestFullscreen()
          .then(lockLandscape)
          .catch(() => {
            lockLandscape();
          });
      } else {
        lockLandscape();
      }
    } catch {
      lockLandscape();
    }
  }, []);

  const exitPreviewMode = useCallback(() => {
    setSuppressPanelTransition(true);
    if (exitPreviewTimerRef.current !== null) {
      window.clearTimeout(exitPreviewTimerRef.current);
    }
    exitPreviewTimerRef.current = window.setTimeout(() => {
      exitPreviewTimerRef.current = null;
      setSuppressPanelTransition(false);
    }, 450);
    setPreviewMode(false);
    setPreviewCameraMode('free');
    setFreeCamBlocksOpen(false);
    setActiveChestKey(null);
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        unlock?: () => void;
      };
      orientation?.unlock?.();
    } catch {
      // Ignore unlock restrictions
    }
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        void document.exitFullscreen().catch(() => {
          // Ignore exitFullscreen errors
        });
      }
    } catch {
      // Ignore fullscreen API restrictions
    }
  }, []);

  const handlePreviewCameraModeChange = useCallback((next: 'fps' | 'free') => {
    setPreviewCameraMode(next);
    setFreeCamBlocksOpen(false);
    if (next === 'free') {
      setMode('interact');
    }
  }, []);

  const rotateFacing = useCallback(() => {
    setAutoFace(false);
    if (!selectedBlockId) {
      setManualVertical('none');
      setFacing((prev) => {
        const next = FACING_ORDER[(FACING_ORDER.indexOf(prev) + 1) % FACING_ORDER.length];
        showToast(`Manual facing: ${next.toUpperCase()}`);
        return next;
      });
      return;
    }
    const selDef = BLOCK_MAP.get(selectedBlockId);
    const isLever = selectedBlockId === 'minecraft:lever';
    const isHopper = selectedBlockId === 'minecraft:hopper';
    const isVerticalBlock = Boolean(selDef?.verticalRotatable);

    if (selectedBlockId === 'minecraft:pointed_dripstone') {
      const nextW: BlockWallMount = manualWall === 'ceiling' ? 'floor' : 'ceiling';
      setManualWall(nextW);
      showToast(`Manual mount: ${nextW.toUpperCase()}`);
      return;
    }

    if (isLever) {
      const isEW = facing === 'east' || facing === 'west';
      if (manualWall === 'floor') {
        if (!isEW) {
          setFacing('east');
          showToast('Manual lever: FLOOR (E-W)');
        } else {
          setManualWall('north');
          setFacing('north');
          showToast('Manual lever: WALL NORTH');
        }
        return;
      }
      if (manualWall === 'ceiling') {
        if (!isEW) {
          setFacing('east');
          showToast('Manual lever: CEILING (E-W)');
        } else {
          setManualWall('floor');
          setFacing('north');
          showToast('Manual lever: FLOOR (N-S)');
        }
        return;
      }
      const wIdx = FACING_ORDER.indexOf(manualWall);
      if (wIdx < 3) {
        const nextW = FACING_ORDER[wIdx + 1];
        setManualWall(nextW);
        showToast(`Manual lever: WALL ${nextW.toUpperCase()}`);
      } else {
        setManualWall('ceiling');
        setFacing('north');
        showToast('Manual lever: CEILING (N-S)');
      }
      return;
    }

    if (selDef?.wallMountable) {
      if (manualWall === 'floor') {
        setManualWall('north');
        showToast('Manual mount: NORTH');
        return;
      }
      if (manualWall === 'ceiling') {
        setManualWall('floor');
        showToast('Manual mount: FLOOR');
        return;
      }
      const wIdx = FACING_ORDER.indexOf(manualWall);
      if (wIdx < 3) {
        const nextW = FACING_ORDER[wIdx + 1];
        setManualWall(nextW);
        showToast(`Manual mount: ${nextW.toUpperCase()}`);
      } else if (selDef.ceilingMountable) {
        setManualWall('ceiling');
        showToast('Manual mount: CEILING');
      } else {
        setManualWall('floor');
        showToast('Manual mount: FLOOR');
      }
      return;
    }

    if (isHopper) {
      if (manualVertical === 'down') {
        setManualVertical('none');
        setFacing('north');
        showToast('Manual direction: NORTH');
        return;
      }
      if (facing === 'west') {
        setManualVertical('down');
        showToast('Manual direction: DOWN');
        return;
      }
    }
    if (isVerticalBlock) {
      if (manualVertical === 'up') {
        setManualVertical('down');
        showToast('Manual direction: DOWN');
        return;
      }
      if (manualVertical === 'down') {
        setManualVertical('none');
        setFacing('north');
        showToast('Manual facing: NORTH');
        return;
      }
      if (facing === 'west') {
        setManualVertical('up');
        showToast('Manual direction: UP');
        return;
      }
    }
    setManualVertical('none');
    setFacing((prev) => {
      const next = FACING_ORDER[(FACING_ORDER.indexOf(prev) + 1) % FACING_ORDER.length];
      showToast(`Manual facing: ${next.toUpperCase()}`);
      return next;
    });
  }, [facing, manualVertical, manualWall, selectedBlockId, showToast]);

  const toggleAutoFace = useCallback(() => {
    setAutoFace((prev) => {
      const next = !prev;
      if (next) {
        setManualVertical('none');
        setManualWall('floor');
      }
      const selDef = BLOCK_MAP.get(selectedBlockId);
      const isDir = Boolean(selDef?.verticalRotatable) || selectedBlockId === 'minecraft:hopper';
      const dirLabel =
        !next && selDef?.wallMountable
          ? selectedBlockId === 'minecraft:lever' && (manualWall === 'floor' || manualWall === 'ceiling')
            ? `${manualWall.toUpperCase()} (${facing === 'east' || facing === 'west' ? 'E-W' : 'N-S'})`
            : manualWall.toUpperCase()
          : !next && isDir && manualVertical !== 'none'
          ? manualVertical.toUpperCase()
          : facing.toUpperCase();
      showToast(
        next
          ? 'Auto-Face ON — blocks follow your camera view.'
          : `Auto-Face OFF — locked to ${dirLabel}.`,
      );
      return next;
    });
  }, [facing, manualVertical, manualWall, selectedBlockId, showToast]);

  const codeVisible = isMobile ? mobileTab === 'code' : !codeCollapsed;
  const deferredBlocks = useDeferredValue(blocks);

  const codePreview = useMemo(() => {
    if (!codeVisible) {
      return { code: '', mcStructureStats: null };
    }
    if (exportFormat === 'mcstructure') {
      const { text, stats } = generateMcStructurePreview(title, deferredBlocks, chestInventories);
      return { code: text, mcStructureStats: stats };
    }
    return {
      code: generateBedrockScript({
        title,
        commandName,
        blocks: deferredBlocks,
        chestInventories,
        medievalLootChests,
        mode: scriptMode,
      }),
      mcStructureStats: null,
    };
  }, [codeVisible, exportFormat, title, commandName, deferredBlocks, chestInventories, medievalLootChests, scriptMode]);

  const commitBlocks = useCallback(
    (updater: (prev: Record<string, string>) => Record<string, string>) => {
      const prev = blocksRef.current;
      const next = updater(prev);
      if (next === prev) return;
      blocksRef.current = next;
      const nextHistory = [...historyRef.current.slice(-(MAX_HISTORY - 1)), prev];
      historyRef.current = nextHistory;
      futureRef.current = [];
      setBlocks(next);
      setHistory(nextHistory);
      setFuture([]);
      setSaveState('dirty');
    },
    [],
  );

  const handlePlaceBlock = useCallback(
    (x: number, y: number, z: number, ctx: PlacementContext) => {
      if (!selectedBlockId) return;
      const key = makeBlockKey(x, y, z);
      if (importedFloorModeRef.current && lockedFloorKeysRef.current.has(key)) {
        showToast('Cannot build on a deleted imported floor slot.', 'warning');
        return;
      }
      const existingRaw = blocksRef.current[key];
      if (existingRaw && isSlabBlockId(selectedBlockId) && isSlabBlockId(existingRaw)) {
        const existingSpec = parseBlockSpec(existingRaw);
        const canMergeSlab =
          !existingSpec.double &&
          existingSpec.baseId === selectedBlockId;
        if (canMergeSlab) {
          const mergedSpec = formatBlockSpec(
            selectedBlockId,
            existingSpec.facing,
            'floor',
            'bottom',
            'none',
            'y',
            false,
            true,
          );
          commitBlocks((prev) => {
            const cur = prev[key];
            if (!cur || !isSlabBlockId(cur)) return prev;
            const curSpec = parseBlockSpec(cur);
            if (curSpec.double || curSpec.baseId !== selectedBlockId) return prev;
            if (cur === mergedSpec) return prev;
            return { ...prev, [key]: mergedSpec };
          });
          return;
        }
      }
      const isPlainWaterId = (raw: string | undefined): boolean => {
        if (!raw) return false;
        const b = parseBlockSpec(raw).baseId;
        return b === 'minecraft:water' || b === 'minecraft:flowing_water';
      };
      // Waterlog merge: placing water onto a dry waterloggable plant merges them in the same cell
      if (
        existingRaw &&
        (selectedBlockId === 'minecraft:water' || selectedBlockId === 'minecraft:flowing_water') &&
        isWaterloggablePlantId(existingRaw) &&
        !parseBlockSpec(existingRaw).waterlogged
      ) {
        const wlKind: 'water' | 'flowing_water' =
          selectedBlockId === 'minecraft:flowing_water' ? 'flowing_water' : 'water';
        const mergedSpec = withWaterlogged(existingRaw, wlKind, wlKind === 'flowing_water' ? 0 : undefined);
        commitBlocks((prev) => {
          const cur = prev[key];
          if (!cur || !isWaterloggablePlantId(cur) || parseBlockSpec(cur).waterlogged) return prev;
          if (cur === mergedSpec) return prev;
          return { ...prev, [key]: mergedSpec };
        });
        if (wlKind === 'flowing_water') {
          wakeLiquidsNear(blocksRef.current, [key]);
        }
        return;
      }
      // 1-click upgrade: clicking water directly above waterlogged seagrass with seagrass upgrades it to tall_seagrass
      if (selectedBlockId === 'minecraft:seagrass' && existingRaw && isPlainWaterId(existingRaw) && y > 0) {
        const belowKey = makeBlockKey(x, y - 1, z);
        const belowRaw = blocksRef.current[belowKey];
        if (belowRaw) {
          const belowSpec = parseBlockSpec(belowRaw);
          if (belowSpec.baseId === 'minecraft:seagrass' && belowSpec.waterlogged) {
            const upgradedSpec = formatBlockSpec(
              'minecraft:tall_seagrass',
              belowSpec.facing,
              'floor',
              'bottom',
              'none',
              'y',
              false,
              false,
              belowSpec.waterlogged === 'flowing_water' ? belowSpec.depth : undefined,
              belowSpec.waterlogged,
            );
            commitBlocks((prev) => {
              const curBelow = prev[belowKey];
              if (!curBelow) return prev;
              const curBelowSp = parseBlockSpec(curBelow);
              if (curBelowSp.baseId !== 'minecraft:seagrass' || !curBelowSp.waterlogged) return prev;
              if (!isPlainWaterId(prev[key])) return prev;
              if (curBelow === upgradedSpec) return prev;
              return { ...prev, [belowKey]: upgradedSpec };
            });
            return;
          }
        }
      }
      // Waterlog merge: placing a waterloggable sea plant INSIDE a water cell
      if (existingRaw && isPlainWaterId(existingRaw) && isWaterloggablePlantId(selectedBlockId)) {
        const waterSpec = parseBlockSpec(existingRaw);
        const wlKind: 'water' | 'flowing_water' =
          waterSpec.baseId === 'minecraft:flowing_water' ? 'flowing_water' : 'water';
        const selDef = BLOCK_MAP.get(selectedBlockId);
        const effAutoFace = isFreeCamRef.current || autoFace;
        const hitWall = normalToWallMount(ctx.normal[0], ctx.normal[1], ctx.normal[2]);
        const usedWall: BlockWallMount =
          selDef?.wallMountable && !effAutoFace ? manualWall : hitWall;
        const usedFacing = effAutoFace ? ctx.facing : facing;
        const mergedSpec = formatBlockSpec(
          selectedBlockId,
          usedFacing,
          usedWall,
          'bottom',
          'none',
          'y',
          false,
          false,
          wlKind === 'flowing_water' ? waterSpec.depth : undefined,
          wlKind,
        );
        const placementCheck = validateBlockPlacement(mergedSpec, x, y, z, blocksRef.current, {
          skipOccupancy: true,
        });
        if (!placementCheck.valid) {
          showToast(placementCheck.reason ?? 'Cannot place sea plant here.', 'warning');
          return;
        }
        commitBlocks((prev) => {
          const cur = prev[key];
          if (!cur || !isPlainWaterId(cur)) return prev;
          if (!validateBlockPlacement(mergedSpec, x, y, z, prev, { skipOccupancy: true }).valid) return prev;
          if (cur === mergedSpec) return prev;
          const next = { ...prev, [key]: mergedSpec };
          if (selectedBlockId === 'minecraft:tall_seagrass' && y + 1 <= GRID_MAX_Y) {
            const aboveKey = makeBlockKey(x, y + 1, z);
            const curAbove = prev[aboveKey];
            if (!curAbove || !isPlainWaterId(curAbove)) {
              next[aboveKey] = 'minecraft:water';
            }
          }
          return next;
        });
        if (wlKind === 'flowing_water') {
          wakeLiquidsNear(blocksRef.current, [key]);
        }
        return;
      }
      const tallUpgradeId = getTallPlantUpgradeId(selectedBlockId);
      if (existingRaw && tallUpgradeId) {
        const existingSpec = parseBlockSpec(existingRaw);
        if (existingSpec.baseId === selectedBlockId) {
          const needsSpaceAbove = isTwoBlockTallPlantId(tallUpgradeId);
          const isSeagrassUpgrade = tallUpgradeId === 'minecraft:tall_seagrass';
          if (isSeagrassUpgrade) {
            const aboveKey = makeBlockKey(x, y + 1, z);
            const aboveRaw = blocksRef.current[aboveKey];
            const aboveIsWater = isPlainWaterId(aboveRaw);
            const aboveIsEmpty = !aboveRaw || !isVoxelCellOccupied(blocksRef.current, x, y + 1, z);
            if (y + 1 > GRID_MAX_Y || (!aboveIsWater && !aboveIsEmpty)) {
              showToast('Not enough space above for tall seagrass.', 'warning');
              return;
            }
            const wlKind = existingSpec.waterlogged ?? 'water';
            const upgradedSpec = formatBlockSpec(
              tallUpgradeId,
              existingSpec.facing,
              'floor',
              'bottom',
              'none',
              'y',
              false,
              false,
              wlKind === 'flowing_water' ? existingSpec.depth : undefined,
              wlKind,
            );
            commitBlocks((prev) => {
              const cur = prev[key];
              if (!cur || parseBlockSpec(cur).baseId !== selectedBlockId) return prev;
              const curAbove = prev[aboveKey];
              const curAboveIsWater = isPlainWaterId(curAbove);
              const curAboveIsEmpty = !curAbove || !isVoxelCellOccupied(prev, x, y + 1, z);
              if (y + 1 > GRID_MAX_Y || (!curAboveIsWater && !curAboveIsEmpty)) return prev;
              const next = { ...prev, [key]: upgradedSpec };
              if (!curAboveIsWater) {
                next[aboveKey] = 'minecraft:water';
              }
              return next;
            });
            return;
          }
          if (needsSpaceAbove && (y + 1 > GRID_MAX_Y || isVoxelCellOccupied(blocksRef.current, x, y + 1, z))) {
            showToast('Not enough space above for tall plant.', 'warning');
            return;
          }
          const upgradedSpec = formatBlockSpec(tallUpgradeId, existingSpec.facing, 'floor', 'bottom', 'none', 'y');
          commitBlocks((prev) => {
            const cur = prev[key];
            if (!cur || parseBlockSpec(cur).baseId !== selectedBlockId) return prev;
            if (needsSpaceAbove && (y + 1 > GRID_MAX_Y || isVoxelCellOccupied(prev, x, y + 1, z))) return prev;
            if (cur === upgradedSpec) return prev;
            return { ...prev, [key]: upgradedSpec };
          });
          return;
        }
      }
      // Same-cell 1-click stacking (snow layers, candles, sea pickles, turtle eggs, pink petals, wildflowers, leaf litter)
      const sameCellMax = getSameCellStackMax(selectedBlockId);
      if (existingRaw && sameCellMax > 0) {
        const existingSpec = parseBlockSpec(existingRaw);
        if (existingSpec.baseId === selectedBlockId) {
          const curCount = existingSpec.count ?? 1;
          if (curCount < sameCellMax) {
            const nextSpec = withBlockCount(existingRaw, curCount + 1);
            let detachedKeys: string[] = [];
            commitBlocks((prev) => {
              const cur = prev[key];
              if (!cur) return prev;
              const sp = parseBlockSpec(cur);
              if (sp.baseId !== selectedBlockId || (sp.count ?? 1) !== curCount) return prev;
              const placed = { ...prev, [key]: nextSpec };
              const res = cascadeRemoveUnsupportedBlocks(placed, [key]);
              detachedKeys = res.detachedKeys;
              return res.blocks;
            });
            if (detachedKeys.length > 0) {
              const detachedSet = new Set(detachedKeys);
              setSelectedKeys((prev) => prev.filter((k) => !detachedSet.has(k)));
            }
            return;
          }
        }
      }
      if (isVoxelCellOccupied(blocksRef.current, x, y, z)) {
        return;
      }
      // 1-click extension/upgrade: clicking on the same stackable plant block or directly above it extends/upgrades it
      if (y <= GRID_MAX_Y) {
        // Check if clicking directly on an existing stackable plant to extend upwards (or immediately above it)
        const targetPlantRaw = existingRaw || (y > 0 ? blocksRef.current[makeBlockKey(x, y - 1, z)] : undefined);
        const targetPlantY = existingRaw ? y : y > 0 ? y - 1 : -1;
        const placeY = existingRaw ? y + 1 : y;

        if (targetPlantRaw && placeY <= GRID_MAX_Y) {
          const plantSp = parseBlockSpec(targetPlantRaw);
          const plantBase = plantSp.baseId;
          const group = getStackablePlantGroup(plantBase);
          const isKelpOrVines = group === 'kelp' || group === 'twisting_vines' || group === 'weeping_vines' || group === 'cave_vines' || group === 'sugar_cane' || group === 'bamboo';
          const isDripleafGroup = group === 'big_dripleaf' || group === 'small_dripleaf';
          const targetKey = makeBlockKey(x, placeY, z);
          const targetExisting = blocksRef.current[targetKey];

          if (isKelpOrVines && (!targetExisting || isPlainWaterId(targetExisting))) {
            const nextPlantId = group === 'kelp' ? 'minecraft:kelp' : group === 'twisting_vines' ? 'minecraft:twisting_vines' : group === 'weeping_vines' ? 'minecraft:weeping_vines' : group === 'cave_vines' ? 'minecraft:cave_vines' : group === 'sugar_cane' ? 'minecraft:sugar_cane' : 'minecraft:bamboo';
            const placedSpec = formatBlockSpec(nextPlantId, plantSp.facing, plantSp.wall, plantSp.half, plantSp.vertical, plantSp.axis, false, false, plantSp.depth, plantSp.waterlogged);
            commitBlocks((prev) => {
              const curBelow = prev[makeBlockKey(x, targetPlantY, z)];
              if (!curBelow) return prev;
              const next = { ...prev, [targetKey]: placedSpec };
              if (group === 'kelp' && isPlainWaterId(prev[targetKey])) {
                next[targetKey] = 'minecraft:kelp';
              }
              return next;
            });
            return;
          }
          if (isDripleafGroup && (!targetExisting || isPlainWaterId(targetExisting))) {
            const placedSpec = formatBlockSpec(plantBase, plantSp.facing, plantSp.wall, plantSp.half, plantSp.vertical, plantSp.axis);
            commitBlocks((prev) => {
              const curBelow = prev[makeBlockKey(x, targetPlantY, z)];
              if (!curBelow) return prev;
              const next = { ...prev, [targetKey]: placedSpec };
              return next;
            });
            return;
          }
          if (plantBase === selectedBlockId && tallUpgradeId && targetPlantY === y) {
            const isSeagrass = tallUpgradeId === 'minecraft:tall_seagrass';
            const upgradedSpec = formatBlockSpec(
              tallUpgradeId,
              plantSp.facing,
              'floor',
              'bottom',
              'none',
              'y',
              false,
              false,
              plantSp.waterlogged === 'flowing_water' ? plantSp.depth : undefined,
              isSeagrass ? plantSp.waterlogged || 'water' : undefined,
            );
            commitBlocks((prev) => {
              const curBelow = prev[targetKey];
              if (!curBelow || parseBlockSpec(curBelow).baseId !== selectedBlockId) return prev;
              if (y + 1 > GRID_MAX_Y || isVoxelCellOccupied(prev, x, y + 1, z)) return prev;
              const aboveKey = makeBlockKey(x, y + 1, z);
              const next = { ...prev, [targetKey]: upgradedSpec };
              const curAbove = prev[aboveKey];
              if (isSeagrass && (!curAbove || !isPlainWaterId(curAbove))) {
                next[aboveKey] = 'minecraft:water';
              }
              return next;
            });
            return;
          }
        }
      }
      const selDef = BLOCK_MAP.get(selectedBlockId);
      const effAutoFace = isFreeCamRef.current || autoFace;
      const hitWall = normalToWallMount(ctx.normal[0], ctx.normal[1], ctx.normal[2]);
      let usedWall: BlockWallMount =
        selDef?.wallMountable && !effAutoFace ? manualWall : hitWall;
      if (selectedBlockId === 'minecraft:pointed_dripstone') {
        if (!effAutoFace) {
          usedWall = manualWall === 'ceiling' ? 'ceiling' : 'floor';
        } else if (hitWall !== 'floor' && hitWall !== 'ceiling') {
          const belowRaw = y > 0 ? blocksRef.current[makeBlockKey(x, y - 1, z)] : undefined;
          const belowSp = belowRaw ? parseBlockSpec(belowRaw) : null;
          const aboveRaw = y < GRID_MAX_Y ? blocksRef.current[makeBlockKey(x, y + 1, z)] : undefined;
          const aboveSp = aboveRaw ? parseBlockSpec(aboveRaw) : null;
          const canFloor =
            isSturdyFaceAt(blocksRef.current, x, y - 1, z, 'top') ||
            (belowSp?.baseId === 'minecraft:pointed_dripstone' && belowSp.wall !== 'ceiling');
          const canCeiling =
            isSturdyFaceAt(blocksRef.current, x, y + 1, z, 'bottom') ||
            (aboveSp?.baseId === 'minecraft:pointed_dripstone' && aboveSp.wall === 'ceiling');
          usedWall = canFloor ? 'floor' : canCeiling ? 'ceiling' : 'floor';
        }
      }
      let usedFacing = effAutoFace ? ctx.facing : facing;
      let usedVertical = effAutoFace
        ? ctx.vertical
        : selDef?.verticalRotatable || selectedBlockId === 'minecraft:hopper'
        ? manualVertical
        : 'none';

      // Match real Minecraft placement for side-attached cocoa and directional hoppers
      if (effAutoFace && selectedBlockId === 'minecraft:cocoa' && hitWall !== 'floor' && hitWall !== 'ceiling') {
        usedFacing = hitWall;
      } else if (effAutoFace && selectedBlockId === 'minecraft:hopper') {
        if (hitWall === 'floor' || hitWall === 'ceiling') {
          usedVertical = 'down';
        } else {
          usedVertical = 'none';
          const opp: Record<BlockFacing, BlockFacing> = { north: 'south', south: 'north', east: 'west', west: 'east' };
          usedFacing = opp[hitWall];
        }
      }

      const spec = formatBlockSpec(selectedBlockId, usedFacing, usedWall, ctx.half, usedVertical, ctx.axis);
      const placementCheck = validateBlockPlacement(spec, x, y, z, blocksRef.current);
      if (!placementCheck.valid) {
        showToast(placementCheck.reason ?? 'Cannot place block here.', 'warning');
        return;
      }

      let detachedKeys: string[] = [];
      const plantGroup = getStackablePlantGroup(selectedBlockId);
      const isDripleafStack = plantGroup === 'big_dripleaf' || plantGroup === 'small_dripleaf';
      commitBlocks((prev) => {
        if (isVoxelCellOccupied(prev, x, y, z)) return prev;
        if (!validateBlockPlacement(spec, x, y, z, prev).valid) return prev;
        if (prev[key] === spec && !isDripleafStack) return prev;
        const placed = { ...prev, [key]: spec };
        if (isDripleafStack && plantGroup) {
          const colKeys = getConnectedPlantColumnKeys(placed, x, y, z, plantGroup);
          for (const ck of colKeys) {
            const curB = placed[ck];
            if (!curB) continue;
            const curSp = parseBlockSpec(curB);
            if (curSp.facing !== usedFacing) {
              placed[ck] = formatBlockSpec(
                curSp.baseId,
                usedFacing,
                curSp.wall,
                curSp.half,
                curSp.vertical,
                curSp.axis,
                curSp.open,
                false,
                curSp.depth,
                curSp.waterlogged,
                curSp.count,
              );
            }
          }
        }
        const res = cascadeRemoveUnsupportedBlocks(placed, [key]);
        detachedKeys = res.detachedKeys;
        return res.blocks;
      });
      if (detachedKeys.length > 0) {
        const detachedSet = new Set(detachedKeys);
        setSelectedKeys((prev) => prev.filter((k) => !detachedSet.has(k)));
        showToast(
          `Detached ${detachedKeys.length} unsupported block${detachedKeys.length === 1 ? '' : 's'}.`,
        );
      }
      wakeLiquidsNear(blocksRef.current, [key, ...detachedKeys]);
    },
    [autoFace, commitBlocks, facing, manualVertical, manualWall, selectedBlockId, showToast, wakeLiquidsNear],
  );

  const handleReplaceBlock = useCallback(
    (x: number, y: number, z: number, blockKey: string, ctx: PlacementContext) => {
      if (!selectedBlockId) return;
      const oldRawId = blocksRef.current[blockKey];
      if (!oldRawId) return;
      const oldSpec = parseBlockSpec(oldRawId);
      const oldDef = BLOCK_MAP.get(oldSpec.baseId);
      const selDef = BLOCK_MAP.get(selectedBlockId);
      const hitWall = normalToWallMount(ctx.normal[0], ctx.normal[1], ctx.normal[2]);

      let usedFacing: BlockFacing;
      let usedWall: BlockWallMount;
      let usedHalf: BlockHalf;
      let usedVertical: BlockVertical;
      let usedAxis: BlockAxis;

      const effAutoFace = isFreeCamRef.current || autoFace;
      if (!effAutoFace) {
        // Manual mode: strictly follow the user's chosen rotation/direction
        usedFacing = facing;
        usedWall = selDef?.wallMountable ? manualWall : hitWall;
        usedHalf =
          oldDef?.shape === 'stairs' || oldDef?.shape === 'slab' || oldDef?.shape === 'trapdoor'
            ? oldSpec.half
            : ctx.half;
        usedVertical =
          selDef?.verticalRotatable || selectedBlockId === 'minecraft:hopper'
            ? manualVertical
            : 'none';
        usedAxis = isAxisRotatableId(selectedBlockId) ? ctx.axis : 'y';
      } else {
        // Auto-Face mode: preserve matching orientation from replaced block when compatible,
        // otherwise apply live hit/camera direction (including Minecraft cocoa & hopper rules).
        const oldHasFacing = Boolean(
          oldDef?.rotatable ||
            isDoorBlockId(oldSpec.baseId) ||
            isTrapdoorBlockId(oldSpec.baseId) ||
            isBedBlockId(oldSpec.baseId),
        );
        usedFacing = oldHasFacing ? oldSpec.facing : ctx.facing;
        usedWall = selDef?.wallMountable && oldDef?.wallMountable ? oldSpec.wall : hitWall;
        usedHalf =
          oldDef?.shape === 'stairs' || oldDef?.shape === 'slab' || oldDef?.shape === 'trapdoor'
            ? oldSpec.half
            : ctx.half;
        usedVertical =
          (selDef?.verticalRotatable || selectedBlockId === 'minecraft:hopper') &&
          (oldDef?.verticalRotatable || oldSpec.baseId === 'minecraft:hopper')
            ? oldSpec.vertical
            : ctx.vertical;
        usedAxis =
          isAxisRotatableId(selectedBlockId) && isAxisRotatableId(oldSpec.baseId)
            ? oldSpec.axis
            : ctx.axis;

        if (!oldHasFacing && selectedBlockId === 'minecraft:cocoa' && hitWall !== 'floor' && hitWall !== 'ceiling') {
          usedFacing = hitWall;
        } else if (
          selectedBlockId === 'minecraft:hopper' &&
          !(oldDef?.verticalRotatable || oldSpec.baseId === 'minecraft:hopper')
        ) {
          if (hitWall === 'floor' || hitWall === 'ceiling') {
            usedVertical = 'down';
          } else {
            usedVertical = 'none';
            const opp: Record<BlockFacing, BlockFacing> = {
              north: 'south',
              south: 'north',
              east: 'west',
              west: 'east',
            };
            usedFacing = opp[hitWall];
          }
        }
      }

      const usedOpen =
        (isDoorBlockId(selectedBlockId) || isTrapdoorBlockId(selectedBlockId)) &&
        (isDoorBlockId(oldSpec.baseId) || isTrapdoorBlockId(oldSpec.baseId))
          ? Boolean(oldSpec.open)
          : false;

      const preserveWl =
        oldSpec.waterlogged && isWaterloggablePlantId(selectedBlockId) ? oldSpec.waterlogged : undefined;
      const nextSpec = formatBlockSpec(
        selectedBlockId,
        usedFacing,
        usedWall,
        usedHalf,
        usedVertical,
        usedAxis,
        usedOpen,
        false,
        preserveWl === 'flowing_water' ? oldSpec.depth : undefined,
        preserveWl,
      );
      if (nextSpec === oldRawId) return;

      const blocksWithoutOld = { ...blocksRef.current };
      const restoredOldWater = getRestoredWaterSpec(oldRawId);
      if (restoredOldWater) {
        blocksWithoutOld[blockKey] = restoredOldWater;
      } else {
        delete blocksWithoutOld[blockKey];
      }
      const skipOccupancy =
        Boolean(restoredOldWater) ||
        (isDoorBlockId(selectedBlockId) && isDoorBlockId(oldSpec.baseId)) ||
        (isBedBlockId(selectedBlockId) && isBedBlockId(oldSpec.baseId));
      const replaceCheck = validateBlockPlacement(nextSpec, x, y, z, blocksWithoutOld, {
        skipOccupancy,
      });
      if (!replaceCheck.valid) {
        showToast(replaceCheck.reason ?? 'Cannot replace with this block here.', 'warning');
        return;
      }

      let detachedKeys: string[] = [];
      const replGroup = getStackablePlantGroup(selectedBlockId);
      const isDripleafRepl = replGroup === 'big_dripleaf' || replGroup === 'small_dripleaf';
      commitBlocks((prev) => {
        if (!(blockKey in prev) || prev[blockKey] === nextSpec) return prev;
        const updated = { ...prev, [blockKey]: nextSpec };
        if (isDripleafRepl && replGroup) {
          const colKeys = getConnectedPlantColumnKeys(prev, x, y, z, replGroup);
          for (const ck of colKeys) {
            if (ck === blockKey) continue;
            const curB = prev[ck];
            if (!curB) continue;
            const curSp = parseBlockSpec(curB);
            if (curSp.facing !== usedFacing) {
              updated[ck] = formatBlockSpec(
                curSp.baseId,
                usedFacing,
                curSp.wall,
                curSp.half,
                curSp.vertical,
                curSp.axis,
                curSp.open,
                false,
                curSp.depth,
                curSp.waterlogged,
                curSp.count,
              );
            }
          }
        }
        const res = cascadeRemoveUnsupportedBlocks(updated, [blockKey]);
        detachedKeys = res.detachedKeys;
        return res.blocks;
      });
      if (detachedKeys.length > 0) {
        const detachedSet = new Set(detachedKeys);
        setSelectedKeys((prev) => prev.filter((k) => !detachedSet.has(k)));
        showToast(
          `Detached ${detachedKeys.length} unsupported block${detachedKeys.length === 1 ? '' : 's'}.`,
        );
      }
      wakeLiquidsNear(blocksRef.current, [blockKey, ...detachedKeys]);
    },
    [autoFace, commitBlocks, facing, manualVertical, manualWall, selectedBlockId, showToast, wakeLiquidsNear],
  );

  const handleRotateBlock = useCallback(
    (key: string) => {
      const snapshot = blocksRef.current;
      const current = snapshot[key];
      if (!current) return;
      const [bx, by, bz] = parseBlockKey(key);
      const blocksWithoutSelf = { ...snapshot };
      delete blocksWithoutSelf[key];

      let candidate = rotateBlockSpecCW(current, snapshot, key);
      if (candidate === current) {
        showToast('This block cannot be rotated.');
        return;
      }

      // Skip invalid mount/clearance orientations (e.g. rotating a wall torch or cocoa onto air/glass/oak log)
      let validRotated: string | null = null;
      let lastReason: string | undefined;
      for (let attempt = 0; attempt < 8; attempt++) {
        if (candidate === current) break;
        const check = validateBlockPlacement(candidate, bx, by, bz, blocksWithoutSelf, {
          skipOccupancy: isDoorBlockId(candidate),
        });
        if (check.valid) {
          validRotated = candidate;
          break;
        }
        lastReason = check.reason;
        const nextCandidate = rotateBlockSpecCW(candidate, snapshot, key);
        if (nextCandidate === candidate) break;
        candidate = nextCandidate;
      }

      if (!validRotated) {
        showToast(lastReason ?? 'No valid orientation to rotate here.', 'warning');
        return;
      }

      let detachedKeys: string[] = [];
      const rotSp = parseBlockSpec(validRotated);
      const rotGroup = getStackablePlantGroup(rotSp.baseId);
      commitBlocks((prev) => {
        if (!prev[key]) return prev;
        const updated = { ...prev, [key]: validRotated };
        if (rotGroup === 'big_dripleaf' || rotGroup === 'small_dripleaf') {
          const colKeys = getConnectedPlantColumnKeys(prev, bx, by, bz, rotGroup);
          for (const ck of colKeys) {
            if (ck === key) continue;
            const curB = prev[ck];
            if (!curB) continue;
            const curSp = parseBlockSpec(curB);
            if (curSp.facing !== rotSp.facing) {
              updated[ck] = formatBlockSpec(
                curSp.baseId,
                rotSp.facing,
                curSp.wall,
                curSp.half,
                curSp.vertical,
                curSp.axis,
                curSp.open,
                false,
                curSp.depth,
                curSp.waterlogged,
                curSp.count,
              );
            }
          }
        }
        const res = cascadeRemoveUnsupportedBlocks(updated, [key]);
        detachedKeys = res.detachedKeys;
        return res.blocks;
      });
      if (detachedKeys.length > 0) {
        const detachedSet = new Set(detachedKeys);
        setSelectedKeys((prev) => prev.filter((k) => !detachedSet.has(k)));
        showToast(
          `Detached ${detachedKeys.length} unsupported block${detachedKeys.length === 1 ? '' : 's'}.`,
        );
        return;
      }

      wakeLiquidsNear(blocksRef.current, [key, ...detachedKeys]);
      const spec = parseBlockSpec(validRotated);
      if (isAxisRotatableId(validRotated)) {
        showToast(`Rotated axis: ${spec.axis.toUpperCase()}`);
      } else if (spec.baseId === 'minecraft:trip_wire') {
        const orient = spec.axis === 'x' || spec.facing === 'east' || spec.facing === 'west' ? 'E-W' : 'N-S';
        showToast(`Rotated string: ${orient}`);
      } else if (spec.baseId === 'minecraft:lever' && (spec.wall === 'floor' || spec.wall === 'ceiling')) {
        const orient = spec.facing === 'east' || spec.facing === 'west' ? 'E-W' : 'N-S';
        showToast(`Rotated lever: ${spec.wall.toUpperCase()} (${orient})`);
      } else if (spec.wall !== 'floor') {
        showToast(`Rotated mount: ${spec.wall.toUpperCase()}`);
      } else if (spec.vertical !== 'none') {
        showToast(`Rotated direction: ${spec.vertical.toUpperCase()}`);
      } else if (isSlabBlockId(validRotated)) {
        showToast(`Rotated slab: ${spec.half === 'top' ? 'TOP' : 'BOTTOM'}`);
      } else if (spec.half === 'top') {
        showToast(`Rotated: ${spec.facing.toUpperCase()} (Upside-down)`);
      } else {
        showToast(`Rotated facing: ${spec.facing.toUpperCase()}`);
      }
    },
    [commitBlocks, showToast, wakeLiquidsNear],
  );

  const handleRotateClipboard = useCallback(() => {
    if (clipboard.length === 0) return;
    let minX = Infinity;
    let minZ = Infinity;
    const rotated = clipboard.map((item) => {
      const rx = -item.z;
      const rz = item.x;
      if (rx < minX) minX = rx;
      if (rz < minZ) minZ = rz;
      return {
        x: rx,
        y: item.y,
        z: rz,
        blockId: rotateBlockSpecHorizontalCW(item.blockId),
      };
    });
    const normalized = rotated.map((item) => ({
      ...item,
      x: item.x - minX,
      z: item.z - minZ,
    }));
    const nextRot = ((pasteRotation + 90) % 360) as 0 | 90 | 180 | 270;
    setClipboard(normalized);
    setPasteRotation(nextRot);
    showToast(`Rotated paste structure: ${nextRot}°`);
  }, [clipboard, pasteRotation, showToast]);

  const handleRotateSelected = useCallback(() => {
    if (mode === 'paste' && clipboard.length > 0) {
      handleRotateClipboard();
      return;
    }
    if (mode === 'move' && selectedKeys.length > 0) {
      const nextRot = ((moveRotation + 90) % 360) as 0 | 90 | 180 | 270;
      setMoveRotation(nextRot);
      showToast(`Rotated move preview: ${nextRot}°`);
      return;
    }
    if (mode === 'replace') {
      rotateFacing();
      return;
    }
    if (selectedKeys.length === 0) {
      rotateFacing();
      return;
    }
    const entries: Array<{ x: number; y: number; z: number; spec: string; oldKey: string }> = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const key of selectedKeys) {
      const spec = blocks[key];
      if (!spec) continue;
      const [x, y, z] = parseBlockKey(key);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
      entries.push({ x, y, z, spec, oldKey: key });
    }
    if (entries.length === 0) {
      rotateFacing();
      return;
    }

    if (entries.length === 1) {
      handleRotateBlock(entries[0].oldKey);
      return;
    }

    const cx = Math.round((minX + maxX) / 2);
    const cz = Math.round((minZ + maxZ) / 2);
    const newKeys: string[] = [];

    commitBlocks((prev) => {
      const next = { ...prev };
      for (const e of entries) {
        delete next[e.oldKey];
      }
      for (const e of entries) {
        const dx = e.x - cx;
        const dz = e.z - cz;
        const rx = cx - dz;
        const rz = cz + dx;
        if (rx < GRID_MIN_XZ || rx > GRID_MAX_XZ || rz < GRID_MIN_XZ || rz > GRID_MAX_XZ) {
          next[e.oldKey] = e.spec;
          newKeys.push(e.oldKey);
          continue;
        }
        const nk = makeBlockKey(rx, e.y, rz);
        next[nk] = rotateBlockSpecHorizontalCW(e.spec);
        newKeys.push(nk);
      }
      return next;
    });
    setSelectedKeys(newKeys);
    showToast(`Rotated ${entries.length} selected blocks 90°.`);
  }, [blocks, clipboard.length, commitBlocks, handleRotateBlock, handleRotateClipboard, mode, moveRotation, rotateFacing, selectedKeys, showToast]);

  const handleDeleteBlock = useCallback(
    (x: number, y: number, z: number) => {
      const key = makeBlockKey(x, y, z);
      const isWaterloggedCell = Boolean(getRestoredWaterSpec(blocksRef.current[key]));
      if (
        !isWaterloggedCell &&
        importedFloorModeRef.current &&
        importedFloorKeysRef.current.has(key) &&
        !lockedFloorKeysRef.current.has(key)
      ) {
        lockedFloorKeysRef.current.add(key);
        setLockedFloorKeys(Array.from(lockedFloorKeysRef.current));
      }
      let detachedKeys: string[] = [];
      commitBlocks((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        const restoredWater = getRestoredWaterSpec(next[key]);
        if (restoredWater) {
          next[key] = restoredWater;
        } else {
          delete next[key];
        }
        const res = cascadeRemoveUnsupportedBlocks(next, [key]);
        detachedKeys = res.detachedKeys;
        return res.blocks;
      });
      if (detachedKeys.length > 0) {
        const removedSet = new Set([key, ...detachedKeys]);
        setSelectedKeys((prev) => prev.filter((k) => !removedSet.has(k)));
        showToast(
          `Detached ${detachedKeys.length} unsupported block${detachedKeys.length === 1 ? '' : 's'}.`,
        );
      } else {
        setSelectedKeys((prev) => prev.filter((k) => k !== key));
      }
      wakeLiquidsNear(blocksRef.current, [key, ...detachedKeys]);
    },
    [commitBlocks, showToast, wakeLiquidsNear],
  );

  const handleToggleSelect = useCallback((key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }, []);

  const handleSelectMany = useCallback(
    (keys: string[]) => {
      if (keys.length === 0) return;
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        for (const k of keys) next.add(k);
        return Array.from(next);
      });
      showToast(`Selected ${keys.length} block(s).`);
    },
    [showToast],
  );

  const handleClearSelection = useCallback(() => {
    setSelectedKeys([]);
    setMoveRotation(0);
    if (modeRef.current === 'move') setMode('interact');
    showToast('Selection cleared.');
  }, [showToast]);

  const handleSelectAll = useCallback(() => {
    const airIds = new Set([
      'minecraft:air',
      'minecraft:cave_air',
      'minecraft:void_air',
      'minecraft:structure_void',
    ]);
    const allKeys = Object.entries(blocksRef.current)
      .filter(([, id]) => Boolean(id) && !airIds.has(id.split('[', 1)[0]))
      .map(([k]) => k);
    if (allKeys.length === 0) {
      showToast('No blocks to select.');
      return;
    }
    const prevSet = new Set(selectedKeys);
    if (allKeys.every((k) => prevSet.has(k))) {
      setSelectedKeys([]);
      setMoveRotation(0);
      if (selectActivatedBySelectAllRef.current || modeRef.current === 'move') {
        setMode('interact');
      }
      selectActivatedBySelectAllRef.current = false;
      showToast('Selection cleared.');
      return;
    }
    selectActivatedBySelectAllRef.current = modeRef.current !== 'select';
    setMode('select');
    setSelectedKeys(allKeys);
    showToast(`Selected all ${allKeys.length} block${allKeys.length > 1 ? 's' : ''}.`);
  }, [selectedKeys, showToast]);

  const handleInteractBlock = useCallback(
    (blockKey: string, undoPlacedKey?: string | null) => {
      const current = blocksRef.current[blockKey];
      if (!current) return;

      if (isDoorBlockId(current)) {
        const toggled = toggleDoorOpen(current);
        commitBlocks((prev) => {
          const next = { ...prev };
          if (undoPlacedKey && undoPlacedKey !== blockKey) {
            delete next[undoPlacedKey];
          }
          if (next[blockKey]) next[blockKey] = toggled;
          return next;
        });
        const isOpen = parseBlockSpec(toggled).open;
        showToast(isOpen ? 'Door opened.' : 'Door closed.');
        return;
      }

      if (isTrapdoorBlockId(current)) {
        const toggled = toggleTrapdoorOpen(current);
        let detachedKeys: string[] = [];
        commitBlocks((prev) => {
          const next = { ...prev };
          if (undoPlacedKey && undoPlacedKey !== blockKey) {
            delete next[undoPlacedKey];
          }
          if (next[blockKey]) next[blockKey] = toggled;
          const res = cascadeRemoveUnsupportedBlocks(next, [blockKey]);
          detachedKeys = res.detachedKeys;
          return res.blocks;
        });
        if (detachedKeys.length > 0) {
          const detachedSet = new Set(detachedKeys);
          setSelectedKeys((prev) => prev.filter((k) => !detachedSet.has(k)));
          showToast(
            `Trapdoor opened (detached ${detachedKeys.length} unsupported block${detachedKeys.length === 1 ? '' : 's'}).`,
          );
          return;
        }
        const isOpen = parseBlockSpec(toggled).open;
        showToast(isOpen ? 'Trapdoor opened.' : 'Trapdoor closed.');
        return;
      }

      if (isChestBlockId(current)) {
        if (undoPlacedKey && undoPlacedKey !== blockKey) {
          commitBlocks((prev) => {
            if (!(undoPlacedKey in prev)) return prev;
            const next = { ...prev };
            delete next[undoPlacedKey];
            return next;
          });
        }
        if (exportFormatRef.current === 'mcstructure') {
          showToast('this action not supported in this format', 'warning');
          return;
        }
        setActiveChestKey(blockKey);
        return;
      }

      if (isFlowerPotBlockId(current)) {
        if (isEmptyFlowerPotBlockId(current)) {
          const pottedId = getPottedBlockIdForPlant(selectedBlockId);
          if (!pottedId) {
            showToast('Select a cactus, bamboo, flower, or sapling to pot.');
            return;
          }
          const plantEntry = getPottedPlantEntry(pottedId);
          commitBlocks((prev) => {
            const next = { ...prev };
            if (undoPlacedKey && undoPlacedKey !== blockKey) {
              delete next[undoPlacedKey];
            }
            if (next[blockKey]) next[blockKey] = pottedId;
            return next;
          });
          showToast(`Placed ${plantEntry?.displayName ?? 'plant'} in Flower Pot.`);
          return;
        }

        const plantEntry = getPottedPlantEntry(current);
        commitBlocks((prev) => {
          const next = { ...prev };
          if (undoPlacedKey && undoPlacedKey !== blockKey) {
            delete next[undoPlacedKey];
          }
          if (next[blockKey]) next[blockKey] = 'minecraft:flower_pot';
          return next;
        });
        showToast(`Removed ${plantEntry?.displayName ?? 'plant'} from Flower Pot.`);
      }
    },
    [commitBlocks, selectedBlockId, showToast],
  );

  const handlePotBlock = useCallback(
    (potKey: string) => {
      const current = blocksRef.current[potKey];
      if (!current || !isFlowerPotBlockId(current)) return;
      const pottedId = getPottedBlockIdForPlant(selectedBlockId);
      if (!pottedId) return;
      const currentBase = parseBlockSpec(current).baseId;
      if (currentBase === pottedId) return;
      const plantEntry = getPottedPlantEntry(pottedId);
      const plantName = plantEntry?.displayName ?? 'plant';
      commitBlocks((prev) => {
        if (!prev[potKey] || prev[potKey] === pottedId) return prev;
        return { ...prev, [potKey]: pottedId };
      });
      showToast(
        isEmptyFlowerPotBlockId(current)
          ? `Placed ${plantName} in Flower Pot.`
          : `Swapped to ${plantName} in Flower Pot.`,
      );
    },
    [commitBlocks, selectedBlockId, showToast],
  );

  const handleExportFormatChange = useCallback(
    (nextFormat: ExportFormat) => {
      setExportFormat(nextFormat);
      if (nextFormat === 'mcstructure' && activeChestKey !== null) {
        setActiveChestKey(null);
        showToast('this action not supported in this format', 'warning');
      }
    },
    [activeChestKey, showToast],
  );

  const activeChestInfo = useMemo(() => {
    if (!activeChestKey) return null;
    return getChestGroupInfo(blocks, activeChestKey);
  }, [activeChestKey, blocks]);

  const handleChestItemsChange = useCallback(
    (nextItems: (ChestSlotItem | null)[]) => {
      if (!activeChestInfo) return;
      setChestInventories((prev) => ({
        ...prev,
        [activeChestInfo.canonicalKey]: nextItems,
      }));
      setSaveState('dirty');
    },
    [activeChestInfo],
  );

  const handleMedievalLootChange = useCallback(
    (active: boolean) => {
      if (!activeChestInfo) return;
      const key = activeChestInfo.canonicalKey;
      setMedievalLootChests((prev) => {
        if (active) return prev.includes(key) ? prev : [...prev, key];
        return prev.filter((k) => k !== key);
      });
      setSaveState('dirty');
    },
    [activeChestInfo],
  );

  const buildClipboardFromKeys = useCallback(
    (keys: string[]): BlockEntry[] => {
      const airIds = new Set([
        'minecraft:air',
        'minecraft:cave_air',
        'minecraft:void_air',
        'minecraft:structure_void',
      ]);
      const seen = new Set<string>();
      const raw: BlockEntry[] = [];
      let minX = Infinity;
      let minY = Infinity;
      let minZ = Infinity;
      for (const k of keys) {
        if (seen.has(k)) continue;
        seen.add(k);
        const blockId = blocks[k];
        if (!blockId) continue;
        const baseId = blockId.split('[', 1)[0];
        if (airIds.has(baseId)) continue;
        const [x, y, z] = parseBlockKey(k);
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        minZ = Math.min(minZ, z);
        raw.push({ x, y, z, blockId });
      }
      if (raw.length === 0) return [];
      return raw.map((e) => ({
        x: e.x - minX,
        y: e.y - minY,
        z: e.z - minZ,
        blockId: e.blockId,
      }));
    },
    [blocks],
  );

  const handleCopy = useCallback(() => {
    const sourceKeys = selectedKeys.length > 0 ? selectedKeys : Object.keys(blocks);
    const clip = buildClipboardFromKeys(sourceKeys);
    if (clip.length === 0) {
      showToast('No blocks to copy.');
      return;
    }
    setClipboard(clip);
    setPasteRotation(0);
    showToast(
      selectedKeys.length > 0
        ? `Copied ${clip.length} selected block${clip.length > 1 ? 's' : ''}.`
        : `Copied all ${clip.length} blocks.`,
    );
  }, [blocks, buildClipboardFromKeys, selectedKeys, showToast]);

  const handleToggleMode = useCallback((target: Exclude<BuilderMode, 'interact'>) => {
    selectActivatedBySelectAllRef.current = false;
    if ((target === 'place' || target === 'replace') && !selectedBlockIdRef.current && modeRef.current !== target) {
      showToast('Select a block from the Blocks tab first.', 'warning');
      return;
    }
    setMode((prev) => (prev === target ? 'interact' : target));
  }, [showToast]);

  const handlePasteMode = useCallback(() => {
    if (modeRef.current === 'paste') {
      setMode('interact');
      return;
    }
    if (clipboard.length === 0) {
      showToast('Clipboard is empty — click Copy first.');
      return;
    }
    setMode('paste');
    showToast('Paste mode active — press R or Rotate to turn, then click to place.');
  }, [clipboard.length, showToast]);

  const handlePasteAt = useCallback(
    (ax: number, ay: number, az: number) => {
      if (clipboard.length === 0) return;
      let placed = 0;
      commitBlocks((prev) => {
        const next = { ...prev };
        for (const item of clipboard) {
          const tx = ax + item.x;
          const ty = ay + item.y;
          const tz = az + item.z;
          if (
            tx < GRID_MIN_XZ ||
            tx > GRID_MAX_XZ ||
            tz < GRID_MIN_XZ ||
            tz > GRID_MAX_XZ ||
            ty < 0 ||
            ty > GRID_MAX_Y
          ) {
            continue;
          }
          const targetKey = makeBlockKey(tx, ty, tz);
          if (importedFloorModeRef.current && lockedFloorKeysRef.current.has(targetKey)) {
            continue;
          }
          next[targetKey] = item.blockId;
          placed++;
        }
        return next;
      });
      wakeLiquidsNear(
        blocksRef.current,
        clipboard.map((item) => makeBlockKey(ax + item.x, ay + item.y, az + item.z)),
      );
      showToast(`Pasted ${placed} blocks at (${ax}, ${ay}, ${az}).`);
    },
    [clipboard, commitBlocks, showToast, wakeLiquidsNear],
  );

  const movePreview = useMemo<BlockEntry[]>(() => {
    if (mode !== 'move' || selectedKeys.length === 0) return [];
    const base = buildClipboardFromKeys(selectedKeys);
    if (base.length === 0) return [];
    const steps = (moveRotation / 90) % 4;
    if (steps === 0) return base;
    let cur = base;
    for (let s = 0; s < steps; s++) {
      let minX = Infinity;
      let minZ = Infinity;
      const rotated = cur.map((item) => {
        const rx = -item.z;
        const rz = item.x;
        if (rx < minX) minX = rx;
        if (rz < minZ) minZ = rz;
        return {
          x: rx,
          y: item.y,
          z: rz,
          blockId: rotateBlockSpecHorizontalCW(item.blockId),
        };
      });
      cur = rotated.map((item) => ({
        ...item,
        x: item.x - minX,
        z: item.z - minZ,
      }));
    }
    return cur;
  }, [buildClipboardFromKeys, mode, moveRotation, selectedKeys]);

  const handleMoveMode = useCallback(() => {
    if (modeRef.current === 'move') {
      setMoveRotation(0);
      setMode('interact');
      return;
    }
    if (selectedKeys.length === 0) {
      showToast('Select blocks first to move them.', 'warning');
      return;
    }
    const valid = buildClipboardFromKeys(selectedKeys);
    if (valid.length === 0) {
      showToast('Select blocks first to move them.', 'warning');
      return;
    }
    setMoveRotation(0);
    selectActivatedBySelectAllRef.current = false;
    setMode('move');
    showToast('Move mode active — press R to rotate, then click destination.');
  }, [buildClipboardFromKeys, selectedKeys, showToast]);

  const handleMoveAt = useCallback(
    (ax: number, ay: number, az: number) => {
      if (selectedKeys.length === 0) {
        showToast('Select blocks first to move them.', 'warning');
        return;
      }
      const airIds = new Set([
        'minecraft:air',
        'minecraft:cave_air',
        'minecraft:void_air',
        'minecraft:structure_void',
      ]);
      const sourceMap = new Map<string, string>();
      let minX = Infinity;
      let minY = Infinity;
      let minZ = Infinity;
      for (const k of selectedKeys) {
        const spec = blocksRef.current[k];
        if (!spec || airIds.has(spec.split('[', 1)[0])) continue;
        sourceMap.set(k, spec);
        const [sx, sy, sz] = parseBlockKey(k);
        minX = Math.min(minX, sx);
        minY = Math.min(minY, sy);
        minZ = Math.min(minZ, sz);
      }
      if (sourceMap.size === 0) {
        showToast('Select blocks first to move them.', 'warning');
        return;
      }

      const steps = (moveRotation / 90) % 4;
      const pairs: Array<{ oldKey: string; dx: number; dy: number; dz: number; blockId: string }> = [];
      for (const [oldKey, spec] of sourceMap.entries()) {
        const [sx, sy, sz] = parseBlockKey(oldKey);
        let rx = sx - minX;
        const ry = sy - minY;
        let rz = sz - minZ;
        let blockId = spec;
        for (let s = 0; s < steps; s++) {
          const nx = -rz;
          const nz = rx;
          rx = nx;
          rz = nz;
          blockId = rotateBlockSpecHorizontalCW(blockId);
        }
        pairs.push({ oldKey, dx: rx, dy: ry, dz: rz, blockId });
      }
      let rotMinX = Infinity;
      let rotMinZ = Infinity;
      for (const p of pairs) {
        if (p.dx < rotMinX) rotMinX = p.dx;
        if (p.dz < rotMinZ) rotMinZ = p.dz;
      }

      const resolved = pairs.map((p) => {
        const tx = ax + (p.dx - rotMinX);
        const ty = ay + p.dy;
        const tz = az + (p.dz - rotMinZ);
        const targetKey = makeBlockKey(tx, ty, tz);
        const outOfBounds =
          tx < GRID_MIN_XZ ||
          tx > GRID_MAX_XZ ||
          tz < GRID_MIN_XZ ||
          tz > GRID_MAX_XZ ||
          ty < 0 ||
          ty > GRID_MAX_Y;
        const locked = Boolean(importedFloorModeRef.current && lockedFloorKeysRef.current.has(targetKey));
        return { ...p, targetKey, canPlace: !outOfBounds && !locked };
      });

      const changed = resolved.some((r) =>
        r.canPlace ? r.targetKey !== r.oldKey || r.blockId !== sourceMap.get(r.oldKey) : false,
      );
      if (!changed) {
        setMoveRotation(0);
        return;
      }

      const newKeys: string[] = [];
      let movedCount = 0;
      let keptCount = 0;
      commitBlocks((prev) => {
        const next = { ...prev };
        for (const oldKey of sourceMap.keys()) {
          delete next[oldKey];
        }
        for (const r of resolved) {
          if (!r.canPlace) {
            const orig = sourceMap.get(r.oldKey);
            if (orig) next[r.oldKey] = orig;
            newKeys.push(r.oldKey);
            keptCount++;
            continue;
          }
          next[r.targetKey] = r.blockId;
          newKeys.push(r.targetKey);
          movedCount++;
        }
        return next;
      });

      setSelectedKeys(newKeys);
      setMoveRotation(0);
      if (movedCount > 0) {
        wakeLiquidsNear(blocksRef.current, [
          ...sourceMap.keys(),
          ...resolved.filter((r) => r.canPlace).map((r) => r.targetKey),
        ]);
        showToast(
          keptCount > 0
            ? `Moved ${movedCount} block${movedCount > 1 ? 's' : ''} (${keptCount} kept inside bounds).`
            : `Moved ${movedCount} block${movedCount > 1 ? 's' : ''} to (${ax}, ${ay}, ${az}).`,
        );
      } else {
        showToast('Not enough space to move blocks there.', 'warning');
      }
    },
    [commitBlocks, moveRotation, selectedKeys, showToast, wakeLiquidsNear],
  );

  const handleDuplicate = useCallback(() => {
    const sourceKeys = selectedKeys.length > 0 ? selectedKeys : Object.keys(blocks);
    if (sourceKeys.length === 0) {
      showToast('No blocks to duplicate.');
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    for (const k of sourceKeys) {
      const [x] = parseBlockKey(k);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
    const shiftX = selectedKeys.length > 0 ? 1 : maxX - minX + 2;
    const newKeys: string[] = [];
    let added = 0;
    commitBlocks((prev) => {
      const next = { ...prev };
      for (const k of sourceKeys) {
        const blockId = prev[k];
        if (!blockId) continue;
        const [x, y, z] = parseBlockKey(k);
        const nx = x + shiftX;
        if (nx > GRID_MAX_XZ || nx < GRID_MIN_XZ) continue;
        const nk = makeBlockKey(nx, y, z);
        next[nk] = blockId;
        newKeys.push(nk);
        added++;
      }
      return next;
    });
    if (added > 0) {
      if (selectedKeys.length > 0) setSelectedKeys(newKeys);
      showToast(`Duplicated ${added} blocks.`);
    } else {
      showToast('Not enough space on +X axis to duplicate.');
    }
  }, [blocks, commitBlocks, selectedKeys, showToast]);

  const handleUndo = useCallback(() => {
    const prevH = historyRef.current;
    if (prevH.length === 0) return;
    resetLiquidSimulation();
    const previous = prevH[prevH.length - 1];
    const current = blocksRef.current;
    const nextHistory = prevH.slice(0, -1);
    const nextFuture = [current, ...futureRef.current.slice(0, MAX_HISTORY - 1)];
    blocksRef.current = previous;
    historyRef.current = nextHistory;
    futureRef.current = nextFuture;
    setBlocks(previous);
    setHistory(nextHistory);
    setFuture(nextFuture);
    setSelectedKeys((prev) => prev.filter((k) => k in previous));
    setSaveState('dirty');
  }, [resetLiquidSimulation]);

  const handleRedo = useCallback(() => {
    const prevF = futureRef.current;
    if (prevF.length === 0) return;
    resetLiquidSimulation();
    const restored = prevF[0];
    const current = blocksRef.current;
    const nextHistory = [...historyRef.current.slice(-(MAX_HISTORY - 1)), current];
    const nextFuture = prevF.slice(1);
    blocksRef.current = restored;
    historyRef.current = nextHistory;
    futureRef.current = nextFuture;
    setBlocks(restored);
    setHistory(nextHistory);
    setFuture(nextFuture);
    setSelectedKeys((prev) => prev.filter((k) => k in restored));
    setSaveState('dirty');
  }, [resetLiquidSimulation]);

  const handleClear = useCallback(() => {
    if (Object.keys(blocks).length === 0) return;
    resetLiquidSimulation();
    commitBlocks(() => ({}));
    setSelectedKeys([]);
    setMoveRotation(0);
    if (modeRef.current === 'move') setMode('interact');
    importedFloorModeRef.current = false;
    importedFloorKeysRef.current = new Set();
    lockedFloorKeysRef.current = new Set();
    setImportedFloorMode(false);
    setLockedFloorKeys([]);
    showToast('Grid cleared (Undo available).');
  }, [blocks, commitBlocks, resetLiquidSimulation, showToast]);

  const handleSave = useCallback(() => {
    setSaveState('saving');
    const draft: BuilderProject = {
      id: projectId,
      title,
      blocks,
      chestInventories,
      medievalLootChests,
      scriptMode,
      commandName: sanitizeCommandName(commandName),
      updatedAt: Date.now(),
      storage: 'local',
    };
    try {
      const saved = saveLocalProject(draft);
      setIsPersisted(true);
      setProjects((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
      setSaveState('saved');
      showToast('Saved to localStorage.');
    } catch (error) {
      setSaveState('dirty');
      showToast(error instanceof Error ? error.message.slice(0, 80) : 'Failed to save project.');
    }
  }, [blocks, chestInventories, commandName, medievalLootChests, projectId, scriptMode, showToast, title]);

  const saveTimerRef = useRef<number | null>(null);
  const saveIdleRef = useRef<number | null>(null);
  useEffect(() => {
    if (saveState !== 'dirty') return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    saveTimerRef.current = window.setTimeout(() => {
      if (typeof win.requestIdleCallback === 'function') {
        saveIdleRef.current = win.requestIdleCallback(() => handleSave(), { timeout: 2000 });
      } else {
        handleSave();
      }
    }, 4000);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (saveIdleRef.current && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(saveIdleRef.current);
        saveIdleRef.current = null;
      }
    };
  }, [saveState, handleSave]);

  const handleExport = useCallback(() => {
    const safeTitle = title || 'bedrock_build';
    if (exportFormat === 'mcstructure') {
      const bytes = generateMcStructureBinary(blocksRef.current, chestInventories);
      downloadMcStructureFile(safeTitle, bytes);
      showToast(`Downloaded ${sanitizeFileName(safeTitle)}.mcstructure`);
      return;
    }
    const code = generateBedrockScript({
      title,
      commandName,
      blocks: blocksRef.current,
      chestInventories,
      medievalLootChests,
      mode: scriptMode,
    });
    downloadScriptFile(safeTitle, code);
    showToast(`Downloaded ${sanitizeFileName(safeTitle)}.js`);
  }, [chestInventories, commandName, exportFormat, medievalLootChests, scriptMode, showToast, title]);

  const handleSelectBlock = useCallback((id: string) => {
    if (!id || id === selectedBlockIdRef.current) {
      setSelectedBlockId('');
      if (modeRef.current === 'place' || modeRef.current === 'replace') {
        setMode('interact');
      }
      return;
    }
    setSelectedBlockId(id);
    const nextDef = BLOCK_MAP.get(id);
    if (id === 'minecraft:hopper') {
      setManualVertical('down');
    } else if (!nextDef?.verticalRotatable) {
      setManualVertical('none');
    }
    setManualWall('floor');
    if (
      modeRef.current === 'delete' ||
      modeRef.current === 'paste' ||
      modeRef.current === 'interact'
    ) {
      setMode('place');
    }
  }, []);

  const handleToggleBlockCollapse = useCallback(() => {
    setBlockCollapsed((c) => !c);
  }, []);

  const handleToggleCodeCollapse = useCallback(() => {
    setCodeCollapsed((c) => !c);
  }, []);

  const handleMobileBlockToggleCollapse = useCallback(() => {
    setMobileBlockCollapsed((prev) => !prev);
    setMobileBuilderPct((p) => (p > 60 ? 55 : p));
  }, []);

  const handleMobileCodeClose = useCallback(() => {
    setMobileTab('blocks');
  }, []);

  const handleScriptModeChange = useCallback((m: ScriptMode) => {
    setScriptMode(m);
    setSaveState('dirty');
  }, []);

  const handleCommandNameChange = useCallback((v: string) => {
    setCommandName(v);
    setSaveState('dirty');
  }, []);

  const resetImportedFloor = () => {
    importedFloorModeRef.current = false;
    importedFloorKeysRef.current = new Set();
    lockedFloorKeysRef.current = new Set();
    setImportedFloorMode(false);
    setLockedFloorKeys([]);
  };

  const handleCreateNew = (customTitle?: string) => {
    const cleanTitle = customTitle?.trim() || 'Untitled Build';
    resetLiquidSimulation();
    resetImportedFloor();
    setProjectId(generateProjectId());
    setIsPersisted(false);
    setTitle(cleanTitle);
    setCommandName(sanitizeCommandName(cleanTitle) || 'my_build');
    setBlocks({});
    setChestInventories({});
    setMedievalLootChests([]);
    setActiveChestKey(null);
    setHistory([]);
    setFuture([]);
    setSelectedKeys([]);
    setSaveState('idle');
    setStartMenuOpen(false);
    setStartMenuClosable(false);
    showToast(`New structure "${cleanTitle}" ready.`);
  };

  const handleCreateFromTemplate = (template: StructureTemplate) => {
    resetLiquidSimulation();
    resetImportedFloor();
    setProjectId(generateProjectId());
    setIsPersisted(false);
    setTitle(template.name);
    setCommandName(sanitizeCommandName(template.commandName) || 'my_build');
    setBlocks({ ...template.blocks });
    setChestInventories({});
    setMedievalLootChests([]);
    setActiveChestKey(null);
    setHistory([]);
    setFuture([]);
    setSelectedKeys([]);
    setSaveState('dirty');
    setStartMenuOpen(false);
    setStartMenuClosable(false);
    showToast(`Template "${template.name}" ready.`);
  };

  const handleImportStructure = (imported: ImportedStructure) => {
    resetLiquidSimulation();
    if (imported.format === 'mcstructure') {
      const floorKeys = new Set<string>();
      for (const k in imported.blocks) {
        const [, y] = parseBlockKey(k);
        if (y === 0) floorKeys.add(k);
      }
      importedFloorModeRef.current = true;
      importedFloorKeysRef.current = floorKeys;
      lockedFloorKeysRef.current = new Set();
      setImportedFloorMode(true);
      setLockedFloorKeys([]);
    } else {
      resetImportedFloor();
    }
    setProjectId(generateProjectId());
    setIsPersisted(false);
    setTitle(imported.title);
    setCommandName(imported.commandName);
    setBlocks(imported.blocks);
    setChestInventories(imported.chestInventories);
    setMedievalLootChests([]);
    setExportFormat(imported.format);
    setActiveChestKey(null);
    setHistory([]);
    setFuture([]);
    setSelectedKeys([]);
    setSaveState('dirty');
    setStartMenuOpen(false);
    setStartMenuClosable(false);
    if (imported.clippedCount > 0) {
      showToast(
        `Imported "${imported.title}" (${imported.blockCount} blocks; ${imported.clippedCount} clipped to 48×32×48 grid).`,
        'warning',
      );
    } else {
      showToast(`Imported "${imported.title}" (${imported.blockCount} blocks).`);
    }
  };

  const handleLoadProject = (proj: BuilderProject) => {
    resetLiquidSimulation();
    resetImportedFloor();
    setProjectId(proj.id);
    setIsPersisted(true);
    setTitle(proj.title);
    setCommandName(proj.commandName);
    setScriptMode(proj.scriptMode);
    setBlocks(proj.blocks);
    setChestInventories(proj.chestInventories ?? {});
    setMedievalLootChests(proj.medievalLootChests ?? []);
    setActiveChestKey(null);
    setHistory([]);
    setFuture([]);
    setSelectedKeys([]);
    setSaveState('saved');
    setStartMenuOpen(false);
    setStartMenuClosable(false);
    showToast(`Loaded "${proj.title}".`);
  };

  const handleDeleteProject = (id: string) => {
    deleteLocalProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (id === projectId) {
      setIsPersisted(false);
    }
    showToast('Project deleted.');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (startMenuOpen || projectsOpen || activeChestKey !== null) return;
      const target = e.target as HTMLElement | null;
      const isTyping = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'));
      if (
        previewMode &&
        !isTyping &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        (e.key.toLowerCase() === 'c' || e.code === 'KeyC')
      ) {
        e.preventDefault();
        if (e.repeat) return;
        handlePreviewCameraModeChange(previewCameraMode === 'fps' ? 'free' : 'fps');
        return;
      }
      if (previewMode && previewCameraMode === 'fps') {
        if (e.key === 'Escape' && !document.pointerLockElement) {
          exitPreviewMode();
        }
        return;
      }
      if (previewMode && previewCameraMode === 'free' && e.key === 'Escape') {
        if (freeCamBlocksOpen) {
          setFreeCamBlocksOpen(false);
          return;
        }
        if (selectedKeys.length > 0 && !document.pointerLockElement) {
          selectActivatedBySelectAllRef.current = false;
          setSelectedKeys([]);
          return;
        }
        if (!document.pointerLockElement) {
          exitPreviewMode();
        }
        return;
      }
      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopy();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicate();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        const hc = hoverCoordRef.current;
        if (hc && clipboard.length > 0) {
          handlePasteAt(hc[0], hc[1], hc[2]);
        } else {
          handlePasteMode();
        }
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        handleRotateSelected();
      } else if (e.key.toLowerCase() === 'q' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleToggleMode('replace');
      } else if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleMoveMode();
      } else if (
        e.key.toLowerCase() === 'a' &&
        !e.altKey &&
        (modeRef.current === 'select' ||
          (e.ctrlKey || e.metaKey) ||
          (!previewMode && selectedKeys.length > 0))
      ) {
        e.preventDefault();
        if (modeRef.current !== 'select' && !(e.ctrlKey || e.metaKey)) {
          selectActivatedBySelectAllRef.current = false;
          handleClearSelection();
        } else {
          handleSelectAll();
        }
      } else if (e.key === '1') {
        handleToggleMode('place');
      } else if (e.key === '2') {
        handleToggleMode('delete');
      } else if (e.key === '3') {
        handleToggleMode('select');
      } else if (e.key === '4') {
        handleToggleMode('rotate');
      } else if (e.key === 'Escape') {
        selectActivatedBySelectAllRef.current = false;
        setSelectedKeys([]);
        setMode('interact');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clipboard.length,
    exitPreviewMode,
    handleCopy,
    handleDuplicate,
    handlePasteAt,
    handlePasteMode,
    handleMoveMode,
    handleRedo,
    handleClearSelection,
    handleSelectAll,
    handleToggleMode,
    handleUndo,
    handleRotateSelected,
    handlePreviewCameraModeChange,
    freeCamBlocksOpen,
    previewCameraMode,
    previewMode,
    projectsOpen,
    selectedKeys.length,
    startMenuOpen,
    activeChestKey,
  ]);

  const startResize = (
    e: ReactPointerEvent<HTMLElement>,
    kind: 'vertical' | 'horizontal' | 'corner' | 'mobile-horizontal',
  ) => {
    e.preventDefault();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const container = workspaceRef.current;
    if (!container) return;
    setIsResizing(true);

    const onMove = (moveEvent: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (kind === 'vertical' || kind === 'corner') {
        const pct = ((moveEvent.clientX - rect.left) / rect.width) * 100;
        const clamped = Math.max(36, Math.min(86, pct));
        setLeftWidthPct(clamped);
        if (clamped < 84) setCodeCollapsed(false);
      }

      if (kind === 'horizontal' || kind === 'corner') {
        const pct = ((moveEvent.clientY - rect.top) / rect.height) * 100;
        const clamped = Math.max(26, Math.min(88, pct));
        setBuilderHeightPct(clamped);
        if (clamped < 86) setBlockCollapsed(false);
      }

      if (kind === 'mobile-horizontal') {
        const pct = ((moveEvent.clientY - rect.top) / rect.height) * 100;
        const clamped = Math.max(30, Math.min(78, pct));
        setMobileBuilderPct(clamped);
        if (clamped < 70) setMobileBlockCollapsed(false);
        else if (clamped > 74) setMobileBlockCollapsed(true);
      }
    };

    const onUp = () => {
      setIsResizing(false);
      try {
        target.releasePointerCapture(e.pointerId);
      } catch {
        // Capture may already be released
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const renderToolRail = (compact: boolean, allInRail = false, horizontal = false) => {
    const btnSize = horizontal
      ? 'h-6 w-6 rounded-md sm:h-7 sm:w-7 sm:rounded-lg'
      : compact
      ? 'h-6 w-6 rounded-md'
      : 'h-8 w-8 rounded-lg';
    const iconSize = horizontal
      ? 'h-3.5 w-3.5'
      : compact
      ? 'h-3 w-3'
      : 'h-4 w-4';
    const posClass = allInRail
      ? horizontal
        ? 'studio-scroll fixed top-12 left-1/2 z-50 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-row flex-nowrap items-center gap-0.5 overflow-x-auto rounded-lg border border-slate-700/85 bg-[#0f172a]/90 p-0.5 shadow-xl sm:top-3 sm:max-w-[calc(100vw-16rem)] sm:rounded-xl'
        : compact
        ? 'fixed top-1/2 left-1.5 z-50 flex max-h-[calc(100vh-5rem)] -translate-y-1/2 flex-col flex-wrap content-start items-center gap-0.5 rounded-lg border border-slate-700/85 bg-[#0f172a]/88 p-0.5 shadow-xl'
        : 'fixed top-1/2 left-2.5 z-50 flex max-h-[calc(100vh-5.5rem)] -translate-y-1/2 flex-col flex-wrap content-start items-center gap-1 rounded-xl border border-slate-700/85 bg-[#0f172a]/88 p-1 shadow-xl'
      : compact
      ? 'absolute top-1/2 left-1.5 z-10 flex max-h-[calc(100%-3rem)] -translate-y-1/2 flex-col flex-wrap content-start items-center gap-0.5 rounded-lg border border-slate-700/85 bg-[#0f172a]/88 p-0.5 shadow-lg'
      : 'absolute top-1/2 left-2.5 z-10 flex max-h-[calc(100%-3.75rem)] -translate-y-1/2 flex-col flex-wrap content-start items-center gap-1 rounded-xl border border-slate-700/85 bg-[#0f172a]/88 p-1 shadow-lg';
    return (
      <div
        role="toolbar"
        aria-label="Builder tools"
        aria-orientation={horizontal ? 'horizontal' : 'vertical'}
        onPointerDown={allInRail ? (e) => e.stopPropagation() : undefined}
        className={posClass}
      >
        <button
          type="button"
          onClick={() => handleToggleMode('place')}
          title={mode === 'place' ? 'Place (1) · Click again to exit' : 'Place (1)'}
          aria-label="Place"
          aria-pressed={mode === 'place'}
          className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center transition-colors ${
            mode === 'place'
              ? 'bg-sky-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <PlusSquare className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => handleToggleMode('delete')}
          title={mode === 'delete' ? 'Delete (2) · Click again to exit' : 'Delete (2)'}
          aria-label="Delete"
          aria-pressed={mode === 'delete'}
          className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center transition-colors ${
            mode === 'delete'
              ? 'bg-rose-500 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Trash2 className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => handleToggleMode('select')}
          title={mode === 'select' ? 'Select (3) · Click again to exit' : 'Select (3)'}
          aria-label="Select"
          aria-pressed={mode === 'select'}
          className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center transition-colors ${
            mode === 'select'
              ? 'bg-amber-400 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <MousePointerClick className={iconSize} />
        </button>
        <button
          type="button"
          onClick={() => handleToggleMode('rotate')}
          title={mode === 'rotate' ? 'Rotate (4) · Click again to exit' : 'Rotate (4)'}
          aria-label="Rotate"
          aria-pressed={mode === 'rotate'}
          className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center transition-colors ${
            mode === 'rotate'
              ? 'bg-purple-500 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <RotateCw className={iconSize} />
        </button>
        {(allInRail || !compact) && (
          <button
            type="button"
            onClick={() => handleToggleMode('replace')}
            title={mode === 'replace' ? 'Replace (Q) · Click again to exit' : 'Replace (Q)'}
            aria-label="Replace"
            aria-pressed={mode === 'replace'}
            className={`${allInRail ? 'flex' : 'hidden lg:flex'} ${btnSize} shrink-0 cursor-pointer items-center justify-center transition-colors ${
              mode === 'replace'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Replace className={iconSize} />
          </button>
        )}
        {(allInRail || !compact) && (
          <button
            type="button"
            onClick={handleMoveMode}
            title={mode === 'move' ? 'Move (M) · Click again to exit' : 'Move (M · R to rotate)'}
            aria-label="Move"
            aria-pressed={mode === 'move'}
            className={`${allInRail ? 'flex' : 'hidden lg:flex'} ${btnSize} shrink-0 cursor-pointer items-center justify-center transition-colors ${
              mode === 'move'
                ? 'bg-indigo-500 text-white'
                : 'text-indigo-300 hover:bg-slate-800 hover:text-indigo-200'
            }`}
          >
            <Move className={iconSize} />
          </button>
        )}

        <div
          className={
            horizontal
              ? 'mx-0.5 h-4 w-px shrink-0 bg-slate-700/90'
              : compact
              ? 'my-0.5 h-px w-3.5 shrink-0 bg-slate-700/90'
              : 'my-0.5 h-px w-5 shrink-0 bg-slate-700/90'
          }
        />

        <button
          type="button"
          onClick={handleDuplicate}
          title="Duplicate (Ctrl+D)"
          aria-label="Duplicate"
          className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center text-sky-300 transition-colors hover:bg-slate-800 hover:text-sky-200`}
        >
          <CopyPlus className={iconSize} />
        </button>
        <button
          type="button"
          onClick={handleCopy}
          title="Copy (Ctrl+C)"
          aria-label="Copy"
          className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center text-amber-300 transition-colors hover:bg-slate-800 hover:text-amber-200`}
        >
          <Copy className={iconSize} />
        </button>
        <button
          type="button"
          onClick={handlePasteMode}
          title={mode === 'paste' ? 'Paste · Click again to exit' : 'Paste (Ctrl+V · R to rotate)'}
          aria-label="Paste"
          aria-pressed={mode === 'paste'}
          className={`relative flex ${btnSize} shrink-0 cursor-pointer items-center justify-center transition-colors ${
            mode === 'paste'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-emerald-300 hover:bg-slate-800 hover:text-emerald-200'
          }`}
        >
          <ClipboardPaste className={iconSize} />
          {clipboard.length > 0 && (
            <span
              className={`pointer-events-none absolute -top-0.5 -right-0.5 flex items-center justify-center rounded-full px-0.5 font-mono leading-none font-bold tabular-nums ${
                compact ? 'h-2.5 min-w-2.5 text-[7px]' : 'h-3.5 min-w-3.5 text-[9px]'
              } ${
                mode === 'paste'
                  ? 'bg-slate-950 text-emerald-300'
                  : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {clipboard.length > 99 ? '99+' : clipboard.length}
            </span>
          )}
        </button>
        {allInRail && (
          <button
            type="button"
            onClick={handleSelectAll}
            title={
              mode === 'select' && selectedKeys.length > 0
                ? 'Cancel Select All (A)'
                : 'Select All Blocks (A)'
            }
            aria-label="Select All Blocks"
            aria-pressed={mode === 'select' && selectedKeys.length > 0}
            className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center transition-colors ${
              horizontal ? '' : 'lg:hidden'
            } ${
              mode === 'select' && selectedKeys.length > 0
                ? 'bg-amber-400 text-slate-950'
                : 'text-amber-200 hover:bg-slate-800 hover:text-amber-100'
            }`}
          >
            <CheckSquare className={iconSize} />
          </button>
        )}
        {allInRail && (
          <>
            <div
              className={
                horizontal
                  ? 'mx-0.5 h-4 w-px shrink-0 bg-slate-700/90'
                  : compact
                  ? 'my-0.5 h-px w-3.5 shrink-0 bg-slate-700/90'
                  : 'my-0.5 h-px w-5 shrink-0 bg-slate-700/90'
              }
            />
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35`}
            >
              <Undo2 className={iconSize} />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={handleRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className={`flex ${btnSize} shrink-0 cursor-pointer items-center justify-center text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35`}
            >
              <Redo2 className={iconSize} />
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0f172a] text-slate-100">
      <header className="flex shrink-0 flex-col gap-1.5 border-b border-slate-700/80 bg-[#182338] px-1.5 py-1.5 sm:px-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-2 lg:px-3.5 lg:py-2">
        {/* Row 1 (mobile/tablet) / Left (desktop): Project controls */}
        <div className="flex min-w-0 items-center gap-1.5 lg:justify-self-start">
          <button
            type="button"
            onClick={() => setProjectsOpen(true)}
            title="Open saved projects"
            aria-label="Open saved projects"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 p-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 sm:px-2.5 sm:py-1.5"
          >
            <FolderOpen className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden sm:inline">Projects</span>
          </button>
          <input
            type="text"
            value={title}
            maxLength={60}
            onChange={(e) => {
              setTitle(e.target.value);
              setSaveState('dirty');
            }}
            placeholder="Structure name..."
            aria-label="Project name"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none lg:w-32 lg:flex-none xl:w-48"
          />
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saveState === 'saving'}
            title="Save Project"
            aria-label="Save Project"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-60 sm:px-2.5 sm:py-1.5"
          >
            <Save className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">
              {saveState === 'saving'
                ? 'Saving...'
                : saveState === 'saved'
                ? 'Saved'
                : 'Save'}
            </span>
          </button>
          {/* Desktop / Windows only: Undo, Redo, Clear next to Save */}
          <div className="hidden shrink-0 items-center gap-0.5 rounded-lg border border-slate-700/80 bg-slate-900/70 p-0.5 lg:flex">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="cursor-pointer rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={handleRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="cursor-pointer rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              title="Clear entire grid"
              aria-label="Clear entire grid"
              className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={onBackHome}
            title="Back to Tools"
            aria-label="Back to Tools"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        {/* Center (desktop / Windows only): Preview Build button */}
        <div className="hidden lg:flex lg:items-center lg:justify-center">
          <button
            type="button"
            onClick={enterPreviewMode}
            title="Preview Build (First-Person Minecraft Mode)"
            aria-label="Preview Build"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-emerald-500 text-slate-950 shadow-[0_2px_0_#065f46] transition-transform hover:bg-emerald-400 active:translate-y-0.5"
          >
            <Play className="h-4 w-4 translate-x-[0.5px] -rotate-12 fill-slate-950" />
          </button>
        </div>

        {/* Row 2 (mobile/tablet) / Right (desktop): History, Orientation & Single Export */}
        <div className="flex min-w-0 flex-nowrap items-center justify-between gap-0.5 sm:gap-1.5 lg:justify-self-end lg:justify-end">
          <div className="flex min-w-0 items-center gap-0.5 sm:gap-1.5">
            <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-700/80 bg-slate-900/70 p-0.5 lg:hidden">
              <button
                type="button"
                disabled={history.length === 0}
                onClick={handleUndo}
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
                className="cursor-pointer rounded-md p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 sm:p-1.5"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={future.length === 0}
                onClick={handleRedo}
                title="Redo (Ctrl+Y)"
                aria-label="Redo"
                className="cursor-pointer rounded-md p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 sm:p-1.5"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClear}
                title="Clear entire grid"
                aria-label="Clear entire grid"
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 sm:p-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={toggleAutoFace}
                title={
                  autoFace
                    ? 'Auto-Face ON: Blocks rotate to match your view direction (click to lock)'
                    : 'Auto-Face OFF: Using manual facing (click to follow camera)'
                }
                aria-label="Toggle auto-face"
                className={`flex cursor-pointer items-center gap-1 rounded-lg border p-1 text-xs font-semibold whitespace-nowrap transition-colors sm:px-2 sm:py-1.5 ${
                  autoFace
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Compass className={`h-3.5 w-3.5 ${autoFace ? 'text-emerald-300' : 'text-slate-400'}`} />
                <span className="hidden sm:inline">Auto</span>
              </button>
              <button
                type="button"
                onClick={handleRotateSelected}
                title={
                  selectedKeys.length > 0
                    ? `Rotate ${selectedKeys.length} selected block(s) 90° (R)`
                    : `Manual rotate facing: ${(
                        BLOCK_MAP.get(selectedBlockId)?.wallMountable
                          ? selectedBlockId === 'minecraft:lever' && (manualWall === 'floor' || manualWall === 'ceiling')
                            ? `${manualWall} ${facing === 'east' || facing === 'west' ? 'E-W' : 'N-S'}`
                            : manualWall
                          : (BLOCK_MAP.get(selectedBlockId)?.verticalRotatable ||
                              selectedBlockId === 'minecraft:hopper') &&
                            manualVertical !== 'none'
                          ? manualVertical
                          : facing
                      ).toUpperCase()} (R)`
                }
                aria-label="Rotate facing or selection"
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-purple-500/50 bg-purple-500/15 p-1 text-xs font-semibold text-purple-200 whitespace-nowrap hover:bg-purple-500/25 sm:px-2 sm:py-1.5"
              >
                <RotateCw className="h-3.5 w-3.5 text-purple-300" />
                <span className="hidden max-w-[92px] truncate capitalize sm:inline">
                  {selectedKeys.length > 0
                    ? `Rotate (${selectedKeys.length})`
                    : autoFace
                    ? 'Turn'
                    : BLOCK_MAP.get(selectedBlockId)?.wallMountable
                    ? selectedBlockId === 'minecraft:lever' && (manualWall === 'floor' || manualWall === 'ceiling')
                      ? `${manualWall} ${facing === 'east' || facing === 'west' ? 'E-W' : 'N-S'}`
                      : manualWall
                    : (BLOCK_MAP.get(selectedBlockId)?.verticalRotatable ||
                        selectedBlockId === 'minecraft:hopper') &&
                      manualVertical !== 'none'
                    ? manualVertical
                    : facing}
                </span>
              </button>
            </div>

            <div
              role="group"
              aria-label="Camera views"
              className="flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-700/80 bg-slate-900/70 p-0.5 text-[11px] font-semibold text-slate-200"
            >
              <button
                type="button"
                onClick={() => cameraPresetRef.current?.('iso')}
                title="Isometric View (Reset)"
                aria-label="Isometric View"
                className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 hover:bg-slate-800 hover:text-white sm:px-2"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Iso</span>
              </button>
              <button
                type="button"
                onClick={() => cameraPresetRef.current?.('top')}
                title="Top View"
                aria-label="Top View"
                className="cursor-pointer rounded-md px-1.5 py-1 hover:bg-slate-800 hover:text-white sm:px-2"
              >
                Top
              </button>
              <button
                type="button"
                onClick={() => cameraPresetRef.current?.('front')}
                title="Front View"
                aria-label="Front View"
                className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 hover:bg-slate-800 hover:text-white sm:px-2"
              >
                <Compass className="h-3.5 w-3.5 sm:hidden" />
                <span className="hidden sm:inline">Front</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSelectAll}
              title={
                mode === 'select' && selectedKeys.length > 0
                  ? 'Cancel Select All (A)'
                  : 'Select All Blocks (A)'
              }
              aria-label="Select All Blocks"
              aria-pressed={mode === 'select' && selectedKeys.length > 0}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border p-1 text-xs font-semibold whitespace-nowrap transition-colors sm:px-2 sm:py-1.5 lg:hidden ${
                mode === 'select' && selectedKeys.length > 0
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <CheckSquare
                className={`h-3.5 w-3.5 ${
                  mode === 'select' && selectedKeys.length > 0 ? 'text-amber-300' : 'text-slate-400'
                }`}
              />
              <span className="hidden sm:inline">All</span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleMode('replace')}
              title="Replace Mode (Q): click existing blocks to swap with selected block"
              aria-label="Replace Mode"
              aria-pressed={mode === 'replace'}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border p-1 text-xs font-semibold whitespace-nowrap transition-colors sm:px-2 sm:py-1.5 lg:hidden ${
                mode === 'replace'
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Replace
                className={`h-3.5 w-3.5 ${
                  mode === 'replace' ? 'text-cyan-300' : 'text-slate-400'
                }`}
              />
              <span className="hidden sm:inline">Replace</span>
            </button>

            <button
              type="button"
              onClick={handleMoveMode}
              title={
                mode === 'move'
                  ? 'Move (M) · Click again to exit'
                  : 'Move Mode (M): move selected blocks to a new location'
              }
              aria-label="Move Mode"
              aria-pressed={mode === 'move'}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border p-1 text-xs font-semibold whitespace-nowrap transition-colors sm:px-2 sm:py-1.5 lg:hidden ${
                mode === 'move'
                  ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Move
                className={`h-3.5 w-3.5 ${
                  mode === 'move' ? 'text-indigo-300' : 'text-slate-400'
                }`}
              />
              <span className="hidden sm:inline">Move</span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1 lg:border-l lg:border-slate-700/80 lg:pl-1.5">
            <div
              title="Saved in browser localStorage"
              className="hidden items-center gap-1 px-1.5 py-1 text-[11px] font-medium text-slate-300 xl:flex"
            >
              <HardDrive className="h-3.5 w-3.5 text-amber-400" />
              <span>Local</span>
            </div>

            {/* Tablet only: keep Preview Build button next to Export */}
            <button
              type="button"
              onClick={enterPreviewMode}
              title="Preview Build (First-Person Minecraft Mode)"
              aria-label="Preview Build"
              className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-emerald-500 text-slate-950 shadow-[0_2px_0_#065f46] transition-transform hover:bg-emerald-400 active:translate-y-0.5 md:flex lg:hidden"
            >
              <Play className="h-3.5 w-3.5 translate-x-[0.5px] -rotate-12 fill-slate-950" />
            </button>

            <button
              type="button"
              onClick={handleExport}
              title={
                exportFormat === 'mcstructure'
                  ? 'Export as Minecraft Bedrock .mcstructure'
                  : 'Export as Minecraft Bedrock Script API .js'
              }
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-amber-400 px-1.5 py-1 font-display text-[11px] font-bold text-slate-950 shadow-[0_2px_0_#92400e] transition-transform hover:bg-amber-300 active:translate-y-0.5 sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-1.5 sm:text-xs"
            >
              <Download className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span className="whitespace-nowrap">Export</span>
            </button>

            <button
              type="button"
              onClick={onBackHome}
              title="Back to Tools"
              aria-label="Back to Tools"
              className="hidden cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:block"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div ref={workspaceRef} className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className={`flex h-full w-full ${isMobile ? 'flex-col' : 'flex-row'}`}>
          <div
            className={`flex h-full min-w-0 flex-col ${
              disablePanelTransitions ? '' : 'transition-[width] duration-250 ease-out'
            }`}
            style={{
              width: isMobile
                ? '100%'
                : codeCollapsed
                ? 'calc(100% - 40px)'
                : `${leftWidthPct}%`,
            }}
          >
            <div className="relative min-h-0 w-full flex-1">
              <BuilderViewport
                blocks={blocks}
                selectedBlockId={selectedBlockId}
                facing={facing}
                manualVertical={manualVertical}
                manualWall={manualWall}
                autoFace={autoFace}
                mode={mode}
                selectedKeys={selectedKeys}
                clipboard={clipboard}
                movePreview={movePreview}
                onPlaceBlock={handlePlaceBlock}
                onReplaceBlock={handleReplaceBlock}
                onDeleteBlock={handleDeleteBlock}
                onToggleSelect={handleToggleSelect}
                onSelectMany={handleSelectMany}
                onClearSelection={handleClearSelection}
                onRotateBlock={handleRotateBlock}
                onPasteAt={handlePasteAt}
                onMoveAt={handleMoveAt}
                onInteractBlock={handleInteractBlock}
                onPotBlock={handlePotBlock}
                onHoverCoordChange={handleHoverCoordChange}
                cameraPresetRef={cameraPresetRef}
                showFps={showFps}
                showGrid={showGrid}
                importedFloorMode={importedFloorMode}
                lockedFloorKeys={lockedFloorKeys}
                previewMode={previewMode}
                previewCameraMode={previewCameraMode}
                previewPaused={(Boolean(activeChestInfo) && exportFormat !== 'mcstructure') || (isFreeCam && freeCamBlocksOpen)}
                onExitPreview={exitPreviewMode}
                onPreviewCameraModeChange={handlePreviewCameraModeChange}
              />
              {!previewMode && renderToolRail(isMobile)}
            </div>

            {isMobile ? (
              <>
                <div
                  onPointerDown={(e) => startResize(e, 'mobile-horizontal')}
                  className="flex h-5 shrink-0 cursor-row-resize touch-none items-center justify-center bg-[#0f172a]"
                >
                  <div className="h-1 w-14 rounded-full bg-slate-500" />
                </div>

                <div className="flex shrink-0 items-center border-y border-slate-700 bg-[#182338] px-2 py-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setMobileTab('blocks')}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 transition-colors ${
                      mobileTab === 'blocks' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    {selectedBlockThumb ? (
                      <img
                        src={selectedBlockThumb}
                        alt=""
                        className="pixelated h-4 w-4 shrink-0 object-contain"
                        decoding="async"
                        draggable={false}
                      />
                    ) : (
                      <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-sm bg-slate-700/40" />
                    )}
                    Blocks
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileTab('code')}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 transition-colors ${
                      mobileTab === 'code' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Code
                  </button>
                </div>

                <div
                  className={`min-h-0 shrink-0 overflow-hidden ${
                    disablePanelTransitions ? '' : 'transition-[height] duration-250 ease-out'
                  }`}
                  style={{
                    height:
                      mobileTab === 'blocks' && mobileBlockCollapsed
                        ? `${paletteHeaderH}px`
                        : `${100 - mobileBuilderPct}%`,
                  }}
                >
                  {mobileTab === 'blocks' ? (
                    <BlockPalette
                      selectedBlockId={selectedBlockId}
                      facing={facing}
                      autoFace={autoFace}
                      onToggleAutoFace={toggleAutoFace}
                      onRotateFacing={rotateFacing}
                      onSelectBlock={handleSelectBlock}
                      collapsed={mobileBlockCollapsed}
                      onToggleCollapse={handleMobileBlockToggleCollapse}
                      showFps={showFps}
                      onToggleShowFps={onToggleShowFps}
                      showGrid={showGrid}
                      onToggleShowGrid={onToggleShowGrid}
                      onHeaderHeightChange={setPaletteHeaderH}
                      onPreviewBuild={enterPreviewMode}
                    />
                  ) : (
                    <CodePanel
                      code={codePreview.code}
                      exportFormat={exportFormat}
                      onExportFormatChange={handleExportFormatChange}
                      scriptMode={scriptMode}
                      onScriptModeChange={handleScriptModeChange}
                      commandName={commandName}
                      onCommandNameChange={handleCommandNameChange}
                      mcStructureStats={codePreview.mcStructureStats}
                      collapsed={false}
                      onToggleCollapse={handleMobileCodeClose}
                    />
                  )}
                </div>
              </>
            ) : (
              <>
                <div
                  role="separator"
                  aria-orientation="horizontal"
                  aria-label="Resize blocks panel height"
                  onPointerDown={(e) => startResize(e, 'horizontal')}
                  className="group relative flex h-2.5 shrink-0 cursor-row-resize touch-none items-center justify-center bg-[#0f172a] hover:bg-sky-500/30"
                >
                  <div className="h-1 w-14 rounded-full bg-slate-600 transition-colors group-hover:bg-sky-400" />
                </div>

                <div
                  className={`min-h-0 w-full shrink-0 overflow-hidden ${
                    disablePanelTransitions ? '' : 'transition-[height] duration-250 ease-out'
                  }`}
                  style={{
                    height: blockCollapsed
                      ? `${paletteHeaderH}px`
                      : `calc(${100 - builderHeightPct}% - 10px)`,
                  }}
                >
                  <BlockPalette
                    selectedBlockId={selectedBlockId}
                    facing={facing}
                    autoFace={autoFace}
                    onToggleAutoFace={toggleAutoFace}
                    onRotateFacing={rotateFacing}
                    onSelectBlock={handleSelectBlock}
                    collapsed={blockCollapsed}
                    onToggleCollapse={handleToggleBlockCollapse}
                    showFps={showFps}
                    onToggleShowFps={onToggleShowFps}
                    showGrid={showGrid}
                    onToggleShowGrid={onToggleShowGrid}
                    onHeaderHeightChange={setPaletteHeaderH}
                  />
                </div>
              </>
            )}
          </div>

          {!isMobile && (
            <>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize JS code panel width"
                onPointerDown={(e) => startResize(e, 'vertical')}
                className="group relative flex h-full w-2.5 shrink-0 cursor-col-resize touch-none items-center justify-center bg-[#0f172a] hover:bg-sky-500/30"
              >
                <div className="h-14 w-1 rounded-full bg-slate-600 transition-colors group-hover:bg-sky-400" />
              </div>

              <div
                className={`h-full min-w-0 shrink-0 overflow-hidden ${
                  disablePanelTransitions ? '' : 'transition-[width] duration-250 ease-out'
                }`}
                style={{
                  width: codeCollapsed ? '40px' : `calc(${100 - leftWidthPct}% - 10px)`,
                }}
              >
                <CodePanel
                  code={codePreview.code}
                  exportFormat={exportFormat}
                  onExportFormatChange={handleExportFormatChange}
                  scriptMode={scriptMode}
                  onScriptModeChange={handleScriptModeChange}
                  commandName={commandName}
                  onCommandNameChange={handleCommandNameChange}
                  mcStructureStats={codePreview.mcStructureStats}
                  collapsed={codeCollapsed}
                  onToggleCollapse={handleToggleCodeCollapse}
                />
              </div>

              {!blockCollapsed && !codeCollapsed && (
                <button
                  type="button"
                  onPointerDown={(e) => startResize(e, 'corner')}
                  title="Drag corner to resize all 3 panels"
                  aria-label="Resize all three panels"
                  className={`absolute z-30 h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-full border-2 border-slate-900 bg-sky-400 shadow-md hover:scale-125 ${
                    disablePanelTransitions
                      ? 'transition-transform'
                      : 'transition-[left,top,transform] duration-250 ease-out'
                  }`}
                  style={{
                    left: `calc(${leftWidthPct}% + 5px)`,
                    top: `calc(${builderHeightPct}% + 5px)`,
                  }}
                />
              )}
            </>
          )}
        </div>

        {isFreeCam && (
          <>
            {renderToolRail(isMobile, true, isTouchDevice)}

            {freeCamBlocksOpen ? (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="fixed inset-x-0 bottom-0 z-50 h-[calc(46vh+env(safe-area-inset-bottom,0px))] max-h-[342px] min-h-[calc(198px+env(safe-area-inset-bottom,0px))] w-full overflow-hidden border-t border-slate-700/90 bg-[#162033] pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_24px_rgba(0,0,0,0.45)] sm:min-h-[calc(162px+env(safe-area-inset-bottom,0px))]"
              >
                <BlockPalette
                  selectedBlockId={selectedBlockId}
                  facing={facing}
                  autoFace={true}
                  onToggleAutoFace={toggleAutoFace}
                  onRotateFacing={rotateFacing}
                  onSelectBlock={handleSelectBlock}
                  collapsed={false}
                  onToggleCollapse={() => setFreeCamBlocksOpen(false)}
                  showFps={showFps}
                  onToggleShowFps={onToggleShowFps}
                  showGrid={showGrid}
                  onToggleShowGrid={onToggleShowGrid}
                  onHeaderHeightChange={setPaletteHeaderH}
                />
              </div>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setFreeCamBlocksOpen(true)}
                aria-label="Open blocks picker"
                className="fixed bottom-0 left-1/2 z-50 flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-t-xl rounded-b-none border-x border-t border-b-0 border-slate-600/90 bg-[#1b273d]/95 px-3.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] text-xs font-semibold text-white shadow-[0_-4px_16px_rgba(0,0,0,0.4)] transition-colors hover:border-sky-400/70 hover:bg-[#22314d]"
              >
                {selectedBlockThumb ? (
                  <img
                    src={selectedBlockThumb}
                    alt=""
                    className="pixelated h-5 w-5 shrink-0 object-contain"
                    decoding="async"
                    draggable={false}
                  />
                ) : (
                  <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-sm bg-slate-700/40" />
                )}
                <span className="max-w-[140px] truncate">{selectedBlockInfo?.name ?? 'Blocks'}</span>
                <ChevronUp className="h-4 w-4 shrink-0 text-slate-300" />
              </button>
            )}
          </>
        )}

        {toast && (
          <div
            role={toast.variant === 'warning' ? 'alert' : 'status'}
            className={`pointer-events-none fixed bottom-4 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold shadow-xl ${
              toast.variant === 'warning'
                ? 'border-amber-400/70 bg-amber-950/95 text-amber-100'
                : 'border-slate-700 bg-slate-950/92 text-white'
            }`}
          >
            {toast.variant === 'warning' && (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </div>

      <ProjectsModal
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={projects}
        activeProjectId={projectId}
        onCreateNew={() => {
          setProjectsOpen(false);
          setStartMenuClosable(true);
          setStartMenuOpen(true);
        }}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
      />

      <CreateNewModal
        open={startMenuOpen}
        projects={projects}
        onCreateNew={(name) => handleCreateNew(name)}
        onSelectTemplate={handleCreateFromTemplate}
        onImportStructure={handleImportStructure}
        onImportError={(msg) => showToast(msg, 'warning')}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
        onBackHome={onBackHome}
        onClose={
          startMenuClosable
            ? () => {
                setStartMenuOpen(false);
                setStartMenuClosable(false);
              }
            : undefined
        }
      />

      <ChestInventoryModal
        open={Boolean(activeChestInfo) && exportFormat !== 'mcstructure'}
        chestTitle={activeChestInfo?.chestTitle ?? 'Chest'}
        chestKind={activeChestInfo?.chestKind ?? 'normal'}
        slotCount={activeChestInfo?.slots ?? 27}
        items={
          activeChestInfo
            ? chestInventories[activeChestInfo.canonicalKey] ?? []
            : []
        }
        medievalLootActive={
          activeChestInfo
            ? medievalLootChests.includes(activeChestInfo.canonicalKey)
            : false
        }
        onMedievalLootChange={handleMedievalLootChange}
        onChangeItems={handleChestItemsChange}
        onClose={() => setActiveChestKey(null)}
      />
    </div>
  );
}
