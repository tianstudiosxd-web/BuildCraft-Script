import { useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Box,
  CheckSquare,
  ChevronDown,
  Combine,
  Eye,
  EyeOff,
  Gauge,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Minus,
  MousePointerClick,
  PanelTop,
  Plus,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
  Square,
  TextCursorInput,
  Trash2,
  Type,
  Unlock,
  X,
} from 'lucide-react';
import {
  type JsonUiAnchor,
  type JsonUiElement,
  type JsonUiElementType,
  TEXTURE_PRESETS,
  type JsonUiTexturePreset,
} from '../lib/jsonUiTypes';
import { TexturePresetThumb } from './JsonUiTextureVisual';

interface JsonUiInspectorProps {
  elements: JsonUiElement[];
  selectedIds: string[];
  onAddElement: (type: JsonUiElementType) => void;
  onSelectIds: (ids: string[]) => void;
  onUpdateElement: (id: string, patch: Partial<JsonUiElement>, commitHistory?: boolean) => void;
  onDeleteElement: (id: string) => void;
  onMoveLayer: (id: string, delta: number) => void;
  onMergeSelected: () => void;
  onResetCrop: (id: string) => void;
  onAlignSelected: (mode: 'left' | 'center_x' | 'right' | 'center_y') => void;
}

const ELEMENT_PALETTE: Array<{
  type: JsonUiElementType;
  label: string;
  icon: typeof Square;
}> = [
  { type: 'panel', label: 'Panel', icon: Square },
  { type: 'header', label: 'Header', icon: PanelTop },
  { type: 'label', label: 'Label', icon: Type },
  { type: 'button', label: 'Button', icon: MousePointerClick },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'item_slot', label: 'Item Slot', icon: LayoutGrid },
  { type: 'progress_bar', label: 'Progress', icon: Gauge },
  { type: 'input', label: 'Input', icon: TextCursorInput },
  { type: 'toggle', label: 'Toggle', icon: CheckSquare },
  { type: 'slider', label: 'Slider', icon: SlidersHorizontal },
  { type: 'dropdown', label: 'Dropdown', icon: ChevronDown },
  { type: 'scroll_panel', label: 'Scroll', icon: ScrollText },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'close_button', label: 'Close X', icon: X },
];

const ANCHORS: JsonUiAnchor[] = [
  'top_left',
  'top_middle',
  'top_right',
  'left_middle',
  'center',
  'right_middle',
  'bottom_left',
  'bottom_middle',
  'bottom_right',
];

const COLOR_SWATCHES = [
  '#ffffff',
  '#ffe399',
  '#8fe06a',
  '#68b6ff',
  '#ff9b9b',
  '#313233',
  '#252628',
  '#3c8527',
  '#2f69a8',
  '#a83232',
  '#b57718',
  '#48494a',
];

export function JsonUiInspector({
  elements,
  selectedIds,
  onAddElement,
  onSelectIds,
  onUpdateElement,
  onDeleteElement,
  onMoveLayer,
  onMergeSelected,
  onResetCrop,
  onAlignSelected,
}: JsonUiInspectorProps) {
  const [subTab, setSubTab] = useState<'props' | 'add' | 'layers'>('add');
  const [texFilter, setTexFilter] = useState<'all' | 'ore' | 'classic' | 'icon'>('all');

  const selected = selectedIds.length === 1 ? elements.find((e) => e.id === selectedIds[0]) ?? null : null;
  const sortedLayers = [...elements].sort((a, b) => b.layer - a.layer);

  const activeTab =
    subTab === 'props' && !selected && selectedIds.length === 0 ? 'add' : subTab;

  const filteredTextures =
    texFilter === 'all' ? TEXTURE_PRESETS : TEXTURE_PRESETS.filter((t) => t.category === texFilter);

  const handleSelectTexture = (el: JsonUiElement, preset: JsonUiTexturePreset) => {
    const meta = TEXTURE_PRESETS.find((t) => t.id === preset);
    if (!meta) return;
    onUpdateElement(
      el.id,
      {
        texturePreset: preset,
        texturePath: meta.defaultPath || el.texturePath,
        ...(meta.category === 'ore' || meta.category === 'classic'
          ? { bgColor: meta.bgColor }
          : {}),
      },
      true,
    );
  };

  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-[#2b2c2e] text-white select-none">
      {/* Sub-navigation Tabs */}
      <div className="grid shrink-0 grid-cols-3 gap-1 border-b-[3px] border-[#1e1e1f] bg-[#252628] p-1.5">
        <button
          type="button"
          onClick={() => setSubTab('add')}
          className={`flex cursor-pointer items-center justify-center gap-1 py-1.5 font-mc-ui text-[10px] ${
            activeTab === 'add' ? 'ore-tab-active' : 'ore-tab'
          }`}
        >
          <Plus className="h-3 w-3" />
          Add
        </button>
        <button
          type="button"
          onClick={() => setSubTab('props')}
          className={`flex cursor-pointer items-center justify-center gap-1 py-1.5 font-mc-ui text-[10px] ${
            activeTab === 'props' ? 'ore-tab-active' : 'ore-tab'
          }`}
        >
          <SlidersHorizontal className="h-3 w-3" />
          Props
        </button>
        <button
          type="button"
          onClick={() => setSubTab('layers')}
          className={`flex cursor-pointer items-center justify-center gap-1 py-1.5 font-mc-ui text-[10px] ${
            activeTab === 'layers' ? 'ore-tab-active' : 'ore-tab'
          }`}
        >
          <Box className="h-3 w-3" />
          Layers
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="ore-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-2.5">
        {activeTab === 'add' && (
          <div className="flex flex-col gap-3">
            <div>
              <p className="font-mc-ten mb-2 text-sm tracking-wide text-[#e4e6eb]">
                UI Elements
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {ELEMENT_PALETTE.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => {
                        onAddElement(item.type);
                        setSubTab('props');
                      }}
                      className="ore-btn-stone flex cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-xs"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[#8fe06a]" />
                      <span className="truncate font-medium">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedIds.length >= 2 && (
              <div className="ore-inset space-y-2 p-2.5">
                <p className="font-mc-ui text-[10px] text-[#6aa8eb]">
                  {selectedIds.length} Elements Selected
                </p>
                <button
                  type="button"
                  onClick={onMergeSelected}
                  className="ore-btn-blue flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 font-mc-ui text-[10px]"
                >
                  <Combine className="h-3.5 w-3.5" />
                  Merge into Panel
                </button>
              </div>
            )}

            <div className="ore-inset space-y-1.5 p-2.5 text-[11px] leading-snug text-[#cbd5e1]">
              <p className="font-mc-ui text-[10px] text-[#ffd24d]">Quick Guide</p>
              <p>• Shift+Click or drag box to multi-select &amp; Merge.</p>
              <p>• Use Crop (C) to trim element bounds &amp; UV rect.</p>
              <p>• Use Cut (K) to split any element into 2 parts.</p>
              <p>• Open Code tab to edit JSON UI &amp; Script API Form.</p>
            </div>
          </div>
        )}

        {activeTab === 'layers' && (
          <div className="flex flex-col gap-1.5">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mc-ten text-sm tracking-wide text-[#e4e6eb]">
                Hierarchy ({elements.length})
              </span>
              {selectedIds.length >= 2 && (
                <button
                  type="button"
                  onClick={onMergeSelected}
                  className="ore-btn-blue flex cursor-pointer items-center gap-1 px-2 py-1 font-mc-ui text-[9px]"
                >
                  <Combine className="h-3 w-3" />
                  Merge
                </button>
              )}
            </div>

            {sortedLayers.length === 0 ? (
              <div className="ore-inset p-4 text-center text-xs text-[#9ea4ab]">
                No UI elements yet. Open Add to place your first element.
              </div>
            ) : (
              sortedLayers.map((el) => {
                const isSel = selectedIds.includes(el.id);
                return (
                  <div
                    key={el.id}
                    onClick={(e) => {
                      if (e.shiftKey) {
                        onSelectIds(
                          isSel
                            ? selectedIds.filter((id) => id !== el.id)
                            : [...selectedIds, el.id],
                        );
                      } else {
                        onSelectIds([el.id]);
                      }
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 px-2 py-1.5 text-xs ${
                      isSel ? 'ore-tab-active' : 'ore-card-flat hover:bg-[#414346]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold leading-tight text-white">{el.name}</p>
                      <p className="font-mono text-[9px] text-[#cbd5e1] tabular-nums">
                        {el.type} · L{el.layer}
                      </p>
                    </div>
                    <div
                      className="flex shrink-0 items-center gap-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title="Move Layer Up"
                        onClick={() => onMoveLayer(el.id, 1)}
                        className="p-1 text-[#d0d1d4] hover:text-white"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Move Layer Down"
                        onClick={() => onMoveLayer(el.id, -1)}
                        className="p-1 text-[#d0d1d4] hover:text-white"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title={el.visible ? 'Hide' : 'Show'}
                        onClick={() => onUpdateElement(el.id, { visible: !el.visible }, true)}
                        className="p-1 text-[#d0d1d4] hover:text-white"
                      >
                        {el.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-[#f87171]" />}
                      </button>
                      <button
                        type="button"
                        title={el.locked ? 'Unlock' : 'Lock'}
                        onClick={() => onUpdateElement(el.id, { locked: !el.locked }, true)}
                        className="p-1 text-[#d0d1d4] hover:text-white"
                      >
                        {el.locked ? <Lock className="h-3 w-3 text-[#ffd24d]" /> : <Unlock className="h-3 w-3" />}
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => onDeleteElement(el.id)}
                        className="p-1 text-[#fca5a5] hover:text-[#ef4444]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'props' && (
          <>
            {selectedIds.length >= 2 ? (
              <div className="space-y-3">
                <div className="ore-inset space-y-2 p-2.5">
                  <p className="font-mc-ten text-sm text-white">
                    {selectedIds.length} Elements Selected
                  </p>
                  <button
                    type="button"
                    onClick={onMergeSelected}
                    className="ore-btn-blue flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 font-mc-ui text-[10px]"
                  >
                    <Combine className="h-3.5 w-3.5" />
                    Merge into Panel
                  </button>
                </div>
                <div className="ore-inset space-y-2 p-2.5">
                  <p className="font-mc-ui text-[10px] text-[#cbd5e1]">Align Selection</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAlignSelected('left')}
                      className="ore-btn-stone flex cursor-pointer items-center justify-center gap-1 py-1.5 text-[11px]"
                    >
                      <AlignLeft className="h-3 w-3" /> Left
                    </button>
                    <button
                      type="button"
                      onClick={() => onAlignSelected('right')}
                      className="ore-btn-stone flex cursor-pointer items-center justify-center gap-1 py-1.5 text-[11px]"
                    >
                      <AlignRight className="h-3 w-3" /> Right
                    </button>
                    <button
                      type="button"
                      onClick={() => onAlignSelected('center_x')}
                      className="ore-btn-stone flex cursor-pointer items-center justify-center gap-1 py-1.5 text-[11px]"
                    >
                      <AlignCenterHorizontal className="h-3 w-3" /> Center X
                    </button>
                    <button
                      type="button"
                      onClick={() => onAlignSelected('center_y')}
                      className="ore-btn-stone flex cursor-pointer items-center justify-center gap-1 py-1.5 text-[11px]"
                    >
                      Center Y
                    </button>
                  </div>
                </div>
              </div>
            ) : !selected ? (
              <div className="ore-inset p-4 text-center text-xs text-[#9ea4ab]">
                Select an element on the canvas or in Layers to edit its properties.
              </div>
            ) : (
              <div className="flex flex-col gap-3 text-xs">
                {/* Identity */}
                <div className="ore-inset space-y-2 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mc-ui text-[10px] text-[#8fe06a]">{selected.type}</span>
                    <button
                      type="button"
                      onClick={() => onDeleteElement(selected.id)}
                      className="ore-btn-red flex cursor-pointer items-center gap-1 px-2 py-0.5 font-mc-ui text-[9px]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[10px] text-[#cbd5e1]">Control Name (JSON Key)</span>
                    <input
                      type="text"
                      value={selected.name}
                      onChange={(e) => onUpdateElement(selected.id, { name: e.target.value }, false)}
                      onBlur={() => onUpdateElement(selected.id, { name: selected.name }, true)}
                      className="ore-input w-full px-2 py-1 font-mono text-xs"
                    />
                  </label>
                </div>

                {/* Transform */}
                <div className="ore-inset space-y-2 p-2.5">
                  <p className="font-mc-ui text-[10px] text-[#ffd24d]">Transform</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">X</span>
                      <input
                        type="number"
                        value={Math.round(selected.x)}
                        onChange={(e) => onUpdateElement(selected.id, { x: Number(e.target.value) }, true)}
                        className="ore-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Y</span>
                      <input
                        type="number"
                        value={Math.round(selected.y)}
                        onChange={(e) => onUpdateElement(selected.id, { y: Number(e.target.value) }, true)}
                        className="ore-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Width</span>
                      <input
                        type="number"
                        min={4}
                        value={Math.round(selected.width)}
                        onChange={(e) =>
                          onUpdateElement(selected.id, { width: Math.max(4, Number(e.target.value)) }, true)
                        }
                        className="ore-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Height</span>
                      <input
                        type="number"
                        min={2}
                        value={Math.round(selected.height)}
                        onChange={(e) =>
                          onUpdateElement(selected.id, { height: Math.max(2, Number(e.target.value)) }, true)
                        }
                        className="ore-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Layer (Z)</span>
                      <input
                        type="number"
                        value={selected.layer}
                        onChange={(e) => onUpdateElement(selected.id, { layer: Number(e.target.value) }, true)}
                        className="ore-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Alpha ({Math.round(selected.alpha * 100)}%)</span>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={selected.alpha}
                        onChange={(e) => onUpdateElement(selected.id, { alpha: Number(e.target.value) }, false)}
                        className="mt-1.5 w-full accent-[#63c241]"
                      />
                    </label>
                  </div>

                  <label className="block space-y-0.5">
                    <span className="text-[10px] text-[#adb3ba]">Anchor</span>
                    <select
                      value={selected.anchor}
                      onChange={(e) =>
                        onUpdateElement(selected.id, { anchor: e.target.value as JsonUiAnchor }, true)
                      }
                      className="ore-select w-full px-2 py-1 text-xs"
                    >
                      {ANCHORS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Text & Typography */}
                {selected.type !== 'panel' &&
                  selected.type !== 'divider' &&
                  selected.type !== 'image' &&
                  selected.type !== 'scroll_panel' && (
                    <div className="ore-inset space-y-2 p-2.5">
                      <p className="font-mc-ui text-[10px] text-[#68b6ff]">Text</p>
                      <input
                        type="text"
                        value={selected.text}
                        onChange={(e) => onUpdateElement(selected.id, { text: e.target.value }, false)}
                        className="ore-input w-full px-2 py-1 text-xs"
                        placeholder="Display text..."
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-[#adb3ba]">Font Scale</span>
                          <input
                            type="number"
                            step={0.1}
                            min={0.5}
                            max={3}
                            value={selected.fontScale}
                            onChange={(e) =>
                              onUpdateElement(selected.id, { fontScale: Number(e.target.value) || 1 }, true)
                            }
                            className="ore-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-[#adb3ba]">Align</span>
                          <select
                            value={selected.textAlign}
                            onChange={(e) =>
                              onUpdateElement(
                                selected.id,
                                { textAlign: e.target.value as 'left' | 'center' | 'right' },
                                true,
                              )
                            }
                            className="ore-select w-full px-2 py-1 text-xs"
                          >
                            <option value="left">left</option>
                            <option value="center">center</option>
                            <option value="right">right</option>
                          </select>
                        </label>
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#e4e6eb]">
                        <input
                          type="checkbox"
                          checked={selected.shadow}
                          onChange={(e) => onUpdateElement(selected.id, { shadow: e.target.checked }, true)}
                          className="accent-[#63c241]"
                        />
                        Text Drop Shadow
                      </label>
                    </div>
                  )}

                {/* Colors */}
                <div className="ore-inset space-y-2 p-2.5">
                  <p className="font-mc-ui text-[10px] text-[#e4e6eb]">Colors</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center justify-between gap-1 text-[10px] text-[#cbd5e1]">
                      <span>Text</span>
                      <input
                        type="color"
                        value={selected.textColor.startsWith('#') ? selected.textColor : '#ffffff'}
                        onChange={(e) => onUpdateElement(selected.id, { textColor: e.target.value }, true)}
                        className="h-6 w-10 cursor-pointer border border-[#141516] bg-transparent p-0"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-1 text-[10px] text-[#cbd5e1]">
                      <span>Fill</span>
                      <input
                        type="color"
                        value={selected.bgColor.startsWith('#') ? selected.bgColor : '#313233'}
                        onChange={(e) => onUpdateElement(selected.id, { bgColor: e.target.value }, true)}
                        className="h-6 w-10 cursor-pointer border border-[#141516] bg-transparent p-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        title={`Set fill ${c}`}
                        onClick={() => onUpdateElement(selected.id, { bgColor: c }, true)}
                        className="h-4 w-4 cursor-pointer border border-[#141516]"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                {/* Texture & UV / Crop */}
                <div className="ore-inset space-y-2 p-2.5">
                  <div className="flex items-center justify-between">
                    <p className="font-mc-ui text-[10px] text-[#8fe06a]">Texture &amp; UV</p>
                    <button
                      type="button"
                      title="Reset UV Crop"
                      onClick={() => onResetCrop(selected.id)}
                      className="flex cursor-pointer items-center gap-0.5 text-[9px] text-[#f2b749] hover:underline"
                    >
                      <RotateCcw className="h-2.5 w-2.5" /> Reset Crop
                    </button>
                  </div>
                  <div className="flex gap-1">
                    {(['all', 'ore', 'classic', 'icon'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setTexFilter(f)}
                        className={`flex-1 cursor-pointer py-0.5 font-mc-ui text-[9px] ${
                          texFilter === f ? 'ore-tab-active' : 'ore-tab'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <div className="ore-scroll grid max-h-48 grid-cols-4 gap-1 overflow-y-auto p-0.5">
                    {filteredTextures.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        title={t.label}
                        onClick={() => handleSelectTexture(selected, t.id)}
                        className={`flex h-10 min-w-0 cursor-pointer items-center justify-center p-1 ${
                          selected.texturePreset === t.id
                            ? 'border-2 border-[#63c241] bg-[#1d2b19]'
                            : 'border border-[#1e1e1f] bg-[#1b1c1e] hover:border-[#68b6ff]'
                        }`}
                      >
                        <TexturePresetThumb preset={t.id} className="h-full w-full" />
                      </button>
                    ))}
                  </div>
                  <label className="block space-y-0.5">
                    <span className="text-[10px] text-[#adb3ba]">Texture Path</span>
                    <input
                      type="text"
                      value={selected.texturePath}
                      onChange={(e) => onUpdateElement(selected.id, { texturePath: e.target.value }, false)}
                      placeholder="textures/ui/..."
                      className="ore-input w-full px-2 py-1 font-mono text-[10px]"
                    />
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="space-y-0.5">
                      <span className="text-[9px] text-[#adb3ba]">UV U</span>
                      <input
                        type="number"
                        value={selected.uv[0]}
                        onChange={(e) =>
                          onUpdateElement(
                            selected.id,
                            { uv: [Number(e.target.value) || 0, selected.uv[1]] },
                            true,
                          )
                        }
                        className="ore-input w-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[9px] text-[#adb3ba]">UV V</span>
                      <input
                        type="number"
                        value={selected.uv[1]}
                        onChange={(e) =>
                          onUpdateElement(
                            selected.id,
                            { uv: [selected.uv[0], Number(e.target.value) || 0] },
                            true,
                          )
                        }
                        className="ore-input w-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[9px] text-[#adb3ba]">9-Slice</span>
                      <input
                        type="number"
                        min={0}
                        value={selected.nineslice}
                        onChange={(e) =>
                          onUpdateElement(selected.id, { nineslice: Math.max(0, Number(e.target.value) || 0) }, true)
                        }
                        className="ore-input w-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                      />
                    </label>
                  </div>
                </div>

                {/* Specific Control Properties */}
                {selected.type === 'item_slot' && (
                  <div className="ore-inset space-y-1.5 p-2.5">
                    <p className="font-mc-ui text-[10px] text-[#ffd24d]">Stack Count</p>
                    <input
                      type="number"
                      min={1}
                      max={64}
                      value={selected.slotCount ?? 1}
                      onChange={(e) =>
                        onUpdateElement(
                          selected.id,
                          { slotCount: Math.max(1, Math.min(64, Number(e.target.value) || 1)) },
                          true,
                        )
                      }
                      className="ore-input w-full px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  </div>
                )}

                {selected.type === 'progress_bar' && (
                  <div className="ore-inset space-y-1.5 p-2.5">
                    <p className="font-mc-ui text-[10px] text-[#8fe06a]">
                      Progress ({selected.progressValue ?? 68}%)
                    </p>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={selected.progressValue ?? 68}
                      onChange={(e) =>
                        onUpdateElement(selected.id, { progressValue: Number(e.target.value) }, false)
                      }
                      className="w-full accent-[#63c241]"
                    />
                  </div>
                )}

                {(selected.type === 'button' || selected.type === 'close_button') && (
                  <div className="ore-inset space-y-1.5 p-2.5">
                    <p className="font-mc-ui text-[10px] text-[#ffd24d]">Button Action</p>
                    <input
                      type="text"
                      value={selected.buttonActionId}
                      onChange={(e) => onUpdateElement(selected.id, { buttonActionId: e.target.value }, false)}
                      placeholder="button.form_button_click"
                      className="ore-input w-full px-2 py-1 font-mono text-[10px]"
                    />
                  </div>
                )}

                {selected.type === 'input' && (
                  <div className="ore-inset space-y-1.5 p-2.5">
                    <p className="font-mc-ui text-[10px] text-[#ffd24d]">Placeholder</p>
                    <input
                      type="text"
                      value={selected.placeholder}
                      onChange={(e) => onUpdateElement(selected.id, { placeholder: e.target.value }, false)}
                      className="ore-input w-full px-2 py-1 text-xs"
                    />
                  </div>
                )}

                {selected.type === 'toggle' && (
                  <div className="ore-inset p-2.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={selected.toggleDefault}
                        onChange={(e) =>
                          onUpdateElement(selected.id, { toggleDefault: e.target.checked }, true)
                        }
                        className="accent-[#63c241]"
                      />
                      Default ON
                    </label>
                  </div>
                )}

                {selected.type === 'slider' && (
                  <div className="ore-inset grid grid-cols-2 gap-1.5 p-2.5">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Min</span>
                      <input
                        type="number"
                        value={selected.sliderMin}
                        onChange={(e) =>
                          onUpdateElement(selected.id, { sliderMin: Number(e.target.value) }, true)
                        }
                        className="ore-input w-full px-1.5 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Max</span>
                      <input
                        type="number"
                        value={selected.sliderMax}
                        onChange={(e) =>
                          onUpdateElement(selected.id, { sliderMax: Number(e.target.value) }, true)
                        }
                        className="ore-input w-full px-1.5 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Step</span>
                      <input
                        type="number"
                        min={1}
                        value={selected.sliderStep}
                        onChange={(e) =>
                          onUpdateElement(selected.id, { sliderStep: Math.max(1, Number(e.target.value)) }, true)
                        }
                        className="ore-input w-full px-1.5 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#adb3ba]">Default</span>
                      <input
                        type="number"
                        value={selected.sliderDefault}
                        onChange={(e) =>
                          onUpdateElement(selected.id, { sliderDefault: Number(e.target.value) }, true)
                        }
                        className="ore-input w-full px-1.5 py-1 font-mono text-xs tabular-nums"
                      />
                    </label>
                  </div>
                )}

                {selected.type === 'dropdown' && (
                  <div className="ore-inset space-y-1.5 p-2.5">
                    <p className="font-mc-ui text-[10px] text-[#ffd24d]">Options (1 per line)</p>
                    <textarea
                      rows={3}
                      value={selected.dropdownOptions.join('\n')}
                      onChange={(e) =>
                        onUpdateElement(
                          selected.id,
                          {
                            dropdownOptions: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                          false,
                        )
                      }
                      className="ore-input w-full px-2 py-1 text-xs"
                    />
                  </div>
                )}

                {/* Binding */}
                <div className="ore-inset space-y-1.5 p-2.5">
                  <p className="font-mc-ui text-[10px] text-[#cbd5e1]">Bedrock Binding</p>
                  <input
                    type="text"
                    value={selected.bindingName}
                    onChange={(e) => onUpdateElement(selected.id, { bindingName: e.target.value }, false)}
                    placeholder="#title_text"
                    className="ore-input w-full px-2 py-1 font-mono text-[10px]"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
