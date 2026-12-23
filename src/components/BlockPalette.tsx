import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Compass, Play, RotateCw, Search, X } from 'lucide-react';
import {
  BLOCK_CATALOG,
  BLOCK_CATEGORIES,
  BLOCK_MAP,
  getBlockThumbnail,
  isAxisRotatableId,
  subscribeThumbReady,
  type BlockCategory,
  type BlockFacing,
} from '../lib/blocks';
import { subscribeRealTextureUpdates } from '../lib/mcRealTextures';

interface OreToggleProps {
  label: string;
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  title: string;
}

function OreToggle({ label, checked, onToggle, ariaLabel, title }: OreToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onToggle}
      title={title}
      className="flex shrink-0 cursor-pointer items-center gap-1.5 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
    >
      <span className="font-mono text-[11px] font-bold whitespace-nowrap text-slate-200">
        {label}
      </span>
      <span
        className={`relative block h-[22px] w-[42px] border-2 border-[#1e1e1f] transition-colors duration-150 ${
          checked
            ? 'bg-[#3c8527] shadow-[inset_0_2px_0_#52a535,inset_0_-2px_0_#1d4d13]'
            : 'bg-[#6b6b6d] shadow-[inset_0_2px_0_#8c8d90,inset_0_-2px_0_#48484a]'
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-[7px] h-2 w-[2px] -translate-y-1/2 bg-white/95"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-[5px] h-2 w-2 -translate-y-1/2 border-[1.5px] border-white/85"
        />
        <span
          aria-hidden="true"
          className={`absolute -top-[2px] -left-[2px] block h-[22px] w-[20px] border-2 border-[#1e1e1f] bg-[#e6e6e8] shadow-[inset_0_2px_0_#ffffff,inset_0_-3px_0_#a1a2a6] transition-transform duration-150 ease-out active:bg-[#d4d4d8] ${
            checked ? 'translate-x-[22px]' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

interface BlockPaletteProps {
  selectedBlockId: string;
  facing: BlockFacing;
  autoFace: boolean;
  onToggleAutoFace: () => void;
  onRotateFacing: () => void;
  onSelectBlock: (blockId: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  showFps: boolean;
  onToggleShowFps: () => void;
  showGrid: boolean;
  onToggleShowGrid: () => void;
  onHeaderHeightChange?: (height: number) => void;
  onPreviewBuild?: () => void;
}

const ROW_HEIGHT = 74;
const ROW_GAP = 6;
const OVERSCAN_ROWS = 1;

function getGridColsForWidth(viewportWidth: number): number {
  if (viewportWidth >= 1280) return 9;
  if (viewportWidth >= 1024) return 7;
  if (viewportWidth >= 768) return 8;
  if (viewportWidth >= 640) return 6;
  return 4;
}

const BlockTile = memo(function BlockTile({
  id,
  name,
  isSelected,
  rev,
  onSelect,
}: {
  id: string;
  name: string;
  isSelected: boolean;
  rev: number;
  onSelect: (blockId: string) => void;
}) {
  const src = useMemo(() => {
    void rev;
    return getBlockThumbnail(id);
  }, [id, rev]);

  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      title={`${name} (${id})`}
      className={`flex h-[68px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border p-1 text-center ${
        isSelected
          ? 'border-sky-400 bg-sky-500/20 text-white'
          : 'border-slate-700/70 bg-slate-800/55 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
      }`}
    >
      {src ? (
        <img src={src} alt={name} className="pixelated h-10 w-10 shrink-0" decoding="async" draggable={false} />
      ) : (
        <span aria-hidden="true" className="h-10 w-10 shrink-0 rounded-sm bg-slate-700/40" />
      )}
      <span className="w-full truncate text-[10px] leading-tight font-medium">{name}</span>
    </button>
  );
});

export const BlockPalette = memo(function BlockPalette({
  selectedBlockId,
  facing,
  autoFace,
  onToggleAutoFace,
  onRotateFacing,
  onSelectBlock,
  collapsed,
  onToggleCollapse,
  showFps,
  onToggleShowFps,
  showGrid,
  onToggleShowGrid,
  onHeaderHeightChange,
  onPreviewBuild,
}: BlockPaletteProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState<BlockCategory>('All');
  const [query, setQuery] = useState('');
  const [cols, setCols] = useState<number>(() =>
    typeof window !== 'undefined' ? getGridColsForWidth(window.innerWidth) : 7,
  );
  const [viewportH, setViewportH] = useState(260);
  const [startRow, setStartRow] = useState(0);

  useEffect(() => {
    const el = headerRef.current;
    if (!el || !onHeaderHeightChange) return;
    const report = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) onHeaderHeightChange(h);
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onHeaderHeightChange]);

  // Measure scroll container height and responsive column count with a single ResizeObserver
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => {
      setViewportH(el.clientHeight || 260);
      setCols(getGridColsForWidth(window.innerWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Reset scroll position when switching category or search query
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
    setStartRow(0);
  }, [activeCategory, query]);

  // Passive scroll listener: only triggers a React render when the visible row window actually shifts
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const nextStart = Math.max(0, Math.floor(el.scrollTop / ROW_HEIGHT) - OVERSCAN_ROWS);
        setStartRow((prev) => (prev === nextStart ? prev : nextStart));
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const [texRev, setTexRev] = useState(0);

  // Throttled subscription for both downloaded textures and async 3D thumbnail queue waves
  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const trigger = () => {
      if (timerId !== null) return;
      timerId = setTimeout(() => {
        timerId = null;
        setTexRev((r) => r + 1);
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

  const activeThumb = useMemo(() => {
    void texRev;
    return selectedBlockId ? getBlockThumbnail(selectedBlockId) : null;
  }, [selectedBlockId, texRev]);

  const filtered = useMemo(() => {
    const rawQ = query.trim().toLowerCase();
    const q = rawQ.replace(/_/g, ' ');
    const qId = rawQ.replace(/\s+/g, '_');

    const base =
      activeCategory === 'All'
        ? BLOCK_CATALOG
        : BLOCK_CATALOG.filter((b) => b.category === activeCategory);

    if (!rawQ) return base;

    const scored: Array<{ block: (typeof BLOCK_CATALOG)[number]; rank: number }> = [];

    for (const block of base) {
      const nameLower = block.name.toLowerCase();
      const shortId = block.id.replace(/^minecraft:/, '').toLowerCase();
      const nameWords = nameLower.split(/[\s_-]+/);
      const idWords = shortId.split('_');

      let rank = -1;
      if (nameLower.startsWith(q) || shortId.startsWith(qId)) {
        rank = 0;
      } else if (
        nameWords.some((w) => w.startsWith(q)) ||
        idWords.some((w) => w.startsWith(qId))
      ) {
        rank = 1;
      } else if (
        rawQ.length >= 2 &&
        (nameLower.includes(q) ||
          shortId.includes(qId) ||
          block.category.toLowerCase().includes(q))
      ) {
        rank = 2;
      }

      if (rank !== -1) {
        scored.push({ block, rank });
      }
    }

    scored.sort((a, b) => a.rank - b.rank || a.block.name.localeCompare(b.block.name));
    return scored.map((item) => item.block);
  }, [activeCategory, query]);

  const totalRows = Math.ceil(filtered.length / cols);
  const totalHeight = Math.max(0, totalRows * ROW_HEIGHT - (totalRows > 0 ? ROW_GAP : 0));
  const clampedStartRow = Math.min(startRow, Math.max(0, totalRows - 1));
  const visibleRowCount = Math.ceil(viewportH / ROW_HEIGHT) + OVERSCAN_ROWS * 2 + 1;
  const endRow = Math.min(totalRows, clampedStartRow + visibleRowCount);

  const visibleRows: Array<{ rowIndex: number; items: typeof filtered }> = [];
  for (let r = clampedStartRow; r < endRow; r++) {
    const startIdx = r * cols;
    visibleRows.push({
      rowIndex: r,
      items: filtered.slice(startIdx, startIdx + cols),
    });
  }

  const activeBlock = BLOCK_MAP.get(selectedBlockId);

  return (
    <div className="flex h-full w-full flex-col bg-[#162033] text-slate-100">
      {/* Header bar */}
      <div
        ref={headerRef}
        className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-slate-700/80 bg-[#1b273d] px-2.5 py-1.5 sm:px-3"
      >
        <div className="flex w-full min-w-0 items-center justify-between gap-1.5 sm:w-auto sm:flex-1 sm:gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand Blocks Panel' : 'Collapse Blocks Panel'}
              aria-expanded={!collapsed}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-1.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700 sm:px-2"
            >
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ease-out ${
                  collapsed ? 'rotate-180' : 'rotate-0'
                }`}
              />
              <span className="whitespace-nowrap">Blocks</span>
            </button>
            {activeBlock && (
              <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-slate-300">
                {activeThumb ? (
                  <img
                    src={activeThumb}
                    alt={activeBlock.name}
                    className="pixelated h-5 w-5 shrink-0"
                  />
                ) : (
                  <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-sm bg-slate-700/50" />
                )}
                <span className="truncate font-semibold text-white">{activeBlock.name}</span>
                <span className="hidden text-slate-500 lg:inline">·</span>
                <span className="hidden truncate font-mono text-[11px] text-sky-300 lg:inline">
                  {activeBlock.id}
                </span>
                {activeBlock.wallMountable && (
                  <span className="hidden shrink-0 text-[11px] text-amber-300 xl:inline">
                    · Click wall to attach
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {activeBlock && (activeBlock.rotatable || isAxisRotatableId(activeBlock.id)) && (
              <div className="hidden items-center gap-1 lg:flex">
                <button
                  type="button"
                  onClick={onToggleAutoFace}
                  title={
                    autoFace
                      ? 'Auto-Face ON: rotates with your camera view'
                      : 'Auto-Face OFF: click to follow camera view'
                  }
                  aria-label="Toggle Auto-Face"
                  className={`flex cursor-pointer items-center gap-1 rounded-lg border px-1.5 py-1 text-[10px] font-semibold whitespace-nowrap sm:px-2 sm:text-[11px] ${
                    autoFace
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Compass className="h-3 w-3" />
                  <span className="hidden sm:inline">Auto</span>
                </button>
                <button
                  type="button"
                  onClick={onRotateFacing}
                  title="Rotate facing direction manually (Shortcut: R)"
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-400/15 px-1.5 py-1 text-[10px] font-semibold text-amber-300 whitespace-nowrap hover:bg-amber-400/25 sm:px-2 sm:text-[11px]"
                >
                  <RotateCw className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span className="capitalize">{autoFace ? 'View' : facing}</span>
                </button>
              </div>
            )}
            {onPreviewBuild && (
              <button
                type="button"
                onClick={onPreviewBuild}
                title="Preview Build (First-Person Minecraft Mode)"
                aria-label="Preview Build"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md bg-emerald-500 text-slate-950 shadow-[0_2px_0_#065f46] transition-transform hover:bg-emerald-400 active:translate-y-0.5"
              >
                <Play className="h-3 w-3 translate-x-[0.5px] -rotate-12 fill-slate-950" />
              </button>
            )}
          </div>
        </div>

        <div className="flex w-full min-w-0 flex-nowrap items-center gap-2 sm:w-auto sm:shrink-0 sm:justify-end">
          <div className="flex shrink-0 items-center gap-2">
            <OreToggle
              label="Grid"
              checked={showGrid}
              onToggle={onToggleShowGrid}
              ariaLabel="Show grid lines"
              title={showGrid ? 'Grid: ON (click to hide grid lines)' : 'Grid: OFF (click to show grid lines)'}
            />
            <OreToggle
              label="FPS"
              checked={showFps}
              onToggle={onToggleShowFps}
              ariaLabel="Show FPS"
              title={showFps ? 'FPS: ON (click to hide)' : 'FPS: OFF (click to show)'}
            />
          </div>

          <div className="relative min-w-0 flex-1 sm:w-[140px] sm:flex-none lg:w-[190px]">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (collapsed && e.target.value.trim()) {
                  onToggleCollapse();
                }
              }}
              placeholder="Search blocks..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900/80 py-1 pr-7 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div
        aria-hidden={collapsed}
        className={`flex min-h-0 flex-1 flex-col overflow-hidden transition-[opacity,visibility] duration-200 ease-out ${
          collapsed ? 'invisible pointer-events-none opacity-0' : 'visible opacity-100'
        }`}
      >
        <div className="studio-scroll flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-800 bg-[#141d2e] px-2.5 py-1 sm:px-3">
          {BLOCK_CATEGORIES.map((cat) => {
            const active = cat === activeCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
          <span className="ml-auto pl-2 text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
            {filtered.length} blocks
          </span>
        </div>

        <div ref={scrollRef} className="studio-scroll min-h-0 flex-1 overflow-y-auto px-2.5 py-2">
          {filtered.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              No blocks match "{query}".
            </div>
          ) : (
            <div className="relative w-full" style={{ height: `${totalHeight}px`, contain: 'layout style paint' }}>
              {visibleRows.map(({ rowIndex, items }) => (
                <div
                  key={rowIndex}
                  className="absolute right-0 left-0 grid gap-1.5"
                  style={{
                    top: `${rowIndex * ROW_HEIGHT}px`,
                    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                    contain: 'layout style',
                  }}
                >
                  {items.map((block) => (
                    <BlockTile
                      key={block.id}
                      id={block.id}
                      name={block.name}
                      isSelected={block.id === selectedBlockId}
                      rev={texRev}
                      onSelect={onSelectBlock}
                    />
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
