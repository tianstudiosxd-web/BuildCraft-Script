import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Compass, RotateCw, Search, X } from 'lucide-react';
import {
  BLOCK_CATALOG,
  BLOCK_CATEGORIES,
  getBlockThumbnail,
  type BlockCategory,
  type BlockFacing,
} from '../lib/blocks';

interface BlockPaletteProps {
  selectedBlockId: string;
  facing: BlockFacing;
  autoFace: boolean;
  onToggleAutoFace: () => void;
  onRotateFacing: () => void;
  onSelectBlock: (blockId: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function BlockPalette({
  selectedBlockId,
  facing,
  autoFace,
  onToggleAutoFace,
  onRotateFacing,
  onSelectBlock,
  collapsed,
  onToggleCollapse,
}: BlockPaletteProps) {
  const [activeCategory, setActiveCategory] = useState<BlockCategory>('All');
  const [query, setQuery] = useState('');

  const thumbnails = useMemo(() => {
    const map = new Map<string, string>();
    for (const block of BLOCK_CATALOG) {
      map.set(block.id, getBlockThumbnail(block.id));
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BLOCK_CATALOG.filter((block) => {
      if (activeCategory !== 'All' && block.category !== activeCategory) return false;
      if (!q) return true;
      return (
        block.name.toLowerCase().includes(q) ||
        block.id.toLowerCase().includes(q) ||
        block.category.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, query]);

  const activeBlock = BLOCK_CATALOG.find((b) => b.id === selectedBlockId);

  return (
    <div className="flex h-full w-full flex-col bg-[#162033] text-slate-100">
      {/* Header bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 bg-[#1b273d] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand Blocks Panel' : 'Collapse Blocks Panel'}
            className="flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span className="whitespace-nowrap">Blocks</span>
          </button>
          {activeBlock && (
            <div className="hidden items-center gap-1.5 text-xs text-slate-300 sm:flex">
              <img
                src={thumbnails.get(activeBlock.id)}
                alt={activeBlock.name}
                className="pixelated h-5 w-5 shrink-0"
              />
              <span className="truncate font-semibold text-white">{activeBlock.name}</span>
              <span className="hidden text-slate-500 lg:inline">·</span>
              <span className="hidden font-mono text-[11px] text-sky-300 lg:inline">
                {activeBlock.id}
              </span>
              {activeBlock.wallMountable && (
                <span className="hidden text-[11px] text-amber-300 xl:inline">
                  · Click wall to attach
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
          {activeBlock?.rotatable && (
            <div className="flex items-center gap-1">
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

          <div className="relative w-full max-w-[190px]">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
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

      {!collapsed && (
        <>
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
                      <img
                        src={thumbnails.get(block.id)}
                        alt={block.name}
                        className="pixelated h-9 w-9 shrink-0 transition-transform duration-150 group-hover:scale-110"
                      />
                      <span className="w-full truncate text-[10px] leading-tight font-medium">
                        {block.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
