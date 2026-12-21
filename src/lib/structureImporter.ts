import type { ChestSlotItem } from './projects';
import type { ExportFormat } from './mcstructureGenerator';
import { makeEnchantedBookKey, type ItemEnchantment } from './enchantments';
import { sanitizeCommandName } from './scriptGenerator';

export const UNSUPPORTED_FORMAT_ERROR = 'this format not supported';
const MAX_IMPORT_BYTES = 20 * 1024 * 1024;
const GRID_MIN_XZ = -24;
const GRID_MAX_XZ = 23;
const GRID_MIN_Y = 0;
const GRID_MAX_Y = 31;

export interface ImportedStructure {
  format: ExportFormat;
  title: string;
  commandName: string;
  blocks: Record<string, string>;
  chestInventories: Record<string, (ChestSlotItem | null)[]>;
  blockCount: number;
  clippedCount: number;
}

export function getImportFileFormat(fileName: string): ExportFormat | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.js')) return 'js';
  if (lower.endsWith('.mcstructure')) return 'mcstructure';
  return null;
}

function titleFromFileName(fileName: string): string {
  const base = fileName.replace(/\.(js|mcstructure)$/i, '').replace(/[_-]+/g, ' ').trim();
  if (!base) return 'Imported Build';
  return base.slice(0, 60);
}

function centerAndClampBlocks(
  rawEntries: Array<[number, number, number, string]>,
): {
  blocks: Record<string, string>;
  dx: number;
  dy: number;
  dz: number;
  minX: number;
  minY: number;
  minZ: number;
  clippedCount: number;
} {
  if (rawEntries.length === 0) {
    return {
      blocks: {},
      dx: 0,
      dy: 0,
      dz: 0,
      minX: 0,
      minY: 0,
      minZ: 0,
      clippedCount: 0,
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const [x, y, z] of rawEntries) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const dx = -Math.round((minX + maxX) / 2);
  const dy = -minY;
  const dz = -Math.round((minZ + maxZ) / 2);

  const blocks: Record<string, string> = {};
  let clippedCount = 0;

  for (const [x, y, z, spec] of rawEntries) {
    const tx = x + dx;
    const ty = y + dy;
    const tz = z + dz;
    if (
      tx < GRID_MIN_XZ ||
      tx > GRID_MAX_XZ ||
      ty < GRID_MIN_Y ||
      ty > GRID_MAX_Y ||
      tz < GRID_MIN_XZ ||
      tz > GRID_MAX_XZ
    ) {
      clippedCount++;
      continue;
    }
    blocks[`${tx},${ty},${tz}`] = spec;
  }

  return { blocks, dx, dy, dz, minX, minY, minZ, clippedCount };
}

/**
 * Safely extracts a balanced JS array literal following a `const <name> =` declaration
 * and converts it to strict JSON without using eval() or Function().
 */
function extractJsArrayLiteral(source: string, varName: string): unknown[] | null {
  const declRe = new RegExp(`(?:const|let|var)\\s+${varName}\\s*=\\s*\\[`);
  const match = declRe.exec(source);
  if (!match) return null;

  const startIdx = source.indexOf('[', match.index);
  if (startIdx === -1) return null;

  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;
  let escaped = false;
  let endIdx = -1;

  for (let i = startIdx; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0) {
        endIdx = i;
        break;
      }
    }
  }

  if (endIdx === -1) return null;
  const raw = source.slice(startIdx, endIdx + 1);

  // Convert JS array literal -> valid JSON (strip comments, convert single quotes, remove trailing commas)
  let out = '';
  inSingle = false;
  inDouble = false;
  inLineComment = false;
  inBlockComment = false;
  escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        out += ch;
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inDouble) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inSingle) {
      if (escaped) {
        out += ch === "'" ? "'" : `\\${ch}`;
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        out += '\\"';
      } else if (ch === "'") {
        out += '"';
        inSingle = false;
      } else {
        out += ch;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      out += ch;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      out += '"';
      continue;
    }
    out += ch;
  }

  // Remove trailing commas outside quotes
  const cleaned = out.replace(/,\s*([}\]])/g, '$1');
  const parsed: unknown = JSON.parse(cleaned);
  return Array.isArray(parsed) ? parsed : null;
}

function parseJsStructureText(source: string, fileName: string): ImportedStructure {
  const paletteRaw = extractJsArrayLiteral(source, 'PALETTE');
  const buildRaw = extractJsArrayLiteral(source, 'BUILD_DATA');

  if (!paletteRaw || !buildRaw) {
    throw new Error('Invalid .js structure file (missing PALETTE or BUILD_DATA).');
  }

  const palette: string[] = paletteRaw.map((entry) =>
    typeof entry === 'string' ? entry : '',
  );

  const rawEntries: Array<[number, number, number, string]> = [];

  for (const entry of buildRaw) {
    if (!Array.isArray(entry)) continue;
    const idx = Number(entry[0]);
    const spec = palette[idx];
    if (!spec || spec === 'minecraft:air' || spec === 'air') continue;

    if (entry.length === 7) {
      const x1 = Math.trunc(Number(entry[1]));
      const y1 = Math.trunc(Number(entry[2]));
      const z1 = Math.trunc(Number(entry[3]));
      const x2 = Math.trunc(Number(entry[4]));
      const y2 = Math.trunc(Number(entry[5]));
      const z2 = Math.trunc(Number(entry[6]));
      if ([x1, y1, z1, x2, y2, z2].some(Number.isNaN)) continue;

      const sx = Math.min(x1, x2);
      const ex = Math.max(x1, x2);
      const sy = Math.min(y1, y2);
      const ey = Math.max(y1, y2);
      const sz = Math.min(z1, z2);
      const ez = Math.max(z1, z2);

      // Guard against malformed huge volumes
      const volumeSize = (ex - sx + 1) * (ey - sy + 1) * (ez - sz + 1);
      if (volumeSize > 100000) continue;

      for (let x = sx; x <= ex; x++) {
        for (let y = sy; y <= ey; y++) {
          for (let z = sz; z <= ez; z++) {
            rawEntries.push([x, y, z, spec]);
          }
        }
      }
    } else if (entry.length >= 4) {
      const x = Math.trunc(Number(entry[1]));
      const y = Math.trunc(Number(entry[2]));
      const z = Math.trunc(Number(entry[3]));
      if ([x, y, z].some(Number.isNaN)) continue;
      rawEntries.push([x, y, z, spec]);
    }
  }

  if (rawEntries.length === 0) {
    throw new Error('No blocks found in this .js file.');
  }

  const { blocks, dx, dy, dz, minX, minY, minZ, clippedCount } = centerAndClampBlocks(rawEntries);
  const blockCount = Object.keys(blocks).length;
  if (blockCount === 0) {
    throw new Error('Structure could not be placed inside the 48×32×48 grid.');
  }

  const chestInventories: Record<string, (ChestSlotItem | null)[]> = {};
  const chestRaw = extractJsArrayLiteral(source, 'CHEST_DATA');
  if (chestRaw) {
    for (const row of chestRaw) {
      if (!Array.isArray(row) || row.length < 4) continue;
      const rx = Math.trunc(Number(row[0]));
      const ry = Math.trunc(Number(row[1]));
      const rz = Math.trunc(Number(row[2]));
      const itemsRaw = row[3];
      if ([rx, ry, rz].some(Number.isNaN) || !Array.isArray(itemsRaw)) continue;

      const tx = minX + rx + dx;
      const ty = minY + ry + dy;
      const tz = minZ + rz + dz;
      const key = `${tx},${ty},${tz}`;
      if (!(key in blocks)) continue;

      let maxSlot = 26;
      const slotItems: Array<{ slot: number; item: ChestSlotItem }> = [];
      for (const entry of itemsRaw) {
        if (!Array.isArray(entry) || entry.length < 3) continue;
        const slot = Math.trunc(Number(entry[0]));
        const rawItemId = typeof entry[1] === 'string' ? entry[1].replace(/^minecraft:/, '') : '';
        const count = Math.max(1, Math.min(64, Math.trunc(Number(entry[2])) || 1));
        if (Number.isNaN(slot) || slot < 0 || slot >= 54 || !rawItemId) continue;

        let enchantments: ItemEnchantment[] | undefined;
        if (Array.isArray(entry[3])) {
          const valid: ItemEnchantment[] = [];
          for (const e of entry[3]) {
            if (
              Array.isArray(e) &&
              typeof e[0] === 'string' &&
              Number.isFinite(Number(e[1])) &&
              Number(e[1]) >= 1
            ) {
              valid.push({
                id: e[0].replace(/^minecraft:/, ''),
                level: Math.trunc(Number(e[1])),
              });
            }
          }
          if (valid.length > 0) enchantments = valid;
        }

        const itemId =
          rawItemId === 'enchanted_book' && enchantments && enchantments.length === 1
            ? makeEnchantedBookKey(enchantments[0].id, enchantments[0].level)
            : rawItemId;

        if (slot > maxSlot) maxSlot = 53;
        slotItems.push({
          slot,
          item: {
            id: itemId,
            count,
            ...(enchantments ? { enchantments } : {}),
          },
        });
      }

      if (slotItems.length > 0) {
        const arr = new Array<ChestSlotItem | null>(maxSlot + 1).fill(null);
        for (const { slot, item } of slotItems) {
          arr[slot] = item;
        }
        chestInventories[key] = arr;
      }
    }
  }

  const eventMatch = source.match(/event\.id\s*!==\s*["']builder:([^"']+)["']/);
  const fnMatch = source.match(/export\s+function\s+build_([a-zA-Z0-9_]+)/);
  const rawCmd = eventMatch?.[1] || fnMatch?.[1] || titleFromFileName(fileName);
  const commandName = sanitizeCommandName(rawCmd) || 'imported_build';
  const title = titleFromFileName(fileName);

  return {
    format: 'js',
    title,
    commandName,
    blocks,
    chestInventories,
    blockCount,
    clippedCount,
  };
}

// ---------------------------------------------------------------------------
// Little-Endian Bedrock NBT (.mcstructure) Binary Reader
// ---------------------------------------------------------------------------

const TAG_END = 0;
const TAG_BYTE = 1;
const TAG_SHORT = 2;
const TAG_INT = 3;
const TAG_LONG = 4;
const TAG_FLOAT = 5;
const TAG_DOUBLE = 6;
const TAG_BYTE_ARRAY = 7;
const TAG_STRING = 8;
const TAG_LIST = 9;
const TAG_COMPOUND = 10;
const TAG_INT_ARRAY = 11;
const TAG_LONG_ARRAY = 12;

type NbtValue =
  | number
  | bigint
  | string
  | Uint8Array
  | Int32Array
  | BigInt64Array
  | NbtValue[]
  | NbtCompound;

interface NbtCompound {
  [key: string]: NbtValue;
}

class NbtReaderLE {
  private view: DataView;
  private bytes: Uint8Array;
  private offset = 0;
  private decoder = new TextDecoder('utf-8');

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    this.bytes = new Uint8Array(buffer);
  }

  private ensure(count: number) {
    if (this.offset + count > this.bytes.byteLength) {
      throw new Error('Unexpected end of .mcstructure NBT data.');
    }
  }

  readByte(): number {
    this.ensure(1);
    const v = this.view.getInt8(this.offset);
    this.offset += 1;
    return v;
  }

  readUByte(): number {
    this.ensure(1);
    const v = this.view.getUint8(this.offset);
    this.offset += 1;
    return v;
  }

  readShort(): number {
    this.ensure(2);
    const v = this.view.getInt16(this.offset, true);
    this.offset += 2;
    return v;
  }

  readUShort(): number {
    this.ensure(2);
    const v = this.view.getUint16(this.offset, true);
    this.offset += 2;
    return v;
  }

  readInt(): number {
    this.ensure(4);
    const v = this.view.getInt32(this.offset, true);
    this.offset += 4;
    return v;
  }

  readLong(): bigint {
    this.ensure(8);
    const v = this.view.getBigInt64(this.offset, true);
    this.offset += 8;
    return v;
  }

  readFloat(): number {
    this.ensure(4);
    const v = this.view.getFloat32(this.offset, true);
    this.offset += 4;
    return v;
  }

  readDouble(): number {
    this.ensure(8);
    const v = this.view.getFloat64(this.offset, true);
    this.offset += 8;
    return v;
  }

  readString(): string {
    const len = this.readUShort();
    this.ensure(len);
    const slice = this.bytes.subarray(this.offset, this.offset + len);
    this.offset += len;
    return this.decoder.decode(slice);
  }

  readTagPayload(tagType: number): NbtValue {
    switch (tagType) {
      case TAG_BYTE:
        return this.readByte();
      case TAG_SHORT:
        return this.readShort();
      case TAG_INT:
        return this.readInt();
      case TAG_LONG:
        return this.readLong();
      case TAG_FLOAT:
        return this.readFloat();
      case TAG_DOUBLE:
        return this.readDouble();
      case TAG_BYTE_ARRAY: {
        const len = this.readInt();
        if (len < 0) throw new Error('Invalid NBT byte array length.');
        this.ensure(len);
        const out = this.bytes.slice(this.offset, this.offset + len);
        this.offset += len;
        return out;
      }
      case TAG_STRING:
        return this.readString();
      case TAG_LIST: {
        const itemType = this.readUByte();
        const len = this.readInt();
        if (len < 0) throw new Error('Invalid NBT list length.');
        const list: NbtValue[] = new Array(len);
        for (let i = 0; i < len; i++) {
          list[i] = this.readTagPayload(itemType);
        }
        return list;
      }
      case TAG_COMPOUND: {
        const obj: NbtCompound = {};
        while (this.offset < this.bytes.byteLength) {
          const childType = this.readUByte();
          if (childType === TAG_END) break;
          const name = this.readString();
          obj[name] = this.readTagPayload(childType);
        }
        return obj;
      }
      case TAG_INT_ARRAY: {
        const len = this.readInt();
        if (len < 0) throw new Error('Invalid NBT int array length.');
        this.ensure(len * 4);
        const arr = new Int32Array(len);
        for (let i = 0; i < len; i++) {
          arr[i] = this.view.getInt32(this.offset, true);
          this.offset += 4;
        }
        return arr;
      }
      case TAG_LONG_ARRAY: {
        const len = this.readInt();
        if (len < 0) throw new Error('Invalid NBT long array length.');
        this.ensure(len * 8);
        const arr = new BigInt64Array(len);
        for (let i = 0; i < len; i++) {
          arr[i] = this.view.getBigInt64(this.offset, true);
          this.offset += 8;
        }
        return arr;
      }
      default:
        throw new Error(`Unsupported NBT tag type: ${tagType}`);
    }
  }

  readRoot(): NbtCompound {
    const rootType = this.readUByte();
    if (rootType !== TAG_COMPOUND) {
      throw new Error('Invalid .mcstructure root tag.');
    }
    this.readString(); // root name (usually empty)
    return this.readTagPayload(TAG_COMPOUND) as NbtCompound;
  }
}

const REV_DIR_MAP: Record<number, string> = { 0: 'east', 1: 'west', 2: 'south', 3: 'north' };
const REV_DOOR_DIR_MAP: Record<number, string> = { 0: 'east', 1: 'south', 2: 'west', 3: 'north' };
const REV_HOOK_DIR_MAP: Record<number, string> = { 0: 'south', 1: 'west', 2: 'north', 3: 'east' };
const REV_BED_DIR_MAP: Record<number, string> = { 0: 'south', 1: 'west', 2: 'north', 3: 'east' };
const REV_TORCH_DIR_MAP: Record<string, string> = {
  top: 'floor',
  west: 'east',
  east: 'west',
  north: 'south',
  south: 'north',
};
const REV_BUTTON_FACE_MAP: Record<number, string> = {
  0: 'ceiling',
  1: 'floor',
  2: 'south',
  3: 'north',
  4: 'east',
  5: 'west',
};
const REV_SIX_FACE_MAP: Record<number, string> = {
  0: 'down',
  1: 'up',
  2: 'north',
  3: 'south',
  4: 'west',
  5: 'east',
};

function convertBedrockPaletteEntry(entry: NbtCompound): string | null {
  const rawName = typeof entry.name === 'string' ? entry.name : '';
  if (!rawName || rawName === 'minecraft:air' || rawName === 'air') return null;

  const baseId = rawName.startsWith('minecraft:') ? rawName : `minecraft:${rawName}`;
  const states =
    entry.states && typeof entry.states === 'object' && !Array.isArray(entry.states)
      ? (entry.states as NbtCompound)
      : {};

  // Skip upper halves of double-block doors and head pieces of beds (app expands them automatically)
  if (baseId.endsWith('_door') && Number(states.upper_block_bit ?? 0) !== 0) {
    return null;
  }
  if ((baseId === 'minecraft:bed' || baseId.endsWith('_bed')) && Number(states.head_piece_bit ?? 0) !== 0) {
    return null;
  }

  const normalizedId = baseId === 'minecraft:trip_wire' ? 'minecraft:tripwire' : baseId;
  const props: string[] = [];

  if (normalizedId.endsWith('_door')) {
    const facing = REV_DOOR_DIR_MAP[Number(states.direction ?? 3)] ?? 'north';
    if (facing !== 'north') props.push(`facing=${facing}`);
    if (Number(states.open_bit ?? 0) !== 0) props.push('open=true');
  } else if (normalizedId === 'minecraft:bed' || normalizedId.endsWith('_bed')) {
    const facing = REV_BED_DIR_MAP[Number(states.direction ?? 2)] ?? 'north';
    if (facing !== 'north') props.push(`facing=${facing}`);
  } else if (normalizedId === 'minecraft:torch' || normalizedId.endsWith('_torch')) {
    const tdir = String(states.torch_facing_direction ?? 'top');
    const wall = REV_TORCH_DIR_MAP[tdir] ?? 'floor';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId.endsWith('_button')) {
    const wall = REV_BUTTON_FACE_MAP[Number(states.facing_direction ?? 1)] ?? 'floor';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId.endsWith('_stairs')) {
    const facing = REV_DIR_MAP[Number(states.weirdo_direction ?? 3)] ?? 'north';
    const isTop = Number(states.upside_down_bit ?? 0) !== 0;
    if (facing !== 'north') props.push(`facing=${facing}`);
    if (isTop) props.push('half=top');
  } else if (normalizedId.endsWith('_slab')) {
    const vhalf = String(states['minecraft:vertical_half'] ?? 'bottom');
    if (vhalf === 'top') props.push('half=top');
  } else if (normalizedId.endsWith('_trapdoor')) {
    const facing = REV_DIR_MAP[Number(states.direction ?? 3)] ?? 'north';
    const isTop = Number(states.upside_down_bit ?? 0) !== 0;
    const isOpen = Number(states.open_bit ?? 0) !== 0;
    if (facing !== 'north') props.push(`facing=${facing}`);
    if (isTop) props.push('half=top');
    if (isOpen) props.push('open=true');
  } else if (normalizedId === 'minecraft:lever') {
    const ldir = String(states.lever_direction ?? 'up_north_south');
    if (ldir === 'up_east_west') {
      props.push('facing=east');
    } else if (ldir === 'down_north_south') {
      props.push('wall=ceiling');
    } else if (ldir === 'down_east_west') {
      props.push('facing=east', 'wall=ceiling');
    } else if (ldir === 'north' || ldir === 'south' || ldir === 'east' || ldir === 'west') {
      props.push(`wall=${ldir}`);
    }
  } else if (
    normalizedId === 'minecraft:piston' ||
    normalizedId === 'minecraft:sticky_piston' ||
    normalizedId === 'minecraft:dispenser' ||
    normalizedId === 'minecraft:dropper' ||
    normalizedId === 'minecraft:barrel' ||
    normalizedId === 'minecraft:hopper' ||
    normalizedId === 'minecraft:command_block' ||
    normalizedId === 'minecraft:repeating_command_block' ||
    normalizedId === 'minecraft:chain_command_block' ||
    normalizedId === 'minecraft:jigsaw'
  ) {
    const f = REV_SIX_FACE_MAP[Number(states.facing_direction ?? 1)] ?? 'north';
    if (f !== 'north') props.push(`facing=${f}`);
  } else if (
    normalizedId === 'minecraft:lightning_rod' ||
    normalizedId === 'minecraft:end_rod' ||
    normalizedId.includes('amethyst_bud') ||
    normalizedId === 'minecraft:amethyst_cluster'
  ) {
    const wall = REV_BUTTON_FACE_MAP[Number(states.facing_direction ?? 1)] ?? 'floor';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId === 'minecraft:tripwire_hook') {
    const dir = REV_HOOK_DIR_MAP[Number(states.direction ?? 2)] ?? 'north';
    if (dir !== 'floor') props.push(`wall=${dir}`);
  } else if (normalizedId === 'minecraft:cocoa' || normalizedId === 'minecraft:end_portal_frame') {
    const facing = REV_DIR_MAP[Number(states.direction ?? 3)] ?? 'north';
    if (facing !== 'north') props.push(`facing=${facing}`);
  } else if (
    normalizedId === 'minecraft:rail' ||
    normalizedId === 'minecraft:golden_rail' ||
    normalizedId === 'minecraft:detector_rail' ||
    normalizedId === 'minecraft:activator_rail'
  ) {
    if (Number(states.rail_direction ?? 0) === 1) props.push('facing=east');
  } else if (normalizedId === 'minecraft:observer') {
    const facing = String(states['minecraft:facing_direction'] ?? 'north');
    if (facing !== 'north') props.push(`facing=${facing}`);
  } else if (typeof states.pillar_axis === 'string' && states.pillar_axis !== 'y') {
    props.push(`axis=${states.pillar_axis}`);
  } else if (
    typeof states['minecraft:cardinal_direction'] === 'string' &&
    states['minecraft:cardinal_direction'] !== 'north'
  ) {
    props.push(`facing=${states['minecraft:cardinal_direction']}`);
  }

  return props.length > 0 ? `${normalizedId}[${props.join(',')}]` : normalizedId;
}

function parseMcStructureBuffer(buffer: ArrayBuffer, fileName: string): ImportedStructure {
  const reader = new NbtReaderLE(buffer);
  const root = reader.readRoot();

  const sizeList = root.size;
  if (!Array.isArray(sizeList) || sizeList.length < 3) {
    throw new Error('Invalid .mcstructure file (missing size).');
  }
  const sizeX = Math.trunc(Number(sizeList[0]));
  const sizeY = Math.trunc(Number(sizeList[1]));
  const sizeZ = Math.trunc(Number(sizeList[2]));
  if (sizeX <= 0 || sizeY <= 0 || sizeZ <= 0 || sizeX * sizeY * sizeZ > 2_000_000) {
    throw new Error('Invalid .mcstructure dimensions.');
  }

  const structure = root.structure as NbtCompound | undefined;
  if (!structure || typeof structure !== 'object') {
    throw new Error('Invalid .mcstructure file (missing structure compound).');
  }

  const blockIndices = structure.block_indices;
  if (!Array.isArray(blockIndices) || !Array.isArray(blockIndices[0])) {
    throw new Error('Invalid .mcstructure file (missing block_indices).');
  }
  const layer0 = blockIndices[0] as number[];

  const paletteRoot = structure.palette as NbtCompound | undefined;
  const defaultPalette = paletteRoot?.default as NbtCompound | undefined;
  const blockPaletteRaw = defaultPalette?.block_palette;
  if (!Array.isArray(blockPaletteRaw)) {
    throw new Error('Invalid .mcstructure file (missing block_palette).');
  }

  const paletteSpecs = blockPaletteRaw.map((entry) =>
    entry && typeof entry === 'object' && !Array.isArray(entry)
      ? convertBedrockPaletteEntry(entry as NbtCompound)
      : null,
  );

  const rawEntries: Array<[number, number, number, string]> = [];
  const total = sizeX * sizeY * sizeZ;
  const limit = Math.min(total, layer0.length);

  for (let x = 0; x < sizeX; x++) {
    for (let y = 0; y < sizeY; y++) {
      for (let z = 0; z < sizeZ; z++) {
        const flatIdx = (x * sizeY + y) * sizeZ + z;
        if (flatIdx >= limit) continue;
        const pIdx = Number(layer0[flatIdx]);
        if (pIdx < 0 || pIdx >= paletteSpecs.length) continue;
        const spec = paletteSpecs[pIdx];
        if (!spec) continue;
        rawEntries.push([x, y, z, spec]);
      }
    }
  }

  if (rawEntries.length === 0) {
    throw new Error('No blocks found in this .mcstructure file.');
  }

  const { blocks, clippedCount } = centerAndClampBlocks(rawEntries);
  const blockCount = Object.keys(blocks).length;
  if (blockCount === 0) {
    throw new Error('Structure could not be placed inside the 48×32×48 grid.');
  }

  const title = titleFromFileName(fileName);
  return {
    format: 'mcstructure',
    title,
    commandName: sanitizeCommandName(title) || 'imported_build',
    blocks,
    chestInventories: {},
    blockCount,
    clippedCount,
  };
}

export async function importStructureFile(file: File): Promise<ImportedStructure> {
  const format = getImportFileFormat(file.name);
  if (!format) {
    throw new Error(UNSUPPORTED_FORMAT_ERROR);
  }
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error('File is too large (max 20 MB).');
  }

  if (format === 'js') {
    const text = await file.text();
    return parseJsStructureText(text, file.name);
  }

  const buffer = await file.arrayBuffer();
  return parseMcStructureBuffer(buffer, file.name);
}
