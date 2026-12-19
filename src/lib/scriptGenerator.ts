import { parseBlockSpec } from './blocks';

export type ScriptMode = 'compact' | 'detailed';

export interface BlockEntry {
  x: number;
  y: number;
  z: number;
  blockId: string;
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
    return { x, y, z, blockId };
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
    // Do not merge blocks with orientation/wall states or 2-block-tall doors
    if (blockId.includes('[') || blockId.endsWith('_door')) {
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
  return /^[0-9]/.test(cleaned) ? `build_${cleaned}` : `build_${cleaned}`;
}

export function generateBedrockScript(options: {
  title: string;
  commandName: string;
  blocks: Record<string, string>;
  mode: ScriptMode;
}): string {
  const { title, commandName, blocks, mode } = options;
  const safeCmd = sanitizeCommandName(commandName);
  const fnName = sanitizeFunctionName(title);
  const entries = entriesFromMap(blocks);

  if (entries.length === 0) {
    return `import { system, BlockVolume } from "@minecraft/server";

/**
 * Project     : ${title}
 * Total Blocks: 0
 * Trigger     : /scriptevent builder:${safeCmd}
 *
 * Click the 3D grid to start placing blocks.
 */
export function ${fnName}(dimension, origin) {
  // No blocks placed in the builder yet.
  void dimension;
  void origin;
  void BlockVolume;
}

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id !== "builder:${safeCmd}") return;
  const entity = event.sourceEntity;
  if (!entity) return;

  const origin = {
    x: Math.floor(entity.location.x),
    y: Math.floor(entity.location.y),
    z: Math.floor(entity.location.z),
  };
  ${fnName}(entity.dimension, origin);
});
`;
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  const uniqueBlocks = new Set<string>();
  let needsHelper = false;
  for (const e of entries) {
    minX = Math.min(minX, e.x);
    minY = Math.min(minY, e.y);
    minZ = Math.min(minZ, e.z);
    maxX = Math.max(maxX, e.x);
    maxY = Math.max(maxY, e.y);
    maxZ = Math.max(maxZ, e.z);
    uniqueBlocks.add(e.blockId);
    if (e.blockId.includes('[') || e.blockId.endsWith('_door')) needsHelper = true;
  }

  const sizeX = maxX - minX + 1;
  const sizeY = maxY - minY + 1;
  const sizeZ = maxZ - minZ + 1;

  const normalized = entries.map((e) => ({
    x: e.x - minX,
    y: e.y - minY,
    z: e.z - minZ,
    blockId: e.blockId,
  }));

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
  const imports = `import { ${importParts.join(', ')} } from "@minecraft/server";`;

  const paletteList = [...uniqueBlocks].sort();
  const paletteMap = new Map(paletteList.map((id, idx) => [id, idx]));

  const paletteLines = paletteList
    .map((id, idx) => `  "${id}", // [${idx}]`)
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
  const facing = facingMatch ? facingMatch[1] : "north";
  const wall = wallMatch ? wallMatch[1] : "floor";
  const half = halfMatch ? halfMatch[1] : "bottom";

  const dirMap = { north: 3, south: 2, west: 1, east: 0 };
  const doorDirMap = { east: 0, south: 1, west: 2, north: 3 };
  // Bedrock torch_facing_direction points from wall toward open space opposite attachment
  const torchDirMap = { floor: "top", east: "west", west: "east", south: "north", north: "south" };
  const buttonFaceMap = { floor: 1, ceiling: 0, south: 2, north: 3, east: 4, west: 5 };
  const sixFaceMap = { down: 0, up: 1, north: 2, south: 3, west: 4, east: 5 };

  const block = dimension.getBlock(location);
  if (!block) return;

  try {
    if (baseId.endsWith("_door")) {
      const upper = dimension.getBlock({ x: location.x, y: location.y + 1, z: location.z });
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: doorDirMap[facing] ?? 3, upper_block_bit: false }));
      if (upper) {
        upper.setPermutation(BlockPermutation.resolve(baseId, { direction: doorDirMap[facing] ?? 3, upper_block_bit: true }));
      }
      return;
    }

    if (baseId.endsWith("_torch")) {
      const torchDir = torchDirMap[wall] ?? "top";
      block.setPermutation(BlockPermutation.resolve(baseId, { torch_facing_direction: torchDir }));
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

    if (baseId === "minecraft:lever") {
      const leverMap = { floor: "up_north_south", ceiling: "down_north_south", north: "north", south: "south", east: "east", west: "west" };
      block.setPermutation(BlockPermutation.resolve(baseId, { lever_direction: leverMap[wall] ?? "up_north_south" }));
      return;
    }

    if (
      baseId === "minecraft:piston" ||
      baseId === "minecraft:sticky_piston" ||
      baseId === "minecraft:dispenser" ||
      baseId === "minecraft:dropper"
    ) {
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: sixFaceMap[facing] ?? 1 }));
      return;
    }

    if (baseId === "minecraft:observer") {
      block.setPermutation(BlockPermutation.resolve(baseId, { "minecraft:facing_direction": facing }));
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

  const uniqueBaseIds = new Set(paletteList.map((p) => parseBlockSpec(p).baseId)).size;

  return `${imports}

/**
 * Project     : ${title}
 * Export Mode : ${mode === 'compact' ? 'Compact (fillBlocks + setBlockType)' : 'Detailed (setBlockType)'}
 * Total Blocks: ${entries.length} (${uniqueBaseIds} unique block types)
 * Dimensions  : ${sizeX} x ${sizeY} x ${sizeZ} (X x Y x Z)
 * Operations  : ${ops.length}
 * MC Command  : /scriptevent builder:${safeCmd}
 */

const PALETTE = [
${paletteLines}
];

// Format: [paletteIndex, x, y, z]${hasFillOp ? ' or [paletteIndex, x1, y1, z1, x2, y2, z2]' : ''}
const BUILD_DATA = [
${bodyLines}
];

${setHelper}export function ${fnName}(dimension, origin) {
${runnerLogic}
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
    if (typeof source.sendMessage === "function") {
      source.sendMessage(\`§a[BedrockCraft]§r Built "${title}" (${entries.length} blocks).\`);
    }
  });
});
`;
}

export function downloadScriptFile(filename: string, content: string) {
  const safeName = filename
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'bedrock_build';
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
