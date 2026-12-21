import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Combine,
  Copy,
  ClipboardPaste,
  CopyPlus,
  Crop,
  Grid,
  Hand,
  Magnet,
  MousePointer2,
  RotateCcw,
  Scissors,
  Trash2,
  ZoomIn,
  ZoomOut,
  Minimize2,
  Layers,
} from 'lucide-react';
import type {
  JsonUiBackdrop,
  JsonUiCropRect,
  JsonUiCutAxis,
  JsonUiElement,
  JsonUiTool,
} from '../lib/jsonUiTypes';
import { JsonUiElementVisual } from './JsonUiTextureVisual';

interface JsonUiCanvasProps {
  canvasWidth: number;
  canvasHeight: number;
  elements: JsonUiElement[];
  selectedIds: string[];
  tool: JsonUiTool;
  cutAxis: JsonUiCutAxis;
  snapToGrid: boolean;
  showGrid: boolean;
  showHudGuides: boolean;
  backdrop: JsonUiBackdrop;
  hasClipboard: boolean;
  compact: boolean;
  onSelectIds: (ids: string[]) => void;
  onChangeTool: (tool: JsonUiTool) => void;
  onChangeCutAxis: (axis: JsonUiCutAxis) => void;
  onChangeBackdrop: (backdrop: JsonUiBackdrop) => void;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
  onToggleHudGuides: () => void;
  onMoveElements: (updates: Array<{ id: string; x: number; y: number }>, commitHistory: boolean) => void;
  onResizeElement: (id: string, x: number, y: number, width: number, height: number, commitHistory: boolean) => void;
  onMergeSelected: () => void;
  onApplyCrop: (id: string, crop: JsonUiCropRect) => void;
  onResetCrop: (id: string) => void;
  onCutElement: (id: string, axis: JsonUiCutAxis, ratio: number) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onCopySelected: () => void;
  onPasteClipboard: () => void;
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface DragState {
  mode: 'move' | 'resize' | 'pan' | 'marquee' | 'crop';
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
  handle?: ResizeHandle;
  origElements: Record<string, { x: number; y: number; width: number; height: number }>;
  origCrop?: JsonUiCropRect;
  marqueeStart?: { x: number; y: number };
}

const GRID_STEP = 8;

export function JsonUiCanvas({
  canvasWidth,
  canvasHeight,
  elements,
  selectedIds,
  tool,
  cutAxis,
  snapToGrid,
  showGrid,
  showHudGuides,
  backdrop,
  hasClipboard,
  compact,
  onSelectIds,
  onChangeTool,
  onChangeCutAxis,
  onChangeBackdrop,
  onToggleGrid,
  onToggleSnap,
  onToggleHudGuides,
  onMoveElements,
  onResizeElement,
  onMergeSelected,
  onApplyCrop,
  onResetCrop,
  onCutElement,
  onDeleteSelected,
  onDuplicateSelected,
  onCopySelected,
  onPasteClipboard,
}: JsonUiCanvasProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [marqueeRect, setMarqueeRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftCrop, setDraftCrop] = useState<JsonUiCropRect | null>(null);
  const [cutRatio, setCutRatio] = useState(0.5);
  const [cursorCoord, setCursorCoord] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const selectedElements = elements.filter((el) => selectedIds.includes(el.id));
  const singleSelected = selectedElements.length === 1 ? selectedElements[0] : null;

  const fitToViewport = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const padX = compact ? 84 : 112;
    const padY = compact ? 78 : 96;
    const availW = Math.max(160, rect.width - padX);
    const availH = Math.max(100, rect.height - padY);
    const nextZoom = Math.min(availW / canvasWidth, availH / canvasHeight, 2.2);
    setZoom(Math.max(0.35, Number(nextZoom.toFixed(2))));
    setPan({ x: 0, y: 0 });
  }, [canvasWidth, canvasHeight, compact]);

  useEffect(() => {
    fitToViewport();
    const vp = viewportRef.current;
    if (!vp) return;
    const ro = new ResizeObserver(() => fitToViewport());
    ro.observe(vp);
    return () => ro.disconnect();
  }, [fitToViewport]);

  // Sync draftCrop when entering crop mode or changing selection
  useEffect(() => {
    if (tool === 'crop' && singleSelected) {
      setDraftCrop({ ...singleSelected.crop });
    } else {
      setDraftCrop(null);
    }
    if (tool === 'cut') {
      setCutRatio(0.5);
    }
  }, [tool, singleSelected?.id]);

  const snap = useCallback(
    (v: number) => (snapToGrid ? Math.round(v / GRID_STEP) * GRID_STEP : Math.round(v)),
    [snapToGrid],
  );

  const screenToCanvas = useCallback(
    (clientX: number, clientY: number) => {
      const vp = viewportRef.current;
      if (!vp) return { x: 0, y: 0 };
      const r = vp.getBoundingClientRect();
      const cx = r.left + r.width / 2 + pan.x;
      const cy = r.top + r.height / 2 + pan.y;
      return {
        x: (clientX - cx) / zoom + canvasWidth / 2,
        y: (clientY - cy) / zoom + canvasHeight / 2,
      };
    },
    [canvasWidth, canvasHeight, pan.x, pan.y, zoom],
  );

  const startMove = (e: React.PointerEvent, el: JsonUiElement) => {
    if (tool !== 'select') return;
    e.stopPropagation();

    let nextSelected = selectedIds;
    if (e.shiftKey) {
      nextSelected = selectedIds.includes(el.id)
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
      onSelectIds(nextSelected);
    } else if (!selectedIds.includes(el.id)) {
      nextSelected = [el.id];
      onSelectIds(nextSelected);
    }

    if (el.locked) return;

    const origElements: DragState['origElements'] = {};
    elements.forEach((item) => {
      if (nextSelected.includes(item.id) && !item.locked) {
        origElements[item.id] = {
          x: item.x,
          y: item.y,
          width: item.width,
          height: item.height,
        };
      }
    });

    dragRef.current = {
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      origElements,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const startResize = (e: React.PointerEvent, el: JsonUiElement, handle: ResizeHandle) => {
    e.stopPropagation();
    if (el.locked) return;
    dragRef.current = {
      mode: 'resize',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      handle,
      origElements: {
        [el.id]: { x: el.x, y: el.y, width: el.width, height: el.height },
      },
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const startCropDrag = (e: React.PointerEvent, el: JsonUiElement, handle: ResizeHandle) => {
    e.stopPropagation();
    if (!draftCrop) return;
    dragRef.current = {
      mode: 'crop',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      handle,
      origElements: {
        [el.id]: { x: el.x, y: el.y, width: el.width, height: el.height },
      },
      origCrop: { ...draftCrop },
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleViewportPointerDown = (e: React.PointerEvent) => {
    if (tool === 'pan' || e.button === 1) {
      dragRef.current = {
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        origElements: {},
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'select') {
      const pt = screenToCanvas(e.clientX, e.clientY);
      dragRef.current = {
        mode: 'marquee',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        origElements: {},
        marqueeStart: pt,
      };
      setMarqueeRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const ptNow = screenToCanvas(e.clientX, e.clientY);
    if (ptNow.x >= 0 && ptNow.x <= canvasWidth && ptNow.y >= 0 && ptNow.y <= canvasHeight) {
      setCursorCoord({ x: Math.round(ptNow.x), y: Math.round(ptNow.y) });
    } else {
      setCursorCoord(null);
    }

    const d = dragRef.current;
    if (!d) return;

    const dx = (e.clientX - d.startClientX) / zoom;
    const dy = (e.clientY - d.startClientY) / zoom;

    if (d.mode === 'pan') {
      setPan({
        x: d.startPanX + (e.clientX - d.startClientX),
        y: d.startPanY + (e.clientY - d.startClientY),
      });
      return;
    }

    if (d.mode === 'move') {
      const updates = Object.entries(d.origElements).map(([id, o]) => ({
        id,
        x: snap(o.x + dx),
        y: snap(o.y + dy),
      }));
      onMoveElements(updates, false);
      return;
    }

    if (d.mode === 'resize' && d.handle) {
      const [id, o] = Object.entries(d.origElements)[0];
      let { x, y, width, height } = o;
      const minW = 12;
      const minH = 4;

      if (d.handle.includes('e')) width = Math.max(minW, snap(o.width + dx));
      if (d.handle.includes('s')) height = Math.max(minH, snap(o.height + dy));
      if (d.handle.includes('w')) {
        const nextX = snap(o.x + dx);
        const maxX = o.x + o.width - minW;
        x = Math.min(nextX, maxX);
        width = o.x + o.width - x;
      }
      if (d.handle.includes('n')) {
        const nextY = snap(o.y + dy);
        const maxY = o.y + o.height - minH;
        y = Math.min(nextY, maxY);
        height = o.y + o.height - y;
      }
      onResizeElement(id, x, y, width, height, false);
      return;
    }

    if (d.mode === 'crop' && d.handle && d.origCrop) {
      const [, o] = Object.entries(d.origElements)[0];
      const ndx = dx / Math.max(1, o.width);
      const ndy = dy / Math.max(1, o.height);
      let { x, y, w, h } = d.origCrop;
      const minFrac = 0.1;

      if (d.handle.includes('e')) w = Math.max(minFrac, Math.min(1 - x, d.origCrop.w + ndx));
      if (d.handle.includes('s')) h = Math.max(minFrac, Math.min(1 - y, d.origCrop.h + ndy));
      if (d.handle.includes('w')) {
        const nextX = Math.max(0, Math.min(d.origCrop.x + d.origCrop.w - minFrac, d.origCrop.x + ndx));
        w = d.origCrop.x + d.origCrop.w - nextX;
        x = nextX;
      }
      if (d.handle.includes('n')) {
        const nextY = Math.max(0, Math.min(d.origCrop.y + d.origCrop.h - minFrac, d.origCrop.y + ndy));
        h = d.origCrop.y + d.origCrop.h - nextY;
        y = nextY;
      }
      setDraftCrop({
        x: Number(x.toFixed(3)),
        y: Number(y.toFixed(3)),
        w: Number(w.toFixed(3)),
        h: Number(h.toFixed(3)),
      });
      return;
    }

    if (d.mode === 'marquee' && d.marqueeStart) {
      const pt = screenToCanvas(e.clientX, e.clientY);
      setMarqueeRect({
        x: Math.min(d.marqueeStart.x, pt.x),
        y: Math.min(d.marqueeStart.y, pt.y),
        w: Math.abs(pt.x - d.marqueeStart.x),
        h: Math.abs(pt.y - d.marqueeStart.y),
      });
    }
  };

  const handlePointerUp = () => {
    const d = dragRef.current;
    if (!d) return;

    if (d.mode === 'move') {
      const updates = Object.keys(d.origElements)
        .map((id) => elements.find((el) => el.id === id))
        .filter((el): el is JsonUiElement => Boolean(el))
        .map((el) => ({ id: el.id, x: el.x, y: el.y }));
      if (updates.length) onMoveElements(updates, true);
    } else if (d.mode === 'resize') {
      const id = Object.keys(d.origElements)[0];
      const el = elements.find((item) => item.id === id);
      if (el) onResizeElement(el.id, el.x, el.y, el.width, el.height, true);
    } else if (d.mode === 'marquee' && marqueeRect) {
      if (marqueeRect.w > 4 || marqueeRect.h > 4) {
        const hitIds = elements
          .filter(
            (el) =>
              el.visible &&
              el.x < marqueeRect.x + marqueeRect.w &&
              el.x + el.width > marqueeRect.x &&
              el.y < marqueeRect.y + marqueeRect.h &&
              el.y + el.height > marqueeRect.y,
          )
          .map((el) => el.id);
        onSelectIds(hitIds);
      } else {
        onSelectIds([]);
      }
      setMarqueeRect(null);
    }

    dragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((z) => Math.max(0.35, Math.min(2.8, Number((z + delta).toFixed(2)))));
    }
  };

  const sortedElements = [...elements].sort((a, b) => a.layer - b.layer);

  const railShellCls = 'ore-ns-shell';

  const toolTone = (tone: 'stone' | 'green' | 'blue' | 'amber' | 'red' | 'locked') => {
    switch (tone) {
      case 'green':
        return 'ore-ns-green';
      case 'blue':
        return 'ore-ns-blue';
      case 'amber':
        return 'ore-ns-amber';
      case 'red':
        return 'ore-ns-red';
      case 'locked':
        return 'ore-ns-locked';
      case 'stone':
      default:
        return 'ore-ns-stone';
    }
  };

  const btnCls = compact
    ? 'flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center transition-colors active:translate-y-[1px] disabled:opacity-45 disabled:cursor-not-allowed'
    : 'flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center transition-colors active:translate-y-[1px] disabled:opacity-45 disabled:cursor-not-allowed';
  const iconCls = compact ? 'h-3 w-3' : 'h-3.5 w-3.5';
  const bottomBtnBase = compact
    ? 'flex h-6 shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap font-mc-ui text-[9px] leading-none transition-colors active:translate-y-[1px]'
    : 'flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap font-mc-ui text-[9.5px] leading-none transition-colors active:translate-y-[1px]';

  const resizeHandles: Array<{ h: ResizeHandle; cls: string; cursor: string }> = [
    { h: 'nw', cls: '-top-1 -left-1', cursor: 'nwse-resize' },
    { h: 'n', cls: '-top-1 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
    { h: 'ne', cls: '-top-1 -right-1', cursor: 'nesw-resize' },
    { h: 'e', cls: 'top-1/2 -right-1 -translate-y-1/2', cursor: 'ew-resize' },
    { h: 'se', cls: '-bottom-1 -right-1', cursor: 'nwse-resize' },
    { h: 's', cls: '-bottom-1 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
    { h: 'sw', cls: '-bottom-1 -left-1', cursor: 'nesw-resize' },
    { h: 'w', cls: 'top-1/2 -left-1 -translate-y-1/2', cursor: 'ew-resize' },
  ];

  return (
    <div
      ref={viewportRef}
      onPointerDown={handleViewportPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className={`${backdrop === 'none' ? 'bg-[#1a1b1e]' : 'ore-canvas-bg'} relative flex h-full w-full items-center justify-center overflow-hidden select-none ${
        tool === 'pan' ? 'cursor-grab active:cursor-grabbing' : tool === 'cut' ? 'cursor-crosshair' : 'cursor-default'
      }`}
    >
      {/* Left Vertical Ore UI Tool Rail */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`${railShellCls} no-scrollbar absolute z-30 flex flex-col flex-wrap content-start ${
          compact
            ? 'top-1.5 left-1.5 max-h-[calc(100%-3rem)] gap-0.5 p-0.5'
            : 'top-2.5 left-2.5 max-h-[calc(100%-3.75rem)] gap-1 p-1'
        }`}
      >
        <button
          type="button"
          title="Select & Move (V)"
          onClick={() => onChangeTool('select')}
          className={`${btnCls} ${toolTone(tool === 'select' ? 'green' : 'stone')}`}
        >
          <MousePointer2 className={iconCls} />
        </button>
        <button
          type="button"
          title="Pan Canvas (H)"
          onClick={() => onChangeTool('pan')}
          className={`${btnCls} ${toolTone(tool === 'pan' ? 'green' : 'stone')}`}
        >
          <Hand className={iconCls} />
        </button>
        <button
          type="button"
          title="Crop Element / UV (C)"
          onClick={() => onChangeTool('crop')}
          className={`${btnCls} ${toolTone(tool === 'crop' ? 'amber' : 'stone')}`}
        >
          <Crop className={iconCls} />
        </button>
        <button
          type="button"
          title="Cut / Split Element (K)"
          onClick={() => onChangeTool('cut')}
          className={`${btnCls} ${toolTone(tool === 'cut' ? 'blue' : 'stone')}`}
        >
          <Scissors className={iconCls} />
        </button>
        <button
          type="button"
          title="Merge Selected into Panel (M)"
          disabled={selectedIds.length < 2}
          onClick={onMergeSelected}
          className={`${btnCls} ${toolTone(selectedIds.length >= 2 ? 'blue' : 'locked')}`}
        >
          <Combine className={iconCls} />
        </button>

        <div className={`mx-auto my-0.5 h-[1px] bg-[#141516] ${compact ? 'w-4' : 'w-5'}`} />

        <button
          type="button"
          title="Duplicate (Ctrl+D)"
          disabled={selectedIds.length === 0}
          onClick={onDuplicateSelected}
          className={`${btnCls} ${toolTone('stone')}`}
        >
          <CopyPlus className={iconCls} />
        </button>
        <button
          type="button"
          title="Copy (Ctrl+C)"
          disabled={selectedIds.length === 0}
          onClick={onCopySelected}
          className={`${btnCls} ${toolTone('stone')}`}
        >
          <Copy className={iconCls} />
        </button>
        <button
          type="button"
          title="Paste (Ctrl+V)"
          disabled={!hasClipboard}
          onClick={onPasteClipboard}
          className={`${btnCls} ${toolTone('stone')}`}
        >
          <ClipboardPaste className={iconCls} />
        </button>
        <button
          type="button"
          title="Delete Selected (Del)"
          disabled={selectedIds.length === 0}
          onClick={onDeleteSelected}
          className={`${btnCls} ${toolTone('red')}`}
        >
          <Trash2 className={iconCls} />
        </button>
      </div>

      {/* Contextual Floating Ore UI Bar for Crop / Cut / Merge */}
      {tool === 'crop' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`${railShellCls} no-scrollbar absolute z-30 flex max-w-[calc(100%-4.5rem)] items-center overflow-x-auto ${
            compact ? 'top-1.5 right-1.5 gap-1 p-0.5' : 'top-2.5 left-1/2 -translate-x-1/2 gap-1.5 px-2 py-1'
          }`}
        >
          <Crop className="h-3.5 w-3.5 shrink-0 text-[#f2b749]" />
          {singleSelected && draftCrop ? (
            <>
              <span className="font-mono text-[10px] whitespace-nowrap text-[#ffe399] tabular-nums">
                {Math.round(draftCrop.w * 100)}%×{Math.round(draftCrop.h * 100)}%
              </span>
              <button
                type="button"
                onClick={() => onApplyCrop(singleSelected.id, draftCrop)}
                className={`${bottomBtnBase} ${toolTone('green')} px-2`}
              >
                <Check className="h-3 w-3" />
                Apply
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetCrop(singleSelected.id);
                  setDraftCrop({ x: 0, y: 0, w: 1, h: 1 });
                }}
                className={`${bottomBtnBase} ${toolTone('stone')} px-2`}
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </>
          ) : (
            <span className="whitespace-nowrap px-1 text-[10px] text-[#e4e6eb]">Select 1 element to crop</span>
          )}
        </div>
      )}

      {tool === 'cut' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`${railShellCls} no-scrollbar absolute z-30 flex max-w-[calc(100%-4.5rem)] items-center overflow-x-auto ${
            compact ? 'top-1.5 right-1.5 gap-1 p-0.5' : 'top-2.5 left-1/2 -translate-x-1/2 gap-1.5 px-2 py-1'
          }`}
        >
          <Scissors className="h-3.5 w-3.5 shrink-0 text-[#6aa8eb]" />
          {singleSelected ? (
            <>
              <button
                type="button"
                onClick={() => onChangeCutAxis('vertical')}
                className={`${bottomBtnBase} ${toolTone(cutAxis === 'vertical' ? 'blue' : 'stone')} px-2`}
              >
                Vertical
              </button>
              <button
                type="button"
                onClick={() => onChangeCutAxis('horizontal')}
                className={`${bottomBtnBase} ${toolTone(cutAxis === 'horizontal' ? 'blue' : 'stone')} px-2`}
              >
                Horizontal
              </button>
              <span className="hidden font-mono text-[10px] text-[#cbd5e1] tabular-nums sm:inline">
                {Math.round(cutRatio * 100)}%
              </span>
              <button
                type="button"
                onClick={() => onCutElement(singleSelected.id, cutAxis, cutRatio)}
                className={`${bottomBtnBase} ${toolTone('green')} px-2`}
              >
                <Scissors className="h-3 w-3" />
                Split
              </button>
            </>
          ) : (
            <span className="whitespace-nowrap px-1 text-[10px] text-[#e4e6eb]">Select 1 element to cut</span>
          )}
        </div>
      )}

      {tool === 'select' && selectedIds.length >= 2 && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`${railShellCls} no-scrollbar absolute z-30 flex max-w-[calc(100%-4.5rem)] items-center overflow-x-auto ${
            compact ? 'top-1.5 right-1.5 gap-1.5 p-0.5 pl-2' : 'top-2.5 left-1/2 -translate-x-1/2 gap-2 px-2 py-1'
          }`}
        >
          <span className="font-mono text-[10px] whitespace-nowrap text-[#8fe06a] tabular-nums">
            {selectedIds.length} selected
          </span>
          <button
            type="button"
            onClick={onMergeSelected}
            className={`${bottomBtnBase} ${toolTone('blue')} px-2`}
          >
            <Combine className="h-3 w-3" />
            Merge
          </button>
        </div>
      )}

      {/* Main Scaled Virtual Minecraft Bedrock Screen */}
      <div
        className="relative shrink-0 origin-center border-[2px] border-dashed border-[#4f5155]"
        style={{
          width: `${canvasWidth}px`,
          height: `${canvasHeight}px`,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          backgroundColor: backdrop === 'none' ? 'transparent' : '#2a3444',
          backgroundImage: (() => {
            if (backdrop === 'none') {
              return showGrid
                ? 'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)'
                : 'none';
            }
            const baseGrad =
              backdrop === 'overworld'
                ? 'linear-gradient(180deg, #5d9bff 0%, #9ac9ff 44%, #75b553 44%, #4f8532 72%, #3d6628 100%)'
                : backdrop === 'night'
                ? 'linear-gradient(180deg, #090f24 0%, #1a264a 45%, #16241a 45%, #0e1711 100%)'
                : backdrop === 'nether'
                ? 'linear-gradient(180deg, #421111 0%, #6e1d1d 42%, #2b0c0c 42%, #d45819 90%, #ff8c29 100%)'
                : backdrop === 'dark'
                ? 'linear-gradient(180deg, #1b1d24 0%, #111318 100%)'
                : 'linear-gradient(180deg, #3c5473 0%, #263140 60%, #1d222b 100%)';
            return showGrid
              ? `linear-gradient(to right, rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.07) 1px, transparent 1px), ${baseGrad}`
              : baseGrad;
          })(),
          backgroundSize:
            backdrop === 'none'
              ? showGrid
                ? `${GRID_STEP * 2}px ${GRID_STEP * 2}px, ${GRID_STEP * 2}px ${GRID_STEP * 2}px`
                : 'auto'
              : showGrid
              ? `${GRID_STEP * 2}px ${GRID_STEP * 2}px, ${GRID_STEP * 2}px ${GRID_STEP * 2}px, 100% 100%`
              : '100% 100%',
        }}
      >
        {/* Optional Minecraft HUD Safe-Area Guide */}
        {showHudGuides && (
          <div className="pointer-events-none absolute inset-0 z-0">
            {/* Crosshair */}
            <div className="absolute top-1/2 left-1/2 h-3 w-[1px] -translate-x-1/2 -translate-y-1/2 bg-white/40" />
            <div className="absolute top-1/2 left-1/2 h-[1px] w-3 -translate-x-1/2 -translate-y-1/2 bg-white/40" />
            {/* Hotbar zone */}
            <div className="absolute bottom-2 left-1/2 flex h-7 w-[184px] -translate-x-1/2 items-center justify-center border border-dashed border-[#ffd24d]/60 bg-black/25 font-mono text-[8px] text-[#ffd24d]/80">
              HUD Hotbar Area
            </div>
            {/* Safe margin frame */}
            <div className="absolute inset-3 border border-dashed border-white/20" />
          </div>
        )}

        {/* UI Elements */}
        {sortedElements.map((el) => {
          if (!el.visible) return null;
          const isSelected = selectedIds.includes(el.id);
          const isCropTarget = tool === 'crop' && isSelected && singleSelected?.id === el.id && draftCrop;
          const isCutTarget = tool === 'cut' && isSelected && singleSelected?.id === el.id;

          return (
            <div
              key={el.id}
              onPointerDown={(e) => {
                if (tool === 'cut' && singleSelected?.id === el.id) {
                  e.stopPropagation();
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const ratio =
                    cutAxis === 'vertical'
                      ? (e.clientX - r.left) / Math.max(1, r.width)
                      : (e.clientY - r.top) / Math.max(1, r.height);
                  const clamped = Math.max(0.15, Math.min(0.85, Number(ratio.toFixed(2))));
                  setCutRatio(clamped);
                  return;
                }
                startMove(e, el);
              }}
              onPointerMove={(e) => {
                if (tool === 'cut' && singleSelected?.id === el.id && !dragRef.current) {
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const ratio =
                    cutAxis === 'vertical'
                      ? (e.clientX - r.left) / Math.max(1, r.width)
                      : (e.clientY - r.top) / Math.max(1, r.height);
                  setCutRatio(Math.max(0.15, Math.min(0.85, Number(ratio.toFixed(2)))));
                }
              }}
              style={{
                position: 'absolute',
                left: `${el.x}px`,
                top: `${el.y}px`,
                width: `${el.width}px`,
                height: `${el.height}px`,
                zIndex: el.layer + 1,
                outline: isSelected ? '2px solid #63c241' : undefined,
                outlineOffset: '0px',
              }}
              className={`${el.locked ? 'cursor-not-allowed' : tool === 'select' ? 'cursor-move' : ''}`}
            >
              <JsonUiElementVisual el={el} />

              {/* Crop Overlay */}
              {isCropTarget && draftCrop && (
                <div className="pointer-events-none absolute inset-0 z-20">
                  {/* Dim cropped outside regions */}
                  <div
                    className="absolute inset-x-0 top-0 bg-black/65"
                    style={{ height: `${draftCrop.y * 100}%` }}
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/65"
                    style={{ height: `${(1 - draftCrop.y - draftCrop.h) * 100}%` }}
                  />
                  <div
                    className="absolute left-0 bg-black/65"
                    style={{
                      top: `${draftCrop.y * 100}%`,
                      height: `${draftCrop.h * 100}%`,
                      width: `${draftCrop.x * 100}%`,
                    }}
                  />
                  <div
                    className="absolute right-0 bg-black/65"
                    style={{
                      top: `${draftCrop.y * 100}%`,
                      height: `${draftCrop.h * 100}%`,
                      width: `${(1 - draftCrop.x - draftCrop.w) * 100}%`,
                    }}
                  />
                  {/* Active crop frame */}
                  <div
                    className="pointer-events-auto absolute border-2 border-dashed border-[#f2b749]"
                    style={{
                      left: `${draftCrop.x * 100}%`,
                      top: `${draftCrop.y * 100}%`,
                      width: `${draftCrop.w * 100}%`,
                      height: `${draftCrop.h * 100}%`,
                    }}
                  >
                    {resizeHandles.map((rh) => (
                      <div
                        key={rh.h}
                        onPointerDown={(ev) => startCropDrag(ev, el, rh.h)}
                        style={{ cursor: rh.cursor }}
                        className={`absolute h-2.5 w-2.5 border border-[#141516] bg-[#f2b749] ${rh.cls}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Cut Line Overlay */}
              {isCutTarget && (
                <div className="pointer-events-none absolute inset-0 z-20">
                  {cutAxis === 'vertical' ? (
                    <div
                      className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[#5596de] shadow-[0_0_6px_#5596de]"
                      style={{ left: `${cutRatio * 100}%` }}
                    >
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#2f69a8] px-1 font-mono text-[7px] text-white">
                        {Math.round(cutRatio * el.width)}px
                      </div>
                    </div>
                  ) : (
                    <div
                      className="absolute inset-x-0 h-[2px] -translate-y-1/2 bg-[#5596de] shadow-[0_0_6px_#5596de]"
                      style={{ top: `${cutRatio * 100}%` }}
                    >
                      <div className="absolute top-1/2 -right-8 -translate-y-1/2 bg-[#2f69a8] px-1 font-mono text-[7px] text-white">
                        {Math.round(cutRatio * el.height)}px
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Resize Handles in Select Mode */}
              {tool === 'select' && isSelected && singleSelected?.id === el.id && !el.locked && (
                <>
                  {resizeHandles.map((rh) => (
                    <div
                      key={rh.h}
                      onPointerDown={(ev) => startResize(ev, el, rh.h)}
                      style={{ cursor: rh.cursor }}
                      className={`absolute z-30 h-2.5 w-2.5 border border-[#141516] bg-[#63c241] ${rh.cls}`}
                    />
                  ))}
                  <div className="pointer-events-none absolute -top-4 left-0 bg-[#1e1e1f]/90 px-1 font-mono text-[7px] whitespace-nowrap text-[#8fe06a] tabular-nums">
                    {el.name} · {Math.round(el.width)}×{Math.round(el.height)}
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* Marquee Box Select */}
        {marqueeRect && (
          <div
            className="pointer-events-none absolute z-50 border border-[#63c241] bg-[#63c241]/20"
            style={{
              left: `${marqueeRect.x}px`,
              top: `${marqueeRect.y}px`,
              width: `${marqueeRect.w}px`,
              height: `${marqueeRect.h}px`,
            }}
          />
        )}
      </div>

      {/* Live Coordinate Readout (Bottom Left on Desktop) */}
      {!compact && (
        <div
          className={`${railShellCls} pointer-events-none absolute bottom-2.5 left-2.5 z-30 flex h-[34px] items-center px-2.5 font-mono text-[10px] leading-none text-[#d0d1d4] tabular-nums`}
        >
          {cursorCoord ? `X:${cursorCoord.x} Y:${cursorCoord.y}` : `${canvasWidth}×${canvasHeight}`}
          {singleSelected
            ? ` · ${singleSelected.name} (${Math.round(singleSelected.x)}, ${Math.round(singleSelected.y)})`
            : ''}
        </div>
      )}

      {/* Bottom-Right Horizontal Ore UI Canvas Controls Strip */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`${railShellCls} no-scrollbar absolute z-30 flex max-w-[calc(100%-0.75rem)] items-center overflow-x-auto ${
          compact ? 'right-1.5 bottom-1.5 gap-0.5 p-0.5' : 'right-2.5 bottom-2.5 gap-1 p-1'
        }`}
      >
        <select
          aria-label="Canvas backdrop"
          value={backdrop}
          onChange={(e) => onChangeBackdrop(e.target.value as JsonUiBackdrop)}
          className={`shrink-0 cursor-pointer border border-[#1a1b1c] bg-[#262729] font-mc-ui leading-none text-[#f3f4f6] outline-none ${
            compact ? 'h-6 max-w-[66px] px-1 text-[8px]' : 'h-7 px-1.5 text-[9px]'
          }`}
        >
          <option value="none">No BG</option>
          <option value="grid">Blue Grid</option>
          <option value="overworld">Overworld</option>
          <option value="night">Night</option>
          <option value="nether">Nether</option>
          <option value="dark">Dark</option>
        </select>
        <button
          type="button"
          title="Toggle Grid"
          onClick={onToggleGrid}
          className={`${bottomBtnBase} ${toolTone(showGrid ? 'green' : 'stone')} ${
            compact ? 'w-6 px-0' : 'px-2'
          }`}
        >
          <Grid className="h-3 w-3 shrink-0" />
          {!compact && <span>Grid</span>}
        </button>
        <button
          type="button"
          title="Toggle Snap to 8px Grid"
          onClick={onToggleSnap}
          className={`${bottomBtnBase} ${toolTone(snapToGrid ? 'blue' : 'stone')} ${
            compact ? 'w-6 px-0' : 'px-2'
          }`}
        >
          <Magnet className="h-3 w-3 shrink-0" />
          {!compact && <span>Snap</span>}
        </button>
        <button
          type="button"
          title="Toggle Minecraft HUD Guides"
          onClick={onToggleHudGuides}
          className={`${bottomBtnBase} ${toolTone(showHudGuides ? 'amber' : 'stone')} ${
            compact ? 'w-6 px-0' : 'px-2'
          }`}
        >
          <Layers className="h-3 w-3 shrink-0" />
          {!compact && <span>HUD</span>}
        </button>

        <div className={`mx-0.5 shrink-0 bg-[#141516] ${compact ? 'h-4 w-[1px]' : 'h-5 w-[1px]'}`} />

        <button
          type="button"
          title="Zoom Out"
          onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
          className={`${bottomBtnBase} ${toolTone('stone')} ${compact ? 'w-6' : 'w-7'}`}
        >
          <ZoomOut className="h-3 w-3 shrink-0" />
        </button>
        <span
          className={`shrink-0 text-center font-mono leading-none text-[#e4e6eb] tabular-nums ${
            compact ? 'min-w-[30px] text-[9px]' : 'min-w-[36px] text-[10px]'
          }`}
        >
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          title="Zoom In"
          onClick={() => setZoom((z) => Math.min(2.8, Number((z + 0.15).toFixed(2))))}
          className={`${bottomBtnBase} ${toolTone('stone')} ${compact ? 'w-6' : 'w-7'}`}
        >
          <ZoomIn className="h-3 w-3 shrink-0" />
        </button>
        <button
          type="button"
          title="Fit Canvas"
          onClick={fitToViewport}
          className={`${bottomBtnBase} ${toolTone('stone')} ${compact ? 'w-6' : 'w-7'}`}
        >
          <Minimize2 className="h-3 w-3 shrink-0" />
        </button>
      </div>
    </div>
  );
}
