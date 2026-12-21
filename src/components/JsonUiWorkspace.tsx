import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Code2,
  Download,
  FilePlus2,
  FolderOpen,
  LayoutTemplate,
  Play,
  Redo2,
  Save,
  SlidersHorizontal,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import mascotImg from '../assets/images/login_mascot_cube_1797682172840.jpg';
import {
  type JsonUiBackdrop,
  type JsonUiCropRect,
  type JsonUiCutAxis,
  type JsonUiElement,
  type JsonUiElementType,
  type JsonUiProject,
  type JsonUiTool,
  type ScriptFormConfig,
  createDefaultElement,
  createElementId,
  normalizeScriptFormOptions,
  sanitizeIdentifier,
} from '../lib/jsonUiTypes';
import { createBlankJsonUiProject } from '../lib/jsonUiTemplates';
import {
  downloadTextFile,
  generateBedrockJsonUi,
  generateManifestJson,
  generateScriptApiFormJs,
  generateServerFormJson,
  generateUiDefsJson,
  syncScriptFormFromElements,
} from '../lib/jsonUiGenerator';
import { playOreSfx, setOreSfxMuted } from '../lib/jsonUiSound';
import { JsonUiCanvas } from './JsonUiCanvas';
import { JsonUiInspector } from './JsonUiInspector';
import { JsonUiCodePanel } from './JsonUiCodePanel';
import { JsonUiPreviewModal } from './JsonUiPreviewModal';

const STORAGE_KEY = 'gridbench_json_ui_projects_v1';

function loadSavedProjects(): JsonUiProject[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveProjectsToStorage(list: JsonUiProject[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

interface JsonUiWorkspaceProps {
  onBackToTools: () => void;
}

export function JsonUiWorkspace({ onBackToTools }: JsonUiWorkspaceProps) {
  const [project, setProject] = useState<JsonUiProject>(() => createBlankJsonUiProject());
  const [savedProjects, setSavedProjects] = useState<JsonUiProject[]>(() => loadSavedProjects());
  const [activeTab, setActiveTab] = useState<'builder' | 'code'>('builder');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [tool, setTool] = useState<JsonUiTool>('select');
  const [cutAxis, setCutAxis] = useState<JsonUiCutAxis>('vertical');
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showHudGuides, setShowHudGuides] = useState(true);
  const [backdrop, setBackdrop] = useState<JsonUiBackdrop>('none');
  const [sfxMuted, setSfxMuted] = useState(false);
  const [customJsonOverride, setCustomJsonOverride] = useState<string | null>(null);
  const [clipboard, setClipboard] = useState<JsonUiElement[]>([]);

  const [historyPast, setHistoryPast] = useState<JsonUiElement[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<JsonUiElement[][]>([]);

  const [showPreview, setShowPreview] = useState(false);
  const [showProjectsModal, setShowProjectsModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showMobileInspector, setShowMobileInspector] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  );
  const [toast, setToast] = useState<string | null>(null);
  const [mascotBroken, setMascotBroken] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!showExportMenu) return;
    const onDown = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [showExportMenu]);

  const commitElements = useCallback(
    (nextElements: JsonUiElement[], pushHistory = true) => {
      setProject((prev) => {
        if (pushHistory) {
          setHistoryPast((past) => [...past.slice(-39), prev.elements]);
          setHistoryFuture([]);
        }
        return {
          ...prev,
          elements: nextElements,
          updatedAt: Date.now(),
        };
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setHistoryFuture((fut) => [project.elements, ...fut.slice(0, 39)]);
      setProject((prev) => ({ ...prev, elements: previous, updatedAt: Date.now() }));
      notify('Undo');
      return past.slice(0, -1);
    });
  }, [notify, project.elements]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const next = fut[0];
      setHistoryPast((past) => [...past.slice(-39), project.elements]);
      setProject((prev) => ({ ...prev, elements: next, updatedAt: Date.now() }));
      notify('Redo');
      return fut.slice(1);
    });
  }, [notify, project.elements]);

  const handleAddElement = useCallback(
    (type: JsonUiElementType) => {
      const maxLayer = project.elements.reduce((m, e) => Math.max(m, e.layer), 0);
      const count = project.elements.filter((e) => e.type === type).length + 1;
      const el = createDefaultElement(type, {
        name: `${type}_${count}`,
        layer: maxLayer + 1,
      });
      commitElements([...project.elements, el], true);
      setSelectedIds([el.id]);
      setTool('select');
      playOreSfx('place');
      notify(`Added ${type}`);
    },
    [commitElements, notify, project.elements],
  );

  const handleUpdateElement = useCallback(
    (id: string, patch: Partial<JsonUiElement>, commitHistory = true) => {
      const next = project.elements.map((el) => (el.id === id ? { ...el, ...patch } : el));
      commitElements(next, commitHistory);
    },
    [commitElements, project.elements],
  );

  const handleMoveElements = useCallback(
    (updates: Array<{ id: string; x: number; y: number }>, commitHistory: boolean) => {
      const byId = new Map(updates.map((u) => [u.id, u]));
      const next = project.elements.map((el) => {
        const u = byId.get(el.id);
        return u ? { ...el, x: u.x, y: u.y } : el;
      });
      commitElements(next, commitHistory);
    },
    [commitElements, project.elements],
  );

  const handleResizeElement = useCallback(
    (id: string, x: number, y: number, width: number, height: number, commitHistory: boolean) => {
      const next = project.elements.map((el) =>
        el.id === id ? { ...el, x, y, width, height } : el,
      );
      commitElements(next, commitHistory);
    },
    [commitElements, project.elements],
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const next = project.elements.filter((el) => !selectedIds.includes(el.id));
    commitElements(next, true);
    setSelectedIds([]);
    playOreSfx('delete');
    notify(`Deleted ${selectedIds.length} element${selectedIds.length > 1 ? 's' : ''}`);
  }, [commitElements, notify, project.elements, selectedIds]);

  const handleDeleteSingle = useCallback(
    (id: string) => {
      commitElements(
        project.elements.filter((el) => el.id !== id),
        true,
      );
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    },
    [commitElements, project.elements],
  );

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const src = project.elements.filter((el) => selectedIds.includes(el.id));
    const maxLayer = project.elements.reduce((m, e) => Math.max(m, e.layer), 0);
    const clones = src.map((el, idx) => ({
      ...el,
      id: createElementId(el.type),
      name: `${el.name}_copy`,
      x: Math.min(project.canvasWidth - el.width, el.x + 12),
      y: Math.min(project.canvasHeight - el.height, el.y + 12),
      layer: maxLayer + idx + 1,
    }));
    commitElements([...project.elements, ...clones], true);
    setSelectedIds(clones.map((c) => c.id));
    notify(`Duplicated ${clones.length} element${clones.length > 1 ? 's' : ''}`);
  }, [commitElements, notify, project.canvasHeight, project.canvasWidth, project.elements, selectedIds]);

  const handleCopySelected = useCallback(() => {
    const src = project.elements.filter((el) => selectedIds.includes(el.id));
    if (src.length === 0) return;
    setClipboard(src.map((el) => ({ ...el })));
    notify(`Copied ${src.length} element${src.length > 1 ? 's' : ''}`);
  }, [notify, project.elements, selectedIds]);

  const handlePasteClipboard = useCallback(() => {
    if (clipboard.length === 0) return;
    const maxLayer = project.elements.reduce((m, e) => Math.max(m, e.layer), 0);
    const pasted = clipboard.map((el, idx) => ({
      ...el,
      id: createElementId(el.type),
      name: `${el.name}_p`,
      x: Math.min(project.canvasWidth - el.width, el.x + 16),
      y: Math.min(project.canvasHeight - el.height, el.y + 16),
      layer: maxLayer + idx + 1,
    }));
    commitElements([...project.elements, ...pasted], true);
    setSelectedIds(pasted.map((p) => p.id));
    notify(`Pasted ${pasted.length} element${pasted.length > 1 ? 's' : ''}`);
  }, [clipboard, commitElements, notify, project.canvasHeight, project.canvasWidth, project.elements]);

  const handleMoveLayer = useCallback(
    (id: string, delta: number) => {
      const next = project.elements.map((el) =>
        el.id === id ? { ...el, layer: Math.max(0, el.layer + delta) } : el,
      );
      commitElements(next, true);
    },
    [commitElements, project.elements],
  );

  // MERGE: Combine 2+ selected elements into a tight merged Ore UI panel container
  const handleMergeSelected = useCallback(() => {
    const targets = project.elements.filter((el) => selectedIds.includes(el.id));
    if (targets.length < 2) {
      notify('Select at least 2 elements to Merge');
      return;
    }
    const minX = Math.min(...targets.map((e) => e.x));
    const minY = Math.min(...targets.map((e) => e.y));
    const maxX = Math.max(...targets.map((e) => e.x + e.width));
    const maxY = Math.max(...targets.map((e) => e.y + e.height));
    const minLayer = Math.min(...targets.map((e) => e.layer));

    const mergedText = targets
      .map((e) => e.text.trim())
      .filter(Boolean)
      .join(' · ');

    const primary = targets[0];
    const hasButton = targets.some((e) => e.type === 'button');
    const mergedType: JsonUiElementType = hasButton ? 'button' : 'panel';

    const merged = createDefaultElement(mergedType, {
      name: `merged_${targets.length}_el`,
      x: minX,
      y: minY,
      width: Math.max(24, maxX - minX),
      height: Math.max(16, maxY - minY),
      layer: minLayer,
      text: mergedType === 'button' ? mergedText || 'Merged Button' : '',
      bgColor: primary.bgColor !== 'transparent' ? primary.bgColor : '#313233',
      texturePreset:
        primary.texturePreset !== 'none'
          ? primary.texturePreset
          : mergedType === 'button'
          ? 'ore_btn_blue'
          : 'ore_panel',
      groupChildIds: targets.map((t) => t.id),
    });

    const remaining = project.elements.filter((el) => !selectedIds.includes(el.id));
    commitElements([...remaining, merged], true);
    setSelectedIds([merged.id]);
    playOreSfx('merge');
    notify(`Merged ${targets.length} elements into "${merged.name}"`);
  }, [commitElements, notify, project.elements, selectedIds]);

  // CROP: Trim element visual bounds & apply exact UV crop coordinates
  const handleApplyCrop = useCallback(
    (id: string, nextCrop: JsonUiCropRect) => {
      const target = project.elements.find((e) => e.id === id);
      if (!target) return;

      const old = target.crop;
      const newX = Math.round(target.x + (nextCrop.x - old.x) / Math.max(0.05, old.w) * target.width);
      const newY = Math.round(target.y + (nextCrop.y - old.y) / Math.max(0.05, old.h) * target.height);
      const newW = Math.max(8, Math.round((nextCrop.w / Math.max(0.05, old.w)) * target.width));
      const newH = Math.max(4, Math.round((nextCrop.h / Math.max(0.05, old.h)) * target.height));

      const updated = project.elements.map((el) =>
        el.id === id
          ? {
              ...el,
              x: newX,
              y: newY,
              width: newW,
              height: newH,
              crop: { ...nextCrop },
            }
          : el,
      );
      commitElements(updated, true);
      setTool('select');
      playOreSfx('cut');
      notify(`Cropped "${target.name}"`);
    },
    [commitElements, notify, project.elements],
  );

  const handleResetCrop = useCallback(
    (id: string) => {
      handleUpdateElement(id, { crop: { x: 0, y: 0, w: 1, h: 1 } }, true);
      notify('Reset UV crop');
    },
    [handleUpdateElement, notify],
  );

  // CUT / SPLIT: Slice an element into 2 independent parts with split UV crop rects
  const handleCutElement = useCallback(
    (id: string, axis: JsonUiCutAxis, ratio: number) => {
      const el = project.elements.find((item) => item.id === id);
      if (!el) return;
      const clamped = Math.max(0.15, Math.min(0.85, ratio));

      let part1: JsonUiElement;
      let part2: JsonUiElement;

      if (axis === 'vertical') {
        const w1 = Math.max(6, Math.round(el.width * clamped));
        const w2 = Math.max(6, el.width - w1);
        const cropW1 = Number((el.crop.w * clamped).toFixed(3));
        const cropW2 = Number((el.crop.w - cropW1).toFixed(3));
        part1 = {
          ...el,
          id: createElementId(el.type),
          name: `${el.name}_left`,
          width: w1,
          crop: { ...el.crop, w: cropW1 },
        };
        part2 = {
          ...el,
          id: createElementId(el.type),
          name: `${el.name}_right`,
          x: el.x + w1 + 4,
          width: w2,
          crop: { ...el.crop, x: Number((el.crop.x + cropW1).toFixed(3)), w: cropW2 },
        };
      } else {
        const h1 = Math.max(4, Math.round(el.height * clamped));
        const h2 = Math.max(4, el.height - h1);
        const cropH1 = Number((el.crop.h * clamped).toFixed(3));
        const cropH2 = Number((el.crop.h - cropH1).toFixed(3));
        part1 = {
          ...el,
          id: createElementId(el.type),
          name: `${el.name}_top`,
          height: h1,
          crop: { ...el.crop, h: cropH1 },
        };
        part2 = {
          ...el,
          id: createElementId(el.type),
          name: `${el.name}_bottom`,
          y: el.y + h1 + 4,
          height: h2,
          crop: { ...el.crop, y: Number((el.crop.y + cropH1).toFixed(3)), h: cropH2 },
        };
      }

      const next = project.elements.flatMap((item) =>
        item.id === id ? [part1, part2] : [item],
      );
      commitElements(next, true);
      setSelectedIds([part1.id, part2.id]);
      setTool('select');
      playOreSfx('cut');
      notify(`Split "${el.name}" into 2 parts`);
    },
    [commitElements, notify, project.elements],
  );

  const handleAlignSelected = useCallback(
    (mode: 'left' | 'center_x' | 'right' | 'center_y') => {
      const targets = project.elements.filter((e) => selectedIds.includes(e.id));
      if (targets.length < 2) return;
      const minX = Math.min(...targets.map((e) => e.x));
      const maxX = Math.max(...targets.map((e) => e.x + e.width));
      const avgCenterX = (minX + maxX) / 2;
      const minY = Math.min(...targets.map((e) => e.y));
      const maxY = Math.max(...targets.map((e) => e.y + e.height));
      const avgCenterY = (minY + maxY) / 2;

      const next = project.elements.map((el) => {
        if (!selectedIds.includes(el.id)) return el;
        if (mode === 'left') return { ...el, x: minX };
        if (mode === 'right') return { ...el, x: maxX - el.width };
        if (mode === 'center_x') return { ...el, x: Math.round(avgCenterX - el.width / 2) };
        return { ...el, y: Math.round(avgCenterY - el.height / 2) };
      });
      commitElements(next, true);
    },
    [commitElements, project.elements, selectedIds],
  );

  // Save / Load projects
  const handleSaveProject = useCallback(() => {
    const updated = { ...project, updatedAt: Date.now() };
    const exists = savedProjects.some((p) => p.id === updated.id);
    const nextList = exists
      ? savedProjects.map((p) => (p.id === updated.id ? updated : p))
      : [updated, ...savedProjects];
    setSavedProjects(nextList);
    saveProjectsToStorage(nextList);
    setProject(updated);
    playOreSfx('success');
    notify('Saved to LocalStorage');
  }, [notify, project, savedProjects]);

  const handleLoadProject = (proj: JsonUiProject) => {
    const normalized: JsonUiProject = {
      ...proj,
      scriptForm: {
        ...proj.scriptForm,
        submitButtonText: proj.scriptForm.submitButtonText ?? 'Submit',
        options: normalizeScriptFormOptions(proj.scriptForm.options),
      },
    };
    setProject(normalized);
    setCustomJsonOverride(null);
    setSelectedIds([]);
    setHistoryPast([]);
    setHistoryFuture([]);
    setShowProjectsModal(false);
    playOreSfx('open');
    notify(`Loaded "${proj.name}"`);
  };

  const handleNewBlankProject = () => {
    setProject(createBlankJsonUiProject());
    setCustomJsonOverride(null);
    setSelectedIds([]);
    setHistoryPast([]);
    setHistoryFuture([]);
    setTool('select');
    playOreSfx('open');
    notify('Created blank UI canvas');
  };

  const handleDeleteSavedProject = (id: string) => {
    const nextList = savedProjects.filter((p) => p.id !== id);
    setSavedProjects(nextList);
    saveProjectsToStorage(nextList);
    notify('Deleted saved project');
  };

  const handleSyncScriptForm = useCallback(() => {
    setProject((prev) => ({
      ...prev,
      scriptForm: syncScriptFormFromElements(prev.elements, prev.scriptForm),
    }));
    notify('Synced Script API Form from UI canvas');
  }, [notify]);

  const handleExportFormat = (kind: 'json' | 'js' | 'server_form' | 'ui_defs' | 'manifest') => {
    const ns = sanitizeIdentifier(project.namespace, 'gridbench_ui');
    const opts = normalizeScriptFormOptions(project.scriptForm.options);
    const ext = opts.useTypeScriptAnnotations ? 'ts' : 'js';
    if (kind === 'json') {
      const code = customJsonOverride ?? generateBedrockJsonUi(project);
      downloadTextFile(`${ns}.json`, code, 'application/json');
      notify(`Exported ${ns}.json`);
    } else if (kind === 'js') {
      const fn = sanitizeIdentifier(project.scriptForm.functionName, 'custom_form');
      downloadTextFile(`${fn}.${ext}`, generateScriptApiFormJs(project), 'text/javascript');
      notify(`Exported ${fn}.${ext}`);
    } else if (kind === 'server_form') {
      downloadTextFile('server_form.json', generateServerFormJson(project), 'application/json');
      notify('Exported server_form.json');
    } else if (kind === 'manifest') {
      downloadTextFile('manifest.json', generateManifestJson(project), 'application/json');
      notify('Exported manifest.json');
    } else {
      downloadTextFile('_ui_defs.json', generateUiDefsJson(project), 'application/json');
      notify('Exported _ui_defs.json');
    }
    playOreSfx('success');
    setShowExportMenu(false);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'builder' || showPreview || showProjectsModal) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && key === 'c') {
        e.preventDefault();
        handleCopySelected();
      } else if ((e.ctrlKey || e.metaKey) && key === 'v') {
        e.preventDefault();
        handlePasteClipboard();
      } else if ((e.ctrlKey || e.metaKey) && key === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (key === 'v') {
        setTool('select');
      } else if (key === 'h') {
        setTool('pan');
      } else if (key === 'c') {
        setTool('crop');
      } else if (key === 'k') {
        setTool('cut');
      } else if (key === 'm') {
        handleMergeSelected();
      } else if (key === 'delete' || key === 'backspace') {
        handleDeleteSelected();
      } else if (
        selectedIds.length > 0 &&
        ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 8 : 1;
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0;
        const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0;
        const updates = project.elements
          .filter((el) => selectedIds.includes(el.id) && !el.locked)
          .map((el) => ({ id: el.id, x: el.x + dx, y: el.y + dy }));
        if (updates.length) handleMoveElements(updates, true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    handleCopySelected,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleMergeSelected,
    handleMoveElements,
    handlePasteClipboard,
    handleRedo,
    handleUndo,
    project.elements,
    selectedIds,
    showPreview,
    showProjectsModal,
  ]);

  return (
    <div className="ore-bg flex h-full w-full flex-col overflow-hidden text-white select-none">
      {/* Top Minecraft Ore UI Header (2 clean rows on Android/tablet, 1 row on desktop) */}
      <header className="ore-header relative z-30 flex w-full shrink-0 flex-col gap-1.5 px-2.5 py-2 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:px-4">
        {/* Row 1 / Left Zone: Back + Emblem + Title + Primary 2 Tabs */}
        <div className="flex min-w-0 items-center justify-between gap-2 lg:justify-start lg:gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onBackToTools}
              title="Back to Tools Menu"
              className="ore-btn-stone flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center sm:h-9 sm:w-9"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="ore-frame hidden h-8 w-8 shrink-0 overflow-hidden bg-[#48494a] sm:block sm:h-9 sm:w-9">
              {!mascotBroken ? (
                <img
                  src={mascotImg}
                  alt="Gridbench"
                  referrerPolicy="no-referrer"
                  onError={() => setMascotBroken(true)}
                  className="pixelated h-full w-full object-cover"
                />
              ) : (
                <div className="font-mc-ten flex h-full w-full items-center justify-center bg-[#3c8527] text-xs">
                  GB
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-mc-ten truncate text-base leading-none tracking-wide text-white [text-shadow:0_2px_0_#1e1e1f] sm:text-lg">
                JSON UI Builder
              </h1>
              <input
                type="text"
                aria-label="Project name"
                value={project.name}
                onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
                className="mt-0.5 w-32 truncate border-0 bg-transparent p-0 font-mc-ui text-[9px] text-[#8fe06a] outline-none sm:w-44 sm:text-[10px]"
              />
            </div>
          </div>

          {/* 2 Main Mode Tabs: UI Builder & Code */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              className={`flex cursor-pointer items-center gap-1 px-2.5 py-1.5 font-mc-ui text-[10px] whitespace-nowrap sm:px-3 ${
                activeTab === 'builder' ? 'ore-tab-active' : 'ore-tab'
              }`}
            >
              <LayoutTemplate className="h-3.5 w-3.5" />
              <span>UI Builder</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`flex cursor-pointer items-center gap-1 px-2.5 py-1.5 font-mc-ui text-[10px] whitespace-nowrap sm:px-3 ${
                activeTab === 'code' ? 'ore-tab-active' : 'ore-tab'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Code</span>
            </button>
          </div>
        </div>

        {/* Row 2 / Right Zone: Undo/Redo, Templates, Projects, Save, Preview, Export */}
        <div className="no-scrollbar flex items-center justify-between gap-1 overflow-x-auto lg:justify-end lg:overflow-visible">
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              title="Undo (Ctrl+Z)"
              disabled={historyPast.length === 0}
              onClick={handleUndo}
              className="ore-btn-stone flex h-8 w-8 cursor-pointer items-center justify-center disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Redo (Ctrl+Y)"
              disabled={historyFuture.length === 0}
              onClick={handleRedo}
              className="ore-btn-stone flex h-8 w-8 cursor-pointer items-center justify-center disabled:opacity-40"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="New blank canvas"
              onClick={handleNewBlankProject}
              className="ore-btn-stone flex h-8 cursor-pointer items-center gap-1 px-2 font-mc-ui text-[10px] whitespace-nowrap"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New</span>
            </button>
            <button
              type="button"
              onClick={() => setShowProjectsModal(true)}
              className="ore-btn-stone flex h-8 cursor-pointer items-center gap-1 px-2 font-mc-ui text-[10px] whitespace-nowrap"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Projects</span>
            </button>
            <button
              type="button"
              onClick={handleSaveProject}
              className="ore-btn-stone flex h-8 cursor-pointer items-center gap-1 px-2 font-mc-ui text-[10px] whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>
            <button
              type="button"
              title={sfxMuted ? 'Unmute Ore UI Sounds' : 'Mute Ore UI Sounds'}
              onClick={() => {
                setSfxMuted((prev) => {
                  const next = !prev;
                  setOreSfxMuted(next);
                  return next;
                });
              }}
              className="ore-btn-stone flex h-8 w-8 cursor-pointer items-center justify-center"
            >
              {sfxMuted ? <VolumeX className="h-3.5 w-3.5 text-[#f87171]" /> : <Volume2 className="h-3.5 w-3.5 text-[#8fe06a]" />}
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {isMobile && activeTab === 'builder' && (
              <button
                type="button"
                onClick={() => setShowMobileInspector((v) => !v)}
                className={`flex h-8 cursor-pointer items-center gap-1 px-2 font-mc-ui text-[10px] whitespace-nowrap ${
                  showMobileInspector ? 'ore-btn-amber' : 'ore-btn-stone'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Panel</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="ore-btn-blue flex h-8 cursor-pointer items-center gap-1 px-2.5 font-mc-ui text-[10px] whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Preview</span>
            </button>

            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setShowExportMenu((v) => !v)}
                className="ore-btn-green flex h-8 cursor-pointer items-center gap-1 px-2.5 font-mc-ui text-[10px] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export</span>
                <ChevronDown className="h-3 w-3" />
              </button>
              {showExportMenu && (
                <div className="ore-panel absolute right-0 mt-1.5 flex w-44 flex-col gap-1 p-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => handleExportFormat('json')}
                    className="ore-btn-stone cursor-pointer px-2.5 py-1.5 text-left font-mono text-[11px]"
                  >
                    JSON UI (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportFormat('js')}
                    className="ore-btn-stone cursor-pointer px-2.5 py-1.5 text-left font-mono text-[11px]"
                  >
                    Script Form (.js)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportFormat('server_form')}
                    className="ore-btn-stone cursor-pointer px-2.5 py-1.5 text-left font-mono text-[11px]"
                  >
                    server_form.json
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportFormat('ui_defs')}
                    className="ore-btn-stone cursor-pointer px-2.5 py-1.5 text-left font-mono text-[11px]"
                  >
                    _ui_defs.json
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportFormat('manifest')}
                    className="ore-btn-stone cursor-pointer px-2.5 py-1.5 text-left font-mono text-[11px]"
                  >
                    manifest.json
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {activeTab === 'builder' ? (
          <div className="flex h-full w-full min-h-0 flex-col overflow-hidden lg:flex-row">
            {/* Visual UI Canvas */}
            <div className="relative min-h-0 flex-1 overflow-hidden">
              <JsonUiCanvas
                canvasWidth={project.canvasWidth}
                canvasHeight={project.canvasHeight}
                elements={project.elements}
                selectedIds={selectedIds}
                tool={tool}
                cutAxis={cutAxis}
                snapToGrid={snapToGrid}
                showGrid={showGrid}
                showHudGuides={showHudGuides}
                backdrop={backdrop}
                hasClipboard={clipboard.length > 0}
                compact={isMobile}
                onSelectIds={setSelectedIds}
                onChangeTool={setTool}
                onChangeCutAxis={setCutAxis}
                onChangeBackdrop={setBackdrop}
                onToggleGrid={() => setShowGrid((v) => !v)}
                onToggleSnap={() => setSnapToGrid((v) => !v)}
                onToggleHudGuides={() => setShowHudGuides((v) => !v)}
                onMoveElements={handleMoveElements}
                onResizeElement={handleResizeElement}
                onMergeSelected={handleMergeSelected}
                onApplyCrop={handleApplyCrop}
                onResetCrop={handleResetCrop}
                onCutElement={handleCutElement}
                onDeleteSelected={handleDeleteSelected}
                onDuplicateSelected={handleDuplicateSelected}
                onCopySelected={handleCopySelected}
                onPasteClipboard={handlePasteClipboard}
              />
            </div>

            {/* Desktop Right Inspector */}
            {!isMobile && (
              <div className="h-full w-[285px] shrink-0 overflow-hidden border-l-[3px] border-[#1e1e1f]">
                <JsonUiInspector
                  elements={project.elements}
                  selectedIds={selectedIds}
                  onAddElement={handleAddElement}
                  onSelectIds={setSelectedIds}
                  onUpdateElement={handleUpdateElement}
                  onDeleteElement={handleDeleteSingle}
                  onMoveLayer={handleMoveLayer}
                  onMergeSelected={handleMergeSelected}
                  onResetCrop={handleResetCrop}
                  onAlignSelected={handleAlignSelected}
                />
              </div>
            )}

            {/* Mobile/Tablet Bottom Drawer Inspector */}
            {isMobile && showMobileInspector && (
              <div className="h-[46%] w-full shrink-0 overflow-hidden border-t-[3px] border-[#1e1e1f]">
                <JsonUiInspector
                  elements={project.elements}
                  selectedIds={selectedIds}
                  onAddElement={handleAddElement}
                  onSelectIds={setSelectedIds}
                  onUpdateElement={handleUpdateElement}
                  onDeleteElement={handleDeleteSingle}
                  onMoveLayer={handleMoveLayer}
                  onMergeSelected={handleMergeSelected}
                  onResetCrop={handleResetCrop}
                  onAlignSelected={handleAlignSelected}
                />
              </div>
            )}
          </div>
        ) : (
          <JsonUiCodePanel
            project={project}
            customJsonOverride={customJsonOverride}
            onChangeCustomJson={setCustomJsonOverride}
            onChangeScriptForm={(scriptForm: ScriptFormConfig) =>
              setProject((p) => ({ ...p, scriptForm, updatedAt: Date.now() }))
            }
            onToggleServerFormHook={(val) =>
              setProject((p) => ({ ...p, serverFormHook: val, updatedAt: Date.now() }))
            }
            onSyncScriptFormFromCanvas={handleSyncScriptForm}
            onUpdateProjectMeta={(patch) =>
              setProject((p) => ({ ...p, ...patch, updatedAt: Date.now() }))
            }
            onNotify={notify}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="ore-panel pointer-events-none absolute bottom-4 left-1/2 z-50 -translate-x-1/2 px-3 py-1.5 font-mc-ui text-[10px] text-[#8fe06a]">
            {toast}
          </div>
        )}
      </main>

      {/* In-Game Preview Modal */}
      {showPreview && (
        <JsonUiPreviewModal project={project} onClose={() => setShowPreview(false)} />
      )}

      {/* Saved Projects Modal */}
      {showProjectsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
          <div className="ore-panel flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden text-white">
            <div className="flex items-center justify-between border-b-[3px] border-[#1e1e1f] bg-[#3c3e42] px-4 py-2.5">
              <h2 className="font-mc-ten text-lg tracking-wide">Saved Projects</h2>
              <button
                type="button"
                onClick={() => setShowProjectsModal(false)}
                className="ore-btn-red flex h-7 w-7 cursor-pointer items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="ore-scroll space-y-2 overflow-y-auto p-3">
              {savedProjects.length === 0 ? (
                <div className="ore-inset p-5 text-center text-xs text-[#adb3ba]">
                  No saved JSON UI projects yet. Click Save to store your current design locally.
                </div>
              ) : (
                savedProjects.map((p) => (
                  <div key={p.id} className="ore-card-flat flex items-center justify-between gap-2 p-2.5">
                    <button
                      type="button"
                      onClick={() => handleLoadProject(p)}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <p className="font-mc-ten truncate text-sm text-white">{p.name}</p>
                      <p className="font-mono text-[10px] text-[#adb3ba]">
                        {p.namespace} · {p.elements.length} elements
                      </p>
                    </button>
                    <button
                      type="button"
                      title="Delete project"
                      onClick={() => handleDeleteSavedProject(p.id)}
                      className="ore-btn-red flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
