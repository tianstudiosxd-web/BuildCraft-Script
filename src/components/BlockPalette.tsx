import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Compass, RotateCw, Search, X } from 'lucide-react';
import {
  BLOCK_CATALOG,
  BLOCK_CATEGORIES,
  BLOCK_MAP,
  getBlockThumbnail,
  type BlockCategory,
  type BlockFacing,
} from '../lib/blocks';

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
}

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
}: BlockPaletteProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState<BlockCategory>('All');
  const [query, setQuery] = useState('');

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

  const [thumbnails, setThumbnails] = useState<Map<string, string>>(() => {
    const map = new Map<string, string>();
    const initial = Math.min(BLOCK_CATALOG.length, 16);
    for (let i = 0; i < initial; i++) {
      const b = BLOCK_CATALOG[i];
      map.set(b.id, getBlockThumbnail(b.id));
    }
    return map;
  });

  useEffect(() => {
    if (thumbnails.size >= BLOCK_CATALOG.length) return;
    let cancelled = false;
    let index = 16;
    let timerId = 0;

    const loadBatch = () => {
      if (cancelled) return;
      const next = new Map<string, string>();
      let added = 0;
      while (index < BLOCK_CATALOG.length && added < 20) {
        const id = BLOCK_CATALOG[index++].id;
        if (!thumbnails.has(id)) {
          next.set(id, getBlockThumbnail(id));
          added++;
        }
      }
      if (next.size > 0) {
        setThumbnails((prev) => {
          const merged = new Map(prev);
          next.forEach((v, k) => merged.set(k, v));
          return merged;
        });
      }
      if (index < BLOCK_CATALOG.length) {
        timerId = window.setTimeout(loadBatch, 16);
      }
    };

    timerId = window.setTimeout(loadBatch, 16);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const activeBlock = BLOCK_MAP.get(selectedBlockId);

  return (
    <div className="flex h-full w-full flex-col bg-[#162033] text-slate-100">
      {/* Header bar */}
      <div
        ref={headerRef}
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 bg-[#1b273d] px-2.5 py-2 sm:px-3"
      >
        <div className="flex w-full min-w-0 items-center justify-between gap-2 lg:w-auto lg:flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand Blocks Panel' : 'Collapse Blocks Panel'}
              aria-expanded={!collapsed}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ease-out ${
                  collapsed ? 'rotate-180' : 'rotate-0'
                }`}
              />
              <span className="whitespace-nowrap">Blocks</span>
            </button>
            {activeBlock && (
              <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-300">
                {thumbnails.has(activeBlock.id) ? (
                  <img
                    src={thumbnails.get(activeBlock.id)}
                    alt={activeBlock.name}
                    className="pixelated h-5 w-5 shrink-0"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 rounded-sm border border-white/10"
                    style={{ backgroundColor: activeBlock.accentColor }}
                  />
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

          {activeBlock?.rotatable && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onToggleAutoFace}
                title={
                  autoFace
                    ? 'Auto-Face ON: rotates with your camera view'
                    : 'Auto-Face OFF: click to follow camera view'
                }
                className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                  autoFace
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Compass className="h-3 w-3" />
                <span>Auto</span>
              </button>
              <button
                type="button"
                onClick={onRotateFacing}
                title="Rotate facing direction manually (Shortcut: R)"
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2 py-1 text-[11px] font-semibold text-amber-300 whitespace-nowrap hover:bg-amber-400/25"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span className="capitalize">{autoFace ? 'View' : facing}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex w-full min-w-0 flex-nowrap items-center gap-2 lg:w-auto lg:shrink-0 lg:justify-end">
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

          <div className="relative min-w-0 flex-1 lg:w-[190px] lg:flex-none">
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
        <div className="studio-scroll flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-800 bg-[#141d2e] px-3 py-1.5">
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

        <div className="studio-scroll min-h-0 flex-1 overflow-y-auto p-2.5">
          {filtered.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              No blocks match "{query}".
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-7 xl:grid-cols-9">
              {filtered.map((block) => {
                const isSelected = block.id === selectedBlockId;
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => onSelectBlock(block.id)}
                    title={`${block.name} (${block.id})`}
                    className={`group flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border p-1.5 text-center transition-colors ${
                      isSelected
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-slate-700/70 bg-slate-800/55 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
                    }`}
                  >
                    {thumbnails.has(block.id) ? (
                      <img
                        src={thumbnails.get(block.id)}
                        alt={block.name}
                        className="pixelated h-9 w-9 shrink-0 transition-transform duration-150 group-hover:scale-110"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="h-9 w-9 shrink-0 rounded-md border border-white/10"
                        style={{ backgroundColor: block.accentColor }}
                      />
                    )}
                    <span className="w-full truncate text-[10px] leading-tight font-medium">
                      {block.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
