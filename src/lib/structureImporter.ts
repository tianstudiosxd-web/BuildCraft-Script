import type { ChestSlotItem } from './projects';
import type { ExportFormat } from './mcstructureGenerator';
import { getPottedBlockIdForPlant } from './bedrockIds';
import {
  FLIP_HORIZONTAL,
  flipSixDir,
  isHorizontalFrontFlippedBlock,
  isSixWayFrontFlippedBlock,
} from './bedrockBlockCompiler';
import { parseBlockSpec, withWaterlogged } from './blocks';
import { makeEnchantedBookKey, type ItemEnchantment } from './enchantments';
import { sanitizeCommandName } from './scriptGenerator';

export const UNSUPPORTED_FORMAT_ERROR = 'this format not supported';
const MAX_IMPORT_BYTES = 20 * 1024 * 1024;
const GRID_MIN_XZ = -68;
const GRID_MAX_XZ = 67;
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

function normalizeImportedJsSpec(rawSpec: string): string {
  const bIdx = rawSpec.indexOf('[');
  if (bIdx === -1) return rawSpec;
  const baseId = rawSpec.slice(0, bIdx);
  const meta = rawSpec.slice(bIdx + 1, rawSpec.lastIndexOf(']'));
  const parts = meta
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const outParts: string[] = [];
  let countVal = 0;

  if (baseId === 'minecraft:pointed_dripstone') {
    const isHanging = parts.includes('hanging=true');
    if (isHanging) outParts.push('wall=ceiling');
    for (const p of parts) {
      if (p.startsWith('waterlogged=') || p.startsWith('depth=')) outParts.push(p);
    }
    return outParts.length > 0 ? `${baseId}[${outParts.join(',')}]` : baseId;
  }

  for (const p of parts) {
    if (p.startsWith('height=') && baseId === 'minecraft:snow_layer') {
      const h = Number(p.slice(7));
      if (Number.isFinite(h)) countVal = Math.max(1, Math.min(8, Math.trunc(h) + 1));
    } else if (p.startsWith('candles=') && (baseId === 'minecraft:candle' || baseId.endsWith('_candle'))) {
      const c = Number(p.slice(8));
      if (Number.isFinite(c)) countVal = Math.max(1, Math.min(4, Math.trunc(c) + 1));
    } else if (p.startsWith('cluster_count=') && baseId === 'minecraft:sea_pickle') {
      const c = Number(p.slice(14));
      if (Number.isFinite(c)) countVal = Math.max(1, Math.min(4, Math.trunc(c) + 1));
    } else if (p.startsWith('egg_count=') && baseId === 'minecraft:turtle_egg') {
      const eMap: Record<string, number> = { one_egg: 1, two_egg: 2, three_egg: 3, four_egg: 4 };
      countVal = eMap[p.slice(10)] ?? 1;
    } else if (
      p.startsWith('growth=') &&
      (baseId === 'minecraft:pink_petals' ||
        baseId === 'minecraft:wildflowers' ||
        baseId === 'minecraft:leaf_litter')
    ) {
      const g = Number(p.slice(7));
      if (Number.isFinite(g)) countVal = Math.max(1, Math.min(4, Math.trunc(g) + 1));
    } else if (p.startsWith('lit=') && (baseId === 'minecraft:candle' || baseId.endsWith('_candle'))) {
      // Strip default candle lit=true tag from builder spec
    } else if (p === 'double_plant=true' || p === 'double_plant=false') {
      // Strip exporter double_plant hint so tall plants normalize cleanly
    } else {
      outParts.push(p);
    }
  }
  if (countVal > 1) outParts.push(`count=${countVal}`);
  return outParts.length > 0 ? `${baseId}[${outParts.join(',')}]` : baseId;
}

function parseJsStructureText(source: string, fileName: string): ImportedStructure {
  const paletteRaw = extractJsArrayLiteral(source, 'PALETTE');
  const buildRaw = extractJsArrayLiteral(source, 'BUILD_DATA');

  if (!paletteRaw || !buildRaw) {
    throw new Error('Invalid .js structure file (missing PALETTE or BUILD_DATA).');
  }

  const palette: string[] = paletteRaw.map((entry) =>
    typeof entry === 'string' ? normalizeImportedJsSpec(entry) : '',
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
// Official Bedrock facing_direction for buttons/rods/amethyst (outward normal):
// 0=down(ceiling), 1=up(floor), 2=north(-Z), 3=south(+Z), 4=west(-X), 5=east(+X)
const REV_BUTTON_FACE_MAP: Record<number, string> = {
  0: 'ceiling',
  1: 'floor',
  2: 'north',
  3: 'south',
  4: 'west',
  5: 'east',
};
const REV_LADDER_FACE_MAP: Record<number, string> = {
  2: 'north',
  3: 'south',
  4: 'west',
  5: 'east',
};
const REV_SIX_FACE_MAP: Record<number, string> = {
  0: 'down',
  1: 'up',
  2: 'north',
  3: 'south',
  4: 'west',
  5: 'east',
};
const REV_HORIZONTAL_FACE_MAP: Record<number, string> = {
  2: 'north',
  3: 'south',
  4: 'west',
  5: 'east',
};
const BEDROCK_DYE_COLORS = [
  'white',
  'orange',
  'magenta',
  'light_blue',
  'yellow',
  'lime',
  'pink',
  'gray',
  'light_gray',
  'cyan',
  'purple',
  'blue',
  'brown',
  'green',
  'red',
  'black',
] as const;

function normColorName(raw: unknown): string {
  const c = String(raw ?? 'white').toLowerCase();
  return c === 'silver' ? 'light_gray' : c;
}

function groundSignDirToFacing(dir: unknown): string {
  const d = ((Number(dir ?? 0) % 16) + 16) % 16;
  if (d >= 2 && d <= 5) return 'west';
  if (d >= 6 && d <= 9) return 'north';
  if (d >= 10 && d <= 13) return 'east';
  return 'south';
}

const OLD_WOOD_TYPES = ['oak', 'spruce', 'birch', 'jungle'] as const;
const NEW_WOOD_TYPES = ['acacia', 'dark_oak'] as const;
const ALL_LEGACY_WOODS = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak'] as const;
const DOUBLE_PLANT_MAP: Record<string, string> = {
  sunflower: 'minecraft:sunflower',
  syringa: 'minecraft:lilac',
  grass: 'minecraft:tall_grass',
  fern: 'minecraft:large_fern',
  rose: 'minecraft:rose_bush',
  paeonia: 'minecraft:peony',
};
const DOUBLE_PLANT_BY_VAL = [
  'minecraft:sunflower',
  'minecraft:lilac',
  'minecraft:tall_grass',
  'minecraft:large_fern',
  'minecraft:rose_bush',
  'minecraft:peony',
] as const;
const RED_FLOWER_MAP: Record<string, string> = {
  poppy: 'minecraft:poppy',
  orchid: 'minecraft:blue_orchid',
  blue_orchid: 'minecraft:blue_orchid',
  allium: 'minecraft:allium',
  houstonia: 'minecraft:azure_bluet',
  azure_bluet: 'minecraft:azure_bluet',
  tulip_red: 'minecraft:red_tulip',
  red_tulip: 'minecraft:red_tulip',
  tulip_orange: 'minecraft:orange_tulip',
  orange_tulip: 'minecraft:orange_tulip',
  tulip_white: 'minecraft:white_tulip',
  white_tulip: 'minecraft:white_tulip',
  tulip_pink: 'minecraft:pink_tulip',
  pink_tulip: 'minecraft:pink_tulip',
  oxeye: 'minecraft:oxeye_daisy',
  oxeye_daisy: 'minecraft:oxeye_daisy',
  cornflower: 'minecraft:cornflower',
  lily_of_the_valley: 'minecraft:lily_of_the_valley',
};
const RED_FLOWER_BY_VAL = [
  'minecraft:poppy',
  'minecraft:blue_orchid',
  'minecraft:allium',
  'minecraft:azure_bluet',
  'minecraft:red_tulip',
  'minecraft:orange_tulip',
  'minecraft:white_tulip',
  'minecraft:pink_tulip',
  'minecraft:oxeye_daisy',
  'minecraft:cornflower',
  'minecraft:lily_of_the_valley',
] as const;
const SKULL_TYPE_IDS = [
  'minecraft:skeleton_skull',
  'minecraft:wither_skeleton_skull',
  'minecraft:zombie_head',
  'minecraft:player_head',
  'minecraft:creeper_head',
  'minecraft:dragon_head',
  'minecraft:piglin_head',
] as const;
const TECHNICAL_SKIP_IDS = new Set([
  'minecraft:air',
  'minecraft:cave_air',
  'minecraft:void_air',
  'minecraft:structure_void',
  'minecraft:barrier',
  'minecraft:light_block',
  'minecraft:bubble_column',
  'minecraft:moving_block',
  'minecraft:piston_arm_collision',
  'minecraft:sticky_piston_arm_collision',
  'minecraft:invisible_bedrock',
  'minecraft:border_block',
  'minecraft:structure_block',
  'minecraft:jigsaw',
  'minecraft:unknown',
  'minecraft:frame',
  'minecraft:glow_frame',
  'minecraft:item_frame',
  'minecraft:glow_item_frame',
  'minecraft:fire',
  'minecraft:soul_fire',
  'minecraft:portal',
  'minecraft:nether_portal',
  'minecraft:end_portal',
  'minecraft:end_gateway',
  'minecraft:wheat',
  'minecraft:carrots',
  'minecraft:potatoes',
  'minecraft:beetroot',
  'minecraft:beetroots',
  'minecraft:melon_stem',
  'minecraft:pumpkin_stem',
  'minecraft:attached_melon_stem',
  'minecraft:attached_pumpkin_stem',
  'minecraft:torchflower_crop',
  'minecraft:pitcher_crop',
  'minecraft:cocoa',
  'minecraft:frogspawn',
]);

function normalizeStrState(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function resolveDoubleSlabToFullBlock(baseId: string): string | null {
  let stem = '';
  if (baseId.endsWith('_double_slab')) {
    stem = baseId.slice('minecraft:'.length, -'_double_slab'.length);
  } else if (baseId.startsWith('minecraft:double_') && baseId.endsWith('_slab')) {
    stem = baseId.slice('minecraft:double_'.length, -'_slab'.length);
  } else if (baseId.includes('_double_cut_copper_slab')) {
    const prefix = baseId.slice('minecraft:'.length).replace('_double_cut_copper_slab', '');
    return `minecraft:${prefix}_cut_copper`;
  } else {
    return null;
  }
  if (!stem) return null;
  if (stem === 'stone') return 'minecraft:smooth_stone';
  if (stem === 'normal_stone') return 'minecraft:stone';
  if (stem === 'wood' || stem === 'oak' || stem === 'spruce' || stem === 'birch' || stem === 'jungle' || stem === 'acacia' || stem === 'dark_oak' || stem === 'mangrove' || stem === 'cherry' || stem === 'pale_oak' || stem === 'bamboo' || stem === 'crimson' || stem === 'warped' || stem === 'poplar') {
    return `minecraft:${stem === 'wood' ? 'oak' : stem}_planks`;
  }
  if (stem === 'brick') return 'minecraft:brick_block';
  if (stem === 'nether_brick') return 'minecraft:nether_brick';
  if (stem === 'red_nether_brick') return 'minecraft:red_nether_brick';
  if (stem === 'stone_brick') return 'minecraft:stone_bricks';
  if (stem === 'mossy_stone_brick') return 'minecraft:mossy_stone_bricks';
  if (stem === 'mud_brick') return 'minecraft:mud_bricks';
  if (stem === 'resin_brick') return 'minecraft:resin_bricks';
  if (stem === 'tuff_brick') return 'minecraft:tuff_bricks';
  if (stem === 'deepslate_brick') return 'minecraft:deepslate_bricks';
  if (stem === 'deepslate_tile') return 'minecraft:deepslate_tiles';
  if (stem === 'polished_blackstone_brick') return 'minecraft:polished_blackstone_bricks';
  if (stem === 'end_stone_brick' || stem === 'end_brick') return 'minecraft:end_bricks';
  if (stem === 'prismarine_brick') return 'minecraft:prismarine_bricks';
  if (stem === 'quartz') return 'minecraft:quartz_block';
  return `minecraft:${stem}`;
}

function normalizeBedrockBlockId(baseId: string, states: NbtCompound, val = 0): string {
  const woodState = normalizeStrState(states.wood_type);
  const wood = woodState || ALL_LEGACY_WOODS[val % ALL_LEGACY_WOODS.length] || 'oak';
  const stripped = Number(states.stripped_bit ?? 0) !== 0;

  if (baseId.endsWith('_double_slab') || (baseId.startsWith('minecraft:double_') && baseId.endsWith('_slab') && !baseId.startsWith('minecraft:double_stone_block_slab') && baseId !== 'minecraft:double_wooden_slab' && baseId !== 'minecraft:double_stone_slab') || baseId.includes('_double_cut_copper_slab')) {
    const full = resolveDoubleSlabToFullBlock(baseId);
    if (full) return full;
  }

  switch (baseId) {
    case 'minecraft:trip_wire':
    case 'minecraft:tripwire':
      return 'minecraft:trip_wire';
    case 'minecraft:grass':
      return 'minecraft:grass_block';
    case 'minecraft:grass_path':
    case 'minecraft:dirt_path':
      return 'minecraft:grass_path';
    case 'minecraft:dirt_with_roots':
      return 'minecraft:rooted_dirt';
    case 'minecraft:farmland_wet':
      return 'minecraft:farmland';
    case 'minecraft:terracotta':
      return 'minecraft:hardened_clay';
    case 'minecraft:bricks':
      return 'minecraft:brick_block';
    case 'minecraft:nether_bricks':
      return 'minecraft:nether_brick';
    case 'minecraft:red_nether_bricks':
      return 'minecraft:red_nether_brick';
    case 'minecraft:end_stone_bricks':
      return 'minecraft:end_bricks';
    case 'minecraft:slime':
      return 'minecraft:slime_block';
    case 'minecraft:undyed_shulker_box':
      return 'minecraft:shulker_box';
    case 'minecraft:normal_stone_slab':
      return 'minecraft:stone_slab';
    case 'minecraft:normal_stone_stairs':
      return 'minecraft:stone_stairs';
    case 'minecraft:lit_furnace':
      return 'minecraft:furnace';
    case 'minecraft:lit_blast_furnace':
      return 'minecraft:blast_furnace';
    case 'minecraft:lit_smoker':
      return 'minecraft:smoker';
    case 'minecraft:lit_redstone_lamp':
      return 'minecraft:redstone_lamp';
    case 'minecraft:lit_redstone_ore':
      return 'minecraft:redstone_ore';
    case 'minecraft:lit_deepslate_redstone_ore':
      return 'minecraft:deepslate_redstone_ore';
    case 'minecraft:powered_repeater':
      return 'minecraft:unpowered_repeater';
    case 'minecraft:powered_comparator':
      return 'minecraft:unpowered_comparator';
    case 'minecraft:unlit_redstone_torch':
    case 'minecraft:redstone_wall_torch':
      return 'minecraft:redstone_torch';
    case 'minecraft:wall_torch':
      return 'minecraft:torch';
    case 'minecraft:soul_wall_torch':
      return 'minecraft:soul_torch';
    case 'minecraft:water_cauldron':
    case 'minecraft:lava_cauldron':
    case 'minecraft:powder_snow_cauldron':
      return 'minecraft:cauldron';
    case 'minecraft:skull':
      return 'minecraft:skeleton_skull';
    case 'minecraft:hard_glass':
    case 'minecraft:clear_glass':
      return 'minecraft:glass';
    case 'minecraft:exposed_copper':
      return 'minecraft:exposed_copper_block';
    case 'minecraft:weathered_copper':
      return 'minecraft:weathered_copper_block';
    case 'minecraft:oxidized_copper':
      return 'minecraft:oxidized_copper_block';
    case 'minecraft:waxed_copper':
      return 'minecraft:waxed_copper_block';
    case 'minecraft:waxed_exposed_copper':
      return 'minecraft:waxed_exposed_copper_block';
    case 'minecraft:waxed_weathered_copper':
      return 'minecraft:waxed_weathered_copper_block';
    case 'minecraft:waxed_oxidized_copper':
      return 'minecraft:waxed_oxidized_copper_block';
    case 'minecraft:waxed_copper_chain':
      return 'minecraft:copper_chain';
    case 'minecraft:waxed_copper_chest':
      return 'minecraft:copper_chest';
    case 'minecraft:exposed_lightning_rod':
    case 'minecraft:weathered_lightning_rod':
    case 'minecraft:oxidized_lightning_rod':
    case 'minecraft:waxed_lightning_rod':
    case 'minecraft:waxed_exposed_lightning_rod':
    case 'minecraft:waxed_weathered_lightning_rod':
    case 'minecraft:waxed_oxidized_lightning_rod':
      return 'minecraft:lightning_rod';
    case 'minecraft:lit_pumpkin':
    case 'minecraft:jack_o_lantern':
      return 'minecraft:lit_pumpkin';
    case 'minecraft:oak_door':
      return 'minecraft:wooden_door';
    case 'minecraft:oak_trapdoor':
      return 'minecraft:trapdoor';
    case 'minecraft:oak_button':
      return 'minecraft:wooden_button';
    case 'minecraft:oak_pressure_plate':
      return 'minecraft:wooden_pressure_plate';
    case 'minecraft:wooden_stairs':
      return 'minecraft:oak_stairs';
    case 'minecraft:wall_sign':
    case 'minecraft:standing_sign':
      return 'minecraft:oak_sign';
    case 'minecraft:wall_banner':
    case 'minecraft:standing_banner':
      return 'minecraft:white_banner';
    case 'minecraft:planks':
      return `minecraft:${wood}_planks`;
    case 'minecraft:log': {
      const t = normalizeStrState(states.old_log_type) || OLD_WOOD_TYPES[val & 3] || 'oak';
      return `minecraft:${t}_log`;
    }
    case 'minecraft:log2': {
      const t = normalizeStrState(states.new_log_type) || NEW_WOOD_TYPES[val & 1] || 'acacia';
      return `minecraft:${t}_log`;
    }
    case 'minecraft:wood':
      return `minecraft:${stripped ? 'stripped_' : ''}${wood}_wood`;
    case 'minecraft:leaves': {
      const raw = normalizeStrState(states.old_leaf_type);
      const t = OLD_WOOD_TYPES.includes(raw as (typeof OLD_WOOD_TYPES)[number])
        ? raw
        : OLD_WOOD_TYPES[val & 3] || 'oak';
      return `minecraft:${t}_leaves`;
    }
    case 'minecraft:leaves2': {
      const raw = normalizeStrState(states.new_leaf_type);
      const t = NEW_WOOD_TYPES.includes(raw as (typeof NEW_WOOD_TYPES)[number])
        ? raw
        : NEW_WOOD_TYPES[val & 1] || 'acacia';
      return `minecraft:${t}_leaves`;
    }
    case 'minecraft:azalea_leaves_flowered':
      return 'minecraft:flowering_azalea_leaves';
    case 'minecraft:poplar_leaves':
      return 'minecraft:yellow_poplar_leaves';
    case 'minecraft:double_plant': {
      const raw = normalizeStrState(states.double_plant_type);
      if (raw && DOUBLE_PLANT_MAP[raw]) return DOUBLE_PLANT_MAP[raw];
      return DOUBLE_PLANT_BY_VAL[val % DOUBLE_PLANT_BY_VAL.length] ?? 'minecraft:tall_grass';
    }
    case 'minecraft:sapling': {
      const raw = normalizeStrState(states.sapling_type);
      const t = ALL_LEGACY_WOODS.includes(raw as (typeof ALL_LEGACY_WOODS)[number])
        ? raw
        : ALL_LEGACY_WOODS[(val & 7) % ALL_LEGACY_WOODS.length] || 'oak';
      return `minecraft:${t}_sapling`;
    }
    case 'minecraft:bamboo_sapling':
      return 'minecraft:bamboo';
    case 'minecraft:kelp_plant':
      return 'minecraft:kelp';
    case 'minecraft:seagrass': {
      const sgType = normalizeStrState(states.sea_grass_type);
      return sgType === 'double_bot' ? 'minecraft:tall_seagrass' : 'minecraft:seagrass';
    }
    case 'minecraft:tall_seagrass':
      return 'minecraft:tall_seagrass';
    case 'minecraft:flowing_water':
      return 'minecraft:flowing_water';
    case 'minecraft:flowing_lava':
      return 'minecraft:flowing_lava';
    case 'minecraft:weeping_vines_plant':
      return 'minecraft:weeping_vines';
    case 'minecraft:twisting_vines_plant':
      return 'minecraft:twisting_vines';
    case 'minecraft:cave_vines_body_with_berries':
    case 'minecraft:cave_vines_head_with_berries':
    case 'minecraft:cave_vines_plant':
    case 'minecraft:cave_vines_head':
      return 'minecraft:cave_vines';
    case 'minecraft:coral_block': {
      const c = normalizeStrState(states.coral_color) || 'blue';
      const dead = Number(states.dead_bit ?? 0) !== 0 ? 'dead_' : '';
      const mapped = c === 'blue' ? 'tube' : c === 'pink' ? 'brain' : c === 'purple' ? 'bubble' : c === 'red' ? 'fire' : c === 'yellow' ? 'horn' : c;
      return `minecraft:${dead}${mapped}_coral_block`;
    }
    case 'minecraft:coral': {
      const c = normalizeStrState(states.coral_color) || 'blue';
      const dead = Number(states.dead_bit ?? 0) !== 0 ? 'dead_' : '';
      const mapped = c === 'blue' ? 'tube' : c === 'pink' ? 'brain' : c === 'purple' ? 'bubble' : c === 'red' ? 'fire' : c === 'yellow' ? 'horn' : c;
      return `minecraft:${dead}${mapped}_coral`;
    }
    case 'minecraft:coral_fan':
    case 'minecraft:coral_fan_dead':
    case 'minecraft:coral_fan_hang':
    case 'minecraft:coral_fan_hang2':
    case 'minecraft:coral_fan_hang3': {
      const c = normalizeStrState(states.coral_color) || 'blue';
      const dead = baseId === 'minecraft:coral_fan_dead' || Number(states.dead_bit ?? 0) !== 0 ? 'dead_' : '';
      const mapped = c === 'blue' ? 'tube' : c === 'pink' ? 'brain' : c === 'purple' ? 'bubble' : c === 'red' ? 'fire' : c === 'yellow' ? 'horn' : c;
      return `minecraft:${dead}${mapped}_coral_fan`;
    }
    case 'minecraft:monster_egg': {
      const t = normalizeStrState(states.monster_egg_stone_type);
      if (t === 'cobblestone') return 'minecraft:cobblestone';
      if (t === 'stone_brick') return 'minecraft:stone_bricks';
      if (t === 'mossy_stone_brick') return 'minecraft:mossy_stone_bricks';
      if (t === 'cracked_stone_brick') return 'minecraft:cracked_stone_bricks';
      if (t === 'chiseled_stone_brick') return 'minecraft:chiseled_stone_bricks';
      return 'minecraft:stone';
    }
    case 'minecraft:fence':
      return `minecraft:${wood}_fence`;
    case 'minecraft:wooden_fence':
      return 'minecraft:oak_fence';
    case 'minecraft:fence_gate':
      return 'minecraft:oak_fence_gate';
    case 'minecraft:cobblestone_wall': {
      const t = normalizeStrState(states.wall_block_type) || 'cobblestone';
      return `minecraft:${t === 'cobblestone' ? 'cobblestone_wall' : `${t}_wall`}`;
    }
    case 'minecraft:stone': {
      const t = normalizeStrState(states.stone_type) || 'stone';
      if (t === 'granite_smooth') return 'minecraft:polished_granite';
      if (t === 'diorite_smooth') return 'minecraft:polished_diorite';
      if (t === 'andesite_smooth') return 'minecraft:polished_andesite';
      return `minecraft:${t}`;
    }
    case 'minecraft:stonebrick': {
      const t = normalizeStrState(states.stone_brick_type) || 'default';
      if (t === 'mossy') return 'minecraft:mossy_stone_bricks';
      if (t === 'cracked') return 'minecraft:cracked_stone_bricks';
      if (t === 'chiseled') return 'minecraft:chiseled_stone_bricks';
      return 'minecraft:stone_bricks';
    }
    case 'minecraft:sand':
      return normalizeStrState(states.sand_type) === 'red' ? 'minecraft:red_sand' : 'minecraft:sand';
    case 'minecraft:sandstone': {
      const t = normalizeStrState(states.sand_stone_type) || 'default';
      if (t === 'heiroglyphs' || t === 'chiseled') return 'minecraft:chiseled_sandstone';
      if (t === 'cut') return 'minecraft:cut_sandstone';
      if (t === 'smooth') return 'minecraft:smooth_sandstone';
      return 'minecraft:sandstone';
    }
    case 'minecraft:red_sandstone': {
      const t = normalizeStrState(states.sand_stone_type) || 'default';
      if (t === 'heiroglyphs' || t === 'chiseled') return 'minecraft:chiseled_red_sandstone';
      if (t === 'cut') return 'minecraft:cut_red_sandstone';
      if (t === 'smooth') return 'minecraft:smooth_red_sandstone';
      return 'minecraft:red_sandstone';
    }
    case 'minecraft:wool':
      return `minecraft:${normColorName(states.color)}_wool`;
    case 'minecraft:carpet':
      return `minecraft:${normColorName(states.color)}_carpet`;
    case 'minecraft:concrete':
      return `minecraft:${normColorName(states.color)}_concrete`;
    case 'minecraft:concrete_powder':
      return `minecraft:${normColorName(states.color)}_concrete_powder`;
    case 'minecraft:stained_glass':
      return `minecraft:${normColorName(states.color)}_stained_glass`;
    case 'minecraft:stained_glass_pane':
      return `minecraft:${normColorName(states.color)}_stained_glass_pane`;
    case 'minecraft:stained_hardened_clay':
      return `minecraft:${normColorName(states.color)}_terracotta`;
    case 'minecraft:wooden_slab':
      return `minecraft:${wood}_slab`;
    case 'minecraft:double_wooden_slab':
      return `minecraft:${wood}_planks`;
    case 'minecraft:stone_block_slab':
    case 'minecraft:stone_slab': {
      const t = normalizeStrState(states.stone_slab_type) || 'smooth_stone';
      if (t === 'wood') return 'minecraft:oak_slab';
      if (t === 'brick') return 'minecraft:brick_slab';
      if (t === 'stone_brick') return 'minecraft:stone_brick_slab';
      if (t === 'nether_brick') return 'minecraft:nether_brick_slab';
      return `minecraft:${t}_slab`;
    }
    case 'minecraft:stone_block_slab2': {
      const t = normalizeStrState(states.stone_slab_type_2) || 'red_sandstone';
      if (t === 'prismarine_rough') return 'minecraft:prismarine_slab';
      if (t === 'prismarine_dark') return 'minecraft:dark_prismarine_slab';
      if (t === 'prismarine_brick') return 'minecraft:prismarine_brick_slab';
      return `minecraft:${t}_slab`;
    }
    case 'minecraft:stone_block_slab3': {
      const t = normalizeStrState(states.stone_slab_type_3) || 'andesite';
      if (t === 'end_stone_brick') return 'minecraft:end_stone_brick_slab';
      return `minecraft:${t}_slab`;
    }
    case 'minecraft:stone_block_slab4': {
      const t = normalizeStrState(states.stone_slab_type_4) || 'stone';
      if (t === 'mossy_stone_brick') return 'minecraft:mossy_stone_brick_slab';
      return `minecraft:${t}_slab`;
    }
    case 'minecraft:double_stone_block_slab':
    case 'minecraft:double_stone_slab': {
      const t = normalizeStrState(states.stone_slab_type) || 'smooth_stone';
      if (t === 'wood') return 'minecraft:oak_planks';
      if (t === 'brick') return 'minecraft:brick_block';
      if (t === 'stone_brick') return 'minecraft:stone_bricks';
      if (t === 'nether_brick') return 'minecraft:nether_brick';
      if (t === 'quartz') return 'minecraft:quartz_block';
      return `minecraft:${t}`;
    }
    case 'minecraft:double_stone_block_slab2': {
      const t = normalizeStrState(states.stone_slab_type_2) || 'red_sandstone';
      if (t === 'prismarine_rough') return 'minecraft:prismarine';
      if (t === 'prismarine_dark') return 'minecraft:dark_prismarine';
      if (t === 'prismarine_brick') return 'minecraft:prismarine_bricks';
      return `minecraft:${t}`;
    }
    case 'minecraft:double_stone_block_slab3': {
      const t = normalizeStrState(states.stone_slab_type_3) || 'andesite';
      if (t === 'end_stone_brick') return 'minecraft:end_bricks';
      return `minecraft:${t}`;
    }
    case 'minecraft:double_stone_block_slab4': {
      const t = normalizeStrState(states.stone_slab_type_4) || 'stone';
      if (t === 'mossy_stone_brick') return 'minecraft:mossy_stone_bricks';
      return `minecraft:${t}`;
    }
    case 'minecraft:tallgrass': {
      const t = normalizeStrState(states.tall_grass_type);
      return t === 'fern' || (!t && (val & 3) === 2) ? 'minecraft:fern' : 'minecraft:short_grass';
    }
    case 'minecraft:yellow_flower':
      return 'minecraft:dandelion';
    case 'minecraft:red_flower': {
      const t = normalizeStrState(states.flower_type);
      if (t && RED_FLOWER_MAP[t]) return RED_FLOWER_MAP[t];
      return RED_FLOWER_BY_VAL[val % RED_FLOWER_BY_VAL.length] ?? 'minecraft:poppy';
    }
    case 'minecraft:orchid':
    case 'minecraft:houstonia':
    case 'minecraft:tulip_red':
    case 'minecraft:tulip_orange':
    case 'minecraft:tulip_white':
    case 'minecraft:tulip_pink':
    case 'minecraft:oxeye': {
      const short = baseId.slice('minecraft:'.length);
      return RED_FLOWER_MAP[short] ?? baseId;
    }
    case 'minecraft:stonecutter_block':
      return 'minecraft:stonecutter';
    case 'minecraft:candle_cake':
      return 'minecraft:cake';
    default:
      if (baseId.startsWith('minecraft:light_block')) return 'minecraft:air';
      if (baseId.startsWith('minecraft:infested_')) {
        return `minecraft:${baseId.slice('minecraft:infested_'.length)}`;
      }
      if (baseId.startsWith('minecraft:potted_')) {
        return getPottedBlockIdForPlant(baseId.slice('minecraft:potted_'.length)) ?? baseId;
      }
      if (baseId.endsWith('_candle_cake')) {
        return 'minecraft:cake';
      }
      if (baseId.endsWith('_wall_hanging_sign')) {
        return baseId.replace(/_wall_hanging_sign$/, '_hanging_sign');
      }
      if (baseId.endsWith('_wall_sign')) {
        return baseId.replace(/_wall_sign$/, '_sign');
      }
      if (baseId.endsWith('_standing_sign')) {
        return baseId.replace(/_standing_sign$/, '_sign');
      }
      if (baseId.endsWith('_wall_banner')) {
        return baseId.replace(/_wall_banner$/, '_banner');
      }
      return baseId;
  }
}

function convertBedrockPaletteEntry(entry: NbtCompound): {
  spec: string;
  isBed: boolean;
  isBanner: boolean;
  isSkull: boolean;
} | null {
  const rawName = typeof entry.name === 'string' ? entry.name.trim().toLowerCase() : '';
  if (!rawName) return null;

  const baseId = rawName.startsWith('minecraft:') ? rawName : `minecraft:${rawName}`;
  if (TECHNICAL_SKIP_IDS.has(baseId) || baseId.startsWith('minecraft:light_block')) {
    return null;
  }

  const states =
    entry.states && typeof entry.states === 'object' && !Array.isArray(entry.states)
      ? (entry.states as NbtCompound)
      : {};
  const val = typeof entry.val === 'number' && Number.isFinite(entry.val) ? entry.val : 0;

  // Skip upper halves of double-block doors, double plants, and head pieces of beds (app expands them automatically)
  if (
    (baseId.endsWith('_door') ||
      baseId === 'minecraft:double_plant' ||
      baseId === 'minecraft:tall_grass' ||
      baseId === 'minecraft:large_fern' ||
      baseId === 'minecraft:sunflower' ||
      baseId === 'minecraft:lilac' ||
      baseId === 'minecraft:rose_bush' ||
      baseId === 'minecraft:peony' ||
      baseId === 'minecraft:tall_seagrass' ||
      baseId === 'minecraft:pitcher_plant') &&
    (Number(states.upper_block_bit ?? 0) !== 0 || normalizeStrState(states.half) === 'upper')
  ) {
    return null;
  }
  if (baseId === 'minecraft:seagrass' && normalizeStrState(states.sea_grass_type) === 'double_top') {
    return null;
  }
  if ((baseId === 'minecraft:bed' || baseId.endsWith('_bed')) && Number(states.head_piece_bit ?? 0) !== 0) {
    return null;
  }

  const normalizedId = normalizeBedrockBlockId(baseId, states, val);
  if (TECHNICAL_SKIP_IDS.has(normalizedId)) {
    return null;
  }
  const props: string[] = [];
  const isBed = baseId === 'minecraft:bed' || baseId.endsWith('_bed');
  const isBanner =
    baseId === 'minecraft:wall_banner' ||
    baseId === 'minecraft:standing_banner' ||
    baseId.endsWith('_banner');
  const isSkull = baseId === 'minecraft:skull';

  const shortId = normalizedId.startsWith('minecraft:')
    ? normalizedId.slice('minecraft:'.length)
    : normalizedId;
  const rawShortId = baseId.startsWith('minecraft:') ? baseId.slice('minecraft:'.length) : baseId;
  const cardinal =
    typeof states['minecraft:cardinal_direction'] === 'string'
      ? states['minecraft:cardinal_direction'].trim().toLowerCase()
      : null;
  const flipHoriz = (dir: string): string => FLIP_HORIZONTAL[dir] ?? dir;
  const isTopFrontVertical =
    shortId === 'piston' || shortId === 'sticky_piston' || shortId === 'barrel';

  if (normalizedId.endsWith('_door')) {
    const facing = cardinal ?? REV_DOOR_DIR_MAP[Number(states.direction ?? 3)] ?? 'north';
    if (facing !== 'north') props.push(`facing=${facing}`);
    if (Number(states.open_bit ?? 0) !== 0) props.push('open=true');
  } else if (isBed) {
    const facing = cardinal ?? REV_BED_DIR_MAP[Number(states.direction ?? 2)] ?? 'north';
    if (facing !== 'north') props.push(`facing=${facing}`);
  } else if (normalizedId === 'minecraft:torch' || normalizedId.endsWith('_torch')) {
    const tdir = String(states.torch_facing_direction ?? 'top');
    const wall = REV_TORCH_DIR_MAP[tdir] ?? 'floor';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId === 'minecraft:ladder') {
    const wall = cardinal ?? REV_LADDER_FACE_MAP[Number(states.facing_direction ?? 2)] ?? 'north';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId === 'minecraft:vine') {
    const bits = Number(states.vine_direction_bits ?? 0);
    if (bits & 1) props.push('wall=north');
    else if (bits & 2) props.push('wall=east');
    else if (bits & 4) props.push('wall=south');
    else if (bits & 8) props.push('wall=west');
  } else if (
    baseId === 'minecraft:wall_sign' ||
    baseId.endsWith('_wall_sign') ||
    baseId === 'minecraft:wall_banner' ||
    baseId.endsWith('_wall_banner')
  ) {
    const wall = cardinal ?? REV_LADDER_FACE_MAP[Number(states.facing_direction ?? 2)] ?? 'north';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId.endsWith('_hanging_sign')) {
    const dir = cardinal ?? REV_LADDER_FACE_MAP[Number(states.facing_direction ?? 2)] ?? 'north';
    const isWallMount =
      baseId.endsWith('_wall_hanging_sign') ||
      (states.hanging !== undefined && Number(states.hanging) === 0);
    if (isWallMount) {
      props.push(`wall=${dir}`);
    } else if (dir !== 'north') {
      props.push(`facing=${dir}`);
    }
  } else if (normalizedId.endsWith('_button')) {
    const wall = REV_BUTTON_FACE_MAP[Number(states.facing_direction ?? 1)] ?? 'floor';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId === 'minecraft:flowing_water' || normalizedId === 'minecraft:flowing_lava') {
    const ld = Math.max(0, Math.min(8, Number(states.liquid_depth ?? 0)));
    if (ld > 0) props.push(`depth=${ld}`);
  } else if (normalizedId.endsWith('_stairs')) {
    const facing = cardinal ?? REV_DIR_MAP[Number(states.weirdo_direction ?? 3)] ?? 'north';
    const isTop = Number(states.upside_down_bit ?? 0) !== 0;
    if (facing !== 'north') props.push(`facing=${facing}`);
    if (isTop) props.push('half=top');
  } else if (normalizedId.endsWith('_slab')) {
    const vhalf = String(states['minecraft:vertical_half'] ?? 'bottom');
    if (vhalf === 'top' || Number(states.top_slot_bit ?? 0) !== 0) props.push('half=top');
  } else if (normalizedId === 'minecraft:trapdoor' || normalizedId.endsWith('_trapdoor')) {
    const facing = cardinal ?? REV_DIR_MAP[Number(states.direction ?? 3)] ?? 'north';
    const isTop = Number(states.upside_down_bit ?? 0) !== 0;
    const isOpen = Number(states.open_bit ?? 0) !== 0;
    if (facing !== 'north') props.push(`facing=${facing}`);
    if (isTop) props.push('half=top');
    if (isOpen) props.push('open=true');
  } else if (normalizedId === 'minecraft:fence_gate' || normalizedId.endsWith('_fence_gate')) {
    const facing = cardinal ?? REV_BED_DIR_MAP[Number(states.direction ?? 2)] ?? 'north';
    if (facing !== 'north') props.push(`facing=${facing}`);
    if (Number(states.open_bit ?? 0) !== 0) props.push('open=true');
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
    if (Number(states.open_bit ?? 0) !== 0) props.push('open=true');
  } else if (normalizedId === 'minecraft:hopper') {
    const f = REV_SIX_FACE_MAP[Number(states.facing_direction ?? 0)] ?? 'down';
    if (f !== 'down' && f !== 'up') props.push(`facing=${f}`);
  } else if (isSixWayFrontFlippedBlock(shortId)) {
    const strFace =
      typeof states['minecraft:facing_direction'] === 'string'
        ? states['minecraft:facing_direction'].trim().toLowerCase()
        : null;
    const rawFace = strFace ?? REV_SIX_FACE_MAP[Number(states.facing_direction ?? 1)] ?? 'up';
    const f = flipSixDir(rawFace);
    if (isTopFrontVertical) {
      // parseBlockSpec defaults pistons/barrels with no facing tag to vertical='up', so keep facing=north explicit!
      if (f !== 'up') props.push(`facing=${f}`);
    } else if (f !== 'north') {
      props.push(`facing=${f}`);
    }
  } else if (normalizedId === 'minecraft:observer') {
    const strFace =
      typeof states['minecraft:facing_direction'] === 'string'
        ? states['minecraft:facing_direction'].trim().toLowerCase()
        : null;
    const rawFace = strFace ?? REV_SIX_FACE_MAP[Number(states.facing_direction ?? 2)] ?? 'north';
    const f = flipSixDir(rawFace);
    if (f !== 'north') props.push(`facing=${f}`);
  } else if (shortId === 'bell' || shortId === 'grindstone') {
    const attachment = normalizeStrState(states.attachment);
    const dir = cardinal ?? REV_HOOK_DIR_MAP[Number(states.direction ?? 2)] ?? 'north';
    if (attachment === 'hanging') {
      props.push('wall=ceiling');
      if (dir !== 'north') props.push(`facing=${dir}`);
    } else if (attachment === 'side') {
      props.push(`wall=${dir}`);
    } else if (dir !== 'north') {
      props.push(`facing=${dir}`);
    }
  } else if (shortId === 'lectern') {
    const f =
      cardinal ??
      (states.facing_direction !== undefined
        ? REV_HORIZONTAL_FACE_MAP[Number(states.facing_direction)] ?? 'north'
        : 'north');
    if (f !== 'north') props.push(`facing=${f}`);
  } else if (isHorizontalFrontFlippedBlock(shortId) || isHorizontalFrontFlippedBlock(rawShortId)) {
    const rawDir =
      cardinal ??
      (states.facing_direction !== undefined
        ? REV_HORIZONTAL_FACE_MAP[Number(states.facing_direction)] ?? 'north'
        : null);
    if (rawDir) {
      const f = flipHoriz(rawDir);
      if (f !== 'north') props.push(`facing=${f}`);
    }
  } else if (baseId === 'minecraft:standing_banner' || (!baseId.endsWith('_wall_banner') && normalizedId.endsWith('_banner'))) {
    const f = flipHoriz(groundSignDirToFacing(states.ground_sign_direction));
    if (f !== 'north') props.push(`facing=${f}`);
  } else if (baseId === 'minecraft:standing_sign' || baseId.endsWith('_standing_sign')) {
    const f = groundSignDirToFacing(states.ground_sign_direction);
    if (f !== 'north') props.push(`facing=${f}`);
  } else if (
    normalizedId === 'minecraft:unpowered_repeater' ||
    normalizedId === 'minecraft:powered_repeater' ||
    normalizedId === 'minecraft:unpowered_comparator' ||
    normalizedId === 'minecraft:powered_comparator'
  ) {
    const f = cardinal ?? REV_BED_DIR_MAP[Number(states.direction ?? 2)] ?? 'north';
    if (f !== 'north') props.push(`facing=${f}`);
  } else if (normalizedId === 'minecraft:anvil' || normalizedId.endsWith('_anvil')) {
    const f = cardinal ?? REV_BED_DIR_MAP[Number(states.direction ?? 2)] ?? 'north';
    if (f !== 'north') props.push(`facing=${f}`);
  } else if (shortId.includes('amethyst_bud') || shortId === 'amethyst_cluster') {
    const blockFace = normalizeStrState(states['minecraft:block_face']);
    const blockFaceMap: Record<string, string> = {
      up: 'floor',
      down: 'ceiling',
      north: 'north',
      south: 'south',
      west: 'west',
      east: 'east',
    };
    const wall =
      blockFace && blockFaceMap[blockFace]
        ? blockFaceMap[blockFace]
        : REV_BUTTON_FACE_MAP[Number(states.facing_direction ?? 1)] ?? 'floor';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId === 'minecraft:lightning_rod' || normalizedId === 'minecraft:end_rod') {
    const wall = REV_BUTTON_FACE_MAP[Number(states.facing_direction ?? 1)] ?? 'floor';
    if (wall !== 'floor') props.push(`wall=${wall}`);
  } else if (normalizedId === 'minecraft:tripwire_hook') {
    const dir = cardinal ?? REV_HOOK_DIR_MAP[Number(states.direction ?? 2)] ?? 'north';
    if (dir !== 'floor') props.push(`wall=${dir}`);
  } else if (normalizedId === 'minecraft:cocoa' || normalizedId === 'minecraft:end_portal_frame') {
    const facing = cardinal ?? REV_DIR_MAP[Number(states.direction ?? 3)] ?? 'north';
    if (facing !== 'north') props.push(`facing=${facing}`);
  } else if (
    normalizedId === 'minecraft:rail' ||
    normalizedId === 'minecraft:golden_rail' ||
    normalizedId === 'minecraft:detector_rail' ||
    normalizedId === 'minecraft:activator_rail'
  ) {
    if (Number(states.rail_direction ?? 0) === 1) props.push('facing=east');
  } else if (typeof states.pillar_axis === 'string' && states.pillar_axis !== 'y') {
    props.push(`axis=${states.pillar_axis}`);
  } else if (shortId === 'snow_layer') {
    const snowH = Math.max(0, Math.min(7, Number(states.height ?? 0)));
    if (snowH > 0) props.push(`count=${snowH + 1}`);
  } else if (shortId === 'candle' || (shortId.endsWith('_candle') && !shortId.endsWith('candle_cake'))) {
    const cnt = Math.max(0, Math.min(3, Number(states.candles ?? 0)));
    if (cnt > 0) props.push(`count=${cnt + 1}`);
  } else if (shortId === 'sea_pickle') {
    const cnt = Math.max(0, Math.min(3, Number(states.cluster_count ?? 0)));
    if (cnt > 0) props.push(`count=${cnt + 1}`);
  } else if (shortId === 'turtle_egg') {
    const eggMap: Record<string, number> = { one_egg: 1, two_egg: 2, three_egg: 3, four_egg: 4 };
    const eggStr = normalizeStrState(states.turtle_egg_count) ?? 'one_egg';
    const cnt = eggMap[eggStr] ?? 1;
    if (cnt > 1) props.push(`count=${cnt}`);
  } else if (shortId === 'pink_petals' || shortId === 'wildflowers' || shortId === 'leaf_litter') {
    const f =
      cardinal ??
      (states.facing_direction !== undefined
        ? REV_HORIZONTAL_FACE_MAP[Number(states.facing_direction)] ?? 'north'
        : 'north');
    if (f && f !== 'north') props.push(`facing=${f}`);
    const growth = Math.max(0, Math.min(3, Number(states.growth ?? 0)));
    if (growth > 0) props.push(`count=${growth + 1}`);
  } else if (shortId === 'pointed_dripstone') {
    if (Number(states.hanging ?? 0) !== 0) props.push('wall=ceiling');
  } else if (cardinal && cardinal !== 'north') {
    props.push(`facing=${cardinal}`);
  } else if (states.facing_direction !== undefined) {
    const f = REV_HORIZONTAL_FACE_MAP[Number(states.facing_direction)];
    if (f && f !== 'north') props.push(`facing=${f}`);
  }

  return {
    spec: props.length > 0 ? `${normalizedId}[${props.join(',')}]` : normalizedId,
    isBed,
    isBanner,
    isSkull,
  };
}

function parseBlockEntityChestItems(beData: NbtCompound): (ChestSlotItem | null)[] | null {
  const itemsRaw = beData.Items;
  if (!Array.isArray(itemsRaw) || itemsRaw.length === 0) return null;
  const slots: (ChestSlotItem | null)[] = Array(27).fill(null);
  let hasAny = false;
  for (const item of itemsRaw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const comp = item as NbtCompound;
    const slot = Number(comp.Slot ?? -1);
    const name = typeof comp.Name === 'string' ? comp.Name : '';
    const count = Math.max(1, Math.min(64, Math.trunc(Number(comp.Count ?? 1))));
    if (slot < 0 || slot >= 27 || !name) continue;
    const id = name.startsWith('minecraft:') ? name : `minecraft:${name}`;
    slots[slot] = { id, count };
    hasAny = true;
  }
  return hasAny ? slots : null;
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
  const layer1 = Array.isArray(blockIndices[1]) ? (blockIndices[1] as number[]) : null;

  const paletteRoot = structure.palette as NbtCompound | undefined;
  const defaultPalette = paletteRoot?.default as NbtCompound | undefined;
  const blockPaletteRaw = defaultPalette?.block_palette;
  if (!Array.isArray(blockPaletteRaw)) {
    throw new Error('Invalid .mcstructure file (missing block_palette).');
  }

  const blockPosDataRaw =
    defaultPalette?.block_position_data &&
    typeof defaultPalette.block_position_data === 'object' &&
    !Array.isArray(defaultPalette.block_position_data)
      ? (defaultPalette.block_position_data as NbtCompound)
      : structure.block_position_data &&
        typeof structure.block_position_data === 'object' &&
        !Array.isArray(structure.block_position_data)
      ? (structure.block_position_data as NbtCompound)
      : null;

  const originList = Array.isArray(root.structure_world_origin) ? root.structure_world_origin : null;
  const originX = originList && Number.isFinite(Number(originList[0])) ? Math.trunc(Number(originList[0])) : 0;
  const originY = originList && Number.isFinite(Number(originList[1])) ? Math.trunc(Number(originList[1])) : 0;
  const originZ = originList && Number.isFinite(Number(originList[2])) ? Math.trunc(Number(originList[2])) : 0;

  const unwrapBlockEntity = (raw: unknown): NbtCompound | null => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const obj = raw as NbtCompound;
    if (obj.block_entity_data && typeof obj.block_entity_data === 'object' && !Array.isArray(obj.block_entity_data)) {
      return obj.block_entity_data as NbtCompound;
    }
    if (
      obj.PlantBlock !== undefined ||
      obj.plantBlock !== undefined ||
      obj.plant_block !== undefined ||
      obj.item !== undefined ||
      obj.Item !== undefined ||
      obj.Items !== undefined ||
      obj.SkullType !== undefined ||
      obj.Base !== undefined ||
      obj.id !== undefined ||
      obj.color !== undefined
    ) {
      return obj;
    }
    return null;
  };

  // Fallback map keyed by local (x, y, z) in case flatIdx order differs across third-party exporters
  const beByRelPos = new Map<string, NbtCompound>();
  if (blockPosDataRaw) {
    for (const val of Object.values(blockPosDataRaw)) {
      const be = unwrapBlockEntity(val);
      if (!be) continue;
      if (be.x !== undefined && be.y !== undefined && be.z !== undefined) {
        const bx = Math.trunc(Number(be.x));
        const by = Math.trunc(Number(be.y));
        const bz = Math.trunc(Number(be.z));
        if (Number.isFinite(bx) && Number.isFinite(by) && Number.isFinite(bz)) {
          const rx = bx - originX;
          const ry = by - originY;
          const rz = bz - originZ;
          if (rx >= 0 && rx < sizeX && ry >= 0 && ry < sizeY && rz >= 0 && rz < sizeZ) {
            beByRelPos.set(`${rx},${ry},${rz}`, be);
          } else if (bx >= 0 && bx < sizeX && by >= 0 && by < sizeY && bz >= 0 && bz < sizeZ) {
            beByRelPos.set(`${bx},${by},${bz}`, be);
          }
        }
      }
    }
  }

  const paletteEntries = blockPaletteRaw.map((entry) =>
    entry && typeof entry === 'object' && !Array.isArray(entry)
      ? convertBedrockPaletteEntry(entry as NbtCompound)
      : null,
  );

  const LEGACY_POT_ITEM_IDS: Record<number, string> = {
    6: 'minecraft:sapling',
    31: 'minecraft:tallgrass',
    32: 'minecraft:deadbush',
    37: 'minecraft:yellow_flower',
    38: 'minecraft:red_flower',
    39: 'minecraft:brown_mushroom',
    40: 'minecraft:red_mushroom',
    81: 'minecraft:cactus',
    418: 'minecraft:bamboo',
  };

  const resolvePottedIdFromBe = (beData: NbtCompound): string | null => {
    const rawPlantObj =
      beData.PlantBlock ?? beData.plantBlock ?? beData.plant_block ?? beData.Block ?? beData.plant;
    if (typeof rawPlantObj === 'string' && rawPlantObj.trim()) {
      const s = rawPlantObj.trim().toLowerCase();
      const full = s.startsWith('minecraft:') ? s : `minecraft:${s}`;
      const norm = normalizeBedrockBlockId(full.replace(/^minecraft:potted_/, 'minecraft:'), {}, 0);
      return getPottedBlockIdForPlant(norm) ?? getPottedBlockIdForPlant(full);
    }
    if (rawPlantObj && typeof rawPlantObj === 'object' && !Array.isArray(rawPlantObj)) {
      const plantBlock = rawPlantObj as NbtCompound;
      const nameRaw =
        typeof plantBlock.name === 'string' && plantBlock.name.trim()
          ? plantBlock.name
          : typeof plantBlock.id === 'string' && plantBlock.id.trim()
          ? plantBlock.id
          : '';
      if (nameRaw) {
        const rawPlantName = nameRaw.trim().toLowerCase();
        const fullPlantName = rawPlantName.startsWith('minecraft:')
          ? rawPlantName
          : `minecraft:${rawPlantName}`;
        const strippedPotted = fullPlantName.startsWith('minecraft:potted_')
          ? `minecraft:${fullPlantName.slice('minecraft:potted_'.length)}`
          : fullPlantName;
        const plantStates =
          plantBlock.states && typeof plantBlock.states === 'object' && !Array.isArray(plantBlock.states)
            ? (plantBlock.states as NbtCompound)
            : {};
        const plantValRaw = plantBlock.val ?? plantBlock.data ?? plantBlock.Damage ?? 0;
        const plantVal = Number(plantValRaw);
        const normalizedPlant = normalizeBedrockBlockId(
          strippedPotted,
          plantStates,
          Number.isFinite(plantVal) ? plantVal : 0,
        );
        const resolved =
          getPottedBlockIdForPlant(normalizedPlant) ??
          getPottedBlockIdForPlant(strippedPotted) ??
          getPottedBlockIdForPlant(fullPlantName);
        if (resolved) return resolved;
      }
    }

    const rawItem = beData.item ?? beData.Item ?? beData.item_id;
    if (rawItem !== undefined && rawItem !== null) {
      let rawItemName = '';
      if (typeof rawItem === 'string' && rawItem.trim()) {
        rawItemName = rawItem.trim().toLowerCase();
        if (!rawItemName.startsWith('minecraft:')) rawItemName = `minecraft:${rawItemName}`;
        if (rawItemName.startsWith('minecraft:potted_')) {
          rawItemName = `minecraft:${rawItemName.slice('minecraft:potted_'.length)}`;
        }
      } else {
        const numId = Number(rawItem);
        if (Number.isFinite(numId) && LEGACY_POT_ITEM_IDS[numId]) {
          rawItemName = LEGACY_POT_ITEM_IDS[numId];
        }
      }
      if (rawItemName) {
        const mData = Number(beData.mData ?? beData.data ?? beData.Damage ?? beData.aux ?? 0);
        const normalizedItem = normalizeBedrockBlockId(
          rawItemName,
          {},
          Number.isFinite(mData) ? mData : 0,
        );
        return (
          getPottedBlockIdForPlant(normalizedItem) ??
          getPottedBlockIdForPlant(rawItemName)
        );
      }
    }
    return null;
  };

  const rawEntries: Array<[number, number, number, string]> = [];
  const rawChestMap = new Map<string, (ChestSlotItem | null)[]>();
  const total = sizeX * sizeY * sizeZ;
  const limit = Math.min(total, layer0.length);

  for (let x = 0; x < sizeX; x++) {
    for (let y = 0; y < sizeY; y++) {
      for (let z = 0; z < sizeZ; z++) {
        const flatIdx = (x * sizeY + y) * sizeZ + z;
        if (flatIdx >= limit) continue;
        const pIdx = Number(layer0[flatIdx]);
        if (pIdx < 0 || pIdx >= paletteEntries.length) continue;
        const entry = paletteEntries[pIdx];
        if (!entry) {
          const rawPaletteObj = blockPaletteRaw[pIdx] as NbtCompound | undefined;
          const rawPaletteName =
            typeof rawPaletteObj?.name === 'string' ? rawPaletteObj.name.trim().toLowerCase() : '';
          const rawStates =
            rawPaletteObj?.states &&
            typeof rawPaletteObj.states === 'object' &&
            !Array.isArray(rawPaletteObj.states)
              ? (rawPaletteObj.states as NbtCompound)
              : null;
          const isTallSeagrassTop =
            (rawPaletteName === 'minecraft:seagrass' || rawPaletteName === 'seagrass') &&
            rawStates !== null &&
            normalizeStrState(rawStates.sea_grass_type) === 'double_top';
          if (isTallSeagrassTop && layer1 && flatIdx < layer1.length) {
            const wIdx = Number(layer1[flatIdx]);
            if (wIdx >= 0 && wIdx < paletteEntries.length) {
              const wEntry = paletteEntries[wIdx];
              if (wEntry) {
                const wSp = parseBlockSpec(wEntry.spec);
                if (wSp.baseId === 'minecraft:water' || wSp.baseId === 'minecraft:flowing_water') {
                  rawEntries.push([x, y, z, wEntry.spec]);
                }
              }
            }
          }
          continue;
        }

        let spec = entry.spec;
        const beData =
          unwrapBlockEntity(blockPosDataRaw?.[String(flatIdx)]) ??
          beByRelPos.get(`${x},${y},${z}`) ??
          null;

        if (entry.isBed && (spec === 'minecraft:bed' || spec.startsWith('minecraft:bed['))) {
          const colorIdx = Number(beData?.color ?? 14);
          const colorName = BEDROCK_DYE_COLORS[colorIdx] ?? 'red';
          spec = spec.replace(/^minecraft:bed/, `minecraft:${colorName}_bed`);
        } else if (entry.isBanner && beData && beData.Base !== undefined && spec.startsWith('minecraft:white_banner')) {
          const baseColorIdx = Math.max(0, Math.min(15, 15 - Number(beData.Base)));
          const colorName = BEDROCK_DYE_COLORS[baseColorIdx] ?? 'white';
          spec = spec.replace(/^minecraft:white_banner/, `minecraft:${colorName}_banner`);
        } else if (entry.isSkull && beData && beData.SkullType !== undefined) {
          const skullId = SKULL_TYPE_IDS[Number(beData.SkullType)] ?? 'minecraft:skeleton_skull';
          spec = spec.replace(/^minecraft:skeleton_skull/, skullId);
        } else if (beData && spec.split('[')[0] === 'minecraft:flower_pot') {
          const beId = String(beData.id ?? '').toLowerCase();
          if (
            beId === 'flowerpot' ||
            beId === 'flower_pot' ||
            beId === 'minecraft:flower_pot' ||
            beData.PlantBlock !== undefined ||
            beData.plantBlock !== undefined ||
            beData.plant_block !== undefined ||
            beData.Block !== undefined ||
            beData.plant !== undefined ||
            beData.item !== undefined ||
            beData.Item !== undefined
          ) {
            const pottedId = resolvePottedIdFromBe(beData);
            if (pottedId) {
              spec = pottedId;
            }
          }
        }

        if (beData && spec.includes('chest')) {
          const chestItems = parseBlockEntityChestItems(beData);
          if (chestItems) rawChestMap.set(`${x},${y},${z}`, chestItems);
        }

        if (layer1 && flatIdx < layer1.length) {
          const wIdx = Number(layer1[flatIdx]);
          if (wIdx >= 0 && wIdx < paletteEntries.length) {
            const wEntry = paletteEntries[wIdx];
            if (wEntry) {
              const wSp = parseBlockSpec(wEntry.spec);
              if (wSp.baseId === 'minecraft:water' || wSp.baseId === 'minecraft:flowing_water') {
                spec = withWaterlogged(
                  spec,
                  wSp.baseId === 'minecraft:flowing_water' ? 'flowing_water' : 'water',
                  wSp.baseId === 'minecraft:flowing_water' ? wSp.depth : undefined,
                );
              }
            }
          }
        }

        rawEntries.push([x, y, z, spec]);
      }
    }
  }

  if (rawEntries.length === 0) {
    throw new Error('No blocks found in this .mcstructure file.');
  }

  const { blocks, dx, dy, dz, clippedCount } = centerAndClampBlocks(rawEntries);
  const chestInventories: Record<string, (ChestSlotItem | null)[]> = {};
  for (const [rawKey, items] of rawChestMap.entries()) {
    const parts = rawKey.split(',');
    const tx = Number(parts[0]) + dx;
    const ty = Number(parts[1]) + dy;
    const tz = Number(parts[2]) + dz;
    const shiftedKey = `${tx},${ty},${tz}`;
    if (shiftedKey in blocks) {
      chestInventories[shiftedKey] = items;
    }
  }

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
    chestInventories,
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
