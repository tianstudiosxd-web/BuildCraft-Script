import { toBedrockBlockId } from './bedrockIds';
import type { ItemEnchantment } from './enchantments';
import {
  DECOR_POOL,
  FOOD_POOL,
  GEAR_POOL,
  MEDIEVAL_ENCHANT_IDS,
  ORE_MATERIAL_POOL,
  type LootEntry,
} from './medievalLoot';

export type ScriptMode = 'compact' | 'detailed';

export interface BlockEntry {
  x: number;
  y: number;
  z: number;
  blockId: string;
}

export interface ScriptChestItem {
  id: string;
  count: number;
  enchantments?: ItemEnchantment[];
}

function getBaseBlockId(blockId: string): string {
  const bracket = blockId.indexOf('[');
  return bracket === -1 ? blockId : blockId.slice(0, bracket);
}

function isChestBlock(blockId: string): boolean {
  const baseId = getBaseBlockId(blockId);
  return (
    baseId === 'minecraft:chest' ||
    baseId === 'minecraft:trapped_chest' ||
    baseId.endsWith('copper_chest') ||
    baseId === 'minecraft:ender_chest'
  );
}

function isContainerChestBlock(blockId: string): boolean {
  const baseId = getBaseBlockId(blockId);
  return (
    baseId === 'minecraft:chest' ||
    baseId === 'minecraft:trapped_chest' ||
    baseId.endsWith('copper_chest')
  );
}

function toFullBedrockItemId(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed) return '';
  const withNs = trimmed.startsWith('minecraft:') ? trimmed : `minecraft:${trimmed}`;
  return toBedrockBlockId(withNs);
}

export function makeBlockKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export function parseBlockKey(key: string): [number, number, number] {
  const [x, y, z] = key.split(',').map(Number);
  return [x || 0, y || 0, z || 0];
}

export function entriesFromMap(blocks: Record<string, string>): BlockEntry[] {
  return Object.entries(blocks).map(([key, blockId]) => {
    const [x, y, z] = parseBlockKey(key);
    return { x, y, z, blockId: toBedrockBlockId(blockId) };
  });
}

interface BoxFillOp {
  type: 'fill';
  blockId: string;
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
}

interface SingleSetOp {
  type: 'set';
  blockId: string;
  x: number;
  y: number;
  z: number;
}

type BuildOp = BoxFillOp | SingleSetOp;

function compressBlocks(entries: BlockEntry[]): BuildOp[] {
  const remaining = new Map<string, BlockEntry>();
  for (const e of entries) {
    remaining.set(makeBlockKey(e.x, e.y, e.z), e);
  }

  const sorted = [...entries].sort(
    (a, b) => a.y - b.y || a.z - b.z || a.x - b.x,
  );
  const ops: BuildOp[] = [];

  for (const start of sorted) {
    const startKey = makeBlockKey(start.x, start.y, start.z);
    if (!remaining.has(startKey)) continue;

    const { blockId } = start;
    // Do not merge blocks with orientation/wall states, 2-block-tall doors, 2-block beds, or chests
    if (
      blockId.includes('[') ||
      blockId.endsWith('_door') ||
      blockId.endsWith('bed') ||
      isChestBlock(blockId)
    ) {
      remaining.delete(startKey);
      ops.push({ type: 'set', blockId, x: start.x, y: start.y, z: start.z });
      continue;
    }

    let x2 = start.x;
    let y2 = start.y;
    let z2 = start.z;

    while (remaining.get(makeBlockKey(x2 + 1, start.y, start.z))?.blockId === blockId) {
      x2++;
    }

    outerZ: while (true) {
      const nextZ = z2 + 1;
      for (let x = start.x; x <= x2; x++) {
        if (remaining.get(makeBlockKey(x, start.y, nextZ))?.blockId !== blockId) {
          break outerZ;
        }
      }
      z2 = nextZ;
    }

    outerY: while (true) {
      const nextY = y2 + 1;
      for (let z = start.z; z <= z2; z++) {
        for (let x = start.x; x <= x2; x++) {
          if (remaining.get(makeBlockKey(x, nextY, z))?.blockId !== blockId) {
            break outerY;
          }
        }
      }
      y2 = nextY;
    }

    for (let y = start.y; y <= y2; y++) {
      for (let z = start.z; z <= z2; z++) {
        for (let x = start.x; x <= x2; x++) {
          remaining.delete(makeBlockKey(x, y, z));
        }
      }
    }

    if (start.x === x2 && start.y === y2 && start.z === z2) {
      ops.push({ type: 'set', blockId, x: start.x, y: start.y, z: start.z });
    } else {
      ops.push({
        type: 'fill',
        blockId,
        x1: start.x,
        y1: start.y,
        z1: start.z,
        x2,
        y2,
        z2,
      });
    }
  }

  return ops;
}

export function sanitizeCommandName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  return cleaned || 'my_build';
}

export function sanitizeFunctionName(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  if (!cleaned) return 'buildStructure';
  return `build_${cleaned}`;
}

export function generateBedrockScript(options: {
  title: string;
  commandName: string;
  blocks: Record<string, string>;
  chestInventories?: Record<string, (ScriptChestItem | null)[]>;
  medievalLootChests?: string[];
  mode: ScriptMode;
}): string {
  const { title, commandName, blocks, chestInventories, medievalLootChests, mode } = options;
  const safeCmd = sanitizeCommandName(commandName);
  const fnName = sanitizeFunctionName(title);
  const entries = entriesFromMap(blocks);

  if (entries.length === 0) {
    return `import { system } from "@minecraft/server";

export function ${fnName}(dimension, origin) {
  void dimension;
  void origin;
}

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id !== "builder:${safeCmd}") return;
  const source = event.sourceEntity;
  if (!source) return;

  const origin = {
    x: Math.floor(source.location.x) + 1,
    y: Math.floor(source.location.y),
    z: Math.floor(source.location.z) + 1,
  };

  system.run(() => {
    ${fnName}(source.dimension, origin);
  });
});
`;
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;

  const uniqueBlocks = new Set<string>();
  let needsHelper = false;
  for (const e of entries) {
    minX = Math.min(minX, e.x);
    minY = Math.min(minY, e.y);
    minZ = Math.min(minZ, e.z);
    uniqueBlocks.add(e.blockId);
    if (
      e.blockId.includes('[') ||
      e.blockId.endsWith('_door') ||
      e.blockId.endsWith('bed') ||
      isChestBlock(e.blockId)
    ) {
      needsHelper = true;
    }
  }

  const normalized = entries.map((e) => ({
    x: e.x - minX,
    y: e.y - minY,
    z: e.z - minZ,
    blockId: e.blockId,
  }));

  const blockEntryMap = new Map<string, BlockEntry>();
  for (const e of entries) {
    blockEntryMap.set(makeBlockKey(e.x, e.y, e.z), e);
  }

  const medievalSet = new Set<string>(medievalLootChests ?? []);
  const medievalChestEntries: Array<{ x: number; y: number; z: number }> = [];
  if (medievalSet.size > 0) {
    for (const key of medievalSet) {
      const [cx, cy, cz] = parseBlockKey(key);
      const entry = blockEntryMap.get(makeBlockKey(cx, cy, cz));
      if (!entry || !isContainerChestBlock(entry.blockId)) continue;
      medievalChestEntries.push({
        x: cx - minX,
        y: cy - minY,
        z: cz - minZ,
      });
    }
    medievalChestEntries.sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  }

  const chestDataEntries: Array<{
    x: number;
    y: number;
    z: number;
    items: Array<[number, string, number, Array<[string, number]>?]>;
  }> = [];

  let hasEnchantments = false;

  if (chestInventories) {
    for (const [key, slots] of Object.entries(chestInventories)) {
      if (medievalSet.has(key)) continue;
      if (!Array.isArray(slots) || slots.length === 0) continue;
      const [cx, cy, cz] = parseBlockKey(key);
      const entry = blockEntryMap.get(makeBlockKey(cx, cy, cz));
      if (!entry || !isContainerChestBlock(entry.blockId)) continue;

      const items: Array<[number, string, number, Array<[string, number]>?]> = [];
      for (let slotIndex = 0; slotIndex < Math.min(slots.length, 54); slotIndex++) {
        const slot = slots[slotIndex];
        if (!slot || typeof slot.id !== 'string') continue;
        const count = Math.floor(Number(slot.count));
        if (!Number.isFinite(count) || count <= 0) continue;
        const fullItemId = toFullBedrockItemId(slot.id);
        if (!fullItemId || fullItemId === 'minecraft:') continue;
        const validEnchants: Array<[string, number]> = [];
        if (Array.isArray(slot.enchantments)) {
          for (const ench of slot.enchantments) {
            if (!ench || typeof ench.id !== 'string') continue;
            const enchId = ench.id.replace(/^minecraft:/, '').trim();
            const level = Math.floor(Number(ench.level));
            if (!enchId || !Number.isFinite(level) || level < 1) continue;
            validEnchants.push([enchId, Math.max(1, Math.min(255, level))]);
          }
        }
        if (validEnchants.length > 0) {
          hasEnchantments = true;
          items.push([slotIndex, fullItemId, Math.max(1, Math.min(64, count)), validEnchants]);
        } else {
          items.push([slotIndex, fullItemId, Math.max(1, Math.min(64, count))]);
        }
      }

      if (items.length > 0) {
        chestDataEntries.push({
          x: cx - minX,
          y: cy - minY,
          z: cz - minZ,
          items,
        });
      }
    }

    chestDataEntries.sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  }

  const hasChests = chestDataEntries.length > 0;
  const hasMedievalLoot = medievalChestEntries.length > 0;
  const usesFill = mode === 'compact';
  const ops: BuildOp[] = usesFill
    ? compressBlocks(normalized)
    : normalized
        .sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x)
        .map((e) => ({ type: 'set', blockId: e.blockId, x: e.x, y: e.y, z: e.z }));

  const hasFillOp = ops.some((op) => op.type === 'fill');
  const importParts = ['system'];
  if (hasFillOp) importParts.push('BlockVolume');
  if (needsHelper) importParts.push('BlockPermutation');
  if (hasChests || hasMedievalLoot) importParts.push('ItemStack');
  if (hasEnchantments || hasMedievalLoot) importParts.push('EnchantmentTypes');
  const imports = `import { ${importParts.join(', ')} } from "@minecraft/server";`;

  const paletteList = [...uniqueBlocks].sort();
  const paletteMap = new Map(paletteList.map((id, idx) => [id, idx]));

  const paletteLines = paletteList
    .map((id) => `  "${id}",`)
    .join('\n');

  const bodyLines = ops
    .map((op) => {
      const pIdx = paletteMap.get(op.blockId) ?? 0;
      if (op.type === 'fill') {
        return `  [${pIdx}, ${op.x1}, ${op.y1}, ${op.z1}, ${op.x2}, ${op.y2}, ${op.z2}],`;
      }
      return `  [${pIdx}, ${op.x}, ${op.y}, ${op.z}],`;
    })
    .join('\n');

  const setHelper = needsHelper
    ? `function placeBlock(dimension, location, spec) {
  const bracket = spec.indexOf("[");
  const baseId = bracket === -1 ? spec : spec.slice(0, bracket);
  const facingMatch = spec.match(/facing=(north|east|south|west|up|down)/);
  const wallMatch = spec.match(/wall=(floor|ceiling|north|east|south|west)/);
  const halfMatch = spec.match(/half=(bottom|top)/);
  const axisMatch = spec.match(/axis=(x|y|z)/);
  const openMatch = spec.match(/open=(true|false)/);
  const doubleMatch = spec.match(/double=(true|false)/);
  const facing = facingMatch ? facingMatch[1] : "north";
  const wall = wallMatch ? wallMatch[1] : "floor";
  const half = halfMatch ? halfMatch[1] : "bottom";
  const axis = axisMatch ? axisMatch[1] : null;
  const open = openMatch ? openMatch[1] === "true" : false;
  const isDouble = doubleMatch ? doubleMatch[1] === "true" : false;

  const dirMap = { north: 3, south: 2, west: 1, east: 0 };
  const doorDirMap = { east: 0, south: 1, west: 2, north: 3 };
  const torchDirMap = { floor: "top", east: "west", west: "east", south: "north", north: "south" };
  const buttonFaceMap = { floor: 1, ceiling: 0, south: 2, north: 3, east: 4, west: 5 };
  const sixFaceMap = { down: 0, up: 1, north: 2, south: 3, west: 4, east: 5 };

  const block = dimension.getBlock(location);
  if (!block) return;

  try {
    if (baseId.endsWith("_door")) {
      const upper = dimension.getBlock({ x: location.x, y: location.y + 1, z: location.z });
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: doorDirMap[facing] ?? 3, upper_block_bit: false, open_bit: open }));
      if (upper) {
        upper.setPermutation(BlockPermutation.resolve(baseId, { direction: doorDirMap[facing] ?? 3, upper_block_bit: true, open_bit: open }));
      }
      return;
    }

    if (baseId === "minecraft:bed" || baseId.endsWith("_bed")) {
      const bedDirMap = {
        south: { dx: 0, dz: 1, dir: 0 },
        west: { dx: -1, dz: 0, dir: 1 },
        north: { dx: 0, dz: -1, dir: 2 },
        east: { dx: 1, dz: 0, dir: 3 },
      };
      const cfg = bedDirMap[facing] ?? bedDirMap.north;
      const head = dimension.getBlock({ x: location.x + cfg.dx, y: location.y, z: location.z + cfg.dz });
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: cfg.dir, head_piece_bit: false }));
      if (head) {
        head.setPermutation(BlockPermutation.resolve(baseId, { direction: cfg.dir, head_piece_bit: true }));
      }
      return;
    }

    if (baseId === "minecraft:torch" || baseId.endsWith("_torch")) {
      const torchDir = torchDirMap[wall] ?? "top";
      block.setPermutation(BlockPermutation.resolve(baseId, { torch_facing_direction: torchDir }));
      return;
    }

    if (baseId === "minecraft:vine") {
      const vineDirBits = { north: 1, east: 2, south: 4, west: 8 };
      const bits = vineDirBits[wall] ?? vineDirBits[facing] ?? 4;
      block.setPermutation(BlockPermutation.resolve(baseId, { vine_direction_bits: bits }));
      return;
    }

    if (baseId.endsWith("_button")) {
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: buttonFaceMap[wall] ?? 1 }));
      return;
    }

    if (baseId.endsWith("_stairs")) {
      block.setPermutation(BlockPermutation.resolve(baseId, {
        weirdo_direction: dirMap[facing] ?? 3,
        upside_down_bit: half === "top",
      }));
      return;
    }

    if (baseId.endsWith("_slab")) {
      if (isDouble) {
        const doubleId = baseId.endsWith("_cut_copper_slab")
          ? baseId.replace(/_cut_copper_slab$/, "_double_cut_copper_slab")
          : baseId.replace(/_slab$/, "_double_slab");
        block.setPermutation(BlockPermutation.resolve(doubleId, {}));
        return;
      }
      block.setPermutation(BlockPermutation.resolve(baseId, {
        "minecraft:vertical_half": half === "top" ? "top" : "bottom",
      }));
      return;
    }

    if (baseId.endsWith("_trapdoor")) {
      block.setPermutation(BlockPermutation.resolve(baseId, {
        direction: dirMap[facing] ?? 3,
        upside_down_bit: half === "top",
        open_bit: open,
      }));
      return;
    }

    if (baseId === "minecraft:lever") {
      const isEW = facing === "east" || facing === "west";
      const leverMap = {
        floor: isEW ? "up_east_west" : "up_north_south",
        ceiling: isEW ? "down_east_west" : "down_north_south",
        north: "north",
        south: "south",
        east: "east",
        west: "west",
      };
      block.setPermutation(BlockPermutation.resolve(baseId, { lever_direction: leverMap[wall] ?? "up_north_south" }));
      return;
    }

    if (
      baseId === "minecraft:piston" ||
      baseId === "minecraft:sticky_piston" ||
      baseId === "minecraft:dispenser" ||
      baseId === "minecraft:dropper" ||
      baseId === "minecraft:barrel" ||
      baseId === "minecraft:command_block" ||
      baseId === "minecraft:repeating_command_block" ||
      baseId === "minecraft:chain_command_block" ||
      baseId === "minecraft:jigsaw"
    ) {
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: sixFaceMap[facing] ?? 1 }));
      return;
    }

    if (baseId === "minecraft:hopper") {
      const hopperDir = facingMatch ? (sixFaceMap[facing] ?? 0) : 0;
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: hopperDir }));
      return;
    }

    if (
      baseId === "minecraft:lightning_rod" ||
      baseId === "minecraft:end_rod" ||
      baseId.includes("amethyst_bud") ||
      baseId === "minecraft:amethyst_cluster"
    ) {
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: buttonFaceMap[wall] ?? 1 }));
      return;
    }

    if (baseId === "minecraft:tripwire_hook") {
      const hookDirMap = { south: 0, west: 1, north: 2, east: 3 };
      const hookDirKey = wall === "floor" || wall === "ceiling" ? facing : wall;
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: hookDirMap[hookDirKey] ?? 2 }));
      return;
    }

    if (baseId === "minecraft:trip_wire" || baseId === "minecraft:tripwire") {
      dimension.setBlockType(location, "minecraft:trip_wire");
      return;
    }

    if (baseId === "minecraft:cocoa" || baseId === "minecraft:end_portal_frame") {
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: dirMap[facing] ?? 3 }));
      return;
    }

    if (
      baseId === "minecraft:rail" ||
      baseId === "minecraft:golden_rail" ||
      baseId === "minecraft:detector_rail" ||
      baseId === "minecraft:activator_rail"
    ) {
      const railDir = facing === "east" || facing === "west" ? 1 : 0;
      block.setPermutation(BlockPermutation.resolve(baseId, { rail_direction: railDir }));
      return;
    }

    if (baseId === "minecraft:observer") {
      block.setPermutation(BlockPermutation.resolve(baseId, { "minecraft:facing_direction": facing }));
      return;
    }

    if (axis) {
      block.setPermutation(BlockPermutation.resolve(baseId, { pillar_axis: axis }));
      return;
    }

    block.setPermutation(BlockPermutation.resolve(baseId, { "minecraft:cardinal_direction": facing }));
  } catch {
    dimension.setBlockType(location, baseId);
  }
}

`
    : '';

  const placeCall = needsHelper
    ? `placeBlock(dimension, { x: origin.x + x, y: origin.y + y, z: origin.z + z }, blockType);`
    : `dimension.setBlockType({ x: origin.x + x, y: origin.y + y, z: origin.z + z }, blockType);`;

  const runnerLogic = hasFillOp
    ? `  for (const entry of BUILD_DATA) {
    const blockType = PALETTE[entry[0]];
    if (entry.length === 7) {
      const [, x1, y1, z1, x2, y2, z2] = entry;
      const volume = new BlockVolume(
        { x: origin.x + x1, y: origin.y + y1, z: origin.z + z1 },
        { x: origin.x + x2, y: origin.y + y2, z: origin.z + z2 }
      );
      dimension.fillBlocks(volume, blockType);
    } else {
      const [, x, y, z] = entry;
      ${placeCall}
    }
  }`
    : `  for (const [paletteIndex, x, y, z] of BUILD_DATA) {
    const blockType = PALETTE[paletteIndex];
    ${placeCall}
  }`;

  const needsEnchantHelper = hasEnchantments || hasMedievalLoot;
  const enchantHelperSection = needsEnchantHelper
    ? `function applyEnchantments(stack, enchants) {
  if (!Array.isArray(enchants) || enchants.length === 0) return;
  const comp =
    stack.getComponent("minecraft:enchantable") ??
    stack.getComponent("enchantable");
  if (!comp) return;
  for (const [enchId, level] of enchants) {
    try {
      const enchType =
        EnchantmentTypes.get(enchId) ??
        EnchantmentTypes.get("minecraft:" + enchId);
      if (!enchType) continue;
      comp.addEnchantment({ type: enchType, level });
    } catch {}
  }
}

`
    : '';

  const chestDataSection = hasChests
    ? `const CHEST_DATA = [
${chestDataEntries
  .map((chest) => {
    const itemLines = chest.items
      .map(([slot, itemId, count, enchants]) => {
        if (enchants && enchants.length > 0) {
          return `    [${slot}, ${JSON.stringify(itemId)}, ${count}, ${JSON.stringify(enchants)}],`;
        }
        return `    [${slot}, ${JSON.stringify(itemId)}, ${count}],`;
      })
      .join('\n');
    return `  [${chest.x}, ${chest.y}, ${chest.z}, [\n${itemLines}\n  ]],`;
  })
  .join('\n')}
];

function fillChest(dimension, origin, rx, ry, rz, items, attempt = 0) {
  const location = { x: origin.x + rx, y: origin.y + ry, z: origin.z + rz };
  const block = dimension.getBlock(location);
  const container = block?.getComponent("inventory")?.container;
  let maxSlot = 0;
  for (const [slot] of items) {
    if (slot > maxSlot) maxSlot = slot;
  }
  if (!container || container.size <= maxSlot) {
    if (attempt < 5) {
      system.runTimeout(() => fillChest(dimension, origin, rx, ry, rz, items, attempt + 1), 1);
    }
    return;
  }
  try {
    container.clearAll();
  } catch {}
  for (const [slot, itemId, count${hasEnchantments ? ', enchants' : ''}] of items) {
    if (slot < 0 || slot >= container.size) continue;
    try {
      const stack = new ItemStack(itemId, 1);
      const maxAmt = stack.maxAmount || 64;
      stack.amount = Math.max(1, Math.min(count, maxAmt));${
        hasEnchantments
          ? '\n      if (enchants) applyEnchantments(stack, enchants);'
          : ''
      }
      container.setItem(slot, stack);
    } catch {}
  }
}

`
    : '';

  const serializePool = (pool: LootEntry[]) =>
    pool
      .map((e) => {
        const fid = toFullBedrockItemId(e.id);
        return e.repeatable
          ? `    [${JSON.stringify(fid)}, ${e.min}, ${e.max}, ${e.weight}, 1],`
          : `    [${JSON.stringify(fid)}, ${e.min}, ${e.max}, ${e.weight}],`;
      })
      .join('\n');

  const medievalLootSection = hasMedievalLoot
    ? `const MEDIEVAL_LOOT_CHESTS = [
${medievalChestEntries.map((c) => `  [${c.x}, ${c.y}, ${c.z}],`).join('\n')}
];

const MEDIEVAL_LOOT_POOLS = {
  food: [
${serializePool(FOOD_POOL)}
  ],
  gear: [
${serializePool(GEAR_POOL)}
  ],
  ores: [
${serializePool(ORE_MATERIAL_POOL)}
  ],
  decor: [
${serializePool(DECOR_POOL)}
  ],
  enchants: ${JSON.stringify([...MEDIEVAL_ENCHANT_IDS])},
};

function mlRandInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function mlPickWeighted(pool, used) {
  const list = pool.filter((e) => {
    const n = used.get(e[0]) || 0;
    return e[4] ? n < 2 : n < 1;
  });
  if (list.length === 0) return null;
  let total = 0;
  for (const e of list) total += e[3];
  let r = Math.random() * total;
  for (const e of list) {
    r -= e[3];
    if (r <= 0) return e;
  }
  return list[list.length - 1];
}

function fillMedievalChest(dimension, origin, rx, ry, rz, attempt = 0) {
  const location = { x: origin.x + rx, y: origin.y + ry, z: origin.z + rz };
  const block = dimension.getBlock(location);
  const container = block?.getComponent("inventory")?.container;
  if (!container || container.size < 27) {
    if (attempt < 5) {
      system.runTimeout(() => fillMedievalChest(dimension, origin, rx, ry, rz, attempt + 1), 1);
    }
    return;
  }
  try {
    container.clearAll();
  } catch {}
  const isLarge = container.size >= 54;
  const used = new Map();
  const picked = [];
  const take = (pool, count) => {
    for (let i = 0; i < count; i++) {
      const e = mlPickWeighted(pool, used);
      if (!e) break;
      used.set(e[0], (used.get(e[0]) || 0) + 1);
      picked.push([e[0], mlRandInt(e[1], e[2]), null]);
    }
  };
  take(MEDIEVAL_LOOT_POOLS.food, isLarge ? mlRandInt(3, 5) : mlRandInt(2, 3));
  take(MEDIEVAL_LOOT_POOLS.gear, isLarge ? mlRandInt(2, 4) : mlRandInt(1, 2));
  take(MEDIEVAL_LOOT_POOLS.ores, isLarge ? mlRandInt(3, 6) : mlRandInt(2, 3));
  take(MEDIEVAL_LOOT_POOLS.decor, isLarge ? mlRandInt(3, 5) : mlRandInt(1, 3));
  if (Math.random() < (isLarge ? 0.55 : 0.32)) {
    const enchList = MEDIEVAL_LOOT_POOLS.enchants;
    const enchId = enchList[Math.floor(Math.random() * enchList.length)];
    picked.push(["minecraft:enchanted_book", 1, [[enchId, mlRandInt(1, 3)]]]);
  }
  const maxFilled = isLarge ? 20 : 11;
  if (picked.length > maxFilled) picked.length = maxFilled;
  const slots = [];
  for (let i = 0; i < container.size; i++) slots.push(i);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = slots[i];
    slots[i] = slots[j];
    slots[j] = tmp;
  }
  for (let i = 0; i < picked.length; i++) {
    const [itemId, count, enchants] = picked[i];
    try {
      const stack = new ItemStack(itemId, 1);
      const maxAmt = stack.maxAmount || 64;
      stack.amount = Math.max(1, Math.min(count, maxAmt));
      if (enchants) applyEnchantments(stack, enchants);
      container.setItem(slots[i], stack);
    } catch {}
  }
}

`
    : '';

  const fullChestSection = `${enchantHelperSection}${chestDataSection}${medievalLootSection}`;

  const chestRunnerLogic = `${
    hasChests
      ? `\n  for (const [rx, ry, rz, items] of CHEST_DATA) {\n    fillChest(dimension, origin, rx, ry, rz, items);\n  }`
      : ''
  }${
    hasMedievalLoot
      ? `\n  for (const [rx, ry, rz] of MEDIEVAL_LOOT_CHESTS) {\n    fillMedievalChest(dimension, origin, rx, ry, rz);\n  }`
      : ''
  }`;

  return `${imports}

const PALETTE = [
${paletteLines}
];

const BUILD_DATA = [
${bodyLines}
];

${fullChestSection}${setHelper}export function ${fnName}(dimension, origin) {
${runnerLogic}${chestRunnerLogic}
}

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id !== "builder:${safeCmd}") return;
  const source = event.sourceEntity;
  if (!source) return;

  const origin = {
    x: Math.floor(source.location.x) + 1,
    y: Math.floor(source.location.y),
    z: Math.floor(source.location.z) + 1,
  };

  system.run(() => {
    ${fnName}(source.dimension, origin);
  });
});
`;
}

export function sanitizeFileName(filename: string): string {
  return (
    filename
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'bedrock_build'
  );
}

export function downloadScriptFile(filename: string, content: string) {
  const safeName = sanitizeFileName(filename);
  const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.js`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
