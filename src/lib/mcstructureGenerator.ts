import { getPlantBlockIdFromPotted, toBedrockBlockId } from './bedrockIds';
import { entriesFromMap, sanitizeFileName } from './scriptGenerator';

export type ExportFormat = 'js' | 'mcstructure';

type NbtStateValue =
  | { type: 'byte'; value: number }
  | { type: 'int'; value: number }
  | { type: 'string'; value: string };

interface PaletteEntry {
  name: string;
  states: Record<string, NbtStateValue>;
  version: number;
}

export interface McStructureStats {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  blockCount: number;
  paletteCount: number;
}

// Bedrock 1.21+ block state schema version (auto-upgraded seamlessly by modern Bedrock clients).
const BEDROCK_BLOCK_VERSION = 18100737;

const TAG_END = 0;
const TAG_BYTE = 1;
const TAG_INT = 3;
const TAG_STRING = 8;
const TAG_LIST = 9;
const TAG_COMPOUND = 10;

const DIR_MAP: Record<string, number> = { north: 3, south: 2, west: 1, east: 0 };
const DOOR_DIR_MAP: Record<string, number> = { east: 0, south: 1, west: 2, north: 3 };
const HOOK_DIR_MAP: Record<string, number> = { south: 0, west: 1, north: 2, east: 3 };
const TORCH_DIR_MAP: Record<string, string> = {
  floor: 'top',
  east: 'west',
  west: 'east',
  south: 'north',
  north: 'south',
};
const BUTTON_FACE_MAP: Record<string, number> = {
  floor: 1,
  ceiling: 0,
  south: 2,
  north: 3,
  east: 4,
  west: 5,
};
const SIX_FACE_MAP: Record<string, number> = {
  down: 0,
  up: 1,
  north: 2,
  south: 3,
  west: 4,
  east: 5,
};
const BED_DIR_MAP: Record<string, { dx: number; dz: number; dir: number }> = {
  south: { dx: 0, dz: 1, dir: 0 },
  west: { dx: -1, dz: 0, dir: 1 },
  north: { dx: 0, dz: -1, dir: 2 },
  east: { dx: 1, dz: 0, dir: 3 },
};

const nbtByte = (value: boolean | number): NbtStateValue => ({
  type: 'byte',
  value: typeof value === 'boolean' ? (value ? 1 : 0) : value,
});
const nbtInt = (value: number): NbtStateValue => ({ type: 'int', value });
const nbtString = (value: string): NbtStateValue => ({ type: 'string', value });

function parseSpecToBedrock(rawSpec: string): {
  primary: PaletteEntry;
  extra?: { dx: number; dy: number; dz: number; entry: PaletteEntry };
} {
  const bracketIdx = rawSpec.indexOf('[');
  const rawBaseId = toBedrockBlockId(bracketIdx === -1 ? rawSpec : rawSpec.slice(0, bracketIdx));
  const hasState = bracketIdx !== -1;

  const facingMatch = rawSpec.match(/facing=(north|east|south|west|up|down)/);
  const wallMatch = rawSpec.match(/wall=(floor|ceiling|north|east|south|west)/);
  const halfMatch = rawSpec.match(/half=(bottom|top)/);
  const axisMatch = rawSpec.match(/axis=(x|y|z)/);
  const openMatch = rawSpec.match(/open=(true|false)/);
  const doubleMatch = rawSpec.match(/double=(true|false)/);

  const facing = facingMatch ? facingMatch[1] : 'north';
  const wall = wallMatch ? wallMatch[1] : 'floor';
  const half = halfMatch ? halfMatch[1] : 'bottom';
  const axis = axisMatch ? axisMatch[1] : null;
  const open = openMatch ? openMatch[1] === 'true' : false;
  const isDouble = doubleMatch ? doubleMatch[1] === 'true' : false;

  if (rawBaseId === 'minecraft:trip_wire') {
    return {
      primary: {
        name: 'minecraft:trip_wire',
        states: {},
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (getPlantBlockIdFromPotted(rawBaseId)) {
    return {
      primary: {
        name: 'minecraft:flower_pot',
        states: {},
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId.endsWith('_door')) {
    const dir = DOOR_DIR_MAP[facing] ?? 3;
    return {
      primary: {
        name: rawBaseId,
        states: {
          direction: nbtInt(dir),
          upper_block_bit: nbtByte(false),
          open_bit: nbtByte(open),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      extra: {
        dx: 0,
        dy: 1,
        dz: 0,
        entry: {
          name: rawBaseId,
          states: {
            direction: nbtInt(dir),
            upper_block_bit: nbtByte(true),
            open_bit: nbtByte(open),
          },
          version: BEDROCK_BLOCK_VERSION,
        },
      },
    };
  }

  if (rawBaseId === 'minecraft:bed' || rawBaseId.endsWith('_bed')) {
    const cfg = BED_DIR_MAP[facing] ?? BED_DIR_MAP.north;
    return {
      primary: {
        name: rawBaseId,
        states: {
          direction: nbtInt(cfg.dir),
          head_piece_bit: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      extra: {
        dx: cfg.dx,
        dy: 0,
        dz: cfg.dz,
        entry: {
          name: rawBaseId,
          states: {
            direction: nbtInt(cfg.dir),
            head_piece_bit: nbtByte(true),
          },
          version: BEDROCK_BLOCK_VERSION,
        },
      },
    };
  }

  if (!hasState) {
    return {
      primary: {
        name: rawBaseId,
        states: {},
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId === 'minecraft:torch' || rawBaseId.endsWith('_torch')) {
    return {
      primary: {
        name: rawBaseId,
        states: { torch_facing_direction: nbtString(TORCH_DIR_MAP[wall] ?? 'top') },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId === 'minecraft:vine') {
    const vineDirBits: Record<string, number> = {
      north: 1,
      east: 2,
      south: 4,
      west: 8,
    };
    const bits = vineDirBits[wall] ?? vineDirBits[facing] ?? 4;
    return {
      primary: {
        name: rawBaseId,
        states: { vine_direction_bits: nbtInt(bits) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId.endsWith('_button')) {
    return {
      primary: {
        name: rawBaseId,
        states: { facing_direction: nbtInt(BUTTON_FACE_MAP[wall] ?? 1) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId.endsWith('_stairs')) {
    return {
      primary: {
        name: rawBaseId,
        states: {
          weirdo_direction: nbtInt(DIR_MAP[facing] ?? 3),
          upside_down_bit: nbtByte(half === 'top'),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId.endsWith('_slab')) {
    if (isDouble) {
      const doubleId = rawBaseId.endsWith('_cut_copper_slab')
        ? rawBaseId.replace(/_cut_copper_slab$/, '_double_cut_copper_slab')
        : rawBaseId.replace(/_slab$/, '_double_slab');
      return {
        primary: {
          name: doubleId,
          states: {},
          version: BEDROCK_BLOCK_VERSION,
        },
      };
    }
    return {
      primary: {
        name: rawBaseId,
        states: {
          'minecraft:vertical_half': nbtString(half === 'top' ? 'top' : 'bottom'),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId.endsWith('_trapdoor')) {
    return {
      primary: {
        name: rawBaseId,
        states: {
          direction: nbtInt(DIR_MAP[facing] ?? 3),
          upside_down_bit: nbtByte(half === 'top'),
          open_bit: nbtByte(open),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId === 'minecraft:lever') {
    const isEW = facing === 'east' || facing === 'west';
    const leverMap: Record<string, string> = {
      floor: isEW ? 'up_east_west' : 'up_north_south',
      ceiling: isEW ? 'down_east_west' : 'down_north_south',
      north: 'north',
      south: 'south',
      east: 'east',
      west: 'west',
    };
    return {
      primary: {
        name: rawBaseId,
        states: { lever_direction: nbtString(leverMap[wall] ?? 'up_north_south') },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (
    rawBaseId === 'minecraft:piston' ||
    rawBaseId === 'minecraft:sticky_piston' ||
    rawBaseId === 'minecraft:dispenser' ||
    rawBaseId === 'minecraft:dropper' ||
    rawBaseId === 'minecraft:barrel' ||
    rawBaseId === 'minecraft:command_block' ||
    rawBaseId === 'minecraft:repeating_command_block' ||
    rawBaseId === 'minecraft:chain_command_block' ||
    rawBaseId === 'minecraft:jigsaw'
  ) {
    return {
      primary: {
        name: rawBaseId,
        states: { facing_direction: nbtInt(SIX_FACE_MAP[facing] ?? 1) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId === 'minecraft:hopper') {
    return {
      primary: {
        name: rawBaseId,
        states: { facing_direction: nbtInt(facingMatch ? (SIX_FACE_MAP[facing] ?? 0) : 0) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (
    rawBaseId === 'minecraft:lightning_rod' ||
    rawBaseId === 'minecraft:end_rod' ||
    rawBaseId.includes('amethyst_bud') ||
    rawBaseId === 'minecraft:amethyst_cluster'
  ) {
    return {
      primary: {
        name: rawBaseId,
        states: { facing_direction: nbtInt(BUTTON_FACE_MAP[wall] ?? 1) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId === 'minecraft:tripwire_hook') {
    const hookDirKey = wall === 'floor' || wall === 'ceiling' ? facing : wall;
    return {
      primary: {
        name: rawBaseId,
        states: { direction: nbtInt(HOOK_DIR_MAP[hookDirKey] ?? 2) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId === 'minecraft:cocoa' || rawBaseId === 'minecraft:end_portal_frame') {
    return {
      primary: {
        name: rawBaseId,
        states: { direction: nbtInt(DIR_MAP[facing] ?? 3) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (
    rawBaseId === 'minecraft:rail' ||
    rawBaseId === 'minecraft:golden_rail' ||
    rawBaseId === 'minecraft:detector_rail' ||
    rawBaseId === 'minecraft:activator_rail'
  ) {
    return {
      primary: {
        name: rawBaseId,
        states: { rail_direction: nbtInt(facing === 'east' || facing === 'west' ? 1 : 0) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (rawBaseId === 'minecraft:observer') {
    return {
      primary: {
        name: rawBaseId,
        states: { 'minecraft:facing_direction': nbtString(facing) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  if (axis) {
    return {
      primary: {
        name: rawBaseId,
        states: { pillar_axis: nbtString(axis) },
        version: BEDROCK_BLOCK_VERSION,
      },
    };
  }

  return {
    primary: {
      name: rawBaseId,
      states: { 'minecraft:cardinal_direction': nbtString(facing) },
      version: BEDROCK_BLOCK_VERSION,
    },
  };
}

interface PotEntityEntry {
  flatIdx: number;
  x: number;
  y: number;
  z: number;
  plantName: string;
}

interface BuiltStructure {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  layer0: number[];
  palette: PaletteEntry[];
  potEntities: PotEntityEntry[];
  blockCount: number;
}

function buildStructureData(blocks: Record<string, string>): BuiltStructure {
  const entries = entriesFromMap(blocks);
  if (entries.length === 0) {
    return {
      sizeX: 1,
      sizeY: 1,
      sizeZ: 1,
      layer0: [-1],
      palette: [],
      potEntities: [],
      blockCount: 0,
    };
  }

  const placed: Array<{ x: number; y: number; z: number; entry: PaletteEntry; plantName?: string | null }> = [];
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  const track = (x: number, y: number, z: number, entry: PaletteEntry, plantName?: string | null) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
    placed.push({ x, y, z, entry, plantName });
  };

  for (const b of entries) {
    const { primary, extra } = parseSpecToBedrock(b.blockId);
    const plantName = getPlantBlockIdFromPotted(b.blockId);
    track(b.x, b.y, b.z, primary, plantName);
    if (extra) {
      track(b.x + extra.dx, b.y + extra.dy, b.z + extra.dz, extra.entry);
    }
  }

  const sizeX = Math.max(1, maxX - minX + 1);
  const sizeY = Math.max(1, maxY - minY + 1);
  const sizeZ = Math.max(1, maxZ - minZ + 1);
  const total = sizeX * sizeY * sizeZ;
  const layer0 = new Array<number>(total).fill(-1);

  const palette: PaletteEntry[] = [];
  const paletteIndexMap = new Map<string, number>();

  const getPaletteIndex = (entry: PaletteEntry): number => {
    const stateKeys = Object.keys(entry.states).sort();
    const sig = `${entry.name}|${stateKeys.map((k) => `${k}:${entry.states[k].type}=${entry.states[k].value}`).join(',')}`;
    const existing = paletteIndexMap.get(sig);
    if (existing !== undefined) return existing;
    const idx = palette.length;
    palette.push(entry);
    paletteIndexMap.set(sig, idx);
    return idx;
  };

  const potEntityByIdx = new Map<number, PotEntityEntry>();
  for (const p of placed) {
    const rx = p.x - minX;
    const ry = p.y - minY;
    const rz = p.z - minZ;
    // Exact Bedrock .mcstructure flat order: X-major, Y-middle, Z-minor
    const flatIdx = (rx * sizeY + ry) * sizeZ + rz;
    layer0[flatIdx] = getPaletteIndex(p.entry);
    if (p.plantName) {
      potEntityByIdx.set(flatIdx, {
        flatIdx,
        x: rx,
        y: ry,
        z: rz,
        plantName: p.plantName,
      });
    } else {
      potEntityByIdx.delete(flatIdx);
    }
  }

  return {
    sizeX,
    sizeY,
    sizeZ,
    layer0,
    palette,
    potEntities: Array.from(potEntityByIdx.values()),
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
export function generateMcStructureBinary(blocks: Record<string, string>): Uint8Array {
  const data = buildStructureData(blocks);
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
  w.writeIntList(new Array<number>(data.layer0.length).fill(-1));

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

  // block_position_data: TAG_Compound (includes FlowerPot PlantBlock tile entities)
  w.writeTagHeader(TAG_COMPOUND, 'block_position_data');
  for (const pe of data.potEntities) {
    w.writeTagHeader(TAG_COMPOUND, String(pe.flatIdx));
    w.writeTagHeader(TAG_COMPOUND, 'block_entity_data');
    w.writeTagHeader(TAG_STRING, 'id');
    w.writeStringPayload('FlowerPot');
    w.writeTagHeader(TAG_INT, 'x');
    w.writeInt32(pe.x);
    w.writeTagHeader(TAG_INT, 'y');
    w.writeInt32(pe.y);
    w.writeTagHeader(TAG_INT, 'z');
    w.writeInt32(pe.z);
    w.writeTagHeader(TAG_COMPOUND, 'PlantBlock');
    w.writeTagHeader(TAG_STRING, 'name');
    w.writeStringPayload(pe.plantName);
    w.writeTagHeader(TAG_COMPOUND, 'states');
    w.writeByte(TAG_END);
    w.writeTagHeader(TAG_INT, 'version');
    w.writeInt32(BEDROCK_BLOCK_VERSION);
    w.writeByte(TAG_END); // end PlantBlock
    w.writeByte(TAG_END); // end block_entity_data
    w.writeByte(TAG_END); // end flatIdx compound
  }
  w.writeByte(TAG_END);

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
): { text: string; stats: McStructureStats } {
  const data = buildStructureData(blocks);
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

  if (data.potEntities.length === 0) {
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
    data.potEntities.forEach((pe, idx) => {
      const comma = idx < data.potEntities.length - 1 ? ',' : '';
      lines.push(
        `          "${pe.flatIdx}": { block_entity_data: { id: "FlowerPot", x: ${pe.x}, y: ${pe.y}, z: ${pe.z}, PlantBlock: { name: ${JSON.stringify(pe.plantName)}, states: {}, version: ${BEDROCK_BLOCK_VERSION} } } }${comma}`,
      );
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
  URL.revokeObjectURL(url);
}
