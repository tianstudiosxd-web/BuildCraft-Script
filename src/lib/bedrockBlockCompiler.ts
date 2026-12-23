import { getPlantBlockIdFromPotted, toBedrockBlockId } from './bedrockIds';
import { getChestPartnerMap, getStackablePlantGroup, isEmptyFlowerPotBlockId, parseBlockSpec, type BlockFacing, type BlockWallMount } from './blocks';

export type NbtStateValue =
  | { type: 'byte'; value: number }
  | { type: 'int'; value: number }
  | { type: 'string'; value: string };

export interface CompiledPaletteEntry {
  name: string;
  states: Record<string, NbtStateValue>;
  version: number;
}

export interface CompiledBlockEntity {
  kind: 'flower_pot' | 'bed' | 'banner';
  dx: number;
  dy: number;
  dz: number;
  plantName?: string;
  bedColor?: number;
  bannerBase?: number;
}

export interface CompiledBlockPlacement {
  primary: CompiledPaletteEntry;
  extra?: { dx: number; dy: number; dz: number; entry: CompiledPaletteEntry };
  entities: CompiledBlockEntity[];
  /**
   * 0 = solid / structural blocks placed first
   * 1 = floor-dependent & multi-block items (doors, beds, carpets, rails, redstone, plants, pots)
   * 2 = wall / ceiling attachments placed last so supporting blocks already exist
   */
  phase: 0 | 1 | 2;
  /** Enriched spec suffix metadata for Script API exact state parity. */
  scriptSpec: string;
  /** Optional raw potted plant ID if this block is a potted flower pot. */
  pottedPlantId?: string;
  /** True when the block cannot be merged into a BlockVolume fill. */
  noFill: boolean;
}

// Modern Bedrock 1.21+ block state schema version (auto-upgraded seamlessly by newer Bedrock clients).
export const BEDROCK_BLOCK_VERSION = 18100737;

export const nbtByte = (value: boolean | number): NbtStateValue => ({
  type: 'byte',
  value: typeof value === 'boolean' ? (value ? 1 : 0) : value,
});
export const nbtInt = (value: number): NbtStateValue => ({ type: 'int', value });
export const nbtString = (value: string): NbtStateValue => ({ type: 'string', value });

// Official Bedrock dye color indices (0..15) for beds.
export const BEDROCK_BED_COLOR_INDEX: Record<string, number> = {
  white: 0,
  orange: 1,
  magenta: 2,
  light_blue: 3,
  yellow: 4,
  lime: 5,
  pink: 6,
  gray: 7,
  light_gray: 8,
  cyan: 9,
  purple: 10,
  blue: 11,
  brown: 12,
  green: 13,
  red: 14,
  black: 15,
};

// Official Bedrock Banner Base color indices (inverted dye order: 0 = black, 15 = white).
export const BEDROCK_BANNER_BASE_INDEX: Record<string, number> = {
  black: 0,
  red: 1,
  green: 2,
  brown: 3,
  blue: 4,
  purple: 5,
  cyan: 6,
  light_gray: 7,
  gray: 8,
  pink: 9,
  lime: 10,
  yellow: 11,
  light_blue: 12,
  magenta: 13,
  orange: 14,
  white: 15,
};

// Official Bedrock numeric enchantment IDs for .mcstructure item NBT `tag.ench`.
export const BEDROCK_ENCHANT_NUMERIC_ID: Record<string, number> = {
  protection: 0,
  fire_protection: 1,
  feather_falling: 2,
  blast_protection: 3,
  projectile_protection: 4,
  thorns: 5,
  respiration: 6,
  depth_strider: 7,
  aqua_affinity: 8,
  sharpness: 9,
  smite: 10,
  bane_of_arthropods: 11,
  knockback: 12,
  fire_aspect: 13,
  looting: 14,
  efficiency: 15,
  silk_touch: 16,
  unbreaking: 17,
  fortune: 18,
  power: 19,
  punch: 20,
  flame: 21,
  infinity: 22,
  luck_of_the_sea: 23,
  lure: 24,
  frost_walker: 25,
  mending: 26,
  binding: 27,
  binding_curse: 27,
  vanishing: 28,
  vanishing_curse: 28,
  impaling: 29,
  riptide: 30,
  loyalty: 31,
  channeling: 32,
  multishot: 33,
  piercing: 34,
  quick_charge: 35,
  soul_speed: 36,
  swift_sneak: 37,
  wind_burst: 38,
  density: 39,
  breach: 40,
};

const DIR_MAP: Record<string, number> = { north: 3, south: 2, west: 1, east: 0 };
const DOOR_DIR_MAP: Record<string, number> = { east: 0, south: 1, west: 2, north: 3 };
const HOOK_DIR_MAP: Record<string, number> = { south: 0, west: 1, north: 2, east: 3 };
const COCOA_DIR_MAP: Record<string, number> = { north: 0, west: 1, south: 2, east: 3 };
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
  north: 2,
  south: 3,
  west: 4,
  east: 5,
};
const LADDER_FACE_MAP: Record<string, number> = {
  north: 2,
  south: 3,
  west: 4,
  east: 5,
};
const GROUND_SIGN_DIR_MAP: Record<string, number> = {
  south: 0,
  west: 4,
  north: 8,
  east: 12,
};
// Builder banner cloth faces local +Z (`facing=north` -> rotY=0 -> faces SOUTH=0).
const BANNER_GROUND_DIR_MAP: Record<string, number> = {
  north: 0,
  east: 4,
  south: 8,
  west: 12,
};
const BLOCK_FACE_MAP: Record<string, string> = {
  floor: 'up',
  ceiling: 'down',
  north: 'north',
  south: 'south',
  west: 'west',
  east: 'east',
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

// Builder renders local +Z as front face (`[+X, -X, +Y, -Y, +Z=front, -Z=back]`),
// so `facing=north` (rotY=0) visually faces SOUTH (+Z). Flip horizontal directions
// so Bedrock's front face matches the exact direction seen in the Builder viewport.
export const FLIP_HORIZONTAL: Record<string, BlockFacing> = {
  north: 'south',
  south: 'north',
  east: 'west',
  west: 'east',
};

export function flipSixDir(rawFacing: string): string {
  if (rawFacing === 'up' || rawFacing === 'down') return rawFacing;
  return FLIP_HORIZONTAL[rawFacing] ?? 'south';
}

function getBaseId(rawSpec: string): string {
  const bracketIdx = rawSpec.indexOf('[');
  const rawBase = bracketIdx === -1 ? rawSpec : rawSpec.slice(0, bracketIdx);
  return toBedrockBlockId(rawBase.startsWith('minecraft:') ? rawBase : `minecraft:${rawBase}`);
}

function getShortId(baseId: string): string {
  return baseId.startsWith('minecraft:') ? baseId.slice('minecraft:'.length) : baseId;
}

export function isDoublePlantId(baseId: string): boolean {
  const s = getShortId(baseId);
  return (
    s === 'sunflower' ||
    s === 'lilac' ||
    s === 'rose_bush' ||
    s === 'peony' ||
    s === 'tall_grass' ||
    s === 'large_fern' ||
    s === 'tall_seagrass'
  );
}

export function isChestBlockIdCanonical(baseId: string): boolean {
  const s = getShortId(baseId);
  return s === 'chest' || s === 'trapped_chest' || s === 'ender_chest' || s.endsWith('copper_chest');
}

export function isContainerChestBlockIdCanonical(baseId: string): boolean {
  const s = getShortId(baseId);
  return s === 'chest' || s === 'trapped_chest' || s.endsWith('copper_chest');
}

/**
 * Returns true if the block at `rawSpec` acts as a solid support for vines, rails,
 * hanging lanterns, and wall attachments (approximates Builder's connect check).
 */
function isSolidSupport(rawSpec: string | undefined): boolean {
  if (!rawSpec) return false;
  const baseId = getBaseId(rawSpec);
  const s = getShortId(baseId);
  if (s === 'air' || s === 'water' || s === 'flowing_water' || s === 'lava' || s === 'flowing_lava' || s === 'fire' || s === 'soul_fire') return false;
  if (
    s.endsWith('_torch') ||
    s === 'torch' ||
    s.endsWith('_button') ||
    s === 'lever' ||
    s === 'ladder' ||
    s === 'vine' ||
    s.endsWith('_carpet') ||
    s.endsWith('_pressure_plate') ||
    s.endsWith('_rail') ||
    s === 'rail' ||
    s.endsWith('_sapling') ||
    s.endsWith('_flower') ||
    s.endsWith('_tulip') ||
    s.endsWith('_mushroom') ||
    s.endsWith('_roots') ||
    s.endsWith('_fungus') ||
    s.endsWith('_banner') ||
    s.endsWith('_sign') ||
    s.endsWith('_hanging_sign') ||
    s.endsWith('_candle') ||
    s === 'candle' ||
    s.endsWith('_lantern') ||
    s === 'lantern' ||
    s === 'redstone_wire' ||
    s === 'trip_wire' ||
    s === 'tripwire_hook' ||
    s === 'unpowered_repeater' ||
    s === 'powered_repeater' ||
    s === 'unpowered_comparator' ||
    s === 'powered_comparator' ||
    s === 'snow_layer' ||
    s === 'flower_pot' ||
    s.startsWith('potted_') ||
    s === 'dandelion' ||
    s === 'poppy' ||
    s === 'blue_orchid' ||
    s === 'allium' ||
    s === 'azure_bluet' ||
    s === 'oxeye_daisy' ||
    s === 'cornflower' ||
    s === 'lily_of_the_valley' ||
    s === 'wither_rose' ||
    s === 'torchflower' ||
    s === 'fern' ||
    s === 'short_grass' ||
    s === 'tall_grass' ||
    s === 'large_fern' ||
    s === 'sunflower' ||
    s === 'lilac' ||
    s === 'rose_bush' ||
    s === 'peony' ||
    s === 'deadbush' ||
    s === 'reeds' ||
    s === 'bamboo' ||
    s === 'seagrass' ||
    s === 'tall_seagrass' ||
    s === 'waterlily' ||
    s === 'web' ||
    s === 'cocoa' ||
    s === 'cake' ||
    s.endsWith('_door') ||
    s.endsWith('_bed') ||
    s === 'bed' ||
    s.endsWith('_slab') ||
    s.endsWith('_stairs') ||
    s.endsWith('_trapdoor') ||
    s.endsWith('_fence') ||
    s.endsWith('_fence_gate') ||
    s.endsWith('_wall') ||
    s.endsWith('_pane') ||
    s.endsWith('_bars')
  ) {
    return false;
  }
  return true;
}

function isWallBlock(rawSpec: string | undefined): boolean {
  if (!rawSpec) return false;
  const s = getShortId(getBaseId(rawSpec));
  return s.endsWith('_wall');
}

function isRailAt(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  const raw = blocks[`${x},${y},${z}`];
  if (!raw) return false;
  const s = getShortId(getBaseId(raw));
  return s === 'rail' || s === 'golden_rail' || s === 'detector_rail' || s === 'activator_rail';
}

function computeRailDirection(
  blocks: Record<string, string>,
  baseId: string,
  x: number,
  y: number,
  z: number,
  facing: string,
): number {
  const selfAboveSolid = isSolidSupport(blocks[`${x},${y + 1},${z}`]);
  const checkRailSide = (dx: number, dz: number): { conn: boolean; up: boolean } => {
    if (isRailAt(blocks, x + dx, y, z + dz)) return { conn: true, up: false };
    const sideSolid = isSolidSupport(blocks[`${x + dx},${y},${z + dz}`]);
    if (sideSolid) {
      if (!selfAboveSolid && isRailAt(blocks, x + dx, y + 1, z + dz)) {
        return { conn: true, up: true };
      }
      return { conn: false, up: false };
    }
    if (isRailAt(blocks, x + dx, y - 1, z + dz)) return { conn: true, up: false };
    return { conn: false, up: false };
  };

  const rN = checkRailSide(0, -1);
  const rE = checkRailSide(1, 0);
  const rS = checkRailSide(0, 1);
  const rW = checkRailSide(-1, 0);
  const canCurve = baseId === 'minecraft:rail';

  // Official Bedrock rail_direction values:
  // 0=N-S, 1=E-W, 2=asc_east, 3=asc_west, 4=asc_north, 5=asc_south,
  // 6=south_east, 7=south_west, 8=north_west, 9=north_east
  if (rN.up) return 4;
  if (rS.up) return 5;
  if (rE.up) return 2;
  if (rW.up) return 3;
  if (canCurve && rS.conn && rE.conn && !rN.conn && !rW.conn) return 6;
  if (canCurve && rS.conn && rW.conn && !rN.conn && !rE.conn) return 7;
  if (canCurve && rN.conn && rW.conn && !rS.conn && !rE.conn) return 8;
  if (canCurve && rN.conn && rE.conn && !rS.conn && !rW.conn) return 9;
  if (canCurve && rS.conn && rE.conn) return 6;
  if (canCurve && rS.conn && rW.conn) return 7;
  if (canCurve && rN.conn && rW.conn) return 8;
  if (canCurve && rN.conn && rE.conn) return 9;
  if ((rE.conn || rW.conn) && !(rN.conn || rS.conn)) return 1;
  if (rN.conn || rS.conn) return 0;
  return facing === 'east' || facing === 'west' ? 1 : 0;
}

function computeVineDirectionBits(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
  wall: BlockWallMount,
  facing: string,
): number {
  // Official Bedrock vine_direction_bits: 1=south wall, 2=west wall, 4=north wall, 8=east wall.
  // Builder `wall` indicates the outward facing direction from the wall:
  //   wall=north sits on +Z (south wall) -> bit 1
  //   wall=east  sits on -X (west wall)  -> bit 2
  //   wall=south sits on -Z (north wall) -> bit 4
  //   wall=west  sits on +X (east wall)  -> bit 8
  const wallToBit: Record<string, number> = {
    north: 1,
    east: 2,
    south: 4,
    west: 8,
  };
  if (wall !== 'floor' && wall !== 'ceiling') {
    return wallToBit[wall] ?? 4;
  }
  let bits = 0;
  if (isSolidSupport(blocks[`${x},${y},${z + 1}`])) bits |= 1; // south wall
  if (isSolidSupport(blocks[`${x - 1},${y},${z}`])) bits |= 2; // west wall
  if (isSolidSupport(blocks[`${x},${y},${z - 1}`])) bits |= 4; // north wall
  if (isSolidSupport(blocks[`${x + 1},${y},${z}`])) bits |= 8; // east wall
  if (bits !== 0) return bits;
  return wallToBit[facing] ?? 4;
}

function computeDoorHingeRight(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
  baseId: string,
  facing: BlockFacing,
): boolean {
  // Check adjacent block to the door's left side; if another matching door with same facing exists,
  // flip this door's hinge to "right" so double doors mirror each other cleanly in Bedrock.
  // Left offset when standing at the door looking along `facing`:
  const leftOffset: Record<BlockFacing, [number, number]> = {
    north: [-1, 0],
    south: [1, 0],
    east: [0, -1],
    west: [0, 1],
  };
  const [dx, dz] = leftOffset[facing];
  const neighborRaw = blocks[`${x + dx},${y},${z + dz}`];
  if (!neighborRaw) return false;
  const nSpec = parseBlockSpec(neighborRaw);
  return getBaseId(nSpec.baseId) === baseId && nSpec.facing === facing;
}

function isTripwireHookAttached(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
  hookDir: BlockWallMount | BlockFacing,
): boolean {
  const step: Record<string, [number, number]> = {
    north: [0, -1],
    south: [0, 1],
    east: [1, 0],
    west: [-1, 0],
  };
  const vec = step[hookDir];
  if (!vec) return false;
  const nextRaw = blocks[`${x + vec[0]},${y},${z + vec[1]}`];
  if (!nextRaw) return false;
  const nextId = getShortId(getBaseId(nextRaw));
  return nextId === 'trip_wire' || nextId === 'tripwire';
}

function resolveBedrockSignId(baseId: string, wall: BlockWallMount): { id: string; isWall: boolean } {
  const s = getShortId(baseId);
  const isWall = wall !== 'floor' && wall !== 'ceiling';
  if (s.endsWith('_wall_sign')) return { id: baseId, isWall: true };
  if (s.endsWith('_standing_sign')) return { id: baseId, isWall: false };
  const wood = s.replace(/_sign$/, '');
  return {
    id: isWall ? `minecraft:${wood}_wall_sign` : `minecraft:${wood}_standing_sign`,
    isWall,
  };
}

function resolveBedrockHangingSignId(baseId: string, wall: BlockWallMount): { id: string; isWall: boolean } {
  const s = getShortId(baseId);
  const isWall = wall !== 'floor' && wall !== 'ceiling';
  const wood = s.replace(/_wall_hanging_sign$/, '').replace(/_hanging_sign$/, '');
  return {
    id: `minecraft:${wood}_hanging_sign`,
    isWall,
  };
}

function isLanternId(shortId: string): boolean {
  return (
    shortId === 'lantern' ||
    shortId === 'soul_lantern' ||
    shortId.includes('copper_lantern')
  );
}

export function isHorizontalFrontFlippedBlock(shortId: string): boolean {
  return (
    shortId === 'chest' ||
    shortId === 'trapped_chest' ||
    shortId === 'ender_chest' ||
    shortId.endsWith('copper_chest') ||
    shortId === 'furnace' ||
    shortId === 'lit_furnace' ||
    shortId === 'blast_furnace' ||
    shortId === 'lit_blast_furnace' ||
    shortId === 'smoker' ||
    shortId === 'lit_smoker' ||
    shortId === 'stonecutter' ||
    shortId === 'stonecutter_block' ||
    shortId === 'beehive' ||
    shortId === 'bee_nest' ||
    shortId === 'carved_pumpkin' ||
    shortId === 'lit_pumpkin' ||
    shortId === 'loom' ||
    shortId === 'cartography_table' ||
    shortId === 'chiseled_bookshelf' ||
    shortId === 'calibrated_sculk_sensor' ||
    shortId === 'decorated_pot' ||
    shortId === 'dried_ghast' ||
    shortId.includes('copper_golem_statue') ||
    (shortId.endsWith('_shelf') && shortId !== 'chiseled_bookshelf')
  );
}

export function isSixWayFrontFlippedBlock(shortId: string): boolean {
  return (
    shortId === 'piston' ||
    shortId === 'sticky_piston' ||
    shortId === 'dispenser' ||
    shortId === 'dropper' ||
    shortId === 'barrel' ||
    shortId === 'crafter' ||
    shortId === 'shulker_box' ||
    shortId.endsWith('_shulker_box') ||
    shortId === 'command_block' ||
    shortId === 'repeating_command_block' ||
    shortId === 'chain_command_block' ||
    shortId === 'jigsaw'
  );
}

function isNoStateSimpleBlock(shortId: string): boolean {
  return (
    shortId === 'air' ||
    shortId === 'water' ||
    shortId === 'flowing_water' ||
    shortId === 'lava' ||
    shortId === 'flowing_lava' ||
    shortId === 'stone' ||
    shortId === 'cobblestone' ||
    shortId === 'mossy_cobblestone' ||
    shortId === 'dirt' ||
    shortId === 'coarse_dirt' ||
    shortId === 'podzol' ||
    shortId === 'grass_block' ||
    shortId === 'mycelium' ||
    shortId === 'grass_path' ||
    shortId === 'farmland' ||
    shortId === 'sand' ||
    shortId === 'red_sand' ||
    shortId === 'gravel' ||
    shortId === 'clay' ||
    shortId === 'snow' ||
    shortId === 'snow_layer' ||
    shortId === 'ice' ||
    shortId === 'packed_ice' ||
    shortId === 'blue_ice' ||
    shortId === 'glass' ||
    shortId === 'tinted_glass' ||
    shortId.endsWith('_glass') ||
    shortId.endsWith('_glass_pane') ||
    shortId === 'glass_pane' ||
    shortId.endsWith('_bars') ||
    shortId.endsWith('_planks') ||
    shortId.endsWith('_wool') ||
    shortId.endsWith('_carpet') ||
    shortId.endsWith('_concrete') ||
    shortId.endsWith('_concrete_powder') ||
    shortId.endsWith('_terracotta') ||
    shortId === 'hardened_clay' ||
    shortId.endsWith('_bricks') ||
    shortId === 'brick_block' ||
    shortId === 'nether_brick' ||
    shortId === 'red_nether_brick' ||
    shortId === 'end_bricks' ||
    shortId.endsWith('_fence') ||
    shortId.endsWith('_wall') ||
    shortId.endsWith('_leaves') ||
    shortId.endsWith('_pressure_plate') ||
    shortId.endsWith('_ore') ||
    shortId === 'glowstone' ||
    shortId === 'sea_lantern' ||
    shortId === 'obsidian' ||
    shortId === 'crying_obsidian' ||
    shortId === 'bedrock' ||
    shortId === 'netherrack' ||
    shortId === 'soul_sand' ||
    shortId === 'soul_soil' ||
    shortId === 'end_stone' ||
    shortId === 'bookshelf' ||
    shortId === 'crafting_table' ||
    shortId === 'tnt' ||
    shortId === 'sponge' ||
    shortId === 'wet_sponge' ||
    shortId === 'magma' ||
    shortId === 'purpur_block' ||
    shortId === 'prismarine' ||
    shortId === 'prismarine_bricks' ||
    shortId === 'dark_prismarine' ||
    shortId === 'smooth_stone' ||
    shortId === 'andesite' ||
    shortId === 'polished_andesite' ||
    shortId === 'granite' ||
    shortId === 'polished_granite' ||
    shortId === 'diorite' ||
    shortId === 'polished_diorite' ||
    shortId === 'calcite' ||
    shortId === 'tuff' ||
    shortId === 'cobbled_deepslate' ||
    shortId === 'polished_deepslate' ||
    shortId === 'blackstone' ||
    shortId === 'polished_blackstone' ||
    shortId === 'redstone_block' ||
    shortId === 'iron_block' ||
    shortId === 'gold_block' ||
    shortId === 'diamond_block' ||
    shortId === 'emerald_block' ||
    shortId === 'lapis_block' ||
    shortId === 'coal_block' ||
    shortId === 'netherite_block' ||
    shortId === 'amethyst_block' ||
    shortId === 'budding_amethyst' ||
    shortId === 'quartz_block' ||
    shortId === 'smooth_quartz' ||
    shortId === 'chiseled_quartz_block' ||
    shortId === 'moss_block' ||
    shortId === 'pale_moss_block' ||
    shortId === 'target' ||
    shortId === 'slime' ||
    shortId === 'honey_block' ||
    shortId === 'honeycomb_block' ||
    shortId === 'enchanting_table' ||
    shortId === 'melon_block' ||
    shortId === 'pumpkin' ||
    shortId === 'cactus' ||
    shortId === 'reeds' ||
    shortId === 'bamboo' ||
    shortId === 'web' ||
    shortId === 'deadbush' ||
    shortId === 'waterlily' ||
    shortId === 'cauldron' ||
    shortId === 'water_cauldron' ||
    shortId === 'lava_cauldron' ||
    shortId === 'powder_snow_cauldron' ||
    shortId === 'composter' ||
    shortId === 'brewing_stand' ||
    shortId === 'cake' ||
    shortId === 'beacon' ||
    shortId === 'conduit' ||
    shortId === 'dragon_egg' ||
    shortId === 'heavy_core' ||
    shortId === 'fire' ||
    shortId === 'soul_fire' ||
    shortId === 'redstone_wire' ||
    shortId === 'trip_wire' ||
    shortId === 'flower_pot'
  );
}

function isPhase1FloorDependent(shortId: string): boolean {
  return (
    shortId.endsWith('_door') ||
    shortId === 'bed' ||
    shortId.endsWith('_bed') ||
    isDoublePlantId(`minecraft:${shortId}`) ||
    shortId.endsWith('_carpet') ||
    shortId === 'snow_layer' ||
    shortId.endsWith('_pressure_plate') ||
    shortId === 'rail' ||
    shortId === 'golden_rail' ||
    shortId === 'detector_rail' ||
    shortId === 'activator_rail' ||
    shortId === 'redstone_wire' ||
    shortId === 'trip_wire' ||
    shortId === 'unpowered_repeater' ||
    shortId === 'powered_repeater' ||
    shortId === 'unpowered_comparator' ||
    shortId === 'powered_comparator' ||
    shortId === 'flower_pot' ||
    shortId.startsWith('potted_') ||
    shortId === 'cake' ||
    shortId.endsWith('candle_cake') ||
    shortId === 'campfire' ||
    shortId === 'soul_campfire' ||
    shortId === 'candle' ||
    shortId.endsWith('_candle') ||
    shortId === 'sea_pickle' ||
    shortId === 'short_grass' ||
    shortId === 'fern' ||
    shortId === 'deadbush' ||
    shortId === 'dandelion' ||
    shortId === 'poppy' ||
    shortId === 'blue_orchid' ||
    shortId === 'allium' ||
    shortId === 'azure_bluet' ||
    shortId.endsWith('_tulip') ||
    shortId === 'oxeye_daisy' ||
    shortId === 'cornflower' ||
    shortId === 'lily_of_the_valley' ||
    shortId === 'wither_rose' ||
    shortId === 'torchflower' ||
    shortId.endsWith('_sapling') ||
    shortId.endsWith('_mushroom') ||
    shortId.endsWith('_fungus') ||
    shortId.endsWith('_roots') ||
    shortId === 'mangrove_propagule' ||
    shortId === 'azalea' ||
    shortId === 'flowering_azalea' ||
    shortId === 'pink_petals' ||
    shortId === 'wildflowers' ||
    shortId === 'leaf_litter' ||
    shortId === 'cactus' ||
    shortId === 'reeds' ||
    shortId === 'bamboo' ||
    shortId === 'waterlily' ||
    shortId === 'fire' ||
    shortId === 'soul_fire' ||
    shortId === 'turtle_egg' ||
    shortId === 'sniffer_egg' ||
    shortId === 'frogspawn' ||
    shortId === 'dripleaf' ||
    shortId === 'big_dripleaf' ||
    shortId === 'small_dripleaf'
  );
}

function isPhase2Attachment(shortId: string, wall: BlockWallMount): boolean {
  return (
    shortId === 'torch' ||
    shortId.endsWith('_torch') ||
    shortId.endsWith('_button') ||
    shortId === 'lever' ||
    shortId === 'ladder' ||
    shortId === 'vine' ||
    shortId === 'tripwire_hook' ||
    shortId === 'cocoa' ||
    shortId === 'end_rod' ||
    shortId === 'lightning_rod' ||
    shortId.includes('amethyst_bud') ||
    shortId === 'amethyst_cluster' ||
    shortId.endsWith('_sign') ||
    shortId.endsWith('_hanging_sign') ||
    shortId.endsWith('_banner') ||
    isLanternId(shortId) ||
    shortId === 'bell' ||
    shortId === 'pointed_dripstone' ||
    wall !== 'floor'
  );
}

function isLivingSeaPlantShortId(shortId: string): boolean {
  if (
    shortId === 'seagrass' ||
    shortId === 'tall_seagrass' ||
    shortId === 'kelp' ||
    shortId === 'kelp_plant'
  ) {
    return true;
  }
  if (shortId.startsWith('dead_')) return false;
  return (
    (shortId.endsWith('_coral') && !shortId.endsWith('_coral_block')) ||
    shortId.endsWith('_coral_fan')
  );
}

/**
 * Compiles a single placed block (with full world neighbor context) into exact
 * Minecraft Bedrock Edition 1.21+ palette entries, block entities, phase, and Script API spec.
 */
export function compileBlockForBedrock(
  rawSpec: string,
  x: number,
  y: number,
  z: number,
  blocks: Record<string, string>,
): CompiledBlockPlacement {
  const bracketIdx = rawSpec.indexOf('[');
  const rawBaseId = toBedrockBlockId(bracketIdx === -1 ? rawSpec : rawSpec.slice(0, bracketIdx));
  const shortId = getShortId(rawBaseId);

  const facingMatch = rawSpec.match(/facing=(north|east|south|west|up|down)/);
  const wallMatch = rawSpec.match(/wall=(floor|ceiling|north|east|south|west)/);
  const halfMatch = rawSpec.match(/half=(bottom|top)/);
  const axisMatch = rawSpec.match(/axis=(x|y|z)/);
  const openMatch = rawSpec.match(/open=(true|false)/);
  const doubleMatch = rawSpec.match(/double=(true|false)/);
  const depthMatch = rawSpec.match(/depth=(\d+)/);
  const waterloggedMatch = rawSpec.match(/waterlogged=(water|flowing_water)/);
  const countMatch = rawSpec.match(/count=(\d+)/);

  const rawFacing = facingMatch ? facingMatch[1] : null;
  const facing = (
    rawFacing && rawFacing !== 'up' && rawFacing !== 'down' ? rawFacing : 'north'
  ) as BlockFacing;
  const verticalOrFacing = rawFacing ?? (shortId === 'hopper' ? 'down' : shortId === 'barrel' || shortId.endsWith('_shulker_box') ? 'up' : 'north');
  const wall = (wallMatch ? wallMatch[1] : 'floor') as BlockWallMount;
  const half = halfMatch ? halfMatch[1] : 'bottom';
  const axis = axisMatch ? axisMatch[1] : null;
  const open = openMatch ? openMatch[1] === 'true' : false;
  const isDouble = doubleMatch ? doubleMatch[1] === 'true' : false;
  const stackCount = countMatch ? Math.max(1, Math.min(8, Number.parseInt(countMatch[1], 10) || 1)) : 1;
  const wlDepth = depthMatch ? Math.max(0, Math.min(8, Number.parseInt(depthMatch[1], 10) || 0)) : 0;
  const wlKind = waterloggedMatch ? (waterloggedMatch[1] as 'water' | 'flowing_water') : null;
  const wlSuffix = wlKind
    ? `,waterlogged=${wlKind}${wlKind === 'flowing_water' && wlDepth > 0 ? `,depth=${wlDepth}` : ''}`
    : '';
  const wlParts = wlKind
    ? [`waterlogged=${wlKind}`, ...(wlKind === 'flowing_water' && wlDepth > 0 ? [`depth=${wlDepth}`] : [])]
    : [];

  // 1. Potted flower pots -> canonical `minecraft:flower_pot` + FlowerPot PlantBlock NBT
  const plantId = getPlantBlockIdFromPotted(rawBaseId);
  if (plantId || isEmptyFlowerPotBlockId(rawBaseId)) {
    return {
      primary: {
        name: 'minecraft:flower_pot',
        states: {},
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: plantId
        ? [{ kind: 'flower_pot', dx: 0, dy: 0, dz: 0, plantName: plantId }]
        : [],
      phase: 1,
      scriptSpec: 'minecraft:flower_pot',
      pottedPlantId: plantId ?? undefined,
      noFill: true,
    };
  }

  // 2. Doors (2-block tall + auto double-door hinge mirroring!)
  if (shortId.endsWith('_door')) {
    const dir = DOOR_DIR_MAP[facing] ?? 3;
    const hingeRight = computeDoorHingeRight(blocks, x, y, z, rawBaseId, facing);
    return {
      primary: {
        name: rawBaseId,
        states: {
          direction: nbtInt(dir),
          upper_block_bit: nbtByte(false),
          open_bit: nbtByte(open),
          door_hinge_bit: nbtByte(hingeRight),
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
            door_hinge_bit: nbtByte(hingeRight),
          },
          version: BEDROCK_BLOCK_VERSION,
        },
      },
      entities: [],
      phase: 1,
      scriptSpec: `${rawBaseId}[facing=${facing},open=${open},hinge=${hingeRight ? 'right' : 'left'}]`,
      noFill: true,
    };
  }

  // 3. Beds (canonical `minecraft:bed` + foot/head + Bed color byte entity!)
  if (shortId === 'bed' || shortId.endsWith('_bed')) {
    const cfg = BED_DIR_MAP[facing] ?? BED_DIR_MAP.north;
    const colorName = shortId === 'bed' ? 'red' : shortId.replace(/_bed$/, '');
    const bedColor = BEDROCK_BED_COLOR_INDEX[colorName] ?? 14;
    return {
      primary: {
        name: 'minecraft:bed',
        states: {
          direction: nbtInt(cfg.dir),
          head_piece_bit: nbtByte(false),
          occupied_bit: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      extra: {
        dx: cfg.dx,
        dy: 0,
        dz: cfg.dz,
        entry: {
          name: 'minecraft:bed',
          states: {
            direction: nbtInt(cfg.dir),
            head_piece_bit: nbtByte(true),
            occupied_bit: nbtByte(false),
          },
          version: BEDROCK_BLOCK_VERSION,
        },
      },
      entities: [
        { kind: 'bed', dx: 0, dy: 0, dz: 0, bedColor },
        { kind: 'bed', dx: cfg.dx, dy: 0, dz: cfg.dz, bedColor },
      ],
      phase: 1,
      scriptSpec: `minecraft:bed[facing=${facing},color=${colorName}]`,
      noFill: true,
    };
  }

  // 3b. Liquids with depth state (water, flowing_water, lava, flowing_lava)
  if (
    shortId === 'water' ||
    shortId === 'flowing_water' ||
    shortId === 'lava' ||
    shortId === 'flowing_lava'
  ) {
    const depthMatch = rawSpec.match(/depth=(\d+)/);
    const parsedDepth = depthMatch ? Number.parseInt(depthMatch[1], 10) : 0;
    const depth = Number.isFinite(parsedDepth) ? Math.max(0, Math.min(8, parsedDepth)) : 0;
    return {
      primary: {
        name: rawBaseId,
        states: { liquid_depth: nbtInt(depth) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: depth > 0 ? `${rawBaseId}[depth=${depth}]` : rawBaseId,
      noFill: true,
    };
  }

  // 4. Double plants (sunflower, lilac, rose_bush, peony, tall_grass, large_fern, tall_seagrass)
  if (isDoublePlantId(rawBaseId)) {
    const aboveRaw = blocks[`${x},${y + 1},${z}`];
    const aboveBase = aboveRaw ? parseBlockSpec(aboveRaw).baseId : '';
    const aboveIsPlainWater = aboveBase === 'minecraft:water' || aboveBase === 'minecraft:flowing_water';
    const aboveOccupied = Boolean(aboveRaw);
    if (shortId === 'tall_seagrass') {
      return {
        primary: {
          name: 'minecraft:seagrass',
          states: {
            sea_grass_type: nbtString('double_bot'),
          },
          version: BEDROCK_BLOCK_VERSION,
        },
        extra:
          aboveOccupied && !aboveIsPlainWater
            ? undefined
            : {
                dx: 0,
                dy: 1,
                dz: 0,
                entry: {
                  name: 'minecraft:seagrass',
                  states: {
                    sea_grass_type: nbtString('double_top'),
                  },
                  version: BEDROCK_BLOCK_VERSION,
                },
              },
        entities: [],
        phase: 2,
        scriptSpec: `minecraft:tall_seagrass[double_plant=true${wlSuffix}]`,
        noFill: true,
      };
    }
    return {
      primary: {
        name: rawBaseId,
        states: {
          upper_block_bit: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      extra: aboveOccupied
        ? undefined
        : {
            dx: 0,
            dy: 1,
            dz: 0,
            entry: {
              name: rawBaseId,
              states: {
                upper_block_bit: nbtByte(true),
              },
              version: BEDROCK_BLOCK_VERSION,
            },
          },
      entities: [],
      phase: 1,
      scriptSpec: `${rawBaseId}[double_plant=true]`,
      noFill: true,
    };
  }

  // 5. Torches (floor + tilted wall mounts)
  if (shortId === 'torch' || shortId.endsWith('_torch')) {
    const tdir = TORCH_DIR_MAP[wall] ?? 'top';
    return {
      primary: {
        name: rawBaseId,
        states: { torch_facing_direction: nbtString(tdir) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: wall === 'floor' ? rawBaseId : `${rawBaseId}[wall=${wall}]`,
      noFill: true,
    };
  }

  // 6. Ladders (exact wall mount -> Bedrock facing_direction 2..5)
  if (shortId === 'ladder') {
    const mountDir = wall !== 'floor' && wall !== 'ceiling' ? wall : facing;
    const faceInt = LADDER_FACE_MAP[mountDir] ?? 2;
    return {
      primary: {
        name: 'minecraft:ladder',
        states: { facing_direction: nbtInt(faceInt) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: `minecraft:ladder[wall=${mountDir}]`,
      noFill: true,
    };
  }

  // 7. Vines (FIXED Bedrock bitmask 1=south, 2=west, 4=north, 8=east + multi-wall auto-attach!)
  if (shortId === 'vine') {
    const bits = computeVineDirectionBits(blocks, x, y, z, wall, facing);
    return {
      primary: {
        name: 'minecraft:vine',
        states: { vine_direction_bits: nbtInt(bits) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: `minecraft:vine[vine_bits=${bits}]`,
      noFill: true,
    };
  }

  // 8. Signs (wall_sign vs standing_sign)
  if (shortId.endsWith('_sign') && !shortId.endsWith('_hanging_sign')) {
    const { id: signId, isWall } = resolveBedrockSignId(rawBaseId, wall);
    if (isWall) {
      return {
        primary: {
          name: signId,
          states: { facing_direction: nbtInt(LADDER_FACE_MAP[wall] ?? 2) },
          version: BEDROCK_BLOCK_VERSION,
        },
        entities: [],
        phase: 2,
        scriptSpec: `${signId}[wall=${wall}]`,
        noFill: true,
      };
    }
    return {
      primary: {
        name: signId,
        states: { ground_sign_direction: nbtInt(GROUND_SIGN_DIR_MAP[facing] ?? 8) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: `${signId}[facing=${facing}]`,
      noFill: true,
    };
  }

  // 9. Hanging signs (Bedrock uses `<wood>_hanging_sign` with `hanging` bool for both wall & ceiling)
  if (shortId.endsWith('_hanging_sign')) {
    const { id: hsId, isWall } = resolveBedrockHangingSignId(rawBaseId, wall);
    if (isWall) {
      return {
        primary: {
          name: hsId,
          states: {
            facing_direction: nbtInt(LADDER_FACE_MAP[wall] ?? 2),
            hanging: nbtByte(false),
            attached_bit: nbtByte(false),
          },
          version: BEDROCK_BLOCK_VERSION,
        },
        entities: [],
        phase: 2,
        scriptSpec: `${hsId}[wall=${wall},hanging=false]`,
        noFill: true,
      };
    }
    return {
      primary: {
        name: hsId,
        states: {
          facing_direction: nbtInt(LADDER_FACE_MAP[facing] ?? 2),
          hanging: nbtByte(true),
          attached_bit: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: `${hsId}[facing=${facing},hanging=true]`,
      noFill: true,
    };
  }

  // 10. Banners (standing_banner / wall_banner + Banner Base color NBT)
  if (shortId.endsWith('_banner')) {
    const colorName = shortId.replace(/_wall_banner$/, '').replace(/_banner$/, '');
    const bannerBase = BEDROCK_BANNER_BASE_INDEX[colorName] ?? 15;
    const isWall = (wall !== 'floor' && wall !== 'ceiling') || shortId.endsWith('_wall_banner');
    if (isWall) {
      const mount = wall !== 'floor' && wall !== 'ceiling' ? wall : facing;
      return {
        primary: {
          name: 'minecraft:wall_banner',
          states: { facing_direction: nbtInt(LADDER_FACE_MAP[mount] ?? 2) },
          version: BEDROCK_BLOCK_VERSION,
        },
        entities: [{ kind: 'banner', dx: 0, dy: 0, dz: 0, bannerBase }],
        phase: 2,
        scriptSpec: `minecraft:wall_banner[wall=${mount},color=${colorName}]`,
        noFill: true,
      };
    }
    return {
      primary: {
        name: 'minecraft:standing_banner',
        states: { ground_sign_direction: nbtInt(BANNER_GROUND_DIR_MAP[facing] ?? 0) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [{ kind: 'banner', dx: 0, dy: 0, dz: 0, bannerBase }],
      phase: 1,
      scriptSpec: `minecraft:standing_banner[facing=${facing},color=${colorName}]`,
      noFill: true,
    };
  }

  // 11. Lanterns (auto-detect ceiling hanging state!)
  if (isLanternId(shortId)) {
    const hasAbove = Boolean(blocks[`${x},${y + 1},${z}`]);
    const hasBelow = Boolean(blocks[`${x},${y - 1},${z}`]);
    const hanging = wall === 'ceiling' || (hasAbove && !hasBelow);
    return {
      primary: {
        name: rawBaseId,
        states: { hanging: nbtByte(hanging) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: hanging ? 2 : 1,
      scriptSpec: hanging ? `${rawBaseId}[hanging=true]` : rawBaseId,
      noFill: true,
    };
  }

  // 12. Buttons
  if (shortId.endsWith('_button')) {
    return {
      primary: {
        name: rawBaseId,
        states: {
          facing_direction: nbtInt(BUTTON_FACE_MAP[wall] ?? 1),
          button_pressed_bit: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: wall === 'floor' ? rawBaseId : `${rawBaseId}[wall=${wall}]`,
      noFill: true,
    };
  }

  // 13. Stairs
  if (shortId.endsWith('_stairs')) {
    return {
      primary: {
        name: rawBaseId,
        states: {
          weirdo_direction: nbtInt(DIR_MAP[facing] ?? 3),
          upside_down_bit: nbtByte(half === 'top'),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec:
        facing === 'north' && half === 'bottom'
          ? `${rawBaseId}[facing=north]`
          : `${rawBaseId}[facing=${facing}${half === 'top' ? ',half=top' : ''}]`,
      noFill: true,
    };
  }

  // 14. Slabs (single top/bottom + double slab)
  if (shortId.endsWith('_slab')) {
    if (isDouble) {
      const doubleId = shortId.endsWith('_cut_copper_slab')
        ? rawBaseId.replace(/_cut_copper_slab$/, '_double_cut_copper_slab')
        : rawBaseId.replace(/_slab$/, '_double_slab');
      return {
        primary: {
          name: doubleId,
          states: {},
          version: BEDROCK_BLOCK_VERSION,
        },
        entities: [],
        phase: 0,
        scriptSpec: doubleId,
        noFill: false,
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
      entities: [],
      phase: 0,
      scriptSpec: `${rawBaseId}[half=${half}]`,
      noFill: true,
    };
  }

  // 15. Trapdoors
  if (shortId.endsWith('_trapdoor') || shortId === 'trapdoor') {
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
      entities: [],
      phase: 0,
      scriptSpec: `${rawBaseId}[facing=${facing}${half === 'top' ? ',half=top' : ''}${open ? ',open=true' : ''}]`,
      noFill: true,
    };
  }

  // 16. Fence gates (with auto in_wall_bit detection!)
  if (shortId.endsWith('_fence_gate') || shortId === 'fence_gate') {
    const ew = facing === 'north' || facing === 'south';
    const inWall = ew
      ? isWallBlock(blocks[`${x - 1},${y},${z}`]) || isWallBlock(blocks[`${x + 1},${y},${z}`])
      : isWallBlock(blocks[`${x},${y},${z - 1}`]) || isWallBlock(blocks[`${x},${y},${z + 1}`]);
    return {
      primary: {
        name: rawBaseId,
        states: {
          'minecraft:cardinal_direction': nbtString(facing),
          open_bit: nbtByte(open),
          in_wall_bit: nbtByte(inWall),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: `${rawBaseId}[facing=${facing}${open ? ',open=true' : ''}${inWall ? ',in_wall=true' : ''}]`,
      noFill: true,
    };
  }

  // 17. Lever
  if (shortId === 'lever') {
    const isEW = facing === 'east' || facing === 'west';
    const leverMap: Record<string, string> = {
      floor: isEW ? 'up_east_west' : 'up_north_south',
      ceiling: isEW ? 'down_east_west' : 'down_north_south',
      north: 'north',
      south: 'south',
      east: 'east',
      west: 'west',
    };
    const ldir = leverMap[wall] ?? 'up_north_south';
    return {
      primary: {
        name: 'minecraft:lever',
        states: {
          lever_direction: nbtString(ldir),
          open_bit: nbtByte(open),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: `minecraft:lever[wall=${wall}${isEW && (wall === 'floor' || wall === 'ceiling') ? ',facing=east' : ''}${open ? ',open=true' : ''}]`,
      noFill: true,
    };
  }

  // 18. 6-way directional cubes whose front face is +Z in the Builder (flip horizontal!)
  if (isSixWayFrontFlippedBlock(shortId)) {
    const bedDir = flipSixDir(verticalOrFacing);
    return {
      primary: {
        name: rawBaseId,
        states: { facing_direction: nbtInt(SIX_FACE_MAP[bedDir] ?? 1) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: `${rawBaseId}[facing=${bedDir}]`,
      noFill: true,
    };
  }

  // 19. Observer (flip horizontal so eye face & redstone dot match Builder 100%)
  if (shortId === 'observer') {
    const bedDir = flipSixDir(verticalOrFacing);
    return {
      primary: {
        name: 'minecraft:observer',
        states: { 'minecraft:facing_direction': nbtString(bedDir) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: `minecraft:observer[facing=${bedDir}]`,
      noFill: true,
    };
  }

  // 20. Hopper (Builder spout points -Z=north, so NO horizontal flip!)
  if (shortId === 'hopper') {
    const bedDir = verticalOrFacing === 'up' ? 'down' : verticalOrFacing;
    return {
      primary: {
        name: 'minecraft:hopper',
        states: { facing_direction: nbtInt(SIX_FACE_MAP[bedDir] ?? 0) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: `minecraft:hopper[facing=${bedDir}]`,
      noFill: true,
    };
  }

  // 21a. Amethyst buds & clusters (Bedrock 1.21+ uses `minecraft:block_face` string state)
  if (shortId.includes('amethyst_bud') || shortId === 'amethyst_cluster') {
    const faceStr = BLOCK_FACE_MAP[wall] ?? 'up';
    return {
      primary: {
        name: rawBaseId,
        states: { 'minecraft:block_face': nbtString(faceStr) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: wall === 'floor' ? rawBaseId : `${rawBaseId}[wall=${wall}]`,
      noFill: true,
    };
  }

  // 21b. Rods (lightning_rod, end_rod)
  if (shortId === 'lightning_rod' || shortId === 'end_rod') {
    return {
      primary: {
        name: rawBaseId,
        states: { facing_direction: nbtInt(BUTTON_FACE_MAP[wall] ?? 1) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: wall === 'floor' ? rawBaseId : `${rawBaseId}[wall=${wall}]`,
      noFill: true,
    };
  }

  // 22. Tripwire hook (auto-detect attached_bit!)
  if (shortId === 'tripwire_hook') {
    const hookDirKey = wall === 'floor' || wall === 'ceiling' ? facing : wall;
    const attached = isTripwireHookAttached(blocks, x, y, z, hookDirKey);
    return {
      primary: {
        name: 'minecraft:tripwire_hook',
        states: {
          direction: nbtInt(HOOK_DIR_MAP[hookDirKey] ?? 2),
          attached_bit: nbtByte(attached),
          powered_bit: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: `minecraft:tripwire_hook[wall=${hookDirKey}${attached ? ',attached=true' : ''}]`,
      noFill: true,
    };
  }

  // 23. Cocoa (stage 2 matching Builder's cocoa_stage2 model)
  if (shortId === 'cocoa') {
    return {
      primary: {
        name: 'minecraft:cocoa',
        states: {
          direction: nbtInt(COCOA_DIR_MAP[facing] ?? 0),
          age: nbtInt(2),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: `minecraft:cocoa[facing=${facing},age=2]`,
      noFill: true,
    };
  }

  // 24. End portal frame
  if (shortId === 'end_portal_frame') {
    return {
      primary: {
        name: 'minecraft:end_portal_frame',
        states: {
          'minecraft:cardinal_direction': nbtString(facing),
          end_portal_eye_bit: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: `minecraft:end_portal_frame[facing=${facing}]`,
      noFill: true,
    };
  }

  // 25. Rails (exact auto-connected slope & curve rail_direction 0..9!)
  if (
    shortId === 'rail' ||
    shortId === 'golden_rail' ||
    shortId === 'detector_rail' ||
    shortId === 'activator_rail'
  ) {
    const railDir = computeRailDirection(blocks, rawBaseId, x, y, z, facing);
    return {
      primary: {
        name: rawBaseId,
        states: { rail_direction: nbtInt(railDir) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: `${rawBaseId}[rail_direction=${railDir}]`,
      noFill: true,
    };
  }

  // 26a. Lectern (Builder's low reading edge faces -Z=north, so NO horizontal flip!)
  if (shortId === 'lectern') {
    return {
      primary: {
        name: 'minecraft:lectern',
        states: { 'minecraft:cardinal_direction': nbtString(facing) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: `minecraft:lectern[facing=${facing}]`,
      noFill: true,
    };
  }

  // 26b. Horizontal front-flipped blocks (chests, furnaces, stonecutter, shelf, decorated_pot, dried_ghast, statue, etc.)
  if (isHorizontalFrontFlippedBlock(shortId)) {
    const bedDir = FLIP_HORIZONTAL[facing] ?? 'south';
    return {
      primary: {
        name: rawBaseId,
        states: { 'minecraft:cardinal_direction': nbtString(bedDir) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: `${rawBaseId}[facing=${bedDir}]`,
      noFill: true,
    };
  }

  // 27. Campfires (lit matching Builder!)
  if (shortId === 'campfire' || shortId === 'soul_campfire') {
    return {
      primary: {
        name: rawBaseId,
        states: {
          'minecraft:cardinal_direction': nbtString(facing),
          extinguished: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: `${rawBaseId}[facing=${facing},extinguished=false]`,
      noFill: true,
    };
  }

  // 28. Candles (lit + 1..4 stack count)
  if (shortId === 'candle' || (shortId.endsWith('_candle') && !shortId.endsWith('candle_cake'))) {
    const candleCount = Math.min(3, Math.max(0, stackCount - 1));
    return {
      primary: {
        name: rawBaseId,
        states: {
          lit: nbtByte(true),
          candles: nbtInt(candleCount),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec:
        candleCount > 0 ? `${rawBaseId}[lit=true,candles=${candleCount}]` : `${rawBaseId}[lit=true]`,
      noFill: true,
    };
  }

  // 28b. Snow layers (height 0..7 => 1..8 layers)
  if (shortId === 'snow_layer') {
    const snowHeight = Math.min(7, Math.max(0, stackCount - 1));
    return {
      primary: {
        name: rawBaseId,
        states: {
          height: nbtInt(snowHeight),
          covered_bit: nbtByte(false),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: snowHeight > 0 ? `${rawBaseId}[height=${snowHeight}]` : rawBaseId,
      noFill: snowHeight > 0,
    };
  }

  // 28c. Turtle eggs (one_egg .. four_egg)
  if (shortId === 'turtle_egg') {
    const eggNames = ['one_egg', 'two_egg', 'three_egg', 'four_egg'] as const;
    const eggCountStr = eggNames[Math.min(3, Math.max(0, stackCount - 1))];
    return {
      primary: {
        name: rawBaseId,
        states: {
          turtle_egg_count: nbtString(eggCountStr),
          cracked_state: nbtString('no_cracks'),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: `${rawBaseId}[egg_count=${eggCountStr}]`,
      noFill: true,
    };
  }

  // 28d. Pink petals, wildflowers, leaf litter (growth 0..3 + cardinal facing)
  if (shortId === 'pink_petals' || shortId === 'wildflowers' || shortId === 'leaf_litter') {
    const growth = Math.min(3, Math.max(0, stackCount - 1));
    return {
      primary: {
        name: rawBaseId,
        states: {
          growth: nbtInt(growth),
          'minecraft:cardinal_direction': nbtString(facing),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: `${rawBaseId}[facing=${facing},growth=${growth}]`,
      noFill: true,
    };
  }

  // 28e. Sea pickles (cluster_count 0..3 + dead_bit/waterlogged)
  if (shortId === 'sea_pickle') {
    const clusterCount = Math.min(3, Math.max(0, stackCount - 1));
    const parts = [`cluster_count=${clusterCount}`, ...wlParts];
    return {
      primary: {
        name: rawBaseId,
        states: {
          cluster_count: nbtInt(clusterCount),
          dead_bit: nbtByte(!wlKind),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: wlKind ? 2 : 1,
      scriptSpec: `${rawBaseId}[${parts.join(',')}]`,
      noFill: true,
    };
  }

  // 28f. Pointed dripstone (hanging + 5-stage dripstone_thickness)
  if (shortId === 'pointed_dripstone') {
    const hanging = wall === 'ceiling';
    const dyTip = hanging ? -1 : 1;
    const dripAt = (ny: number): { hanging: boolean } | null => {
      const nRaw = blocks[`${x},${ny},${z}`];
      if (!nRaw) return null;
      const nBase = toBedrockBlockId(nRaw.split('[', 1)[0]);
      if (nBase !== 'minecraft:pointed_dripstone') return null;
      return { hanging: nRaw.includes('wall=ceiling') };
    };
    const tipNeighbor = dripAt(y + dyTip);
    const tipSame = Boolean(tipNeighbor && tipNeighbor.hanging === hanging);
    const tip2Neighbor = tipSame ? dripAt(y + 2 * dyTip) : null;
    const tip2Same = Boolean(tip2Neighbor && tip2Neighbor.hanging === hanging);
    const baseNeighbor = dripAt(y - dyTip);
    const baseSame = Boolean(baseNeighbor && baseNeighbor.hanging === hanging);
    const oppositeTip = Boolean(!tipSame && tipNeighbor && tipNeighbor.hanging !== hanging);
    const thickness = !tipSame
      ? oppositeTip
        ? 'merge'
        : 'tip'
      : !tip2Same
      ? 'frustum'
      : !baseSame
      ? 'base'
      : 'middle';
    const parts = [`hanging=${hanging}`, `thickness=${thickness}`, ...wlParts];
    return {
      primary: {
        name: rawBaseId,
        states: {
          dripstone_thickness: nbtString(thickness),
          hanging: nbtByte(hanging),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: `${rawBaseId}[${parts.join(',')}]`,
      noFill: true,
    };
  }

  // 29. Repeaters, comparators, anvil, bell, grindstone, big/small dripleaf, etc.
  if (
    shortId === 'unpowered_repeater' ||
    shortId === 'powered_repeater' ||
    shortId === 'unpowered_comparator' ||
    shortId === 'powered_comparator'
  ) {
    return {
      primary: {
        name: rawBaseId,
        states: { 'minecraft:cardinal_direction': nbtString(facing) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: `${rawBaseId}[facing=${facing}]`,
      noFill: true,
    };
  }

  if (shortId === 'anvil' || shortId === 'chipped_anvil' || shortId === 'damaged_anvil') {
    return {
      primary: {
        name: rawBaseId,
        states: { 'minecraft:cardinal_direction': nbtString(facing) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: `${rawBaseId}[facing=${facing}]`,
      noFill: true,
    };
  }

  if (shortId === 'bell' || shortId === 'grindstone') {
    const attachment =
      wall === 'ceiling' ? 'hanging' : wall === 'floor' ? 'standing' : 'side';
    const dirKey = wall !== 'floor' && wall !== 'ceiling' ? wall : facing;
    return {
      primary: {
        name: rawBaseId,
        states: {
          direction: nbtInt(HOOK_DIR_MAP[dirKey] ?? 2),
          attachment: nbtString(attachment),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: attachment === 'standing' ? 0 : 2,
      scriptSpec: `${rawBaseId}[facing=${dirKey},attachment=${attachment}]`,
      noFill: true,
    };
  }

  // 30. Pillar axis-rotatable blocks (logs, stems, wood, hyphae, basalt, bone, pillars, hay, deepslate, chains)
  if (axis) {
    return {
      primary: {
        name: rawBaseId,
        states: { pillar_axis: nbtString(axis) },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 0,
      scriptSpec: axis === 'y' ? rawBaseId : `${rawBaseId}[axis=${axis}]`,
      noFill: axis !== 'y',
    };
  }

  // 30b. Sea plants (seagrass, kelp, kelp_plant, living coral/fan) & waterlogged sea blocks
  // Always run in phase 2 (after phase 1 water blocks) and NEVER auto-add water for bare sea plants.
  if (isLivingSeaPlantShortId(shortId) || (wlKind && (shortId.endsWith('_coral') || shortId.endsWith('_coral_fan')))) {
    const parts: string[] = [];
    if (shortId.endsWith('_coral_fan') && wall !== 'floor' && wall !== 'ceiling') {
      parts.push(`wall=${wall}`);
    }
    parts.push(...wlParts);
    return {
      primary: {
        name: rawBaseId,
        states: {},
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 2,
      scriptSpec: parts.length > 0 ? `${rawBaseId}[${parts.join(',')}]` : rawBaseId,
      noFill: true,
    };
  }

  // 31. Simple non-directional blocks (never emit bogus cardinal_direction!)
  if (isNoStateSimpleBlock(shortId) || bracketIdx === -1) {
    const phase: 0 | 1 | 2 = isPhase2Attachment(shortId, wall)
      ? 2
      : isPhase1FloorDependent(shortId)
      ? 1
      : 0;
    return {
      primary: {
        name: rawBaseId,
        states: {},
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase,
      scriptSpec: rawBaseId,
      noFill: phase !== 0,
    };
  }

  if (shortId === 'big_dripleaf' || shortId === 'big_dripleaf_stem') {
    const aboveRaw = blocks[`${x},${y + 1},${z}`];
    const hasDripleafAbove = Boolean(
      aboveRaw &&
      getStackablePlantGroup(parseBlockSpec(aboveRaw).baseId) === 'big_dripleaf'
    );
    return {
      primary: {
        name: 'minecraft:big_dripleaf',
        states: {
          'minecraft:cardinal_direction': nbtString(facing),
          'big_dripleaf_head': nbtByte(!hasDripleafAbove),
          'big_dripleaf_tilt': nbtString('none'),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: `minecraft:big_dripleaf[facing=${facing}]`,
      noFill: true,
    };
  }

  if (shortId === 'small_dripleaf') {
    const aboveRaw = blocks[`${x},${y + 1},${z}`];
    const hasDripleafAbove = Boolean(
      aboveRaw &&
      getStackablePlantGroup(parseBlockSpec(aboveRaw).baseId) === 'small_dripleaf'
    );
    return {
      primary: {
        name: 'minecraft:small_dripleaf',
        states: {
          'minecraft:cardinal_direction': nbtString(facing),
          'upper_block_bit': nbtByte(!hasDripleafAbove),
        },
        version: BEDROCK_BLOCK_VERSION,
      },
      entities: [],
      phase: 1,
      scriptSpec: `minecraft:small_dripleaf[facing=${facing}]`,
      noFill: true,
    };
  }

  // 32. Remaining blocks with explicit facing metadata
  return {
    primary: {
      name: rawBaseId,
      states: { 'minecraft:cardinal_direction': nbtString(facing) },
      version: BEDROCK_BLOCK_VERSION,
    },
    entities: [],
    phase: isPhase2Attachment(shortId, wall) ? 2 : isPhase1FloorDependent(shortId) ? 1 : 0,
    scriptSpec: `${rawBaseId}[facing=${facing}]`,
    noFill: true,
  };
}

/**
 * Returns a map of chest coordinate key -> partner coordinate key for paired double chests,
 * matching the exact pairing rules used in the Builder viewport.
 */
export function getDoubleChestPairOffsets(blocks: Record<string, string>): Map<string, [number, number, number]> {
  const partners = getChestPartnerMap(blocks);
  const result = new Map<string, [number, number, number]>();
  for (const [key, side] of partners.entries()) {
    if (side === 'none') continue;
    const raw = blocks[key];
    if (!raw) continue;
    const sp = parseBlockSpec(raw);
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    let dx = 0;
    let dz = 0;
    if (sp.facing === 'east') dz = side === 'posX' ? 1 : -1;
    else if (sp.facing === 'south') dx = side === 'posX' ? -1 : 1;
    else if (sp.facing === 'west') dz = side === 'posX' ? -1 : 1;
    else dx = side === 'posX' ? 1 : -1;
    if (blocks[`${ix + dx},${iy},${iz + dz}`]) {
      result.set(key, [ix + dx, iy, iz + dz]);
    }
  }
  return result;
}
