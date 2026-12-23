import {
  BEDROCK_BLOCK_VERSION,
  BEDROCK_ENCHANT_NUMERIC_ID,
  compileBlockForBedrock,
  getDoubleChestPairOffsets,
  isContainerChestBlockIdCanonical,
  nbtInt,
  type CompiledPaletteEntry,
  type NbtStateValue,
} from './bedrockBlockCompiler';
import { toBedrockBlockId } from './bedrockIds';
import { parseBlockSpec } from './blocks';
import { entriesFromMap, sanitizeFileName, type ScriptChestItem } from './scriptGenerator';

export type ExportFormat = 'js' | 'mcstructure';

export interface McStructureStats {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  blockCount: number;
  paletteCount: number;
}

const TAG_END = 0;
const TAG_BYTE = 1;
const TAG_SHORT = 2;
const TAG_INT = 3;
const TAG_STRING = 8;
const TAG_LIST = 9;
const TAG_COMPOUND = 10;

interface ChestNbtItem {
  slot: number;
  name: string;
  count: number;
  enchants: Array<{ id: number; lvl: number }>;
}

interface StructureBlockEntity {
  flatIdx: number;
  x: number;
  y: number;
  z: number;
  kind: 'flower_pot' | 'bed' | 'banner' | 'chest';
  plantName?: string;
  bedColor?: number;
  bannerBase?: number;
  chestItems?: ChestNbtItem[];
  pairX?: number;
  pairZ?: number;
  pairLead?: boolean;
}

interface BuiltStructure {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  layer0: number[];
  layer1: number[];
  palette: CompiledPaletteEntry[];
  blockEntities: StructureBlockEntity[];
  blockCount: number;
}

function toFullBedrockItemId(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed) return '';
  const withNs = trimmed.startsWith('minecraft:') ? trimmed : `minecraft:${trimmed}`;
  return toBedrockBlockId(withNs);
}

function buildChestNbtItems(
  slots: (ScriptChestItem | null)[] | undefined,
  startSlot: number,
  endSlot: number,
): ChestNbtItem[] {
  if (!Array.isArray(slots) || slots.length === 0) return [];
  const items: ChestNbtItem[] = [];
  const limit = Math.min(slots.length, endSlot);
  for (let i = startSlot; i < limit; i++) {
    const slot = slots[i];
    if (!slot || typeof slot.id !== 'string') continue;
    const count = Math.floor(Number(slot.count));
    if (!Number.isFinite(count) || count <= 0) continue;
    const name = toFullBedrockItemId(slot.id);
    if (!name || name === 'minecraft:') continue;
    const enchants: Array<{ id: number; lvl: number }> = [];
    if (Array.isArray(slot.enchantments)) {
      for (const e of slot.enchantments) {
        if (!e || typeof e.id !== 'string') continue;
        const cleanId = e.id.replace(/^minecraft:/, '').trim();
        const numId = BEDROCK_ENCHANT_NUMERIC_ID[cleanId];
        const lvl = Math.floor(Number(e.level));
        if (numId === undefined || !Number.isFinite(lvl) || lvl < 1) continue;
        enchants.push({ id: numId, lvl: Math.max(1, Math.min(255, lvl)) });
      }
    }
    items.push({
      slot: i - startSlot,
      name,
      count: Math.max(1, Math.min(64, count)),
      enchants,
    });
  }
  return items;
}

function buildStructureData(
  blocks: Record<string, string>,
  chestInventories?: Record<string, (ScriptChestItem | null)[]>,
): BuiltStructure {
  const entries = entriesFromMap(blocks);
  if (entries.length === 0) {
    return {
      sizeX: 1,
      sizeY: 1,
      sizeZ: 1,
      layer0: [-1],
      layer1: [-1],
      palette: [],
      blockEntities: [],
      blockCount: 0,
    };
  }

  const placed: Array<{ x: number; y: number; z: number; entry: CompiledPaletteEntry; waterEntry?: CompiledPaletteEntry }> = [];
  const extraPlaced: Array<{ x: number; y: number; z: number; entry: CompiledPaletteEntry; waterEntry?: CompiledPaletteEntry }> = [];
  const rawEntities: Array<{
    x: number;
    y: number;
    z: number;
    kind: 'flower_pot' | 'bed' | 'banner' | 'chest';
    plantName?: string;
    bedColor?: number;
    bannerBase?: number;
    chestItems?: ChestNbtItem[];
    pairX?: number;
    pairZ?: number;
    pairLead?: boolean;
  }> = [];

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  const trackBounds = (x: number, y: number, z: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  };

  const track = (x: number, y: number, z: number, entry: CompiledPaletteEntry, waterEntry?: CompiledPaletteEntry) => {
    trackBounds(x, y, z);
    placed.push({ x, y, z, entry, waterEntry });
  };

  for (const b of entries) {
    const compiled = compileBlockForBedrock(b.blockId, b.x, b.y, b.z, blocks);
    const sp = parseBlockSpec(b.blockId);
    const waterEntry: CompiledPaletteEntry | undefined = sp.waterlogged
      ? {
          name: sp.waterlogged === 'flowing_water' ? 'minecraft:flowing_water' : 'minecraft:water',
          states: { liquid_depth: nbtInt(sp.waterlogged === 'flowing_water' ? Math.max(0, Math.min(8, sp.depth ?? 0)) : 0) },
          version: BEDROCK_BLOCK_VERSION,
        }
      : undefined;
    track(b.x, b.y, b.z, compiled.primary, waterEntry);
    if (compiled.extra) {
      const ex = b.x + compiled.extra.dx;
      const ey = b.y + compiled.extra.dy;
      const ez = b.z + compiled.extra.dz;
      const targetRaw = blocks[`${ex},${ey},${ez}`];
      let extraWater = waterEntry;
      if (targetRaw) {
        const targetSp = parseBlockSpec(targetRaw);
        if (targetSp.baseId === 'minecraft:water' || targetSp.baseId === 'minecraft:flowing_water') {
          extraWater = {
            name: targetSp.baseId,
            states: {
              liquid_depth: nbtInt(
                targetSp.baseId === 'minecraft:flowing_water' ? Math.max(0, Math.min(8, targetSp.depth ?? 0)) : 0,
              ),
            },
            version: BEDROCK_BLOCK_VERSION,
          };
        }
      }
      trackBounds(ex, ey, ez);
      extraPlaced.push({
        x: ex,
        y: ey,
        z: ez,
        entry: compiled.extra.entry,
        waterEntry: extraWater,
      });
    }
    for (const ent of compiled.entities) {
      rawEntities.push({
        x: b.x + ent.dx,
        y: b.y + ent.dy,
        z: b.z + ent.dz,
        kind: ent.kind,
        plantName: ent.plantName,
        bedColor: ent.bedColor,
        bannerBase: ent.bannerBase,
      });
    }
  }
  if (extraPlaced.length > 0) {
    placed.push(...extraPlaced);
  }

  const sizeX = Math.max(1, maxX - minX + 1);
  const sizeY = Math.max(1, maxY - minY + 1);
  const sizeZ = Math.max(1, maxZ - minZ + 1);
  const total = sizeX * sizeY * sizeZ;
  const layer0 = new Array<number>(total).fill(-1);
  const layer1 = new Array<number>(total).fill(-1);

  const palette: CompiledPaletteEntry[] = [];
  const paletteIndexMap = new Map<string, number>();

  const getPaletteIndex = (entry: CompiledPaletteEntry): number => {
    const stateKeys = Object.keys(entry.states).sort();
    const sig = `${entry.name}|${stateKeys.map((k) => `${k}:${entry.states[k].type}=${entry.states[k].value}`).join(',')}`;
    const existing = paletteIndexMap.get(sig);
    if (existing !== undefined) return existing;
    const idx = palette.length;
    palette.push(entry);
    paletteIndexMap.set(sig, idx);
    return idx;
  };

  for (const p of placed) {
    const rx = p.x - minX;
    const ry = p.y - minY;
    const rz = p.z - minZ;
    // Exact Bedrock .mcstructure flat order: X-major, Y-middle, Z-minor
    const flatIdx = (rx * sizeY + ry) * sizeZ + rz;
    layer0[flatIdx] = getPaletteIndex(p.entry);
    if (p.waterEntry) {
      layer1[flatIdx] = getPaletteIndex(p.waterEntry);
    }
  }

  const entityByIdx = new Map<number, StructureBlockEntity>();
  for (const ent of rawEntities) {
    const rx = ent.x - minX;
    const ry = ent.y - minY;
    const rz = ent.z - minZ;
    const flatIdx = (rx * sizeY + ry) * sizeZ + rz;
    entityByIdx.set(flatIdx, {
      flatIdx,
      x: rx,
      y: ry,
      z: rz,
      kind: ent.kind,
      plantName: ent.plantName,
      bedColor: ent.bedColor,
      bannerBase: ent.bannerBase,
    });
  }

  // Export paired double chest metadata + custom chest inventories (with enchantments!)
  const pairOffsets = getDoubleChestPairOffsets(blocks);
  const handledPairKeys = new Set<string>();
  for (const b of entries) {
    const bracket = b.blockId.indexOf('[');
    const baseId = bracket === -1 ? b.blockId : b.blockId.slice(0, bracket);
    if (!isContainerChestBlockIdCanonical(baseId)) continue;

    const key = `${b.x},${b.y},${b.z}`;
    const rx = b.x - minX;
    const ry = b.y - minY;
    const rz = b.z - minZ;
    const flatIdx = (rx * sizeY + ry) * sizeZ + rz;

    const partner = pairOffsets.get(key);
    if (partner) {
      const pKey = `${partner[0]},${partner[1]},${partner[2]}`;
      if (handledPairKeys.has(key)) continue;
      handledPairKeys.add(key);
      handledPairKeys.add(pKey);

      const slots = chestInventories?.[key] ?? chestInventories?.[pKey];
      const leadItems = buildChestNbtItems(slots, 0, 27);
      const tailItems = buildChestNbtItems(slots, 27, 54);
      const prx = partner[0] - minX;
      const pry = partner[1] - minY;
      const prz = partner[2] - minZ;
      const pFlatIdx = (prx * sizeY + pry) * sizeZ + prz;

      entityByIdx.set(flatIdx, {
        flatIdx,
        x: rx,
        y: ry,
        z: rz,
        kind: 'chest',
        chestItems: leadItems,
        pairX: prx,
        pairZ: prz,
        pairLead: true,
      });
      entityByIdx.set(pFlatIdx, {
        flatIdx: pFlatIdx,
        x: prx,
        y: pry,
        z: prz,
        kind: 'chest',
        chestItems: tailItems,
        pairX: rx,
        pairZ: rz,
        pairLead: false,
      });
      continue;
    }

    const items = buildChestNbtItems(chestInventories?.[key], 0, 27);
    if (items.length > 0) {
      entityByIdx.set(flatIdx, {
        flatIdx,
        x: rx,
        y: ry,
        z: rz,
        kind: 'chest',
        chestItems: items,
      });
    }
  }

  return {
    sizeX,
    sizeY,
    sizeZ,
    layer0,
    layer1,
    palette,
    blockEntities: Array.from(entityByIdx.values()).sort((a, b) => a.flatIdx - b.flatIdx),
    blockCount: entries.length,
  };
}

class NbtWriterLE {
  private chunks: number[] = [];
  private encoder = new TextEncoder();

  writeByte(v: number) {
    this.chunks.push(v & 0xff);
  }

  writeUInt16(v: number) {
    this.chunks.push(v & 0xff, (v >>> 8) & 0xff);
  }

  writeInt16(v: number) {
    this.chunks.push(v & 0xff, (v >>> 8) & 0xff);
  }

  writeInt32(v: number) {
    this.chunks.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);
  }

  writeStringPayload(str: string) {
    const bytes = this.encoder.encode(str);
    this.writeUInt16(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      this.chunks.push(bytes[i]);
    }
  }

  writeTagHeader(tagType: number, name: string) {
    this.writeByte(tagType);
    this.writeStringPayload(name);
  }

  writeIntList(values: number[]) {
    this.writeByte(TAG_INT);
    this.writeInt32(values.length);
    for (let i = 0; i < values.length; i++) {
      this.writeInt32(values[i]);
    }
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.chunks);
  }
}

/**
 * Generates a spec-compliant Minecraft Bedrock Edition binary Little-Endian NBT .mcstructure file.
 */
export function generateMcStructureBinary(
  blocks: Record<string, string>,
  chestInventories?: Record<string, (ScriptChestItem | null)[]>,
): Uint8Array {
  const data = buildStructureData(blocks, chestInventories);
  const w = new NbtWriterLE();

  // Root compound ""
  w.writeTagHeader(TAG_COMPOUND, '');

  // format_version: TAG_Int(1)
  w.writeTagHeader(TAG_INT, 'format_version');
  w.writeInt32(1);

  // size: TAG_List<TAG_Int> [sizeX, sizeY, sizeZ]
  w.writeTagHeader(TAG_LIST, 'size');
  w.writeIntList([data.sizeX, data.sizeY, data.sizeZ]);

  // structure_world_origin: TAG_List<TAG_Int> [0, 0, 0]
  w.writeTagHeader(TAG_LIST, 'structure_world_origin');
  w.writeIntList([0, 0, 0]);

  // structure: TAG_Compound
  w.writeTagHeader(TAG_COMPOUND, 'structure');

  // block_indices: TAG_List<TAG_List<TAG_Int>> (layer 0 = blocks, layer 1 = waterlogging)
  w.writeTagHeader(TAG_LIST, 'block_indices');
  w.writeByte(TAG_LIST);
  w.writeInt32(2);
  w.writeIntList(data.layer0);
  w.writeIntList(data.layer1);

  // entities: TAG_List<TAG_Compound> (empty)
  w.writeTagHeader(TAG_LIST, 'entities');
  w.writeByte(TAG_COMPOUND);
  w.writeInt32(0);

  // palette: TAG_Compound
  w.writeTagHeader(TAG_COMPOUND, 'palette');
  w.writeTagHeader(TAG_COMPOUND, 'default');

  // block_palette: TAG_List<TAG_Compound>
  w.writeTagHeader(TAG_LIST, 'block_palette');
  w.writeByte(TAG_COMPOUND);
  w.writeInt32(data.palette.length);
  for (const p of data.palette) {
    w.writeTagHeader(TAG_STRING, 'name');
    w.writeStringPayload(p.name);

    w.writeTagHeader(TAG_COMPOUND, 'states');
    for (const key of Object.keys(p.states).sort()) {
      const st = p.states[key];
      if (st.type === 'byte') {
        w.writeTagHeader(TAG_BYTE, key);
        w.writeByte(st.value);
      } else if (st.type === 'int') {
        w.writeTagHeader(TAG_INT, key);
        w.writeInt32(st.value);
      } else {
        w.writeTagHeader(TAG_STRING, key);
        w.writeStringPayload(st.value);
      }
    }
    w.writeByte(TAG_END);

    w.writeTagHeader(TAG_INT, 'version');
    w.writeInt32(p.version);

    w.writeByte(TAG_END);
  }

  // block_position_data: TAG_Compound (FlowerPot, Bed colors, Banner Base colors, Chest inventories)
  w.writeTagHeader(TAG_COMPOUND, 'block_position_data');
  for (const be of data.blockEntities) {
    w.writeTagHeader(TAG_COMPOUND, String(be.flatIdx));
    w.writeTagHeader(TAG_COMPOUND, 'block_entity_data');

    if (be.kind === 'flower_pot' && be.plantName) {
      w.writeTagHeader(TAG_STRING, 'id');
      w.writeStringPayload('FlowerPot');
      w.writeTagHeader(TAG_INT, 'x');
      w.writeInt32(be.x);
      w.writeTagHeader(TAG_INT, 'y');
      w.writeInt32(be.y);
      w.writeTagHeader(TAG_INT, 'z');
      w.writeInt32(be.z);
      w.writeTagHeader(TAG_COMPOUND, 'PlantBlock');
      w.writeTagHeader(TAG_STRING, 'name');
      w.writeStringPayload(be.plantName);
      w.writeTagHeader(TAG_COMPOUND, 'states');
      w.writeByte(TAG_END);
      w.writeTagHeader(TAG_INT, 'version');
      w.writeInt32(BEDROCK_BLOCK_VERSION);
      w.writeByte(TAG_END); // end PlantBlock
    } else if (be.kind === 'bed') {
      w.writeTagHeader(TAG_STRING, 'id');
      w.writeStringPayload('Bed');
      w.writeTagHeader(TAG_INT, 'x');
      w.writeInt32(be.x);
      w.writeTagHeader(TAG_INT, 'y');
      w.writeInt32(be.y);
      w.writeTagHeader(TAG_INT, 'z');
      w.writeInt32(be.z);
      w.writeTagHeader(TAG_BYTE, 'color');
      w.writeByte(be.bedColor ?? 14);
    } else if (be.kind === 'banner') {
      w.writeTagHeader(TAG_STRING, 'id');
      w.writeStringPayload('Banner');
      w.writeTagHeader(TAG_INT, 'x');
      w.writeInt32(be.x);
      w.writeTagHeader(TAG_INT, 'y');
      w.writeInt32(be.y);
      w.writeTagHeader(TAG_INT, 'z');
      w.writeInt32(be.z);
      w.writeTagHeader(TAG_INT, 'Base');
      w.writeInt32(be.bannerBase ?? 15);
      w.writeTagHeader(TAG_INT, 'Type');
      w.writeInt32(0);
    } else if (be.kind === 'chest') {
      w.writeTagHeader(TAG_STRING, 'id');
      w.writeStringPayload('Chest');
      w.writeTagHeader(TAG_INT, 'x');
      w.writeInt32(be.x);
      w.writeTagHeader(TAG_INT, 'y');
      w.writeInt32(be.y);
      w.writeTagHeader(TAG_INT, 'z');
      w.writeInt32(be.z);
      if (be.pairX !== undefined && be.pairZ !== undefined) {
        w.writeTagHeader(TAG_INT, 'pairx');
        w.writeInt32(be.pairX);
        w.writeTagHeader(TAG_INT, 'pairz');
        w.writeInt32(be.pairZ);
        w.writeTagHeader(TAG_BYTE, 'pairlead');
        w.writeByte(be.pairLead ? 1 : 0);
      }
      const items = be.chestItems ?? [];
      w.writeTagHeader(TAG_LIST, 'Items');
      w.writeByte(TAG_COMPOUND);
      w.writeInt32(items.length);
      for (const item of items) {
        w.writeTagHeader(TAG_BYTE, 'Slot');
        w.writeByte(item.slot);
        w.writeTagHeader(TAG_STRING, 'Name');
        w.writeStringPayload(item.name);
        w.writeTagHeader(TAG_BYTE, 'Count');
        w.writeByte(item.count);
        w.writeTagHeader(TAG_SHORT, 'Damage');
        w.writeInt16(0);
        w.writeTagHeader(TAG_BYTE, 'WasPickedUp');
        w.writeByte(0);
        if (item.enchants.length > 0) {
          w.writeTagHeader(TAG_COMPOUND, 'tag');
          w.writeTagHeader(TAG_LIST, 'ench');
          w.writeByte(TAG_COMPOUND);
          w.writeInt32(item.enchants.length);
          for (const ench of item.enchants) {
            w.writeTagHeader(TAG_SHORT, 'id');
            w.writeInt16(ench.id);
            w.writeTagHeader(TAG_SHORT, 'lvl');
            w.writeInt16(ench.lvl);
            w.writeByte(TAG_END);
          }
          w.writeByte(TAG_END); // end tag
        }
        w.writeByte(TAG_END); // end item compound
      }
    }

    w.writeByte(TAG_END); // end block_entity_data
    w.writeByte(TAG_END); // end flatIdx compound
  }
  w.writeByte(TAG_END); // end block_position_data

  w.writeByte(TAG_END); // end default
  w.writeByte(TAG_END); // end palette
  w.writeByte(TAG_END); // end structure
  w.writeByte(TAG_END); // end root

  return w.toUint8Array();
}

function formatStateValue(st: NbtStateValue): string {
  if (st.type === 'byte') return `${st.value}b`;
  if (st.type === 'int') return `${st.value}`;
  return JSON.stringify(st.value);
}

/**
 * Generates a readable Bedrock .mcstructure SNBT preview for display in CodePanel.
 */
export function generateMcStructurePreview(
  _title: string,
  blocks: Record<string, string>,
  chestInventories?: Record<string, (ScriptChestItem | null)[]>,
): { text: string; stats: McStructureStats } {
  const data = buildStructureData(blocks, chestInventories);
  const maxShown = 256;
  const layer0Truncated = data.layer0.length > maxShown;
  const shownIndices = layer0Truncated ? data.layer0.slice(0, maxShown) : data.layer0;
  const layer1 = new Array<number>(shownIndices.length).fill(-1);

  const lines: string[] = [
    `{`,
    `  format_version: 1,`,
    `  size: [${data.sizeX}, ${data.sizeY}, ${data.sizeZ}],`,
    `  structure_world_origin: [0, 0, 0],`,
    `  structure: {`,
    `    block_indices: [`,
    `      [${shownIndices.join(', ')}${layer0Truncated ? ', ...' : ''}],`,
    `      [${layer1.join(', ')}${layer0Truncated ? ', ...' : ''}]`,
    `    ],`,
    `    entities: [],`,
    `    palette: {`,
    `      default: {`,
    `        block_palette: [`,
  ];

  data.palette.forEach((p, idx) => {
    const stateKeys = Object.keys(p.states).sort();
    const statesStr =
      stateKeys.length === 0
        ? '{}'
        : `{ ${stateKeys.map((k) => `${JSON.stringify(k)}: ${formatStateValue(p.states[k])}`).join(', ')} }`;
    const comma = idx < data.palette.length - 1 ? ',' : '';
    lines.push(`          { name: ${JSON.stringify(p.name)}, states: ${statesStr}, version: ${p.version} }${comma}`);
  });

  if (data.blockEntities.length === 0) {
    lines.push(
      `        ],`,
      `        block_position_data: {}`,
      `      }`,
      `    }`,
      `  }`,
      `}`,
    );
  } else {
    lines.push(`        ],`, `        block_position_data: {`);
    data.blockEntities.forEach((be, idx) => {
      const comma = idx < data.blockEntities.length - 1 ? ',' : '';
      if (be.kind === 'flower_pot' && be.plantName) {
        lines.push(
          `          "${be.flatIdx}": { block_entity_data: { id: "FlowerPot", x: ${be.x}, y: ${be.y}, z: ${be.z}, PlantBlock: { name: ${JSON.stringify(be.plantName)}, states: {}, version: ${BEDROCK_BLOCK_VERSION} } } }${comma}`,
        );
      } else if (be.kind === 'bed') {
        lines.push(
          `          "${be.flatIdx}": { block_entity_data: { id: "Bed", x: ${be.x}, y: ${be.y}, z: ${be.z}, color: ${be.bedColor ?? 14}b } }${comma}`,
        );
      } else if (be.kind === 'banner') {
        lines.push(
          `          "${be.flatIdx}": { block_entity_data: { id: "Banner", x: ${be.x}, y: ${be.y}, z: ${be.z}, Base: ${be.bannerBase ?? 15}, Type: 0 } }${comma}`,
        );
      } else if (be.kind === 'chest') {
        const pairStr =
          be.pairX !== undefined && be.pairZ !== undefined
            ? `, pairx: ${be.pairX}, pairz: ${be.pairZ}, pairlead: ${be.pairLead ? 1 : 0}b`
            : '';
        const itemCount = be.chestItems?.length ?? 0;
        lines.push(
          `          "${be.flatIdx}": { block_entity_data: { id: "Chest", x: ${be.x}, y: ${be.y}, z: ${be.z}${pairStr}, Items: [${itemCount} item${itemCount === 1 ? '' : 's'}] } }${comma}`,
        );
      }
    });
    lines.push(`        }`, `      }`, `    }`, `  }`, `}`);
  }

  return {
    text: lines.join('\n'),
    stats: {
      sizeX: data.sizeX,
      sizeY: data.sizeY,
      sizeZ: data.sizeZ,
      blockCount: data.blockCount,
      paletteCount: data.palette.length,
    },
  };
}

export function downloadMcStructureFile(title: string, bytes: Uint8Array): void {
  const fileName = `${sanitizeFileName(title || 'bedrock_build')}.mcstructure`;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
