import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Box,
  ClipboardPaste,
  Cloud,
  Compass,
  Copy,
  CopyPlus,
  Download,
  FolderOpen,
  HardDrive,
  LogOut,
  MousePointerClick,
  PlusSquare,
  Redo2,
  RotateCw,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { BuilderViewport, type BuilderMode, type PlacementContext } from './BuilderViewport';
import { BlockPalette } from './BlockPalette';
import { CodePanel } from './CodePanel';
import { CreateNewModal } from './CreateNewModal';
import { ProjectsModal } from './ProjectsModal';
import {
  facingToBedOffset,
  formatBlockSpec,
  isBedBlockId,
  normalToWallMount,
  parseBlockSpec,
  rotateBlockSpecCW,
  type BlockFacing,
} from '../lib/blocks';
import {
  deleteCloudProject,
  deleteLocalProject,
  generateProjectId,
  listCloudProjects,
  listLocalProjects,
  saveCloudProject,
  saveLocalProject,
  type BuilderProject,
} from '../lib/projects';
import {
  downloadScriptFile,
  generateBedrockScript,
  makeBlockKey,
  parseBlockKey,
  sanitizeCommandName,
  type BlockEntry,
  type ScriptMode,
} from '../lib/scriptGenerator';

interface BuilderWorkspaceProps {
  user: User | null;
  onSignOut: () => Promise<void>;
  onSwitchToGoogleLogin: () => Promise<void>;
}

const DEFAULT_BLOCK_ID = 'minecraft:grass_block';
const FACING_ORDER: BlockFacing[] = ['north', 'east', 'south', 'west'];
const MAX_HISTORY = 40;
const GRID_MIN_XZ = -16;
const GRID_MAX_XZ = 15;
const GRID_MAX_Y = 31;

export function BuilderWorkspace({
  user,
  onSignOut,
  onSwitchToGoogleLogin,
}: BuilderWorkspaceProps) {
  const storageMode: 'cloud' | 'local' = user ? 'cloud' : 'local';

  const [projectId, setProjectId] = useState<string>(() => generateProjectId());
  const [isPersisted, setIsPersisted] = useState(false);
  const [title, setTitle] = useState('Untitled Build');
  const [commandName, setCommandName] = useState('my_build');
  const [scriptMode, setScriptMode] = useState<ScriptMode>('compact');
  const [blocks, setBlocks] = useState<Record<string, string>>({});

  const [history, setHistory] = useState<Record<string, string>[]>([]);
  const [future, setFuture] = useState<Record<string, string>[]>([]);

  const [selectedBlockId, setSelectedBlockId] = useState<string>(DEFAULT_BLOCK_ID);
  const [facing, setFacing] = useState<BlockFacing>('north');
  const [autoFace, setAutoFace] = useState<boolean>(true);
  const [mode, setMode] = useState<BuilderMode>('place');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [clipboard, setClipboard] = useState<BlockEntry[]>([]);
  const [hoverCoord, setHoverCoord] = useState<[number, number, number] | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [projects, setProjects] = useState<BuilderProject[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [startMenuOpen, setStartMenuOpen] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'dirty'>('idle');
  const [avatarBroken, setAvatarBroken] = useState(false);

  const workspaceRef = useRef<HTMLDivElement>(null);
  const [leftWidthPct, setLeftWidthPct] = useState(66);
  const [builderHeightPct, setBuilderHeightPct] = useState(68);
  const [blockCollapsed, setBlockCollapsed] = useState(false);
  const [codeCollapsed, setCodeCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'blocks' | 'code'>('blocks');
  const [mobileBuilderPct, setMobileBuilderPct] = useState(55);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const rotateFacing = useCallback(() => {
    setAutoFace(false);
    setFacing((prev) => {
      const next = FACING_ORDER[(FACING_ORDER.indexOf(prev) + 1) % FACING_ORDER.length];
      showToast(`Manual facing: ${next.toUpperCase()}`);
      return next;
    });
  }, [showToast]);

  const toggleAutoFace = useCallback(() => {
    setAutoFace((prev) => {
      const next = !prev;
      showToast(
        next
          ? 'Auto-Face ON — blocks follow your camera view.'
          : `Auto-Face OFF — locked to ${facing.toUpperCase()}.`,
      );
      return next;
    });
  }, [facing, showToast]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setProjectsLoading(true);
      try {
        if (user) {
          const list = await listCloudProjects();
          if (active) setProjects(list);
        } else {
          if (active) setProjects(listLocalProjects());
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setProjectsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const generatedCode = useMemo(
    () =>
      generateBedrockScript({
        title,
        commandName,
        blocks,
        mode: scriptMode,
      }),
    [title, commandName, blocks, scriptMode],
  );

  const commitBlocks = useCallback(
    (updater: (prev: Record<string, string>) => Record<string, string>) => {
      setBlocks((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), prev]);
        setFuture([]);
        setSaveState('dirty');
        return next;
      });
    },
    [],
  );

  const handlePlaceBlock = useCallback(
    (x: number, y: number, z: number, ctx: PlacementContext) => {
      const key = makeBlockKey(x, y, z);
      const wall = normalToWallMount(ctx.normal[0], ctx.normal[1], ctx.normal[2]);
      const usedFacing = autoFace ? ctx.facing : facing;
      const usedVertical = autoFace ? ctx.vertical : 'none';

      if (isBedBlockId(selectedBlockId)) {
        const [dx, dz] = facingToBedOffset(usedFacing);
        const hx = x + dx;
        const hz = z + dz;
        if (hx < GRID_MIN_XZ || hx > GRID_MAX_XZ || hz < GRID_MIN_XZ || hz > GRID_MAX_XZ) {
          showToast('Not enough space for 2-block bed here.');
          return;
        }
        if (blocks[makeBlockKey(hx, y, hz)]) {
          showToast('Space blocked for 2-block bed head.');
          return;
        }
      }

      const spec = formatBlockSpec(selectedBlockId, usedFacing, wall, ctx.half, usedVertical);
      commitBlocks((prev) => {
        if (prev[key] === spec) return prev;
        return { ...prev, [key]: spec };
      });
    },
    [autoFace, blocks, commitBlocks, facing, selectedBlockId, showToast],
  );

  const handleRotateBlock = useCallback(
    (key: string) => {
      const current = blocks[key];
      if (!current) return;
      const rotated = rotateBlockSpecCW(current);
      if (rotated === current) {
        showToast('This block cannot be rotated.');
        return;
      }
      if (isBedBlockId(rotated)) {
        const [bx, by, bz] = parseBlockKey(key);
        const nextSpec = parseBlockSpec(rotated);
        const [dx, dz] = facingToBedOffset(nextSpec.facing);
        const hx = bx + dx;
        const hz = bz + dz;
        if (hx < GRID_MIN_XZ || hx > GRID_MAX_XZ || hz < GRID_MIN_XZ || hz > GRID_MAX_XZ) {
          showToast('Not enough space to rotate 2-block bed.');
          return;
        }
        const blockerKey = makeBlockKey(hx, by, hz);
        if (blocks[blockerKey] && blockerKey !== key) {
          showToast('Space blocked to rotate 2-block bed.');
          return;
        }
      }
      commitBlocks((prev) => {
        if (!prev[key]) return prev;
        return { ...prev, [key]: rotated };
      });
      const spec = parseBlockSpec(rotated);
      if (spec.wall !== 'floor') {
        showToast(`Rotated mount: ${spec.wall.toUpperCase()}`);
      } else if (spec.vertical !== 'none') {
        showToast(`Rotated direction: ${spec.vertical.toUpperCase()}`);
      } else if (spec.half === 'top') {
        showToast(`Rotated: ${spec.facing.toUpperCase()} (Upside-down)`);
      } else {
        showToast(`Rotated facing: ${spec.facing.toUpperCase()}`);
      }
    },
    [blocks, commitBlocks, showToast],
  );

  const handleRotateSelected = useCallback(() => {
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
        next[nk] = rotateBlockSpecCW(e.spec);
        newKeys.push(nk);
      }
      return next;
    });
    setSelectedKeys(newKeys);
    showToast(`Rotated ${entries.length} selected blocks 90°.`);
  }, [blocks, commitBlocks, handleRotateBlock, rotateFacing, selectedKeys, showToast]);

  const handleDeleteBlock = useCallback(
    (x: number, y: number, z: number) => {
      const key = makeBlockKey(x, y, z);
      commitBlocks((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setSelectedKeys((prev) => prev.filter((k) => k !== key));
    },
    [commitBlocks],
  );

  const handleToggleSelect = useCallback((key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }, []);

  const buildClipboardFromKeys = useCallback(
    (keys: string[]): BlockEntry[] => {
      const raw: BlockEntry[] = [];
      let minX = Infinity;
      let minY = Infinity;
      let minZ = Infinity;
      for (const k of keys) {
        const blockId = blocks[k];
        if (!blockId) continue;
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
    showToast(
      selectedKeys.length > 0
        ? `Copied ${clip.length} selected block${clip.length > 1 ? 's' : ''}.`
        : `Copied all ${clip.length} blocks.`,
    );
  }, [blocks, buildClipboardFromKeys, selectedKeys, showToast]);

  const handlePasteMode = useCallback(() => {
    if (clipboard.length === 0) {
      showToast('Clipboard is empty — click Copy first.');
      return;
    }
    setMode('paste');
    showToast('Paste mode active — click the grid to place.');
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
          next[makeBlockKey(tx, ty, tz)] = item.blockId;
          placed++;
        }
        return next;
      });
      showToast(`Pasted ${placed} blocks at (${ax}, ${ay}, ${az}).`);
    },
    [clipboard, commitBlocks, showToast],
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
    setHistory((prevH) => {
      if (prevH.length === 0) return prevH;
      const previous = prevH[prevH.length - 1];
      setBlocks((cur) => {
        setFuture((f) => [cur, ...f.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      setSaveState('dirty');
      return prevH.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((prevF) => {
      if (prevF.length === 0) return prevF;
      const restored = prevF[0];
      setBlocks((cur) => {
        setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), cur]);
        return restored;
      });
      setSaveState('dirty');
      return prevF.slice(1);
    });
  }, []);

  const handleClear = useCallback(() => {
    if (Object.keys(blocks).length === 0) return;
    commitBlocks(() => ({}));
    setSelectedKeys([]);
    showToast('Grid cleared (Undo available).');
  }, [blocks, commitBlocks, showToast]);

  const handleSave = useCallback(async () => {
    setSaveState('saving');
    const draft: BuilderProject = {
      id: projectId,
      title,
      blocks,
      scriptMode,
      commandName: sanitizeCommandName(commandName),
      updatedAt: Date.now(),
      storage: storageMode,
    };
    try {
      let saved: BuilderProject;
      if (user) {
        saved = await saveCloudProject(draft, !isPersisted);
        setIsPersisted(true);
      } else {
        saved = saveLocalProject(draft);
        setIsPersisted(true);
      }
      setProjects((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
      setSaveState('saved');
      showToast(user ? 'Saved to Firebase Cloud.' : 'Saved to localStorage.');
    } catch (error) {
      setSaveState('dirty');
      showToast(error instanceof Error ? error.message.slice(0, 80) : 'Failed to save project.');
    }
  }, [blocks, commandName, isPersisted, projectId, scriptMode, showToast, storageMode, title, user]);

  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (saveState !== 'dirty') return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      if (isPersisted || storageMode === 'local') {
        void handleSave();
      }
    }, 2500);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [saveState, isPersisted, storageMode, handleSave]);

  const handleExportJs = useCallback(() => {
    downloadScriptFile(title || 'bedrock_build', generatedCode);
    showToast(`Downloaded ${sanitizeCommandName(title)}.js`);
  }, [generatedCode, showToast, title]);

  const handleCreateNew = (customTitle?: string) => {
    const cleanTitle = customTitle?.trim() || 'Untitled Build';
    setProjectId(generateProjectId());
    setIsPersisted(false);
    setTitle(cleanTitle);
    setCommandName(sanitizeCommandName(cleanTitle) || 'my_build');
    setBlocks({});
    setHistory([]);
    setFuture([]);
    setSelectedKeys([]);
    setSaveState('idle');
    setStartMenuOpen(false);
    showToast(`New structure "${cleanTitle}" ready.`);
  };

  const handleLoadProject = (proj: BuilderProject) => {
    setProjectId(proj.id);
    setIsPersisted(true);
    setTitle(proj.title);
    setCommandName(proj.commandName);
    setScriptMode(proj.scriptMode);
    setBlocks(proj.blocks);
    setHistory([]);
    setFuture([]);
    setSelectedKeys([]);
    setSaveState('saved');
    setStartMenuOpen(false);
    showToast(`Loaded "${proj.title}".`);
  };

  const handleDeleteProject = async (id: string) => {
    if (user) {
      await deleteCloudProject(id);
    } else {
      deleteLocalProject(id);
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (id === projectId) {
      setIsPersisted(false);
    }
    showToast('Project deleted.');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (startMenuOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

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
        if (hoverCoord && clipboard.length > 0) {
          handlePasteAt(hoverCoord[0], hoverCoord[1], hoverCoord[2]);
        } else {
          handlePasteMode();
        }
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        handleRotateSelected();
      } else if (e.key === '1') {
        setMode('place');
      } else if (e.key === '2') {
        setMode('delete');
      } else if (e.key === '3') {
        setMode('select');
      } else if (e.key === '4') {
        setMode('rotate');
      } else if (e.key === 'Escape') {
        setSelectedKeys([]);
        if (mode === 'paste') setMode('place');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clipboard.length,
    handleCopy,
    handleDuplicate,
    handlePasteAt,
    handlePasteMode,
    handleRedo,
    handleUndo,
    hoverCoord,
    mode,
    handleRotateSelected,
    startMenuOpen,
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

    const onMove = (moveEvent: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (kind === 'vertical' || kind === 'corner') {
        const pct = ((moveEvent.clientX - rect.left) / rect.width) * 100;
        const clamped = Math.max(36, Math.min(86, pct));
        setLeftWidthPct(clamped);
        if (codeCollapsed && clamped < 84) setCodeCollapsed(false);
      }

      if (kind === 'horizontal' || kind === 'corner') {
        const pct = ((moveEvent.clientY - rect.top) / rect.height) * 100;
        const clamped = Math.max(26, Math.min(88, pct));
        setBuilderHeightPct(clamped);
        if (blockCollapsed && clamped < 86) setBlockCollapsed(false);
      }

      if (kind === 'mobile-horizontal') {
        const pct = ((moveEvent.clientY - rect.top) / rect.height) * 100;
        setMobileBuilderPct(Math.max(30, Math.min(78, pct)));
      }
    };

    const onUp = () => {
      target.releasePointerCapture(e.pointerId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0f172a] text-slate-100">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 bg-[#182338] px-2.5 py-2 sm:px-3.5">
        {/* Left Corner: Builder Tools */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-xl border border-slate-700 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setMode('place')}
              title="Place Mode (Key 1)"
              className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                mode === 'place'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <PlusSquare className="h-3.5 w-3.5" />
              <span>Place</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('delete')}
              title="Delete Mode (Key 2)"
              className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                mode === 'delete'
                  ? 'bg-rose-500 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('select')}
              title="Select blocks for Copy/Duplicate/Rotate (Key 3)"
              className={`flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                mode === 'select'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <MousePointerClick className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Select</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('rotate')}
              title="Click any placed block to rotate it (Key 4)"
              className={`flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                mode === 'rotate'
                  ? 'bg-purple-500 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Rotate</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleDuplicate}
              title="Duplicate selected blocks or entire build (Ctrl+D)"
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-100 whitespace-nowrap hover:border-slate-500 hover:bg-slate-700"
            >
              <CopyPlus className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden md:inline">Duplicate</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy selected blocks or entire build (Ctrl+C)"
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-100 whitespace-nowrap hover:border-slate-500 hover:bg-slate-700"
            >
              <Copy className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">Copy</span>
            </button>
            <button
              type="button"
              onClick={handlePasteMode}
              title="Paste clipboard at indicator position (Ctrl+V)"
              className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'paste'
                  ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                  : 'border-slate-700 bg-slate-800 text-slate-100 hover:border-slate-500 hover:bg-slate-700'
              }`}
            >
              <ClipboardPaste className={`h-3.5 w-3.5 ${mode === 'paste' ? 'text-slate-950' : 'text-emerald-300'}`} />
              <span className="hidden md:inline">Paste</span>
              {clipboard.length > 0 && (
                <span className="font-mono text-[10px] opacity-80 tabular-nums">
                  ({clipboard.length})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={toggleAutoFace}
              title={
                autoFace
                  ? 'Auto-Face ON: Blocks rotate to match your view direction (click to lock)'
                  : 'Auto-Face OFF: Using manual facing (click to follow camera)'
              }
              className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                autoFace
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Compass className={`h-3.5 w-3.5 ${autoFace ? 'text-emerald-300' : 'text-slate-400'}`} />
              <span className="hidden lg:inline">Auto</span>
            </button>
            <button
              type="button"
              onClick={handleRotateSelected}
              title={
                selectedKeys.length > 0
                  ? `Rotate ${selectedKeys.length} selected block(s) 90° (R)`
                  : `Manual rotate facing: ${facing.toUpperCase()} (R)`
              }
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-purple-500/50 bg-purple-500/15 px-2 py-1.5 text-xs font-semibold text-purple-200 whitespace-nowrap hover:bg-purple-500/25"
            >
              <RotateCw className="h-3.5 w-3.5 text-purple-300" />
              <span className="hidden lg:inline capitalize">
                {selectedKeys.length > 0 ? `Rotate (${selectedKeys.length})` : autoFace ? 'Turn' : facing}
              </span>
            </button>
          </div>

          <div className="hidden items-center gap-0.5 border-l border-slate-700 pl-1.5 sm:flex">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              title="Undo (Ctrl+Z)"
              className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={handleRedo}
              title="Redo (Ctrl+Y)"
              className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              title="Clear entire grid"
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Project title + Save */}
        <div className="hidden items-center gap-2 xl:flex">
          <button
            type="button"
            onClick={() => setProjectsOpen(true)}
            title="Open saved projects"
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <FolderOpen className="h-3.5 w-3.5 text-sky-300" />
            <span>Projects</span>
          </button>
          <input
            type="text"
            value={title}
            maxLength={60}
            onChange={(e) => {
              setTitle(e.target.value);
              setSaveState('dirty');
            }}
            aria-label="Project name"
            className="w-40 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-xs font-semibold text-white focus:border-sky-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saveState === 'saving'}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {saveState === 'saving'
                ? 'Saving...'
                : saveState === 'saved'
                ? 'Saved'
                : 'Save'}
            </span>
          </button>
        </div>

        {/* Right Corner: Export .js + Account */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProjectsOpen(true)}
            title="Saved Projects"
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 xl:hidden"
          >
            <FolderOpen className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden sm:inline">Projects</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            title="Save Project"
            className="flex cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-emerald-400 hover:bg-slate-700 xl:hidden"
          >
            <Save className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (!user) void onSwitchToGoogleLogin();
            }}
            title={
              user
                ? 'Synced with Firebase Cloud'
                : 'LocalStorage mode — click to sign in with Google for Cloud saves'
            }
            className="hidden cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 md:flex"
          >
            {user ? (
              <>
                <Cloud className="h-3.5 w-3.5 text-sky-400" />
                <span>Cloud</span>
              </>
            ) : (
              <>
                <HardDrive className="h-3.5 w-3.5 text-amber-400" />
                <span>Local</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportJs}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 shadow-[0_2px_0_#92400e] transition-transform hover:bg-amber-300 active:translate-y-0.5 sm:px-3.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Export .js</span>
          </button>

          {user ? (
            <div className="flex items-center gap-1.5 pl-0.5">
              {user.photoURL && !avatarBroken ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Google Account'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarBroken(true)}
                  className="h-7 w-7 rounded-full border border-slate-600 object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-600 bg-sky-600 text-xs font-bold text-white">
                  {(user.displayName ?? user.email ?? 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={() => void onSignOut()}
                title="Sign out"
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void onSignOut()}
              title="Back to Home"
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      <div ref={workspaceRef} className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="hidden h-full w-full md:flex">
          <div
            className="flex h-full min-w-0 flex-col"
            style={{
              width: codeCollapsed ? 'calc(100% - 40px)' : `${leftWidthPct}%`,
            }}
          >
            <div
              className="relative min-h-0 w-full"
              style={{
                height: blockCollapsed ? 'calc(100% - 44px)' : `${builderHeightPct}%`,
              }}
            >
              <BuilderViewport
                blocks={blocks}
                selectedBlockId={selectedBlockId}
                facing={facing}
                autoFace={autoFace}
                mode={mode}
                selectedKeys={selectedKeys}
                clipboard={clipboard}
                onPlaceBlock={handlePlaceBlock}
                onDeleteBlock={handleDeleteBlock}
                onToggleSelect={handleToggleSelect}
                onRotateBlock={handleRotateBlock}
                onPasteAt={handlePasteAt}
                onHoverCoordChange={setHoverCoord}
              />
            </div>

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
              className="min-h-0 w-full overflow-hidden"
              style={{
                height: blockCollapsed ? '44px' : `calc(${100 - builderHeightPct}% - 10px)`,
              }}
            >
              <BlockPalette
                selectedBlockId={selectedBlockId}
                facing={facing}
                autoFace={autoFace}
                onToggleAutoFace={toggleAutoFace}
                onRotateFacing={rotateFacing}
                onSelectBlock={(id) => {
                  setSelectedBlockId(id);
                  if (mode === 'delete' || mode === 'paste') setMode('place');
                }}
                collapsed={blockCollapsed}
                onToggleCollapse={() => setBlockCollapsed((c) => !c)}
              />
            </div>
          </div>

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
            className="h-full min-w-0 overflow-hidden"
            style={{
              width: codeCollapsed ? '40px' : `calc(${100 - leftWidthPct}% - 10px)`,
            }}
          >
            <CodePanel
              code={generatedCode}
              scriptMode={scriptMode}
              onScriptModeChange={(m) => {
                setScriptMode(m);
                setSaveState('dirty');
              }}
              commandName={commandName}
              onCommandNameChange={(v) => {
                setCommandName(v);
                setSaveState('dirty');
              }}
              onExportJs={handleExportJs}
              collapsed={codeCollapsed}
              onToggleCollapse={() => setCodeCollapsed((c) => !c)}
            />
          </div>

          {!blockCollapsed && !codeCollapsed && (
            <button
              type="button"
              onPointerDown={(e) => startResize(e, 'corner')}
              title="Drag corner to resize all 3 panels"
              aria-label="Resize all three panels"
              className="absolute z-30 h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-full border-2 border-slate-900 bg-sky-400 shadow-md transition-transform hover:scale-125"
              style={{
                left: `calc(${leftWidthPct}% + 5px)`,
                top: `calc(${builderHeightPct}% + 5px)`,
              }}
            />
          )}
        </div>

        <div className="flex h-full w-full flex-col md:hidden">
          <div className="relative min-h-0 w-full" style={{ height: `${mobileBuilderPct}%` }}>
            <BuilderViewport
              blocks={blocks}
              selectedBlockId={selectedBlockId}
              facing={facing}
              autoFace={autoFace}
              mode={mode}
              selectedKeys={selectedKeys}
              clipboard={clipboard}
              onPlaceBlock={handlePlaceBlock}
              onDeleteBlock={handleDeleteBlock}
              onToggleSelect={handleToggleSelect}
              onRotateBlock={handleRotateBlock}
              onPasteAt={handlePasteAt}
              onHoverCoordChange={setHoverCoord}
            />
          </div>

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
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 ${
                mobileTab === 'blocks' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              Blocks
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('code')}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 ${
                mobileTab === 'code' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              JS Code
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            {mobileTab === 'blocks' ? (
              <BlockPalette
                selectedBlockId={selectedBlockId}
                facing={facing}
                autoFace={autoFace}
                onToggleAutoFace={toggleAutoFace}
                onRotateFacing={rotateFacing}
                onSelectBlock={(id) => {
                  setSelectedBlockId(id);
                  if (mode === 'delete' || mode === 'paste') setMode('place');
                }}
                collapsed={false}
                onToggleCollapse={() => setMobileBuilderPct((p) => (p > 65 ? 45 : 74))}
              />
            ) : (
              <CodePanel
                code={generatedCode}
                scriptMode={scriptMode}
                onScriptModeChange={(m) => {
                  setScriptMode(m);
                  setSaveState('dirty');
                }}
                commandName={commandName}
                onCommandNameChange={(v) => {
                  setCommandName(v);
                  setSaveState('dirty');
                }}
                onExportJs={handleExportJs}
                collapsed={false}
                onToggleCollapse={() => setMobileTab('blocks')}
              />
            )}
          </div>
        </div>

        {toast && (
          <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-950/92 px-4 py-2 text-xs font-semibold text-white shadow-xl">
            {toast}
          </div>
        )}
      </div>

      <ProjectsModal
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={projects}
        activeProjectId={projectId}
        storageMode={storageMode}
        loading={projectsLoading}
        onCreateNew={() => handleCreateNew()}
        onLoadProject={handleLoadProject}
        onDeleteProject={(id) => void handleDeleteProject(id)}
      />

      <CreateNewModal
        open={startMenuOpen}
        projects={projects}
        storageMode={storageMode}
        loading={projectsLoading}
        onCreateNew={(name) => handleCreateNew(name)}
        onLoadProject={handleLoadProject}
        onDeleteProject={(id) => void handleDeleteProject(id)}
        onSignOut={() => void onSignOut()}
      />
    </div>
  );
}
