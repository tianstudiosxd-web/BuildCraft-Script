import { toBedrockBlockId } from './bedrockIds';
import {
  facingToBedOffset,
  getRestoredWaterSpec,
  getSameCellStackMax,
  getStackablePlantGroup,
  isBedBlockId,
  isDoorBlockId,
  isEmptyFlowerPotBlockId,
  isFlowerPotBlockId,
  parseBlockSpec,
  type BlockFacing,
  type BlockWallMount,
} from './blocks';
import { isVoxelCellOccupied } from './chunkMesher';

export type SupportFace = 'top' | 'bottom' | 'north' | 'south' | 'east' | 'west';

export interface PlacementValidationResult {
  valid: boolean;
  reason?: string;
}

const GRID_MIN_XZ = -68;
const GRID_MAX_XZ = 67;
const GRID_MAX_Y = 31;

const WALL_SUPPORT_OFFSET: Record<Exclude<BlockWallMount, 'floor' | 'ceiling'>, [number, number, number, SupportFace]> = {
  // Outward wall=north sits on the +Z neighbor's NORTH face
  north: [0, 0, 1, 'north'],
  // Outward wall=south sits on the -Z neighbor's SOUTH face
  south: [0, 0, -1, 'south'],
  // Outward wall=east sits on the -X neighbor's EAST face
  east: [-1, 0, 0, 'east'],
  // Outward wall=west sits on the +X neighbor's WEST face
  west: [1, 0, 0, 'west'],
};

const COCOA_SUPPORT_OFFSET: Record<BlockFacing, [number, number, number]> = {
  north: [0, 0, 1],
  east: [-1, 0, 0],
  south: [0, 0, -1],
  west: [1, 0, 0],
};

function getShortId(rawOrBase: string): string {
  const bracket = rawOrBase.indexOf('[');
  const base = toBedrockBlockId(bracket === -1 ? rawOrBase : rawOrBase.slice(0, bracket));
  return base.startsWith('minecraft:') ? base.slice('minecraft:'.length) : base;
}

function isAirShortId(s: string): boolean {
  return s === 'air' || s === 'cave_air' || s === 'void_air' || s === 'structure_void';
}

function isLiquidShortId(s: string): boolean {
  return s === 'water' || s === 'flowing_water' || s === 'lava' || s === 'flowing_lava';
}

function isJungleLogShortId(s: string): boolean {
  return (
    s === 'jungle_log' ||
    s === 'stripped_jungle_log' ||
    s === 'jungle_wood' ||
    s === 'stripped_jungle_wood'
  );
}

function isDoublePlantShortId(s: string): boolean {
  return (
    s === 'sunflower' ||
    s === 'lilac' ||
    s === 'rose_bush' ||
    s === 'peony' ||
    s === 'tall_grass' ||
    s === 'large_fern'
  );
}

function isLanternShortId(s: string): boolean {
  return s === 'lantern' || s === 'soul_lantern' || s.includes('copper_lantern');
}

function isTorchShortId(s: string): boolean {
  return s === 'torch' || s.endsWith('_torch');
}

function isAmethystShortId(s: string): boolean {
  return s.includes('amethyst_bud') || s === 'amethyst_cluster';
}

function isRailShortId(s: string): boolean {
  return s === 'rail' || s === 'golden_rail' || s === 'detector_rail' || s === 'activator_rail';
}

function isRedstoneDustShortId(s: string): boolean {
  return s === 'redstone_wire';
}

function isRepeaterOrComparatorShortId(s: string): boolean {
  return (
    s === 'unpowered_repeater' ||
    s === 'powered_repeater' ||
    s === 'unpowered_comparator' ||
    s === 'powered_comparator'
  );
}

function isSoilShortId(s: string): boolean {
  return (
    s === 'grass_block' ||
    s === 'dirt' ||
    s === 'coarse_dirt' ||
    s === 'podzol' ||
    s === 'rooted_dirt' ||
    s === 'moss_block' ||
    s === 'pale_moss_block' ||
    s === 'mud' ||
    s === 'muddy_mangrove_roots' ||
    s === 'farmland' ||
    s === 'farmland_wet'
  );
}

function isSandShortId(s: string): boolean {
  return s === 'sand' || s === 'red_sand';
}

function isNyliumShortId(s: string): boolean {
  return s === 'crimson_nylium' || s === 'warped_nylium';
}

function isTerracottaShortId(s: string): boolean {
  return s === 'hardened_clay' || s === 'terracotta' || s.endsWith('_terracotta');
}

function isRegularFlowerOrGrassShortId(s: string): boolean {
  return (
    s === 'dandelion' ||
    s === 'poppy' ||
    s === 'blue_orchid' ||
    s === 'allium' ||
    s === 'azure_bluet' ||
    s.endsWith('_tulip') ||
    s === 'oxeye_daisy' ||
    s === 'cornflower' ||
    s === 'lily_of_the_valley' ||
    s === 'torchflower' ||
    s === 'open_eyeblossom' ||
    s === 'closed_eyeblossom' ||
    s === 'short_grass' ||
    s === 'fern' ||
    s.endsWith('_sapling') ||
    s === 'mangrove_propagule' ||
    s === 'azalea' ||
    s === 'flowering_azalea' ||
    s === 'pink_petals' ||
    s === 'wildflowers'
  );
}

function isNetherPlantShortId(s: string): boolean {
  return (
    s === 'crimson_fungus' ||
    s === 'warped_fungus' ||
    s === 'crimson_roots' ||
    s === 'warped_roots'
  );
}

function isMushroomShortId(s: string): boolean {
  return s === 'red_mushroom' || s === 'brown_mushroom';
}

function isDoubleSlabShortId(s: string): boolean {
  return s.endsWith('_double_slab') || s.includes('_double_cut_copper_slab');
}

function isCoralPlantShortId(s: string): boolean {
  return s.endsWith('_coral') && !s.endsWith('_coral_block');
}

function isCoralFanShortId(s: string): boolean {
  return s.endsWith('_coral_fan');
}

function isBushShortId(s: string): boolean {
  return s === 'bush' || s === 'firefly_bush' || s === 'sweet_berry_bush';
}

function isSurfaceLichenShortId(s: string): boolean {
  return s === 'sculk_vein' || s === 'glow_lichen';
}

function isCenterPostShortId(s: string): boolean {
  return (
    s.endsWith('_fence') ||
    s.endsWith('_wall') ||
    s === 'iron_bars' ||
    s.endsWith('_bars') ||
    s === 'chain' ||
    s === 'iron_chain' ||
    s.endsWith('_chain') ||
    s === 'end_rod' ||
    s === 'lightning_rod'
  );
}

function isGlassShortId(s: string): boolean {
  return s === 'glass' || s === 'tinted_glass' || s.endsWith('_glass');
}

function isNonSolidDecorationShortId(s: string): boolean {
  return (
    isAirShortId(s) ||
    isLiquidShortId(s) ||
    s === 'fire' ||
    s === 'soul_fire' ||
    s === 'web' ||
    s === 'cobweb' ||
    s.endsWith('_glass_pane') ||
    s === 'glass_pane' ||
    s.endsWith('_bars') ||
    s.endsWith('_leaves') ||
    s === 'snow_layer' ||
    s.endsWith('_carpet') ||
    s.endsWith('_pressure_plate') ||
    isRailShortId(s) ||
    isTorchShortId(s) ||
    s.endsWith('_button') ||
    s === 'lever' ||
    s === 'ladder' ||
    s === 'vine' ||
    s.endsWith('_sign') ||
    s.endsWith('_hanging_sign') ||
    s.endsWith('_banner') ||
    isLanternShortId(s) ||
    s === 'candle' ||
    s.endsWith('_candle') ||
    s === 'flower_pot' ||
    s.startsWith('potted_') ||
    s.endsWith('_door') ||
    s.endsWith('_trapdoor') ||
    s === 'trapdoor' ||
    s.endsWith('_bed') ||
    s === 'bed' ||
    s.endsWith('_fence') ||
    s.endsWith('_fence_gate') ||
    s === 'fence_gate' ||
    s.endsWith('_wall') ||
    s === 'chain' ||
    s === 'iron_chain' ||
    s.endsWith('_chain') ||
    s === 'end_rod' ||
    s === 'lightning_rod' ||
    isAmethystShortId(s) ||
    s === 'cactus' ||
    s === 'cactus_flower' ||
    s === 'reeds' ||
    s === 'sugar_cane' ||
    s === 'bamboo' ||
    s === 'cake' ||
    s.endsWith('candle_cake') ||
    s === 'brewing_stand' ||
    s === 'cauldron' ||
    s === 'water_cauldron' ||
    s === 'lava_cauldron' ||
    s === 'powder_snow_cauldron' ||
    s === 'composter' ||
    s === 'anvil' ||
    s === 'chipped_anvil' ||
    s === 'damaged_anvil' ||
    s === 'grindstone' ||
    s === 'bell' ||
    s === 'lectern' ||
    s === 'enchanting_table' ||
    s === 'end_portal_frame' ||
    s === 'daylight_detector' ||
    s === 'daylight_detector_inverted' ||
    s === 'sculk_sensor' ||
    s === 'calibrated_sculk_sensor' ||
    s === 'sculk_shrieker' ||
    s === 'stonecutter' ||
    s === 'stonecutter_block' ||
    s === 'grass_path' ||
    s === 'dirt_path' ||
    s === 'farmland' ||
    s === 'farmland_wet' ||
    s === 'scaffolding' ||
    s === 'redstone_wire' ||
    s === 'trip_wire' ||
    s === 'tripwire' ||
    s === 'tripwire_hook' ||
    isRepeaterOrComparatorShortId(s) ||
    s === 'cocoa' ||
    s === 'deadbush' ||
    s === 'dead_bush' ||
    s === 'waterlily' ||
    s === 'lily_pad' ||
    s === 'sea_pickle' ||
    s === 'campfire' ||
    s === 'soul_campfire' ||
    s === 'turtle_egg' ||
    s === 'sniffer_egg' ||
    s === 'dragon_egg' ||
    s === 'heavy_core' ||
    s === 'conduit' ||
    s === 'decorated_pot' ||
    s === 'dried_ghast' ||
    s.includes('copper_golem_statue') ||
    s === 'chest' ||
    s === 'trapped_chest' ||
    s === 'ender_chest' ||
    s.endsWith('copper_chest') ||
    s === 'shulker_box' ||
    s.endsWith('_shulker_box') ||
    s === 'big_dripleaf' ||
    s === 'big_dripleaf_stem' ||
    s === 'small_dripleaf' ||
    s === 'leaf_litter' ||
    s === 'short_dry_grass' ||
    s === 'tall_dry_grass' ||
    isRegularFlowerOrGrassShortId(s) ||
    isDoublePlantShortId(s) ||
    isNetherPlantShortId(s) ||
    isMushroomShortId(s) ||
    s === 'wither_rose' ||
    s === 'head' ||
    s.endsWith('_head') ||
    s.endsWith('_skull') ||
    isSurfaceLichenShortId(s) ||
    s === 'cave_vines' ||
    s === 'cave_vines_plant' ||
    s === 'cave_vines_body_with_berries' ||
    s === 'cave_vines_head_with_berries' ||
    s === 'weeping_vines' ||
    s === 'weeping_vines_plant' ||
    s === 'twisting_vines' ||
    s === 'twisting_vines_plant' ||
    s === 'pale_hanging_moss' ||
    s === 'hanging_roots' ||
    s === 'spore_blossom' ||
    s === 'pointed_dripstone' ||
    isBushShortId(s) ||
    s === 'nether_wart' ||
    s === 'kelp' ||
    s === 'kelp_plant' ||
    s === 'seagrass' ||
    s === 'tall_seagrass' ||
    isCoralPlantShortId(s) ||
    isCoralFanShortId(s) ||
    s === 'chorus_flower'
  );
}

/**
 * Returns true if the block at (x, y, z) is a full solid opaque cube (matching Minecraft's
 * `isSolidFullBlock` / `canSupportCenter` for full faces). Virtual ground (y < 0) counts as full solid.
 */
export function isFullSolidCubeAt(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  if (y < 0) return true;
  const raw = blocks[`${x},${y},${z}`];
  if (!raw) return false;
  const sp = parseBlockSpec(raw);
  const s = getShortId(sp.baseId);
  if (s === 'snow_layer') return (sp.count ?? 1) >= 8;
  if (isGlassShortId(s)) return false;
  if (s.endsWith('_slab')) return Boolean(sp.double) || isDoubleSlabShortId(s);
  if (s.endsWith('_stairs')) return false;
  if (isNonSolidDecorationShortId(s)) return false;
  return true;
}

/**
 * Returns true if the specified `face` of neighbor block (x, y, z) provides a sturdy flat surface
 * for torches, levers, buttons, ladders, rails, doors, hanging lanterns, etc.
 */
export function isSturdyFaceAt(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
  face: SupportFace,
): boolean {
  if (y < 0) return face === 'top';
  const raw = blocks[`${x},${y},${z}`];
  if (!raw) return false;
  const sp = parseBlockSpec(raw);
  const s = getShortId(sp.baseId);
  if (s === 'snow_layer') return (sp.count ?? 1) >= 8;
  if (isAirShortId(s) || isLiquidShortId(s) || isGlassShortId(s) || s.endsWith('_leaves')) return false;

  // Full solid cube (including double slabs)
  if (isDoubleSlabShortId(s) || (s.endsWith('_slab') && sp.double)) return true;
  if (s.endsWith('_slab')) {
    if (face === 'top' && sp.half === 'top') return true;
    if (face === 'bottom' && sp.half === 'bottom') return true;
    return false;
  }
  if (s.endsWith('_stairs')) {
    if (face === 'top' && sp.half === 'top') return true;
    if (face === 'bottom' && sp.half === 'bottom') return true;
    return false;
  }
  if (s.endsWith('_trapdoor') || s === 'trapdoor') {
    if (sp.open) return false;
    if (face === 'top' && sp.half === 'top') return true;
    if (face === 'bottom' && sp.half === 'bottom') return true;
    return false;
  }
  if (s === 'hopper' && face === 'top') return true;
  if (s === 'scaffolding' && face === 'top') return true;
  if (isNonSolidDecorationShortId(s)) return false;
  return true;
}

function isNonAirAt(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  if (y < 0) return true;
  const raw = blocks[`${x},${y},${z}`];
  if (!raw) return false;
  const s = getShortId(raw);
  return !isAirShortId(s) && !isLiquidShortId(s);
}

function isCenterPostAt(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  if (y < 0) return false;
  const raw = blocks[`${x},${y},${z}`];
  if (!raw) return false;
  return isCenterPostShortId(getShortId(raw));
}

function getShortAt(blocks: Record<string, string>, x: number, y: number, z: number): string | null {
  if (y < 0) return 'grass_block'; // virtual builder ground floor
  const raw = blocks[`${x},${y},${z}`];
  if (!raw) return null;
  const s = getShortId(raw);
  return isAirShortId(s) ? null : s;
}

function isStandingSupportAt(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  return isSturdyFaceAt(blocks, x, y, z, 'top') || isCenterPostAt(blocks, x, y, z);
}

function isHangingSupportAt(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  return isSturdyFaceAt(blocks, x, y, z, 'bottom') || isCenterPostAt(blocks, x, y, z);
}

function hasAnyHorizontalWallSupport(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  return (
    isSturdyFaceAt(blocks, x, y, z + 1, 'north') ||
    isSturdyFaceAt(blocks, x, y, z - 1, 'south') ||
    isSturdyFaceAt(blocks, x - 1, y, z, 'east') ||
    isSturdyFaceAt(blocks, x + 1, y, z, 'west')
  );
}

function countConsecutiveColumn(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
  dyStep: 1 | -1,
  matchShort: (shortId: string) => boolean,
  maxScan = 32,
): number {
  let cnt = 0;
  for (let i = 1; i <= maxScan; i++) {
    const ny = y + i * dyStep;
    if (ny < 0 || ny > GRID_MAX_Y) break;
    const raw = blocks[`${x},${ny},${z}`];
    if (!raw) break;
    const s = getShortId(raw);
    if (!matchShort(s)) break;
    cnt++;
  }
  return cnt;
}

/**
 * Validates whether `rawSpec` can be placed at (x, y, z) inside `blocks` following
 * authentic Minecraft Bedrock/Java placement & support rules.
 */
export function validateBlockPlacement(
  rawSpec: string,
  x: number,
  y: number,
  z: number,
  blocks: Record<string, string>,
  options?: { skipOccupancy?: boolean; isSupportRecheck?: boolean },
): PlacementValidationResult {
  const sp = parseBlockSpec(rawSpec);
  const s = getShortId(sp.baseId);
  const wall = sp.wall;
  const skipOccupancy = Boolean(options?.skipOccupancy);
  const isRecheck = Boolean(options?.isSupportRecheck);

  if (isAirShortId(s)) return { valid: true };

  const maxSameCell = getSameCellStackMax(sp.baseId);
  if (maxSameCell > 0 && (sp.count ?? 1) > maxSameCell) {
    return { valid: false, reason: `Can stack up to ${maxSameCell} in one block.` };
  }

  // 1. Cocoa: MUST attach to a Jungle Log / Jungle Wood block face!
  if (s === 'cocoa') {
    if (wall === 'floor' || wall === 'ceiling') {
      return { valid: false, reason: 'Cocoa beans can only be placed on the side of a Jungle Log.' };
    }
    const [dx, dy, dz] = COCOA_SUPPORT_OFFSET[sp.facing];
    const logShort = getShortAt(blocks, x + dx, y + dy, z + dz);
    if (!logShort || !isJungleLogShortId(logShort)) {
      return { valid: false, reason: 'Cocoa beans require a Jungle Log behind them.' };
    }
    return { valid: true };
  }

  // 2. Amethyst buds & clusters: MUST sit on a full opaque solid cube face!
  if (isAmethystShortId(s)) {
    if (wall === 'floor') {
      if (!isFullSolidCubeAt(blocks, x, y - 1, z)) {
        return { valid: false, reason: 'Amethyst requires a full solid block underneath.' };
      }
      return { valid: true };
    }
    if (wall === 'ceiling') {
      if (!isFullSolidCubeAt(blocks, x, y + 1, z)) {
        return { valid: false, reason: 'Amethyst requires a full solid block above.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz] = WALL_SUPPORT_OFFSET[wall];
    if (!isFullSolidCubeAt(blocks, x + dx, y + dy, z + dz)) {
      return { valid: false, reason: 'Amethyst requires a full solid block face.' };
    }
    return { valid: true };
  }

  // 3. Torches (floor or vertical wall only — never ceiling)
  if (isTorchShortId(s)) {
    if (wall === 'ceiling') {
      return { valid: false, reason: 'Torches cannot be placed on ceilings.' };
    }
    if (wall === 'floor') {
      if (!isStandingSupportAt(blocks, x, y - 1, z)) {
        return { valid: false, reason: 'Torch needs a solid block or fence underneath.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Wall torch needs a solid block behind it.' };
    }
    return { valid: true };
  }

  // 4. Ladders (vertical solid walls only)
  if (s === 'ladder') {
    if (wall === 'floor' || wall === 'ceiling') {
      return { valid: false, reason: 'Ladders can only be placed on solid walls.' };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isFullSolidCubeAt(blocks, x + dx, y + dy, z + dz) && !isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Ladder requires a full solid wall behind it.' };
    }
    return { valid: true };
  }

  // 5. Tripwire hooks (vertical solid walls only)
  if (s === 'tripwire_hook') {
    if (wall === 'floor' || wall === 'ceiling') {
      return { valid: false, reason: 'Tripwire hook can only be placed on a solid wall.' };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Tripwire hook requires a solid block behind it.' };
    }
    return { valid: true };
  }

  // 6. Vines (wall face, ceiling full cube, or vine directly above)
  if (s === 'vine') {
    const aboveShort = getShortAt(blocks, x, y + 1, z);
    if (aboveShort === 'vine') return { valid: true };
    if (wall === 'ceiling') {
      if (!isFullSolidCubeAt(blocks, x, y + 1, z)) {
        return { valid: false, reason: 'Vine needs a solid block above or beside it.' };
      }
      return { valid: true };
    }
    if (wall === 'floor') {
      if (!hasAnyHorizontalWallSupport(blocks, x, y, z) && !isFullSolidCubeAt(blocks, x, y + 1, z)) {
        return { valid: false, reason: 'Vine needs a solid wall or ceiling to attach to.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Vine requires a solid block behind it.' };
    }
    return { valid: true };
  }

  // 7. Buttons (all 6 solid faces)
  if (s.endsWith('_button')) {
    if (wall === 'floor') {
      if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
        return { valid: false, reason: 'Button requires a solid block underneath.' };
      }
      return { valid: true };
    }
    if (wall === 'ceiling') {
      if (!isSturdyFaceAt(blocks, x, y + 1, z, 'bottom')) {
        return { valid: false, reason: 'Button requires a solid block above.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Button requires a solid block behind it.' };
    }
    return { valid: true };
  }

  // 8. Levers (all 6 solid faces)
  if (s === 'lever') {
    if (wall === 'floor') {
      if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
        return { valid: false, reason: 'Lever requires a solid block underneath.' };
      }
      return { valid: true };
    }
    if (wall === 'ceiling') {
      if (!isSturdyFaceAt(blocks, x, y + 1, z, 'bottom')) {
        return { valid: false, reason: 'Lever requires a solid block above.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Lever requires a solid block behind it.' };
    }
    return { valid: true };
  }

  // 9. Hanging signs (ceiling or side wall — never standing on floor)
  if (s.endsWith('_hanging_sign')) {
    if (wall === 'floor') {
      return { valid: false, reason: 'Hanging sign must hang from a ceiling or side block.' };
    }
    if (wall === 'ceiling') {
      const aboveShort = getShortAt(blocks, x, y + 1, z);
      const okAbove =
        isHangingSupportAt(blocks, x, y + 1, z) ||
        Boolean(aboveShort && aboveShort.endsWith('_hanging_sign'));
      if (!okAbove) {
        return { valid: false, reason: 'Ceiling hanging sign requires support directly above.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    const sideShort = getShortAt(blocks, x + dx, y + dy, z + dz);
    const okSide =
      isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face) ||
      isCenterPostAt(blocks, x + dx, y + dy, z + dz) ||
      Boolean(sideShort && sideShort.endsWith('_hanging_sign'));
    if (!okSide) {
      return { valid: false, reason: 'Wall hanging sign needs a supporting block beside it.' };
    }
    return { valid: true };
  }

  // 10. Regular signs (floor or sturdy side wall — never ceiling)
  if (s.endsWith('_sign')) {
    if (wall === 'ceiling') {
      return { valid: false, reason: 'Signs cannot be placed on ceilings.' };
    }
    if (wall === 'floor') {
      if (!isStandingSupportAt(blocks, x, y - 1, z)) {
        return { valid: false, reason: 'Sign requires a solid block underneath.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Wall sign requires a solid block behind it.' };
    }
    return { valid: true };
  }

  // 11. Banners (floor or sturdy side wall — never ceiling)
  if (s.endsWith('_banner')) {
    if (wall === 'ceiling') {
      return { valid: false, reason: 'Banners cannot be placed on ceilings.' };
    }
    if (wall === 'floor') {
      if (!isStandingSupportAt(blocks, x, y - 1, z)) {
        return { valid: false, reason: 'Banner requires a solid block underneath.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Wall banner requires a solid block behind it.' };
    }
    return { valid: true };
  }

  // 12. Lanterns (floor standing or ceiling hanging — never side wall)
  if (isLanternShortId(s)) {
    if (wall === 'ceiling') {
      if (!isHangingSupportAt(blocks, x, y + 1, z)) {
        return { valid: false, reason: 'Hanging lantern requires a block, chain, or fence above.' };
      }
      return { valid: true };
    }
    if (wall === 'floor') {
      if (!isStandingSupportAt(blocks, x, y - 1, z)) {
        return { valid: false, reason: 'Lantern requires a solid block, chain, or fence underneath.' };
      }
      return { valid: true };
    }
    return { valid: false, reason: 'Lanterns can only stand on floors or hang from ceilings.' };
  }

  // 13. Bell (floor, ceiling, or solid side wall)
  if (s === 'bell') {
    if (wall === 'floor') {
      if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
        return { valid: false, reason: 'Bell requires a solid block underneath.' };
      }
      return { valid: true };
    }
    if (wall === 'ceiling') {
      if (!isHangingSupportAt(blocks, x, y + 1, z)) {
        return { valid: false, reason: 'Hanging bell requires support directly above.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Wall bell requires a solid block behind it.' };
    }
    return { valid: true };
  }

  // 14. Doors (2 blocks tall + sturdy top face below)
  if (isDoorBlockId(sp.baseId)) {
    if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
      return { valid: false, reason: 'Door requires a solid block underneath.' };
    }
    if (!skipOccupancy && !isRecheck) {
      if (y + 1 > GRID_MAX_Y) {
        return { valid: false, reason: 'Not enough vertical space for 2-block door.' };
      }
      if (isVoxelCellOccupied(blocks, x, y + 1, z)) {
        return { valid: false, reason: 'Space blocked above for 2-block door.' };
      }
    }
    return { valid: true };
  }

  // 15. Beds (2 blocks long clearance & bounds)
  if (isBedBlockId(sp.baseId)) {
    if (!skipOccupancy && !isRecheck) {
      const [dx, dz] = facingToBedOffset(sp.facing);
      const hx = x + dx;
      const hz = z + dz;
      if (hx < GRID_MIN_XZ || hx > GRID_MAX_XZ || hz < GRID_MIN_XZ || hz > GRID_MAX_XZ) {
        return { valid: false, reason: 'Not enough space for 2-block bed here.' };
      }
      if (isVoxelCellOccupied(blocks, hx, y, hz)) {
        return { valid: false, reason: 'Space blocked for 2-block bed head.' };
      }
    }
    return { valid: true };
  }

  // 16. Double plants (2 blocks tall + soil below)
  if (isDoublePlantShortId(s)) {
    const below = getShortAt(blocks, x, y - 1, z);
    if (!below || !isSoilShortId(below)) {
      return { valid: false, reason: 'Double plants can only be placed on dirt, grass, podzol, or moss.' };
    }
    if (!skipOccupancy && !isRecheck) {
      if (y + 1 > GRID_MAX_Y) {
        return { valid: false, reason: 'Not enough vertical space for tall plant.' };
      }
      if (isVoxelCellOccupied(blocks, x, y + 1, z)) {
        return { valid: false, reason: 'Space blocked above for 2-block tall plant.' };
      }
    }
    return { valid: true };
  }

  // 17. Carpets (any non-air solid/support block below)
  if (s.endsWith('_carpet')) {
    if (!isNonAirAt(blocks, x, y - 1, z)) {
      return { valid: false, reason: 'Carpet requires a block underneath.' };
    }
    return { valid: true };
  }

  // 18. Snow layer (sturdy top face below)
  if (s === 'snow_layer') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top') && below !== 'snow') {
      return { valid: false, reason: 'Snow layer requires a full solid block underneath.' };
    }
    return { valid: true };
  }

  // 19. Pressure plates (sturdy top face or fence/wall below)
  if (s.endsWith('_pressure_plate')) {
    if (!isStandingSupportAt(blocks, x, y - 1, z)) {
      return { valid: false, reason: 'Pressure plate requires a solid block or fence underneath.' };
    }
    return { valid: true };
  }

  // 20. Rails (sturdy top face below)
  if (isRailShortId(s)) {
    if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
      return { valid: false, reason: 'Rails require a solid block underneath.' };
    }
    return { valid: true };
  }

  // 21. Redstone dust (sturdy top face, glowstone, sea_lantern, or glass)
  if (isRedstoneDustShortId(s)) {
    const below = getShortAt(blocks, x, y - 1, z);
    const ok =
      isSturdyFaceAt(blocks, x, y - 1, z, 'top') ||
      Boolean(below && (below === 'glowstone' || below === 'sea_lantern' || isGlassShortId(below)));
    if (!ok) {
      return { valid: false, reason: 'Redstone dust requires a solid block underneath.' };
    }
    return { valid: true };
  }

  // 22. Repeaters & comparators (sturdy top face below)
  if (isRepeaterOrComparatorShortId(s)) {
    if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
      return { valid: false, reason: 'Redstone component requires a solid block underneath.' };
    }
    return { valid: true };
  }

  // 23. Candles (sturdy top face below)
  if (s === 'candle' || (s.endsWith('_candle') && !s.endsWith('candle_cake'))) {
    if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
      return { valid: false, reason: 'Candle requires a solid block underneath.' };
    }
    return { valid: true };
  }

  // 24. Flower pots, cakes, campfires, eggs, leaf litter
  if (isEmptyFlowerPotBlockId(sp.baseId) || isFlowerPotBlockId(sp.baseId)) {
    if (!isNonAirAt(blocks, x, y - 1, z)) {
      return { valid: false, reason: 'Flower pot requires a supporting block underneath.' };
    }
    return { valid: true };
  }

  if (s === 'cake' || s.endsWith('candle_cake')) {
    if (!isNonAirAt(blocks, x, y - 1, z)) {
      return { valid: false, reason: 'Cake requires a solid block underneath.' };
    }
    return { valid: true };
  }

  if (s === 'campfire' || s === 'soul_campfire') {
    if (!isNonAirAt(blocks, x, y - 1, z)) {
      return { valid: false, reason: 'Campfire requires a supporting block underneath.' };
    }
    return { valid: true };
  }

  if (s === 'leaf_litter' || s === 'sea_pickle') {
    if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
      return { valid: false, reason: 'This block requires a solid block underneath.' };
    }
    return { valid: true };
  }

  // 25. Fire & Soul Fire
  if (s === 'fire' || s === 'soul_fire') {
    if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
      return { valid: false, reason: 'Fire requires a solid block underneath.' };
    }
    return { valid: true };
  }

  // 26. Cactus (sand/red_sand/cactus below AND no horizontal adjacent solid blocks, max 3 tall)
  if (s === 'cactus') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (!below || (!isSandShortId(below) && below !== 'cactus')) {
      return { valid: false, reason: 'Cactus can only be placed on sand, red sand, or cactus.' };
    }
    const sides: Array<[number, number, number]> = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (const [dx, dy, dz] of sides) {
      if (isNonAirAt(blocks, x + dx, y + dy, z + dz)) {
        return { valid: false, reason: 'Cactus cannot be placed next to another block.' };
      }
    }
    if (!isRecheck) {
      const belowCnt = countConsecutiveColumn(blocks, x, y, z, -1, (id) => id === 'cactus');
      const aboveCnt = countConsecutiveColumn(blocks, x, y, z, 1, (id) => id === 'cactus');
      if (1 + belowCnt + aboveCnt > 3) {
        return { valid: false, reason: 'Cactus can stack up to 3 blocks tall.' };
      }
    }
    return { valid: true };
  }

  if (s === 'cactus_flower') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (below !== 'cactus' && below !== 'farmland' && below !== 'farmland_wet') {
      return { valid: false, reason: 'Cactus flower can only be placed on cactus or farmland.' };
    }
    return { valid: true };
  }

  // 27. Sugar cane (reeds, max 3 tall)
  if (s === 'reeds' || s === 'sugar_cane') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (!below || (!isSoilShortId(below) && !isSandShortId(below) && below !== 'reeds' && below !== 'sugar_cane')) {
      return { valid: false, reason: 'Sugar cane can only be placed on grass, dirt, sand, or sugar cane.' };
    }
    if (!isRecheck) {
      const isCane = (id: string) => id === 'reeds' || id === 'sugar_cane';
      const belowCnt = countConsecutiveColumn(blocks, x, y, z, -1, isCane);
      const aboveCnt = countConsecutiveColumn(blocks, x, y, z, 1, isCane);
      if (1 + belowCnt + aboveCnt > 3) {
        return { valid: false, reason: 'Sugar cane can stack up to 3 blocks tall.' };
      }
    }
    return { valid: true };
  }

  // 28. Bamboo (max 16 tall)
  if (s === 'bamboo') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (
      !below ||
      (!isSoilShortId(below) &&
        !isSandShortId(below) &&
        below !== 'gravel' &&
        below !== 'mycelium' &&
        below !== 'bamboo' &&
        below !== 'bamboo_sapling')
    ) {
      return { valid: false, reason: 'Bamboo can only be placed on dirt, grass, sand, gravel, or bamboo.' };
    }
    if (!isRecheck) {
      const isBamboo = (id: string) => id === 'bamboo' || id === 'bamboo_sapling';
      const belowCnt = countConsecutiveColumn(blocks, x, y, z, -1, isBamboo);
      const aboveCnt = countConsecutiveColumn(blocks, x, y, z, 1, isBamboo);
      if (1 + belowCnt + aboveCnt > 16) {
        return { valid: false, reason: 'Bamboo can stack up to 16 blocks tall.' };
      }
    }
    return { valid: true };
  }

  // 29. Lily pad (water only)
  if (s === 'waterlily' || s === 'lily_pad') {
    const belowRaw = blocks[`${x},${y - 1},${z}`];
    const below = belowRaw ? getShortId(belowRaw) : null;
    if (below !== 'water' && below !== 'flowing_water') {
      return { valid: false, reason: 'Lily pad can only be placed on water.' };
    }
    return { valid: true };
  }

  // 30. Dead bush
  if (s === 'deadbush' || s === 'dead_bush') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (!below || (!isSandShortId(below) && !isTerracottaShortId(below) && !isSoilShortId(below))) {
      return { valid: false, reason: 'Dead bush can only be placed on sand, terracotta, or dirt.' };
    }
    return { valid: true };
  }

  // 31. Dry grass (short/tall)
  if (s === 'short_dry_grass' || s === 'tall_dry_grass') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (!below || (!isSandShortId(below) && !isTerracottaShortId(below) && !isSoilShortId(below))) {
      return { valid: false, reason: 'Dry grass can only be placed on sand, terracotta, or dirt.' };
    }
    return { valid: true };
  }

  // 32. Wither rose
  if (s === 'wither_rose') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (
      !below ||
      (!isSoilShortId(below) && below !== 'netherrack' && below !== 'soul_sand' && below !== 'soul_soil')
    ) {
      return { valid: false, reason: 'Wither rose needs dirt, grass, netherrack, or soul soil underneath.' };
    }
    return { valid: true };
  }

  // 33. Nether fungi & roots
  if (isNetherPlantShortId(s)) {
    const below = getShortAt(blocks, x, y - 1, z);
    if (
      !below ||
      (!isNyliumShortId(below) &&
        !isSoilShortId(below) &&
        below !== 'mycelium' &&
        below !== 'soul_soil')
    ) {
      return { valid: false, reason: 'Nether plants need nylium, soul soil, dirt, or moss underneath.' };
    }
    return { valid: true };
  }

  // 34. Mushrooms
  if (isMushroomShortId(s)) {
    const below = getShortAt(blocks, x, y - 1, z);
    if (
      !below ||
      (!isFullSolidCubeAt(blocks, x, y - 1, z) &&
        below !== 'mycelium' &&
        below !== 'podzol' &&
        !isNyliumShortId(below))
    ) {
      return { valid: false, reason: 'Mushroom requires a full solid block, mycelium, podzol, or nylium.' };
    }
    return { valid: true };
  }

  // 35. Dripleaf (stackable on same dripleaf/stem group)
  if (s === 'big_dripleaf' || s === 'big_dripleaf_stem' || s === 'small_dripleaf') {
    const below = getShortAt(blocks, x, y - 1, z);
    const isBig = s === 'big_dripleaf' || s === 'big_dripleaf_stem';
    const sameStackBelow = isBig
      ? below === 'big_dripleaf' || below === 'big_dripleaf_stem'
      : below === 'small_dripleaf';
    if (
      !below ||
      (!isSoilShortId(below) &&
        below !== 'clay' &&
        !sameStackBelow &&
        !(s === 'small_dripleaf' && (below === 'water' || below === 'flowing_water')))
    ) {
      return {
        valid: false,
        reason: isBig
          ? 'Big dripleaf requires clay, moss, dirt, mud, or big dripleaf underneath.'
          : 'Small dripleaf requires clay, moss, dirt, water, or small dripleaf underneath.',
      };
    }
    return { valid: true };
  }

  // 36. Regular flowers, short grass, ferns, saplings, azalea, bushes
  if (isRegularFlowerOrGrassShortId(s) || isBushShortId(s)) {
    const below = getShortAt(blocks, x, y - 1, z);
    if (!below || !isSoilShortId(below)) {
      return { valid: false, reason: 'Plants & flowers can only be placed on dirt, grass, podzol, or moss.' };
    }
    return { valid: true };
  }

  // 37. Sculk vein & glow lichen (must attach to a sturdy solid block face)
  if (isSurfaceLichenShortId(s)) {
    if (wall === 'ceiling') {
      if (!isSturdyFaceAt(blocks, x, y + 1, z, 'bottom')) {
        return { valid: false, reason: 'Needs a solid block above to attach to.' };
      }
      return { valid: true };
    }
    if (wall === 'floor') {
      const ok =
        isSturdyFaceAt(blocks, x, y - 1, z, 'top') ||
        isSturdyFaceAt(blocks, x, y + 1, z, 'bottom') ||
        hasAnyHorizontalWallSupport(blocks, x, y, z);
      if (!ok) {
        return { valid: false, reason: 'Needs a solid block face to attach to.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Needs a solid block behind it to attach to.' };
    }
    return { valid: true };
  }

  // 38. Cave vines, weeping vines & pale hanging moss (hang from solid block, leaves, or same vine group above; max 26 for vines)
  if (
    s === 'cave_vines' ||
    s === 'cave_vines_plant' ||
    s === 'cave_vines_body_with_berries' ||
    s === 'cave_vines_head_with_berries' ||
    s === 'weeping_vines' ||
    s === 'weeping_vines_plant' ||
    s === 'pale_hanging_moss'
  ) {
    const above = getShortAt(blocks, x, y + 1, z);
    const myGroup = getStackablePlantGroup(s);
    const sameGroupAbove = Boolean(above && myGroup && getStackablePlantGroup(above) === myGroup);
    const leavesAbove = Boolean(above && above.endsWith('_leaves'));
    if (!isSturdyFaceAt(blocks, x, y + 1, z, 'bottom') && !sameGroupAbove && !leavesAbove) {
      return { valid: false, reason: 'Hanging plant requires a solid block, leaves, or same plant above.' };
    }
    if (!isRecheck && (myGroup === 'weeping_vines' || myGroup === 'cave_vines')) {
      const sameGrp = (id: string) => getStackablePlantGroup(id) === myGroup;
      const aboveCnt = countConsecutiveColumn(blocks, x, y, z, 1, sameGrp);
      const belowCnt = countConsecutiveColumn(blocks, x, y, z, -1, sameGrp);
      if (1 + aboveCnt + belowCnt > 26) {
        return {
          valid: false,
          reason:
            myGroup === 'weeping_vines'
              ? 'Weeping vines can stack up to 26 blocks tall.'
              : 'Cave vines can stack up to 26 blocks tall.',
        };
      }
    }
    return { valid: true };
  }

  // 39. Twisting vines (grow upward from solid block or twisting vine below; max 26 tall)
  if (s === 'twisting_vines' || s === 'twisting_vines_plant') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (
      !isSturdyFaceAt(blocks, x, y - 1, z, 'top') &&
      below !== 'twisting_vines' &&
      below !== 'twisting_vines_plant'
    ) {
      return { valid: false, reason: 'Twisting vines require a solid block or vine underneath.' };
    }
    if (!isRecheck) {
      const isTwisting = (id: string) => id === 'twisting_vines' || id === 'twisting_vines_plant';
      const belowCnt = countConsecutiveColumn(blocks, x, y, z, -1, isTwisting);
      const aboveCnt = countConsecutiveColumn(blocks, x, y, z, 1, isTwisting);
      if (1 + belowCnt + aboveCnt > 26) {
        return { valid: false, reason: 'Twisting vines can stack up to 26 blocks tall.' };
      }
    }
    return { valid: true };
  }

  // 40. Hanging roots & spore blossom (hang from sturdy solid ceiling)
  if (s === 'hanging_roots' || s === 'spore_blossom') {
    if (!isSturdyFaceAt(blocks, x, y + 1, z, 'bottom')) {
      return { valid: false, reason: 'Requires a solid block directly above.' };
    }
    return { valid: true };
  }

  // 41. Pointed dripstone (attached to floor or ceiling solid block or same-orientation dripstone)
  if (s === 'pointed_dripstone') {
    if (wall === 'ceiling') {
      const aboveRaw = blocks[`${x},${y + 1},${z}`];
      const aboveSpec = aboveRaw ? parseBlockSpec(aboveRaw) : null;
      const sameDripAbove = Boolean(
        aboveSpec && aboveSpec.baseId === 'minecraft:pointed_dripstone' && aboveSpec.wall === 'ceiling',
      );
      if (!isSturdyFaceAt(blocks, x, y + 1, z, 'bottom') && !sameDripAbove) {
        return { valid: false, reason: 'Dripstone requires a solid block or ceiling dripstone above.' };
      }
      return { valid: true };
    }
    if (wall === 'floor') {
      const belowRaw = blocks[`${x},${y - 1},${z}`];
      const belowSpec = belowRaw ? parseBlockSpec(belowRaw) : null;
      const sameDripBelow = Boolean(
        belowSpec && belowSpec.baseId === 'minecraft:pointed_dripstone' && belowSpec.wall === 'floor',
      );
      if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top') && !sameDripBelow) {
        return { valid: false, reason: 'Dripstone requires a solid block or floor dripstone underneath.' };
      }
      return { valid: true };
    }
    return { valid: false, reason: 'Pointed dripstone can only attach to floors or ceilings.' };
  }

  // 42. Nether wart (soul sand only)
  if (s === 'nether_wart') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (below !== 'soul_sand') {
      return { valid: false, reason: 'Nether wart can only be placed on soul sand.' };
    }
    return { valid: true };
  }

  // 43. Kelp & seagrass (must be inside water!)
  const isInWaterCell = (() => {
    const curRaw = blocks[`${x},${y},${z}`];
    if (!curRaw) return false;
    const curSp = parseBlockSpec(curRaw);
    const curS = curSp.baseId.replace(/^minecraft:/, '');
    return curS === 'water' || curS === 'flowing_water' || Boolean(curSp.waterlogged);
  })();
  const hasWaterAt = (wx: number, wy: number, wz: number): boolean => {
    const r = blocks[`${wx},${wy},${wz}`];
    if (!r) return false;
    const rsp = parseBlockSpec(r);
    const rs = rsp.baseId.replace(/^minecraft:/, '');
    return rs === 'water' || rs === 'flowing_water' || Boolean(rsp.waterlogged);
  };
  const isPlainWaterAt = (wx: number, wy: number, wz: number): boolean => {
    const r = blocks[`${wx},${wy},${wz}`];
    if (!r) return false;
    const rs = parseBlockSpec(r).baseId.replace(/^minecraft:/, '');
    return rs === 'water' || rs === 'flowing_water';
  };
  if (s === 'kelp' || s === 'kelp_plant') {
    if (!sp.waterlogged && !isInWaterCell) {
      return { valid: false, reason: 'Kelp can only be placed inside water.' };
    }
    const below = getShortAt(blocks, x, y - 1, z);
    if (!isFullSolidCubeAt(blocks, x, y - 1, z) && below !== 'kelp' && below !== 'kelp_plant') {
      return { valid: false, reason: 'Kelp requires a full solid block or kelp underneath.' };
    }
    if (!isRecheck) {
      const isKelp = (id: string) => id === 'kelp' || id === 'kelp_plant';
      const belowCnt = countConsecutiveColumn(blocks, x, y, z, -1, isKelp);
      const aboveCnt = countConsecutiveColumn(blocks, x, y, z, 1, isKelp);
      if (1 + belowCnt + aboveCnt > 26) {
        return { valid: false, reason: 'Kelp can stack up to 26 blocks tall.' };
      }
    }
    return { valid: true };
  }
  if (s === 'seagrass') {
    if (!sp.waterlogged && !isInWaterCell) {
      return { valid: false, reason: 'Seagrass can only be placed inside water.' };
    }
    const below = getShortAt(blocks, x, y - 1, z);
    if (!isFullSolidCubeAt(blocks, x, y - 1, z) && below !== 'seagrass') {
      return { valid: false, reason: 'Seagrass requires a full solid block or seagrass underneath.' };
    }
    return { valid: true };
  }
  if (s === 'tall_seagrass') {
    if (!sp.waterlogged && !isInWaterCell) {
      return { valid: false, reason: 'Tall seagrass can only be placed inside water.' };
    }
    if (!isFullSolidCubeAt(blocks, x, y - 1, z)) {
      return { valid: false, reason: 'Tall seagrass requires a full solid block underneath.' };
    }
    if (y + 1 > GRID_MAX_Y) {
      return { valid: false, reason: 'Not enough vertical space for tall seagrass.' };
    }
    if (!isRecheck) {
      const aboveRaw = blocks[`${x},${y + 1},${z}`];
      const aboveIsWater = isPlainWaterAt(x, y + 1, z);
      const aboveIsEmpty = !aboveRaw || !isVoxelCellOccupied(blocks, x, y + 1, z);
      if (!aboveIsWater && !aboveIsEmpty) {
        return { valid: false, reason: 'Space blocked above for tall seagrass.' };
      }
    } else if (!hasWaterAt(x, y + 1, z)) {
      return { valid: false, reason: 'Tall seagrass requires water directly above.' };
    }
    return { valid: true };
  }

  // 44. Coral plants (floor sturdy) & coral fans (floor or sturdy wall)
  if (isCoralPlantShortId(s)) {
    if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
      return { valid: false, reason: 'Coral requires a solid block underneath.' };
    }
    return { valid: true };
  }
  if (isCoralFanShortId(s)) {
    if (wall === 'ceiling') {
      return { valid: false, reason: 'Coral fans cannot be placed on ceilings.' };
    }
    if (wall === 'floor') {
      if (!isSturdyFaceAt(blocks, x, y - 1, z, 'top')) {
        return { valid: false, reason: 'Coral fan requires a solid block underneath.' };
      }
      return { valid: true };
    }
    const [dx, dy, dz, face] = WALL_SUPPORT_OFFSET[wall];
    if (!isSturdyFaceAt(blocks, x + dx, y + dy, z + dz, face)) {
      return { valid: false, reason: 'Wall coral fan requires a solid block behind it.' };
    }
    return { valid: true };
  }

  // 45. Chorus flower (end stone, chorus plant, or chorus flower)
  if (s === 'chorus_flower') {
    const below = getShortAt(blocks, x, y - 1, z);
    if (below !== 'end_stone' && below !== 'chorus_plant' && below !== 'chorus_flower') {
      return { valid: false, reason: 'Chorus flower requires end stone underneath.' };
    }
    return { valid: true };
  }

  // Structural/full cubes, stairs, slabs, fences, walls, chains, rods, trapdoors, etc. can float freely in Minecraft!
  return { valid: true };
}

/**
 * Given a mutated `blocks` map and the keys that were just deleted/replaced,
 * cascades removal of any dependent blocks whose required Minecraft support is now gone.
 * Returns the updated map and the list of detached coordinate keys.
 */
export function cascadeRemoveUnsupportedBlocks(
  blocks: Record<string, string>,
  changedKeys: string[],
): { blocks: Record<string, string>; detachedKeys: string[] } {
  const next = { ...blocks };
  const detachedKeys: string[] = [];
  const queue: string[] = [];
  const inQueue = new Set<string>();

  const enqueueNeighbors = (k: string) => {
    const [x, y, z] = k.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    const offsets: Array<[number, number, number]> = [
      [0, 1, 0],
      [0, -1, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (const [dx, dy, dz] of offsets) {
      const nk = `${ix + dx},${iy + dy},${iz + dz}`;
      if (nk in next && !inQueue.has(nk)) {
        inQueue.add(nk);
        queue.push(nk);
      }
    }
  };

  for (const k of changedKeys) {
    enqueueNeighbors(k);
  }

  while (queue.length > 0) {
    const key = queue.shift()!;
    inQueue.delete(key);
    const raw = next[key];
    if (!raw) continue;
    const [x, y, z] = key.split(',').map(Number);
    const res = validateBlockPlacement(raw, x || 0, y || 0, z || 0, next, {
      skipOccupancy: true,
      isSupportRecheck: true,
    });
    if (!res.valid) {
      const restoredWater = getRestoredWaterSpec(raw);
      if (restoredWater) {
        next[key] = restoredWater;
      } else {
        delete next[key];
      }
      detachedKeys.push(key);
      enqueueNeighbors(key);
    }
  }

  return { blocks: next, detachedKeys };
}
