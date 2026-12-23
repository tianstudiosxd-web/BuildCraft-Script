import {
  compileBlockForBedrock,
  isChestBlockIdCanonical,
  isContainerChestBlockIdCanonical,
} from './bedrockBlockCompiler';
import { toBedrockBlockId } from './bedrockIds';
import { isLivingSeaPlantId } from './blocks';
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
  return isChestBlockIdCanonical(getBaseBlockId(blockId));
}

function isContainerChestBlock(blockId: string): boolean {
  return isContainerChestBlockIdCanonical(getBaseBlockId(blockId));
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

interface CompiledEntry {
  x: number;
  y: number;
  z: number;
  blockId: string;
  phase: 0 | 1 | 2;
  noFill: boolean;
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
  phase: 0 | 1 | 2;
}

type BuildOp = BoxFillOp | SingleSetOp;

// Bedrock dimension.fillBlocks hard limit per BlockVolume call is 32,768 blocks.
const MAX_FILL_VOLUME = 32768;

function splitFillBox(op: BoxFillOp): BoxFillOp[] {
  const sx = op.x2 - op.x1 + 1;
  const sy = op.y2 - op.y1 + 1;
  const sz = op.z2 - op.z1 + 1;
  if (sx * sy * sz <= MAX_FILL_VOLUME) return [op];

  const out: BoxFillOp[] = [];
  const stack: BoxFillOp[] = [op];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const cx = cur.x2 - cur.x1 + 1;
    const cy = cur.y2 - cur.y1 + 1;
    const cz = cur.z2 - cur.z1 + 1;
    if (cx * cy * cz <= MAX_FILL_VOLUME) {
      out.push(cur);
      continue;
    }
    if (cy >= cx && cy >= cz && cy > 1) {
      const mid = cur.y1 + Math.floor((cur.y2 - cur.y1) / 2);
      stack.push({ ...cur, y1: mid + 1 });
      stack.push({ ...cur, y2: mid });
    } else if (cz >= cx && cz > 1) {
      const mid = cur.z1 + Math.floor((cur.z2 - cur.z1) / 2);
      stack.push({ ...cur, z1: mid + 1 });
      stack.push({ ...cur, z2: mid });
    } else if (cx > 1) {
      const mid = cur.x1 + Math.floor((cur.x2 - cur.x1) / 2);
      stack.push({ ...cur, x1: mid + 1 });
      stack.push({ ...cur, x2: mid });
    } else {
      out.push(cur);
    }
  }
  return out;
}

function isHangingPhase2Block(blockId: string): boolean {
  return (
    blockId.includes('hanging=true') ||
    blockId.startsWith('minecraft:weeping_vines') ||
    blockId.startsWith('minecraft:cave_vines') ||
    blockId.startsWith('minecraft:pale_hanging_moss') ||
    blockId.startsWith('minecraft:spore_blossom') ||
    blockId.startsWith('minecraft:hanging_roots')
  );
}

function compareCompiledEntries(a: CompiledEntry, b: CompiledEntry): number {
  if (a.phase !== b.phase) return a.phase - b.phase;
  if (a.phase === 2) {
    const hangA = isHangingPhase2Block(a.blockId);
    const hangB = isHangingPhase2Block(b.blockId);
    if (hangA !== hangB) return hangA ? 1 : -1;
    if (hangA && hangB) {
      return b.y - a.y || a.z - b.z || a.x - b.x;
    }
  }
  return a.y - b.y || a.z - b.z || a.x - b.x;
}

function compressBlocks(entries: CompiledEntry[]): BuildOp[] {
  const remaining = new Map<string, CompiledEntry>();
  for (const e of entries) {
    remaining.set(makeBlockKey(e.x, e.y, e.z), e);
  }

  // Strictly order by placement phase (0 solid -> 1 floor/multi-block -> 2 wall/ceiling attachments).
  // Standing structures place bottom-to-top; ceiling-hanging chains place top-to-bottom.
  const sorted = [...entries].sort(compareCompiledEntries);
  const ops: BuildOp[] = [];

  for (const start of sorted) {
    const startKey = makeBlockKey(start.x, start.y, start.z);
    if (!remaining.has(startKey)) continue;

    const { blockId, phase, noFill } = start;
    // Only merge simple, stateless Phase-0 structural blocks into BlockVolume fills.
    if (
      phase !== 0 ||
      noFill ||
      blockId.includes('[') ||
      isChestBlock(blockId)
    ) {
      remaining.delete(startKey);
      ops.push({ type: 'set', blockId, x: start.x, y: start.y, z: start.z, phase });
      continue;
    }

    const canMerge = (cell: CompiledEntry | undefined): boolean =>
      Boolean(cell && cell.blockId === blockId && cell.phase === 0 && !cell.noFill);

    let x2 = start.x;
    let y2 = start.y;
    let z2 = start.z;

    while (canMerge(remaining.get(makeBlockKey(x2 + 1, start.y, start.z)))) {
      x2++;
    }

    outerZ: while (true) {
      const nextZ = z2 + 1;
      for (let x = start.x; x <= x2; x++) {
        if (!canMerge(remaining.get(makeBlockKey(x, start.y, nextZ)))) {
          break outerZ;
        }
      }
      z2 = nextZ;
    }

    outerY: while (true) {
      const nextY = y2 + 1;
      for (let z = start.z; z <= z2; z++) {
        for (let x = start.x; x <= x2; x++) {
          if (!canMerge(remaining.get(makeBlockKey(x, nextY, z)))) {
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
      ops.push({ type: 'set', blockId, x: start.x, y: start.y, z: start.z, phase: 0 });
    } else {
      const boxes = splitFillBox({
        type: 'fill',
        blockId,
        x1: start.x,
        y1: start.y,
        z1: start.z,
        x2,
        y2,
        z2,
      });
      for (const box of boxes) ops.push(box);
    }
  }

  // Final guarantee: all Phase 0 ops first, then Phase 1, then Phase 2.
  ops.sort((a, b) => {
    const pa = a.type === 'fill' ? 0 : a.phase;
    const pb = b.type === 'fill' ? 0 : b.phase;
    return pa - pb;
  });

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
  const rawEntries = entriesFromMap(blocks);

  if (rawEntries.length === 0) {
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
  for (const e of rawEntries) {
    minX = Math.min(minX, e.x);
    minY = Math.min(minY, e.y);
    minZ = Math.min(minZ, e.z);
  }

  const uniqueBlocks = new Set<string>();
  let needsHelper = false;
  const compiledEntries: CompiledEntry[] = [];
  const blockEntryMap = new Map<string, BlockEntry>();

  for (const e of rawEntries) {
    blockEntryMap.set(makeBlockKey(e.x, e.y, e.z), e);
    const compiled = compileBlockForBedrock(e.blockId, e.x, e.y, e.z, blocks);
    const spec = compiled.scriptSpec;
    uniqueBlocks.add(spec);
    if (
      spec.includes('[') ||
      spec === 'minecraft:water' ||
      spec === 'minecraft:lava' ||
      isLivingSeaPlantId(spec) ||
      spec.endsWith('_door') ||
      spec.endsWith('_bed') ||
      spec === 'minecraft:bed' ||
      isChestBlock(spec) ||
      compiled.pottedPlantId !== undefined
    ) {
      needsHelper = true;
    }
    compiledEntries.push({
      x: e.x - minX,
      y: e.y - minY,
      z: e.z - minZ,
      blockId: spec,
      phase: compiled.phase,
      noFill: compiled.noFill,
    });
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
    ? compressBlocks(compiledEntries)
    : [...compiledEntries]
        .sort(compareCompiledEntries)
        .map((e) => ({ type: 'set', blockId: e.blockId, x: e.x, y: e.y, z: e.z, phase: e.phase }));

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
    ? `function resolvePermSafe(baseId, primaryStates, fallbackStates) {
  try {
    return BlockPermutation.resolve(baseId, primaryStates);
  } catch {}
  if (fallbackStates) {
    try {
      return BlockPermutation.resolve(baseId, fallbackStates);
    } catch {}
  }
  return null;
}

function placeBlock(dimension, location, spec) {
  const bracket = spec.indexOf("[");
  const baseId = bracket === -1 ? spec : spec.slice(0, bracket);
  const facingMatch = spec.match(/facing=(north|east|south|west|up|down)/);
  const wallMatch = spec.match(/wall=(floor|ceiling|north|east|south|west)/);
  const halfMatch = spec.match(/half=(bottom|top)/);
  const axisMatch = spec.match(/axis=(x|y|z)/);
  const openMatch = spec.match(/open=(true|false)/);
  const doubleMatch = spec.match(/double=(true|false)/);
  const hingeMatch = spec.match(/hinge=(left|right)/);
  const inWallMatch = spec.match(/in_wall=(true|false)/);
  const hangingMatch = spec.match(/hanging=(true|false)/);
  const attachedMatch = spec.match(/attached=(true|false)/);
  const vineBitsMatch = spec.match(/vine_bits=(\\d+)/);
  const railDirMatch = spec.match(/rail_direction=(\\d+)/);
  const litMatch = spec.match(/lit=(true|false)/);
  const extMatch = spec.match(/extinguished=(true|false)/);
  const doublePlantMatch = spec.match(/double_plant=(true|false)/);
  const ageMatch = spec.match(/age=(\\d+)/);
  const attachMatch = spec.match(/attachment=(standing|hanging|side)/);
  const depthMatch = spec.match(/depth=(\\d+)/);
  const waterloggedMatch = spec.match(/waterlogged=(water|flowing_water)/);
  const heightMatch = spec.match(/height=(\\d+)/);
  const candlesMatch = spec.match(/candles=(\\d+)/);
  const clusterCountMatch = spec.match(/cluster_count=(\\d+)/);
  const eggCountMatch = spec.match(/egg_count=(one_egg|two_egg|three_egg|four_egg)/);
  const growthMatch = spec.match(/growth=(\\d+)/);
  const thicknessMatch = spec.match(/thickness=(tip|frustum|middle|base|merge)/);

  const facing = facingMatch ? facingMatch[1] : "north";
  const wall = wallMatch ? wallMatch[1] : "floor";
  const half = halfMatch ? halfMatch[1] : "bottom";
  const axis = axisMatch ? axisMatch[1] : null;
  const open = openMatch ? openMatch[1] === "true" : false;
  const isDouble = doubleMatch ? doubleMatch[1] === "true" : false;
  const hingeRight = hingeMatch ? hingeMatch[1] === "right" : false;
  const inWall = inWallMatch ? inWallMatch[1] === "true" : false;
  const hanging = hangingMatch ? hangingMatch[1] === "true" : false;
  const attached = attachedMatch ? attachedMatch[1] === "true" : false;
  const lit = litMatch ? litMatch[1] === "true" : true;
  const extinguished = extMatch ? extMatch[1] === "true" : false;

  const dirMap = { north: 3, south: 2, west: 1, east: 0 };
  const doorDirMap = { east: 0, south: 1, west: 2, north: 3 };
  const hookDirMap = { south: 0, west: 1, north: 2, east: 3 };
  const cocoaDirMap = { north: 0, west: 1, south: 2, east: 3 };
  const torchDirMap = { floor: "top", east: "west", west: "east", south: "north", north: "south" };
  const buttonFaceMap = { floor: 1, ceiling: 0, north: 2, south: 3, west: 4, east: 5 };
  const ladderFaceMap = { north: 2, south: 3, west: 4, east: 5 };
  const groundSignDirMap = { south: 0, west: 4, north: 8, east: 12 };
  const bannerGroundDirMap = { north: 0, east: 4, south: 8, west: 12 };
  const blockFaceMap = { floor: "up", ceiling: "down", north: "north", south: "south", west: "west", east: "east" };
  const sixFaceMap = { down: 0, up: 1, north: 2, south: 3, west: 4, east: 5 };

  const block = dimension.getBlock(location);
  if (!block) return;

  try {
    if (baseId.endsWith("_door")) {
      const dir = doorDirMap[facing] ?? 3;
      const lower =
        resolvePermSafe(
          baseId,
          { direction: dir, upper_block_bit: false, open_bit: open, door_hinge_bit: hingeRight },
          { direction: dir, upper_block_bit: false, open_bit: open }
        ) ??
        resolvePermSafe(
          baseId,
          { "minecraft:cardinal_direction": facing, upper_block_bit: false, open_bit: open, door_hinge_bit: hingeRight },
          { "minecraft:cardinal_direction": facing, upper_block_bit: false, open_bit: open }
        );
      const upper =
        resolvePermSafe(
          baseId,
          { direction: dir, upper_block_bit: true, open_bit: open, door_hinge_bit: hingeRight },
          { direction: dir, upper_block_bit: true, open_bit: open }
        ) ??
        resolvePermSafe(
          baseId,
          { "minecraft:cardinal_direction": facing, upper_block_bit: true, open_bit: open, door_hinge_bit: hingeRight },
          { "minecraft:cardinal_direction": facing, upper_block_bit: true, open_bit: open }
        );
      const topBlock = dimension.getBlock({ x: location.x, y: location.y + 1, z: location.z });
      if (lower) block.setPermutation(lower);
      else dimension.setBlockType(location, baseId);
      if (topBlock && upper) topBlock.setPermutation(upper);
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
      const foot = resolvePermSafe(
        "minecraft:bed",
        { direction: cfg.dir, head_piece_bit: false, occupied_bit: false },
        { direction: cfg.dir, head_piece_bit: false }
      );
      const head = resolvePermSafe(
        "minecraft:bed",
        { direction: cfg.dir, head_piece_bit: true, occupied_bit: false },
        { direction: cfg.dir, head_piece_bit: true }
      );
      const headBlock = dimension.getBlock({ x: location.x + cfg.dx, y: location.y, z: location.z + cfg.dz });
      if (foot) block.setPermutation(foot);
      if (headBlock && head) headBlock.setPermutation(head);
      return;
    }

    const isWaterBlock = (b) => b && (b.typeId === "minecraft:water" || b.typeId === "minecraft:flowing_water");
    const placeStillLiquid = (loc, b, liquidName) => {
      try {
        dimension.runCommand("setblock " + loc.x + " " + loc.y + " " + loc.z + " " + liquidName);
      } catch {
        const perm = resolvePermSafe("minecraft:" + liquidName, { liquid_depth: 0 }, null);
        if (perm) b.setPermutation(perm);
        else dimension.setBlockType(loc, "minecraft:" + liquidName);
      }
    };
    const keepWaterlogged = (b) => {
      try {
        if (b && typeof b.setWaterlogged === "function") b.setWaterlogged(true);
      } catch {}
    };
    const isSeaPlant =
      baseId === "minecraft:seagrass" ||
      baseId === "minecraft:tall_seagrass" ||
      baseId === "minecraft:kelp" ||
      baseId === "minecraft:kelp_plant" ||
      (!baseId.startsWith("minecraft:dead_") &&
        ((baseId.endsWith("_coral") && !baseId.endsWith("_coral_block")) || baseId.endsWith("_coral_fan")));

    if (
      baseId === "minecraft:water" ||
      baseId === "minecraft:flowing_water" ||
      baseId === "minecraft:lava" ||
      baseId === "minecraft:flowing_lava"
    ) {
      const depth = depthMatch ? Math.max(0, Math.min(8, Number(depthMatch[1]))) : 0;
      const isStill = (baseId === "minecraft:water" || baseId === "minecraft:lava") && depth === 0;
      if (isStill) {
        placeStillLiquid(location, block, baseId.slice(10));
        return;
      }
      const perm = resolvePermSafe(baseId, { liquid_depth: depth }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:sea_pickle") {
      const wlKind = waterloggedMatch ? waterloggedMatch[1] : null;
      const wlDepth = depthMatch ? Math.max(0, Math.min(8, Number(depthMatch[1]))) : 0;
      const clusterCount = clusterCountMatch ? Math.max(0, Math.min(3, Number(clusterCountMatch[1]))) : 0;
      if (wlKind && !isWaterBlock(block)) {
        if (wlKind === "flowing_water") {
          const wPerm = resolvePermSafe("minecraft:flowing_water", { liquid_depth: wlDepth }, null);
          if (wPerm) block.setPermutation(wPerm);
          else dimension.setBlockType(location, "minecraft:flowing_water");
        } else {
          placeStillLiquid(location, block, "water");
        }
      }
      const perm = resolvePermSafe(
        baseId,
        { cluster_count: clusterCount, dead_bit: !wlKind },
        { cluster_count: clusterCount }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      if (wlKind) keepWaterlogged(block);
      return;
    }

    if (isSeaPlant) {
      const wlKind = waterloggedMatch ? waterloggedMatch[1] : null;
      const wlDepth = depthMatch ? Math.max(0, Math.min(8, Number(depthMatch[1]))) : 0;
      if (wlKind) {
        if (!isWaterBlock(block)) {
          if (wlKind === "flowing_water") {
            const wPerm = resolvePermSafe("minecraft:flowing_water", { liquid_depth: wlDepth }, null);
            if (wPerm) block.setPermutation(wPerm);
            else dimension.setBlockType(location, "minecraft:flowing_water");
          } else {
            placeStillLiquid(location, block, "water");
          }
        }
      } else if (!isWaterBlock(block)) {
        // Bare sea plants NEVER auto-add water: skip unless already inside water in Minecraft.
        return;
      }

      if (baseId === "minecraft:tall_seagrass") {
        const lower = resolvePermSafe("minecraft:seagrass", { sea_grass_type: "double_bot" }, null);
        const upper = resolvePermSafe("minecraft:seagrass", { sea_grass_type: "double_top" }, null);
        const topBlock = dimension.getBlock({ x: location.x, y: location.y + 1, z: location.z });
        if (lower) block.setPermutation(lower);
        else dimension.setBlockType(location, "minecraft:seagrass");
        keepWaterlogged(block);
        if (topBlock && upper && isWaterBlock(topBlock)) {
          topBlock.setPermutation(upper);
          keepWaterlogged(topBlock);
        }
        return;
      }

      if (baseId === "minecraft:seagrass") {
        const perm = resolvePermSafe("minecraft:seagrass", { sea_grass_type: "default" }, null);
        if (perm) block.setPermutation(perm);
        else dimension.setBlockType(location, "minecraft:seagrass");
        keepWaterlogged(block);
        return;
      }

      dimension.setBlockType(location, baseId);
      keepWaterlogged(block);
      return;
    }

    if (doublePlantMatch && doublePlantMatch[1] === "true") {
      const lower = resolvePermSafe(baseId, { upper_block_bit: false }, null);
      const upper = resolvePermSafe(baseId, { upper_block_bit: true }, null);
      const topBlock = dimension.getBlock({ x: location.x, y: location.y + 1, z: location.z });
      if (lower) block.setPermutation(lower);
      else dimension.setBlockType(location, baseId);
      if (topBlock && upper && topBlock.typeId === "minecraft:air") {
        topBlock.setPermutation(upper);
      }
      return;
    }

    if (baseId === "minecraft:torch" || baseId.endsWith("_torch")) {
      const torchDir = torchDirMap[wall] ?? "top";
      const perm = resolvePermSafe(baseId, { torch_facing_direction: torchDir }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:ladder") {
      const mountDir = wall !== "floor" && wall !== "ceiling" ? wall : facing;
      const perm = resolvePermSafe(baseId, { facing_direction: ladderFaceMap[mountDir] ?? 2 }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:vine") {
      const vineDirBits = { north: 1, east: 2, south: 4, west: 8 };
      const bits = vineBitsMatch ? Number(vineBitsMatch[1]) : (vineDirBits[wall] ?? vineDirBits[facing] ?? 4);
      const perm = resolvePermSafe(baseId, { vine_direction_bits: bits }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_wall_sign") || baseId === "minecraft:wall_banner") {
      const mountDir = wall !== "floor" && wall !== "ceiling" ? wall : facing;
      const perm = resolvePermSafe(baseId, { facing_direction: ladderFaceMap[mountDir] ?? 2 }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:standing_banner") {
      const perm = resolvePermSafe(baseId, { ground_sign_direction: bannerGroundDirMap[facing] ?? 0 }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_standing_sign")) {
      const perm = resolvePermSafe(baseId, { ground_sign_direction: groundSignDirMap[facing] ?? 8 }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_hanging_sign")) {
      const isWallMount = (wall !== "floor" && wall !== "ceiling") || baseId.endsWith("_wall_hanging_sign");
      const canonicalId = baseId.replace(/_wall_hanging_sign$/, "_hanging_sign");
      const dirKey = isWallMount ? (wall !== "floor" && wall !== "ceiling" ? wall : facing) : facing;
      const faceInt = ladderFaceMap[dirKey] ?? 2;
      const isHanging = isWallMount ? false : (hangingMatch ? hanging : true);
      const perm =
        resolvePermSafe(
          canonicalId,
          { facing_direction: faceInt, hanging: isHanging, attached_bit: false },
          { facing_direction: faceInt, hanging: isHanging }
        ) ??
        (isWallMount
          ? resolvePermSafe(
              canonicalId.replace(/_hanging_sign$/, "_wall_hanging_sign"),
              { facing_direction: faceInt },
              null
            )
          : null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, canonicalId);
      return;
    }

    if (baseId === "minecraft:lantern" || baseId === "minecraft:soul_lantern" || baseId.includes("copper_lantern")) {
      const perm = resolvePermSafe(baseId, { hanging }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_button")) {
      const face = buttonFaceMap[wall] ?? 1;
      const perm = resolvePermSafe(
        baseId,
        { facing_direction: face, button_pressed_bit: false },
        { facing_direction: face }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_stairs")) {
      const perm = resolvePermSafe(baseId, {
        weirdo_direction: dirMap[facing] ?? 3,
        upside_down_bit: half === "top",
      }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_double_slab") || baseId.includes("_double_cut_copper_slab")) {
      dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_slab")) {
      if (isDouble) {
        const doubleId = baseId.endsWith("_cut_copper_slab")
          ? baseId.replace(/_cut_copper_slab$/, "_double_cut_copper_slab")
          : baseId.replace(/_slab$/, "_double_slab");
        dimension.setBlockType(location, doubleId);
        return;
      }
      const perm = resolvePermSafe(baseId, {
        "minecraft:vertical_half": half === "top" ? "top" : "bottom",
      }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_trapdoor") || baseId === "minecraft:trapdoor") {
      const perm = resolvePermSafe(baseId, {
        direction: dirMap[facing] ?? 3,
        upside_down_bit: half === "top",
        open_bit: open,
      }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.endsWith("_fence_gate") || baseId === "minecraft:fence_gate") {
      const perm = resolvePermSafe(
        baseId,
        { "minecraft:cardinal_direction": facing, open_bit: open, in_wall_bit: inWall },
        { "minecraft:cardinal_direction": facing, open_bit: open }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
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
      const ldir = leverMap[wall] ?? "up_north_south";
      const perm = resolvePermSafe(
        baseId,
        { lever_direction: ldir, open_bit: open },
        { lever_direction: ldir }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (
      baseId === "minecraft:piston" ||
      baseId === "minecraft:sticky_piston" ||
      baseId === "minecraft:dispenser" ||
      baseId === "minecraft:dropper" ||
      baseId === "minecraft:barrel" ||
      baseId === "minecraft:crafter" ||
      baseId === "minecraft:shulker_box" ||
      baseId.endsWith("_shulker_box") ||
      baseId === "minecraft:command_block" ||
      baseId === "minecraft:repeating_command_block" ||
      baseId === "minecraft:chain_command_block" ||
      baseId === "minecraft:jigsaw"
    ) {
      const perm = resolvePermSafe(baseId, { facing_direction: sixFaceMap[facing] ?? 1 }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:hopper") {
      const hopperDir = facingMatch ? (sixFaceMap[facing] ?? 0) : 0;
      const perm = resolvePermSafe(baseId, { facing_direction: hopperDir }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId.includes("amethyst_bud") || baseId === "minecraft:amethyst_cluster") {
      const perm = resolvePermSafe(
        baseId,
        { "minecraft:block_face": blockFaceMap[wall] ?? "up" },
        { facing_direction: buttonFaceMap[wall] ?? 1 }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:lightning_rod" || baseId === "minecraft:end_rod") {
      const perm = resolvePermSafe(
        baseId,
        { facing_direction: buttonFaceMap[wall] ?? 1 },
        { "minecraft:block_face": blockFaceMap[wall] ?? "up" }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:tripwire_hook") {
      const hookDirKey = wall === "floor" || wall === "ceiling" ? facing : wall;
      const dir = hookDirMap[hookDirKey] ?? 2;
      const perm = resolvePermSafe(
        baseId,
        { direction: dir, attached_bit: attached, powered_bit: false },
        { direction: dir }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:trip_wire" || baseId === "minecraft:tripwire") {
      dimension.setBlockType(location, "minecraft:trip_wire");
      return;
    }

    if (baseId === "minecraft:cocoa") {
      const dir = cocoaDirMap[facing] ?? 0;
      const age = ageMatch ? Number(ageMatch[1]) : 2;
      const perm = resolvePermSafe(baseId, { direction: dir, age }, { direction: dir });
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:end_portal_frame") {
      const perm = resolvePermSafe(
        baseId,
        { "minecraft:cardinal_direction": facing, end_portal_eye_bit: false },
        { "minecraft:cardinal_direction": facing }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (
      baseId === "minecraft:rail" ||
      baseId === "minecraft:golden_rail" ||
      baseId === "minecraft:detector_rail" ||
      baseId === "minecraft:activator_rail"
    ) {
      const railDir = railDirMatch ? Number(railDirMatch[1]) : (facing === "east" || facing === "west" ? 1 : 0);
      const perm = resolvePermSafe(baseId, { rail_direction: railDir }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:observer") {
      const perm = resolvePermSafe(baseId, { "minecraft:facing_direction": facing }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:campfire" || baseId === "minecraft:soul_campfire") {
      const perm = resolvePermSafe(
        baseId,
        { "minecraft:cardinal_direction": facing, extinguished },
        { "minecraft:cardinal_direction": facing }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:candle" || (baseId.endsWith("_candle") && !baseId.endsWith("candle_cake"))) {
      const candleCnt = candlesMatch ? Math.max(0, Math.min(3, Number(candlesMatch[1]))) : 0;
      const perm = resolvePermSafe(baseId, { lit, candles: candleCnt }, { lit });
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:snow_layer") {
      const snowHeight = heightMatch ? Math.max(0, Math.min(7, Number(heightMatch[1]))) : 0;
      const perm = resolvePermSafe(baseId, { height: snowHeight, covered_bit: false }, { height: snowHeight });
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:turtle_egg") {
      const eggCount = eggCountMatch ? eggCountMatch[1] : "one_egg";
      const perm = resolvePermSafe(
        baseId,
        { turtle_egg_count: eggCount, cracked_state: "no_cracks" },
        { turtle_egg_count: eggCount }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (
      baseId === "minecraft:pink_petals" ||
      baseId === "minecraft:wildflowers" ||
      baseId === "minecraft:leaf_litter"
    ) {
      const growth = growthMatch ? Math.max(0, Math.min(3, Number(growthMatch[1]))) : 0;
      const perm = resolvePermSafe(
        baseId,
        { growth, "minecraft:cardinal_direction": facing },
        { growth }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (baseId === "minecraft:pointed_dripstone") {
      const wlKind = waterloggedMatch ? waterloggedMatch[1] : null;
      const wlDepth = depthMatch ? Math.max(0, Math.min(8, Number(depthMatch[1]))) : 0;
      if (wlKind && !isWaterBlock(block)) {
        if (wlKind === "flowing_water") {
          const wPerm = resolvePermSafe("minecraft:flowing_water", { liquid_depth: wlDepth }, null);
          if (wPerm) block.setPermutation(wPerm);
          else dimension.setBlockType(location, "minecraft:flowing_water");
        } else {
          placeStillLiquid(location, block, "water");
        }
      }
      const thick = thicknessMatch ? thicknessMatch[1] : "tip";
      const isHanging = hangingMatch ? hanging : false;
      const perm = resolvePermSafe(
        baseId,
        { dripstone_thickness: thick, hanging: isHanging },
        { hanging: isHanging }
      );
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      if (wlKind) keepWaterlogged(block);
      return;
    }

    if (baseId === "minecraft:bell" || baseId === "minecraft:grindstone") {
      const attachment = attachMatch ? attachMatch[1] : (wall === "ceiling" ? "hanging" : wall === "floor" ? "standing" : "side");
      const dir = hookDirMap[facing] ?? 2;
      const perm = resolvePermSafe(baseId, { direction: dir, attachment }, { direction: dir });
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (axis) {
      const perm = resolvePermSafe(baseId, { pillar_axis: axis }, null);
      if (perm) block.setPermutation(perm);
      else dimension.setBlockType(location, baseId);
      return;
    }

    if (bracket === -1) {
      dimension.setBlockType(location, baseId);
      return;
    }

    const perm = resolvePermSafe(baseId, { "minecraft:cardinal_direction": facing }, null);
    if (perm) block.setPermutation(perm);
    else dimension.setBlockType(location, baseId);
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
      try {
        dimension.fillBlocks(volume, blockType, { ignoreChunkBoundErrors: true });
      } catch {
        for (let y = y1; y <= y2; y++) {
          for (let z = z1; z <= z2; z++) {
            for (let x = x1; x <= x2; x++) {
              dimension.setBlockType({ x: origin.x + x, y: origin.y + y, z: origin.z + z }, blockType);
            }
          }
        }
      }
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
    if (attempt < 20) {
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
    if (attempt < 20) {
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
