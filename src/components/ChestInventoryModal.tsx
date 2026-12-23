import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  CREATIVE_ITEMS,
  CREATIVE_ITEMS_BY_CATEGORY,
  CREATIVE_TABS,
  getCreativeItemById,
  type CreativeCategoryId,
  type CreativeItem,
} from '../lib/mcCreativeCatalog';
import { getBlockThumbnail, subscribeThumbReady } from '../lib/blocks';
import { subscribeRealTextureUpdates } from '../lib/mcRealTextures';
import { toBedrockItemShortId } from '../lib/bedrockIds';
import {
  resolveCreativeIcon,
  subscribeCreativeIconUpdates,
} from '../lib/creativeBlockIcon';
import type { ChestSlotItem } from '../lib/projects';
import {
  areEnchantmentsEqual,
  getEnchantmentBookMeta,
  type ItemEnchantment,
} from '../lib/enchantments';

interface ChestInventoryModalProps {
  open: boolean;
  chestTitle: string;
  chestKind: 'normal' | 'trapped' | 'copper' | 'ender';
  slotCount: 27 | 54;
  items: (ChestSlotItem | null)[];
  medievalLootActive?: boolean;
  onMedievalLootChange?: (active: boolean) => void;
  onChangeItems: (nextItems: (ChestSlotItem | null)[]) => void;
  onClose: () => void;
}

const MC_UI = '/textures/mc-chest-ui';
const COLS = 9;
const CREATIVE_VISIBLE_ROWS = 5;
const PIXEL_STYLE = { imageRendering: 'pixelated' as const };
const FALLBACK_ICON = 'https://assets.mcasset.cloud/26.4/assets/minecraft/textures/block/stone.png';

interface HeldItem {
  id: string;
  itemId?: string;
  name: string;
  icon: string;
  iconCode: string;
  count: number;
  maxStack: number;
  tint?: string;
  enchantments?: ItemEnchantment[];
  enchanted?: boolean;
  subtitle?: string;
  isCurse?: boolean;
  isTreasure?: boolean;
  shortTag?: string;
}

interface TooltipInfo {
  name: string;
  id: string;
  count?: number;
  maxStack: number;
  enchanted?: boolean;
  subtitle?: string;
  isCurse?: boolean;
}

function getTabSprite(row: 'top' | 'bottom', slotIndex: number, active: boolean, totalInRow: number): string {
  const pos = slotIndex === 0 ? '1' : slotIndex === totalInRow - 1 ? '7' : '2';
  const state = active ? 'selected' : 'unselected';
  return `${MC_UI}/tab_${row}_${state}_${pos}.png`;
}

function normalizeItems(items: (ChestSlotItem | null)[], slotCount: 27 | 54): (ChestSlotItem | null)[] {
  const out = new Array<ChestSlotItem | null>(slotCount).fill(null);
  if (!Array.isArray(items)) return out;
  for (let i = 0; i < slotCount; i++) {
    const raw = items[i];
    if (!raw || typeof raw.id !== 'string') {
      out[i] = null;
      continue;
    }
    const cleanId = raw.id.replace(/^minecraft:/, '');
    const meta = getCreativeItemById(cleanId);
    const bedrockId = meta?.id ?? toBedrockItemShortId(cleanId);
    const normalizedEnch = Array.isArray(raw.enchantments) ? raw.enchantments : undefined;
    const fixedIcon =
      meta?.iconUrl && (!raw.icon || raw.icon.includes('spyglass_model'))
        ? meta.iconUrl
        : raw.icon;
    const baseItem =
      bedrockId === raw.id && fixedIcon === raw.icon
        ? raw
        : { ...raw, id: bedrockId, icon: fixedIcon };
    out[i] = normalizedEnch === raw.enchantments ? baseItem : { ...baseItem, enchantments: normalizedEnch };
  }
  return out;
}

function ItemSprite({
  id,
  iconCode,
  src,
  alt,
  tint,
  enchanted,
  shortTag,
  isCurse,
  isTreasure,
  className,
}: {
  id?: string;
  iconCode?: string;
  src: string;
  alt: string;
  tint?: string;
  enchanted?: boolean;
  shortTag?: string;
  isCurse?: boolean;
  isTreasure?: boolean;
  className?: string;
}) {
  const iconState = id
    ? resolveCreativeIcon({
        id,
        iconCode: iconCode ?? '',
        iconUrl: src,
        tint,
      })
    : { kind: 'sprite' as const };

  if (iconState.kind === 'block3d') {
    return (
      <span className={`relative inline-flex items-center justify-center ${className ?? 'h-8 w-8'}`}>
        <img
          src={iconState.src}
          alt={alt}
          draggable={false}
          style={PIXEL_STYLE}
          className="h-full w-full object-contain select-none"
        />
      </span>
    );
  }

  if (iconState.kind === 'loading') {
    return (
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center justify-center ${className ?? 'h-8 w-8'}`}
      />
    );
  }

  return (
    <span className={`relative inline-flex items-center justify-center ${className ?? 'h-8 w-8'}`}>
      <img
        src={src || FALLBACK_ICON}
        alt={alt}
        draggable={false}
        loading="lazy"
        style={{
          ...PIXEL_STYLE,
          filter: tint ? 'brightness(1.06) saturate(1.12)' : undefined,
        }}
        className="h-full w-full object-contain select-none"
        onError={(e) => {
          const el = e.currentTarget;
          if (el.src !== FALLBACK_ICON) el.src = FALLBACK_ICON;
        }}
      />
      {tint && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply"
          style={{ backgroundColor: tint }}
        />
      )}
      {enchanted && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[2px] bg-[linear-gradient(125deg,rgba(192,132,252,0)_15%,rgba(192,132,252,0.45)_45%,rgba(232,121,249,0.55)_55%,rgba(129,140,248,0)_85%)] mix-blend-screen"
        />
      )}
      {shortTag && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-[1px] left-[1px] rounded-[2px] bg-black/75 px-[2px] font-mono text-[7px] leading-[1.15] font-bold tracking-tight ${
            isCurse ? 'text-[#ff7b7b]' : isTreasure ? 'text-[#fde047]' : 'text-[#f5f3ff]'
          }`}
        >
          {shortTag}
        </span>
      )}
    </span>
  );
}

export function ChestInventoryModal({
  open,
  chestTitle,
  chestKind,
  slotCount,
  items,
  medievalLootActive,
  onMedievalLootChange,
  onChangeItems,
  onClose,
}: ChestInventoryModalProps) {
  const [activeTab, setActiveTab] = useState<CreativeCategoryId>('building');
  const [searchQuery, setSearchQuery] = useState('');
  const [scrollRow, setScrollRow] = useState(0);
  const [held, setHeld] = useState<HeldItem | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredTip, setHoveredTip] = useState<TooltipInfo | null>(null);
  const [selectedChestSlot, setSelectedChestSlot] = useState<number | null>(null);
  const [, setRenderRev] = useState(0);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const mq = window.matchMedia?.('(pointer: coarse), (hover: none)');
    return Boolean(mq?.matches || navigator.maxTouchPoints > 0);
  });
  const [touchStackMode, setTouchStackMode] = useState<'1' | '64'>('1');
  const [localMedievalLootOn, setLocalMedievalLootOn] = useState(false);
  const medievalLootOn = medievalLootActive ?? localMedievalLootOn;
  const setMedievalLootState = (active: boolean) => {
    setLocalMedievalLootOn(active);
    onMedievalLootChange?.(active);
  };
  const [panelLayout, setPanelLayout] = useState<{ scale: number; width: number; height: number }>({
    scale: 1,
    width: 782,
    height: 396,
  });
  const trackRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const draggingThumbRef = useRef(false);
  const lastDestroyHeldAtRef = useRef<number>(0);
  const lastChestSlotClickRef = useRef<{ idx: number; time: number } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse), (hover: none)');
    const update = () => setIsTouchDevice(Boolean(mq.matches || navigator.maxTouchPoints > 0));
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  const isTouchSingleMode = isTouchDevice && touchStackMode === '1';

  // Re-render when 3D WebGL block thumbnails or real textures finish loading
  useEffect(() => {
    if (!open) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const bump = () => {
      if (timer !== null) return;
      timer = setTimeout(() => {
        timer = null;
        setRenderRev((r) => r + 1);
      }, 80);
    };
    const unsubTex = subscribeRealTextureUpdates(bump);
    const unsubThumb = subscribeThumbReady(bump);
    const unsubCreative = subscribeCreativeIconUpdates(bump);
    return () => {
      if (timer !== null) clearTimeout(timer);
      unsubTex();
      unsubThumb();
      unsubCreative();
    };
  }, [open]);

  const normalized = useMemo(() => normalizeItems(items, slotCount), [items, slotCount]);
  const occupiedCount = useMemo(() => normalized.filter(Boolean).length, [normalized]);

  const filteredItems = useMemo<CreativeItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (activeTab === 'search' || q.length > 0) {
      if (!q) return CREATIVE_ITEMS;
      return CREATIVE_ITEMS.filter(
        (it) =>
          it.name.toLowerCase().includes(q) ||
          it.id.toLowerCase().includes(q) ||
          (it.itemId ? it.itemId.toLowerCase().includes(q) : false) ||
          (it.subtitle ? it.subtitle.toLowerCase().includes(q) : false) ||
          (it.enchantments
            ? it.enchantments.some((en) => en.id.toLowerCase().includes(q))
            : false),
      );
    }
    return CREATIVE_ITEMS_BY_CATEGORY[activeTab];
  }, [activeTab, searchQuery]);

  const totalRows = Math.max(CREATIVE_VISIBLE_ROWS, Math.ceil(filteredItems.length / COLS));
  const maxScrollRow = Math.max(0, totalRows - CREATIVE_VISIBLE_ROWS);

  useEffect(() => {
    setScrollRow(0);
  }, [activeTab, searchQuery]);

  useEffect(() => {
    if (!open) {
      setHeld(null);
      setHoveredTip(null);
      setSelectedChestSlot(null);
      setLocalMedievalLootOn(false);
      lastChestSlotClickRef.current = null;
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (held) setHeld(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, held, onClose]);

  useEffect(() => {
    if (!open) return;
    const onMove = (e: MouseEvent) => {
      setCursorPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [open]);

  const visibleSlice = useMemo(() => {
    const start = scrollRow * COLS;
    return filteredItems.slice(start, start + CREATIVE_VISIBLE_ROWS * COLS);
  }, [filteredItems, scrollRow]);

  useEffect(() => {
    if (!open) return;
    const updateScale = () => {
      const el = contentRef.current;
      const natW = el ? el.offsetWidth : 782;
      const natH = el ? el.offsetHeight : 396;
      if (natW <= 0 || natH <= 0) return;
      const padX = window.innerWidth < 640 ? 12 : 32;
      const padY = window.innerWidth < 640 ? 12 : 32;
      const availW = Math.max(120, window.innerWidth - padX);
      const availH = Math.max(120, window.innerHeight - padY);
      const scale = Math.min(1, availW / natW, availH / natH);
      setPanelLayout((prev) =>
        Math.abs(prev.scale - scale) < 0.002 &&
        prev.width === natW &&
        prev.height === natH
          ? prev
          : { scale, width: natW, height: natH },
      );
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (contentRef.current) ro.observe(contentRef.current);
    window.addEventListener('resize', updateScale, { passive: true });
    window.addEventListener('orientationchange', updateScale, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
      window.removeEventListener('orientationchange', updateScale);
    };
  }, [open, slotCount, isTouchDevice]);

  const updateScrollFromClientY = useCallback(
    (clientY: number) => {
      const track = trackRef.current;
      if (!track || maxScrollRow === 0) return;
      const rect = track.getBoundingClientRect();
      // Scale thumb height to match transformed container so dragging stays accurate on Android
      const thumbH = track.offsetHeight > 0 ? rect.height * (30 / track.offsetHeight) : 30;
      const usable = Math.max(1, rect.height - thumbH);
      const ratio = Math.max(0, Math.min(1, (clientY - rect.top - thumbH / 2) / usable));
      setScrollRow(Math.round(ratio * maxScrollRow));
    },
    [maxScrollRow],
  );

  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      if (!draggingThumbRef.current) return;
      updateScrollFromClientY(e.clientY);
    };
    const onWinUp = () => {
      draggingThumbRef.current = false;
    };
    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinUp);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinUp);
    };
  }, [updateScrollFromClientY]);

  const quickInsertToChest = useCallback(
    (item: CreativeItem, count = item.maxStack) => {
      const storeId = item.itemId ?? item.id;
      const next = [...normalized];
      let remaining = count;
      // First merge into matching partial stacks
      for (let i = 0; i < next.length && remaining > 0; i++) {
        const slot = next[i];
        if (
          slot &&
          slot.id === storeId &&
          areEnchantmentsEqual(slot.enchantments, item.enchantments) &&
          slot.count < item.maxStack
        ) {
          const add = Math.min(remaining, item.maxStack - slot.count);
          next[i] = { ...slot, count: slot.count + add };
          remaining -= add;
        }
      }
      // Then place into first empty slot
      for (let i = 0; i < next.length && remaining > 0; i++) {
        if (!next[i]) {
          const add = Math.min(remaining, item.maxStack);
          next[i] = {
            id: storeId,
            name: item.name,
            icon: item.iconUrl,
            count: add,
            ...(item.enchantments?.length ? { enchantments: item.enchantments } : {}),
          };
          remaining -= add;
        }
      }
      onChangeItems(next);
    },
    [normalized, onChangeItems],
  );

  const handleCreativeItemClick = (e: ReactMouseEvent, item: CreativeItem) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.shiftKey) {
      quickInsertToChest(item, item.maxStack);
      return;
    }
    const single = e.button === 2 || isTouchSingleMode;
    const storeId = item.itemId ?? item.id;
    if (
      held &&
      (held.itemId ?? held.id) === storeId &&
      areEnchantmentsEqual(held.enchantments, item.enchantments)
    ) {
      const add = single ? 1 : item.maxStack;
      setHeld({
        ...held,
        count: Math.min(item.maxStack, held.count + add),
      });
      return;
    }
    setCursorPos({ x: e.clientX, y: e.clientY });
    setHeld({
      id: item.id,
      itemId: storeId,
      name: item.name,
      icon: item.iconUrl,
      iconCode: item.iconCode,
      count: single ? 1 : item.maxStack,
      maxStack: item.maxStack,
      tint: item.tint,
      enchantments: item.enchantments,
      enchanted: item.enchanted,
      subtitle: item.subtitle,
      isCurse: item.isCurse,
      isTreasure: item.isTreasure,
      shortTag: item.shortTag,
    });
  };

  const handleDestroySlotClick = (e: ReactMouseEvent, isRightClick: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    const single = isRightClick || isTouchSingleMode;
    const removeAmt = single ? 1 : 64;

    if (held) {
      lastDestroyHeldAtRef.current = Date.now();
      const nextCount = held.count - removeAmt;
      if (nextCount > 0) {
        setHeld({ ...held, count: nextCount });
      } else {
        setHeld(null);
      }
      return;
    }
    if (selectedChestSlot !== null) {
      const slot = normalized[selectedChestSlot];
      if (slot) {
        lastDestroyHeldAtRef.current = Date.now();
        const next = [...normalized];
        const nextCount = slot.count - removeAmt;
        if (nextCount > 0) {
          next[selectedChestSlot] = { ...slot, count: nextCount };
        } else {
          next[selectedChestSlot] = null;
        }
        onChangeItems(next);
      }
    }
  };

  const handleDestroySlotDoubleClick = (e: ReactMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (held) {
      lastDestroyHeldAtRef.current = Date.now();
      setHeld(null);
      return;
    }
    // Avoid wiping the chest if this double-click just finished deleting a held stack or selected slot
    if (Date.now() - lastDestroyHeldAtRef.current < 450) {
      return;
    }
    handleClearChest();
  };

  const gatherMatchingStacks = (
    idx: number,
    curHeld: HeldItem | null,
    curItems: (ChestSlotItem | null)[],
    clientX: number,
    clientY: number,
  ): { items: (ChestSlotItem | null)[]; held: HeldItem | null } | null => {
    const slotItem = curItems[idx];
    const heldItemId = curHeld ? curHeld.itemId ?? curHeld.id : undefined;
    // Never merge if cursor holds a different item than the clicked slot
    if (
      curHeld &&
      slotItem &&
      (heldItemId !== slotItem.id ||
        !areEnchantmentsEqual(curHeld.enchantments, slotItem.enchantments))
    ) {
      return null;
    }

    const targetId = heldItemId ?? slotItem?.id;
    const targetEnchants = curHeld ? curHeld.enchantments : slotItem?.enchantments;
    if (!targetId) return null;

    const meta = getCreativeItemById(targetId);
    const maxStack = curHeld?.maxStack ?? meta?.maxStack ?? 64;
    if (maxStack <= 1) return null;
    const baseCount = curHeld ? curHeld.count : 0;
    const slotCountHere =
      slotItem &&
      slotItem.id === targetId &&
      areEnchantmentsEqual(slotItem.enchantments, targetEnchants)
        ? slotItem.count
        : 0;

    // Require at least one other matching slot to gather (avoids unwanted pickup on fast single-stack clicks)
    const hasOtherMatching = curItems.some(
      (s, i) =>
        i !== idx &&
        s !== null &&
        s.id === targetId &&
        areEnchantmentsEqual(s.enchantments, targetEnchants) &&
        s.count > 0,
    );
    if (!hasOtherMatching) return null;

    let count = baseCount;
    let remainingSpace = maxStack - count;
    if (remainingSpace <= 0) return null;

    const next = [...curItems];

    // 1. Drain clicked slot first (handles cases where the 2nd click placed the stack back)
    if (slotCountHere > 0 && slotItem) {
      const take = Math.min(remainingSpace, slotCountHere);
      count += take;
      remainingSpace -= take;
      const left = slotCountHere - take;
      next[idx] = left > 0 ? { ...slotItem, count: left } : null;
    }

    // 2. Drain partial stacks first (authentic Minecraft priority)
    if (remainingSpace > 0) {
      for (let i = 0; i < next.length && remainingSpace > 0; i++) {
        if (i === idx) continue;
        const s = next[i];
        if (
          !s ||
          s.id !== targetId ||
          !areEnchantmentsEqual(s.enchantments, targetEnchants) ||
          s.count >= maxStack
        ) {
          continue;
        }
        const take = Math.min(remainingSpace, s.count);
        count += take;
        remainingSpace -= take;
        const left = s.count - take;
        next[i] = left > 0 ? { ...s, count: left } : null;
      }
    }

    // 3. Drain full stacks if cursor still has space
    if (remainingSpace > 0) {
      for (let i = 0; i < next.length && remainingSpace > 0; i++) {
        if (i === idx) continue;
        const s = next[i];
        if (
          !s ||
          s.id !== targetId ||
          !areEnchantmentsEqual(s.enchantments, targetEnchants) ||
          s.count < maxStack
        ) {
          continue;
        }
        const take = Math.min(remainingSpace, s.count);
        count += take;
        remainingSpace -= take;
        const left = s.count - take;
        next[i] = left > 0 ? { ...s, count: left } : null;
      }
    }

    if (count === baseCount) return null;

    setCursorPos({ x: clientX, y: clientY });
    return {
      items: next,
      held: {
        id: targetId,
        itemId: targetId,
        name: curHeld?.name ?? slotItem?.name ?? meta?.name ?? targetId,
        icon: curHeld?.icon ?? slotItem?.icon ?? meta?.iconUrl ?? FALLBACK_ICON,
        iconCode: curHeld?.iconCode ?? meta?.iconCode ?? '',
        count,
        maxStack,
        tint: curHeld?.tint ?? meta?.tint,
        enchantments: targetEnchants,
      },
    };
  };

  const handleChestSlotAction = (e: ReactMouseEvent, idx: number, isRightClick: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedChestSlot(idx);
    const current = normalized[idx];
    const next = [...normalized];

    // Shift-click clears slot
    if (e.shiftKey && current) {
      lastChestSlotClickRef.current = null;
      next[idx] = null;
      onChangeItems(next);
      return;
    }

    const now = Date.now();
    const prevClick = lastChestSlotClickRef.current;
    const isDoubleClick =
      !isRightClick && prevClick !== null && prevClick.idx === idx && now - prevClick.time < 350;

    if (isRightClick) {
      lastChestSlotClickRef.current = null;
    } else if (isDoubleClick) {
      lastChestSlotClickRef.current = null;
    } else {
      lastChestSlotClickRef.current = { idx, time: now };
    }

    const commitWithGather = (
      nextItems: (ChestSlotItem | null)[],
      nextHeld: HeldItem | null,
      itemsChanged: boolean,
    ) => {
      if (isDoubleClick) {
        const gathered = gatherMatchingStacks(idx, nextHeld, nextItems, e.clientX, e.clientY);
        if (gathered) {
          onChangeItems(gathered.items);
          setHeld(gathered.held);
          return;
        }
      }
      if (itemsChanged) onChangeItems(nextItems);
      setHeld(nextHeld);
    };

    const toHeldFromSlot = (slot: ChestSlotItem, count: number): HeldItem => {
      const meta = getCreativeItemById(slot.id);
      const enchMeta = getEnchantmentBookMeta(slot.enchantments);
      return {
        id: slot.id,
        itemId: slot.id,
        name: slot.name ?? meta?.name ?? slot.id,
        icon: slot.icon ?? meta?.iconUrl ?? FALLBACK_ICON,
        iconCode: meta?.iconCode ?? '',
        count,
        maxStack: meta?.maxStack ?? 64,
        tint: meta?.tint,
        enchantments: slot.enchantments,
        enchanted: Boolean(meta?.enchanted || slot.enchantments?.length),
        subtitle: enchMeta.subtitle,
        isCurse: enchMeta.isCurse,
        isTreasure: enchMeta.isTreasure,
        shortTag: enchMeta.shortTag,
      };
    };

    const single = isRightClick || isTouchSingleMode;
    if (held) {
      const heldStoreId = held.itemId ?? held.id;
      const placedSlot = (count: number): ChestSlotItem => ({
        id: heldStoreId,
        name: held.name,
        icon: held.icon,
        count,
        ...(held.enchantments?.length ? { enchantments: held.enchantments } : {}),
      });
      if (!current) {
        const take = single ? 1 : held.count;
        next[idx] = placedSlot(take);
        const left = held.count - take;
        commitWithGather(next, left > 0 ? { ...held, count: left } : null, true);
        return;
      }
      if (
        current.id === heldStoreId &&
        areEnchantmentsEqual(current.enchantments, held.enchantments)
      ) {
        const space = held.maxStack - current.count;
        if (space <= 0) {
          commitWithGather(normalized, held, false);
          return;
        }
        const add = single ? 1 : Math.min(space, held.count);
        next[idx] = { ...current, count: current.count + add };
        const left = held.count - add;
        commitWithGather(next, left > 0 ? { ...held, count: left } : null, true);
        return;
      }
      // Swap different items (including different enchanted books)
      next[idx] = placedSlot(held.count);
      commitWithGather(next, toHeldFromSlot(current, current.count), true);
      return;
    }

    // Empty cursor -> pick up (full stack on left click, half on right click)
    if (!current) return;
    if ((isRightClick || isTouchSingleMode) && current.count > 1) {
      const pick = isTouchSingleMode && !isRightClick ? 1 : Math.ceil(current.count / 2);
      const remain = current.count - pick;
      next[idx] = remain > 0 ? { ...current, count: remain } : null;
      setCursorPos({ x: e.clientX, y: e.clientY });
      commitWithGather(next, toHeldFromSlot(current, pick), true);
      return;
    }

    next[idx] = null;
    setCursorPos({ x: e.clientX, y: e.clientY });
    commitWithGather(next, toHeldFromSlot(current, current.count), true);
  };

  const handleChestSlotWheel = (e: ReactWheelEvent, idx: number) => {
    const slot = normalized[idx];
    if (!slot) return;
    e.preventDefault();
    e.stopPropagation();
    const meta = getCreativeItemById(slot.id);
    const maxStack = meta?.maxStack ?? 64;
    const delta = e.deltaY < 0 ? 1 : -1;
    const nextCount = slot.count + delta;
    const next = [...normalized];
    if (nextCount <= 0) next[idx] = null;
    else next[idx] = { ...slot, count: Math.min(maxStack, nextCount) };
    onChangeItems(next);
  };

  const handleClearChest = () => {
    onChangeItems(new Array<ChestSlotItem | null>(slotCount).fill(null));
    setSelectedChestSlot(null);
    setMedievalLootState(false);
  };

  const handleToggleMedievalLoot = () => {
    if (medievalLootOn) {
      setMedievalLootState(false);
      return;
    }
    setHeld(null);
    setSelectedChestSlot(null);
    onChangeItems(new Array<ChestSlotItem | null>(slotCount).fill(null));
    setMedievalLootState(true);
  };

  if (!open) return null;

  const topTabs = CREATIVE_TABS.filter((t) => t.row === 'top');
  const bottomTabs = CREATIVE_TABS.filter((t) => t.row === 'bottom');
  const activeTabDef = CREATIVE_TABS.find((t) => t.id === activeTab) ?? CREATIVE_TABS[0];
  const scrollerRatio = maxScrollRow === 0 ? 0 : scrollRow / maxScrollRow;
  const chestBgTint =
    chestKind === 'ender'
      ? 'ring-2 ring-purple-500/40'
      : chestKind === 'copper'
      ? 'ring-2 ring-amber-600/40'
      : chestKind === 'trapped'
      ? 'ring-2 ring-rose-500/40'
      : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/70 p-1.5 sm:p-4 select-none"
      onClick={() => {
        if (held) {
          setHeld(null);
          return;
        }
        onClose();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Scaled wrapper keeps visual bounding box centered across Android/tablet/desktop */}
      <div
        className="relative shrink-0"
        style={{
          width: `${panelLayout.width * panelLayout.scale}px`,
          height: `${panelLayout.height * panelLayout.scale}px`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Main container: Creative Category Tab (LEFT) + Chest Inventory (RIGHT) — always side-by-side */}
        <div
          ref={contentRef}
          className="absolute top-0 left-0 flex w-max flex-row items-center gap-3 sm:gap-4"
          style={{
            transform: `scale(${panelLayout.scale})`,
            transformOrigin: 'top left',
          }}
        >
        {/* ================= LEFT: AUTHENTIC MINECRAFT CREATIVE ITEM TABS ================= */}
        <div className="relative flex shrink-0 flex-col items-start pt-[44px] pb-[44px]">
          {/* Top row tabs (6) */}
          <div className="absolute top-0 left-0 flex items-end gap-[2px]">
            {topTabs.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.label}
                  onClick={() => setActiveTab(tab.id)}
                  onMouseEnter={() =>
                    setHoveredTip({ name: tab.label, id: `tab:${tab.id}`, maxStack: 0 })
                  }
                  onMouseLeave={() => setHoveredTip(null)}
                  className="relative flex h-[48px] w-[52px] cursor-pointer items-center justify-center transition-none"
                  style={{
                    backgroundImage: `url(${getTabSprite('top', tab.slotIndex, isActive, topTabs.length)})`,
                    backgroundSize: '100% 100%',
                    zIndex: isActive ? 20 : 5,
                    transform: isActive ? 'translateY(3px)' : 'translateY(0)',
                    ...PIXEL_STYLE,
                  }}
                >
                  {(() => {
                    const tabSrc = tab.blockThumbId ? getBlockThumbnail(tab.blockThumbId) : tab.iconUrl;
                    return tabSrc ? (
                      <img
                        src={tabSrc}
                        alt={tab.label}
                        draggable={false}
                        style={PIXEL_STYLE}
                        className={`h-7 w-7 object-contain ${isActive ? '-translate-y-[1px]' : 'translate-y-[2px]'}`}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`h-7 w-7 ${isActive ? '-translate-y-[1px]' : 'translate-y-[2px]'}`}
                      />
                    );
                  })()}
                </button>
              );
            })}
          </div>

          {/* Creative Panel Body (classic authentic Minecraft #c6c6c6 beveled frame) */}
          <div
            className="relative z-10 w-[392px] p-[12px] shadow-[0_8px_28px_rgba(0,0,0,0.65)]"
            style={{
              backgroundColor: '#c6c6c6',
              borderTop: '4px solid #ffffff',
              borderLeft: '4px solid #ffffff',
              borderRight: '4px solid #555555',
              borderBottom: '4px solid #555555',
              outline: '2px solid #000000',
            }}
          >
            {/* Header & Authentic Search Box */}
            <div className="mb-2 flex items-center justify-between gap-2">
              <span
                className="font-mono text-[13px] font-bold tracking-tight"
                style={{ color: '#404040' }}
              >
                {activeTab === 'search' ? 'Search Items' : activeTabDef.label}
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value && activeTab !== 'search') {
                    setActiveTab('search');
                  }
                }}
                placeholder="Search item..."
                aria-label="Search Minecraft items"
                className="h-[24px] w-[155px] px-1.5 font-mono text-[11px] font-semibold text-white placeholder-neutral-400 focus:outline-none"
                style={{
                  backgroundColor: '#000000',
                  borderTop: '2px solid #373737',
                  borderLeft: '2px solid #373737',
                  borderRight: '2px solid #ffffff',
                  borderBottom: '2px solid #ffffff',
                }}
              />
            </div>

            {/* 9x5 Creative Item Grid + Official Scrollbar */}
            <div
              className="flex items-stretch gap-[8px]"
              onWheel={(e) => {
                if (maxScrollRow === 0) return;
                e.preventDefault();
                setScrollRow((prev) =>
                  Math.max(0, Math.min(maxScrollRow, prev + (e.deltaY > 0 ? 1 : -1))),
                );
              }}
            >
              <div className="grid flex-1 grid-cols-9 gap-0">
                {Array.from({ length: CREATIVE_VISIBLE_ROWS * COLS }).map((_, i) => {
                  const item = visibleSlice[i];
                  return (
                    <button
                      key={item ? item.id : `empty-${i}`}
                      type="button"
                      disabled={!item}
                      onClick={item ? (e) => handleCreativeItemClick(e, item) : undefined}
                      onContextMenu={item ? (e) => handleCreativeItemClick(e, item) : undefined}
                      onMouseEnter={
                        item
                          ? () =>
                              setHoveredTip({
                                name: item.name,
                                id: `minecraft:${item.itemId ?? item.id}`,
                                maxStack: item.maxStack,
                                enchanted: item.enchanted,
                                subtitle: item.subtitle,
                                isCurse: item.isCurse,
                              })
                          : undefined
                      }
                      onMouseLeave={() => setHoveredTip(null)}
                      className="group relative flex aspect-square cursor-pointer items-center justify-center disabled:cursor-default"
                      style={{
                        backgroundImage: `url(${MC_UI}/slot.png)`,
                        backgroundSize: '100% 100%',
                        ...PIXEL_STYLE,
                      }}
                    >
                      {item && (
                        <>
                          <ItemSprite
                            id={item.itemId ?? item.id}
                            iconCode={item.iconCode}
                            src={item.iconUrl}
                            alt={item.subtitle ? `${item.name} (${item.subtitle})` : item.name}
                            tint={item.tint}
                            enchanted={item.enchanted}
                            shortTag={item.shortTag}
                            isCurse={item.isCurse}
                            isTreasure={item.isTreasure}
                            className="h-[84%] w-[84%]"
                          />
                          <span className="pointer-events-none absolute inset-[2px] hidden bg-white/40 group-hover:block" />
                        </>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Official Minecraft Creative Scrollbar */}
              <div
                ref={trackRef}
                onPointerDown={(e) => {
                  if (maxScrollRow === 0) return;
                  draggingThumbRef.current = true;
                  updateScrollFromClientY(e.clientY);
                }}
                className="relative w-[22px] shrink-0 cursor-pointer touch-none"
                style={{
                  backgroundColor: '#555555',
                  borderTop: '2px solid #373737',
                  borderLeft: '2px solid #373737',
                  borderRight: '2px solid #ffffff',
                  borderBottom: '2px solid #ffffff',
                }}
              >
                <div
                  className="absolute left-[1px] h-[30px] w-[18px]"
                  style={{
                    top: `calc(${scrollerRatio * 100}% - ${scrollerRatio * 30}px)`,
                    backgroundImage: `url(${MC_UI}/${maxScrollRow === 0 ? 'scroller_disabled.png' : 'scroller.png'})`,
                    backgroundSize: '100% 100%',
                    ...PIXEL_STYLE,
                  }}
                />
              </div>
            </div>

            {/* Footer: item count + touch-only 1/64 mode toggle + Destroy Item (X) slot */}
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold text-[#404040]">
                {filteredItems.length} / {CREATIVE_ITEMS.length} items
              </span>
              <div className="flex items-center gap-1.5">
                {isTouchDevice && (
                  <button
                    type="button"
                    aria-label={`Touch quantity mode: ${touchStackMode}`}
                    aria-pressed={touchStackMode === '1'}
                    onClick={() => setTouchStackMode((m) => (m === '1' ? '64' : '1'))}
                    onMouseEnter={() =>
                      setHoveredTip({
                        name: touchStackMode === '1' ? 'Mode: x1' : 'Mode: x64',
                        id: 'tab:touch-mode',
                        maxStack: 0,
                      })
                    }
                    onMouseLeave={() => setHoveredTip(null)}
                    className={`flex h-[30px] min-w-[44px] cursor-pointer items-center justify-center px-2 font-mono text-[12px] font-bold text-white active:translate-y-px ${
                      touchStackMode === '1' ? 'brightness-110' : ''
                    }`}
                    style={{
                      backgroundColor: touchStackMode === '1' ? '#3c8527' : '#6d6d6d',
                      borderTop: `2px solid ${touchStackMode === '1' ? '#63c74d' : '#a6a6a6'}`,
                      borderLeft: `2px solid ${touchStackMode === '1' ? '#63c74d' : '#a6a6a6'}`,
                      borderRight: `2px solid ${touchStackMode === '1' ? '#255617' : '#3f3f3f'}`,
                      borderBottom: `2px solid ${touchStackMode === '1' ? '#255617' : '#3f3f3f'}`,
                      outline: '1px solid #000000',
                      textShadow: '1px 1px 0 #1e1e1e',
                    }}
                  >
                    {touchStackMode === '1' ? 'x1' : 'x64'}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Destroy Item"
                  onClick={(e) => handleDestroySlotClick(e, false)}
                  onDoubleClick={handleDestroySlotDoubleClick}
                  onContextMenu={(e) => handleDestroySlotClick(e, true)}
                onMouseEnter={() =>
                  setHoveredTip({
                    name: 'Destroy Item',
                    id: 'tab:destroy',
                    maxStack: 0,
                  })
                }
                onMouseLeave={() => setHoveredTip(null)}
                className="group relative flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center"
                style={{
                  backgroundImage: `url(${MC_UI}/slot.png)`,
                  backgroundSize: '100% 100%',
                  ...PIXEL_STYLE,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2px] bg-[#b91c1c]/65 group-hover:bg-[#dc2626]/80"
                />
                <svg
                  viewBox="0 0 12 12"
                  className="pointer-events-none relative z-10 h-[16px] w-[16px]"
                  style={{ shapeRendering: 'crispEdges' }}
                  aria-hidden="true"
                >
                  <path
                    d="M1 1h2v2h2v2h2V3h2V1h2v2H9v2H7v2h2v2h2v2H9V9H7V7H5v2H3v2H1V9h2V7h2V5H3V3H1z"
                    fill="#ffffff"
                  />
                </svg>
              </button>
              </div>
            </div>
          </div>

          {/* Bottom row tabs (5) */}
          <div className="absolute bottom-0 left-0 flex items-start gap-[2px]">
            {bottomTabs.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.label}
                  onClick={() => setActiveTab(tab.id)}
                  onMouseEnter={() =>
                    setHoveredTip({ name: tab.label, id: `tab:${tab.id}`, maxStack: 0 })
                  }
                  onMouseLeave={() => setHoveredTip(null)}
                  className="relative flex h-[48px] w-[52px] cursor-pointer items-center justify-center transition-none"
                  style={{
                    backgroundImage: `url(${getTabSprite('bottom', tab.slotIndex, isActive, bottomTabs.length)})`,
                    backgroundSize: '100% 100%',
                    zIndex: isActive ? 20 : 5,
                    transform: isActive ? 'translateY(-3px)' : 'translateY(0)',
                    ...PIXEL_STYLE,
                  }}
                >
                  {(() => {
                    const tabSrc = tab.blockThumbId ? getBlockThumbnail(tab.blockThumbId) : tab.iconUrl;
                    return tabSrc ? (
                      <img
                        src={tabSrc}
                        alt={tab.label}
                        draggable={false}
                        style={PIXEL_STYLE}
                        className={`h-7 w-7 object-contain ${isActive ? 'translate-y-[1px]' : '-translate-y-[2px]'}`}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`h-7 w-7 ${isActive ? 'translate-y-[1px]' : '-translate-y-[2px]'}`}
                      />
                    );
                  })()}
                </button>
              );
            })}
          </div>
        </div>

        {/* ================= RIGHT: AUTHENTIC MINECRAFT CHEST INVENTORY ================= */}
        <div
          className={`relative shrink-0 w-[374px] p-[12px] shadow-[0_8px_28px_rgba(0,0,0,0.65)] ${chestBgTint}`}
          style={{
            backgroundColor: '#c6c6c6',
            borderTop: '4px solid #ffffff',
            borderLeft: '4px solid #ffffff',
            borderRight: '4px solid #555555',
            borderBottom: '4px solid #555555',
            outline: '2px solid #000000',
          }}
        >
          {/* Chest Header */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="truncate font-mono text-[14px] font-bold tracking-tight"
                style={{ color: '#404040' }}
              >
                {chestTitle}
              </span>
              <span
                className={`font-mono text-[11px] font-bold tabular-nums ${
                  medievalLootOn ? 'text-[#9a6518]' : 'text-[#5a5a5a]'
                }`}
              >
                {medievalLootOn ? 'AUTO' : `${occupiedCount}/${slotCount}`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleClearChest}
                className="cursor-pointer px-2 py-0.5 font-mono text-[11px] font-bold text-white shadow-[0_1px_0_#000] hover:brightness-110 active:translate-y-px"
                style={{
                  backgroundImage: `url(${MC_UI}/mc_btn.png)`,
                  backgroundSize: '100% 100%',
                  ...PIXEL_STYLE,
                  textShadow: '1px 1px 0 #3f3f3f',
                }}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer px-2.5 py-0.5 font-mono text-[11px] font-bold text-white shadow-[0_1px_0_#000] hover:brightness-110 active:translate-y-px"
                style={{
                  backgroundImage: `url(${MC_UI}/mc_btn.png)`,
                  backgroundSize: '100% 100%',
                  ...PIXEL_STYLE,
                  textShadow: '1px 1px 0 #3f3f3f',
                }}
              >
                X
              </button>
            </div>
          </div>

          {/* Chest Slot Grid: 27 (9x3) or 54 (9x6) */}
          <div className="relative">
            <div
              className={`grid grid-cols-9 gap-0 ${
                medievalLootOn ? 'pointer-events-none brightness-[0.35] saturate-50' : ''
              }`}
              aria-disabled={medievalLootOn}
            >
              {normalized.map((slot, idx) => {
                const meta = slot ? getCreativeItemById(slot.id) : undefined;
                const enchMeta = slot ? getEnchantmentBookMeta(slot.enchantments) : {};
                const isEnchanted = Boolean(meta?.enchanted || slot?.enchantments?.length);
                const isSelected = !medievalLootOn && selectedChestSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={medievalLootOn}
                    onClick={medievalLootOn ? undefined : (e) => handleChestSlotAction(e, idx, false)}
                    onContextMenu={medievalLootOn ? undefined : (e) => handleChestSlotAction(e, idx, true)}
                    onWheel={medievalLootOn ? undefined : (e) => handleChestSlotWheel(e, idx)}
                    onMouseEnter={() => {
                      if (!medievalLootOn && slot) {
                        setHoveredTip({
                          name: slot.name ?? meta?.name ?? slot.id,
                          id: `minecraft:${slot.id}`,
                          count: slot.count,
                          maxStack: meta?.maxStack ?? 64,
                          enchanted: isEnchanted,
                          subtitle: enchMeta.subtitle,
                          isCurse: enchMeta.isCurse,
                        });
                      }
                    }}
                    onMouseLeave={() => setHoveredTip(null)}
                    className={`group relative flex aspect-square items-center justify-center ${
                      medievalLootOn ? 'cursor-not-allowed' : 'cursor-pointer'
                    } ${isSelected ? 'z-10' : ''}`}
                    style={{
                      backgroundImage: `url(${MC_UI}/slot.png)`,
                      backgroundSize: '100% 100%',
                      touchAction: 'manipulation',
                      ...PIXEL_STYLE,
                    }}
                  >
                    {!medievalLootOn && slot && (
                      <>
                        <ItemSprite
                          id={slot.id}
                          iconCode={meta?.iconCode}
                          src={slot.icon ?? meta?.iconUrl ?? FALLBACK_ICON}
                          alt={
                            enchMeta.subtitle
                              ? `${slot.name ?? slot.id} (${enchMeta.subtitle})`
                              : slot.name ?? slot.id
                          }
                          tint={meta?.tint}
                          enchanted={isEnchanted}
                          shortTag={enchMeta.shortTag}
                          isCurse={enchMeta.isCurse}
                          isTreasure={enchMeta.isTreasure}
                          className="h-[84%] w-[84%]"
                        />
                        {slot.count > 1 && (
                          <span
                            className="pointer-events-none absolute right-[2px] bottom-[1px] font-mono text-[11px] leading-none font-bold text-white tabular-nums"
                            style={{ textShadow: '1px 1px 0 #3f3f3f' }}
                          >
                            {slot.count}
                          </span>
                        )}
                      </>
                    )}
                    {!medievalLootOn && (
                      <span className="pointer-events-none absolute inset-[2px] hidden bg-white/40 group-hover:block" />
                    )}
                  </button>
                );
              })}
            </div>

            {medievalLootOn && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
                <span className="font-mc-ten -rotate-6 italic text-center text-[22px] leading-none font-normal tracking-wider text-[#fde68a] select-none [text-shadow:0_3px_0_#1e1e1f,0_0_10px_rgba(0,0,0,0.65)] sm:text-[26px]">
                  Random Loot
                </span>
              </div>
            )}
          </div>

          {/* Chest Footer: Responsive Medieval Loot Controls (mobile, tablet, desktop) */}
          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              aria-pressed={medievalLootOn}
              onClick={handleToggleMedievalLoot}
              onMouseEnter={() =>
                setHoveredTip({
                  name: medievalLootOn ? 'Medieval Loot: ON' : 'Medieval Loot',
                  id: 'tab:medieval-loot',
                  maxStack: 0,
                  subtitle: medievalLootOn
                    ? 'Randomized on every spawn in .js (tap to turn OFF)'
                    : 'Enable random medieval loot per spawn in .js',
                })
              }
              onMouseLeave={() => setHoveredTip(null)}
              className="flex h-[30px] flex-1 min-w-0 cursor-pointer items-center justify-center gap-1.5 px-2.5 font-mono text-[11px] font-bold tracking-tight text-white transition-none hover:brightness-110 active:translate-y-px sm:text-[12px]"
              style={{
                backgroundColor: medievalLootOn ? '#9a6518' : '#5e564c',
                borderTop: `2px solid ${medievalLootOn ? '#f5c76b' : '#9c9284'}`,
                borderLeft: `2px solid ${medievalLootOn ? '#f5c76b' : '#9c9284'}`,
                borderRight: `2px solid ${medievalLootOn ? '#5c3a09' : '#3a342d'}`,
                borderBottom: `2px solid ${medievalLootOn ? '#5c3a09' : '#3a342d'}`,
                outline: '1px solid #000000',
                textShadow: '1px 1px 0 #1e1e1e',
              }}
            >
              <svg
                viewBox="0 0 12 12"
                className="h-[14px] w-[14px] shrink-0"
                style={{ shapeRendering: 'crispEdges' }}
                aria-hidden="true"
              >
                <path d="M9 1h2v2h-1v1H9v1H8v1H7v1H6V6h1V5h1V4h1V3h1V1z" fill={medievalLootOn ? '#fde68a' : '#e5e7eb'} />
                <path d="M2 6h2v1h1v1h1v2H5V9H4V8H3V7H2V6z" fill="#d97706" />
                <path d="M1 9h2v2H1V9z" fill="#78350f" />
              </svg>
              <span className="truncate">
                Medieval Loot{medievalLootOn ? ': ON' : ''}
              </span>
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Authentic Minecraft Purple Tooltip */}
      {hoveredTip && !held && (
        <div
          className="pointer-events-none fixed z-[70] max-w-[260px] px-2 py-1 font-mono text-[11px] leading-snug"
          style={{
            left: Math.max(8, Math.min(window.innerWidth - 220, cursorPos.x + 14)),
            top: Math.max(8, cursorPos.y - 26),
            backgroundColor: 'rgba(16, 0, 16, 0.94)',
            border: '2px solid #5000ff',
            boxShadow: 'inset 0 0 0 1px #28007f, 0 4px 14px rgba(0,0,0,0.6)',
          }}
        >
          <div className={`font-bold ${hoveredTip.enchanted ? 'text-[#ffff55]' : 'text-white'}`}>
            {hoveredTip.name}
          </div>
          {hoveredTip.subtitle && (
            <div className={`text-[10.5px] ${hoveredTip.isCurse ? 'text-[#ff5555]' : 'text-[#aaaaaa]'}`}>
              {hoveredTip.subtitle}
            </div>
          )}
          {!hoveredTip.id.startsWith('tab:') && (
            <div className="text-[10px] text-[#7c7c7c]">{hoveredTip.id}</div>
          )}
          {hoveredTip.count !== undefined && (
            <div className="text-[10px] text-[#55ffff]">
              Count: {hoveredTip.count} / {hoveredTip.maxStack}
            </div>
          )}
        </div>
      )}

      {/* Held item floating under cursor */}
      {held && (
        <div
          className="pointer-events-none fixed z-[80] flex h-[38px] w-[38px] -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          style={{ left: cursorPos.x, top: cursorPos.y }}
        >
          <ItemSprite
            id={held.itemId ?? held.id}
            iconCode={held.iconCode}
            src={held.icon}
            alt={held.subtitle ? `${held.name} (${held.subtitle})` : held.name}
            tint={held.tint}
            enchanted={held.enchanted}
            shortTag={held.shortTag}
            isCurse={held.isCurse}
            isTreasure={held.isTreasure}
            className="h-[36px] w-[36px]"
          />
          {held.count > 1 && (
            <span
              className="absolute right-[1px] bottom-[1px] font-mono text-[12px] leading-none font-bold text-white tabular-nums"
              style={{ textShadow: '1.5px 1.5px 0 #3f3f3f' }}
            >
              {held.count}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
