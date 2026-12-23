import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { drawExtraRecipe } from './extraTextureEngine';
import { buildExtraBlocksCatalog, EXTRA_TEXTURE_RECIPES } from './extraBlocksCatalog';
import {
  getPlantBlockIdFromPotted,
  getPottedBlockIdForPlant,
  getPottedPlantEntry,
  is3DPottedBlockShortId,
  isEmptyFlowerPotBlockId,
  isFlowerPotBlockId,
  toBedrockBlockId,
} from './bedrockIds';
export {
  getPlantBlockIdFromPotted,
  getPottedBlockIdForPlant,
  getPottedPlantEntry,
  isEmptyFlowerPotBlockId,
  isFlowerPotBlockId,
};
import {
  ensureNamedRealTex,
  ensureRealDoorLoaded,
  ensureRealEntityLoaded,
  ensureRealItemLoaded,
  ensureRealTexLoaded,
  getBlockRealFaces,
  getPottedPlantTex,
  getRealEntityImage,
  getRealItemImage,
  getRealTexCanvas,
  getRealTexName,
  isNamedRealTexFailed,
  isNamedRealTexReady,
  isRealEntityFailed,
  isRealItemFailed,
  isRealTexReady,
  tryDrawNamedRealTex,
  tryDrawRealDoorCanvas,
  tryDrawRealTex,
} from './mcRealTextures';

export type BlockCategory =
  | 'All'
  | 'Nature'
  | 'Plants'
  | 'Wood'
  | 'Stone'
  | 'Stairs'
  | 'Slabs'
  | 'Walls & Fences'
  | 'Doors'
  | 'Redstone'
  | 'Minerals'
  | 'Colored'
  | 'Decor'
  | 'Glass & Light'
  | 'Nether & End';

export type BlockShape =
  | 'cube'
  | 'stairs'
  | 'slab'
  | 'fence'
  | 'fence_gate'
  | 'wall'
  | 'trapdoor'
  | 'carpet'
  | 'pane'
  | 'rail'
  | 'cross'
  | 'candle'
  | 'chain'
  | 'end_rod'
  | 'cauldron'
  | 'anvil'
  | 'flower_pot'
  | 'cactus'
  | 'cake'
  | 'banner'
  | 'sign'
  | 'hanging_sign'
  | 'campfire'
  | 'head'
  | 'rod'
  | 'ladder'
  | 'bed'
  | 'torch'
  | 'lantern'
  | 'chest'
  | 'door'
  | 'button'
  | 'pressure_plate'
  | 'lever'
  | 'redstone_wire'
  | 'repeater'
  | 'comparator'
  | 'hopper';

export type BlockFacing = 'north' | 'east' | 'south' | 'west';
export type BlockWallMount = 'floor' | 'ceiling' | 'north' | 'east' | 'south' | 'west';
export type BlockHalf = 'bottom' | 'top';
export type BlockVertical = 'none' | 'up' | 'down';
export type BlockAxis = 'y' | 'x' | 'z';

export interface BlockSpec {
  baseId: string;
  facing: BlockFacing;
  wall: BlockWallMount;
  half: BlockHalf;
  vertical: BlockVertical;
  axis: BlockAxis;
  open?: boolean;
  double?: boolean;
  depth?: number;
  waterlogged?: 'water' | 'flowing_water';
  count?: number;
}

export interface BlockDefinition {
  id: string;
  name: string;
  category: Exclude<BlockCategory, 'All'>;
  shape?: BlockShape;
  rotatable?: boolean;
  /** Supports X/Y/Z pillar axis rotation (logs, stems, wood, pillars, basalt, bone, hay, chains) */
  axisRotatable?: boolean;
  /** Supports pointing up/down in addition to horizontal directions (pistons, observer, dispenser, dropper) */
  verticalRotatable?: boolean;
  /** Supports attaching to walls (torches, levers, buttons) */
  wallMountable?: boolean;
  /** Supports attaching to ceilings as well (buttons, levers) */
  ceilingMountable?: boolean;
  transparent?: boolean;
  opacity?: number;
  emissive?: boolean;
  emissiveColor?: string;
  roughness?: number;
  metalness?: number;
  topPattern: TextureKey;
  sidePattern: TextureKey;
  bottomPattern?: TextureKey;
  frontPattern?: TextureKey;
  accentColor: string;
  variantColor?: string;
  soul?: boolean;
  redstoneTorch?: boolean;
  /** Door styling metadata */
  doorWindow?: boolean;
}

type TextureKey =
  | 'grass_top'
  | 'grass_side'
  | 'dirt'
  | 'coarse_dirt'
  | 'podzol_top'
  | 'podzol_side'
  | 'sand'
  | 'red_sand'
  | 'gravel'
  | 'clay'
  | 'snow'
  | 'ice'
  | 'packed_ice'
  | 'stone'
  | 'cobblestone'
  | 'mossy_cobblestone'
  | 'stone_bricks'
  | 'mossy_stone_bricks'
  | 'cracked_stone_bricks'
  | 'smooth_stone'
  | 'andesite'
  | 'polished_andesite'
  | 'granite'
  | 'polished_granite'
  | 'diorite'
  | 'polished_diorite'
  | 'deepslate'
  | 'cobbled_deepslate'
  | 'deepslate_bricks'
  | 'deepslate_tiles'
  | 'bedrock'
  | 'obsidian'
  | 'crying_obsidian'
  | 'oak_planks'
  | 'spruce_planks'
  | 'birch_planks'
  | 'jungle_planks'
  | 'acacia_planks'
  | 'dark_oak_planks'
  | 'mangrove_planks'
  | 'cherry_planks'
  | 'bamboo_planks'
  | 'crimson_planks'
  | 'warped_planks'
  | 'oak_log_side'
  | 'oak_log_top'
  | 'spruce_log_side'
  | 'spruce_log_top'
  | 'birch_log_side'
  | 'birch_log_top'
  | 'oak_leaves'
  | 'spruce_leaves'
  | 'cherry_leaves'
  | 'bricks'
  | 'mud_bricks'
  | 'sandstone_side'
  | 'sandstone_top'
  | 'red_sandstone_side'
  | 'bookshelf'
  | 'crafting_top'
  | 'crafting_side'
  | 'crafting_front'
  | 'furnace_front'
  | 'furnace_side'
  | 'furnace_top'
  | 'tnt_side'
  | 'tnt_top'
  | 'tnt_bottom'
  | 'hay_side'
  | 'hay_top'
  | 'pumpkin_side'
  | 'pumpkin_top'
  | 'melon_side'
  | 'melon_top'
  | 'iron_block'
  | 'gold_block'
  | 'diamond_block'
  | 'emerald_block'
  | 'lapis_block'
  | 'redstone_block'
  | 'coal_block'
  | 'copper_block'
  | 'cut_copper'
  | 'exposed_cut_copper'
  | 'weathered_cut_copper'
  | 'oxidized_cut_copper'
  | 'netherite_block'
  | 'amethyst_block'
  | 'quartz_block'
  | 'quartz_pillar_side'
  | 'gold_ore'
  | 'iron_ore'
  | 'diamond_ore'
  | 'emerald_ore'
  | 'redstone_ore'
  | 'coal_ore'
  | 'glass'
  | 'tinted_glass'
  | 'glowstone'
  | 'sea_lantern'
  | 'redstone_lamp'
  | 'magma'
  | 'netherrack'
  | 'nether_bricks'
  | 'red_nether_bricks'
  | 'blackstone'
  | 'polished_blackstone'
  | 'polished_blackstone_bricks'
  | 'soul_sand'
  | 'end_stone'
  | 'end_stone_bricks'
  | 'purpur_block'
  | 'prismarine'
  | 'prismarine_bricks'
  | 'dark_prismarine'
  | 'white_wool'
  | 'red_wool'
  | 'orange_wool'
  | 'yellow_wool'
  | 'lime_wool'
  | 'cyan_wool'
  | 'blue_wool'
  | 'purple_wool'
  | 'pink_wool'
  | 'black_wool'
  | 'white_concrete'
  | 'red_concrete'
  | 'yellow_concrete'
  | 'lime_concrete'
  | 'blue_concrete'
  | 'cyan_concrete'
  | 'purple_concrete'
  | 'black_concrete'
  | 'terracotta'
  | 'water'
  | 'flowing_water'
  | 'lava'
  | 'flowing_lava'
  | 'piston_top'
  | 'sticky_piston_top'
  | 'piston_side'
  | 'observer_front'
  | 'observer_side'
  | 'dispenser_front'
  | 'dropper_front'
  | 'target'
  | 'moss_block'
  | 'calcite'
  | 'tuff'
  | (string & {});

export const BLOCK_CATEGORIES: BlockCategory[] = [
  'All',
  'Nature',
  'Plants',
  'Wood',
  'Stone',
  'Stairs',
  'Slabs',
  'Walls & Fences',
  'Doors',
  'Redstone',
  'Minerals',
  'Colored',
  'Decor',
  'Glass & Light',
  'Nether & End',
];

const BASE_BLOCK_CATALOG: BlockDefinition[] = [
  // Nature
  { id: 'minecraft:grass_block', name: 'Grass Block', category: 'Nature', topPattern: 'grass_top', sidePattern: 'grass_side', bottomPattern: 'dirt', accentColor: '#69a841', roughness: 0.92 },
  { id: 'minecraft:dirt', name: 'Dirt', category: 'Nature', topPattern: 'dirt', sidePattern: 'dirt', accentColor: '#866043', roughness: 0.96 },
  { id: 'minecraft:coarse_dirt', name: 'Coarse Dirt', category: 'Nature', topPattern: 'coarse_dirt', sidePattern: 'coarse_dirt', accentColor: '#77553b', roughness: 0.97 },
  { id: 'minecraft:podzol', name: 'Podzol', category: 'Nature', topPattern: 'podzol_top', sidePattern: 'podzol_side', bottomPattern: 'dirt', accentColor: '#5c4128', roughness: 0.95 },
  { id: 'minecraft:sand', name: 'Sand', category: 'Nature', topPattern: 'sand', sidePattern: 'sand', accentColor: '#dbcf9e', roughness: 0.9 },
  { id: 'minecraft:red_sand', name: 'Red Sand', category: 'Nature', topPattern: 'red_sand', sidePattern: 'red_sand', accentColor: '#ba6329', roughness: 0.9 },
  { id: 'minecraft:gravel', name: 'Gravel', category: 'Nature', topPattern: 'gravel', sidePattern: 'gravel', accentColor: '#847f7e', roughness: 0.96 },
  { id: 'minecraft:clay', name: 'Clay', category: 'Nature', topPattern: 'clay', sidePattern: 'clay', accentColor: '#9ea5b3', roughness: 0.85 },
  { id: 'minecraft:snow', name: 'Snow Block', category: 'Nature', topPattern: 'snow', sidePattern: 'snow', accentColor: '#eef5f8', roughness: 0.88 },
  { id: 'minecraft:ice', name: 'Ice', category: 'Nature', topPattern: 'ice', sidePattern: 'ice', transparent: true, opacity: 0.78, accentColor: '#93bdf5', roughness: 0.18 },
  { id: 'minecraft:water', name: 'Water', category: 'Nature', topPattern: 'water', sidePattern: 'water', bottomPattern: 'water', transparent: true, opacity: 0.76, accentColor: '#3f76e4', roughness: 0.12 },
  { id: 'minecraft:flowing_water', name: 'Flowing Water', category: 'Nature', topPattern: 'flowing_water', sidePattern: 'flowing_water', bottomPattern: 'flowing_water', transparent: true, opacity: 0.76, accentColor: '#3468d6', roughness: 0.12 },
  { id: 'minecraft:packed_ice', name: 'Packed Ice', category: 'Nature', topPattern: 'packed_ice', sidePattern: 'packed_ice', accentColor: '#8cb3ed', roughness: 0.28 },
  { id: 'minecraft:oak_leaves', name: 'Oak Leaves', category: 'Nature', topPattern: 'oak_leaves', sidePattern: 'oak_leaves', accentColor: '#487e28', roughness: 0.92 },
  { id: 'minecraft:spruce_leaves', name: 'Spruce Leaves', category: 'Nature', topPattern: 'spruce_leaves', sidePattern: 'spruce_leaves', accentColor: '#375c3e', roughness: 0.92 },
  { id: 'minecraft:cherry_leaves', name: 'Cherry Leaves', category: 'Nature', topPattern: 'cherry_leaves', sidePattern: 'cherry_leaves', accentColor: '#e59fb5', roughness: 0.86 },
  { id: 'minecraft:moss_block', name: 'Moss Block', category: 'Nature', topPattern: 'moss_block', sidePattern: 'moss_block', accentColor: '#596d2f', roughness: 0.94 },

  // Wood
  { id: 'minecraft:oak_planks', name: 'Oak Planks', category: 'Wood', topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#a2824e', roughness: 0.82 },
  { id: 'minecraft:spruce_planks', name: 'Spruce Planks', category: 'Wood', topPattern: 'spruce_planks', sidePattern: 'spruce_planks', accentColor: '#725430', roughness: 0.84 },
  { id: 'minecraft:birch_planks', name: 'Birch Planks', category: 'Wood', topPattern: 'birch_planks', sidePattern: 'birch_planks', accentColor: '#c3b27b', roughness: 0.82 },
  { id: 'minecraft:jungle_planks', name: 'Jungle Planks', category: 'Wood', topPattern: 'jungle_planks', sidePattern: 'jungle_planks', accentColor: '#a07250', roughness: 0.84 },
  { id: 'minecraft:acacia_planks', name: 'Acacia Planks', category: 'Wood', topPattern: 'acacia_planks', sidePattern: 'acacia_planks', accentColor: '#a85a32', roughness: 0.84 },
  { id: 'minecraft:dark_oak_planks', name: 'Dark Oak Planks', category: 'Wood', topPattern: 'dark_oak_planks', sidePattern: 'dark_oak_planks', accentColor: '#422b14', roughness: 0.86 },
  { id: 'minecraft:mangrove_planks', name: 'Mangrove Planks', category: 'Wood', topPattern: 'mangrove_planks', sidePattern: 'mangrove_planks', accentColor: '#753630', roughness: 0.84 },
  { id: 'minecraft:cherry_planks', name: 'Cherry Planks', category: 'Wood', topPattern: 'cherry_planks', sidePattern: 'cherry_planks', accentColor: '#e2b2ac', roughness: 0.82 },
  { id: 'minecraft:bamboo_planks', name: 'Bamboo Planks', category: 'Wood', topPattern: 'bamboo_planks', sidePattern: 'bamboo_planks', accentColor: '#c4ab4d', roughness: 0.82 },
  { id: 'minecraft:oak_log', name: 'Oak Log', category: 'Wood', topPattern: 'oak_log_top', sidePattern: 'oak_log_side', bottomPattern: 'oak_log_top', accentColor: '#6d5532', roughness: 0.9 },
  { id: 'minecraft:spruce_log', name: 'Spruce Log', category: 'Wood', topPattern: 'spruce_log_top', sidePattern: 'spruce_log_side', bottomPattern: 'spruce_log_top', accentColor: '#3a2510', roughness: 0.9 },
  { id: 'minecraft:birch_log', name: 'Birch Log', category: 'Wood', topPattern: 'birch_log_top', sidePattern: 'birch_log_side', bottomPattern: 'birch_log_top', accentColor: '#d9d4cc', roughness: 0.86 },

  // Stone
  { id: 'minecraft:stone', name: 'Stone', category: 'Stone', topPattern: 'stone', sidePattern: 'stone', accentColor: '#7f7f7f', roughness: 0.9 },
  { id: 'minecraft:cobblestone', name: 'Cobblestone', category: 'Stone', topPattern: 'cobblestone', sidePattern: 'cobblestone', accentColor: '#7d7d7d', roughness: 0.94 },
  { id: 'minecraft:mossy_cobblestone', name: 'Mossy Cobble', category: 'Stone', topPattern: 'mossy_cobblestone', sidePattern: 'mossy_cobblestone', accentColor: '#6d7b64', roughness: 0.94 },
  { id: 'minecraft:stone_bricks', name: 'Stone Bricks', category: 'Stone', topPattern: 'stone_bricks', sidePattern: 'stone_bricks', accentColor: '#7a7a7a', roughness: 0.86 },
  { id: 'minecraft:mossy_stone_bricks', name: 'Mossy Bricks', category: 'Stone', topPattern: 'mossy_stone_bricks', sidePattern: 'mossy_stone_bricks', accentColor: '#737969', roughness: 0.88 },
  { id: 'minecraft:cracked_stone_bricks', name: 'Cracked Bricks', category: 'Stone', topPattern: 'cracked_stone_bricks', sidePattern: 'cracked_stone_bricks', accentColor: '#747474', roughness: 0.92 },
  { id: 'minecraft:smooth_stone', name: 'Smooth Stone', category: 'Stone', topPattern: 'smooth_stone', sidePattern: 'smooth_stone', accentColor: '#9f9f9f', roughness: 0.72 },
  { id: 'minecraft:brick_block', name: 'Bricks', category: 'Stone', topPattern: 'bricks', sidePattern: 'bricks', accentColor: '#966153', roughness: 0.88 },
  { id: 'minecraft:mud_bricks', name: 'Mud Bricks', category: 'Stone', topPattern: 'mud_bricks', sidePattern: 'mud_bricks', accentColor: '#8d6c53', roughness: 0.9 },
  { id: 'minecraft:sandstone', name: 'Sandstone', category: 'Stone', topPattern: 'sandstone_top', sidePattern: 'sandstone_side', bottomPattern: 'sandstone_top', accentColor: '#d9d0a0', roughness: 0.86 },
  { id: 'minecraft:red_sandstone', name: 'Red Sandstone', category: 'Stone', topPattern: 'ex_smooth_red_sandstone', sidePattern: 'red_sandstone_side', accentColor: '#b76024', roughness: 0.86 },
  { id: 'minecraft:andesite', name: 'Andesite', category: 'Stone', topPattern: 'andesite', sidePattern: 'andesite', accentColor: '#888888', roughness: 0.9 },
  { id: 'minecraft:granite', name: 'Granite', category: 'Stone', topPattern: 'granite', sidePattern: 'granite', accentColor: '#996c59', roughness: 0.88 },
  { id: 'minecraft:diorite', name: 'Diorite', category: 'Stone', topPattern: 'diorite', sidePattern: 'diorite', accentColor: '#bababa', roughness: 0.88 },
  { id: 'minecraft:calcite', name: 'Calcite', category: 'Stone', topPattern: 'calcite', sidePattern: 'calcite', accentColor: '#dfe0dc', roughness: 0.82 },
  { id: 'minecraft:tuff', name: 'Tuff', category: 'Stone', topPattern: 'tuff', sidePattern: 'tuff', accentColor: '#6c6d66', roughness: 0.93 },
  { id: 'minecraft:deepslate', name: 'Deepslate', category: 'Stone', topPattern: 'ex_deepslate_top', sidePattern: 'deepslate', bottomPattern: 'ex_deepslate_top', accentColor: '#505054', roughness: 0.9 },
  { id: 'minecraft:cobbled_deepslate', name: 'Cobbled Deepslate', category: 'Stone', topPattern: 'cobbled_deepslate', sidePattern: 'cobbled_deepslate', accentColor: '#4a4a4f', roughness: 0.94 },
  { id: 'minecraft:deepslate_bricks', name: 'Deepslate Bricks', category: 'Stone', topPattern: 'deepslate_bricks', sidePattern: 'deepslate_bricks', accentColor: '#48484c', roughness: 0.86 },
  { id: 'minecraft:deepslate_tiles', name: 'Deepslate Tiles', category: 'Stone', topPattern: 'deepslate_tiles', sidePattern: 'deepslate_tiles', accentColor: '#37373c', roughness: 0.86 },
  { id: 'minecraft:quartz_block', name: 'Quartz Block', category: 'Stone', topPattern: 'ex_smooth_quartz', sidePattern: 'quartz_block', bottomPattern: 'ex_smooth_quartz', accentColor: '#ebe6df', roughness: 0.5 },
  { id: 'minecraft:quartz_pillar', name: 'Quartz Pillar', category: 'Stone', topPattern: 'ex_smooth_quartz', sidePattern: 'quartz_pillar_side', bottomPattern: 'ex_smooth_quartz', accentColor: '#e9e4dc', roughness: 0.5 },
  { id: 'minecraft:hardened_clay', name: 'Terracotta', category: 'Stone', topPattern: 'terracotta', sidePattern: 'terracotta', accentColor: '#985e43', roughness: 0.9 },
  { id: 'minecraft:bedrock', name: 'Bedrock', category: 'Stone', topPattern: 'bedrock', sidePattern: 'bedrock', accentColor: '#565656', roughness: 0.95 },

  // ALL 47 MINECRAFT STAIRS
  { id: 'minecraft:oak_stairs', name: 'Oak Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#a2824e', roughness: 0.82 },
  { id: 'minecraft:spruce_stairs', name: 'Spruce Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'spruce_planks', sidePattern: 'spruce_planks', accentColor: '#725430', roughness: 0.84 },
  { id: 'minecraft:birch_stairs', name: 'Birch Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'birch_planks', sidePattern: 'birch_planks', accentColor: '#c3b27b', roughness: 0.82 },
  { id: 'minecraft:jungle_stairs', name: 'Jungle Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'jungle_planks', sidePattern: 'jungle_planks', accentColor: '#a07250', roughness: 0.84 },
  { id: 'minecraft:acacia_stairs', name: 'Acacia Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'acacia_planks', sidePattern: 'acacia_planks', accentColor: '#a85a32', roughness: 0.84 },
  { id: 'minecraft:dark_oak_stairs', name: 'Dark Oak Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'dark_oak_planks', sidePattern: 'dark_oak_planks', accentColor: '#422b14', roughness: 0.86 },
  { id: 'minecraft:mangrove_stairs', name: 'Mangrove Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'mangrove_planks', sidePattern: 'mangrove_planks', accentColor: '#753630', roughness: 0.84 },
  { id: 'minecraft:cherry_stairs', name: 'Cherry Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'cherry_planks', sidePattern: 'cherry_planks', accentColor: '#e2b2ac', roughness: 0.82 },
  { id: 'minecraft:bamboo_stairs', name: 'Bamboo Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'bamboo_planks', sidePattern: 'bamboo_planks', accentColor: '#c4ab4d', roughness: 0.82 },
  { id: 'minecraft:crimson_stairs', name: 'Crimson Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'crimson_planks', sidePattern: 'crimson_planks', accentColor: '#663146', roughness: 0.84 },
  { id: 'minecraft:warped_stairs', name: 'Warped Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'warped_planks', sidePattern: 'warped_planks', accentColor: '#2b6863', roughness: 0.84 },
  { id: 'minecraft:cobblestone_stairs', name: 'Cobble Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'cobblestone', sidePattern: 'cobblestone', accentColor: '#7d7d7d', roughness: 0.94 },
  { id: 'minecraft:mossy_cobblestone_stairs', name: 'Mossy Cobble Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'mossy_cobblestone', sidePattern: 'mossy_cobblestone', accentColor: '#6d7b64', roughness: 0.94 },
  { id: 'minecraft:stone_stairs', name: 'Stone Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'stone', sidePattern: 'stone', accentColor: '#7f7f7f', roughness: 0.9 },
  { id: 'minecraft:stone_brick_stairs', name: 'Stone Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'stone_bricks', sidePattern: 'stone_bricks', accentColor: '#7a7a7a', roughness: 0.86 },
  { id: 'minecraft:mossy_stone_brick_stairs', name: 'Mossy Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'mossy_stone_bricks', sidePattern: 'mossy_stone_bricks', accentColor: '#737969', roughness: 0.88 },
  { id: 'minecraft:brick_stairs', name: 'Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'bricks', sidePattern: 'bricks', accentColor: '#966153', roughness: 0.88 },
  { id: 'minecraft:mud_brick_stairs', name: 'Mud Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'mud_bricks', sidePattern: 'mud_bricks', accentColor: '#8d6c53', roughness: 0.9 },
  { id: 'minecraft:granite_stairs', name: 'Granite Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'granite', sidePattern: 'granite', accentColor: '#996c59', roughness: 0.88 },
  { id: 'minecraft:polished_granite_stairs', name: 'Polished Granite Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'polished_granite', sidePattern: 'polished_granite', accentColor: '#9c6e5a', roughness: 0.65 },
  { id: 'minecraft:diorite_stairs', name: 'Diorite Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'diorite', sidePattern: 'diorite', accentColor: '#bababa', roughness: 0.88 },
  { id: 'minecraft:polished_diorite_stairs', name: 'Polished Diorite Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'polished_diorite', sidePattern: 'polished_diorite', accentColor: '#c9c9c9', roughness: 0.65 },
  { id: 'minecraft:andesite_stairs', name: 'Andesite Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'andesite', sidePattern: 'andesite', accentColor: '#888888', roughness: 0.9 },
  { id: 'minecraft:polished_andesite_stairs', name: 'Polished Andesite Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'polished_andesite', sidePattern: 'polished_andesite', accentColor: '#8d8d8d', roughness: 0.65 },
  { id: 'minecraft:cobbled_deepslate_stairs', name: 'Cobbled Deepslate Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'cobbled_deepslate', sidePattern: 'cobbled_deepslate', accentColor: '#4a4a4f', roughness: 0.94 },
  { id: 'minecraft:deepslate_brick_stairs', name: 'Deepslate Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'deepslate_bricks', sidePattern: 'deepslate_bricks', accentColor: '#48484c', roughness: 0.86 },
  { id: 'minecraft:deepslate_tile_stairs', name: 'Deepslate Tile Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'deepslate_tiles', sidePattern: 'deepslate_tiles', accentColor: '#37373c', roughness: 0.86 },
  { id: 'minecraft:sandstone_stairs', name: 'Sandstone Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'sandstone_top', sidePattern: 'sandstone_side', accentColor: '#d9d0a0', roughness: 0.86 },
  { id: 'minecraft:smooth_sandstone_stairs', name: 'Smooth Sandstone Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'ex_smooth_sandstone', sidePattern: 'ex_smooth_sandstone', accentColor: '#dcd4a6', roughness: 0.72 },
  { id: 'minecraft:red_sandstone_stairs', name: 'Red Sandstone Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'ex_smooth_red_sandstone', sidePattern: 'red_sandstone_side', accentColor: '#b76024', roughness: 0.86 },
  { id: 'minecraft:smooth_red_sandstone_stairs', name: 'Smooth Red Sand Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'ex_smooth_red_sandstone', sidePattern: 'ex_smooth_red_sandstone', accentColor: '#bc6429', roughness: 0.72 },
  { id: 'minecraft:quartz_stairs', name: 'Quartz Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'ex_smooth_quartz', sidePattern: 'quartz_block', accentColor: '#ebe6df', roughness: 0.5 },
  { id: 'minecraft:smooth_quartz_stairs', name: 'Smooth Quartz Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'ex_smooth_quartz', sidePattern: 'ex_smooth_quartz', accentColor: '#efeae2', roughness: 0.44 },
  { id: 'minecraft:cut_copper_stairs', name: 'Cut Copper Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'cut_copper', sidePattern: 'cut_copper', accentColor: '#c06b4f', roughness: 0.34, metalness: 0.7 },
  { id: 'minecraft:exposed_cut_copper_stairs', name: 'Exposed Copper Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'exposed_cut_copper', sidePattern: 'exposed_cut_copper', accentColor: '#a07862', roughness: 0.42, metalness: 0.55 },
  { id: 'minecraft:weathered_cut_copper_stairs', name: 'Weathered Copper Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'weathered_cut_copper', sidePattern: 'weathered_cut_copper', accentColor: '#69996d', roughness: 0.52, metalness: 0.4 },
  { id: 'minecraft:oxidized_cut_copper_stairs', name: 'Oxidized Copper Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'oxidized_cut_copper', sidePattern: 'oxidized_cut_copper', accentColor: '#52a386', roughness: 0.58, metalness: 0.32 },
  { id: 'minecraft:prismarine_stairs', name: 'Prismarine Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'prismarine', sidePattern: 'prismarine', accentColor: '#639c97', roughness: 0.78 },
  { id: 'minecraft:prismarine_bricks_stairs', name: 'Prismarine Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'prismarine_bricks', sidePattern: 'prismarine_bricks', accentColor: '#63ab9e', roughness: 0.72 },
  { id: 'minecraft:dark_prismarine_stairs', name: 'Dark Prismarine Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'dark_prismarine', sidePattern: 'dark_prismarine', accentColor: '#335c4d', roughness: 0.76 },
  { id: 'minecraft:nether_brick_stairs', name: 'Nether Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'nether_bricks', sidePattern: 'nether_bricks', accentColor: '#2d161b', roughness: 0.88 },
  { id: 'minecraft:red_nether_brick_stairs', name: 'Red Nether Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'red_nether_bricks', sidePattern: 'red_nether_bricks', accentColor: '#480709', roughness: 0.88 },
  { id: 'minecraft:blackstone_stairs', name: 'Blackstone Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'blackstone', sidePattern: 'blackstone', accentColor: '#2a242c', roughness: 0.9 },
  { id: 'minecraft:polished_blackstone_stairs', name: 'Polished Blackstone Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'polished_blackstone', sidePattern: 'polished_blackstone', accentColor: '#353139', roughness: 0.65 },
  { id: 'minecraft:polished_blackstone_brick_stairs', name: 'Blackstone Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'polished_blackstone_bricks', sidePattern: 'polished_blackstone_bricks', accentColor: '#322e36', roughness: 0.72 },
  { id: 'minecraft:end_brick_stairs', name: 'End Brick Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'end_stone_bricks', sidePattern: 'end_stone_bricks', accentColor: '#d9dca9', roughness: 0.86 },
  { id: 'minecraft:purpur_stairs', name: 'Purpur Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'purpur_block', sidePattern: 'purpur_block', accentColor: '#aa7eaa', roughness: 0.78 },

  // ALL 16 MINECRAFT DOORS
  { id: 'minecraft:wooden_door', name: 'Oak Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#a2824e', variantColor: '#8d6b3c', roughness: 0.8 },
  { id: 'minecraft:spruce_door', name: 'Spruce Door', category: 'Doors', shape: 'door', rotatable: true, topPattern: 'spruce_planks', sidePattern: 'spruce_planks', accentColor: '#725430', variantColor: '#5c4123', roughness: 0.82 },
  { id: 'minecraft:birch_door', name: 'Birch Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'birch_planks', sidePattern: 'birch_planks', accentColor: '#c3b27b', variantColor: '#d1c18e', roughness: 0.8 },
  { id: 'minecraft:jungle_door', name: 'Jungle Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'jungle_planks', sidePattern: 'jungle_planks', accentColor: '#a07250', variantColor: '#916341', roughness: 0.82 },
  { id: 'minecraft:acacia_door', name: 'Acacia Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'acacia_planks', sidePattern: 'acacia_planks', accentColor: '#a85a32', variantColor: '#9c4e27', roughness: 0.82 },
  { id: 'minecraft:dark_oak_door', name: 'Dark Oak Door', category: 'Doors', shape: 'door', rotatable: true, topPattern: 'dark_oak_planks', sidePattern: 'dark_oak_planks', accentColor: '#422b14', variantColor: '#3a2511', roughness: 0.85 },
  { id: 'minecraft:mangrove_door', name: 'Mangrove Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'mangrove_planks', sidePattern: 'mangrove_planks', accentColor: '#753630', variantColor: '#692d27', roughness: 0.82 },
  { id: 'minecraft:cherry_door', name: 'Cherry Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'cherry_planks', sidePattern: 'cherry_planks', accentColor: '#e2b2ac', variantColor: '#d9a49e', roughness: 0.8 },
  { id: 'minecraft:bamboo_door', name: 'Bamboo Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'bamboo_planks', sidePattern: 'bamboo_planks', accentColor: '#c4ab4d', variantColor: '#b59a3e', roughness: 0.8 },
  { id: 'minecraft:crimson_door', name: 'Crimson Door', category: 'Doors', shape: 'door', rotatable: true, topPattern: 'crimson_planks', sidePattern: 'crimson_planks', accentColor: '#663146', variantColor: '#5c2a3e', roughness: 0.82 },
  { id: 'minecraft:warped_door', name: 'Warped Door', category: 'Doors', shape: 'door', rotatable: true, topPattern: 'warped_planks', sidePattern: 'warped_planks', accentColor: '#2b6863', variantColor: '#245c57', roughness: 0.82 },
  { id: 'minecraft:iron_door', name: 'Iron Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'iron_block', sidePattern: 'iron_block', accentColor: '#d5d9df', variantColor: '#c8cdd4', roughness: 0.3, metalness: 0.72 },
  { id: 'minecraft:copper_door', name: 'Copper Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'cut_copper', sidePattern: 'cut_copper', accentColor: '#c06b4f', variantColor: '#b56145', roughness: 0.34, metalness: 0.7 },
  { id: 'minecraft:exposed_copper_door', name: 'Exposed Copper Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'exposed_cut_copper', sidePattern: 'exposed_cut_copper', accentColor: '#a07862', variantColor: '#916b56', roughness: 0.44, metalness: 0.55 },
  { id: 'minecraft:weathered_copper_door', name: 'Weathered Copper Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'weathered_cut_copper', sidePattern: 'weathered_cut_copper', accentColor: '#69996d', variantColor: '#5e8c62', roughness: 0.52, metalness: 0.4 },
  { id: 'minecraft:oxidized_copper_door', name: 'Oxidized Copper Door', category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: 'oxidized_cut_copper', sidePattern: 'oxidized_cut_copper', accentColor: '#52a386', variantColor: '#489479', roughness: 0.58, metalness: 0.32 },

  // REDSTONE MACHINES, BUTTONS & PRESSURE PLATES
  { id: 'minecraft:redstone_torch', name: 'Redstone Torch', category: 'Redstone', shape: 'torch', wallMountable: true, redstoneTorch: true, emissive: true, emissiveColor: '#ff2b1c', topPattern: 'redstone_block', sidePattern: 'redstone_block', accentColor: '#ff3b2e', roughness: 0.7 },
  { id: 'minecraft:lever', name: 'Lever', category: 'Redstone', shape: 'lever', wallMountable: true, ceilingMountable: true, topPattern: 'cobblestone', sidePattern: 'cobblestone', accentColor: '#7a7a7a', roughness: 0.85 },
  { id: 'minecraft:redstone_wire', name: 'Redstone Dust', category: 'Redstone', shape: 'redstone_wire', topPattern: 'redstone_block', sidePattern: 'redstone_block', accentColor: '#d91a0d', roughness: 0.75 },
  { id: 'minecraft:trip_wire', name: 'String', category: 'Redstone', shape: 'redstone_wire', rotatable: true, topPattern: 'iron_block', sidePattern: 'iron_block', accentColor: '#e2e6ed', roughness: 0.75 },
  { id: 'minecraft:unpowered_repeater', name: 'Repeater', category: 'Redstone', shape: 'repeater', rotatable: true, topPattern: 'smooth_stone', sidePattern: 'smooth_stone', accentColor: '#a6a6a6', roughness: 0.78 },
  { id: 'minecraft:unpowered_comparator', name: 'Comparator', category: 'Redstone', shape: 'comparator', rotatable: true, topPattern: 'smooth_stone', sidePattern: 'smooth_stone', accentColor: '#a6a6a6', roughness: 0.78 },
  { id: 'minecraft:piston', name: 'Piston', category: 'Redstone', rotatable: true, verticalRotatable: true, topPattern: 'piston_side', sidePattern: 'piston_side', frontPattern: 'piston_top', bottomPattern: 'piston_side', accentColor: '#b08f5a', roughness: 0.84 },
  { id: 'minecraft:sticky_piston', name: 'Sticky Piston', category: 'Redstone', rotatable: true, verticalRotatable: true, topPattern: 'piston_side', sidePattern: 'piston_side', frontPattern: 'sticky_piston_top', bottomPattern: 'piston_side', accentColor: '#6fbf52', roughness: 0.72 },
  { id: 'minecraft:observer', name: 'Observer', category: 'Redstone', rotatable: true, verticalRotatable: true, topPattern: 'observer_side', sidePattern: 'observer_side', frontPattern: 'observer_front', bottomPattern: 'observer_side', accentColor: '#6a6a70', roughness: 0.85 },
  { id: 'minecraft:dispenser', name: 'Dispenser', category: 'Redstone', rotatable: true, verticalRotatable: true, topPattern: 'furnace_top', sidePattern: 'furnace_side', frontPattern: 'dispenser_front', bottomPattern: 'furnace_top', accentColor: '#767676', roughness: 0.88 },
  { id: 'minecraft:dropper', name: 'Dropper', category: 'Redstone', rotatable: true, verticalRotatable: true, topPattern: 'furnace_top', sidePattern: 'furnace_side', frontPattern: 'dropper_front', bottomPattern: 'furnace_top', accentColor: '#767676', roughness: 0.88 },
  { id: 'minecraft:hopper', name: 'Hopper', category: 'Redstone', shape: 'hopper', topPattern: 'iron_block', sidePattern: 'iron_block', accentColor: '#484d57', roughness: 0.45, metalness: 0.7 },
  { id: 'minecraft:target', name: 'Target Block', category: 'Redstone', topPattern: 'target', sidePattern: 'target', accentColor: '#d93829', roughness: 0.86 },

  // Buttons (Wall / Floor / Ceiling mountable!)
  { id: 'minecraft:stone_button', name: 'Stone Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'stone', sidePattern: 'stone', accentColor: '#7f7f7f', variantColor: '#7f7f7f', roughness: 0.88 },
  { id: 'minecraft:polished_blackstone_button', name: 'Blackstone Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'polished_blackstone', sidePattern: 'polished_blackstone', accentColor: '#353139', variantColor: '#353139', roughness: 0.68 },
  { id: 'minecraft:wooden_button', name: 'Oak Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#a2824e', variantColor: '#a2824e', roughness: 0.82 },
  { id: 'minecraft:spruce_button', name: 'Spruce Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'spruce_planks', sidePattern: 'spruce_planks', accentColor: '#725430', variantColor: '#725430', roughness: 0.82 },
  { id: 'minecraft:birch_button', name: 'Birch Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'birch_planks', sidePattern: 'birch_planks', accentColor: '#c3b27b', variantColor: '#c3b27b', roughness: 0.82 },
  { id: 'minecraft:jungle_button', name: 'Jungle Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'jungle_planks', sidePattern: 'jungle_planks', accentColor: '#a07250', variantColor: '#a07250', roughness: 0.82 },
  { id: 'minecraft:acacia_button', name: 'Acacia Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'acacia_planks', sidePattern: 'acacia_planks', accentColor: '#a85a32', variantColor: '#a85a32', roughness: 0.82 },
  { id: 'minecraft:dark_oak_button', name: 'Dark Oak Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'dark_oak_planks', sidePattern: 'dark_oak_planks', accentColor: '#422b14', variantColor: '#422b14', roughness: 0.84 },
  { id: 'minecraft:mangrove_button', name: 'Mangrove Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'mangrove_planks', sidePattern: 'mangrove_planks', accentColor: '#753630', variantColor: '#753630', roughness: 0.82 },
  { id: 'minecraft:cherry_button', name: 'Cherry Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'cherry_planks', sidePattern: 'cherry_planks', accentColor: '#e2b2ac', variantColor: '#e2b2ac', roughness: 0.8 },
  { id: 'minecraft:bamboo_button', name: 'Bamboo Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'bamboo_planks', sidePattern: 'bamboo_planks', accentColor: '#c4ab4d', variantColor: '#c4ab4d', roughness: 0.8 },
  { id: 'minecraft:crimson_button', name: 'Crimson Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'crimson_planks', sidePattern: 'crimson_planks', accentColor: '#663146', variantColor: '#663146', roughness: 0.82 },
  { id: 'minecraft:warped_button', name: 'Warped Button', category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: 'warped_planks', sidePattern: 'warped_planks', accentColor: '#2b6863', variantColor: '#2b6863', roughness: 0.82 },

  // Pressure Plates
  { id: 'minecraft:stone_pressure_plate', name: 'Stone Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'stone', sidePattern: 'stone', accentColor: '#7f7f7f', variantColor: '#7f7f7f', roughness: 0.88 },
  { id: 'minecraft:polished_blackstone_pressure_plate', name: 'Blackstone Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'polished_blackstone', sidePattern: 'polished_blackstone', accentColor: '#353139', variantColor: '#353139', roughness: 0.65 },
  { id: 'minecraft:light_weighted_pressure_plate', name: 'Gold Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'gold_block', sidePattern: 'gold_block', accentColor: '#f8d23c', variantColor: '#f8d23c', roughness: 0.25, metalness: 0.8 },
  { id: 'minecraft:heavy_weighted_pressure_plate', name: 'Iron Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'iron_block', sidePattern: 'iron_block', accentColor: '#dcdcdc', variantColor: '#dcdcdc', roughness: 0.3, metalness: 0.72 },
  { id: 'minecraft:wooden_pressure_plate', name: 'Oak Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#a2824e', variantColor: '#a2824e', roughness: 0.82 },
  { id: 'minecraft:spruce_pressure_plate', name: 'Spruce Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'spruce_planks', sidePattern: 'spruce_planks', accentColor: '#725430', variantColor: '#725430', roughness: 0.82 },
  { id: 'minecraft:birch_pressure_plate', name: 'Birch Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'birch_planks', sidePattern: 'birch_planks', accentColor: '#c3b27b', variantColor: '#c3b27b', roughness: 0.82 },
  { id: 'minecraft:jungle_pressure_plate', name: 'Jungle Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'jungle_planks', sidePattern: 'jungle_planks', accentColor: '#a07250', variantColor: '#a07250', roughness: 0.82 },
  { id: 'minecraft:acacia_pressure_plate', name: 'Acacia Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'acacia_planks', sidePattern: 'acacia_planks', accentColor: '#a85a32', variantColor: '#a85a32', roughness: 0.82 },
  { id: 'minecraft:dark_oak_pressure_plate', name: 'Dark Oak Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'dark_oak_planks', sidePattern: 'dark_oak_planks', accentColor: '#422b14', variantColor: '#422b14', roughness: 0.84 },
  { id: 'minecraft:mangrove_pressure_plate', name: 'Mangrove Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'mangrove_planks', sidePattern: 'mangrove_planks', accentColor: '#753630', variantColor: '#753630', roughness: 0.82 },
  { id: 'minecraft:cherry_pressure_plate', name: 'Cherry Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'cherry_planks', sidePattern: 'cherry_planks', accentColor: '#e2b2ac', variantColor: '#e2b2ac', roughness: 0.8 },
  { id: 'minecraft:bamboo_pressure_plate', name: 'Bamboo Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'bamboo_planks', sidePattern: 'bamboo_planks', accentColor: '#c4ab4d', variantColor: '#c4ab4d', roughness: 0.8 },
  { id: 'minecraft:crimson_pressure_plate', name: 'Crimson Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'crimson_planks', sidePattern: 'crimson_planks', accentColor: '#663146', variantColor: '#663146', roughness: 0.82 },
  { id: 'minecraft:warped_pressure_plate', name: 'Warped Plate', category: 'Redstone', shape: 'pressure_plate', topPattern: 'warped_planks', sidePattern: 'warped_planks', accentColor: '#2b6863', variantColor: '#2b6863', roughness: 0.82 },

  // Minerals
  { id: 'minecraft:iron_block', name: 'Iron Block', category: 'Minerals', topPattern: 'iron_block', sidePattern: 'iron_block', accentColor: '#dcdcdc', roughness: 0.28, metalness: 0.72 },
  { id: 'minecraft:gold_block', name: 'Gold Block', category: 'Minerals', topPattern: 'gold_block', sidePattern: 'gold_block', accentColor: '#f8d23c', roughness: 0.24, metalness: 0.82 },
  { id: 'minecraft:diamond_block', name: 'Diamond Block', category: 'Minerals', topPattern: 'diamond_block', sidePattern: 'diamond_block', accentColor: '#5fe0d6', roughness: 0.2, metalness: 0.48 },
  { id: 'minecraft:emerald_block', name: 'Emerald Block', category: 'Minerals', topPattern: 'emerald_block', sidePattern: 'emerald_block', accentColor: '#2bd062', roughness: 0.24, metalness: 0.42 },
  { id: 'minecraft:lapis_block', name: 'Lapis Block', category: 'Minerals', topPattern: 'lapis_block', sidePattern: 'lapis_block', accentColor: '#1f449c', roughness: 0.45, metalness: 0.15 },
  { id: 'minecraft:redstone_block', name: 'Redstone Block', category: 'Minerals', topPattern: 'redstone_block', sidePattern: 'redstone_block', accentColor: '#b01809', roughness: 0.35, metalness: 0.25 },
  { id: 'minecraft:copper_block', name: 'Copper Block', category: 'Minerals', topPattern: 'copper_block', sidePattern: 'copper_block', accentColor: '#c06b4f', roughness: 0.32, metalness: 0.75 },
  { id: 'minecraft:coal_block', name: 'Coal Block', category: 'Minerals', topPattern: 'coal_block', sidePattern: 'coal_block', accentColor: '#1c1c1e', roughness: 0.86 },
  { id: 'minecraft:netherite_block', name: 'Netherite Block', category: 'Minerals', topPattern: 'netherite_block', sidePattern: 'netherite_block', accentColor: '#443e41', roughness: 0.32, metalness: 0.78 },
  { id: 'minecraft:amethyst_block', name: 'Amethyst Block', category: 'Minerals', topPattern: 'amethyst_block', sidePattern: 'amethyst_block', accentColor: '#8d65c4', roughness: 0.34, metalness: 0.22 },
  { id: 'minecraft:diamond_ore', name: 'Diamond Ore', category: 'Minerals', topPattern: 'diamond_ore', sidePattern: 'diamond_ore', accentColor: '#67d4ce', roughness: 0.78 },
  { id: 'minecraft:gold_ore', name: 'Gold Ore', category: 'Minerals', topPattern: 'gold_ore', sidePattern: 'gold_ore', accentColor: '#f5cb5c', roughness: 0.78 },
  { id: 'minecraft:iron_ore', name: 'Iron Ore', category: 'Minerals', topPattern: 'iron_ore', sidePattern: 'iron_ore', accentColor: '#d8af93', roughness: 0.82 },
  { id: 'minecraft:emerald_ore', name: 'Emerald Ore', category: 'Minerals', topPattern: 'emerald_ore', sidePattern: 'emerald_ore', accentColor: '#17dd62', roughness: 0.78 },
  { id: 'minecraft:redstone_ore', name: 'Redstone Ore', category: 'Minerals', topPattern: 'redstone_ore', sidePattern: 'redstone_ore', accentColor: '#cf2318', roughness: 0.8 },
  { id: 'minecraft:coal_ore', name: 'Coal Ore', category: 'Minerals', topPattern: 'coal_ore', sidePattern: 'coal_ore', accentColor: '#3a3a3a', roughness: 0.86 },

  // Decor
  { id: 'minecraft:white_bed', name: 'White Bed', category: 'Decor', shape: 'bed', rotatable: true, topPattern: 'white_wool', sidePattern: 'oak_planks', accentColor: '#e8ebeb', variantColor: '#e8ebeb', roughness: 0.86 },
  { id: 'minecraft:blue_bed', name: 'Blue Bed', category: 'Decor', shape: 'bed', rotatable: true, topPattern: 'blue_wool', sidePattern: 'oak_planks', accentColor: '#334cb2', variantColor: '#334cb2', roughness: 0.86 },
  { id: 'minecraft:lime_bed', name: 'Lime Bed', category: 'Decor', shape: 'bed', rotatable: true, topPattern: 'lime_wool', sidePattern: 'oak_planks', accentColor: '#70b919', variantColor: '#70b919', roughness: 0.86 },
  { id: 'minecraft:yellow_bed', name: 'Yellow Bed', category: 'Decor', shape: 'bed', rotatable: true, topPattern: 'yellow_wool', sidePattern: 'oak_planks', accentColor: '#f8c627', variantColor: '#f8c627', roughness: 0.86 },
  { id: 'minecraft:purple_bed', name: 'Purple Bed', category: 'Decor', shape: 'bed', rotatable: true, topPattern: 'purple_wool', sidePattern: 'oak_planks', accentColor: '#792aac', variantColor: '#792aac', roughness: 0.86 },
  { id: 'minecraft:pink_bed', name: 'Pink Bed', category: 'Decor', shape: 'bed', rotatable: true, topPattern: 'pink_wool', sidePattern: 'oak_planks', accentColor: '#ed8dac', variantColor: '#ed8dac', roughness: 0.86 },
  { id: 'minecraft:black_bed', name: 'Black Bed', category: 'Decor', shape: 'bed', rotatable: true, topPattern: 'black_wool', sidePattern: 'oak_planks', accentColor: '#242126', variantColor: '#242126', roughness: 0.86 },
  { id: 'minecraft:chest', name: 'Chest', category: 'Decor', shape: 'chest', rotatable: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#b07b2e', roughness: 0.8 },
  { id: 'minecraft:crafting_table', name: 'Crafting Table', category: 'Decor', topPattern: 'crafting_top', sidePattern: 'crafting_side', frontPattern: 'crafting_front', bottomPattern: 'oak_planks', accentColor: '#a27143', roughness: 0.8 },
  { id: 'minecraft:furnace', name: 'Furnace', category: 'Decor', rotatable: true, topPattern: 'furnace_top', sidePattern: 'furnace_side', frontPattern: 'furnace_front', bottomPattern: 'furnace_top', accentColor: '#6e6e6e', roughness: 0.88 },
  { id: 'minecraft:bookshelf', name: 'Bookshelf', category: 'Decor', topPattern: 'oak_planks', sidePattern: 'bookshelf', bottomPattern: 'oak_planks', accentColor: '#8d5b34', roughness: 0.84 },
  { id: 'minecraft:tnt', name: 'TNT', category: 'Decor', topPattern: 'tnt_top', sidePattern: 'tnt_side', bottomPattern: 'tnt_bottom', accentColor: '#d93829', roughness: 0.82 },
  { id: 'minecraft:hay_block', name: 'Hay Bale', category: 'Decor', topPattern: 'hay_top', sidePattern: 'hay_side', bottomPattern: 'hay_top', accentColor: '#b89626', roughness: 0.94 },
  { id: 'minecraft:pumpkin', name: 'Pumpkin', category: 'Decor', topPattern: 'pumpkin_top', sidePattern: 'pumpkin_side', bottomPattern: 'pumpkin_top', accentColor: '#d27b1d', roughness: 0.84 },
  { id: 'minecraft:melon_block', name: 'Melon Block', category: 'Decor', topPattern: 'melon_top', sidePattern: 'melon_side', bottomPattern: 'melon_top', accentColor: '#769a25', roughness: 0.8 },
  { id: 'minecraft:white_wool', name: 'White Wool', category: 'Decor', topPattern: 'white_wool', sidePattern: 'white_wool', accentColor: '#e9ecec', roughness: 0.98 },
  { id: 'minecraft:red_wool', name: 'Red Wool', category: 'Decor', topPattern: 'red_wool', sidePattern: 'red_wool', accentColor: '#a12722', roughness: 0.98 },
  { id: 'minecraft:orange_wool', name: 'Orange Wool', category: 'Decor', topPattern: 'orange_wool', sidePattern: 'orange_wool', accentColor: '#f07613', roughness: 0.98 },
  { id: 'minecraft:yellow_wool', name: 'Yellow Wool', category: 'Decor', topPattern: 'yellow_wool', sidePattern: 'yellow_wool', accentColor: '#f8c627', roughness: 0.98 },
  { id: 'minecraft:lime_wool', name: 'Lime Wool', category: 'Decor', topPattern: 'lime_wool', sidePattern: 'lime_wool', accentColor: '#70b919', roughness: 0.98 },
  { id: 'minecraft:cyan_wool', name: 'Cyan Wool', category: 'Decor', topPattern: 'cyan_wool', sidePattern: 'cyan_wool', accentColor: '#158991', roughness: 0.98 },
  { id: 'minecraft:blue_wool', name: 'Blue Wool', category: 'Decor', topPattern: 'blue_wool', sidePattern: 'blue_wool', accentColor: '#35399d', roughness: 0.98 },
  { id: 'minecraft:purple_wool', name: 'Purple Wool', category: 'Decor', topPattern: 'purple_wool', sidePattern: 'purple_wool', accentColor: '#792aac', roughness: 0.98 },
  { id: 'minecraft:pink_wool', name: 'Pink Wool', category: 'Decor', topPattern: 'pink_wool', sidePattern: 'pink_wool', accentColor: '#ed8dac', roughness: 0.98 },
  { id: 'minecraft:black_wool', name: 'Black Wool', category: 'Decor', topPattern: 'black_wool', sidePattern: 'black_wool', accentColor: '#1e1c20', roughness: 0.98 },
  { id: 'minecraft:white_concrete', name: 'White Concrete', category: 'Decor', topPattern: 'white_concrete', sidePattern: 'white_concrete', accentColor: '#cfd5d6', roughness: 0.78 },
  { id: 'minecraft:red_concrete', name: 'Red Concrete', category: 'Decor', topPattern: 'red_concrete', sidePattern: 'red_concrete', accentColor: '#8e2121', roughness: 0.78 },
  { id: 'minecraft:yellow_concrete', name: 'Yellow Concrete', category: 'Decor', topPattern: 'yellow_concrete', sidePattern: 'yellow_concrete', accentColor: '#f1af15', roughness: 0.78 },
  { id: 'minecraft:lime_concrete', name: 'Lime Concrete', category: 'Decor', topPattern: 'lime_concrete', sidePattern: 'lime_concrete', accentColor: '#5ea918', roughness: 0.78 },
  { id: 'minecraft:blue_concrete', name: 'Blue Concrete', category: 'Decor', topPattern: 'blue_concrete', sidePattern: 'blue_concrete', accentColor: '#2d2f8f', roughness: 0.78 },
  { id: 'minecraft:cyan_concrete', name: 'Cyan Concrete', category: 'Decor', topPattern: 'cyan_concrete', sidePattern: 'cyan_concrete', accentColor: '#157788', roughness: 0.78 },
  { id: 'minecraft:purple_concrete', name: 'Purple Concrete', category: 'Decor', topPattern: 'purple_concrete', sidePattern: 'purple_concrete', accentColor: '#64209c', roughness: 0.78 },
  { id: 'minecraft:black_concrete', name: 'Black Concrete', category: 'Decor', topPattern: 'black_concrete', sidePattern: 'black_concrete', accentColor: '#0f1116', roughness: 0.78 },

  // Glass & Light (Torches are wall-mountable!)
  { id: 'minecraft:torch', name: 'Torch', category: 'Glass & Light', shape: 'torch', wallMountable: true, emissive: true, emissiveColor: '#ffae34', topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#ffbe44', roughness: 0.8 },
  { id: 'minecraft:soul_torch', name: 'Soul Torch', category: 'Glass & Light', shape: 'torch', wallMountable: true, soul: true, emissive: true, emissiveColor: '#3ce2f2', topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#55effc', roughness: 0.8 },
  { id: 'minecraft:lantern', name: 'Lantern', category: 'Glass & Light', shape: 'lantern', emissive: true, emissiveColor: '#ffae34', topPattern: 'iron_block', sidePattern: 'iron_block', accentColor: '#f5b041', roughness: 0.4, metalness: 0.65 },
  { id: 'minecraft:soul_lantern', name: 'Soul Lantern', category: 'Glass & Light', shape: 'lantern', soul: true, emissive: true, emissiveColor: '#3ce2f2', topPattern: 'iron_block', sidePattern: 'iron_block', accentColor: '#48dce8', roughness: 0.4, metalness: 0.65 },
  { id: 'minecraft:glass', name: 'Glass', category: 'Glass & Light', topPattern: 'glass', sidePattern: 'glass', transparent: true, opacity: 0.42, accentColor: '#d0eef4', roughness: 0.08 },
  { id: 'minecraft:glass_pane', name: 'Glass Pane', category: 'Glass & Light', shape: 'pane', rotatable: true, transparent: true, opacity: 1, topPattern: 'glass', sidePattern: 'glass', accentColor: '#d0eef4', variantColor: '#d0eef4', roughness: 0.08 },
  { id: 'minecraft:tinted_glass', name: 'Tinted Glass', category: 'Glass & Light', topPattern: 'tinted_glass', sidePattern: 'tinted_glass', transparent: true, opacity: 0.65, accentColor: '#312937', roughness: 0.1 },
  { id: 'minecraft:glowstone', name: 'Glowstone', category: 'Glass & Light', topPattern: 'glowstone', sidePattern: 'glowstone', emissive: true, emissiveColor: '#e6a844', accentColor: '#e0b35e', roughness: 0.65 },
  { id: 'minecraft:sea_lantern', name: 'Sea Lantern', category: 'Glass & Light', topPattern: 'sea_lantern', sidePattern: 'sea_lantern', emissive: true, emissiveColor: '#8adfd9', accentColor: '#b7ebe6', roughness: 0.42 },
  { id: 'minecraft:redstone_lamp', name: 'Redstone Lamp', category: 'Glass & Light', topPattern: 'redstone_lamp', sidePattern: 'redstone_lamp', accentColor: '#b87638', roughness: 0.6 },
  { id: 'minecraft:magma', name: 'Magma Block', category: 'Glass & Light', topPattern: 'magma', sidePattern: 'magma', emissive: true, emissiveColor: '#d65611', accentColor: '#c94f18', roughness: 0.85 },

  // Nether & End
  { id: 'minecraft:lava', name: 'Lava', category: 'Nether & End', topPattern: 'lava', sidePattern: 'lava', bottomPattern: 'lava', emissive: true, emissiveColor: '#ff6a00', accentColor: '#d9531e', roughness: 0.75 },
  { id: 'minecraft:flowing_lava', name: 'Flowing Lava', category: 'Nether & End', topPattern: 'flowing_lava', sidePattern: 'flowing_lava', bottomPattern: 'flowing_lava', emissive: true, emissiveColor: '#ff6a00', accentColor: '#e8611a', roughness: 0.75 },
  { id: 'minecraft:obsidian', name: 'Obsidian', category: 'Nether & End', topPattern: 'obsidian', sidePattern: 'obsidian', accentColor: '#1b142c', roughness: 0.48, metalness: 0.2 },
  { id: 'minecraft:crying_obsidian', name: 'Crying Obsidian', category: 'Nether & End', topPattern: 'crying_obsidian', sidePattern: 'crying_obsidian', emissive: true, emissiveColor: '#6d1cc9', accentColor: '#381563', roughness: 0.48 },
  { id: 'minecraft:netherrack', name: 'Netherrack', category: 'Nether & End', topPattern: 'netherrack', sidePattern: 'netherrack', accentColor: '#622625', roughness: 0.94 },
  { id: 'minecraft:nether_brick', name: 'Nether Bricks', category: 'Nether & End', topPattern: 'nether_bricks', sidePattern: 'nether_bricks', accentColor: '#2d161b', roughness: 0.88 },
  { id: 'minecraft:red_nether_brick', name: 'Red Nether Bricks', category: 'Nether & End', topPattern: 'red_nether_bricks', sidePattern: 'red_nether_bricks', accentColor: '#480709', roughness: 0.88 },
  { id: 'minecraft:blackstone', name: 'Blackstone', category: 'Nether & End', topPattern: 'blackstone', sidePattern: 'blackstone', accentColor: '#2a242c', roughness: 0.9 },
  { id: 'minecraft:polished_blackstone', name: 'Polished Blackstone', category: 'Nether & End', topPattern: 'polished_blackstone', sidePattern: 'polished_blackstone', accentColor: '#353139', roughness: 0.65 },
  { id: 'minecraft:soul_sand', name: 'Soul Sand', category: 'Nether & End', topPattern: 'soul_sand', sidePattern: 'soul_sand', accentColor: '#4f3b30', roughness: 0.96 },
  { id: 'minecraft:crimson_planks', name: 'Crimson Planks', category: 'Nether & End', topPattern: 'crimson_planks', sidePattern: 'crimson_planks', accentColor: '#663146', roughness: 0.84 },
  { id: 'minecraft:warped_planks', name: 'Warped Planks', category: 'Nether & End', topPattern: 'warped_planks', sidePattern: 'warped_planks', accentColor: '#2b6863', roughness: 0.84 },
  { id: 'minecraft:end_stone', name: 'End Stone', category: 'Nether & End', topPattern: 'end_stone', sidePattern: 'end_stone', accentColor: '#dddfb0', roughness: 0.92 },
  { id: 'minecraft:end_bricks', name: 'End Bricks', category: 'Nether & End', topPattern: 'end_stone_bricks', sidePattern: 'end_stone_bricks', accentColor: '#d9dca9', roughness: 0.86 },
  { id: 'minecraft:purpur_block', name: 'Purpur Block', category: 'Nether & End', topPattern: 'purpur_block', sidePattern: 'purpur_block', accentColor: '#aa7eaa', roughness: 0.78 },
  { id: 'minecraft:prismarine', name: 'Prismarine', category: 'Nether & End', topPattern: 'prismarine', sidePattern: 'prismarine', accentColor: '#639c97', roughness: 0.78 },
  { id: 'minecraft:prismarine_bricks', name: 'Prismarine Bricks', category: 'Nether & End', topPattern: 'prismarine_bricks', sidePattern: 'prismarine_bricks', accentColor: '#63ab9e', roughness: 0.72 },
  { id: 'minecraft:dark_prismarine', name: 'Dark Prismarine', category: 'Nether & End', topPattern: 'dark_prismarine', sidePattern: 'dark_prismarine', accentColor: '#335c4d', roughness: 0.76 },
];

export function isTopFrontVerticalId(rawId: string): boolean {
  const bracketIdx = rawId.indexOf('[');
  const baseId = bracketIdx === -1 ? rawId : rawId.slice(0, bracketIdx);
  const s = baseId.replace(/^minecraft:/, '');
  return s === 'barrel' || s === 'shulker_box' || s.endsWith('_shulker_box');
}

function isHopperId(rawId: string): boolean {
  const bracketIdx = rawId.indexOf('[');
  const baseId = bracketIdx === -1 ? rawId : rawId.slice(0, bracketIdx);
  return baseId === 'minecraft:hopper';
}

function isLeverId(rawId: string): boolean {
  const bracketIdx = rawId.indexOf('[');
  const baseId = bracketIdx === -1 ? rawId : rawId.slice(0, bracketIdx);
  return baseId === 'minecraft:lever';
}

function matchesAxisRotatableName(baseId: string): boolean {
  const s = baseId.replace(/^minecraft:/, '');
  return (
    s.endsWith('_log') ||
    s.endsWith('_wood') ||
    s.endsWith('_stem') ||
    s.endsWith('_hyphae') ||
    s === 'bamboo_block' ||
    s === 'stripped_bamboo_block' ||
    s === 'basalt' ||
    s === 'polished_basalt' ||
    s === 'deepslate' ||
    s === 'infested_deepslate' ||
    s === 'ochre_froglight' ||
    s === 'verdant_froglight' ||
    s === 'pearlescent_froglight' ||
    s === 'bone_block' ||
    s === 'quartz_pillar' ||
    s === 'purpur_pillar' ||
    s === 'hay_block' ||
    s === 'creaking_heart' ||
    s === 'chain' ||
    s === 'iron_chain' ||
    s.endsWith('copper_chain')
  );
}

function normalizeDirectionFlags(def: BlockDefinition): BlockDefinition {
  const s = def.id.replace(/^minecraft:/, '');
  const next: BlockDefinition = { ...def };

  if (def.axisRotatable || matchesAxisRotatableName(def.id)) {
    next.axisRotatable = true;
    return next;
  }

  // 6-way directional cubes (front face on +Z or lid on +Y for barrel/shulker_box)
  if (
    s === 'piston' ||
    s === 'sticky_piston' ||
    s === 'observer' ||
    s === 'dispenser' ||
    s === 'dropper' ||
    s === 'crafter' ||
    s === 'barrel' ||
    s === 'shulker_box' ||
    s.endsWith('_shulker_box') ||
    s === 'command_block' ||
    s === 'repeating_command_block' ||
    s === 'chain_command_block' ||
    s === 'jigsaw' ||
    s === 'piston_arm_collision' ||
    s === 'sticky_piston_arm_collision'
  ) {
    next.rotatable = true;
    next.verticalRotatable = true;
    return next;
  }

  // Wall + floor + ceiling mountable (rods, amethyst crystals, pointed dripstone, and ALL buttons)
  if (
    s === 'lightning_rod' ||
    s === 'end_rod' ||
    s === 'small_amethyst_bud' ||
    s === 'medium_amethyst_bud' ||
    s === 'large_amethyst_bud' ||
    s === 'amethyst_cluster' ||
    s === 'pointed_dripstone' ||
    s.endsWith('_button')
  ) {
    next.wallMountable = true;
    next.ceilingMountable = true;
    return next;
  }

  // Wall + floor mountable torches & tripwire hook
  if (
    s === 'copper_torch' ||
    s === 'unlit_redstone_torch' ||
    s === 'underwater_torch' ||
    s === 'colored_torch_rg' ||
    s === 'colored_torch_bp' ||
    s === 'wall_torch' ||
    s === 'soul_wall_torch' ||
    s === 'redstone_wall_torch' ||
    s === 'tripwire_hook' ||
    (s.endsWith('_sign') && !s.endsWith('_hanging_sign')) ||
    s.endsWith('_banner')
  ) {
    next.wallMountable = true;
    if (s === 'tripwire_hook' || s.endsWith('_sign') || s.endsWith('_banner')) {
      next.rotatable = true;
    }
    return next;
  }

  // Horizontal 4-way directional blocks (incl. cocoa, hopper, rails, workstations, shelves, statues, campfire, etc.)
  if (
    s === 'cocoa' ||
    s === 'hopper' ||
    s === 'lit_furnace' ||
    s === 'lit_blast_furnace' ||
    s === 'lit_smoker' ||
    s === 'copper_chest' ||
    s === 'stonecutter' ||
    s === 'stonecutter_block' ||
    s === 'grindstone' ||
    s === 'lectern' ||
    s === 'bell' ||
    s === 'campfire' ||
    s === 'soul_campfire' ||
    s === 'powered_repeater' ||
    s === 'powered_comparator' ||
    s.startsWith('shelf_') ||
    (s.endsWith('_shelf') && s !== 'chiseled_bookshelf') ||
    s.includes('copper_golem_statue') ||
    s === 'decorated_pot' ||
    s === 'dried_ghast' ||
    s === 'sniffer_egg' ||
    s === 'calibrated_sculk_sensor' ||
    s === 'big_dripleaf' ||
    s === 'big_dripleaf_stem' ||
    s === 'small_dripleaf' ||
    s === 'rail' ||
    s === 'golden_rail' ||
    s === 'detector_rail' ||
    s === 'activator_rail' ||
    s === 'pink_petals' ||
    s === 'wildflowers' ||
    s === 'leaf_litter' ||
    s === 'end_portal_frame' ||
    s.endsWith('_trapdoor')
  ) {
    next.rotatable = true;
  }

  return next;
}

export const BLOCK_CATALOG: BlockDefinition[] = [
  ...BASE_BLOCK_CATALOG,
  ...buildExtraBlocksCatalog(new Set(BASE_BLOCK_CATALOG.map((b) => b.id))),
].map(normalizeDirectionFlags);

export const BLOCK_MAP = new Map<string, BlockDefinition>(
  BLOCK_CATALOG.map((b) => [b.id, b]),
);

export function resolveBlockDef(baseId: string): BlockDefinition {
  const exact = BLOCK_MAP.get(baseId);
  if (exact) return exact;
  const s = baseId.replace(/^minecraft:/, '');
  let fallbackId = 'minecraft:stone';
  if (s.endsWith('_leaves') || s === 'leaves' || s === 'leaves2') fallbackId = 'minecraft:oak_leaves';
  else if (s.endsWith('_hanging_sign')) fallbackId = 'minecraft:oak_hanging_sign';
  else if (s.endsWith('_sign')) fallbackId = 'minecraft:oak_sign';
  else if (s.endsWith('_banner')) fallbackId = 'minecraft:white_banner';
  else if (s.endsWith('_bed')) fallbackId = 'minecraft:red_bed';
  else if (s.endsWith('_trapdoor')) fallbackId = 'minecraft:trapdoor';
  else if (s.endsWith('_door')) fallbackId = 'minecraft:wooden_door';
  else if (s.endsWith('_button')) fallbackId = 'minecraft:wooden_button';
  else if (s.endsWith('_pressure_plate')) fallbackId = 'minecraft:wooden_pressure_plate';
  else if (s.endsWith('_fence_gate')) fallbackId = 'minecraft:oak_fence_gate';
  else if (s.endsWith('_fence')) fallbackId = 'minecraft:oak_fence';
  else if (s.endsWith('_wall')) fallbackId = 'minecraft:cobblestone_wall';
  else if (s.endsWith('_stairs')) fallbackId = 'minecraft:oak_stairs';
  else if (s.endsWith('_slab')) fallbackId = 'minecraft:oak_slab';
  else if (s.endsWith('_planks')) fallbackId = 'minecraft:oak_planks';
  else if (s.endsWith('_log') || s.endsWith('_stem')) fallbackId = 'minecraft:oak_log';
  else if (s.endsWith('_wood') || s.endsWith('_hyphae')) fallbackId = 'minecraft:oak_wood';
  else if (s.endsWith('_carpet')) fallbackId = 'minecraft:white_carpet';
  else if (s.endsWith('_wool')) fallbackId = 'minecraft:white_wool';
  else if (s.endsWith('_concrete_powder')) fallbackId = 'minecraft:white_concrete_powder';
  else if (s.endsWith('_concrete')) fallbackId = 'minecraft:white_concrete';
  else if (s.endsWith('_glazed_terracotta')) fallbackId = 'minecraft:white_glazed_terracotta';
  else if (s.endsWith('_terracotta')) fallbackId = 'minecraft:hardened_clay';
  else if (s.endsWith('_stained_glass_pane')) fallbackId = 'minecraft:glass_pane';
  else if (s.endsWith('_stained_glass')) fallbackId = 'minecraft:glass';
  else if (s.endsWith('_shulker_box')) fallbackId = 'minecraft:shulker_box';
  else if (s.endsWith('_candle')) fallbackId = 'minecraft:candle';
  else if (s.endsWith('_sapling')) fallbackId = 'minecraft:oak_sapling';
  else if (s.includes('copper')) fallbackId = 'minecraft:copper_block';
  else if (s.includes('grass') || s.includes('fern')) fallbackId = 'minecraft:short_grass';
  return BLOCK_MAP.get(fallbackId) ?? BLOCK_CATALOG[0];
}

const FACING_CYCLE: BlockFacing[] = ['north', 'east', 'south', 'west'];

const AXIS_CYCLE: BlockAxis[] = ['y', 'x', 'z'];

export function isAxisRotatableId(rawId: string): boolean {
  const bracketIdx = rawId.indexOf('[');
  const baseId = bracketIdx === -1 ? rawId : rawId.slice(0, bracketIdx);
  const def = BLOCK_MAP.get(baseId);
  if (def?.axisRotatable) return true;
  return matchesAxisRotatableName(baseId);
}

export function getSameCellStackMax(rawId: string): number {
  const bracketIdx = rawId.indexOf('[');
  const baseId = toBedrockBlockId(bracketIdx === -1 ? rawId : rawId.slice(0, bracketIdx));
  const s = baseId.replace(/^minecraft:/, '');
  if (s === 'snow_layer') return 8;
  if (
    s === 'candle' ||
    (s.endsWith('_candle') && !s.endsWith('candle_cake')) ||
    s === 'sea_pickle' ||
    s === 'turtle_egg' ||
    s === 'pink_petals' ||
    s === 'wildflowers' ||
    s === 'leaf_litter'
  ) {
    return 4;
  }
  return 0;
}

export function getVerticalStackMax(rawId: string): number | null {
  const bracketIdx = rawId.indexOf('[');
  const baseId = toBedrockBlockId(bracketIdx === -1 ? rawId : rawId.slice(0, bracketIdx));
  const s = baseId.replace(/^minecraft:/, '');
  if (s === 'sugar_cane' || s === 'reeds' || s === 'cactus') return 3;
  if (s === 'bamboo' || s === 'bamboo_sapling') return 16;
  if (
    s === 'kelp' ||
    s === 'kelp_plant' ||
    s === 'twisting_vines' ||
    s === 'twisting_vines_plant' ||
    s === 'weeping_vines' ||
    s === 'weeping_vines_plant' ||
    s === 'cave_vines' ||
    s === 'cave_vines_plant' ||
    s === 'cave_vines_body_with_berries' ||
    s === 'cave_vines_head_with_berries'
  ) {
    return 26;
  }
  return null;
}

export function parseBlockSpec(rawId: string): BlockSpec {
  const bracketIdx = rawId.indexOf('[');
  if (bracketIdx === -1) {
    const baseId = toBedrockBlockId(rawId);
    const defaultVertical: BlockVertical = isTopFrontVerticalId(baseId)
      ? 'up'
      : isHopperId(baseId)
      ? 'down'
      : 'none';
    return { baseId, facing: 'north', wall: 'floor', half: 'bottom', vertical: defaultVertical, axis: 'y', open: false, double: false };
  }
  const baseId = toBedrockBlockId(rawId.slice(0, bracketIdx));
  const meta = rawId.slice(bracketIdx + 1, rawId.lastIndexOf(']'));
  const facingMatch = meta.match(/facing=(north|east|south|west|up|down)/);
  const wallMatch = meta.match(/wall=(floor|ceiling|north|east|south|west)/);
  const halfMatch = meta.match(/half=(bottom|top)/);
  const axisMatch = meta.match(/axis=(x|y|z)/);
  const openMatch = meta.match(/open=(true|false)/);
  const doubleMatch = meta.match(/double=(true|false)/);
  const depthMatch = meta.match(/depth=(\d+)/);
  const waterloggedMatch = meta.match(/waterlogged=(water|flowing_water)/);
  const countMatch = meta.match(/count=(\d+)/);

  const rawFacing = facingMatch ? facingMatch[1] : null;
  const vertical: BlockVertical =
    rawFacing === 'up' || rawFacing === 'down'
      ? rawFacing
      : !rawFacing && isTopFrontVerticalId(baseId)
      ? 'up'
      : !rawFacing && isHopperId(baseId)
      ? 'down'
      : 'none';
  const facing: BlockFacing =
    !rawFacing || rawFacing === 'up' || rawFacing === 'down' ? 'north' : (rawFacing as BlockFacing);
  const parsedCount = countMatch ? Math.max(1, Math.min(8, Number(countMatch[1]) || 1)) : undefined;

  return {
    baseId,
    facing,
    wall: (wallMatch ? wallMatch[1] : 'floor') as BlockWallMount,
    half: (halfMatch ? halfMatch[1] : 'bottom') as BlockHalf,
    vertical,
    axis: (axisMatch ? axisMatch[1] : 'y') as BlockAxis,
    open: openMatch ? openMatch[1] === 'true' : false,
    double: doubleMatch ? doubleMatch[1] === 'true' : false,
    depth: depthMatch ? Math.max(0, Math.min(8, Number(depthMatch[1]))) : undefined,
    waterlogged: waterloggedMatch
      ? (waterloggedMatch[1] as 'water' | 'flowing_water')
      : undefined,
    count: parsedCount && parsedCount > 1 ? parsedCount : undefined,
  };
}

export function formatBlockSpec(
  baseId: string,
  facing: BlockFacing,
  wall: BlockWallMount = 'floor',
  half: BlockHalf = 'bottom',
  vertical: BlockVertical = 'none',
  axis: BlockAxis = 'y',
  open = false,
  isDouble = false,
  depth?: number,
  waterlogged?: 'water' | 'flowing_water',
  count?: number,
): string {
  const def = BLOCK_MAP.get(baseId);
  const stackMax = getSameCellStackMax(baseId);
  const normCount =
    count !== undefined && stackMax > 0
      ? Math.max(1, Math.min(stackMax, Math.round(count)))
      : undefined;
  const applyExtras = (spec: string): string => {
    const extras: string[] = [];
    if (normCount !== undefined && normCount > 1) {
      extras.push(`count=${normCount}`);
    }
    if (waterlogged) {
      extras.push(`waterlogged=${waterlogged}`);
      if (waterlogged === 'flowing_water' && depth !== undefined && depth > 0) {
        extras.push(`depth=${Math.max(0, Math.min(8, Math.round(depth)))}`);
      }
    }
    if (extras.length === 0) return spec;
    const bIdx = spec.indexOf('[');
    if (bIdx === -1) return `${spec}[${extras.join(',')}]`;
    const inner = spec.slice(bIdx + 1, spec.lastIndexOf(']'));
    return `${spec.slice(0, bIdx)}[${inner},${extras.join(',')}]`;
  };
  if (
    (baseId === 'minecraft:flowing_water' || baseId === 'minecraft:flowing_lava') &&
    depth !== undefined &&
    depth > 0
  ) {
    return `${baseId}[depth=${Math.max(0, Math.min(8, Math.round(depth)))}]`;
  }
  if (baseId === 'minecraft:pointed_dripstone') {
    return applyExtras(wall === 'ceiling' ? `${baseId}[wall=ceiling]` : baseId);
  }
  if (baseId.endsWith('_slab') && def?.shape === 'slab' && isDouble) {
    return applyExtras(`${baseId}[double=true]`);
  }
  if (isAxisRotatableId(baseId)) {
    return applyExtras(axis !== 'y' ? `${baseId}[axis=${axis}]` : baseId);
  }
  if (isHopperId(baseId)) {
    if (vertical === 'down' || vertical === 'up') return applyExtras(baseId);
    return applyExtras(`${baseId}[facing=${facing}]`);
  }
  if (isTopFrontVerticalId(baseId)) {
    if (vertical === 'up') return applyExtras(baseId);
    if (vertical === 'down') return applyExtras(`${baseId}[facing=down]`);
    return applyExtras(`${baseId}[facing=${facing}]`);
  }
  if (isLeverId(baseId) || def?.shape === 'button') {
    const isEW = facing === 'east' || facing === 'west';
    if (wall === 'floor') {
      return applyExtras(isEW ? `${baseId}[facing=east]` : baseId);
    }
    if (wall === 'ceiling') {
      return applyExtras(isEW ? `${baseId}[wall=ceiling,facing=east]` : `${baseId}[wall=ceiling]`);
    }
    return applyExtras(`${baseId}[wall=${wall}]`);
  }
  if (def?.wallMountable && wall !== 'floor') {
    if (wall === 'ceiling' && !def.ceilingMountable) {
      return applyExtras(baseId);
    }
    return applyExtras(`${baseId}[wall=${wall}]`);
  }
  if (def?.verticalRotatable && vertical !== 'none') {
    return applyExtras(`${baseId}[facing=${vertical}]`);
  }
  if (def?.shape === 'trapdoor') {
    const parts: string[] = [];
    if (facing !== 'north' || half === 'top' || open) {
      parts.push(`facing=${facing}`);
    }
    if (half === 'top') parts.push('half=top');
    if (open) parts.push('open=true');
    return applyExtras(parts.length > 0 ? `${baseId}[${parts.join(',')}]` : baseId);
  }
  if (def?.shape === 'door') {
    const parts: string[] = [];
    if (facing !== 'north' || open) {
      parts.push(`facing=${facing}`);
    }
    if (open) parts.push('open=true');
    return applyExtras(parts.length > 0 ? `${baseId}[${parts.join(',')}]` : baseId);
  }
  if (baseId.endsWith('_slab') && def?.shape === 'slab' && half === 'top') {
    return applyExtras(`${baseId}[half=top]`);
  }
  if ((def?.shape === 'stairs' || def?.shape === 'slab') && half === 'top') {
    return applyExtras(`${baseId}[facing=${facing},half=top]`);
  }
  if (def?.rotatable && facing !== 'north') {
    return applyExtras(`${baseId}[facing=${facing}]`);
  }
  return applyExtras(baseId);
}

export function withBlockCount(rawId: string, nextCount: number): string {
  const sp = parseBlockSpec(rawId);
  return formatBlockSpec(
    sp.baseId,
    sp.facing,
    sp.wall,
    sp.half,
    sp.vertical,
    sp.axis,
    Boolean(sp.open),
    Boolean(sp.double),
    sp.depth,
    sp.waterlogged,
    nextCount,
  );
}

export function isSlabBlockId(rawId: string): boolean {
  const { baseId } = parseBlockSpec(rawId);
  return baseId.endsWith('_slab') && BLOCK_MAP.get(baseId)?.shape === 'slab';
}

export function isTrapdoorBlockId(rawId: string): boolean {
  const { baseId } = parseBlockSpec(rawId);
  return BLOCK_MAP.get(baseId)?.shape === 'trapdoor';
}

export function toggleTrapdoorOpen(rawId: string): string {
  const spec = parseBlockSpec(rawId);
  if (BLOCK_MAP.get(spec.baseId)?.shape !== 'trapdoor') return rawId;
  return formatBlockSpec(spec.baseId, spec.facing, spec.wall, spec.half, spec.vertical, spec.axis, !spec.open);
}

export function isDoorBlockId(rawId: string): boolean {
  const { baseId } = parseBlockSpec(rawId);
  return BLOCK_MAP.get(baseId)?.shape === 'door';
}

export function toggleDoorOpen(rawId: string): string {
  const spec = parseBlockSpec(rawId);
  if (BLOCK_MAP.get(spec.baseId)?.shape !== 'door') return rawId;
  return formatBlockSpec(spec.baseId, spec.facing, spec.wall, spec.half, spec.vertical, spec.axis, !spec.open);
}

/**
 * Rotates an existing placed block spec 90° clockwise around the Y axis.
 * Logs/pillars cycle axis Y -> X -> Z -> Y.
 * Wall-mountable blocks cycle floor -> N -> E -> S -> W (-> ceiling) -> floor.
 * Hoppers cycle down -> N -> E -> S -> W -> down.
 * Stairs cycle upright N->E->S->W then upside-down N->E->S->W.
 * Vertical cubes cycle N->E->S->W->UP->DOWN.
 */
export function rotateBlockSpecCW(
  rawId: string,
  blocks?: Record<string, string>,
  key?: string,
): string {
  const { baseId, facing, wall, half, vertical, axis, open, double: isDouble, depth, waterlogged, count } = parseBlockSpec(rawId);
  const def = BLOCK_MAP.get(baseId);
  if (!def) return rawId;
  if (baseId.endsWith('_slab') && def.shape === 'slab' && isDouble) return rawId;

  if (baseId === 'minecraft:pointed_dripstone') {
    const nextWall: BlockWallMount = wall === 'ceiling' ? 'floor' : 'ceiling';
    return formatBlockSpec(baseId, 'north', nextWall, 'bottom', 'none', 'y', false, false, depth, waterlogged);
  }

  if (baseId === 'minecraft:trip_wire') {
    if (axis === 'x') return `${baseId}[axis=z]`;
    if (axis === 'z') return `${baseId}[axis=x]`;
    let isCurrentlyEW = facing === 'east' || facing === 'west';
    if (blocks && key) {
      const conn = computeSingleConnectState(blocks, null, key, rawId);
      if (conn) {
        const ewOnly = (conn.e || conn.w) && !conn.n && !conn.s;
        const nsOnly = (conn.n || conn.s) && !conn.e && !conn.w;
        if (ewOnly) isCurrentlyEW = true;
        else if (nsOnly) isCurrentlyEW = false;
      }
    }
    return isCurrentlyEW ? `${baseId}[axis=z]` : `${baseId}[axis=x]`;
  }

  if (isAxisRotatableId(baseId)) {
    const nextAxis = AXIS_CYCLE[(AXIS_CYCLE.indexOf(axis) + 1) % 3];
    return formatBlockSpec(baseId, facing, wall, half, vertical, nextAxis);
  }
  if (isHopperId(baseId)) {
    if (vertical === 'down' || vertical === 'up') {
      return formatBlockSpec(baseId, 'north', wall, half, 'none', axis);
    }
    const idx = FACING_CYCLE.indexOf(facing);
    if (idx < 3) {
      return formatBlockSpec(baseId, FACING_CYCLE[idx + 1], wall, half, 'none', axis);
    }
    return formatBlockSpec(baseId, 'north', wall, half, 'down', axis);
  }
  if (isLeverId(baseId) || def.shape === 'button') {
    const isEW = facing === 'east' || facing === 'west';
    if (wall === 'floor') {
      return isEW ? `${baseId}[wall=north]` : `${baseId}[facing=east]`;
    }
    if (wall === 'ceiling') {
      return isEW ? baseId : `${baseId}[wall=ceiling,facing=east]`;
    }
    const idx = FACING_CYCLE.indexOf(wall);
    if (idx < 3) return `${baseId}[wall=${FACING_CYCLE[idx + 1]}]`;
    return `${baseId}[wall=ceiling]`;
  }
  if (baseId === 'minecraft:tripwire_hook') {
    if (wall === 'floor' || wall === 'ceiling') {
      const idx = FACING_CYCLE.indexOf(facing);
      if (idx < 3) return `${baseId}[facing=${FACING_CYCLE[idx + 1]}]`;
      return `${baseId}[wall=north]`;
    }
    const idx = FACING_CYCLE.indexOf(wall);
    if (idx < 3) return `${baseId}[wall=${FACING_CYCLE[idx + 1]}]`;
    return baseId;
  }
  if (def.wallMountable) {
    if (wall === 'floor') return `${baseId}[wall=north]`;
    if (wall === 'ceiling') return baseId;
    const idx = FACING_CYCLE.indexOf(wall);
    if (idx < 3) return `${baseId}[wall=${FACING_CYCLE[idx + 1]}]`;
    return def.ceilingMountable ? `${baseId}[wall=ceiling]` : baseId;
  }
  if (def.shape === 'stairs' || def.shape === 'trapdoor') {
    const idx = FACING_CYCLE.indexOf(facing);
    if (idx < 3) {
      return formatBlockSpec(baseId, FACING_CYCLE[idx + 1], wall, half, vertical, axis, open);
    }
    return formatBlockSpec(baseId, 'north', wall, half === 'bottom' ? 'top' : 'bottom', vertical, axis, open);
  }
  if (def.verticalRotatable) {
    if (vertical === 'up') return formatBlockSpec(baseId, 'north', wall, 'bottom', 'down');
    if (vertical === 'down') return formatBlockSpec(baseId, 'north', wall, 'bottom', 'none');
    const idx = FACING_CYCLE.indexOf(facing);
    if (idx < 3) return formatBlockSpec(baseId, FACING_CYCLE[idx + 1], wall, 'bottom', 'none');
    return formatBlockSpec(baseId, 'north', wall, 'bottom', 'up');
  }
  if (def.shape === 'slab' && !def.rotatable) {
    return formatBlockSpec(baseId, facing, wall, half === 'bottom' ? 'top' : 'bottom');
  }
  if (def.rotatable) {
    const nextFacing = FACING_CYCLE[(FACING_CYCLE.indexOf(facing) + 1) % 4];
    return formatBlockSpec(
      baseId,
      nextFacing,
      wall,
      half,
      vertical,
      axis,
      def.shape === 'door' ? open : false,
      false,
      depth,
      waterlogged,
      count,
    );
  }
  return rawId;
}

/**
 * Rotates a block state 90° clockwise purely around the vertical Y axis.
 * Keeps vertical pillars upright, preserves stair/slab/trapdoor half, keeps
 * floor/ceiling mounts attached, and keeps wall-mounted blocks on walls —
 * ideal for rotating an entire copied structure before pasting.
 */
export function rotateBlockSpecHorizontalCW(rawId: string): string {
  const { baseId, facing, wall, half, vertical, axis, open, depth, waterlogged, count } = parseBlockSpec(rawId);
  const def = BLOCK_MAP.get(baseId);
  if (!def) return rawId;

  if (baseId === 'minecraft:pointed_dripstone') {
    return rawId;
  }

  if (baseId === 'minecraft:trip_wire') {
    if (axis === 'x') return `${baseId}[axis=z]`;
    if (axis === 'z') return `${baseId}[axis=x]`;
    return rawId;
  }

  if (isAxisRotatableId(baseId)) {
    if (axis === 'x') return formatBlockSpec(baseId, facing, wall, half, vertical, 'z');
    if (axis === 'z') return formatBlockSpec(baseId, facing, wall, half, vertical, 'x');
    return rawId;
  }

  const nextFacing = FACING_CYCLE[(FACING_CYCLE.indexOf(facing) + 1) % 4];

  if (isHopperId(baseId)) {
    if (vertical === 'down' || vertical === 'up') return rawId;
    return formatBlockSpec(baseId, nextFacing, wall, half, 'none', axis);
  }

  if (isLeverId(baseId) || def.shape === 'button') {
    const isEW = facing === 'east' || facing === 'west';
    if (wall === 'floor') return isEW ? baseId : `${baseId}[facing=east]`;
    if (wall === 'ceiling') return isEW ? `${baseId}[wall=ceiling]` : `${baseId}[wall=ceiling,facing=east]`;
    const nextWall = FACING_CYCLE[(FACING_CYCLE.indexOf(wall) + 1) % 4];
    return `${baseId}[wall=${nextWall}]`;
  }

  if (baseId === 'minecraft:tripwire_hook') {
    if (wall === 'floor' || wall === 'ceiling') {
      return nextFacing === 'north' ? baseId : `${baseId}[facing=${nextFacing}]`;
    }
    const nextWall = FACING_CYCLE[(FACING_CYCLE.indexOf(wall) + 1) % 4];
    return `${baseId}[wall=${nextWall}]`;
  }

  if (def.wallMountable) {
    if (wall === 'floor' || wall === 'ceiling') return rawId;
    const nextWall = FACING_CYCLE[(FACING_CYCLE.indexOf(wall) + 1) % 4];
    return `${baseId}[wall=${nextWall}]`;
  }

  if (def.shape === 'stairs' || def.shape === 'trapdoor') {
    return formatBlockSpec(baseId, nextFacing, wall, half, vertical, axis, open);
  }

  if (def.verticalRotatable) {
    if (vertical === 'up' || vertical === 'down') return rawId;
    return formatBlockSpec(baseId, nextFacing, wall, half, 'none', axis);
  }

  if (def.rotatable) {
    return formatBlockSpec(
      baseId,
      nextFacing,
      wall,
      half,
      vertical,
      axis,
      def.shape === 'door' ? open : false,
      false,
      depth,
      waterlogged,
      count,
    );
  }

  return rawId;
}

export function facingToRotationY(facing: BlockFacing): number {
  switch (facing) {
    case 'east':
      return -Math.PI / 2;
    case 'south':
      return Math.PI;
    case 'west':
      return Math.PI / 2;
    default:
      return 0;
  }
}

export type ChestConnect = 'none' | 'posX' | 'negX';

/**
 * Offset from a bed's foot cell to its head (pillow) cell in world XZ coordinates.
 * Matches Minecraft's placement where the pillow end extends forward in the facing direction.
 */
export function facingToBedOffset(facing: BlockFacing): [number, number] {
  switch (facing) {
    case 'east':
      return [1, 0];
    case 'south':
      return [0, 1];
    case 'west':
      return [-1, 0];
    default:
      return [0, -1];
  }
}

/**
 * World XZ offset corresponding to local +X on a block rotated by facingToRotationY(facing).
 */
export function chestLocalPosXOffset(facing: BlockFacing): [number, number] {
  switch (facing) {
    case 'east':
      return [0, 1];
    case 'south':
      return [-1, 0];
    case 'west':
      return [0, -1];
    default:
      return [1, 0];
  }
}

export function isBedBlockId(rawId: string): boolean {
  const { baseId } = parseBlockSpec(rawId);
  return BLOCK_MAP.get(baseId)?.shape === 'bed';
}

export function isChestBlockId(rawId: string): boolean {
  const { baseId } = parseBlockSpec(rawId);
  return BLOCK_MAP.get(baseId)?.shape === 'chest';
}

/**
 * Deterministically pairs adjacent chests that share the exact same facing along their
 * local left/right axis into Minecraft double (large) chests.
 */
export interface ChestGroupInfo {
  canonicalKey: string;
  partnerKey: string | null;
  isDouble: boolean;
  slots: 27 | 54;
  chestKind: 'normal' | 'trapped' | 'copper' | 'ender';
  chestTitle: string;
}

export function getChestPartnerMap(blocks: Record<string, string>): Map<string, ChestConnect> {
  const result = new Map<string, ChestConnect>();
  const chests: Array<{ key: string; baseId: string; x: number; y: number; z: number; facing: BlockFacing }> = [];

  for (const [key, rawId] of Object.entries(blocks)) {
    const spec = parseBlockSpec(rawId);
    if (BLOCK_MAP.get(spec.baseId)?.shape !== 'chest') continue;
    if (spec.baseId === 'minecraft:ender_chest') continue;
    const [x, y, z] = key.split(',').map(Number);
    chests.push({ key, baseId: spec.baseId, x: x || 0, y: y || 0, z: z || 0, facing: spec.facing });
  }

  chests.sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  const byKey = new Map(chests.map((c) => [c.key, c]));

  for (const c of chests) {
    if (result.has(c.key)) continue;
    const [px, pz] = chestLocalPosXOffset(c.facing);
    const posKey = `${c.x + px},${c.y},${c.z + pz}`;
    const posPartner = byKey.get(posKey);
    if (posPartner && posPartner.baseId === c.baseId && posPartner.facing === c.facing && !result.has(posKey)) {
      result.set(c.key, 'posX');
      result.set(posKey, 'negX');
      continue;
    }
    const negKey = `${c.x - px},${c.y},${c.z - pz}`;
    const negPartner = byKey.get(negKey);
    if (negPartner && negPartner.baseId === c.baseId && negPartner.facing === c.facing && !result.has(negKey)) {
      result.set(c.key, 'negX');
      result.set(negKey, 'posX');
    }
  }

  return result;
}

export function getChestGroupInfo(blocks: Record<string, string>, key: string): ChestGroupInfo | null {
  const rawId = blocks[key];
  if (!rawId) return null;
  const spec = parseBlockSpec(rawId);
  if (BLOCK_MAP.get(spec.baseId)?.shape !== 'chest') return null;

  const shortId = spec.baseId.replace(/^minecraft:/, '');
  const chestKind: ChestGroupInfo['chestKind'] =
    shortId === 'ender_chest'
      ? 'ender'
      : shortId === 'copper_chest'
      ? 'copper'
      : shortId === 'trapped_chest'
      ? 'trapped'
      : 'normal';

  const baseTitle =
    chestKind === 'ender'
      ? 'Ender Chest'
      : chestKind === 'copper'
      ? 'Copper Chest'
      : chestKind === 'trapped'
      ? 'Trapped Chest'
      : 'Chest';

  if (chestKind === 'ender') {
    return {
      canonicalKey: key,
      partnerKey: null,
      isDouble: false,
      slots: 27,
      chestKind,
      chestTitle: baseTitle,
    };
  }

  const partnerMap = getChestPartnerMap(blocks);
  const conn = partnerMap.get(key) ?? 'none';
  if (conn === 'none') {
    return {
      canonicalKey: key,
      partnerKey: null,
      isDouble: false,
      slots: 27,
      chestKind,
      chestTitle: baseTitle,
    };
  }

  const [x, y, z] = key.split(',').map(Number);
  const [px, pz] = chestLocalPosXOffset(spec.facing);
  const dir = conn === 'posX' ? 1 : -1;
  const partnerKey = `${(x || 0) + dir * px},${y || 0},${(z || 0) + dir * pz}`;
  const canonicalKey = conn === 'posX' ? key : partnerKey;

  return {
    canonicalKey,
    partnerKey,
    isDouble: true,
    slots: 54,
    chestKind,
    chestTitle: `Large ${baseTitle}`,
  };
}

export type StairShape = 'straight' | 'inner_left' | 'inner_right' | 'outer_left' | 'outer_right';

export type RailShape =
  | 'north_south'
  | 'east_west'
  | 'ascending_north'
  | 'ascending_south'
  | 'ascending_east'
  | 'ascending_west'
  | 'south_east'
  | 'south_west'
  | 'north_west'
  | 'north_east';

export interface ConnectState {
  chest: ChestConnect;
  stair: StairShape;
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
  wallPost: boolean;
  upN?: boolean;
  upE?: boolean;
  upS?: boolean;
  upW?: boolean;
  railShape?: RailShape;
  hookAttached?: boolean;
  plantUp?: boolean;
  plantDown?: boolean;
  plantDistFromTop?: number;
  plantTotal?: number;
  columnFacing?: BlockFacing;
  liquidUp?: boolean;
  liquidDown?: boolean;
  /** Sloped corner heights [hNW, hNE, hSE, hSW] in 0..1 */
  liquidHeights?: [number, number, number, number];
  liquidSideLow?: {
    n: [number, number] | null; // [lowNW, lowNE] or null when neighbor is different block
    e: [number, number] | null; // [lowNE, lowSE]
    s: [number, number] | null; // [lowSW, lowSE]
    w: [number, number] | null; // [lowNW, lowSW]
  };
  liquidDepth?: number;
  dripThickness?: 'tip' | 'frustum' | 'middle' | 'base' | 'merge';
  dripHanging?: boolean;
  key: string;
}

export const DEFAULT_CONNECT: ConnectState = {
  chest: 'none',
  stair: 'straight',
  n: false,
  e: false,
  s: false,
  w: false,
  wallPost: true,
  upN: false,
  upE: false,
  upS: false,
  upW: false,
  key: 'none|straight|0000|1',
};

function dirVec(facing: BlockFacing): [number, number] {
  switch (facing) {
    case 'east':
      return [1, 0];
    case 'south':
      return [0, 1];
    case 'west':
      return [-1, 0];
    default:
      return [0, -1];
  }
}

function oppositeFacing(f: BlockFacing): BlockFacing {
  switch (f) {
    case 'east':
      return 'west';
    case 'south':
      return 'north';
    case 'west':
      return 'east';
    default:
      return 'south';
  }
}

function ccwFacing(f: BlockFacing): BlockFacing {
  switch (f) {
    case 'east':
      return 'north';
    case 'south':
      return 'east';
    case 'west':
      return 'south';
    default:
      return 'west';
  }
}

function isStairAxisPerpendicular(a: BlockFacing, b: BlockFacing): boolean {
  const aEW = a === 'east' || a === 'west';
  const bEW = b === 'east' || b === 'west';
  return aEW !== bEW;
}

function isOpaqueSolidForConnect(rawId: string | undefined): boolean {
  if (!rawId) return false;
  const spec = parseBlockSpec(rawId);
  const def = BLOCK_MAP.get(spec.baseId);
  if (!def) return false;
  if ((def.shape ?? 'cube') !== 'cube') return false;
  if (def.transparent) return false;
  const id = def.id;
  if (
    id.endsWith('_leaves') ||
    id.endsWith('_grate') ||
    id.includes('spawner') ||
    id === 'minecraft:scaffolding' ||
    id === 'minecraft:mangrove_roots' ||
    id === 'minecraft:barrier' ||
    id === 'minecraft:light_block'
  ) {
    return false;
  }
  return true;
}

function computeStairShape(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
  facing: BlockFacing,
  half: BlockHalf,
): StairShape {
  const canTakeShape = (dir: BlockFacing): boolean => {
    const [dx, dz] = dirVec(dir);
    const raw = blocks[`${x + dx},${y},${z + dz}`];
    if (!raw) return true;
    const sp = parseBlockSpec(raw);
    if (BLOCK_MAP.get(sp.baseId)?.shape !== 'stairs') return true;
    return sp.facing !== facing || sp.half !== half;
  };

  // Back neighbor (in facing direction) -> outer corners
  const [bx, bz] = dirVec(facing);
  const backRaw = blocks[`${x + bx},${y},${z + bz}`];
  if (backRaw) {
    const backSp = parseBlockSpec(backRaw);
    if (
      BLOCK_MAP.get(backSp.baseId)?.shape === 'stairs' &&
      backSp.half === half &&
      isStairAxisPerpendicular(facing, backSp.facing) &&
      canTakeShape(oppositeFacing(backSp.facing))
    ) {
      return backSp.facing === ccwFacing(facing) ? 'outer_left' : 'outer_right';
    }
  }

  // Front neighbor (opposite facing direction) -> inner corners
  const frontRaw = blocks[`${x - bx},${y},${z - bz}`];
  if (frontRaw) {
    const frontSp = parseBlockSpec(frontRaw);
    if (
      BLOCK_MAP.get(frontSp.baseId)?.shape === 'stairs' &&
      frontSp.half === half &&
      isStairAxisPerpendicular(facing, frontSp.facing) &&
      canTakeShape(frontSp.facing)
    ) {
      return frontSp.facing === ccwFacing(facing) ? 'inner_left' : 'inner_right';
    }
  }

  return 'straight';
}

function canFenceConnectTo(
  rawNeighbor: string | undefined,
  sideDir: BlockFacing,
  selfShape: 'fence' | 'wall' | 'pane',
): boolean {
  if (!rawNeighbor) return false;
  if (isOpaqueSolidForConnect(rawNeighbor)) return true;
  const sp = parseBlockSpec(rawNeighbor);
  const nShape = BLOCK_MAP.get(sp.baseId)?.shape ?? 'cube';
  if (selfShape === 'fence') {
    if (nShape === 'fence' || nShape === 'wall') return true;
    if (nShape === 'fence_gate') return isStairAxisPerpendicular(sideDir, sp.facing);
    return false;
  }
  if (selfShape === 'wall') {
    if (nShape === 'wall' || nShape === 'fence' || nShape === 'pane') return true;
    if (nShape === 'fence_gate') return isStairAxisPerpendicular(sideDir, sp.facing);
    return false;
  }
  // pane / iron bars / copper bars
  return (
    nShape === 'pane' ||
    nShape === 'wall' ||
    nShape === 'fence' ||
    (nShape === 'cube' && sp.baseId.includes('glass'))
  );
}

const REDSTONE_CONNECT_IDS = new Set<string>([
  'minecraft:redstone_wire',
  'minecraft:redstone_torch',
  'minecraft:redstone_block',
  'minecraft:lever',
  'minecraft:target',
  'minecraft:piston',
  'minecraft:sticky_piston',
  'minecraft:redstone_lamp',
  'minecraft:noteblock',
  'minecraft:note_block',
  'minecraft:dropper',
  'minecraft:dispenser',
  'minecraft:hopper',
  'minecraft:daylight_detector',
  'minecraft:daylight_detector_inverted',
  'minecraft:sculk_sensor',
  'minecraft:calibrated_sculk_sensor',
  'minecraft:tripwire_hook',
  'minecraft:trapped_chest',
  'minecraft:tnt',
  'minecraft:crafter',
  'minecraft:lightning_rod',
  'minecraft:lectern',
]);

function canRedstoneConnectTo(
  rawNeighbor: string | undefined,
  dirFromWire: BlockFacing,
): boolean {
  if (!rawNeighbor) return false;
  const sp = parseBlockSpec(rawNeighbor);
  const def = BLOCK_MAP.get(sp.baseId);
  const nShape = def?.shape ?? 'cube';
  if (nShape === 'repeater') {
    // Repeaters only connect to redstone dust along their front/back axis matching facing rotation
    return !isStairAxisPerpendicular(sp.facing, dirFromWire);
  }
  if (nShape === 'comparator') {
    // Comparators accept dust connections on front, back, and both side inputs
    return true;
  }
  if (sp.baseId === 'minecraft:observer') {
    // Observers output redstone signal from their back face (opposite front facing)
    return sp.vertical === 'none' && dirFromWire === sp.facing;
  }
  if (nShape === 'button' || nShape === 'pressure_plate') return true;
  return REDSTONE_CONNECT_IDS.has(sp.baseId);
}

export function computeSingleConnectState(
  blocks: Record<string, string>,
  chestMap: Map<string, ChestConnect> | null,
  key: string,
  rawId: string,
): ConnectState | null {
  const sp = parseBlockSpec(rawId);
  const shape = BLOCK_MAP.get(sp.baseId)?.shape ?? 'cube';
  if (shape === 'chest') {
    const chest = chestMap?.get(key) ?? 'none';
    return {
      ...DEFAULT_CONNECT,
      chest,
      key: `${chest}|straight|0000|1`,
    };
  }

  if (shape === 'stairs') {
    const [x, y, z] = key.split(',').map(Number);
    const stair = computeStairShape(blocks, x || 0, y || 0, z || 0, sp.facing, sp.half);
    return {
      ...DEFAULT_CONNECT,
      stair,
      key: `none|${stair}|0000|1`,
    };
  }

  if (shape === 'fence' || shape === 'wall' || shape === 'pane') {
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    const n = canFenceConnectTo(blocks[`${ix},${iy},${iz - 1}`], 'north', shape);
    const e = canFenceConnectTo(blocks[`${ix + 1},${iy},${iz}`], 'east', shape);
    const s = canFenceConnectTo(blocks[`${ix},${iy},${iz + 1}`], 'south', shape);
    const w = canFenceConnectTo(blocks[`${ix - 1},${iy},${iz}`], 'west', shape);
    const straightNS = n && s && !e && !w;
    const straightEW = e && w && !n && !s;
    const hasAbove = Boolean(blocks[`${ix},${iy + 1},${iz}`]);
    const wallPost = shape === 'wall' ? hasAbove || (!straightNS && !straightEW) : true;
    return {
      chest: 'none',
      stair: 'straight',
      n,
      e,
      s,
      w,
      wallPost,
      key: `none|straight|${n ? 1 : 0}${e ? 1 : 0}${s ? 1 : 0}${w ? 1 : 0}|${wallPost ? 1 : 0}`,
    };
  }

  if (sp.baseId === 'minecraft:redstone_wire') {
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    const selfAboveSolid = isOpaqueSolidForConnect(blocks[`${ix},${iy + 1},${iz}`]);

    const checkSide = (dx: number, dz: number, dir: BlockFacing): { side: boolean; up: boolean } => {
      const sameRaw = blocks[`${ix + dx},${iy},${iz + dz}`];
      if (canRedstoneConnectTo(sameRaw, dir)) {
        return { side: true, up: false };
      }
      const sameSolid = isOpaqueSolidForConnect(sameRaw);
      if (sameSolid) {
        const upRaw = blocks[`${ix + dx},${iy + 1},${iz + dz}`];
        if (!selfAboveSolid && upRaw && parseBlockSpec(upRaw).baseId === 'minecraft:redstone_wire') {
          return { side: true, up: true };
        }
        return { side: false, up: false };
      }
      const downRaw = blocks[`${ix + dx},${iy - 1},${iz + dz}`];
      if (downRaw && parseBlockSpec(downRaw).baseId === 'minecraft:redstone_wire') {
        return { side: true, up: false };
      }
      return { side: false, up: false };
    };

    const north = checkSide(0, -1, 'north');
    const east = checkSide(1, 0, 'east');
    const south = checkSide(0, 1, 'south');
    const west = checkSide(-1, 0, 'west');

    const n = north.side;
    const e = east.side;
    const s = south.side;
    const w = west.side;
    const upN = north.up;
    const upE = east.up;
    const upS = south.up;
    const upW = west.up;

    return {
      chest: 'none',
      stair: 'straight',
      n,
      e,
      s,
      w,
      wallPost: false,
      upN,
      upE,
      upS,
      upW,
      key: `none|straight|${n ? 1 : 0}${e ? 1 : 0}${s ? 1 : 0}${w ? 1 : 0}|u${upN ? 1 : 0}${upE ? 1 : 0}${upS ? 1 : 0}${upW ? 1 : 0}`,
    };
  }

  if (sp.baseId === 'minecraft:trip_wire') {
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    const canTripConnect = (dx: number, dz: number, expectedHookWall: BlockWallMount): boolean => {
      const raw = blocks[`${ix + dx},${iy},${iz + dz}`];
      if (!raw) return false;
      const nsp = parseBlockSpec(raw);
      if (nsp.baseId === 'minecraft:trip_wire') {
        if (dx === 0 && nsp.axis === 'x') return false;
        if (dz === 0 && nsp.axis === 'z') return false;
        return true;
      }
      if (nsp.baseId === 'minecraft:tripwire_hook') {
        if (nsp.wall === 'floor' || nsp.wall === 'ceiling') {
          return nsp.facing === expectedHookWall;
        }
        return nsp.wall === expectedHookWall;
      }
      return false;
    };
    const n = sp.axis !== 'x' && canTripConnect(0, -1, 'south');
    const e = sp.axis !== 'z' && canTripConnect(1, 0, 'west');
    const s = sp.axis !== 'x' && canTripConnect(0, 1, 'north');
    const w = sp.axis !== 'z' && canTripConnect(-1, 0, 'east');
    return {
      ...DEFAULT_CONNECT,
      n,
      e,
      s,
      w,
      wallPost: false,
      key: `trip|${sp.axis}|${n ? 1 : 0}${e ? 1 : 0}${s ? 1 : 0}${w ? 1 : 0}`,
    };
  }

  if (sp.baseId === 'minecraft:tripwire_hook') {
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    let dx = 0;
    let dz = -1;
    if (sp.wall === 'south') { dx = 0; dz = 1; }
    else if (sp.wall === 'east') { dx = 1; dz = 0; }
    else if (sp.wall === 'west') { dx = -1; dz = 0; }
    else if (sp.wall === 'floor' || sp.wall === 'ceiling') {
      [dx, dz] = dirVec(sp.facing);
    }
    const frontRaw = blocks[`${ix + dx},${iy},${iz + dz}`];
    let hookAttached = false;
    if (frontRaw) {
      const fsp = parseBlockSpec(frontRaw);
      if (fsp.baseId === 'minecraft:trip_wire') {
        hookAttached = fsp.axis === 'y' || (dx !== 0 ? fsp.axis === 'x' : fsp.axis === 'z');
      }
    }
    return {
      ...DEFAULT_CONNECT,
      hookAttached,
      wallPost: false,
      key: `hook|${hookAttached ? 1 : 0}`,
    };
  }

  if (shape === 'rail') {
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    const selfAboveSolid = isOpaqueSolidForConnect(blocks[`${ix},${iy + 1},${iz}`]);
    const isRailAt = (rx: number, ry: number, rz: number): boolean => {
      const raw = blocks[`${rx},${ry},${rz}`];
      if (!raw) return false;
      return BLOCK_MAP.get(parseBlockSpec(raw).baseId)?.shape === 'rail';
    };
    const checkRailSide = (dx: number, dz: number): { conn: boolean; up: boolean } => {
      if (isRailAt(ix + dx, iy, iz + dz)) return { conn: true, up: false };
      const sideSolid = isOpaqueSolidForConnect(blocks[`${ix + dx},${iy},${iz + dz}`]);
      if (sideSolid) {
        if (!selfAboveSolid && isRailAt(ix + dx, iy + 1, iz + dz)) {
          return { conn: true, up: true };
        }
        return { conn: false, up: false };
      }
      if (isRailAt(ix + dx, iy - 1, iz + dz)) return { conn: true, up: false };
      return { conn: false, up: false };
    };
    const rN = checkRailSide(0, -1);
    const rE = checkRailSide(1, 0);
    const rS = checkRailSide(0, 1);
    const rW = checkRailSide(-1, 0);
    const canCurve = sp.baseId === 'minecraft:rail';

    let railShape: RailShape;
    if (rN.up) railShape = 'ascending_north';
    else if (rS.up) railShape = 'ascending_south';
    else if (rE.up) railShape = 'ascending_east';
    else if (rW.up) railShape = 'ascending_west';
    else if (canCurve && rS.conn && rE.conn && !rN.conn && !rW.conn) railShape = 'south_east';
    else if (canCurve && rS.conn && rW.conn && !rN.conn && !rE.conn) railShape = 'south_west';
    else if (canCurve && rN.conn && rW.conn && !rS.conn && !rE.conn) railShape = 'north_west';
    else if (canCurve && rN.conn && rE.conn && !rS.conn && !rW.conn) railShape = 'north_east';
    else if (canCurve && rS.conn && rE.conn) railShape = 'south_east';
    else if (canCurve && rS.conn && rW.conn) railShape = 'south_west';
    else if (canCurve && rN.conn && rW.conn) railShape = 'north_west';
    else if (canCurve && rN.conn && rE.conn) railShape = 'north_east';
    else if ((rE.conn || rW.conn) && !(rN.conn || rS.conn)) railShape = 'east_west';
    else if (rN.conn || rS.conn) railShape = 'north_south';
    else railShape = sp.facing === 'east' || sp.facing === 'west' ? 'east_west' : 'north_south';

    return {
      ...DEFAULT_CONNECT,
      n: rN.conn,
      e: rE.conn,
      s: rS.conn,
      w: rW.conn,
      upN: rN.up,
      upE: rE.up,
      upS: rS.up,
      upW: rW.up,
      railShape,
      wallPost: false,
      key: `rail|${railShape}`,
    };
  }

  if (sp.baseId === 'minecraft:vine' && sp.wall === 'floor') {
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    const n = isOpaqueSolidForConnect(blocks[`${ix},${iy},${iz - 1}`]);
    const e = isOpaqueSolidForConnect(blocks[`${ix + 1},${iy},${iz}`]);
    const s = isOpaqueSolidForConnect(blocks[`${ix},${iy},${iz + 1}`]);
    const w = isOpaqueSolidForConnect(blocks[`${ix - 1},${iy},${iz}`]);
    return {
      ...DEFAULT_CONNECT,
      n,
      e,
      s,
      w,
      wallPost: false,
      key: `vine|${n ? 1 : 0}${e ? 1 : 0}${s ? 1 : 0}${w ? 1 : 0}`,
    };
  }

  const computeLiquidConnect = (
    ix: number,
    iy: number,
    iz: number,
    family: 'water' | 'lava',
    liquidTag: string,
  ): ConnectState => {
    const sameFamilyAt = (nx: number, ny: number, nz: number): boolean => {
      const nRaw = blocks[`${nx},${ny},${nz}`];
      if (!nRaw) return false;
      const nsp = parseBlockSpec(nRaw);
      const ns = nsp.baseId.replace(/^minecraft:/, '');
      if (family === 'lava') {
        return ns === 'lava' || ns === 'flowing_lava';
      }
      return ns === 'water' || ns === 'flowing_water' || Boolean(nsp.waterlogged);
    };
    const isStillAt = (nx: number, ny: number, nz: number): boolean => {
      const nRaw = blocks[`${nx},${ny},${nz}`];
      if (!nRaw) return false;
      const nsp = parseBlockSpec(nRaw);
      const ns = nsp.baseId.replace(/^minecraft:/, '');
      if (family === 'lava') return ns === 'lava';
      return ns === 'water' || nsp.waterlogged === 'water';
    };
    const sameFlowingAt = (nx: number, ny: number, nz: number): boolean => {
      const nRaw = blocks[`${nx},${ny},${nz}`];
      if (!nRaw) return false;
      const nsp = parseBlockSpec(nRaw);
      const ns = nsp.baseId.replace(/^minecraft:/, '');
      if (family === 'lava') return ns === 'flowing_lava';
      return ns === 'flowing_water' || nsp.waterlogged === 'flowing_water';
    };
    const depthAt = (nx: number, ny: number, nz: number): number => {
      const nRaw = blocks[`${nx},${ny},${nz}`];
      if (!nRaw) return 0;
      const nsp = parseBlockSpec(nRaw);
      const ns = nsp.baseId.replace(/^minecraft:/, '');
      if (ns === 'water' || ns === 'lava' || nsp.waterlogged === 'water') return 0;
      return Math.max(0, Math.min(8, Math.round(nsp.depth ?? 0)));
    };
    const heightForDepth = (d: number): number => {
      if (d >= 8) return 1.0;
      if (d <= 0) return 14 / 16;
      const table = [14 / 16, 12 / 16, 10 / 16, 8.5 / 16, 7 / 16, 5.5 / 16, 4 / 16, 2 / 16];
      return table[Math.min(7, d)];
    };
    const isAirCell = (nx: number, ny: number, nz: number): boolean => {
      const r = blocks[`${nx},${ny},${nz}`];
      if (!r) return true;
      const rs = parseBlockSpec(r).baseId.replace(/^minecraft:/, '');
      return rs === 'air' || rs === 'cave_air' || rs === 'void_air' || rs === 'structure_void';
    };

    const computeCornerHeightsAt = (cx: number, cy: number, cz: number): [number, number, number, number] => {
      // Still water & still lava stay exact full 1x1x1 blocks (never sloped, never sunken/floating)
      if (isStillAt(cx, cy, cz)) {
        return [1, 1, 1, 1];
      }
      const d = depthAt(cx, cy, cz);
      if (sameFamilyAt(cx, cy + 1, cz) || d >= 8) {
        return [1, 1, 1, 1];
      }
      if (d === 0) {
        // Keep flowing source flat 14/16 unless a corner touches liquid directly above
        const cs = (ox: number, oz: number) =>
          sameFlowingAt(cx + ox, cy + 1, cz) ||
          sameFlowingAt(cx, cy + 1, cz + oz) ||
          sameFlowingAt(cx + ox, cy + 1, cz + oz)
            ? 1.0
            : 14 / 16;
        return [cs(-1, -1), cs(1, -1), cs(1, 1), cs(-1, 1)];
      }
      const cornerH = (ox: number, oz: number): number => {
        const quads: Array<[number, number]> = [
          [cx, cz],
          [cx + ox, cz],
          [cx, cz + oz],
          [cx + ox, cz + oz],
        ];
        let sum = 0;
        let wt = 0;
        for (const [qx, qz] of quads) {
          if (sameFlowingAt(qx, cy + 1, qz)) return 1.0;
          if (isStillAt(qx, cy, qz)) {
            // Hug adjacent still block seamlessly at full height
            sum += 1.0 * 10;
            wt += 10;
          } else if (sameFlowingAt(qx, cy, qz)) {
            const qd = depthAt(qx, cy, qz);
            const qh = heightForDepth(qd);
            const wgt = qd === 0 ? 10 : 1;
            sum += qh * wgt;
            wt += wgt;
          } else if (isAirCell(qx, cy, qz)) {
            wt += 1;
          }
        }
        return wt === 0 ? heightForDepth(d) : Math.max(2 / 16, Math.min(1, sum / wt));
      };
      return [cornerH(-1, -1), cornerH(1, -1), cornerH(1, 1), cornerH(-1, 1)];
    };

    const myDepth = depthAt(ix, iy, iz);
    const liquidHeights = computeCornerHeightsAt(ix, iy, iz);
    const [hNW, hNE, hSE, hSW] = liquidHeights;
    const liquidUp = sameFamilyAt(ix, iy + 1, iz);
    const liquidDown = sameFamilyAt(ix, iy - 1, iz);

    // Compute neighbor shared-edge heights so any step between higher & lower water
    // draws an exact connecting side strip (never leaving a floating top layer!)
    const eps = 0.002;
    let nLow: [number, number] | null = null;
    let n = false;
    if (sameFamilyAt(ix, iy, iz - 1)) {
      const [, , nSE, nSW] = computeCornerHeightsAt(ix, iy, iz - 1);
      nLow = [nSW, nSE];
      n = hNW <= nSW + eps && hNE <= nSE + eps;
    }
    let eLow: [number, number] | null = null;
    let e = false;
    if (sameFamilyAt(ix + 1, iy, iz)) {
      const [eNW, , , eSW] = computeCornerHeightsAt(ix + 1, iy, iz);
      eLow = [eNW, eSW];
      e = hNE <= eNW + eps && hSE <= eSW + eps;
    }
    let sLow: [number, number] | null = null;
    let s = false;
    if (sameFamilyAt(ix, iy, iz + 1)) {
      const [sNW, sNE] = computeCornerHeightsAt(ix, iy, iz + 1);
      sLow = [sNW, sNE];
      s = hSW <= sNW + eps && hSE <= sNE + eps;
    }
    let wLow: [number, number] | null = null;
    let w = false;
    if (sameFamilyAt(ix - 1, iy, iz)) {
      const [, wNE, wSE] = computeCornerHeightsAt(ix - 1, iy, iz);
      wLow = [wNE, wSE];
      w = hNW <= wNE + eps && hSW <= wSE + eps;
    }

    const hKey = liquidHeights.map((h) => Math.round(h * 16)).join(',');
    const edgeKey = [nLow, eLow, sLow, wLow]
      .map((pair) => (pair ? `${Math.round(pair[0] * 16)}.${Math.round(pair[1] * 16)}` : '-'))
      .join('|');
    return {
      ...DEFAULT_CONNECT,
      n,
      e,
      s,
      w,
      liquidUp,
      liquidDown,
      liquidHeights,
      liquidSideLow: { n: nLow, e: eLow, s: sLow, w: wLow },
      liquidDepth: myDepth,
      wallPost: false,
      key: `liquid|${liquidTag}|${myDepth}|${hKey}|${edgeKey}|${n ? 1 : 0}${e ? 1 : 0}${s ? 1 : 0}${w ? 1 : 0}${liquidUp ? 1 : 0}${liquidDown ? 1 : 0}`,
    };
  };

  const stackGroup = getStackablePlantGroup(sp.baseId);
  if (stackGroup) {
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    const sameGroupAt = (ny: number) => {
      const nRaw = blocks[`${ix},${ny},${iz}`];
      if (!nRaw) return false;
      return getStackablePlantGroup(parseBlockSpec(nRaw).baseId) === stackGroup;
    };
    const plantUp = sameGroupAt(iy + 1);
    const plantDown = sameGroupAt(iy - 1);
    let distFromTop = 0;
    let total = 1;
    if (stackGroup === 'bamboo') {
      let ty = iy + 1;
      while (sameGroupAt(ty) && distFromTop < 64) {
        distFromTop++;
        ty++;
      }
      let belowCount = 0;
      let by = iy - 1;
      while (sameGroupAt(by) && belowCount < 64) {
        belowCount++;
        by--;
      }
      total = distFromTop + 1 + belowCount;
    }
    let columnFacing: BlockFacing | undefined;
    if (stackGroup === 'big_dripleaf' || stackGroup === 'small_dripleaf') {
      let topY = iy;
      while (sameGroupAt(topY + 1)) {
        topY++;
      }
      const topRaw = blocks[`${ix},${topY},${iz}`] || rawId;
      columnFacing = parseBlockSpec(topRaw).facing;
    }
    const basePlantKey = `plant|${stackGroup}|${plantUp ? 1 : 0}${plantDown ? 1 : 0}|${distFromTop}|${total}${columnFacing ? `|${columnFacing}` : ''}`;
    if (sp.waterlogged) {
      const liq = computeLiquidConnect(ix, iy, iz, 'water', `wl_${sp.waterlogged}`);
      return {
        ...liq,
        plantUp,
        plantDown,
        plantDistFromTop: distFromTop,
        plantTotal: total,
        columnFacing,
        key: `${basePlantKey}|${liq.key}`,
      };
    }
    return {
      ...DEFAULT_CONNECT,
      plantUp,
      plantDown,
      plantDistFromTop: distFromTop,
      plantTotal: total,
      columnFacing,
      wallPost: false,
      key: basePlantKey,
    };
  }

  const shortIdForLiquid = sp.baseId.replace(/^minecraft:/, '');
  if (
    shortIdForLiquid === 'water' ||
    shortIdForLiquid === 'flowing_water' ||
    shortIdForLiquid === 'lava' ||
    shortIdForLiquid === 'flowing_lava'
  ) {
    const family = shortIdForLiquid.includes('lava') ? 'lava' : 'water';
    const [x, y, z] = key.split(',').map(Number);
    return computeLiquidConnect(x || 0, y || 0, z || 0, family, shortIdForLiquid);
  }

  if (sp.baseId === 'minecraft:pointed_dripstone') {
    const [x, y, z] = key.split(',').map(Number);
    const ix = x || 0;
    const iy = y || 0;
    const iz = z || 0;
    const dripHanging = sp.wall === 'ceiling';
    const dyTip = dripHanging ? -1 : 1;
    const dyBase = -dyTip;
    const dripAt = (ny: number): { hanging: boolean } | null => {
      const nRaw = blocks[`${ix},${ny},${iz}`];
      if (!nRaw) return null;
      const nSp = parseBlockSpec(nRaw);
      if (nSp.baseId !== 'minecraft:pointed_dripstone') return null;
      return { hanging: nSp.wall === 'ceiling' };
    };
    const tipNeighbor = dripAt(iy + dyTip);
    const tipSame = Boolean(tipNeighbor && tipNeighbor.hanging === dripHanging);
    const tip2Neighbor = tipSame ? dripAt(iy + 2 * dyTip) : null;
    const tip2Same = Boolean(tip2Neighbor && tip2Neighbor.hanging === dripHanging);
    const baseNeighbor = dripAt(iy + dyBase);
    const baseSame = Boolean(baseNeighbor && baseNeighbor.hanging === dripHanging);
    const oppositeTip = Boolean(!tipSame && tipNeighbor && tipNeighbor.hanging !== dripHanging);
    const dripThickness: 'tip' | 'frustum' | 'middle' | 'base' | 'merge' = !tipSame
      ? oppositeTip
        ? 'merge'
        : 'tip'
      : !tip2Same
      ? 'frustum'
      : !baseSame
      ? 'base'
      : 'middle';
    const dripKey = `drip|${dripHanging ? 'down' : 'up'}|${dripThickness}`;
    if (sp.waterlogged) {
      const liq = computeLiquidConnect(ix, iy, iz, 'water', `wl_${sp.waterlogged}`);
      return {
        ...liq,
        dripThickness,
        dripHanging,
        key: `${dripKey}|${liq.key}`,
      };
    }
    return {
      ...DEFAULT_CONNECT,
      dripThickness,
      dripHanging,
      wallPost: false,
      key: dripKey,
    };
  }

  if (sp.waterlogged) {
    const [x, y, z] = key.split(',').map(Number);
    return computeLiquidConnect(x || 0, y || 0, z || 0, 'water', `wl_${sp.waterlogged}`);
  }

  return null;
}

export function getStackablePlantGroup(rawId: string): string | null {
  const s = parseBlockSpec(rawId).baseId.replace(/^minecraft:/, '');
  if (s === 'kelp' || s === 'kelp_plant') return 'kelp';
  if (s === 'twisting_vines' || s === 'twisting_vines_plant') return 'twisting_vines';
  if (s === 'weeping_vines' || s === 'weeping_vines_plant') return 'weeping_vines';
  if (
    s === 'cave_vines' ||
    s === 'cave_vines_plant' ||
    s === 'cave_vines_body_with_berries' ||
    s === 'cave_vines_head_with_berries'
  ) {
    return 'cave_vines';
  }
  if (s === 'pale_hanging_moss') return 'pale_hanging_moss';
  if (s === 'seagrass') return 'seagrass';
  if (s === 'sugar_cane' || s === 'reeds') return 'sugar_cane';
  if (s === 'bamboo') return 'bamboo';
  if (s === 'big_dripleaf' || s === 'big_dripleaf_stem') return 'big_dripleaf';
  if (s === 'small_dripleaf') return 'small_dripleaf';
  if (s === 'cactus') return 'cactus';
  return null;
}

export function isTwoBlockTallPlantId(rawId: string): boolean {
  const s = parseBlockSpec(rawId).baseId.replace(/^minecraft:/, '');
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

export function getTallPlantUpgradeId(rawId: string): string | null {
  const s = parseBlockSpec(rawId).baseId.replace(/^minecraft:/, '');
  if (s === 'short_grass') return 'minecraft:tall_grass';
  if (s === 'fern') return 'minecraft:large_fern';
  if (s === 'seagrass') return 'minecraft:tall_seagrass';
  if (s === 'short_dry_grass') return 'minecraft:tall_dry_grass';
  return null;
}

export function isStrictWaterPlantId(rawId: string): boolean {
  const s = parseBlockSpec(rawId).baseId.replace(/^minecraft:/, '');
  return s === 'seagrass' || s === 'tall_seagrass' || s === 'kelp' || s === 'kelp_plant';
}

export function isLivingSeaPlantId(rawId: string): boolean {
  const s = parseBlockSpec(rawId).baseId.replace(/^minecraft:/, '');
  if (s === 'seagrass' || s === 'tall_seagrass' || s === 'kelp' || s === 'kelp_plant') {
    return true;
  }
  if (s.startsWith('dead_')) return false;
  return (s.endsWith('_coral') && !s.endsWith('_coral_block')) || s.endsWith('_coral_fan');
}

export function isWaterloggablePlantId(rawId: string): boolean {
  const s = parseBlockSpec(rawId).baseId.replace(/^minecraft:/, '');
  if (
    s === 'seagrass' ||
    s === 'tall_seagrass' ||
    s === 'kelp' ||
    s === 'kelp_plant' ||
    s === 'sea_pickle'
  ) {
    return true;
  }
  return (s.endsWith('_coral') && !s.endsWith('_coral_block')) || s.endsWith('_coral_fan');
}

export function withWaterlogged(
  rawId: string,
  waterlogged: 'water' | 'flowing_water' | undefined,
  depth?: number,
): string {
  const sp = parseBlockSpec(rawId);
  return formatBlockSpec(
    sp.baseId,
    sp.facing,
    sp.wall,
    sp.half,
    sp.vertical,
    sp.axis,
    Boolean(sp.open),
    Boolean(sp.double),
    waterlogged === 'flowing_water' ? depth ?? sp.depth : undefined,
    waterlogged,
    sp.count,
  );
}

export function getRestoredWaterSpec(rawId: string | undefined): string | null {
  if (!rawId) return null;
  const sp = parseBlockSpec(rawId);
  if (sp.waterlogged === 'flowing_water') {
    return sp.depth !== undefined && sp.depth > 0
      ? `minecraft:flowing_water[depth=${sp.depth}]`
      : 'minecraft:flowing_water';
  }
  if (sp.waterlogged === 'water') {
    return 'minecraft:water';
  }
  return null;
}

/**
 * Computes auto-connection states for chests, stairs, fences, walls, glass panes/bars,
 * and redstone dust matching vanilla Minecraft behavior.
 */
export function getBlockConnectMap(blocks: Record<string, string>): Map<string, ConnectState> {
  const result = new Map<string, ConnectState>();
  const chestMap = getChestPartnerMap(blocks);

  for (const [key, rawId] of Object.entries(blocks)) {
    const state = computeSingleConnectState(blocks, chestMap, key, rawId);
    if (state) result.set(key, state);
  }

  return result;
}

/**
 * Incrementally updates connect states only for the provided subset of keys (O(1) for single placements/edits).
 */
export function updateBlockConnectForKeys(
  blocks: Record<string, string>,
  keysToUpdate: Iterable<string>,
  cache: Map<string, ConnectState>,
): void {
  let needsChestMap = false;
  for (const key of keysToUpdate) {
    const rawId = blocks[key];
    if (!rawId) continue;
    const sp = parseBlockSpec(rawId);
    if (BLOCK_MAP.get(sp.baseId)?.shape === 'chest') {
      needsChestMap = true;
      break;
    }
  }
  const chestMap = needsChestMap ? getChestPartnerMap(blocks) : null;
  for (const key of keysToUpdate) {
    const rawId = blocks[key];
    if (!rawId) {
      cache.delete(key);
      continue;
    }
    const state = computeSingleConnectState(blocks, chestMap, key, rawId);
    if (state) cache.set(key, state);
    else cache.delete(key);
  }
}

/**
 * Maps a camera's horizontal forward direction vector (dx, dz) into the
 * closest Minecraft cardinal facing direction (north=-Z, east=+X, south=+Z, west=-X).
 */
export function cameraDirToFacing(dx: number, dz: number): BlockFacing {
  if (Math.abs(dx) >= Math.abs(dz)) {
    return dx >= 0 ? 'east' : 'west';
  }
  return dz >= 0 ? 'south' : 'north';
}

/**
 * Converts a hit face normal (from raycasting) into the exact wall attachment state.
 * E.g. clicking the +X face of a block places the torch/button against the west wall (-X side of cell),
 * tilting/pointing outward toward +X ('east').
 */
export function normalToWallMount(nx: number, ny: number, nz: number): BlockWallMount {
  if (ny > 0.5) return 'floor';
  if (ny < -0.5) return 'ceiling';
  if (nx > 0.5) return 'east';
  if (nx < -0.5) return 'west';
  if (nz > 0.5) return 'south';
  if (nz < -0.5) return 'north';
  return 'floor';
}

// Deterministic seeded PRNG for crisp pixel-art grain
function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x + 37, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function clamp(v: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${clamp(r + delta)},${clamp(g + delta)},${clamp(b + delta)})`;
}

function drawNoise(
  ctx: CanvasRenderingContext2D,
  baseHex: string,
  spread: number,
  seed: number,
  paletteOverride?: string[],
) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = hash2d(x, y, seed);
      if (paletteOverride && paletteOverride.length > 0) {
        ctx.fillStyle = paletteOverride[Math.floor(h * paletteOverride.length) % paletteOverride.length];
      } else {
        ctx.fillStyle = shade(baseHex, (h - 0.5) * spread);
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawPlanks(ctx: CanvasRenderingContext2D, baseHex: string, darkHex: string, seed: number) {
  for (let y = 0; y < 16; y++) {
    const isSeam = y % 4 === 3;
    const plankIdx = Math.floor(y / 4);
    for (let x = 0; x < 16; x++) {
      const vSeam = (plankIdx % 2 === 0 && x === 7) || (plankIdx % 2 === 1 && x === 14) || (plankIdx === 2 && x === 3);
      if (isSeam || vSeam) {
        ctx.fillStyle = shade(darkHex, (hash2d(x, y, seed) - 0.5) * 10);
      } else {
        const grain = (hash2d(x, y, seed + plankIdx * 7) - 0.5) * 18;
        const streak = (hash2d(Math.floor(x / 3), y, seed + 13) - 0.5) * 14;
        const topHighlight = y % 4 === 0 ? 10 : 0;
        ctx.fillStyle = shade(baseHex, grain + streak + topHighlight);
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawBricks(
  ctx: CanvasRenderingContext2D,
  brickHex: string,
  mortarHex: string,
  seed: number,
  rowHeight = 4,
  mossy = false,
  cracked = false,
) {
  for (let y = 0; y < 16; y++) {
    const row = Math.floor(y / rowHeight);
    const inRow = y % rowHeight;
    const offset = row % 2 === 0 ? 0 : 4;
    for (let x = 0; x < 16; x++) {
      const isMortar = inRow === rowHeight - 1 || (x + offset) % 8 === 7;
      const h = hash2d(x, y, seed);
      if (isMortar) {
        ctx.fillStyle = mossy && h > 0.42 ? shade('#587e3c', (h - 0.5) * 32) : shade(mortarHex, (h - 0.5) * 16);
      } else {
        const bevel = inRow === 0 ? 12 : (x + offset) % 8 === 0 ? 6 : 0;
        const blockTint = (hash2d(Math.floor((x + offset) / 8), row, seed + 5) - 0.5) * 20;
        ctx.fillStyle =
          mossy && hash2d(x, y, seed + 99) > 0.8
            ? shade('#587e3c', (h - 0.5) * 24)
            : shade(brickHex, (h - 0.5) * 22 + bevel + blockTint);
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
  if (cracked) {
    ctx.fillStyle = shade(mortarHex, -25);
    const cracks = [
      [3, 1], [4, 2], [4, 3], [5, 4], [11, 5], [10, 6], [10, 7], [9, 8], [10, 9], [11, 10], [6, 12], [7, 13], [6, 14],
    ];
    for (const [cx, cy] of cracks) ctx.fillRect(cx, cy, 1, 1);
  }
}

function drawPolished(ctx: CanvasRenderingContext2D, baseHex: string, lightHex: string, darkHex: string, seed: number) {
  drawNoise(ctx, baseHex, 18, seed);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = lightHex;
    ctx.fillRect(i, 0, 1, 1);
    ctx.fillRect(0, i, 1, 1);
    ctx.fillStyle = darkHex;
    ctx.fillRect(i, 15, 1, 1);
    ctx.fillRect(15, i, 1, 1);
  }
}

function drawCobble(ctx: CanvasRenderingContext2D, baseHex: string, seed: number, mossy = false) {
  drawNoise(ctx, shade(baseHex, -24), 18, seed);
  const stones = [
    [0, 0, 5, 4], [6, 0, 5, 3], [12, 0, 4, 5],
    [0, 5, 4, 5], [5, 4, 6, 4], [12, 6, 4, 4],
    [0, 11, 6, 5], [7, 9, 5, 4], [13, 11, 3, 5],
    [7, 14, 5, 2],
  ];
  stones.forEach(([sx, sy, sw, sh], i) => {
    const tone = (hash2d(i, 3, seed) - 0.5) * 34;
    for (let y = sy; y < sy + sh && y < 16; y++) {
      for (let x = sx; x < sx + sw && x < 16; x++) {
        const isBorder = x === sx + sw - 1 || y === sy + sh - 1;
        const isHighlight = x === sx || y === sy;
        const n = (hash2d(x, y, seed + i * 11) - 0.5) * 20;
        ctx.fillStyle =
          mossy && hash2d(x, y, seed + 201) > 0.68
            ? shade('#587e3c', n)
            : shade(baseHex, tone + n + (isHighlight ? 14 : 0) + (isBorder ? -26 : 0));
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function drawOre(ctx: CanvasRenderingContext2D, oreHex: string, brightHex: string, seed: number) {
  drawNoise(ctx, '#7f7f7f', 26, seed);
  const clusters = [
    [3, 3], [4, 3], [3, 4], [10, 4], [11, 4], [11, 5],
    [6, 8], [7, 8], [7, 9], [12, 11], [13, 11], [12, 12], [3, 11], [4, 12],
  ];
  for (const [cx, cy] of clusters) {
    ctx.fillStyle = shade('#4b4b4b', -12);
    if (cx > 0) ctx.fillRect(cx - 1, cy, 1, 1);
    if (cy > 0) ctx.fillRect(cx, cy - 1, 1, 1);
  }
  for (const [cx, cy] of clusters) {
    ctx.fillStyle = hash2d(cx, cy, seed + 55) > 0.45 ? oreHex : brightHex;
    ctx.fillRect(cx, cy, 1, 1);
  }
}

function drawMineralBlock(ctx: CanvasRenderingContext2D, baseHex: string, lightHex: string, darkHex: string, seed: number) {
  drawNoise(ctx, baseHex, 16, seed);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = lightHex;
    ctx.fillRect(i, 0, 1, 1); ctx.fillRect(0, i, 1, 1);
    ctx.fillStyle = darkHex;
    ctx.fillRect(i, 15, 1, 1); ctx.fillRect(15, i, 1, 1);
  }
  ctx.fillStyle = shade(lightHex, 18);
  ctx.fillRect(2, 2, 5, 1); ctx.fillRect(2, 3, 1, 4); ctx.fillRect(3, 3, 2, 1);
  ctx.fillStyle = shade(darkHex, -8);
  ctx.fillRect(1, 14, 14, 1); ctx.fillRect(14, 1, 1, 14);
}

function drawLogSide(ctx: CanvasRenderingContext2D, barkHex: string, ridgeHex: string, seed: number) {
  for (let x = 0; x < 16; x++) {
    const colTone = (hash2d(x, 1, seed) - 0.5) * 32;
    const isRidge = x % 3 === 1;
    for (let y = 0; y < 16; y++) {
      const h = (hash2d(x, y, seed + 7) - 0.5) * 24;
      ctx.fillStyle = shade(isRidge ? ridgeHex : barkHex, colTone + h);
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawLogTop(ctx: CanvasRenderingContext2D, barkHex: string, woodHex: string, seed: number) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      const h = (hash2d(x, y, seed) - 0.5) * 18;
      if (d > 6.4) ctx.fillStyle = shade(barkHex, h);
      else if (Math.floor(d) % 2 === 0) ctx.fillStyle = shade(woodHex, h - 10);
      else ctx.fillStyle = shade(woodHex, h + 14);
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawLeaves(ctx: CanvasRenderingContext2D, c1: string, c2: string, c3: string, dark: string, seed: number) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = hash2d(x, y, seed);
      if (h < 0.2) ctx.fillStyle = dark;
      else if (h < 0.5) ctx.fillStyle = c1;
      else if (h < 0.8) ctx.fillStyle = c2;
      else ctx.fillStyle = c3;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawWool(ctx: CanvasRenderingContext2D, baseHex: string, seed: number) {
  drawNoise(ctx, baseHex, 24, seed);
  for (let y = 0; y < 16; y += 4) {
    for (let x = 0; x < 16; x += 4) {
      ctx.fillStyle = shade(baseHex, -10);
      ctx.fillRect(x + 1, y + 2, 2, 1);
      ctx.fillStyle = shade(baseHex, 10);
      ctx.fillRect(x, y, 2, 1);
    }
  }
}

function drawCutCopper(ctx: CanvasRenderingContext2D, baseHex: string, lightHex: string, darkHex: string, seed: number) {
  drawNoise(ctx, baseHex, 22, seed);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = darkHex;
    ctx.fillRect(i, 7, 1, 1); ctx.fillRect(7, i, 1, 1);
    ctx.fillRect(i, 15, 1, 1); ctx.fillRect(15, i, 1, 1);
    ctx.fillStyle = lightHex;
    ctx.fillRect(i, 0, 1, 1); ctx.fillRect(0, i, 1, 1);
  }
  ctx.fillStyle = lightHex;
  ctx.fillRect(8, 8, 7, 1); ctx.fillRect(8, 8, 1, 7);
}

function drawPattern(ctx: CanvasRenderingContext2D, key: TextureKey) {
  switch (key) {
    case 'grass_top': drawNoise(ctx, '#69a841', 36, 1, ['#5b9b37', '#67a640', '#73b349', '#538e31', '#7ab850']); break;
    case 'grass_side':
      drawNoise(ctx, '#866043', 32, 2, ['#7b563a', '#866043', '#946a49', '#6d4c33', '#7e5a3e']);
      for (let x = 0; x < 16; x++) {
        const drop = 2 + Math.floor(hash2d(x, 9, 3) * 3.2);
        for (let y = 0; y <= drop; y++) {
          ctx.fillStyle = y === drop ? '#538e31' : shade('#69a841', (hash2d(x, y, 4) - 0.5) * 30);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    case 'dirt': drawNoise(ctx, '#866043', 34, 5, ['#79553a', '#866043', '#946c4c', '#6c4b32']); break;
    case 'coarse_dirt': drawNoise(ctx, '#77553b', 42, 6, ['#63452f', '#77553b', '#876346', '#7b7b7b', '#5d4230']); break;
    case 'podzol_top': drawNoise(ctx, '#5c4128', 36, 7, ['#4f3620', '#694a2d', '#755331', '#45301d']); break;
    case 'podzol_side':
      drawPattern(ctx, 'dirt');
      for (let x = 0; x < 16; x++) {
        const drop = 2 + Math.floor(hash2d(x, 3, 8) * 2.5);
        for (let y = 0; y <= drop; y++) {
          ctx.fillStyle = shade('#5c4128', (hash2d(x, y, 9) - 0.5) * 26);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    case 'sand': drawNoise(ctx, '#dbcf9e', 24, 10, ['#dfd4a7', '#d9cc99', '#cfc28d', '#e5dab0']); break;
    case 'red_sand': drawNoise(ctx, '#ba6329', 26, 11, ['#bf682c', '#b25b23', '#a6531e', '#c97134']); break;
    case 'gravel': drawNoise(ctx, '#847f7e', 46, 12, ['#726e6d', '#847f7e', '#999492', '#615d5d', '#a6a09e']); break;
    case 'clay': drawNoise(ctx, '#9ea5b3', 18, 13, ['#9aa1af', '#a5acb9', '#9299a7']); break;
    case 'snow': drawNoise(ctx, '#eef5f8', 14, 14, ['#f7fbfd', '#eef5f8', '#e1ecf2', '#ffffff']); break;
    case 'ice':
      drawNoise(ctx, '#93bdf5', 18, 15, ['#8cb7f2', '#9ec5f8', '#add0fb']);
      ctx.fillStyle = '#e5f2ff';
      ctx.fillRect(2, 3, 4, 1); ctx.fillRect(3, 4, 2, 1);
      ctx.fillRect(10, 9, 3, 1); ctx.fillRect(11, 10, 2, 1);
      break;
    case 'packed_ice':
      drawNoise(ctx, '#8cb3ed', 22, 16, ['#7ea7e6', '#8cb3ed', '#9fc1f4', '#729cd9']);
      ctx.fillStyle = '#b9d4fb';
      ctx.fillRect(2, 2, 3, 1); ctx.fillRect(9, 6, 4, 1); ctx.fillRect(4, 12, 3, 1);
      break;
    case 'stone': drawNoise(ctx, '#7f7f7f', 26, 20, ['#787878', '#808080', '#898989', '#707070']); break;
    case 'cobblestone': drawCobble(ctx, '#7d7d7d', 21, false); break;
    case 'mossy_cobblestone': drawCobble(ctx, '#7d7d7d', 22, true); break;
    case 'stone_bricks': drawBricks(ctx, '#7c7c7c', '#545454', 23, 8, false, false); break;
    case 'mossy_stone_bricks': drawBricks(ctx, '#7c7c7c', '#545454', 24, 8, true, false); break;
    case 'cracked_stone_bricks': drawBricks(ctx, '#787878', '#4f4f4f', 25, 8, false, true); break;
    case 'smooth_stone': drawPolished(ctx, '#a3a3a3', '#c4c4c4', '#707070', 26); break;
    case 'andesite': drawNoise(ctx, '#888888', 30, 27, ['#737373', '#888888', '#9c9c9c', '#7c7c7c']); break;
    case 'polished_andesite': drawPolished(ctx, '#8d8d8d', '#a8a8a8', '#686868', 140); break;
    case 'granite': drawNoise(ctx, '#996c59', 30, 28, ['#8a5f4d', '#996c59', '#ad7c67', '#c29784']); break;
    case 'polished_granite': drawPolished(ctx, '#9c6e5a', '#bc8f7b', '#754c3b', 141); break;
    case 'diorite': drawNoise(ctx, '#c7c7c7', 38, 29, ['#d9d9d9', '#c2c2c2', '#8f8f8f', '#efefef']); break;
    case 'polished_diorite': drawPolished(ctx, '#cfcfcf', '#efefef', '#969696', 142); break;
    case 'moss_block':
      drawNoise(ctx, '#596d2f', 32, 161, ['#4a5e25', '#596d2f', '#6b8534', '#77923a', '#3f5020']);
      for (let i = 0; i < 18; i++) {
        const mx = Math.floor(hash2d(i, 1, 162) * 16);
        const my = Math.floor(hash2d(i, 2, 162) * 16);
        ctx.fillStyle = i % 2 === 0 ? '#7f9b3f' : '#3d4f1e';
        ctx.fillRect(mx, my, i % 3 === 0 ? 2 : 1, 1);
      }
      break;
    case 'calcite':
      drawNoise(ctx, '#dfe0dc', 20, 163, ['#dfe0dc', '#eaebe8', '#d2d4d0', '#f3f4f2']);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const band = (x + y * 2) % 9;
          if (band === 2 || band === 3) {
            ctx.fillStyle = hash2d(x, y, 164) > 0.45 ? '#c2c4c0' : '#b2b4b0';
            ctx.fillRect(x, y, 1, 1);
          } else if (band === 7 && hash2d(x, y, 165) > 0.65) {
            ctx.fillStyle = '#c9cbc7';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      break;
    case 'tuff':
      drawNoise(ctx, '#6c6d66', 28, 166, ['#6c6d66', '#787970', '#5a5b54', '#85867b', '#4d4e48']);
      for (let y = 1; y < 15; y += 3) {
        for (let x = 1; x < 15; x += 4) {
          if (hash2d(x, y, 167) > 0.4) {
            ctx.fillStyle = '#53544d';
            ctx.fillRect(x, y, 2, 1);
            ctx.fillStyle = '#8b8c80';
            ctx.fillRect(x, y - 1, 1, 1);
          }
        }
      }
      break;
    case 'deepslate': drawNoise(ctx, '#505054', 28, 30, ['#434347', '#505054', '#5c5c61', '#38383b']); break;
    case 'cobbled_deepslate': drawCobble(ctx, '#4d4d52', 143, false); break;
    case 'deepslate_bricks': drawBricks(ctx, '#4d4d52', '#2e2e33', 31, 4, false, false); break;
    case 'deepslate_tiles': drawBricks(ctx, '#39393e', '#232327', 144, 4, false, false); break;
    case 'bedrock': drawNoise(ctx, '#565656', 50, 32, ['#242424', '#404040', '#606060', '#878787', '#1a1a1a']); break;
    case 'obsidian': drawNoise(ctx, '#1b142c', 26, 33, ['#110c1e', '#1b142c', '#2b1e47', '#3f2c66', '#0e0a18']); break;
    case 'crying_obsidian':
      drawPattern(ctx, 'obsidian');
      ctx.fillStyle = '#9b30ff';
      ctx.fillRect(2, 3, 2, 2); ctx.fillRect(10, 2, 2, 3);
      ctx.fillRect(6, 10, 2, 2); ctx.fillRect(13, 12, 1, 3);
      ctx.fillStyle = '#c880ff';
      ctx.fillRect(2, 3, 1, 1); ctx.fillRect(11, 3, 1, 1);
      break;
    case 'oak_planks': drawPlanks(ctx, '#a2824e', '#6f552f', 40); break;
    case 'spruce_planks': drawPlanks(ctx, '#725430', '#4d371e', 41); break;
    case 'birch_planks': drawPlanks(ctx, '#c3b27b', '#938354', 42); break;
    case 'jungle_planks': drawPlanks(ctx, '#a07250', '#704c33', 43); break;
    case 'acacia_planks': drawPlanks(ctx, '#a85a32', '#753b1e', 44); break;
    case 'dark_oak_planks': drawPlanks(ctx, '#422b14', '#28180a', 45); break;
    case 'mangrove_planks': drawPlanks(ctx, '#753630', '#4e211c', 145); break;
    case 'cherry_planks': drawPlanks(ctx, '#e2b2ac', '#b6837f', 46); break;
    case 'bamboo_planks': drawPlanks(ctx, '#c4ab4d', '#8e782d', 146); break;
    case 'crimson_planks': drawPlanks(ctx, '#663146', '#431d2d', 47); break;
    case 'warped_planks': drawPlanks(ctx, '#2b6863', '#194542', 48); break;
    case 'oak_log_side': drawLogSide(ctx, '#6d5532', '#4c3a20', 50); break;
    case 'oak_log_top': drawLogTop(ctx, '#5c4627', '#b3905c', 51); break;
    case 'spruce_log_side': drawLogSide(ctx, '#3a2510', '#241608', 52); break;
    case 'spruce_log_top': drawLogTop(ctx, '#2b1b0a', '#7c5c36', 53); break;
    case 'birch_log_side':
      drawNoise(ctx, '#e2ddd6', 18, 54, ['#eae6e0', '#ddd7ce', '#d1cbc2']);
      for (let i = 0; i < 8; i++) {
        const bx = Math.floor(hash2d(i, 1, 55) * 12);
        const by = Math.floor(hash2d(i, 2, 55) * 15);
        const bw = 2 + Math.floor(hash2d(i, 3, 55) * 4);
        ctx.fillStyle = '#332f2c';
        ctx.fillRect(bx, by, bw, 1);
      }
      break;
    case 'birch_log_top': drawLogTop(ctx, '#d4cec6', '#c6b581', 56); break;
    case 'oak_leaves': drawLeaves(ctx, '#487e28', '#589432', '#6ba841', '#2c5316', 57); break;
    case 'spruce_leaves': drawLeaves(ctx, '#375c3e', '#446f4c', '#2e4e34', '#213a25', 58); break;
    case 'cherry_leaves': drawLeaves(ctx, '#e59fb5', '#f2bad0', '#d4829c', '#bf6a86', 59); break;
    case 'bricks': drawBricks(ctx, '#966153', '#b8b0a6', 60, 4, false, false); break;
    case 'mud_bricks': drawBricks(ctx, '#8d6c53', '#614835', 147, 4, false, false); break;
    case 'sandstone_top': drawPolished(ctx, '#dbd3a6', '#e6dfb8', '#c2b989', 61); break;
    case 'sandstone_side':
      drawNoise(ctx, '#d9d0a0', 22, 62);
      ctx.fillStyle = '#c4ba86'; ctx.fillRect(0, 3, 16, 1); ctx.fillRect(0, 12, 16, 1);
      ctx.fillStyle = '#e7e0b8'; ctx.fillRect(0, 0, 16, 2);
      break;
    case 'red_sandstone_side':
      drawNoise(ctx, '#b76024', 22, 63);
      ctx.fillStyle = '#994c19'; ctx.fillRect(0, 3, 16, 1); ctx.fillRect(0, 12, 16, 1);
      ctx.fillStyle = '#cd7436'; ctx.fillRect(0, 0, 16, 2);
      break;
    case 'bookshelf':
      drawPlanks(ctx, '#a2824e', '#6f552f', 64);
      [2, 9].forEach((ry) => {
        const bookColors = ['#9c2a2a', '#2c6896', '#2e7d43', '#c9a12c', '#7c3f8a', '#b85c28'];
        ctx.fillStyle = '#2d1c0f'; ctx.fillRect(0, ry, 16, 5);
        for (let bx = 0; bx < 16; bx += 2) {
          const c = bookColors[(bx + ry) % bookColors.length];
          const tall = hash2d(bx, ry, 65) > 0.3 ? 5 : 4;
          ctx.fillStyle = c; ctx.fillRect(bx, ry + (5 - tall), 2, tall);
          ctx.fillStyle = shade(c, 32); ctx.fillRect(bx, ry + (5 - tall) + 1, 2, 1);
        }
      });
      break;
    case 'crafting_top':
      drawPlanks(ctx, '#9f7545', '#6b4924', 66);
      ctx.fillStyle = '#4e3115';
      for (let i = 2; i < 14; i++) {
        ctx.fillRect(i, 2, 1, 1); ctx.fillRect(i, 13, 1, 1);
        ctx.fillRect(2, i, 1, 1); ctx.fillRect(13, i, 1, 1);
        ctx.fillRect(i, 6, 1, 1); ctx.fillRect(i, 10, 1, 1);
        ctx.fillRect(6, i, 1, 1); ctx.fillRect(10, i, 1, 1);
      }
      break;
    case 'crafting_side':
      drawPlanks(ctx, '#a2824e', '#6f552f', 67);
      ctx.fillStyle = '#63401f'; ctx.fillRect(0, 0, 16, 3);
      ctx.fillStyle = '#b9c0c7'; ctx.fillRect(3, 5, 3, 2); ctx.fillRect(10, 6, 2, 4);
      ctx.fillStyle = '#5a3a1d'; ctx.fillRect(4, 7, 1, 5); ctx.fillRect(11, 10, 1, 3);
      break;
    case 'crafting_front':
      drawPlanks(ctx, '#a2824e', '#6f552f', 68);
      ctx.fillStyle = '#63401f'; ctx.fillRect(0, 0, 16, 3);
      ctx.fillStyle = '#c5ccd4'; ctx.fillRect(3, 5, 4, 2); ctx.fillRect(9, 5, 4, 4);
      ctx.fillStyle = '#4a3118'; ctx.fillRect(4, 7, 2, 5);
      break;
    case 'furnace_top': drawCobble(ctx, '#737373', 69, false); break;
    case 'furnace_side':
      drawCobble(ctx, '#777777', 70, false);
      ctx.fillStyle = '#4d4d4d'; ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      break;
    case 'furnace_front':
      drawNoise(ctx, '#737373', 24, 71);
      ctx.fillStyle = '#383838'; ctx.fillRect(3, 2, 10, 4); ctx.fillRect(4, 9, 8, 5);
      ctx.fillStyle = '#1b1b1b'; ctx.fillRect(4, 3, 8, 2); ctx.fillRect(5, 10, 6, 4);
      break;
    case 'tnt_side':
      drawNoise(ctx, '#d43628', 22, 72);
      for (let x = 0; x < 16; x += 4) { ctx.fillStyle = '#9e2015'; ctx.fillRect(x, 0, 1, 16); }
      ctx.fillStyle = '#ececec'; ctx.fillRect(0, 5, 16, 6);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(2, 6, 3, 1); ctx.fillRect(3, 7, 1, 3);
      ctx.fillRect(6, 6, 1, 4); ctx.fillRect(7, 7, 1, 1); ctx.fillRect(8, 8, 1, 1); ctx.fillRect(9, 6, 1, 4);
      ctx.fillRect(11, 6, 3, 1); ctx.fillRect(12, 7, 1, 3);
      break;
    case 'tnt_top':
      drawNoise(ctx, '#b8291d', 18, 73);
      ctx.fillStyle = '#3a3a3a'; ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#d4cec2'; ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#1e1e1e'; ctx.fillRect(7, 7, 2, 2);
      break;
    case 'tnt_bottom': drawNoise(ctx, '#a62318', 22, 74); break;
    case 'hay_side':
      drawNoise(ctx, '#c4a227', 26, 75);
      for (let x = 0; x < 16; x += 2) { ctx.fillStyle = shade('#b89626', -22); ctx.fillRect(x, 0, 1, 16); }
      ctx.fillStyle = '#a33327'; ctx.fillRect(0, 4, 16, 2); ctx.fillRect(0, 10, 16, 2);
      break;
    case 'hay_top': drawNoise(ctx, '#c4a227', 30, 76); break;
    case 'pumpkin_side':
      drawNoise(ctx, '#d47c1f', 22, 77);
      for (let x = 2; x < 16; x += 4) { ctx.fillStyle = '#9e5410'; ctx.fillRect(x, 0, 1, 16); }
      break;
    case 'pumpkin_top':
      drawNoise(ctx, '#cc761c', 20, 78);
      ctx.fillStyle = '#6c5a2a'; ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#4f421d'; ctx.fillRect(7, 7, 2, 2);
      break;
    case 'melon_side':
      drawNoise(ctx, '#769a25', 24, 79);
      for (let x = 1; x < 16; x += 4) { ctx.fillStyle = '#4d6b18'; ctx.fillRect(x, 0, 2, 16); }
      break;
    case 'melon_top':
      drawNoise(ctx, '#6e9424', 24, 80);
      ctx.fillStyle = '#92b337'; ctx.fillRect(6, 6, 4, 4);
      break;
    case 'iron_block': drawMineralBlock(ctx, '#dcdcdc', '#f5f5f5', '#9e9e9e', 81); break;
    case 'gold_block': drawMineralBlock(ctx, '#f8d23c', '#fff07c', '#c99316', 82); break;
    case 'diamond_block': drawMineralBlock(ctx, '#5fe0d6', '#a8fff8', '#2ba39c', 83); break;
    case 'emerald_block': drawMineralBlock(ctx, '#2bd062', '#82f7a8', '#158c3c', 84); break;
    case 'lapis_block': drawMineralBlock(ctx, '#2247a8', '#426edb', '#132c6e', 85); break;
    case 'redstone_block': drawMineralBlock(ctx, '#b01809', '#e33b2b', '#6e0d04', 86); break;
    case 'coal_block': drawMineralBlock(ctx, '#1e1e21', '#34343a', '#0f0f11', 87); break;
    case 'copper_block': drawMineralBlock(ctx, '#c06b4f', '#e08e72', '#8a432c', 88); break;
    case 'cut_copper': drawCutCopper(ctx, '#c06b4f', '#de8f73', '#8a442d', 148); break;
    case 'exposed_cut_copper': drawCutCopper(ctx, '#a07862', '#ba927b', '#755341', 149); break;
    case 'weathered_cut_copper': drawCutCopper(ctx, '#69996d', '#86b58a', '#48704b', 150); break;
    case 'oxidized_cut_copper': drawCutCopper(ctx, '#52a386', '#72bfa3', '#36755e', 151); break;
    case 'netherite_block': drawMineralBlock(ctx, '#443e41', '#635c60', '#292427', 89); break;
    case 'amethyst_block': drawMineralBlock(ctx, '#8d65c4', '#b894eb', '#5e3c8f', 90); break;
    case 'quartz_block': drawPolished(ctx, '#ebe6df', '#faf7f2', '#dcd5ca', 91); break;
    case 'quartz_pillar_side':
      drawNoise(ctx, '#ebe6df', 10, 92);
      for (let x = 2; x < 16; x += 4) { ctx.fillStyle = '#d4cdc1'; ctx.fillRect(x, 0, 1, 16); }
      ctx.fillStyle = '#dcd5ca'; ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      break;
    case 'gold_ore': drawOre(ctx, '#d9a41a', '#ffea61', 93); break;
    case 'iron_ore': drawOre(ctx, '#c99776', '#e6c3ab', 94); break;
    case 'diamond_ore': drawOre(ctx, '#2ab3a9', '#8af7f0', 95); break;
    case 'emerald_ore': drawOre(ctx, '#14ad4b', '#69ff9c', 96); break;
    case 'redstone_ore': drawOre(ctx, '#a6140c', '#ff473d', 97); break;
    case 'coal_ore': drawOre(ctx, '#262626', '#4a4a4a', 98); break;
    case 'glass':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(208, 240, 248, 0.28)'; ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#e8f9fc';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 3, 2, 1); ctx.fillRect(3, 2, 1, 1);
      ctx.fillRect(11, 11, 2, 1); ctx.fillRect(12, 12, 1, 1);
      break;
    case 'tinted_glass':
      ctx.fillStyle = 'rgba(42, 32, 48, 0.72)'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#62526d';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      break;
    case 'glowstone': drawNoise(ctx, '#d49a3a', 60, 99, ['#8f5e1d', '#c2872b', '#e6b850', '#ffe28a', '#b57b24']); break;
    case 'sea_lantern':
      drawNoise(ctx, '#b7ebe6', 24, 100);
      ctx.fillStyle = '#69a6a1';
      for (let i = 0; i < 16; i++) {
        ctx.fillRect(i, 0, 1, 1); ctx.fillRect(i, 15, 1, 1);
        ctx.fillRect(0, i, 1, 1); ctx.fillRect(15, i, 1, 1);
      }
      ctx.fillStyle = '#e8ffff'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#c4f2ee'; ctx.fillRect(5, 5, 6, 6);
      break;
    case 'redstone_lamp':
      drawNoise(ctx, '#b87638', 22, 101);
      ctx.fillStyle = '#472a13';
      for (let i = 0; i < 16; i++) {
        ctx.fillRect(i, 0, 1, 1); ctx.fillRect(i, 15, 1, 1);
        ctx.fillRect(0, i, 1, 1); ctx.fillRect(15, i, 1, 1);
      }
      ctx.fillStyle = '#e6aa5c'; ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#ffd994'; ctx.fillRect(6, 6, 4, 4);
      break;
    case 'magma': drawNoise(ctx, '#d65611', 50, 102, ['#45180c', '#82280d', '#c4460e', '#f5841d', '#ffbd38']); break;
    case 'netherrack': drawNoise(ctx, '#622625', 32, 103, ['#4f1d1c', '#622625', '#782f2d', '#471817']); break;
    case 'nether_bricks': drawBricks(ctx, '#33191e', '#1a0c0f', 104, 4, false, false); break;
    case 'red_nether_bricks': drawBricks(ctx, '#560a0d', '#2b0405', 152, 4, false, false); break;
    case 'blackstone': drawNoise(ctx, '#2a242c', 26, 153, ['#211c23', '#2e2831', '#3b343f', '#1c181d']); break;
    case 'polished_blackstone': drawPolished(ctx, '#353139', '#4a4550', '#201d23', 154); break;
    case 'polished_blackstone_bricks': drawBricks(ctx, '#36323a', '#1e1b21', 155, 8, false, false); break;
    case 'soul_sand':
      drawNoise(ctx, '#4f3b30', 26, 105);
      ctx.fillStyle = '#2d2019';
      ctx.fillRect(3, 4, 2, 2); ctx.fillRect(10, 3, 2, 2);
      ctx.fillRect(5, 10, 3, 3); ctx.fillRect(11, 11, 2, 2);
      break;
    case 'end_stone': drawNoise(ctx, '#dddfb0', 24, 106, ['#c9cc97', '#dddfb0', '#ebedbf', '#b8ba84']); break;
    case 'end_stone_bricks': drawBricks(ctx, '#d9dca9', '#a6a879', 107, 8, false, false); break;
    case 'purpur_block': drawBricks(ctx, '#aa7eaa', '#7b527b', 108, 8, false, false); break;
    case 'prismarine': drawNoise(ctx, '#639c97', 28, 109, ['#4c807c', '#639c97', '#7ab5af', '#558c87']); break;
    case 'prismarine_bricks': drawBricks(ctx, '#63ab9e', '#3d786d', 110, 4, false, false); break;
    case 'dark_prismarine': drawBricks(ctx, '#335c4d', '#1f3b31', 111, 4, false, false); break;
    case 'white_wool': drawWool(ctx, '#e9ecec', 120); break;
    case 'red_wool': drawWool(ctx, '#a12722', 121); break;
    case 'orange_wool': drawWool(ctx, '#f07613', 122); break;
    case 'yellow_wool': drawWool(ctx, '#f8c627', 123); break;
    case 'lime_wool': drawWool(ctx, '#70b919', 124); break;
    case 'cyan_wool': drawWool(ctx, '#158991', 125); break;
    case 'blue_wool': drawWool(ctx, '#35399d', 126); break;
    case 'purple_wool': drawWool(ctx, '#792aac', 127); break;
    case 'pink_wool': drawWool(ctx, '#ed8dac', 128); break;
    case 'black_wool': drawWool(ctx, '#242126', 129); break;
    case 'white_concrete': drawNoise(ctx, '#cfd5d6', 8, 130); break;
    case 'red_concrete': drawNoise(ctx, '#8e2121', 8, 131); break;
    case 'yellow_concrete': drawNoise(ctx, '#f1af15', 8, 132); break;
    case 'lime_concrete': drawNoise(ctx, '#5ea918', 8, 133); break;
    case 'blue_concrete': drawNoise(ctx, '#2d2f8f', 8, 134); break;
    case 'cyan_concrete': drawNoise(ctx, '#157788', 8, 135); break;
    case 'purple_concrete': drawNoise(ctx, '#64209c', 8, 136); break;
    case 'black_concrete': drawNoise(ctx, '#171920', 8, 137); break;
    case 'terracotta': drawNoise(ctx, '#985e43', 14, 138); break;
    case 'water': drawNoise(ctx, '#2c6fe0', 22, 139, ['#2462cc', '#2c6fe0', '#3d82f2', '#5293ff']); break;
    case 'flowing_water':
      drawNoise(ctx, '#2c6fe0', 20, 141, ['#2462cc', '#2c6fe0', '#3d82f2', '#5293ff']);
      ctx.fillStyle = 'rgba(130, 190, 255, 0.35)';
      for (let i = 0; i < 16; i += 4) { ctx.fillRect(0, i, 16, 1); }
      break;
    case 'lava': drawNoise(ctx, '#cf4d14', 28, 140, ['#b8380b', '#cf4d14', '#eb6e1a', '#ffa126']); break;
    case 'flowing_lava':
      drawNoise(ctx, '#cf4d14', 26, 142, ['#b8380b', '#cf4d14', '#eb6e1a', '#ffa126']);
      ctx.fillStyle = 'rgba(255, 220, 90, 0.35)';
      for (let i = 0; i < 16; i += 4) { ctx.fillRect(0, i, 16, 1); }
      break;

    // Redstone block textures
    case 'piston_top':
      drawPlanks(ctx, '#a8844c', '#6c522c', 160);
      ctx.fillStyle = '#5c4627';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      break;
    case 'sticky_piston_top':
      drawPattern(ctx, 'piston_top');
      drawNoise(ctx, '#76c45a', 26, 161, ['#67b34c', '#7bc961', '#5a9c42']);
      ctx.fillStyle = '#8b6f40';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      break;
    case 'piston_side':
      drawCobble(ctx, '#757575', 162, false);
      ctx.fillStyle = '#a8844c'; ctx.fillRect(0, 0, 16, 4);
      ctx.fillStyle = '#525252'; ctx.fillRect(0, 4, 16, 2);
      break;
    case 'observer_front':
      drawCobble(ctx, '#686870', 163, false);
      ctx.fillStyle = '#252529';
      ctx.fillRect(2, 4, 4, 3); ctx.fillRect(10, 4, 4, 3); // Angry eyes
      ctx.fillRect(4, 10, 8, 3); // Mouth
      ctx.fillStyle = '#47474f';
      ctx.fillRect(7, 7, 2, 2);
      break;
    case 'observer_side':
      drawCobble(ctx, '#6a6a70', 164, false);
      ctx.fillStyle = '#3f3f46'; ctx.fillRect(0, 6, 16, 4);
      break;
    case 'dispenser_front':
      drawNoise(ctx, '#777777', 22, 165);
      ctx.fillStyle = '#282828'; ctx.fillRect(5, 4, 6, 6);
      ctx.fillStyle = '#141414'; ctx.fillRect(6, 5, 4, 4);
      ctx.fillStyle = '#3d3d3d'; ctx.fillRect(4, 11, 8, 2);
      break;
    case 'dropper_front':
      drawNoise(ctx, '#777777', 22, 166);
      ctx.fillStyle = '#282828'; ctx.fillRect(5, 6, 6, 5);
      ctx.fillStyle = '#141414'; ctx.fillRect(6, 7, 4, 3);
      ctx.fillStyle = '#525252'; ctx.fillRect(6, 4, 4, 2);
      break;
    case 'target':
      ctx.fillStyle = '#f2e8dc'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d93829'; ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#f2e8dc'; ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#d93829'; ctx.fillRect(7, 7, 2, 2);
      break;
    default: {
      const recipe = EXTRA_TEXTURE_RECIPES.get(key);
      if (recipe) {
        drawExtraRecipe(ctx, recipe);
      } else {
        ctx.fillStyle = '#7f7f7f';
        ctx.fillRect(0, 0, 16, 16);
      }
      break;
    }
  }
}

const canvasCache = new Map<TextureKey, HTMLCanvasElement>();
const textureCache = new Map<TextureKey, THREE.CanvasTexture>();
const namedCanvasCache = new Map<string, HTMLCanvasElement>();
const namedTextureCache = new Map<string, THREE.CanvasTexture>();
const tiledTexturesByKey = new Map<TextureKey, Set<THREE.CanvasTexture>>();
const doorCanvasCache = new Map<string, HTMLCanvasElement>();
const doorTextureCache = new Map<string, THREE.CanvasTexture>();
const doorMaterialCache = new Map<string, THREE.MeshStandardMaterial>();
const thumbCache = new Map<string, string>();
const thumbDeps = new Map<TextureKey, Set<string>>();
const namedThumbDeps = new Map<string, Set<string>>();
const materialCache = new Map<string, THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[]>();
const cutoutNamedMatCache = new Map<string, THREE.MeshStandardMaterial>();

function registerThumbDep(key: TextureKey, baseId: string) {
  let set = thumbDeps.get(key);
  if (!set) {
    set = new Set();
    thumbDeps.set(key, set);
  }
  set.add(baseId);
}

function registerNamedThumbDep(texName: string, baseId: string) {
  let set = namedThumbDeps.get(texName);
  if (!set) {
    set = new Set();
    namedThumbDeps.set(texName, set);
  }
  set.add(baseId);
}

function getCanvasForPattern(key: TextureKey): HTMLCanvasElement {
  const existing = canvasCache.get(key);
  if (existing) {
    if (!isRealTexReady(key) && getRealTexName(key)) {
      ensureRealTexLoaded(key, () => upgradeCachedCanvas(key));
    }
    return existing;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (!tryDrawRealTex(ctx, key)) {
    const realName = getRealTexName(key);
    if (realName && !isNamedRealTexFailed(realName)) {
      // Never flash old fake procedural art for blocks that have an authentic Minecraft 26.3 PNG.
      ctx.clearRect(0, 0, 16, 16);
      ensureRealTexLoaded(key, () => upgradeCachedCanvas(key));
    } else {
      // Technical/entity blocks with no PNG in Minecraft 26.3 (or failed CDN fetch fallback).
      drawPattern(ctx, key);
    }
  }
  canvasCache.set(key, canvas);
  return canvas;
}

function upgradeCachedCanvas(key: TextureKey) {
  const canvas = canvasCache.get(key);
  if (canvas) {
    const ctx = canvas.getContext('2d')!;
    if (tryDrawRealTex(ctx, key)) {
      const tex = textureCache.get(key);
      if (tex) {
        applyCrispTextureFilter(tex, canvas);
        tex.needsUpdate = true;
      }
      const tiled = tiledTexturesByKey.get(key);
      if (tiled) {
        tiled.forEach((t) => {
          t.needsUpdate = true;
        });
      }
    }
  }
  const deps = thumbDeps.get(key);
  if (deps) {
    deps.forEach((baseId) => thumbCache.delete(baseId));
  }
}

function getCanvasForNamedTex(texName: string): HTMLCanvasElement {
  const existing = namedCanvasCache.get(texName);
  if (existing) {
    if (!isNamedRealTexReady(texName) && !isNamedRealTexFailed(texName)) {
      ensureNamedRealTex(texName, (img) => upgradeNamedCanvas(texName, img));
    }
    return existing;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (isNamedRealTexReady(texName)) {
    const real = getRealTexCanvas(texName);
    if (real) {
      if (real.width !== canvas.width || real.height !== canvas.height) {
        canvas.width = real.width;
        canvas.height = real.height;
      }
      const rctx = canvas.getContext('2d')!;
      rctx.imageSmoothingEnabled = false;
      rctx.clearRect(0, 0, canvas.width, canvas.height);
      rctx.drawImage(real, 0, 0);
    }
  } else if (isNamedRealTexFailed(texName)) {
    if (texName === 'tall_grass_bottom' || texName === 'tall_grass_top') {
      drawExtraRecipe(ctx, { kind: 'cross_plant', stem: '#5d9132', top: '#80b54a', accent: '#91bd59', style: 'grass' });
    } else if (texName === 'large_fern_bottom' || texName === 'large_fern_top') {
      drawExtraRecipe(ctx, { kind: 'cross_plant', stem: '#4a7a28', top: '#6ea33d', accent: '#91bd59', style: 'fern' });
    } else if (texName === 'tall_seagrass_bottom' || texName === 'tall_seagrass_top') {
      drawExtraRecipe(ctx, { kind: 'cross_plant', stem: '#2d7540', top: '#40a35a', accent: '#1e542c', style: 'grass' });
    } else {
      drawPattern(ctx, texName);
    }
  } else {
    ctx.clearRect(0, 0, 16, 16);
    ensureNamedRealTex(texName, (img) => upgradeNamedCanvas(texName, img));
  }
  namedCanvasCache.set(texName, canvas);
  return canvas;
}

function upgradeNamedCanvas(texName: string, img: HTMLImageElement) {
  const canvas = namedCanvasCache.get(texName);
  if (canvas) {
    const frameSize = Math.min(img.naturalWidth || 16, img.naturalHeight || 16);
    const targetSize = frameSize === 32 ? 32 : 16;
    if (canvas.width !== targetSize || canvas.height !== targetSize) {
      canvas.width = targetSize;
      canvas.height = targetSize;
    }
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    if (tryDrawNamedRealTex(ctx, texName, targetSize)) {
      const tex = namedTextureCache.get(texName);
      if (tex) {
        applyCrispTextureFilter(tex, canvas);
        tex.needsUpdate = true;
      }
    }
  }
  const deps = namedThumbDeps.get(texName);
  if (deps) {
    deps.forEach((baseId) => thumbCache.delete(baseId));
  }
}

function isCanvasOpaque(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const w = canvas.width;
  const h = canvas.height;
  if (w === 0 || h === 0) return false;
  try {
    const data = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function applyCrispTextureFilter(texture: THREE.CanvasTexture, canvas: HTMLCanvasElement): void {
  const opaque = isCanvasOpaque(canvas);
  texture.magFilter = THREE.NearestFilter;
  if (opaque) {
    texture.minFilter = THREE.NearestMipmapLinearFilter;
    texture.generateMipmaps = true;
  } else {
    // Keep alphaTest cutouts non-mipmapped so thin plant stems, leaves, and bars never vanish at distance
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
  }
}

export function getThreeTexture(key: TextureKey, maxAnisotropy = 4): THREE.CanvasTexture {
  const cached = textureCache.get(key);
  if (cached) {
    if (cached.anisotropy < maxAnisotropy) {
      cached.anisotropy = maxAnisotropy;
      cached.needsUpdate = true;
    }
    return cached;
  }

  const canvas = getCanvasForPattern(key);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  applyCrispTextureFilter(texture, canvas);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

function getThreeNamedTexture(texName: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const cached = namedTextureCache.get(texName);
  if (cached) {
    if (cached.anisotropy < maxAnisotropy) {
      cached.anisotropy = maxAnisotropy;
      cached.needsUpdate = true;
    }
    return cached;
  }

  const canvas = getCanvasForNamedTex(texName);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  applyCrispTextureFilter(texture, canvas);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  namedTextureCache.set(texName, texture);
  return texture;
}

function getNamedCutoutMaterial(
  texName: string,
  maxAnisotropy = 4,
  options?: {
    emissive?: boolean;
    emissiveColor?: string;
    emissiveIntensity?: number;
    polygonOffset?: boolean;
    roughness?: number;
    metalness?: number;
  },
): THREE.MeshStandardMaterial {
  const rawRoughness = options?.roughness ?? (options?.emissive ? 0.35 : 0.98);
  const metalness = options?.metalness ?? 0;
  const isMatte = metalness <= 0.25 && !options?.emissive;
  const roughness = isMatte ? Math.max(rawRoughness, 0.98) : rawRoughness;
  const cacheKey = `${texName}|${options?.emissive ? options.emissiveColor ?? 'w' : '0'}|${options?.polygonOffset ? '1' : '0'}|${roughness}|${metalness}`;
  const cached = cutoutNamedMatCache.get(cacheKey);
  if (cached) return cached;

  const map = getThreeNamedTexture(texName, maxAnisotropy);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness,
    metalness,
    envMapIntensity: metalness > 0.4 ? 0.48 : 0,
    alphaTest: 0.5,
    transparent: false,
    depthWrite: true,
    side: THREE.DoubleSide,
    polygonOffset: Boolean(options?.polygonOffset),
    polygonOffsetFactor: options?.polygonOffset ? -1 : 0,
    polygonOffsetUnits: options?.polygonOffset ? -1 : 0,
  });
  if (options?.emissive) {
    mat.emissive = new THREE.Color(options.emissiveColor ?? '#ffffff');
    mat.emissiveMap = map;
    mat.emissiveIntensity = options.emissiveIntensity ?? 0.9;
  }
  cutoutNamedMatCache.set(cacheKey, mat);
  return mat;
}

const opaqueNamedMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getNamedOpaqueMaterial(
  texName: string,
  maxAnisotropy = 4,
  options?: { roughness?: number; metalness?: number; emissive?: boolean; emissiveColor?: string; emissiveIntensity?: number },
): THREE.MeshStandardMaterial {
  const rawRoughness = options?.roughness ?? 0.98;
  const metalness = options?.metalness ?? 0;
  const isMatte = metalness <= 0.25 && !options?.emissive;
  const roughness = isMatte ? Math.max(rawRoughness, 0.98) : rawRoughness;
  const cacheKey = `${texName}|${roughness}|${metalness}|${options?.emissive ? options.emissiveColor ?? 'w' : '0'}`;
  const cached = opaqueNamedMatCache.get(cacheKey);
  if (cached) return cached;

  const map = getThreeNamedTexture(texName, maxAnisotropy);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness,
    metalness,
    envMapIntensity: metalness > 0.4 ? 0.48 : 0,
    side: THREE.FrontSide,
  });
  if (options?.emissive) {
    mat.emissive = new THREE.Color(options.emissiveColor ?? '#ffffff');
    mat.emissiveMap = map;
    mat.emissiveIntensity = options.emissiveIntensity ?? 0.85;
  }
  opaqueNamedMatCache.set(cacheKey, mat);
  return mat;
}

export function createTiledTexture(
  key: 'grass_top' | 'grass_side' | 'dirt' | 'ex_sp_water',
  repeatX: number,
  repeatY: number,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const canvas = getCanvasForPattern(key);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  let set = tiledTexturesByKey.get(key);
  if (!set) {
    set = new Set();
    tiledTexturesByKey.set(key, set);
  }
  set.add(texture);
  return texture;
}

function getRealDoorMaterial(baseId: string, def: BlockDefinition, maxAnisotropy: number): THREE.MeshStandardMaterial {
  const cached = doorMaterialCache.get(baseId);
  if (cached) return cached;

  let canvas = doorCanvasCache.get(baseId);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 32;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const real = tryDrawRealDoorCanvas(baseId);
    if (real) {
      ctx.drawImage(real, 0, 0);
    } else {
      ctx.clearRect(0, 0, 16, 32);
      ensureRealDoorLoaded(baseId, () => {
        const loaded = tryDrawRealDoorCanvas(baseId);
        const dc = doorCanvasCache.get(baseId);
        if (loaded && dc) {
          const dctx = dc.getContext('2d')!;
          dctx.clearRect(0, 0, 16, 32);
          dctx.drawImage(loaded, 0, 0);
          const dt = doorTextureCache.get(baseId);
          if (dt) dt.needsUpdate = true;
        }
        thumbCache.delete(baseId);
      });
    }
    doorCanvasCache.set(baseId, canvas);
  }

  let tex = doorTextureCache.get(baseId);
  if (!tex) {
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    doorTextureCache.set(baseId, tex);
  }

  const doorMetal = def.metalness ?? 0.0;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: doorMetal > 0.4 ? def.roughness ?? 0.34 : Math.max(def.roughness ?? 0.98, 0.98),
    metalness: doorMetal,
    envMapIntensity: doorMetal > 0.4 ? 0.48 : 0,
    alphaTest: 0.5,
    transparent: false,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  doorMaterialCache.set(baseId, mat);
  return mat;
}

function isFlatGroundOverlayId(baseId: string): boolean {
  const s = baseId.replace(/^minecraft:/, '');
  return (
    s === 'leaf_litter' ||
    s === 'wildflowers' ||
    s === 'pink_petals' ||
    s === 'sculk_vein' ||
    s === 'pale_moss_carpet' ||
    s === 'trip_wire' ||
    s === 'tripwire' ||
    s === 'waterlily' ||
    s === 'lily_pad' ||
    s === 'frogspawn' ||
    s === 'glow_lichen' ||
    s === 'resin_clump'
  );
}

function isShelfBlockId(baseId: string): boolean {
  const s = baseId.replace(/^minecraft:/, '');
  return s.startsWith('shelf_') || (s.endsWith('_shelf') && s !== 'chiseled_bookshelf');
}

function isCutoutBlockDef(def: BlockDefinition): boolean {
  const id = def.id;
  return (
    def.shape === 'cross' ||
    def.shape === 'trapdoor' ||
    def.shape === 'rail' ||
    def.shape === 'chain' ||
    def.shape === 'ladder' ||
    def.shape === 'door' ||
    isFlatGroundOverlayId(id) ||
    (def.shape === 'pane' && (id === 'minecraft:glass_pane' || id.endsWith('_bars') || id.includes('grate'))) ||
    id.endsWith('_leaves') ||
    id.endsWith('_grate') ||
    id.endsWith('_bars') ||
    id.endsWith('_fire') ||
    id === 'minecraft:fire' ||
    id === 'minecraft:brewing_stand' ||
    id.includes('spawner') ||
    id.includes('vault') ||
    id.includes('coral') ||
    id.includes('vine') ||
    id.includes('pink_petals') ||
    id.includes('glow_lichen') ||
    id.includes('resin_clump') ||
    id.includes('waterlily') ||
    id.includes('lily_pad') ||
    id.includes('frogspawn') ||
    id.includes('wildflowers') ||
    id.includes('leaf_litter') ||
    id.includes('barrier') ||
    id.includes('light_block') ||
    id.includes('azalea') ||
    id.includes('cobweb') ||
    id === 'minecraft:web' ||
    id.includes('sugar_cane') ||
    id === 'minecraft:reeds' ||
    id.includes('kelp') ||
    id.includes('seagrass') ||
    id.includes('dripstone') ||
    id === 'minecraft:mangrove_roots' ||
    (id.includes('roots') && !id.includes('muddy')) ||
    id.includes('bush') ||
    id.includes('dry_grass') ||
    id.includes('amethyst_bud') ||
    id === 'minecraft:amethyst_cluster' ||
    id === 'minecraft:cactus_flower' ||
    id === 'minecraft:scaffolding' ||
    id === 'minecraft:conduit' ||
    id === 'minecraft:redstone_wire' ||
    id === 'minecraft:bamboo_fence' ||
    id === 'minecraft:bamboo_fence_gate' ||
    id === 'minecraft:cake' ||
    id.endsWith('candle_cake')
  );
}

function makeMaterialFromMap(
  map: THREE.CanvasTexture,
  def: BlockDefinition,
): THREE.MeshStandardMaterial {
  const isCutout = isCutoutBlockDef(def);
  const isPortalLiquid =
    def.id === 'minecraft:portal' ||
    def.id === 'minecraft:nether_portal' ||
    def.id === 'minecraft:end_portal' ||
    def.id === 'minecraft:end_gateway';
  const isTranslucent =
    !isCutout &&
    (Boolean(def.transparent) ||
      def.id.includes('glass') ||
      def.id === 'minecraft:ice' ||
      def.id === 'minecraft:frosted_ice' ||
      def.id === 'minecraft:water' ||
      def.id === 'minecraft:flowing_water' ||
      def.id === 'minecraft:slime_block' ||
      def.id === 'minecraft:honey_block' ||
      isPortalLiquid);
  const isTrapdoor = def.shape === 'trapdoor';
  const isOverlay =
    def.shape === 'rail' ||
    def.shape === 'redstone_wire' ||
    def.shape === 'carpet' ||
    isFlatGroundOverlayId(def.id) ||
    isTrapdoor;
  const isGlassLike = def.id.includes('glass') || def.id === 'minecraft:ice' || def.id === 'minecraft:frosted_ice';

  let opacity = 1;
  if (isTranslucent) {
    if (def.id === 'minecraft:tinted_glass') opacity = 0.72;
    else if (def.id.includes('stained_glass')) opacity = 0.68;
    else if (isGlassLike) opacity = def.opacity ?? 0.62;
    else if (def.id.includes('water')) opacity = 0.76;
    else opacity = def.opacity ?? 0.85;
  }

  // Gently temper albedo on bright matte blocks (snow, sand, quartz, white wool/concrete, etc.)
  // so their authentic pixel grain stays sharp instead of clipping to pure white under sunlight.
  const idLower = def.id;
  let albedoTint: string | undefined;
  if (!def.emissive && !isGlassLike && (def.metalness ?? 0) < 0.35) {
    if (
      idLower.includes('snow') ||
      idLower.includes('white_concrete') ||
      idLower.includes('white_wool') ||
      idLower.includes('white_carpet') ||
      idLower.includes('white_terracotta') ||
      idLower.includes('white_glazed') ||
      idLower.includes('white_candle') ||
      idLower.includes('white_bed') ||
      idLower.includes('calcite') ||
      idLower.includes('quartz') ||
      idLower.includes('bone_block') ||
      idLower.includes('mushroom_stem')
    ) {
      albedoTint = '#d9dfe6';
    } else if (
      idLower === 'minecraft:sand' ||
      idLower.includes('sandstone') ||
      idLower.includes('pale_oak') ||
      idLower.includes('birch_planks') ||
      idLower.includes('birch_stairs') ||
      idLower.includes('birch_slab') ||
      idLower.includes('birch_fence') ||
      idLower.includes('birch_log') ||
      idLower.includes('end_stone') ||
      idLower.includes('diorite') ||
      idLower.includes('smooth_stone') ||
      idLower.includes('cake')
    ) {
      albedoTint = '#e4ddd0';
    } else {
      albedoTint = '#f2f2f2';
    }
  }

  const isLeaves = def.id.endsWith('_leaves');
  const blockMetal = def.metalness ?? 0.0;
  const isIceLike = def.id === 'minecraft:ice' || def.id === 'minecraft:packed_ice' || def.id === 'minecraft:blue_ice';
  const isGlossyBlock = isGlassLike || isIceLike || blockMetal > 0.25;
  const mat = new THREE.MeshStandardMaterial({
    map,
    color: albedoTint,
    roughness: isGlossyBlock
      ? def.roughness ?? (isGlassLike ? 0.2 : 0.35)
      : Math.max(def.roughness ?? 0.98, 0.98),
    metalness: blockMetal,
    envMapIntensity: blockMetal > 0.4 ? 0.48 : isGlassLike || isIceLike ? 0.24 : 0,
    transparent: isTranslucent,
    opacity,
    alphaTest: isCutout ? 0.5 : 0,
    depthWrite: !isTranslucent,
    // Cutout flat/hollow blocks (incl. trapdoors, fences & bars) need DoubleSide so inner edges remain visible.
    // Closed glass pane boxes and full leaf cubes use FrontSide to avoid double-blending and Z-fighting.
    side: isCutout && !isLeaves && def.id !== 'minecraft:glass_pane' ? THREE.DoubleSide : THREE.FrontSide,
    polygonOffset: isOverlay,
    polygonOffsetFactor: isOverlay ? -1 : 0,
    polygonOffsetUnits: isOverlay ? -1 : 0,
  });
  const isEmissiveLava = def.id === 'minecraft:lava' || def.id === 'minecraft:flowing_lava';
  const isEmissiveFire = def.id === 'minecraft:fire' || def.id === 'minecraft:soul_fire';
  if (isEmissiveFire) {
    mat.emissive = new THREE.Color(def.id === 'minecraft:soul_fire' ? '#3eeeff' : '#ffaa33');
    mat.emissiveMap = map;
    mat.emissiveIntensity = 0.9;
  } else if (isEmissiveLava) {
    mat.emissive = new THREE.Color('#ff6a00');
    mat.emissiveMap = map;
    mat.emissiveIntensity = 0.72;
  } else if (def.emissive && def.emissiveColor) {
    mat.emissive = new THREE.Color(def.emissiveColor);
    mat.emissiveMap = map;
    mat.emissiveIntensity = 0.38;
  }
  return mat;
}

function makeMaterialForKey(
  key: TextureKey,
  def: BlockDefinition,
  maxAnisotropy: number,
): THREE.MeshStandardMaterial {
  return makeMaterialFromMap(getThreeTexture(key, maxAnisotropy), def);
}

function makeMaterialForNamed(
  texName: string,
  def: BlockDefinition,
  maxAnisotropy: number,
): THREE.MeshStandardMaterial {
  return makeMaterialFromMap(getThreeNamedTexture(texName, maxAnisotropy), def);
}

export function getBlockMaterial(
  rawId: string,
  maxAnisotropy = 4,
): THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] {
  const { baseId } = parseBlockSpec(rawId);
  const cached = materialCache.get(baseId);
  if (cached) return cached;

  const def = resolveBlockDef(baseId);

  // Authentic per-block Minecraft 26.3 texture override takes highest priority
  const realFaces = getBlockRealFaces(baseId);
  if (realFaces) {
    const sideName = realFaces.side ?? realFaces.top ?? realFaces.front;
    if (sideName) {
      const topName = realFaces.top ?? sideName;
      const botName = realFaces.bottom ?? topName;
      const frontName = realFaces.front ?? sideName;
      const backName = realFaces.back ?? sideName;
      const needsMulti =
        topName !== sideName || botName !== sideName || frontName !== sideName || backName !== sideName;
      if (!needsMulti) {
        const single = makeMaterialForNamed(sideName, def, maxAnisotropy);
        materialCache.set(baseId, single);
        return single;
      }
      const sideMat = makeMaterialForNamed(sideName, def, maxAnisotropy);
      const topMat = makeMaterialForNamed(topName, def, maxAnisotropy);
      const botMat = botName === topName ? topMat : makeMaterialForNamed(botName, def, maxAnisotropy);
      const frontMat = frontName === sideName ? sideMat : makeMaterialForNamed(frontName, def, maxAnisotropy);
      const backMat =
        backName === sideName
          ? sideMat
          : backName === frontName
          ? frontMat
          : backName === botName
          ? botMat
          : makeMaterialForNamed(backName, def, maxAnisotropy);
      const faces = [sideMat, sideMat, topMat, botMat, frontMat, backMat];
      materialCache.set(baseId, faces);
      return faces;
    }
  }

  const needsMultiFace =
    def.topPattern !== def.sidePattern ||
    (def.bottomPattern && def.bottomPattern !== def.sidePattern) ||
    Boolean(def.frontPattern);

  if (!needsMultiFace) {
    const single = makeMaterialForKey(def.sidePattern, def, maxAnisotropy);
    materialCache.set(baseId, single);
    return single;
  }

  const sideMat = makeMaterialForKey(def.sidePattern, def, maxAnisotropy);
  const topMat = makeMaterialForKey(def.topPattern, def, maxAnisotropy);
  const bottomMat = def.bottomPattern ? makeMaterialForKey(def.bottomPattern, def, maxAnisotropy) : topMat;
  const frontMat = def.frontPattern ? makeMaterialForKey(def.frontPattern, def, maxAnisotropy) : sideMat;

  const faces = [sideMat, sideMat, topMat, bottomMat, frontMat, sideMat];
  materialCache.set(baseId, faces);
  return faces;
}

// Helper that creates a BoxGeometry with crisp 1:1 block-scaled UVs (no stretched textures on stairs/slabs/fences/walls)
function makeScaledBox(w: number, h: number, d: number): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  // Face order: +x (d,h), -x (d,h), +y (w,d), -y (w,d), +z (w,h), -z (w,h)
  const dims: Array<[number, number]> = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = dims[f];
    const base = f * 4;
    for (let v = 0; v < 4; v++) {
      uv.setXY(base + v, uv.getX(base + v) * su, uv.getY(base + v) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// Shared reusable geometries
const SHARED_UNIT_GEO = new THREE.BoxGeometry(1, 1, 1);
const SHARED_LIQUID_FACE_FULL_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_STAIR_BOTTOM_GEO = makeScaledBox(1, 0.5, 1);
const SHARED_STAIR_TOP_GEO = makeScaledBox(1, 0.5, 0.5);
const SHARED_STAIR_QUAD_GEO = makeScaledBox(0.5, 0.5, 0.5);
const SHARED_BED_BASE_GEO = new THREE.BoxGeometry(0.96, 0.18, 1.94);
const SHARED_BED_BLANKET_GEO = new THREE.BoxGeometry(0.98, 0.21, 1.50);
const SHARED_BED_HEAD_SHEET_GEO = new THREE.BoxGeometry(0.98, 0.21, 0.46);
const SHARED_BED_PILLOW_GEO = new THREE.BoxGeometry(0.84, 0.06, 0.30);
const SHARED_BED_LEG_GEO = new THREE.BoxGeometry(0.18, 0.18, 0.18);
const SHARED_TORCH_STICK_GEO = new THREE.BoxGeometry(0.14, 0.62, 0.14);
const SHARED_TORCH_FLAME_GEO = new THREE.BoxGeometry(0.18, 0.2, 0.18);
const SHARED_LANTERN_BODY_GEO = new THREE.BoxGeometry(0.38, 0.42, 0.38);
const SHARED_LANTERN_CORE_GEO = new THREE.BoxGeometry(0.28, 0.32, 0.28);
const SHARED_LANTERN_CAP_GEO = new THREE.BoxGeometry(0.42, 0.08, 0.42);
const SHARED_LANTERN_RING_GEO = new THREE.BoxGeometry(0.18, 0.14, 0.06);
const SHARED_LANTERN_BAR_GEO = new THREE.BoxGeometry(0.05, 0.42, 0.05);
const SHARED_CHEST_BASE_GEO = new THREE.BoxGeometry(0.86, 0.56, 0.86);
const SHARED_CHEST_LID_GEO = new THREE.BoxGeometry(0.86, 0.28, 0.86);
const SHARED_CHEST_RIM_GEO = new THREE.BoxGeometry(0.88, 0.05, 0.88);
const SHARED_CHEST_HALF_BASE_GEO = new THREE.BoxGeometry(0.93, 0.56, 0.86);
const SHARED_CHEST_HALF_LID_GEO = new THREE.BoxGeometry(0.93, 0.28, 0.86);
const SHARED_CHEST_HALF_RIM_GEO = new THREE.BoxGeometry(0.94, 0.05, 0.88);
const SHARED_CHEST_LATCH_GEO = new THREE.BoxGeometry(0.14, 0.22, 0.08);
const SHARED_DOOR_SLAB_GEO = (() => {
  // Tiny 0.002 inset eliminates coplanar z-fighting against flush doorframe, wall, and floor blocks
  const g = new THREE.BoxGeometry(0.996, 1.996, 0.178);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Thin edge faces sample crisp 3px border strip from 16x32 door sheet instead of squishing full door front.
  const setRect = (faceIdx: number, x1: number, y1: number, x2: number, y2: number, tw: number, th: number) => {
    const u0 = x1 / tw;
    const u1 = x2 / tw;
    const v0 = 1 - y2 / th;
    const v1 = 1 - y1 / th;
    const base = faceIdx * 4;
    uv.setXY(base + 0, u0, v1);
    uv.setXY(base + 1, u1, v1);
    uv.setXY(base + 2, u0, v0);
    uv.setXY(base + 3, u1, v0);
  };
  setRect(0, 0, 0, 3, 32, 16, 32); // +x edge
  setRect(1, 13, 0, 16, 32, 16, 32); // -x edge
  setRect(2, 0, 0, 16, 3, 16, 32); // +y top edge
  setRect(3, 0, 29, 16, 32, 16, 32); // -y bottom edge
  uv.needsUpdate = true;
  return g;
})();
const SHARED_DOOR_PROXY_GEO = new THREE.BoxGeometry(1, 2, 1);
const SHARED_BUTTON_GEO = makeScaledBox(6 / 16, 2 / 16, 4 / 16);
const SHARED_PLATE_GEO = makeScaledBox(0.88, 0.08, 0.88);
const SHARED_LEVER_BASE_GEO = new THREE.BoxGeometry(0.38, 0.18, 0.48);
const SHARED_LEVER_ROD_GEO = new THREE.BoxGeometry(0.12, 0.62, 0.12);
const SHARED_WIRE_BAR_GEO = new THREE.BoxGeometry(0.92, 0.05, 0.16);
const SHARED_REDSTONE_BASE_GEO = new THREE.BoxGeometry(1, 0.14, 1);
const SHARED_MINI_TORCH_GEO = new THREE.BoxGeometry(0.12, 0.28, 0.12);
const SHARED_HOPPER_TOP_GEO = new THREE.BoxGeometry(0.96, 0.36, 0.96);
const SHARED_HOPPER_MID_GEO = new THREE.BoxGeometry(0.56, 0.34, 0.56);
const SHARED_HOPPER_BOT_GEO = new THREE.BoxGeometry(0.28, 0.3, 0.28);
const SHARED_SLAB_GEO = makeScaledBox(1, 0.5, 1);
const SHARED_CARPET_GEO = makeScaledBox(1, 0.07, 1);
// Exact Minecraft trapdoor thickness (3/16 = 0.1875) so side UVs sample 3 crisp opaque integer pixels (no row shimmer).
const SHARED_TRAPDOOR_GEO = makeScaledBox(1, 3 / 16, 1);
const SHARED_PANE_POST_GEO = makeScaledBox(0.125, 1, 0.125);
const SHARED_PANE_ARM_Z_GEO = makeScaledBox(0.125, 1, 0.4375);
const SHARED_PANE_ARM_X_GEO = makeScaledBox(0.4375, 1, 0.125);
const SHARED_RAIL_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_RAIL_SLOPE_GEO = new THREE.PlaneGeometry(1, Math.SQRT2);
const SHARED_CROSS_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_FENCE_POST_GEO = makeScaledBox(0.25, 1, 0.25);
const SHARED_FENCE_ARM_Z_GEO = makeScaledBox(0.125, 0.1875, 0.375);
const SHARED_FENCE_ARM_X_GEO = makeScaledBox(0.375, 0.1875, 0.125);
const SHARED_GATE_POST_GEO = makeScaledBox(0.125, 0.6875, 0.125);
const SHARED_GATE_DOOR_GEO = makeScaledBox(0.75, 0.5, 0.125);
// Official Minecraft 26.3 custom_fence_post / custom_fence_side / template_custom_fence_gate UVs for bamboo fence & gate
const SHARED_BAMBOO_FENCE_POST_GEO = makeUVBox(4, 16, 4, {
  px: [0, 0, 4, 16], nx: [0, 0, 4, 16],
  pz: [0, 0, 4, 16], nz: [0, 0, 4, 16],
  py: [4, 0, 8, 4], ny: [4, 0, 8, 4],
});
const SHARED_BAMBOO_FENCE_ARM_Z_GEO = makeUVBox(2, 3, 9, {
  px: [4, 4, 13, 7], nx: [4, 4, 13, 7],
  pz: [13, 4, 15, 7], nz: [13, 4, 15, 7],
  py: [13, 7, 15, 16], ny: [13, 7, 15, 16],
});
const SHARED_BAMBOO_FENCE_ARM_X_GEO = (() => {
  const g = makeUVBox(9, 3, 2, {
    px: [13, 4, 15, 7], nx: [13, 4, 15, 7],
    pz: [4, 4, 13, 7], nz: [4, 4, 13, 7],
  });
  setBoxFaceUVRot(g, 2, 13, 7, 15, 16, 270);
  setBoxFaceUVRot(g, 3, 13, 7, 15, 16, 90);
  return g;
})();
const SHARED_BAMBOO_GATE_POST_L_GEO = makeUVBox(2, 11, 2, {
  px: [14, 2, 16, 13], nx: [14, 2, 16, 13],
  pz: [14, 2, 16, 13], nz: [14, 2, 16, 13],
  py: [14, 0, 16, 2], ny: [16, 13, 14, 15],
});
const SHARED_BAMBOO_GATE_POST_R_GEO = makeUVBox(2, 11, 2, {
  px: [0, 2, 2, 13], nx: [0, 2, 2, 13],
  pz: [0, 2, 2, 13], nz: [0, 2, 2, 13],
  py: [0, 0, 2, 2], ny: [2, 13, 0, 15],
});
const SHARED_BAMBOO_GATE_INNER_L_GEO = makeUVBox(2, 9, 2, {
  px: [8, 3, 10, 12], nx: [8, 3, 10, 12],
  pz: [6, 3, 8, 12], nz: [8, 3, 10, 12],
  py: [8, 1, 10, 3], ny: [8, 14, 10, 12],
});
const SHARED_BAMBOO_GATE_INNER_R_GEO = makeUVBox(2, 9, 2, {
  px: [6, 3, 8, 12], nx: [6, 3, 8, 12],
  pz: [8, 3, 10, 12], nz: [6, 3, 8, 12],
  py: [6, 1, 8, 3], ny: [6, 14, 8, 12],
});
const SHARED_BAMBOO_GATE_BAR_L_GEO = makeUVBox(4, 3, 2, {
  px: [10, 3, 12, 6], nx: [12, 3, 14, 6],
  pz: [10, 9, 14, 12], nz: [10, 3, 14, 6],
  py: [10, 1, 14, 3], ny: [10, 14, 14, 12],
});
const SHARED_BAMBOO_GATE_BAR_R_GEO = makeUVBox(4, 3, 2, {
  px: [2, 3, 4, 6], nx: [4, 3, 6, 6],
  pz: [2, 9, 6, 12], nz: [2, 3, 6, 6],
  py: [2, 1, 6, 3], ny: [2, 14, 6, 12],
});
const SHARED_WALL_POST_GEO = makeScaledBox(0.5, 1, 0.5);
const SHARED_WALL_ARM_POST_Z_GEO = makeScaledBox(0.375, 0.875, 0.25);
const SHARED_WALL_ARM_POST_X_GEO = makeScaledBox(0.25, 0.875, 0.375);
const SHARED_WALL_STRAIGHT_Z_GEO = makeScaledBox(0.375, 0.875, 1);
const SHARED_WALL_STRAIGHT_X_GEO = makeScaledBox(1, 0.875, 0.375);
const SHARED_CANDLE_GEO = new THREE.BoxGeometry(0.16, 0.44, 0.16);
const SHARED_CANDLE_FLAME_GEO = new THREE.BoxGeometry(0.08, 0.12, 0.08);
const SHARED_CHAIN_GEO = new THREE.BoxGeometry(0.18, 1, 0.18);
const SHARED_END_ROD_BASE_GEO = new THREE.BoxGeometry(0.28, 0.12, 0.28);
const SHARED_END_ROD_SHAFT_GEO = new THREE.BoxGeometry(0.14, 0.88, 0.14);
const SHARED_ROD_GEO = new THREE.BoxGeometry(0.14, 0.85, 0.14);
const SHARED_ROD_TIP_GEO = new THREE.BoxGeometry(0.26, 0.24, 0.26);
const SHARED_CAULDRON_WALL_GEO = new THREE.BoxGeometry(1, 0.92, 0.14);
const SHARED_CAULDRON_BASE_GEO = new THREE.BoxGeometry(0.92, 0.16, 0.92);
const SHARED_ANVIL_BASE_GEO = new THREE.BoxGeometry(0.78, 0.26, 0.78);
const SHARED_ANVIL_MID_GEO = new THREE.BoxGeometry(0.46, 0.34, 0.58);
const SHARED_ANVIL_TOP_GEO = new THREE.BoxGeometry(0.68, 0.38, 0.96);
const SHARED_POT_GEO = new THREE.BoxGeometry(0.4, 0.4, 0.4);
const SHARED_CACTUS_GEO = new THREE.BoxGeometry(0.875, 1, 0.875);
const SHARED_BANNER_POLE_GEO = new THREE.BoxGeometry(0.1, 1.5, 0.1);
const SHARED_BANNER_CLOTH_GEO = new THREE.BoxGeometry(0.84, 1.24, 0.08);
const SHARED_SIGN_POST_GEO = new THREE.BoxGeometry(0.12, 0.62, 0.12);
const SHARED_SIGN_BOARD_GEO = new THREE.BoxGeometry(0.94, 0.52, 0.1);
const SHARED_HEAD_GEO = new THREE.BoxGeometry(0.56, 0.56, 0.56);
const SHARED_CAMPFIRE_LOG_GEO = new THREE.BoxGeometry(0.94, 0.18, 0.22);
const SHARED_LADDER_GEO = new THREE.PlaneGeometry(0.96, 1);
const SHARED_VINE_PLANE_GEO = new THREE.PlaneGeometry(1, 1);

const SHARED_PROXY_MAT = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
  colorWrite: false,
});

// Exact official Minecraft template_azalea.json geometries
const SHARED_AZALEA_TOP_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_AZALEA_SIDE_GEO = (() => {
  const g = new THREE.PlaneGeometry(1, 11 / 16);
  // Official UV [0, 0, 16, 11] — top 11px of the 16px azalea_side texture
  const uv = g.attributes.uv as THREE.BufferAttribute;
  uv.setXY(0, 0, 1);
  uv.setXY(1, 1, 1);
  uv.setXY(2, 0, 5 / 16);
  uv.setXY(3, 1, 5 / 16);
  uv.needsUpdate = true;
  return g;
})();
const SHARED_AZALEA_STEM_GEO = new THREE.PlaneGeometry(Math.SQRT2 * 0.99, 15.9 / 16);
const SHARED_GROUND_OVERLAY_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_REDSTONE_SIDE_GEO = (() => {
  const g = new THREE.PlaneGeometry(1, 0.5);
  // Match vanilla redstone_dust_side.json UV [0, 0, 16, 8]
  const uv = g.attributes.uv as THREE.BufferAttribute;
  uv.setXY(0, 0, 1);
  uv.setXY(1, 1, 1);
  uv.setXY(2, 0, 0.5);
  uv.setXY(3, 1, 0.5);
  uv.needsUpdate = true;
  return g;
})();
const SHARED_REDSTONE_UP_GEO = new THREE.PlaneGeometry(1, 1 + 0.016);
const SHARED_DRY_GRASS_SHORT_GEO = new THREE.PlaneGeometry(0.95, 0.72);
const SHARED_DRY_GRASS_TALL_GEO = new THREE.PlaneGeometry(0.95, 1.0);
const SHARED_CACTUS_FLOWER_GEO = new THREE.PlaneGeometry(0.88, 0.62);
const SHARED_FIRE_PLANE_GEO = new THREE.PlaneGeometry(0.96, 1.0);
const SHARED_TORCH_PLANE_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_BREWING_BASE_GEO = new THREE.BoxGeometry(0.875, 0.125, 0.875);
const SHARED_BREWING_PLANE_GEO = new THREE.PlaneGeometry(0.96, 0.96);
const SHARED_POT_EXACT_GEO = new THREE.BoxGeometry(0.375, 0.375, 0.375);
const SHARED_POTTED_PLANT_GEO = new THREE.PlaneGeometry(0.75, 0.75);
// Authentic vanilla potted_cactus.json element (4x12x4) resting on dirt at y=4..16px
const SHARED_POTTED_CACTUS_GEO = (() => {
  const g = new THREE.BoxGeometry(4 / 16, 12 / 16, 4 / 16);
  // Crop strictly inside the 14px cactus body so the outer spines & ribs stay crisp
  setBoxFaceUV(g, 0, 1, 0, 15, 16); // +x
  setBoxFaceUV(g, 1, 1, 0, 15, 16); // -x
  setBoxFaceUV(g, 2, 1, 1, 15, 15); // +y
  setBoxFaceUV(g, 3, 1, 1, 15, 15); // -y
  setBoxFaceUV(g, 4, 1, 0, 15, 16); // +z
  setBoxFaceUV(g, 5, 1, 0, 15, 16); // -z
  return g;
})();
// Authentic vanilla potted_bamboo.json stalk (2x12x2) + crossed leaves resting on dirt at y=4..16px
const SHARED_POTTED_BAMBOO_STALK_GEO = (() => {
  const g = new THREE.BoxGeometry(2 / 16, 12 / 16, 2 / 16);
  setBoxFaceUV(g, 0, 0, 0, 3, 16); // +x
  setBoxFaceUV(g, 1, 0, 0, 3, 16); // -x
  setBoxFaceUV(g, 2, 13, 0, 16, 3); // +y
  setBoxFaceUV(g, 3, 13, 4, 16, 7); // -y
  setBoxFaceUV(g, 4, 0, 0, 3, 16); // +z
  setBoxFaceUV(g, 5, 0, 0, 3, 16); // -z
  return g;
})();
const SHARED_POTTED_BAMBOO_LEAF_GEO = new THREE.PlaneGeometry(10 / 16, 10 / 16);
function setBoxFaceUV(
  geo: THREE.BoxGeometry,
  faceIdx: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  texSize = 16,
) {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const u0 = x1 / texSize;
  const u1 = x2 / texSize;
  const v0 = 1 - y2 / texSize;
  const v1 = 1 - y1 / texSize;
  const base = faceIdx * 4;
  // Three.js BoxGeometry vertex order per face: top-left, top-right, bottom-left, bottom-right
  uv.setXY(base + 0, u0, v1);
  uv.setXY(base + 1, u1, v1);
  uv.setXY(base + 2, u0, v0);
  uv.setXY(base + 3, u1, v0);
  uv.needsUpdate = true;
}

function setBoxFaceUVRot90(
  geo: THREE.BoxGeometry,
  faceIdx: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  texSize = 16,
) {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const u0 = x1 / texSize;
  const u1 = x2 / texSize;
  const v0 = 1 - y2 / texSize;
  const v1 = 1 - y1 / texSize;
  const base = faceIdx * 4;
  // Rotates a vertical 2xN strip (x1..x2, y1..y2) to run horizontally along X on top/bottom faces.
  uv.setXY(base + 0, u0, v1);
  uv.setXY(base + 1, u0, v0);
  uv.setXY(base + 2, u1, v1);
  uv.setXY(base + 3, u1, v0);
  uv.needsUpdate = true;
}

function setPlaneUV(
  geo: THREE.PlaneGeometry,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  texSize = 16,
) {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const u0 = x1 / texSize;
  const u1 = x2 / texSize;
  const v0 = 1 - y2 / texSize;
  const v1 = 1 - y1 / texSize;
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  uv.needsUpdate = true;
}

// Exact vanilla Minecraft bamboo1_age1.json (3x16x3 stalk) + bamboo_large_leaves.json
const SHARED_BAMBOO_STALK_GEO = (() => {
  const g = new THREE.BoxGeometry(3 / 16, 1, 3 / 16);
  setBoxFaceUV(g, 0, 0, 0, 3, 16); // +x
  setBoxFaceUV(g, 1, 0, 0, 3, 16); // -x
  setBoxFaceUV(g, 2, 13, 0, 16, 3); // +y
  setBoxFaceUV(g, 3, 13, 4, 16, 7); // -y
  setBoxFaceUV(g, 4, 0, 0, 3, 16); // +z
  setBoxFaceUV(g, 5, 0, 0, 3, 16); // -z
  return g;
})();
const SHARED_BAMBOO_LEAVES_GEO = new THREE.PlaneGeometry(14.4 / 16, 1);

// Exact vanilla Minecraft cocoa_stage2.json (8x9x8 pod + 4x4 hanging stem)
const SHARED_COCOA_POD_GEO = (() => {
  const g = new THREE.BoxGeometry(8 / 16, 9 / 16, 8 / 16);
  setBoxFaceUV(g, 0, 8, 4, 16, 13); // +x
  setBoxFaceUV(g, 1, 8, 4, 16, 13); // -x
  setBoxFaceUV(g, 2, 0, 0, 8, 8); // +y
  setBoxFaceUV(g, 3, 0, 0, 8, 8); // -y
  setBoxFaceUV(g, 4, 8, 4, 16, 13); // +z
  setBoxFaceUV(g, 5, 8, 4, 16, 13); // -z
  return g;
})();
const SHARED_COCOA_STEM_GEO = (() => {
  const g = new THREE.PlaneGeometry(4 / 16, 4 / 16);
  setPlaneUV(g, 12, 0, 16, 4);
  return g;
})();

const SHARED_VANILLA_LANTERN_BODY_GEO = new THREE.BoxGeometry(0.375, 0.4375, 0.375);
const SHARED_VANILLA_LANTERN_CAP_GEO = new THREE.BoxGeometry(0.25, 0.125, 0.25);

// Helper to build a BoxGeometry with per-face UV rectangles in 16x16 pixel coordinates.
// faceIdx order in Three.js BoxGeometry: 0:+x(east), 1:-x(west), 2:+y(up), 3:-y(down), 4:+z(south), 5:-z(north)
function makeUVBox(
  sx: number,
  sy: number,
  sz: number,
  uvs: {
    px?: [number, number, number, number];
    nx?: [number, number, number, number];
    py?: [number, number, number, number];
    ny?: [number, number, number, number];
    pz?: [number, number, number, number];
    nz?: [number, number, number, number];
  },
): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(sx / 16, sy / 16, sz / 16);
  if (uvs.px) setBoxFaceUV(g, 0, ...uvs.px);
  if (uvs.nx) setBoxFaceUV(g, 1, ...uvs.nx);
  if (uvs.py) setBoxFaceUV(g, 2, ...uvs.py);
  if (uvs.ny) setBoxFaceUV(g, 3, ...uvs.ny);
  if (uvs.pz) setBoxFaceUV(g, 4, ...uvs.pz);
  if (uvs.nz) setBoxFaceUV(g, 5, ...uvs.nz);
  return g;
}

// Authentic Minecraft template_shelf_body.json + template_shelf_unpowered.json geometry (32x32 *_shelf.png sheet)
// Rotated so local -Z is the wall back (flush at z = -0.5) and local +Z is the open recessed front facing the viewer.
const SHARED_SHELF_BODY_GEO = makeUVBox(16, 16, 3, {
  px: [14.5, 0, 16, 8],   // MC west
  nx: [8, 0, 9.5, 8],     // MC east
  py: [8, 3.5, 16, 5],    // MC up
  ny: [8, 4.5, 16, 6],    // MC down
  pz: [8, 0, 16, 8],      // behind recessed panel (clean planks, no stretch)
  nz: [8, 0, 16, 8],      // MC south (back wall)
});
const SHARED_SHELF_BOTTOM_GEO = makeUVBox(16, 4, 2, {
  px: [5.5, 6, 6.5, 8],   // MC west
  nx: [1.5, 6, 2.5, 8],   // MC east
  py: [8, 3.5, 16, 4.5],  // MC up (inner shelf floor)
  ny: [8, 3.5, 16, 4.5],  // MC down
  pz: [0, 6, 8, 8],       // MC north (bottom front lip)
  nz: [0, 0, 8, 1],       // MC south (inner seam)
});
const SHARED_SHELF_TOP_GEO = makeUVBox(16, 4, 2, {
  px: [5.5, 0, 6.5, 2],   // MC west
  nx: [1.5, 0, 2.5, 2],   // MC east
  py: [8, 5, 16, 6],      // MC up
  ny: [8, 5, 16, 6],      // MC down (underside of top lip)
  pz: [0, 0, 8, 2],       // MC north (top front lip)
  nz: [0, 0, 8, 1],       // MC south (inner seam)
});
const SHARED_SHELF_RECESS_GEO = (() => {
  const g = new THREE.PlaneGeometry(1, 8 / 16);
  setPlaneUV(g, 0, 2, 8, 6);
  return g;
})();

// Exact vanilla Minecraft 26.3 geometries (from official models/block/*.json)
const SHARED_HEAVY_CORE_GEO = makeUVBox(8, 8, 8, {
  px: [0, 8, 8, 16], nx: [0, 8, 8, 16],
  py: [0, 0, 8, 8], ny: [8, 0, 16, 8],
  pz: [0, 8, 8, 16], nz: [0, 8, 8, 16],
});
const SHARED_STONECUTTER_BASE_GEO = makeUVBox(16, 9, 16, {
  px: [0, 7, 16, 16], nx: [0, 7, 16, 16],
  py: [0, 0, 16, 16], ny: [0, 0, 16, 16],
  pz: [0, 7, 16, 16], nz: [0, 7, 16, 16],
});
const SHARED_STONECUTTER_SAW_GEO = (() => {
  const g = new THREE.PlaneGeometry(14 / 16, 7 / 16);
  setPlaneUV(g, 1, 9, 15, 16);
  return g;
})();
const SHARED_CAKE_GEO = makeUVBox(14, 8, 14, {
  px: [1, 8, 15, 16], nx: [1, 8, 15, 16],
  py: [1, 1, 15, 15], ny: [1, 1, 15, 15],
  pz: [1, 8, 15, 16], nz: [1, 8, 15, 16],
});
const SHARED_GRINDSTONE_LEG_GEO = new THREE.BoxGeometry(2 / 16, 7 / 16, 4 / 16);
const SHARED_GRINDSTONE_BRACKET_GEO = makeUVBox(2, 6, 6, {
  px: [0, 0, 6, 6], nx: [0, 0, 6, 6],
  py: [0, 0, 2, 6], ny: [0, 0, 2, 6],
  pz: [0, 0, 2, 6], nz: [0, 0, 2, 6],
});
const SHARED_GRINDSTONE_WHEEL_GEO = makeUVBox(8, 12, 12, {
  px: [0, 0, 12, 12], nx: [0, 0, 12, 12],
  py: [0, 0, 8, 12], ny: [0, 0, 8, 12],
  pz: [0, 0, 8, 12], nz: [0, 0, 8, 12],
});
const SHARED_LECTERN_BASE_GEO = makeUVBox(16, 2, 16, {
  px: [0, 6, 16, 8], nx: [0, 6, 16, 8],
  py: [0, 0, 16, 16], ny: [0, 0, 16, 16],
  pz: [0, 6, 16, 8], nz: [0, 14, 16, 16],
});
function setBoxFaceUVRot(
  geo: THREE.BoxGeometry,
  faceIdx: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rotDeg: 0 | 90 | 180 | 270,
  texSize = 16,
) {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const u0 = x1 / texSize;
  const u1 = x2 / texSize;
  const v0 = 1 - y2 / texSize;
  const v1 = 1 - y1 / texSize;
  const base = faceIdx * 4;
  if (rotDeg === 0) {
    uv.setXY(base + 0, u0, v1);
    uv.setXY(base + 1, u1, v1);
    uv.setXY(base + 2, u0, v0);
    uv.setXY(base + 3, u1, v0);
  } else if (rotDeg === 90) {
    uv.setXY(base + 0, u0, v0);
    uv.setXY(base + 1, u0, v1);
    uv.setXY(base + 2, u1, v0);
    uv.setXY(base + 3, u1, v1);
  } else if (rotDeg === 180) {
    uv.setXY(base + 0, u1, v0);
    uv.setXY(base + 1, u0, v0);
    uv.setXY(base + 2, u1, v1);
    uv.setXY(base + 3, u0, v1);
  } else {
    uv.setXY(base + 0, u1, v1);
    uv.setXY(base + 1, u1, v0);
    uv.setXY(base + 2, u0, v1);
    uv.setXY(base + 3, u0, v0);
  }
  uv.needsUpdate = true;
}

// Exact vanilla template_piston.json UV orientation:
// +Z (face 4) = platform (piston_top / piston_top_sticky), -Z (face 5) = bottom (piston_bottom),
// all 4 sides (+X, -X, +Y, -Y) = piston_side with top 4px wooden lip flush against +Z.
const SHARED_PISTON_GEO = (() => {
  const g = new THREE.BoxGeometry(1, 1, 1);
  setBoxFaceUVRot(g, 0, 0, 0, 16, 16, 270); // +X
  setBoxFaceUVRot(g, 1, 0, 0, 16, 16, 90);  // -X
  setBoxFaceUVRot(g, 2, 0, 0, 16, 16, 180); // +Y
  setBoxFaceUVRot(g, 3, 0, 0, 16, 16, 0);   // -Y
  return g;
})();

const SHARED_LECTERN_POST_GEO = (() => {
  const g = makeUVBox(8, 13, 8, {
    pz: [8, 3, 16, 16], nz: [0, 0, 8, 13],
  });
  setBoxFaceUVRot(g, 0, 2, 16, 15, 8, 90); // east (+x)
  setBoxFaceUVRot(g, 1, 2, 8, 15, 16, 90); // west (-x)
  return g;
})();
const SHARED_LECTERN_TOP_GEO = makeUVBox(15.96, 4, 13, {
  px: [0, 4, 13, 8], nx: [0, 4, 13, 8],
  py: [0, 1, 16, 14], ny: [0, 0, 16, 13],
  pz: [0, 4, 16, 8], nz: [0, 0, 16, 4],
});
const SHARED_ENCHANTING_GEO = makeUVBox(16, 12, 16, {
  px: [0, 4, 16, 16], nx: [0, 4, 16, 16],
  py: [0, 0, 16, 16], ny: [0, 0, 16, 16],
  pz: [0, 4, 16, 16], nz: [0, 4, 16, 16],
});
const SHARED_END_PORTAL_FRAME_GEO = makeUVBox(16, 13, 16, {
  px: [0, 3, 16, 16], nx: [0, 3, 16, 16],
  py: [0, 0, 16, 16], ny: [0, 0, 16, 16],
  pz: [0, 3, 16, 16], nz: [0, 3, 16, 16],
});
const SHARED_DAYLIGHT_GEO = makeUVBox(16, 6, 16, {
  px: [0, 10, 16, 16], nx: [0, 10, 16, 16],
  py: [0, 0, 16, 16], ny: [0, 0, 16, 16],
  pz: [0, 10, 16, 16], nz: [0, 10, 16, 16],
});
const SHARED_INDENTS_GEO = makeUVBox(16, 15, 16, {
  px: [0, 1, 16, 16], nx: [0, 1, 16, 16],
  py: [0, 0, 16, 16], ny: [0, 0, 16, 16],
  pz: [0, 1, 16, 16], nz: [0, 1, 16, 16],
});
const SHARED_SCULK_BASE_GEO = makeUVBox(16, 8, 16, {
  px: [0, 8, 16, 16], nx: [0, 8, 16, 16],
  py: [0, 0, 16, 16], ny: [0, 0, 16, 16],
  pz: [0, 8, 16, 16], nz: [0, 8, 16, 16],
});
const SHARED_SCULK_TENDRIL_GEO = (() => {
  const g = new THREE.PlaneGeometry(8 / 16, 8 / 16);
  setPlaneUV(g, 4, 8, 12, 16);
  return g;
})();
const SHARED_SCULK_SHRIEKER_RIM_GEO = makeUVBox(14, 7, 14, {
  px: [1, 1, 15, 8], nx: [1, 1, 15, 8],
  py: [1, 1, 15, 15], ny: [1, 1, 15, 15],
  pz: [1, 1, 15, 8], nz: [1, 1, 15, 8],
});
const SHARED_CHAIN_PLANE1_GEO = (() => {
  const g = new THREE.PlaneGeometry(3 / 16, 1);
  setPlaneUV(g, 0, 0, 3, 16);
  return g;
})();
const SHARED_CHAIN_PLANE2_GEO = (() => {
  const g = new THREE.PlaneGeometry(3 / 16, 1);
  setPlaneUV(g, 3, 0, 6, 16);
  return g;
})();
const SHARED_LANTERN_UV_BODY_GEO = makeUVBox(6, 7, 6, {
  px: [0, 2, 6, 9], nx: [0, 2, 6, 9],
  py: [0, 9, 6, 15], ny: [0, 9, 6, 15],
  pz: [0, 2, 6, 9], nz: [0, 2, 6, 9],
});
const SHARED_LANTERN_UV_CAP_GEO = makeUVBox(4, 2, 4, {
  px: [1, 0, 5, 2], nx: [1, 0, 5, 2],
  py: [1, 10, 5, 14], ny: [1, 10, 5, 14],
  pz: [1, 0, 5, 2], nz: [1, 0, 5, 2],
});
const SHARED_LANTERN_UV_RING1_GEO = (() => {
  const g = new THREE.PlaneGeometry(3 / 16, 2 / 16);
  setPlaneUV(g, 11, 1, 14, 3);
  return g;
})();
const SHARED_LANTERN_UV_RING2_GEO = (() => {
  const g = new THREE.PlaneGeometry(3 / 16, 2 / 16);
  setPlaneUV(g, 11, 10, 14, 12);
  return g;
})();
const SHARED_LIGHTNING_ROD_HEAD_GEO = makeUVBox(4, 4, 4, {
  px: [0, 0, 4, 4], nx: [0, 0, 4, 4],
  py: [0, 0, 4, 4], ny: [0, 0, 4, 4],
  pz: [0, 0, 4, 4], nz: [0, 0, 4, 4],
});
const SHARED_LIGHTNING_ROD_SHAFT_GEO = makeUVBox(2, 12, 2, {
  px: [0, 4, 2, 16], nx: [0, 4, 2, 16],
  py: [0, 4, 2, 6], ny: [0, 4, 2, 6],
  pz: [0, 4, 2, 16], nz: [0, 4, 2, 16],
});
const SHARED_CANDLE_BODY_GEO = makeUVBox(2, 6, 2, {
  px: [0, 8, 2, 14], nx: [0, 8, 2, 14],
  py: [0, 6, 2, 8], ny: [0, 14, 2, 16],
  pz: [0, 8, 2, 14], nz: [0, 8, 2, 14],
});
const SHARED_CANDLE_WICK_GEO = (() => {
  const g = new THREE.PlaneGeometry(1 / 16, 1 / 16);
  setPlaneUV(g, 0, 5, 1, 6);
  return g;
})();
const SHARED_SEA_PICKLE_BODY_GEO = makeUVBox(4, 6, 4, {
  px: [12, 5, 16, 11], nx: [8, 5, 12, 11],
  py: [4, 1, 8, 5], ny: [8, 1, 12, 5],
  pz: [0, 5, 4, 11], nz: [4, 5, 8, 11],
});
const SHARED_SEA_PICKLE_TOP1_GEO = (() => {
  const g = new THREE.PlaneGeometry(1.4 / 16, 3.5 / 16);
  setPlaneUV(g, 1, 0, 3, 5);
  return g;
})();
const SHARED_SEA_PICKLE_TOP2_GEO = (() => {
  const g = new THREE.PlaneGeometry(1.4 / 16, 3.5 / 16);
  setPlaneUV(g, 13, 0, 15, 5);
  return g;
})();
const SHARED_TURTLE_EGG_GEO = makeUVBox(4, 7, 4, {
  px: [1, 4, 5, 11], nx: [1, 4, 5, 11],
  py: [0, 0, 4, 4], ny: [0, 0, 4, 4],
  pz: [1, 4, 5, 11], nz: [1, 4, 5, 11],
});
const SHARED_SNIFFER_EGG_GEO = makeUVBox(14, 16, 12, {
  px: [0, 0, 12, 16], nx: [0, 0, 12, 16],
  py: [0, 0, 14, 12], ny: [0, 0, 14, 12],
  pz: [0, 0, 14, 16], nz: [0, 0, 14, 16],
});
const SHARED_CONDUIT_GEO = makeUVBox(6, 6, 6, {
  px: [2, 2, 14, 14], nx: [2, 2, 14, 14],
  py: [2, 2, 14, 14], ny: [2, 2, 14, 14],
  pz: [2, 2, 14, 14], nz: [2, 2, 14, 14],
});
const SHARED_DRAGON_EGG_SPECS: Array<{
  y: number;
  geo: THREE.BoxGeometry;
}> = [
  { y: -0.5 + 15.5 / 16, geo: makeUVBox(4, 1, 4, { px: [6, 0, 10, 1], nx: [6, 0, 10, 1], py: [6, 6, 10, 10], ny: [6, 6, 10, 10], pz: [6, 0, 10, 1], nz: [6, 0, 10, 1] }) },
  { y: -0.5 + 14.5 / 16, geo: makeUVBox(6, 1, 6, { px: [5, 1, 11, 2], nx: [5, 1, 11, 2], py: [5, 5, 11, 11], ny: [5, 5, 11, 11], pz: [5, 1, 11, 2], nz: [5, 1, 11, 2] }) },
  { y: -0.5 + 13.5 / 16, geo: makeUVBox(8, 1, 8, { px: [4, 2, 12, 3], nx: [4, 2, 12, 3], py: [4, 4, 12, 12], ny: [4, 4, 12, 12], pz: [4, 2, 12, 3], nz: [4, 2, 12, 3] }) },
  { y: -0.5 + 6.5 / 16, geo: makeUVBox(10, 13, 10, { px: [3, 3, 13, 16], nx: [3, 3, 13, 16], py: [3, 3, 13, 13], ny: [3, 3, 13, 13], pz: [3, 3, 13, 16], nz: [3, 3, 13, 16] }) },
  { y: -0.5 + 6 / 16, geo: makeUVBox(12, 10, 12, { px: [2, 5, 14, 15], nx: [2, 5, 14, 15], py: [2, 2, 14, 14], ny: [2, 2, 14, 14], pz: [2, 5, 14, 15], nz: [2, 5, 14, 15] }) },
  { y: -0.5 + 5.5 / 16, geo: makeUVBox(14, 5, 14, { px: [1, 8, 15, 13], nx: [1, 8, 15, 13], py: [1, 1, 15, 15], ny: [1, 1, 15, 15], pz: [1, 8, 15, 13], nz: [1, 8, 15, 13] }) },
];
const SHARED_SNOW_LAYER_GEO = new THREE.BoxGeometry(1, 2 / 16, 1);
const SHARED_COMPOSTER_WALL_GEO = new THREE.BoxGeometry(1, 1, 2 / 16);
const SHARED_COMPOSTER_BASE_GEO = new THREE.BoxGeometry(12 / 16, 2 / 16, 12 / 16);
const SHARED_CAULDRON_FILL_GEO = new THREE.PlaneGeometry(12 / 16, 12 / 16);
const SHARED_SCAFFOLDING_TOP_GEO = new THREE.BoxGeometry(1, 0.015, 1);
const SHARED_SCAFFOLDING_LEG_GEO = makeUVBox(2, 16, 2, {
  px: [0, 0, 2, 16], nx: [0, 0, 2, 16], pz: [0, 0, 2, 16], nz: [0, 0, 2, 16],
  py: [0, 0, 2, 2], ny: [0, 0, 2, 2],
});
const SHARED_SCAFFOLDING_RAIL_GEO = makeUVBox(12, 2, 2, {
  px: [0, 0, 2, 2], nx: [0, 0, 2, 2], pz: [2, 0, 14, 2], nz: [2, 2, 14, 4],
  py: [2, 0, 14, 2], ny: [2, 0, 14, 2],
});
const SHARED_BARS_POST_PLANE_GEO = (() => {
  const g = new THREE.PlaneGeometry(2 / 16, 1);
  setPlaneUV(g, 7, 0, 9, 16);
  return g;
})();
const SHARED_BARS_ARM_PLANE_GEO = (() => {
  const g = new THREE.PlaneGeometry(7 / 16, 1);
  setPlaneUV(g, 9, 0, 16, 16);
  return g;
})();
const SHARED_DECORATED_POT_BODY_GEO = new THREE.BoxGeometry(14 / 16, 14 / 16, 14 / 16);
const SHARED_DECORATED_POT_NECK_GEO = new THREE.BoxGeometry(6 / 16, 2 / 16, 6 / 16);
const SHARED_DECORATED_POT_RIM_GEO = new THREE.BoxGeometry(8 / 16, 2 / 16, 8 / 16);
const SHARED_BELL_POST_GEO = new THREE.BoxGeometry(2 / 16, 1, 4 / 16);
const SHARED_BELL_BAR_GEO = new THREE.BoxGeometry(12 / 16, 2 / 16, 2 / 16);
const SHARED_BELL_BODY_GEO = makeUVBox(6, 7, 6, {
  px: [1, 0, 7, 7], nx: [1, 0, 7, 7], py: [1, 0, 7, 6], ny: [1, 0, 7, 6],
  pz: [1, 0, 7, 7], nz: [1, 0, 7, 7],
});
const SHARED_BELL_RIM_GEO = makeUVBox(8, 2, 8, {
  px: [0, 7, 8, 9], nx: [0, 7, 8, 9], py: [0, 7, 8, 9], ny: [0, 7, 8, 9],
  pz: [0, 7, 8, 9], nz: [0, 7, 8, 9],
});
const SHARED_BIG_DRIPLEAF_TOP_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_BIG_DRIPLEAF_LIP_GEO = (() => {
  const g = new THREE.PlaneGeometry(1, 4 / 16);
  setPlaneUV(g, 0, 0, 16, 4);
  return g;
})();
const SHARED_BIG_DRIPLEAF_STEM_GEO = (() => {
  const g = new THREE.PlaneGeometry(1, 15 / 16);
  setPlaneUV(g, 0, 1, 16, 16);
  return g;
})();
const SHARED_SMALL_DRIPLEAF_LEAF_GEO = new THREE.BoxGeometry(7 / 16, 1 / 16, 7 / 16);
const SHARED_SMALL_DRIPLEAF_STEM_GEO = new THREE.PlaneGeometry(7 / 16, 14 / 16);
const SHARED_DOUBLE_PLANT_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_MINI_CANDLE_GEO = new THREE.BoxGeometry(2 / 16, 6 / 16, 2 / 16);
const SHARED_STATUE_PEDESTAL_GEO = new THREE.BoxGeometry(10 / 16, 6 / 16, 8 / 16);
const SHARED_STATUE_HEAD_GEO = new THREE.BoxGeometry(8 / 16, 6 / 16, 7 / 16);
const SHARED_STATUE_ARM_GEO = new THREE.BoxGeometry(2.5 / 16, 8 / 16, 3 / 16);
const SHARED_STATUE_ROD_GEO = new THREE.BoxGeometry(2 / 16, 4 / 16, 2 / 16);

const SHARED_IRON_DARK_MAT = new THREE.MeshStandardMaterial({ color: '#343942', roughness: 0.42, metalness: 0.78 });
const SHARED_PILLOW_MAT = new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.92 });
const SHARED_CHEST_WOOD_MAT = new THREE.MeshStandardMaterial({ color: '#a36d2d', roughness: 0.78 });
const SHARED_CHEST_TRIM_MAT = new THREE.MeshStandardMaterial({ color: '#3d2810', roughness: 0.85 });
const SHARED_ENDER_CHEST_BODY_MAT = new THREE.MeshStandardMaterial({ color: '#1b2b2b', roughness: 0.65, metalness: 0.25 });
const SHARED_ENDER_CHEST_TRIM_MAT = new THREE.MeshStandardMaterial({ color: '#0b1414', roughness: 0.8 });
const SHARED_ENDER_LATCH_MAT = new THREE.MeshStandardMaterial({ color: '#64d9c8', emissive: '#1e8a7d', emissiveIntensity: 0.45, roughness: 0.35 });
const SHARED_COPPER_CHEST_TRIM_MAT = new THREE.MeshStandardMaterial({ color: '#7a4431', roughness: 0.5, metalness: 0.68 });
const SHARED_DECORATED_POT_MAT = new THREE.MeshStandardMaterial({ color: '#9c5a43', roughness: 0.86 });
const SHARED_DECORATED_POT_DARK_MAT = new THREE.MeshStandardMaterial({ color: '#6f3b2b', roughness: 0.9 });
const SHARED_GOLD_BELL_MAT = new THREE.MeshStandardMaterial({ color: '#e6be3a', roughness: 0.35, metalness: 0.82 });
const SHARED_LATCH_MAT = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.3, metalness: 0.85 });
const SHARED_TORCH_STICK_MAT = new THREE.MeshStandardMaterial({ color: '#785634', roughness: 0.9 });
const SHARED_FLAME_NORMAL_MAT = new THREE.MeshStandardMaterial({ color: '#ffce4a', emissive: '#ff9500', emissiveIntensity: 0.95, roughness: 0.2 });
const SHARED_FLAME_SOUL_MAT = new THREE.MeshStandardMaterial({ color: '#6df6ff', emissive: '#00c8d7', emissiveIntensity: 0.95, roughness: 0.2 });
const SHARED_FLAME_REDSTONE_MAT = new THREE.MeshStandardMaterial({ color: '#ff5247', emissive: '#e61c0e', emissiveIntensity: 0.9, roughness: 0.2 });
const SHARED_LANTERN_NORMAL_MAT = new THREE.MeshStandardMaterial({ color: '#ffcf66', emissive: '#ff991a', emissiveIntensity: 0.85, roughness: 0.25 });
const SHARED_LANTERN_SOUL_MAT = new THREE.MeshStandardMaterial({ color: '#6ef4ff', emissive: '#00b8c9', emissiveIntensity: 0.85, roughness: 0.25 });
const SHARED_LANTERN_COPPER_MAT = new THREE.MeshStandardMaterial({ color: '#64f5a8', emissive: '#10b981', emissiveIntensity: 0.88, roughness: 0.25 });
const SHARED_REDSTONE_DUST_MAT = new THREE.MeshStandardMaterial({ color: '#d91a0d', emissive: '#8f0a04', emissiveIntensity: 0.45, roughness: 0.65 });
const SHARED_COBBLE_BASE_MAT = new THREE.MeshStandardMaterial({ color: '#767676', roughness: 0.92 });
const SHARED_HOPPER_MAT = new THREE.MeshStandardMaterial({ color: '#474c54', roughness: 0.45, metalness: 0.72 });

const SHARED_INVISIBLE_MAT = new THREE.MeshBasicMaterial({ visible: false });

const SHARED_PANE_POST_EDGE_GEO = makeUVBox(2, 16, 2, {
  px: [7, 0, 9, 16], nx: [7, 0, 9, 16],
  py: [7, 7, 9, 9], ny: [7, 7, 9, 9],
  pz: [7, 0, 9, 16], nz: [7, 0, 9, 16],
});
const SHARED_PANE_FULL_NS_GEO = makeUVBox(2, 16, 16, {
  px: [0, 0, 16, 16], nx: [0, 0, 16, 16],
  py: [7, 0, 9, 16], ny: [7, 0, 9, 16],
  pz: [7, 0, 9, 16], nz: [7, 0, 9, 16],
});
const SHARED_PANE_FULL_EW_GEO = (() => {
  const g = makeUVBox(16, 16, 2, {
    px: [7, 0, 9, 16], nx: [7, 0, 9, 16],
    pz: [0, 0, 16, 16], nz: [0, 0, 16, 16],
  });
  setBoxFaceUVRot90(g, 2, 7, 0, 9, 16);
  setBoxFaceUVRot90(g, 3, 7, 0, 9, 16);
  return g;
})();
const SHARED_PANE_ARM_N_GEO = makeUVBox(2, 16, 7, {
  px: [7, 0, 0, 16], nx: [0, 0, 7, 16],
  py: [7, 0, 9, 7], ny: [7, 7, 9, 0],
  pz: [7, 0, 9, 16], nz: [7, 0, 9, 16],
});
const SHARED_PANE_ARM_S_GEO = makeUVBox(2, 16, 7, {
  px: [16, 0, 9, 16], nx: [9, 0, 16, 16],
  py: [7, 9, 9, 16], ny: [7, 16, 9, 9],
  pz: [7, 0, 9, 16], nz: [7, 0, 9, 16],
});
const SHARED_PANE_ARM_E_GEO = (() => {
  const g = makeUVBox(7, 16, 2, {
    px: [7, 0, 9, 16], nx: [7, 0, 9, 16],
    pz: [9, 0, 16, 16], nz: [16, 0, 9, 16],
  });
  setBoxFaceUVRot90(g, 2, 7, 9, 9, 16);
  setBoxFaceUVRot90(g, 3, 7, 9, 9, 16);
  return g;
})();
const SHARED_PANE_ARM_W_GEO = (() => {
  const g = makeUVBox(7, 16, 2, {
    px: [7, 0, 9, 16], nx: [7, 0, 9, 16],
    pz: [0, 0, 7, 16], nz: [7, 0, 0, 16],
  });
  setBoxFaceUVRot90(g, 2, 7, 0, 9, 7);
  setBoxFaceUVRot90(g, 3, 7, 0, 9, 7);
  return g;
})();
const SHARED_COMPOSTER_WALL_NS_GEO = makeUVBox(12, 16, 2, {
  px: [2, 0, 4, 16], nx: [2, 0, 4, 16],
  py: [2, 0, 14, 2], ny: [2, 0, 14, 2],
  pz: [2, 0, 14, 16], nz: [2, 0, 14, 16],
});
const SHARED_COMPOSTER_WALL_EW_GEO = makeUVBox(2, 16, 16, {
  px: [0, 0, 16, 16], nx: [0, 0, 16, 16],
  py: [0, 0, 2, 16], ny: [0, 0, 2, 16],
  pz: [0, 0, 2, 16], nz: [0, 0, 2, 16],
});
const SHARED_CAULDRON_WALL_NS_GEO = makeUVBox(12, 13, 2, {
  px: [0, 0, 2, 13], nx: [0, 0, 2, 13],
  py: [2, 0, 14, 2], ny: [2, 0, 14, 2],
  pz: [2, 0, 14, 13], nz: [2, 0, 14, 13],
});
const SHARED_CAULDRON_WALL_EW_GEO = makeUVBox(2, 13, 16, {
  px: [0, 0, 16, 13], nx: [0, 0, 16, 13],
  py: [0, 0, 2, 16], ny: [0, 0, 2, 16],
  pz: [0, 0, 2, 13], nz: [0, 0, 2, 13],
});
const SHARED_CAULDRON_FLOOR_GEO = new THREE.BoxGeometry(12 / 16, 1 / 16, 12 / 16);
const SHARED_HOPPER_RIM_NS_GEO = makeUVBox(12, 5, 2, {
  px: [0, 0, 2, 5], nx: [0, 0, 2, 5],
  py: [2, 0, 14, 2], ny: [2, 0, 14, 2], pz: [2, 0, 14, 5], nz: [2, 0, 14, 5],
});
const SHARED_HOPPER_RIM_EW_GEO = makeUVBox(2, 5, 16, {
  px: [0, 0, 16, 5], nx: [0, 0, 16, 5], py: [0, 0, 2, 16], ny: [0, 0, 2, 16], pz: [0, 0, 2, 5], nz: [0, 0, 2, 5],
});
const SHARED_HOPPER_PLATE_GEO = makeUVBox(16, 1, 16, {
  px: [0, 5, 16, 6], nx: [0, 5, 16, 6], py: [0, 0, 16, 16], ny: [0, 0, 16, 16], pz: [0, 5, 16, 6], nz: [0, 5, 16, 6],
});
const SHARED_HOPPER_FUNNEL_GEO = makeUVBox(8, 6, 8, {
  px: [4, 6, 12, 12], nx: [4, 6, 12, 12], ny: [4, 4, 12, 12], pz: [4, 6, 12, 12], nz: [4, 6, 12, 12],
});
const SHARED_HOPPER_SPOUT_GEO = makeUVBox(4, 4, 4, {
  px: [6, 12, 10, 16], nx: [6, 12, 10, 16], ny: [6, 6, 10, 10], pz: [6, 12, 10, 16], nz: [6, 12, 10, 16],
});
const SHARED_VANILLA_LEVER_BASE_GEO = makeUVBox(6, 3, 8, {
  px: [4, 0, 12, 3], nx: [4, 0, 12, 3],
  py: [5, 4, 11, 12], ny: [5, 4, 11, 12],
  pz: [5, 0, 11, 3], nz: [5, 0, 11, 3],
});
const SHARED_VANILLA_LEVER_ROD_GEO = makeUVBox(2, 10, 2, {
  px: [7, 6, 9, 16], nx: [7, 6, 9, 16],
  py: [7, 6, 9, 8], ny: [7, 6, 9, 8],
  pz: [7, 6, 9, 16], nz: [7, 6, 9, 16],
});
// Official Minecraft 26.3 tripwire_hook.json exact UV geometries
const SHARED_HOOK_BACK_GEO = makeUVBox(4, 8, 2, {
  px: [14, 7, 16, 15], nx: [0, 7, 2, 15],
  py: [6, 0, 10, 2], ny: [6, 14, 10, 16],
  pz: [6, 7, 10, 15], nz: [6, 7, 10, 15],
});
const SHARED_HOOK_PEG_GEO = makeUVBox(1.4, 1.6, 4, {
  px: [9, 9, 14, 11], nx: [2, 9, 7, 11],
  py: [7, 2, 9, 7], ny: [7, 9, 9, 14],
  pz: [7, 9, 9, 11], nz: [7, 9, 9, 11],
});
const SHARED_HOOK_RING_GEO = makeUVBox(3.6, 0.8, 3.6, {
  px: [5, 3, 11, 4], nx: [5, 8, 11, 9],
  py: [5, 3, 11, 9], ny: [5, 3, 11, 9],
  pz: [5, 8, 11, 9], nz: [5, 3, 11, 4],
});
const makeRotatedTripwireUV = (geo: THREE.PlaneGeometry, xEnd: number, yStart: number, yEnd: number) => {
  // Rotated 90 deg matching vanilla tripwire_ns.json / tripwire_attached_n.json
  // PNG x runs along the wire length (local Y -> world Z); PNG y spans across wire width (local X)
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const u0 = 0;
  const u1 = xEnd / 16;
  const vTop = 1 - yStart / 16;
  const vBot = 1 - yEnd / 16;
  uv.setXY(0, u0, vTop);
  uv.setXY(1, u0, vBot);
  uv.setXY(2, u1, vTop);
  uv.setXY(3, u1, vBot);
  uv.needsUpdate = true;
  return geo;
};
const SHARED_TRIPWIRE_FULL_GEO = makeRotatedTripwireUV(new THREE.PlaneGeometry(0.9 / 16, 1), 16, 4, 6);
const SHARED_TRIPWIRE_HALF_GEO = makeRotatedTripwireUV(new THREE.PlaneGeometry(0.9 / 16, 0.5), 8, 4, 6);
const SHARED_TRIPWIRE_HOOK_CORD_GEO = makeRotatedTripwireUV(new THREE.PlaneGeometry(0.85 / 16, 0.45), 7, 6, 8);
let cachedTripwireMat: THREE.MeshStandardMaterial | null = null;
function getTripwireMaterial(maxAnisotropy: number): THREE.MeshStandardMaterial {
  if (cachedTripwireMat) return cachedTripwireMat;
  const map = getThreeNamedTexture('tripwire', maxAnisotropy);
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  cachedTripwireMat = new THREE.MeshStandardMaterial({
    map,
    color: '#e8edf2',
    roughness: 0.85,
    metalness: 0,
    envMapIntensity: 0.08,
    alphaTest: 0.08,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  return cachedTripwireMat;
}
// Official Minecraft 26.3 dried_ghast.json (10x10x10 body + 6 floor tentacles)
const SHARED_DRIED_GHAST_BODY_GEO = makeUVBox(10, 10, 10, {
  px: [0, 0, 10, 10], nx: [0, 0, 10, 10],
  py: [0, 0, 10, 10], ny: [0, 0, 10, 10],
  pz: [0, 0, 10, 10], nz: [0, 0, 10, 10],
});
const SHARED_DG_LT1_GEO = makeUVBox(3, 1, 2, {
  px: [0, 1.5, 1, 2], nx: [2.5, 1.5, 3.5, 2],
  py: [1.5, 0, 2.5, 1.5], ny: [2.5, 0, 3.5, 1.5],
  pz: [3.5, 1.5, 5, 2], nz: [1, 1.5, 2.5, 2],
});
const SHARED_DG_LT2_GEO = makeUVBox(3, 1, 2, {
  px: [0, 3.5, 1, 4], nx: [2.5, 3.5, 3.5, 4],
  py: [1.5, 2, 2.5, 3.5], ny: [2.5, 2, 3.5, 3.5],
  pz: [3.5, 3.5, 5, 4], nz: [1, 3.5, 2.5, 4],
});
const SHARED_DG_RT1_GEO = makeUVBox(3, 1, 2, {
  px: [2.5, 7.5, 3.5, 8], nx: [0, 7.5, 1, 8],
  py: [1.5, 6, 2.5, 7.5], ny: [2.5, 6, 3.5, 7.5],
  pz: [3.5, 7.5, 5, 8], nz: [1, 7.5, 2.5, 8],
});
const SHARED_DG_RT2_GEO = makeUVBox(3, 1, 2, {
  px: [2.5, 5.5, 3.5, 6], nx: [0, 5.5, 1, 6],
  py: [1.5, 4, 2.5, 5.5], ny: [2.5, 4, 3.5, 5.5],
  pz: [3.5, 5.5, 5, 6], nz: [1, 5.5, 2.5, 6],
});
const SHARED_DG_BT1_GEO = makeUVBox(2, 1, 3, {
  px: [6, 1, 7.5, 1.5], nx: [8.5, 1, 10, 1.5],
  py: [6, 0, 7.5, 1], ny: [7.5, 0, 9, 1],
  pz: [7.5, 1, 8.5, 1.5], nz: [5, 1, 6, 1.5],
});
const SHARED_DG_BT2_GEO = makeUVBox(2, 1, 3, {
  px: [6, 2.5, 7.5, 3], nx: [8.5, 2.5, 10, 3],
  py: [6, 1.5, 7.5, 2.5], ny: [7.5, 1.5, 9, 2.5],
  pz: [7.5, 2.5, 8.5, 3], nz: [5, 2.5, 6, 3],
});
const SHARED_VANILLA_END_ROD_BASE_GEO = makeUVBox(4, 1, 4, {
  px: [2, 6, 6, 7], nx: [2, 6, 6, 7],
  py: [2, 2, 6, 6], ny: [2, 2, 6, 6],
  pz: [2, 6, 6, 7], nz: [2, 6, 6, 7],
});
const SHARED_VANILLA_END_ROD_SHAFT_GEO = makeUVBox(2, 15, 2, {
  px: [0, 0, 2, 15], nx: [0, 0, 2, 15],
  py: [2, 0, 4, 2], ny: [2, 0, 4, 2],
  pz: [0, 0, 2, 15], nz: [0, 0, 2, 15],
});
const SHARED_POT_WALL_EW_GEO = makeUVBox(1, 6, 6, {
  px: [5, 10, 11, 16], nx: [5, 10, 11, 16],
  py: [5, 5, 6, 11], ny: [5, 5, 6, 11],
  pz: [5, 10, 6, 16], nz: [10, 10, 11, 16],
});
const SHARED_POT_WALL_NS_GEO = makeUVBox(4, 6, 1, {
  px: [5, 10, 6, 16], nx: [5, 10, 6, 16],
  py: [6, 5, 10, 6], ny: [6, 10, 10, 11],
  pz: [6, 10, 10, 16], nz: [6, 10, 10, 16],
});
const SHARED_POT_DIRT_GEO = makeUVBox(4, 4, 4, {
  px: [6, 12, 10, 16], nx: [6, 12, 10, 16],
  py: [6, 6, 10, 10], ny: [6, 12, 10, 16],
  pz: [6, 12, 10, 16], nz: [6, 12, 10, 16],
});
const SHARED_CACTUS_TB_GEO = makeUVBox(14, 16, 14, {
  py: [1, 1, 15, 15], ny: [1, 1, 15, 15],
});
const SHARED_CACTUS_NS_GEO = new THREE.PlaneGeometry(1, 1);
const SHARED_ANVIL_V_BASE_GEO = (() => {
  const g = makeUVBox(12, 4, 12, { pz: [2, 12, 14, 16], nz: [2, 12, 14, 16] });
  setBoxFaceUVRot(g, 0, 4, 2, 0, 14, 270);
  setBoxFaceUVRot(g, 1, 0, 2, 4, 14, 90);
  setBoxFaceUVRot(g, 2, 2, 2, 14, 14, 180);
  setBoxFaceUVRot(g, 3, 2, 2, 14, 14, 180);
  return g;
})();
const SHARED_ANVIL_V_NECK_GEO = (() => {
  const g = makeUVBox(8, 1, 10, { pz: [4, 11, 12, 12], nz: [4, 11, 12, 12] });
  setBoxFaceUVRot(g, 0, 5, 3, 4, 13, 270);
  setBoxFaceUVRot(g, 1, 4, 3, 5, 13, 90);
  setBoxFaceUVRot(g, 2, 4, 3, 12, 13, 180);
  return g;
})();
const SHARED_ANVIL_V_MID_GEO = (() => {
  const g = makeUVBox(4, 5, 8, { pz: [6, 6, 10, 11], nz: [6, 6, 10, 11] });
  setBoxFaceUVRot(g, 0, 10, 4, 5, 12, 270);
  setBoxFaceUVRot(g, 1, 5, 4, 10, 12, 90);
  return g;
})();
const SHARED_ANVIL_V_TOP_GEO = (() => {
  const g = makeUVBox(10, 6, 16, { pz: [3, 0, 13, 6], nz: [3, 0, 13, 6] });
  setBoxFaceUVRot(g, 0, 16, 0, 10, 16, 270);
  setBoxFaceUVRot(g, 1, 10, 0, 16, 16, 90);
  setBoxFaceUVRot(g, 2, 3, 0, 13, 16, 180);
  setBoxFaceUVRot(g, 3, 3, 0, 13, 16, 180);
  return g;
})();
const SHARED_CAMPFIRE_LOG_Z_GEO = (() => {
  const g = makeUVBox(4, 4, 16, { pz: [0, 4, 4, 8], nz: [0, 4, 4, 8], px: [0, 0, 16, 4], nx: [16, 0, 0, 4] });
  setBoxFaceUVRot(g, 2, 0, 0, 16, 4, 90);
  setBoxFaceUVRot(g, 3, 0, 0, 16, 4, 90);
  return g;
})();
const SHARED_CAMPFIRE_LOG_X_GEO = (() => {
  const g = makeUVBox(16, 4, 4, { px: [0, 4, 4, 8], nx: [0, 4, 4, 8], pz: [0, 0, 16, 4], nz: [16, 0, 0, 4] });
  setBoxFaceUVRot(g, 2, 0, 0, 16, 4, 180);
  setBoxFaceUVRot(g, 3, 0, 4, 16, 8, 0);
  return g;
})();
const SHARED_CAMPFIRE_FIRE_GEO = new THREE.PlaneGeometry(1, 1);

function makeChestPartGeo(
  w: number,
  h: number,
  d: number,
  u: number,
  v: number,
  kind: 'lid' | 'base' | 'latch',
): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w / 16, h / 16, d / 16);
  if (kind === 'latch') {
    // Upright latch (2x4x1 single, 1x4x1 double)
    setBoxFaceUV(g, 0, u, v + d, u + d, v + d + h, 64); // +X
    setBoxFaceUV(g, 1, u + d + w, v + d, u + d + w + d, v + d + h, 64); // -X
    setBoxFaceUV(g, 2, u + d, v, u + d + w, v + d, 64); // +Y
    setBoxFaceUV(g, 3, u + d + w, v, u + d + w + w, v + d, 64); // -Y
    setBoxFaceUV(g, 4, u + d, v + d, u + d + w, v + d + h, 64); // +Z front
    setBoxFaceUV(g, 5, u + d + w + d, v + d, u + d + w + d + w, v + d + h, 64); // -Z back
    return g;
  }
  // Exact official Minecraft 64x64 entity chest sheet layout:
  //   Horizontal strip: [u..u+d] = +X side (seam on normal_left), [u+d..u+d+w] = BACK (-Z),
  //                     [u+d+w..u+d+w+d] = -X side (seam on normal_right), [u+d+w+d..u+d+w+d+w] = FRONT (+Z, latch notch)
  //   Top/bottom rects: [u+d..u+d+w] = lower face (lid inner / base outer),
  //                     [u+d+w..u+d+w+w] = upper face (lid outer top / base inner cavity)
  //   Vertical flip on sides so notch edges meet at the lid/base seam.
  const yTop = v + d + h;
  const yBot = v + d;
  setBoxFaceUV(g, 0, u, yTop, u + d, yBot, 64); // +X
  setBoxFaceUV(g, 1, u + d + w, yTop, u + d + w + d, yBot, 64); // -X
  setBoxFaceUV(g, 2, u + d + w + w, v, u + d + w, v + d, 64); // +Y (lid outer top / base inside)
  setBoxFaceUV(g, 3, u + d + w, v, u + d, v + d, 64); // -Y (lid inside / base outer bottom)
  setBoxFaceUV(g, 4, u + d + w + d, yTop, u + d + w + d + w, yBot, 64); // +Z FRONT (has latch notch)
  setBoxFaceUV(g, 5, u + d, yTop, u + d + w, yBot, 64); // -Z BACK
  return g;
}
const SHARED_CHEST_S_BASE_GEO = makeChestPartGeo(14, 10, 14, 0, 19, 'base');
const SHARED_CHEST_S_LID_GEO = makeChestPartGeo(14, 5, 14, 0, 0, 'lid');
const SHARED_CHEST_S_LATCH_GEO = makeChestPartGeo(2, 4, 1, 0, 0, 'latch');
const SHARED_CHEST_D_BASE_GEO = makeChestPartGeo(15, 10, 14, 0, 19, 'base');
const SHARED_CHEST_D_LID_GEO = makeChestPartGeo(15, 5, 14, 0, 0, 'lid');
const SHARED_CHEST_D_LATCH_GEO = makeChestPartGeo(1, 4, 1, 0, 0, 'latch');

const entityChestMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getEntityChestMaterial(relPath: string, maxAnisotropy = 4): THREE.MeshStandardMaterial {
  const cached = entityChestMatCache.get(relPath);
  if (cached) return cached;

  const isCopper = relPath.includes('copper');
  const isEnder = relPath.includes('ender');
  const isTrapped = relPath.includes('trapped');
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Clean fallback color until the real 64x64 entity sheet loads
  ctx.fillStyle = isEnder ? '#1f2b2b' : isCopper ? '#c06b4f' : isTrapped ? '#a86b28' : '#b27a34';
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;

  const paintImg = (img: HTMLImageElement) => {
    ctx.clearRect(0, 0, 64, 64);
    ctx.drawImage(img, 0, 0, 64, 64);
    tex.needsUpdate = true;
  };

  const existing = getRealEntityImage(relPath);
  if (existing) {
    paintImg(existing);
  } else if (!isRealEntityFailed(relPath)) {
    ensureRealEntityLoaded(relPath, paintImg);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: isCopper ? 0.42 : isEnder ? 0.55 : 0.78,
    metalness: isCopper ? 0.65 : isEnder ? 0.15 : 0.0,
    envMapIntensity: isCopper ? 0.55 : 0.18,
    alphaTest: 0.5,
  });
  entityChestMatCache.set(relPath, mat);
  return mat;
}

const SHARED_DOUBLE_PLANT_PROXY_GEO = new THREE.BoxGeometry(1, 2, 1);

const tintMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getTintMat(hex: string): THREE.MeshStandardMaterial {
  let m = tintMatCache.get(hex);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.88 });
    tintMatCache.set(hex, m);
  }
  return m;
}

/**
 * Builds the Three.js Object3D for any block including authentic wall-tilted torches,
 * 2-block-tall doors, surface-mounted buttons, pressure plates, levers, redstone dust,
 * repeaters, comparators, hoppers, stairs, beds, lanterns, and chests.
 */
const NON_OCCLUDING_CUBE_PATTERNS = /glass|leaves|ice|slime|honey|spawner|water|lava|scaffolding|barrier|light_block|structure_void|mangrove_roots|tinted_glass|azalea|bamboo|copper_grate|web|cobweb/;

/**
 * Returns true if the block is a completely opaque 1×1×1 solid cube that can safely
 * occlude neighboring faces and be batched into a shared InstancedMesh draw call.
 */
export function isOpaqueFullCubeId(rawId: string): boolean {
  const { baseId } = parseBlockSpec(rawId);
  const def = BLOCK_MAP.get(baseId);
  if (!def) return false;
  const shape = def.shape ?? 'cube';
  if (shape !== 'cube') return false;
  if (def.transparent || (def.opacity !== undefined && def.opacity < 1)) return false;
  const shortId = baseId.replace(/^minecraft:/, '');
  if (
    shortId === 'stonecutter' ||
    shortId === 'stonecutter_block' ||
    shortId === 'grass_path' ||
    shortId === 'dirt_path' ||
    shortId === 'farmland' ||
    shortId === 'farmland_wet' ||
    shortId === 'scaffolding' ||
    shortId === 'piston' ||
    shortId === 'sticky_piston' ||
    shortId === 'chorus_plant' ||
    shortId === 'chorus_flower' ||
    shortId === 'composter' ||
    shortId === 'lectern' ||
    shortId === 'bell'
  ) {
    return false;
  }
  return !NON_OCCLUDING_CUBE_PATTERNS.test(shortId);
}

const _batchEuler = new THREE.Euler();

/**
 * Returns the shared geometry, material, and local rotation quaternion for batching
 * an opaque full cube spec (`rawId`) into a single Three.js InstancedMesh.
 */
export function getInstancedCubeInfo(
  rawId: string,
  maxAnisotropy: number,
): {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
  quaternion: THREE.Quaternion;
} | null {
  if (!isOpaqueFullCubeId(rawId)) return null;
  const { baseId, facing, vertical, axis } = parseBlockSpec(rawId);
  const def = BLOCK_MAP.get(baseId);
  if (!def) return null;
  _batchEuler.set(0, 0, 0, 'XYZ');
  if (isAxisRotatableId(baseId)) {
    if (axis === 'x') _batchEuler.z = Math.PI / 2;
    else if (axis === 'z') _batchEuler.x = Math.PI / 2;
  } else if (isTopFrontVerticalId(baseId)) {
    if (vertical === 'down') {
      _batchEuler.x = Math.PI;
    } else if (vertical === 'none') {
      _batchEuler.set(Math.PI / 2, facingToRotationY(facing), 0, 'YXZ');
    }
  } else if (def.verticalRotatable && vertical !== 'none') {
    _batchEuler.x = vertical === 'up' ? -Math.PI / 2 : Math.PI / 2;
  } else if (def.rotatable) {
    _batchEuler.y = facingToRotationY(facing);
  }
  const quaternion = new THREE.Quaternion().setFromEuler(_batchEuler);
  return {
    geometry: SHARED_UNIT_GEO,
    material: getBlockMaterial(baseId, maxAnisotropy),
    quaternion,
  };
}

export function buildBlockObject(
  rawId: string,
  key: string,
  x: number,
  y: number,
  z: number,
  maxAnisotropy: number,
  castShadow: boolean,
  connectOrChest: ConnectState | ChestConnect = 'none',
): THREE.Object3D {
  const connect: ConnectState =
    typeof connectOrChest === 'string'
      ? { ...DEFAULT_CONNECT, chest: connectOrChest, key: `${connectOrChest}|straight|0000|1` }
      : connectOrChest;
  const chestConnect = connect.chest;

  const { baseId, facing, wall, half, vertical, axis, open, double: isDouble, waterlogged, count } = parseBlockSpec(rawId);
  const stackCount = count ?? 1;
  const def = resolveBlockDef(baseId);
  const shape = def.shape ?? 'cube';

  const shortBaseId = baseId.replace(/^minecraft:/, '');
  const isCustomCube =
    shortBaseId === 'stonecutter' ||
    shortBaseId === 'grass_path' ||
    shortBaseId === 'dirt_path' ||
    shortBaseId === 'farmland' ||
    shortBaseId === 'farmland_wet' ||
    shortBaseId === 'scaffolding' ||
    shortBaseId === 'water' ||
    shortBaseId === 'flowing_water' ||
    shortBaseId === 'lava' ||
    shortBaseId === 'flowing_lava';

  if (shape === 'cube' && !isCustomCube) {
    const isPiston = shortBaseId === 'piston' || shortBaseId === 'sticky_piston';
    const mesh = new THREE.Mesh(
      isPiston ? SHARED_PISTON_GEO : SHARED_UNIT_GEO,
      getBlockMaterial(baseId, maxAnisotropy),
    );
    mesh.position.set(x, y + 0.5, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = castShadow;
    if (isAxisRotatableId(baseId)) {
      if (axis === 'x') mesh.rotation.z = Math.PI / 2;
      else if (axis === 'z') mesh.rotation.x = Math.PI / 2;
    } else if (isTopFrontVerticalId(baseId)) {
      if (vertical === 'down') {
        mesh.rotation.x = Math.PI;
      } else if (vertical === 'none') {
        mesh.rotation.order = 'YXZ';
        mesh.rotation.set(Math.PI / 2, facingToRotationY(facing), 0);
      }
    } else if (def.verticalRotatable && vertical !== 'none') {
      mesh.rotation.x = vertical === 'up' ? -Math.PI / 2 : Math.PI / 2;
    } else if (def.rotatable) {
      mesh.rotation.y = facingToRotationY(facing);
    }
    mesh.userData = {
      blockKey: key,
      blockId: rawId,
      x,
      y,
      z,
      chestConnect: 'none',
      connectKey: connect.key,
      isProxy: true,
    };
    return mesh;
  }

  const group = new THREE.Group();
  group.position.set(x, y + 0.5, z);
  group.userData = {
    blockKey: key,
    blockId: rawId,
    x,
    y,
    z,
    chestConnect,
    connectKey: connect.key,
  };

  const isDoublePlant = isTwoBlockTallPlantId(shortBaseId);

  // Invisible raycast proxy covering cell (2 blocks tall for doors & double plants, 2 blocks long for beds!)
  if (shape === 'door' || isDoublePlant) {
    const proxy = new THREE.Mesh(SHARED_DOUBLE_PLANT_PROXY_GEO, SHARED_PROXY_MAT);
    proxy.position.set(0, 0.5, 0);
    proxy.userData = { blockKey: key, blockId: rawId, x, y, z, isProxy: true, isTall: true };
    group.add(proxy);
  } else if (shape === 'bed') {
    const [dx, dz] = facingToBedOffset(facing);
    const footProxy = new THREE.Mesh(SHARED_UNIT_GEO, SHARED_PROXY_MAT);
    footProxy.userData = { blockKey: key, blockId: rawId, x, y, z, isProxy: true };
    const headProxy = new THREE.Mesh(SHARED_UNIT_GEO, SHARED_PROXY_MAT);
    headProxy.position.set(dx, 0, dz);
    headProxy.userData = { blockKey: key, blockId: rawId, x: x + dx, y, z: z + dz, isProxy: true };
    group.add(footProxy, headProxy);
  } else {
    const proxy = new THREE.Mesh(SHARED_UNIT_GEO, SHARED_PROXY_MAT);
    proxy.userData = { blockKey: key, blockId: rawId, x, y, z, isProxy: true };
    group.add(proxy);
  }

  const visual = new THREE.Group();
  group.add(visual);

  const addLiquidFacesToGroup = (
    target: THREE.Group,
    mat: THREE.MeshStandardMaterial,
    isStillLiquid: boolean,
    isLava: boolean,
  ) => {
    const [hNW, hNE, hSE, hSW] = isStillLiquid
      ? [1, 1, 1, 1]
      : connect.liquidHeights ?? [14 / 16, 14 / 16, 14 / 16, 14 / 16];
    const yNW = -0.5 + hNW;
    const yNE = -0.5 + hNE;
    const ySE = -0.5 + hSE;
    const ySW = -0.5 + hSW;
    const isSloped = Math.abs(hNW - hNE) > 0.001 || Math.abs(hNW - hSE) > 0.001 || Math.abs(hNW - hSW) > 0.001;
    const sideLow = connect.liquidSideLow;

    const makeQuadGeo = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
      uv0: [number, number],
      uv1: [number, number],
      uv2: [number, number],
      uv3: [number, number],
    ): THREE.BufferGeometry => {
      const g = new THREE.BufferGeometry();
      const positions = new Float32Array([
        p0[0], p0[1], p0[2],
        p1[0], p1[1], p1[2],
        p2[0], p2[1], p2[2],
        p0[0], p0[1], p0[2],
        p2[0], p2[1], p2[2],
        p3[0], p3[1], p3[2],
      ]);
      const uvs = new Float32Array([
        uv0[0], uv0[1],
        uv1[0], uv1[1],
        uv2[0], uv2[1],
        uv0[0], uv0[1],
        uv2[0], uv2[1],
        uv3[0], uv3[1],
      ]);
      g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      g.computeVertexNormals();
      return g;
    };

    const addQuad = (geo: THREE.BufferGeometry) => {
      const face = new THREE.Mesh(geo, mat);
      if (isLava) face.castShadow = false;
      target.add(face);
    };

    // Top face (+Y)
    if (!connect.liquidUp) {
      if (!isSloped && Math.abs(hNW - 1) < 0.002) {
        const top = new THREE.Mesh(SHARED_LIQUID_FACE_FULL_GEO, mat);
        top.position.set(0, 0.5, 0);
        top.rotation.x = -Math.PI / 2;
        if (isLava) top.castShadow = false;
        target.add(top);
      } else if (!isSloped && Math.abs(hNW - 14 / 16) < 0.002) {
        const top = new THREE.Mesh(SHARED_LIQUID_FACE_FULL_GEO, mat);
        top.position.set(0, -0.5 + 14 / 16, 0);
        top.rotation.x = -Math.PI / 2;
        if (isLava) top.castShadow = false;
        target.add(top);
      } else {
        // CCW when viewed from +Y: SW -> SE -> NE -> NW
        addQuad(
          makeQuadGeo(
            [-0.5, ySW, 0.5],
            [0.5, ySE, 0.5],
            [0.5, yNE, -0.5],
            [-0.5, yNW, -0.5],
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ),
        );
      }
    }
    // Bottom face (-Y)
    if (!connect.liquidDown) {
      const bot = new THREE.Mesh(SHARED_LIQUID_FACE_FULL_GEO, mat);
      bot.position.set(0, -0.5, 0);
      bot.rotation.x = Math.PI / 2;
      if (isLava) bot.castShadow = false;
      target.add(bot);
    }
    // Side faces: draw full face if neighbor isn't same family, or exact seam strip down to neighbor edge height
    if (!connect.s) {
      const lowSW = sideLow?.s ? Math.min(hSW, sideLow.s[0]) : 0;
      const lowSE = sideLow?.s ? Math.min(hSE, sideLow.s[1]) : 0;
      addQuad(
        makeQuadGeo(
          [-0.5, -0.5 + lowSW, 0.5],
          [0.5, -0.5 + lowSE, 0.5],
          [0.5, ySE, 0.5],
          [-0.5, ySW, 0.5],
          [0, lowSW],
          [1, lowSE],
          [1, hSE],
          [0, hSW],
        ),
      );
    }
    if (!connect.n) {
      const lowNW = sideLow?.n ? Math.min(hNW, sideLow.n[0]) : 0;
      const lowNE = sideLow?.n ? Math.min(hNE, sideLow.n[1]) : 0;
      addQuad(
        makeQuadGeo(
          [0.5, -0.5 + lowNE, -0.5],
          [-0.5, -0.5 + lowNW, -0.5],
          [-0.5, yNW, -0.5],
          [0.5, yNE, -0.5],
          [0, lowNE],
          [1, lowNW],
          [1, hNW],
          [0, hNE],
        ),
      );
    }
    if (!connect.e) {
      const lowNE = sideLow?.e ? Math.min(hNE, sideLow.e[0]) : 0;
      const lowSE = sideLow?.e ? Math.min(hSE, sideLow.e[1]) : 0;
      addQuad(
        makeQuadGeo(
          [0.5, -0.5 + lowSE, 0.5],
          [0.5, -0.5 + lowNE, -0.5],
          [0.5, yNE, -0.5],
          [0.5, ySE, 0.5],
          [0, lowSE],
          [1, lowNE],
          [1, hNE],
          [0, hSE],
        ),
      );
    }
    if (!connect.w) {
      const lowNW = sideLow?.w ? Math.min(hNW, sideLow.w[0]) : 0;
      const lowSW = sideLow?.w ? Math.min(hSW, sideLow.w[1]) : 0;
      addQuad(
        makeQuadGeo(
          [-0.5, -0.5 + lowNW, -0.5],
          [-0.5, -0.5 + lowSW, 0.5],
          [-0.5, ySW, 0.5],
          [-0.5, yNW, -0.5],
          [0, lowNW],
          [1, lowSW],
          [1, hSW],
          [0, hNW],
        ),
      );
    }
  };

  if (isCustomCube) {
    if (
      shortBaseId === 'water' ||
      shortBaseId === 'flowing_water' ||
      shortBaseId === 'lava' ||
      shortBaseId === 'flowing_lava'
    ) {
      const mat = getBlockMaterial(baseId, maxAnisotropy) as THREE.MeshStandardMaterial;
      const isStillLiquid = shortBaseId === 'water' || shortBaseId === 'lava';
      const isLava = shortBaseId === 'lava' || shortBaseId === 'flowing_lava';
      addLiquidFacesToGroup(visual, mat, isStillLiquid, isLava);
    } else if (shortBaseId === 'stonecutter') {
      visual.rotation.y = facingToRotationY(facing);
      const sideM = getNamedCutoutMaterial('stonecutter_side', maxAnisotropy);
      const topM = getNamedOpaqueMaterial('stonecutter_top', maxAnisotropy);
      const botM = getNamedOpaqueMaterial('stonecutter_bottom', maxAnisotropy);
      const base = new THREE.Mesh(SHARED_STONECUTTER_BASE_GEO, [sideM, sideM, topM, botM, sideM, sideM]);
      base.position.set(0, -0.5 + 9 / 32, 0);
      base.castShadow = castShadow;
      base.receiveShadow = castShadow;
      const sawM = getNamedCutoutMaterial('stonecutter_saw', maxAnisotropy);
      const saw = new THREE.Mesh(SHARED_STONECUTTER_SAW_GEO, sawM);
      saw.position.set(0, -0.5 + 12.5 / 16, 0);
      visual.add(base, saw);
    } else if (shortBaseId === 'grass_path' || shortBaseId === 'dirt_path' || shortBaseId === 'farmland' || shortBaseId === 'farmland_wet') {
      const sideM = shortBaseId === 'grass_path' || shortBaseId === 'dirt_path'
        ? getNamedCutoutMaterial('dirt_path_side', maxAnisotropy)
        : getNamedOpaqueMaterial('dirt', maxAnisotropy);
      const topM = getNamedOpaqueMaterial(
        shortBaseId === 'grass_path' || shortBaseId === 'dirt_path' ? 'dirt_path_top' : shortBaseId === 'farmland_wet' ? 'farmland_moist' : 'farmland',
        maxAnisotropy,
      );
      const botM = getNamedOpaqueMaterial('dirt', maxAnisotropy);
      const box = new THREE.Mesh(SHARED_INDENTS_GEO, [sideM, sideM, topM, botM, sideM, sideM]);
      box.position.set(0, -1 / 32, 0);
      box.castShadow = castShadow;
      box.receiveShadow = castShadow;
      visual.add(box);
    } else if (shortBaseId === 'scaffolding') {
      const sideM = getNamedCutoutMaterial('scaffolding_side', maxAnisotropy);
      const topM = getNamedCutoutMaterial('scaffolding_top', maxAnisotropy);
      const top = new THREE.Mesh(SHARED_SCAFFOLDING_TOP_GEO, topM);
      top.position.set(0, 0.5 - 0.008, 0);
      top.castShadow = castShadow;
      top.receiveShadow = castShadow;
      visual.add(top);
      const legCoords: [number, number][] = [
        [-7 / 16, -7 / 16],
        [7 / 16, -7 / 16],
        [-7 / 16, 7 / 16],
        [7 / 16, 7 / 16],
      ];
      for (const [lx, lz] of legCoords) {
        const leg = new THREE.Mesh(SHARED_SCAFFOLDING_LEG_GEO, sideM);
        leg.position.set(lx, 0, lz);
        leg.castShadow = castShadow;
        visual.add(leg);
      }
      const rN = new THREE.Mesh(SHARED_SCAFFOLDING_RAIL_GEO, sideM);
      rN.position.set(0, 7 / 16, -7 / 16);
      const rS = new THREE.Mesh(SHARED_SCAFFOLDING_RAIL_GEO, sideM);
      rS.position.set(0, 7 / 16, 7 / 16);
      const rE = new THREE.Mesh(SHARED_SCAFFOLDING_RAIL_GEO, sideM);
      rE.position.set(7 / 16, 7 / 16, 0);
      rE.rotation.y = Math.PI / 2;
      const rW = new THREE.Mesh(SHARED_SCAFFOLDING_RAIL_GEO, sideM);
      rW.position.set(-7 / 16, 7 / 16, 0);
      rW.rotation.y = Math.PI / 2;
      visual.add(rN, rS, rE, rW);
    }
  } else if (shape === 'stairs') {
    visual.rotation.y = facingToRotationY(facing);
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const isUpsideDown = half === 'top';
    const slabY = isUpsideDown ? 0.25 : -0.25;
    const stepY = isUpsideDown ? -0.25 : 0.25;

    const slab = new THREE.Mesh(SHARED_STAIR_BOTTOM_GEO, mat);
    slab.position.set(0, slabY, 0);
    slab.castShadow = castShadow;
    slab.receiveShadow = castShadow;
    visual.add(slab);

    if (connect.stair === 'straight') {
      const step = new THREE.Mesh(SHARED_STAIR_TOP_GEO, mat);
      step.position.set(0, stepY, -0.25);
      step.castShadow = castShadow;
      step.receiveShadow = castShadow;
      visual.add(step);
    } else if (connect.stair === 'outer_left') {
      const q = new THREE.Mesh(SHARED_STAIR_QUAD_GEO, mat);
      q.position.set(-0.25, stepY, -0.25);
      q.castShadow = castShadow;
      q.receiveShadow = castShadow;
      visual.add(q);
    } else if (connect.stair === 'outer_right') {
      const q = new THREE.Mesh(SHARED_STAIR_QUAD_GEO, mat);
      q.position.set(0.25, stepY, -0.25);
      q.castShadow = castShadow;
      q.receiveShadow = castShadow;
      visual.add(q);
    } else if (connect.stair === 'inner_left') {
      const back = new THREE.Mesh(SHARED_STAIR_TOP_GEO, mat);
      back.position.set(0, stepY, -0.25);
      back.castShadow = castShadow;
      back.receiveShadow = castShadow;
      const fl = new THREE.Mesh(SHARED_STAIR_QUAD_GEO, mat);
      fl.position.set(-0.25, stepY, 0.25);
      fl.castShadow = castShadow;
      fl.receiveShadow = castShadow;
      visual.add(back, fl);
    } else if (connect.stair === 'inner_right') {
      const back = new THREE.Mesh(SHARED_STAIR_TOP_GEO, mat);
      back.position.set(0, stepY, -0.25);
      back.castShadow = castShadow;
      back.receiveShadow = castShadow;
      const fr = new THREE.Mesh(SHARED_STAIR_QUAD_GEO, mat);
      fr.position.set(0.25, stepY, 0.25);
      fr.castShadow = castShadow;
      fr.receiveShadow = castShadow;
      visual.add(back, fr);
    }
  } else if (shape === 'door') {
    visual.rotation.y = facingToRotationY(facing);
    const doorMat = getRealDoorMaterial(baseId, def, maxAnisotropy);
    const hinge = new THREE.Group();
    hinge.position.set(-0.41, 0.5, 0.41);
    hinge.rotation.y = open ? Math.PI / 2 : 0;
    const slab = new THREE.Mesh(SHARED_DOOR_SLAB_GEO, doorMat);
    slab.position.set(0.41, 0, 0);
    slab.castShadow = castShadow;
    slab.receiveShadow = castShadow;
    hinge.add(slab);
    visual.add(hinge);
  } else if (shape === 'torch') {
    const shortTorchId = baseId.replace(/^minecraft:/, '');
    const torchTexName =
      shortTorchId === 'unlit_redstone_torch'
        ? 'redstone_torch_off'
        : shortTorchId === 'redstone_wall_torch'
        ? 'redstone_torch'
        : shortTorchId === 'copper_torch'
        ? 'copper_torch'
        : def.redstoneTorch
        ? 'redstone_torch'
        : def.soul
        ? 'soul_torch'
        : 'torch';
    const isLit = shortTorchId !== 'unlit_redstone_torch';
    const torchMat = getNamedCutoutMaterial(torchTexName, maxAnisotropy, {
      emissive: isLit,
      emissiveColor:
        shortTorchId === 'copper_torch'
          ? '#4df59c'
          : def.redstoneTorch
          ? '#ff5247'
          : def.soul
          ? '#6df6ff'
          : '#ffce4a',
      emissiveIntensity: 0.78,
    });
    const torchPivot = new THREE.Group();
    const p1 = new THREE.Mesh(SHARED_TORCH_PLANE_GEO, torchMat);
    p1.position.set(0, 0.5, 0);
    const p2 = new THREE.Mesh(SHARED_TORCH_PLANE_GEO, torchMat);
    p2.position.set(0, 0.5, 0);
    p2.rotation.y = Math.PI / 2;
    torchPivot.add(p1, p2);

    if (wall === 'floor' || wall === 'ceiling') {
      torchPivot.position.set(0, -0.5, 0);
    } else {
      // Authentic Minecraft tilted wall-mounted torch (~24.6 degrees outward from supporting wall)
      const tilt = 0.43;
      if (wall === 'east') {
        torchPivot.position.set(-0.46, -0.22, 0);
        torchPivot.rotation.z = -tilt;
      } else if (wall === 'west') {
        torchPivot.position.set(0.46, -0.22, 0);
        torchPivot.rotation.z = tilt;
      } else if (wall === 'south') {
        torchPivot.position.set(0, -0.22, -0.46);
        torchPivot.rotation.x = tilt;
      } else if (wall === 'north') {
        torchPivot.position.set(0, -0.22, 0.46);
        torchPivot.rotation.x = -tilt;
      }
    }
    visual.add(torchPivot);
  } else if (shape === 'button') {
    const btnMat = getBlockMaterial(baseId, maxAnisotropy);
    const btnPivot = new THREE.Group();
    const btn = new THREE.Mesh(SHARED_BUTTON_GEO, btnMat);
    btn.castShadow = castShadow;
    btn.receiveShadow = castShadow;
    btnPivot.add(btn);

    const isEW = facing === 'east' || facing === 'west';
    const inset = 0.5 - 1 / 16; // Exact 2px thick button resting flush against the surface
    if (wall === 'floor') {
      btnPivot.position.set(0, -inset, 0);
      if (isEW) btnPivot.rotation.y = Math.PI / 2;
    } else if (wall === 'ceiling') {
      btnPivot.position.set(0, inset, 0);
      btn.rotation.x = Math.PI;
      if (isEW) btnPivot.rotation.y = Math.PI / 2;
    } else if (wall === 'east') {
      btnPivot.position.set(-inset, 0, 0);
      btnPivot.rotation.y = Math.PI / 2;
      btn.rotation.x = Math.PI / 2;
    } else if (wall === 'west') {
      btnPivot.position.set(inset, 0, 0);
      btnPivot.rotation.y = -Math.PI / 2;
      btn.rotation.x = Math.PI / 2;
    } else if (wall === 'south') {
      btnPivot.position.set(0, 0, -inset);
      btn.rotation.x = Math.PI / 2;
    } else if (wall === 'north') {
      btnPivot.position.set(0, 0, inset);
      btn.rotation.x = -Math.PI / 2;
    }
    visual.add(btnPivot);
  } else if (shape === 'pressure_plate') {
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const plate = new THREE.Mesh(SHARED_PLATE_GEO, mat);
    plate.position.set(0, -0.46, 0);
    plate.receiveShadow = castShadow;
    visual.add(plate);
  } else if (shape === 'lever') {
    if (baseId === 'minecraft:tripwire_hook') {
      const woodMat = getNamedOpaqueMaterial('oak_planks', maxAnisotropy);
      const hookMat = getNamedCutoutMaterial('tripwire_hook', maxAnisotropy, {
        roughness: 0.42,
        metalness: 0.65,
      });
      const attached = Boolean(connect.hookAttached);
      const mount = new THREE.Group();

      // Back plate flush against +Z (+0.5); hook points forward toward -Z (north)
      const backPlate = new THREE.Mesh(SHARED_HOOK_BACK_GEO, woodMat);
      backPlate.position.set(0, -3 / 16, 7 / 16);
      backPlate.castShadow = castShadow;
      backPlate.receiveShadow = castShadow;
      mount.add(backPlate);

      const pegPivot = new THREE.Group();
      pegPivot.position.set(0, -2 / 16, 6 / 16);
      pegPivot.rotation.x = attached ? 0 : Math.PI / 4;
      const peg = new THREE.Mesh(SHARED_HOOK_PEG_GEO, woodMat);
      peg.position.set(0, 0, -2 / 16);
      peg.castShadow = castShadow;
      pegPivot.add(peg);
      mount.add(pegPivot);

      const ringPivot = new THREE.Group();
      ringPivot.position.set(0, attached ? -3.8 / 16 : -2 / 16, attached ? -1.3 / 16 : -2.8 / 16);
      ringPivot.rotation.x = attached ? -Math.PI / 8 : -Math.PI / 4;
      const ring = new THREE.Mesh(SHARED_HOOK_RING_GEO, hookMat);
      ring.position.set(0, 0, attached ? 1.8 / 16 : 4.5 / 16);
      ring.castShadow = castShadow;
      ringPivot.add(ring);
      mount.add(ringPivot);

      if (attached) {
        const wireMat = getTripwireMaterial(maxAnisotropy);
        const cord = new THREE.Mesh(SHARED_TRIPWIRE_HOOK_CORD_GEO, wireMat);
        cord.rotation.x = -Math.PI / 2 - Math.PI / 8;
        cord.position.set(0, -0.5 + 2.7 / 16, -4.6 / 16);
        mount.add(cord);
      }

      if (wall === 'east') {
        mount.rotation.y = -Math.PI / 2;
      } else if (wall === 'west') {
        mount.rotation.y = Math.PI / 2;
      } else if (wall === 'south') {
        mount.rotation.y = Math.PI;
      } else if (wall === 'north') {
        mount.rotation.y = 0;
      } else {
        mount.rotation.y = facingToRotationY(facing);
      }
      visual.add(mount);
    } else {
      const cobbleMat = getNamedOpaqueMaterial('cobblestone', maxAnisotropy);
      const leverMat = getNamedCutoutMaterial('lever', maxAnisotropy);
      const mount = new THREE.Group();
      const base = new THREE.Mesh(SHARED_VANILLA_LEVER_BASE_GEO, cobbleMat);
      base.position.set(0, 1.5 / 16, 0);
      base.castShadow = castShadow;
      const pivot = new THREE.Group();
      pivot.position.set(0, 1 / 16, 0);
      pivot.rotation.x = Math.PI / 4;
      const rod = new THREE.Mesh(SHARED_VANILLA_LEVER_ROD_GEO, leverMat);
      rod.position.set(0, 5 / 16, 0);
      rod.castShadow = castShadow;
      pivot.add(rod);
      mount.add(base, pivot);

      if (wall === 'floor') {
        mount.position.set(0, -0.5, 0);
        if (isLeverId(baseId)) {
          mount.rotation.y = facingToRotationY(facing);
        }
      } else if (wall === 'ceiling') {
        mount.position.set(0, 0.5, 0);
        if (isLeverId(baseId)) {
          mount.rotation.order = 'YXZ';
          mount.rotation.set(Math.PI, facingToRotationY(facing), 0);
        } else {
          mount.rotation.x = Math.PI;
        }
      } else if (wall === 'east') {
        mount.position.set(-0.5, 0, 0);
        mount.rotation.z = -Math.PI / 2;
      } else if (wall === 'west') {
        mount.position.set(0.5, 0, 0);
        mount.rotation.z = Math.PI / 2;
      } else if (wall === 'south') {
        mount.position.set(0, 0, -0.5);
        mount.rotation.x = Math.PI / 2;
      } else if (wall === 'north') {
        mount.position.set(0, 0, 0.5);
        mount.rotation.x = -Math.PI / 2;
      }
      visual.add(mount);
    }
  } else if (shape === 'redstone_wire') {
    if (baseId === 'minecraft:trip_wire') {
      const wireMat = getTripwireMaterial(maxAnisotropy);
      const yWire = -0.5 + 1.5 / 16;
      const n = connect.n;
      const e = connect.e;
      const s = connect.s;
      const w = connect.w;
      const count = (n ? 1 : 0) + (e ? 1 : 0) + (s ? 1 : 0) + (w ? 1 : 0);
      const nsOnly = (n || s) && !e && !w;
      const ewOnly = (e || w) && !n && !s;
      const addFull = (rotY: number) => {
        const wrap = new THREE.Group();
        wrap.rotation.y = rotY;
        const plane = new THREE.Mesh(SHARED_TRIPWIRE_FULL_GEO, wireMat);
        plane.rotation.x = -Math.PI / 2;
        plane.position.set(0, yWire, 0);
        wrap.add(plane);
        visual.add(wrap);
      };
      if (axis === 'x') {
        addFull(Math.PI / 2);
      } else if (axis === 'z') {
        addFull(0);
      } else if (nsOnly) {
        addFull(0);
      } else if (ewOnly) {
        addFull(Math.PI / 2);
      } else if (count === 0) {
        // Isolated String follows player/manual facing rotation (N-S or E-W)
        addFull(facing === 'east' || facing === 'west' ? Math.PI / 2 : 0);
      } else {
        const addWireArm = (rotY: number) => {
          const arm = new THREE.Group();
          arm.rotation.y = rotY;
          const seg = new THREE.Mesh(SHARED_TRIPWIRE_HALF_GEO, wireMat);
          seg.rotation.x = -Math.PI / 2;
          seg.position.set(0, yWire, -0.25);
          arm.add(seg);
          visual.add(arm);
        };
        if (n) addWireArm(0);
        if (e) addWireArm(-Math.PI / 2);
        if (s) addWireArm(Math.PI);
        if (w) addWireArm(Math.PI / 2);
      }
    } else {
      const dotMat = getNamedCutoutMaterial('redstone_dust_dot', maxAnisotropy, {
        emissive: true,
        emissiveColor: '#7a0602',
        emissiveIntensity: 0.35,
        polygonOffset: true,
      });
      const line0Mat = getNamedCutoutMaterial('redstone_dust_line0', maxAnisotropy, {
        emissive: true,
        emissiveColor: '#7a0602',
        emissiveIntensity: 0.35,
        polygonOffset: true,
      });
      const line1Mat = getNamedCutoutMaterial('redstone_dust_line1', maxAnisotropy, {
        emissive: true,
        emissiveColor: '#7a0602',
        emissiveIntensity: 0.35,
        polygonOffset: true,
      });

      const n = connect.n;
      const e = connect.e;
      const s = connect.s;
      const w = connect.w;
      const upN = Boolean(connect.upN);
      const upE = Boolean(connect.upE);
      const upS = Boolean(connect.upS);
      const upW = Boolean(connect.upW);
      const count = (n ? 1 : 0) + (e ? 1 : 0) + (s ? 1 : 0) + (w ? 1 : 0);

      const straightNS = count === 1 ? n || s : n && s && !e && !w;
      const straightEW = count === 1 ? e || w : e && w && !n && !s;

      if (straightNS || straightEW) {
        const line = new THREE.Mesh(SHARED_GROUND_OVERLAY_GEO, line0Mat);
        line.rotation.order = 'YXZ';
        line.rotation.set(-Math.PI / 2, straightEW ? Math.PI / 2 : 0, 0);
        line.position.set(0, -0.491, 0);
        visual.add(line);
      } else {
        const dot = new THREE.Mesh(SHARED_GROUND_OVERLAY_GEO, dotMat);
        dot.rotation.order = 'YXZ';
        dot.rotation.set(-Math.PI / 2, count === 0 ? facingToRotationY(facing) : 0, 0);
        dot.position.set(0, -0.492, 0);
        visual.add(dot);

        const addArm = (rotY: number) => {
          const arm = new THREE.Group();
          arm.rotation.y = rotY;
          const plane = new THREE.Mesh(SHARED_REDSTONE_SIDE_GEO, line0Mat);
          plane.rotation.x = -Math.PI / 2;
          plane.position.set(0, -0.491, -0.25);
          arm.add(plane);
          visual.add(arm);
        };
        if (n) addArm(0);
        if (e) addArm(-Math.PI / 2);
        if (s) addArm(Math.PI);
        if (w) addArm(Math.PI / 2);
      }

      const addUp = (px: number, pz: number, rotY: number) => {
        const upPlane = new THREE.Mesh(SHARED_REDSTONE_UP_GEO, line1Mat);
        upPlane.position.set(px, 0.008, pz);
        upPlane.rotation.y = rotY;
        visual.add(upPlane);
      };
      if (upN) addUp(0, -0.484, 0);
      if (upE) addUp(0.484, 0, -Math.PI / 2);
      if (upS) addUp(0, 0.484, Math.PI);
      if (upW) addUp(-0.484, 0, Math.PI / 2);
    }
  } else if (shape === 'repeater' || shape === 'comparator') {
    visual.rotation.y = facingToRotationY(facing);
    const topTex =
      shortBaseId === 'powered_repeater'
        ? 'repeater_on'
        : shortBaseId === 'powered_comparator'
        ? 'comparator_on'
        : shape === 'repeater'
        ? 'repeater'
        : 'comparator';
    const sideMat = getNamedOpaqueMaterial('smooth_stone', maxAnisotropy);
    const topMat = getNamedOpaqueMaterial(topTex, maxAnisotropy);
    const slab = new THREE.Mesh(SHARED_REDSTONE_BASE_GEO, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    slab.position.set(0, -0.5 + 1 / 16, 0);
    slab.receiveShadow = castShadow;
    visual.add(slab);

    const t1 = new THREE.Mesh(SHARED_MINI_TORCH_GEO, SHARED_FLAME_REDSTONE_MAT);
    const t2 = new THREE.Mesh(SHARED_MINI_TORCH_GEO, SHARED_FLAME_REDSTONE_MAT);
    if (shape === 'repeater') {
      t1.position.set(0, -0.24, -0.25);
      t2.position.set(0, -0.24, 0.14);
      visual.add(t1, t2);
    } else {
      t1.position.set(-0.22, -0.24, 0.22);
      t2.position.set(0.22, -0.24, 0.22);
      const t3 = new THREE.Mesh(SHARED_MINI_TORCH_GEO, SHARED_FLAME_REDSTONE_MAT);
      t3.position.set(0, -0.24, -0.24);
      visual.add(t1, t2, t3);
    }
  } else if (shape === 'hopper') {
    const outM = getNamedOpaqueMaterial('hopper_outside', maxAnisotropy, { roughness: 0.45, metalness: 0.7 });
    const topM = getNamedCutoutMaterial('hopper_top', maxAnisotropy, { roughness: 0.45, metalness: 0.7 });
    const inM = getNamedOpaqueMaterial('hopper_inside', maxAnisotropy, { roughness: 0.55, metalness: 0.65 });
    const plate = new THREE.Mesh(SHARED_HOPPER_PLATE_GEO, [outM, outM, inM, inM, outM, outM]);
    plate.position.set(0, -0.5 + 10.5 / 16, 0);
    const rimEW = [outM, outM, topM, outM, outM, outM];
    const rW = new THREE.Mesh(SHARED_HOPPER_RIM_EW_GEO, rimEW);
    rW.position.set(-7 / 16, -0.5 + 13.5 / 16, 0);
    const rE = new THREE.Mesh(SHARED_HOPPER_RIM_EW_GEO, rimEW);
    rE.position.set(7 / 16, -0.5 + 13.5 / 16, 0);
    const rimNS = [outM, outM, topM, outM, outM, outM];
    const rN = new THREE.Mesh(SHARED_HOPPER_RIM_NS_GEO, rimNS);
    rN.position.set(0, -0.5 + 13.5 / 16, -7 / 16);
    const rS = new THREE.Mesh(SHARED_HOPPER_RIM_NS_GEO, rimNS);
    rS.position.set(0, -0.5 + 13.5 / 16, 7 / 16);
    const funnel = new THREE.Mesh(SHARED_HOPPER_FUNNEL_GEO, [outM, outM, inM, inM, outM, outM]);
    funnel.position.set(0, -0.5 + 7 / 16, 0);
    const spout = new THREE.Mesh(SHARED_HOPPER_SPOUT_GEO, [outM, outM, inM, inM, outM, outM]);
    if (vertical === 'down' || vertical === 'up') {
      spout.position.set(0, -0.5 + 2 / 16, 0);
    } else {
      // Sideways hopper spout points forward (-Z in local space rotated by facing)
      visual.rotation.y = facingToRotationY(facing);
      spout.position.set(0, -0.5 + 6 / 16, -6 / 16);
    }
    plate.castShadow = castShadow;
    funnel.castShadow = castShadow;
    spout.castShadow = castShadow;
    visual.add(plate, rW, rE, rN, rS, funnel, spout);
  } else if (shape === 'bed') {
    visual.rotation.y = facingToRotationY(facing);
    const woodMat = getNamedOpaqueMaterial('oak_planks', maxAnisotropy, { roughness: 0.85 });
    const bedColorName = shortBaseId === 'bed' ? 'red' : shortBaseId.replace(/_bed$/, '');
    const blanketMat = getNamedOpaqueMaterial(`${bedColorName}_wool`, maxAnisotropy, { roughness: 0.94 });
    const sheetMat = getNamedOpaqueMaterial('white_wool', maxAnisotropy, { roughness: 0.94 });

    // Authentic 2-block-long Minecraft bed spanning foot (z = 0) to head (z = -1)
    const base = new THREE.Mesh(SHARED_BED_BASE_GEO, woodMat);
    base.position.set(0, -0.23, -0.5);
    base.castShadow = castShadow;
    base.receiveShadow = castShadow;

    const blanket = new THREE.Mesh(SHARED_BED_BLANKET_GEO, blanketMat);
    blanket.position.set(0, -0.04, -0.28);
    blanket.castShadow = castShadow;
    blanket.receiveShadow = castShadow;

    const headSheet = new THREE.Mesh(SHARED_BED_HEAD_SHEET_GEO, sheetMat);
    headSheet.position.set(0, -0.04, -1.26);
    headSheet.castShadow = castShadow;
    headSheet.receiveShadow = castShadow;

    const pillow = new THREE.Mesh(SHARED_BED_PILLOW_GEO, sheetMat);
    pillow.position.set(0, 0.08, -1.26);
    pillow.castShadow = castShadow;

    const legs: [number, number][] = [
      [-0.39, 0.38],
      [0.39, 0.38],
      [-0.39, -1.38],
      [0.39, -1.38],
    ];
    for (const [lx, lz] of legs) {
      const leg = new THREE.Mesh(SHARED_BED_LEG_GEO, woodMat);
      leg.position.set(lx, -0.41, lz);
      leg.castShadow = castShadow;
      leg.receiveShadow = castShadow;
      visual.add(leg);
    }
    visual.add(base, blanket, headSheet, pillow);
  } else if (shape === 'lantern') {
    if (shortBaseId === 'bell') {
      visual.rotation.y = facingToRotationY(facing);
      const stoneM = getNamedOpaqueMaterial('stone', maxAnisotropy);
      const barM = getNamedOpaqueMaterial('dark_oak_planks', maxAnisotropy);
      const pL = new THREE.Mesh(SHARED_BELL_POST_GEO, stoneM);
      pL.position.set(-7 / 16, 0, 0);
      pL.castShadow = castShadow;
      const pR = new THREE.Mesh(SHARED_BELL_POST_GEO, stoneM);
      pR.position.set(7 / 16, 0, 0);
      pR.castShadow = castShadow;
      const topBar = new THREE.Mesh(SHARED_BELL_BAR_GEO, barM);
      topBar.position.set(0, -0.5 + 14 / 16, 0);
      const bellBody = new THREE.Mesh(SHARED_BELL_BODY_GEO, SHARED_GOLD_BELL_MAT);
      bellBody.position.set(0, -0.5 + 8.5 / 16, 0);
      bellBody.castShadow = castShadow;
      const bellRim = new THREE.Mesh(SHARED_BELL_RIM_GEO, SHARED_GOLD_BELL_MAT);
      bellRim.position.set(0, -0.5 + 4 / 16, 0);
      visual.add(pL, pR, topBar, bellBody, bellRim);
    } else {
      const lanternTex = shortBaseId.includes('oxidized_copper_lantern')
        ? 'oxidized_copper_lantern'
        : shortBaseId.includes('weathered_copper_lantern')
        ? 'weathered_copper_lantern'
        : shortBaseId.includes('exposed_copper_lantern')
        ? 'exposed_copper_lantern'
        : shortBaseId.includes('copper_lantern') || shortBaseId === 'copper_wall_lantern'
        ? 'copper_lantern'
        : def.soul
        ? 'soul_lantern'
        : 'lantern';
      const glowColor = shortBaseId.includes('copper_lantern') || shortBaseId === 'copper_wall_lantern'
        ? '#58f0a0'
        : def.soul
        ? '#5ceeff'
        : '#ffbb44';
      const mat = getNamedCutoutMaterial(lanternTex, maxAnisotropy, {
        emissive: true,
        emissiveColor: glowColor,
        emissiveIntensity: 0.42,
      });
      // Exact vanilla Minecraft template_lantern.json: 6x7x6 body + 4x2x4 cap + crossed top ring
      const body = new THREE.Mesh(SHARED_LANTERN_UV_BODY_GEO, mat);
      body.position.set(0, -0.5 + 3.5 / 16, 0);
      body.castShadow = castShadow;
      const cap = new THREE.Mesh(SHARED_LANTERN_UV_CAP_GEO, mat);
      cap.position.set(0, -0.5 + 8 / 16, 0);
      const r1 = new THREE.Mesh(SHARED_LANTERN_UV_RING1_GEO, mat);
      r1.position.set(0, -0.5 + 10 / 16, 0);
      r1.rotation.y = Math.PI / 4;
      const r2 = new THREE.Mesh(SHARED_LANTERN_UV_RING2_GEO, mat);
      r2.position.set(0, -0.5 + 10 / 16, 0);
      r2.rotation.y = -Math.PI / 4;
      visual.add(body, cap, r1, r2);
    }
  } else if (shape === 'chest') {
    visual.rotation.y = facingToRotationY(facing);
    const isEnder = shortBaseId === 'ender_chest';
    const isCopper = shortBaseId === 'copper_chest';
    const isTrapped = shortBaseId === 'trapped_chest';
    const chestKind = isEnder ? 'ender' : isCopper ? 'copper' : isTrapped ? 'trapped' : 'normal';
    const isDouble = chestConnect !== 'none' && !isEnder;
    const sheetPath = isDouble
      ? `chest/${chestKind}_${chestConnect === 'posX' ? 'left' : 'right'}.png`
      : `chest/${chestKind}.png`;
    const realChestMat = getEntityChestMaterial(sheetPath, maxAnisotropy);
    if (!isDouble) {
      const base = new THREE.Mesh(SHARED_CHEST_S_BASE_GEO, realChestMat);
      base.position.set(0, -0.5 + 5 / 16, 0);
      base.castShadow = castShadow;
      base.receiveShadow = castShadow;
      const lid = new THREE.Mesh(SHARED_CHEST_S_LID_GEO, realChestMat);
      lid.position.set(0, -0.5 + 12.5 / 16, 0);
      lid.castShadow = castShadow;
      lid.receiveShadow = castShadow;
      const latch = new THREE.Mesh(SHARED_CHEST_S_LATCH_GEO, realChestMat);
      latch.position.set(0, -0.5 + 9.5 / 16, 7.5 / 16);
      visual.add(base, lid, latch);
    } else {
      const dir = chestConnect === 'posX' ? 1 : -1;
      const base = new THREE.Mesh(SHARED_CHEST_D_BASE_GEO, realChestMat);
      base.position.set(dir * (0.5 / 16), -0.5 + 5 / 16, 0);
      base.castShadow = castShadow;
      base.receiveShadow = castShadow;
      const lid = new THREE.Mesh(SHARED_CHEST_D_LID_GEO, realChestMat);
      lid.position.set(dir * (0.5 / 16), -0.5 + 12.5 / 16, 0);
      lid.castShadow = castShadow;
      lid.receiveShadow = castShadow;
      const latch = new THREE.Mesh(SHARED_CHEST_D_LATCH_GEO, realChestMat);
      latch.position.set(dir * (7.5 / 16), -0.5 + 9.5 / 16, 7.5 / 16);
      visual.add(base, lid, latch);
    }
  } else if (shape === 'slab') {
  if (shortBaseId === 'stonecutter_block') {
      visual.rotation.y = facingToRotationY(facing);
      const sideM = getNamedCutoutMaterial('stonecutter_side', maxAnisotropy);
      const topM = getNamedOpaqueMaterial('stonecutter_top', maxAnisotropy);
      const botM = getNamedOpaqueMaterial('stonecutter_bottom', maxAnisotropy);
      const base = new THREE.Mesh(SHARED_STONECUTTER_BASE_GEO, [sideM, sideM, topM, botM, sideM, sideM]);
      base.position.set(0, -0.5 + 9 / 32, 0);
      base.castShadow = castShadow;
      base.receiveShadow = castShadow;
      const saw = new THREE.Mesh(SHARED_STONECUTTER_SAW_GEO, getNamedCutoutMaterial('stonecutter_saw', maxAnisotropy));
      saw.position.set(0, -0.5 + 12.5 / 16, 0);
      visual.add(base, saw);
    } else if (shortBaseId === 'enchanting_table') {
      const sideM = getNamedCutoutMaterial('enchanting_table_side', maxAnisotropy);
      const topM = getNamedOpaqueMaterial('enchanting_table_top', maxAnisotropy);
      const botM = getNamedOpaqueMaterial('enchanting_table_bottom', maxAnisotropy);
      const m = new THREE.Mesh(SHARED_ENCHANTING_GEO, [sideM, sideM, topM, botM, sideM, sideM]);
      m.position.set(0, -0.5 + 6 / 16, 0);
      m.castShadow = castShadow;
      m.receiveShadow = castShadow;
      visual.add(m);
    } else if (shortBaseId === 'end_portal_frame') {
      visual.rotation.y = facingToRotationY(facing);
      const sideM = getNamedCutoutMaterial('end_portal_frame_side', maxAnisotropy);
      const topM = getNamedOpaqueMaterial('end_portal_frame_top', maxAnisotropy);
      const botM = getNamedOpaqueMaterial('end_stone', maxAnisotropy);
      const m = new THREE.Mesh(SHARED_END_PORTAL_FRAME_GEO, [sideM, sideM, topM, botM, sideM, sideM]);
      m.position.set(0, -0.5 + 13 / 32, 0);
      m.castShadow = castShadow;
      m.receiveShadow = castShadow;
      visual.add(m);
    } else if (shortBaseId === 'daylight_detector' || shortBaseId === 'daylight_detector_inverted') {
      const sideM = getNamedOpaqueMaterial('daylight_detector_side', maxAnisotropy);
      const topM = getNamedOpaqueMaterial(
        shortBaseId === 'daylight_detector_inverted' ? 'daylight_detector_inverted_top' : 'daylight_detector_top',
        maxAnisotropy,
      );
      const m = new THREE.Mesh(SHARED_DAYLIGHT_GEO, [sideM, sideM, topM, sideM, sideM, sideM]);
      m.position.set(0, -0.5 + 3 / 16, 0);
      m.castShadow = castShadow;
      m.receiveShadow = castShadow;
      visual.add(m);
    } else if (shortBaseId === 'sculk_sensor' || shortBaseId === 'calibrated_sculk_sensor') {
      const isCal = shortBaseId === 'calibrated_sculk_sensor';
      if (isCal) visual.rotation.y = facingToRotationY(facing);
      const sideM = getNamedCutoutMaterial(isCal ? 'calibrated_sculk_sensor_input_side' : 'sculk_sensor_side', maxAnisotropy);
      const topM = getNamedOpaqueMaterial(isCal ? 'calibrated_sculk_sensor_top' : 'sculk_sensor_top', maxAnisotropy);
      const botM = getNamedOpaqueMaterial('sculk_sensor_bottom', maxAnisotropy);
      const base = new THREE.Mesh(SHARED_SCULK_BASE_GEO, [sideM, sideM, topM, botM, sideM, sideM]);
      base.position.set(0, -0.25, 0);
      base.castShadow = castShadow;
      base.receiveShadow = castShadow;
      visual.add(base);
      const tMat = getNamedCutoutMaterial('sculk_sensor_tendril_inactive', maxAnisotropy);
      const corners: [number, number, number][] = [
        [-5 / 16, -5 / 16, Math.PI / 4],
        [5 / 16, -5 / 16, -Math.PI / 4],
        [5 / 16, 5 / 16, Math.PI / 4],
        [-5 / 16, 5 / 16, -Math.PI / 4],
      ];
      for (const [cx, cz, ry] of corners) {
        const t = new THREE.Mesh(SHARED_SCULK_TENDRIL_GEO, tMat);
        t.position.set(cx, 0.25, cz);
        t.rotation.y = ry;
        visual.add(t);
      }
      if (isCal) {
        const amethystM = getNamedCutoutMaterial('calibrated_sculk_sensor_amethyst', maxAnisotropy);
        const shard = new THREE.Mesh(SHARED_SCULK_TENDRIL_GEO, amethystM);
        shard.position.set(0, 0.25, 0);
        visual.add(shard);
      }
    } else if (shortBaseId === 'sculk_shrieker') {
      const sideM = getNamedCutoutMaterial('sculk_shrieker_side', maxAnisotropy);
      const innerM = getNamedOpaqueMaterial('sculk_shrieker_inner_top', maxAnisotropy);
      const botM = getNamedOpaqueMaterial('sculk_shrieker_bottom', maxAnisotropy);
      const rimTopM = getNamedCutoutMaterial('sculk_shrieker_top', maxAnisotropy);
      const base = new THREE.Mesh(SHARED_SCULK_BASE_GEO, [sideM, sideM, innerM, botM, sideM, sideM]);
      base.position.set(0, -0.25, 0);
      base.castShadow = castShadow;
      base.receiveShadow = castShadow;
      const rimSideM = getNamedCutoutMaterial('sculk_shrieker_side', maxAnisotropy);
      const rim = new THREE.Mesh(SHARED_SCULK_SHRIEKER_RIM_GEO, [rimSideM, rimSideM, rimTopM, innerM, rimSideM, rimSideM]);
      rim.position.set(0, 3.5 / 16, 0);
      rim.castShadow = castShadow;
      visual.add(base, rim);
    } else if (isShelfBlockId(baseId)) {
      // Authentic vertical wall-mounted recessed wooden shelf (template_shelf_body + template_shelf_unpowered)
      visual.rotation.y = facingToRotationY(facing);
      const wood = shortBaseId.startsWith('shelf_')
        ? shortBaseId.slice(6)
        : shortBaseId.replace(/_shelf$/, '');
      const shelfMat = getNamedOpaqueMaterial(`${wood}_shelf`, maxAnisotropy);
      const body = new THREE.Mesh(SHARED_SHELF_BODY_GEO, shelfMat);
      body.position.set(0, 0, -0.5 + 1.5 / 16);
      body.castShadow = castShadow;
      body.receiveShadow = castShadow;
      const bottomLip = new THREE.Mesh(SHARED_SHELF_BOTTOM_GEO, shelfMat);
      bottomLip.position.set(0, -0.5 + 2 / 16, -0.5 + 4 / 16);
      bottomLip.castShadow = castShadow;
      bottomLip.receiveShadow = castShadow;
      const topLip = new THREE.Mesh(SHARED_SHELF_TOP_GEO, shelfMat);
      topLip.position.set(0, 0.5 - 2 / 16, -0.5 + 4 / 16);
      topLip.castShadow = castShadow;
      topLip.receiveShadow = castShadow;
      const recess = new THREE.Mesh(SHARED_SHELF_RECESS_GEO, shelfMat);
      recess.position.set(0, 0, -0.5 + 3 / 16 + 0.001);
      recess.receiveShadow = castShadow;
      visual.add(body, bottomLip, topLip, recess);
    } else {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      if (isDouble) {
        const bottomSlab = new THREE.Mesh(SHARED_SLAB_GEO, mat);
        bottomSlab.position.set(0, -0.25, 0);
        bottomSlab.castShadow = castShadow;
        bottomSlab.receiveShadow = castShadow;
        const topSlab = new THREE.Mesh(SHARED_SLAB_GEO, mat);
        topSlab.position.set(0, 0.25, 0);
        topSlab.castShadow = castShadow;
        topSlab.receiveShadow = castShadow;
        visual.add(bottomSlab, topSlab);
      } else {
        const slab = new THREE.Mesh(SHARED_SLAB_GEO, mat);
        slab.position.set(0, half === 'top' ? 0.25 : -0.25, 0);
        slab.castShadow = castShadow;
        slab.receiveShadow = castShadow;
        visual.add(slab);
      }
    }
  } else if (shape === 'carpet') {
    if (shortBaseId === 'snow_layer') {
      const layers = Math.max(1, Math.min(8, stackCount));
      const mat = getNamedOpaqueMaterial('snow', maxAnisotropy);
      const sheet = new THREE.Mesh(SHARED_SNOW_LAYER_GEO, mat);
      sheet.scale.set(1, layers, 1);
      sheet.position.set(0, -0.5 + layers / 16, 0);
      sheet.castShadow = castShadow;
      sheet.receiveShadow = castShadow;
      visual.add(sheet);
    } else if (
      shortBaseId === 'pink_petals' ||
      shortBaseId === 'wildflowers' ||
      shortBaseId === 'leaf_litter'
    ) {
      if (def.rotatable) visual.rotation.y = facingToRotationY(facing);
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const petalCount = Math.max(1, Math.min(4, stackCount));
      const quadLayout: Array<[number, number, number]> = [
        [-0.24, -0.24, 0],
        [0.24, -0.24, Math.PI / 2],
        [0.24, 0.24, Math.PI],
        [-0.24, 0.24, -Math.PI / 2],
      ];
      for (let i = 0; i < petalCount; i++) {
        const [qx, qz, rotZ] = quadLayout[i];
        const plane = new THREE.Mesh(SHARED_GROUND_OVERLAY_GEO, mat);
        plane.rotation.set(-Math.PI / 2, 0, rotZ);
        plane.scale.set(0.5, 0.5, 1);
        plane.position.set(qx, -0.49 + i * 0.0004, qz);
        plane.receiveShadow = castShadow;
        visual.add(plane);
      }
    } else if (isFlatGroundOverlayId(baseId)) {
      if (def.rotatable) visual.rotation.y = facingToRotationY(facing);
      // Flat ground overlay (sculk_vein, pale_moss_carpet, lily_pad, frogspawn, glow_lichen, resin_clump)
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const plane = new THREE.Mesh(SHARED_GROUND_OVERLAY_GEO, mat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(0, -0.49, 0);
      plane.receiveShadow = castShadow;
      visual.add(plane);
    } else {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const sheet = new THREE.Mesh(SHARED_CARPET_GEO, mat);
      sheet.position.set(0, -0.465, 0);
      sheet.receiveShadow = castShadow;
      visual.add(sheet);
    }
  } else if (shape === 'trapdoor') {
    visual.rotation.y = facingToRotationY(facing);
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const panel = new THREE.Mesh(SHARED_TRAPDOOR_GEO, mat);
    if (open) {
      // Exact official Minecraft template_orientable_trapdoor_open.json: vertical against +Z hinge edge
      panel.rotation.x = Math.PI / 2;
      panel.position.set(0, 0, 0.5 - 3 / 32);
    } else {
      panel.position.set(0, half === 'top' ? 0.5 - 3 / 32 : -0.5 + 3 / 32, 0);
    }
    panel.castShadow = castShadow;
    panel.receiveShadow = castShadow;
    visual.add(panel);
  } else if (shape === 'pane') {
    const isBars = shortBaseId.endsWith('_bars');
    if (isBars) {
      const barsTex = shortBaseId === 'waxed_copper_bars' ? 'copper_bars' : shortBaseId;
      const barMat = getNamedCutoutMaterial(barsTex, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_BARS_POST_PLANE_GEO, barMat);
      const p2 = new THREE.Mesh(SHARED_BARS_POST_PLANE_GEO, barMat);
      p2.rotation.y = Math.PI / 2;
      visual.add(p1, p2);
      if (connect.n) {
        const a = new THREE.Mesh(SHARED_BARS_ARM_PLANE_GEO, barMat);
        a.rotation.y = Math.PI / 2;
        a.position.set(0, 0, -4.5 / 16);
        visual.add(a);
      }
      if (connect.s) {
        const a = new THREE.Mesh(SHARED_BARS_ARM_PLANE_GEO, barMat);
        a.rotation.y = Math.PI / 2;
        a.position.set(0, 0, 4.5 / 16);
        visual.add(a);
      }
      if (connect.e) {
        const a = new THREE.Mesh(SHARED_BARS_ARM_PLANE_GEO, barMat);
        a.position.set(4.5 / 16, 0, 0);
        visual.add(a);
      }
      if (connect.w) {
        const a = new THREE.Mesh(SHARED_BARS_ARM_PLANE_GEO, barMat);
        a.position.set(-4.5 / 16, 0, 0);
        visual.add(a);
      }
    } else {
      const realFaces = getBlockRealFaces(baseId);
      const paneTex = realFaces?.side ?? 'glass';
      const edgeTex = realFaces?.top ?? 'glass_pane_top';
      const glassM = makeMaterialForNamed(paneTex, def, maxAnisotropy);
      const edgeM = makeMaterialForNamed(edgeTex, def, maxAnisotropy);
      const inv = SHARED_INVISIBLE_MAT;
      const n = Boolean(connect.n);
      const s = Boolean(connect.s);
      const e = Boolean(connect.e);
      const w = Boolean(connect.w);

      if (n && s && !e && !w) {
        const span = new THREE.Mesh(SHARED_PANE_FULL_NS_GEO, [glassM, glassM, edgeM, edgeM, inv, inv]);
        span.castShadow = castShadow;
        visual.add(span);
      } else if (e && w && !n && !s) {
        const span = new THREE.Mesh(SHARED_PANE_FULL_EW_GEO, [inv, inv, edgeM, edgeM, glassM, glassM]);
        span.castShadow = castShadow;
        visual.add(span);
      } else {
        const hasNS = n || s;
        const hasEW = e || w;
        const postMats =
          !hasNS && !hasEW
            ? edgeM
            : hasNS && !hasEW
              ? [glassM, glassM, edgeM, edgeM, s ? inv : edgeM, n ? inv : edgeM]
              : hasEW && !hasNS
                ? [e ? inv : edgeM, w ? inv : edgeM, edgeM, edgeM, glassM, glassM]
                : [e ? inv : edgeM, w ? inv : edgeM, edgeM, edgeM, s ? inv : edgeM, n ? inv : edgeM];
        const post = new THREE.Mesh(SHARED_PANE_POST_EDGE_GEO, postMats);
        post.castShadow = castShadow;
        visual.add(post);

        if (n) {
          const a = new THREE.Mesh(SHARED_PANE_ARM_N_GEO, [glassM, glassM, edgeM, edgeM, inv, edgeM]);
          a.position.set(0, 0, -0.28125);
          a.castShadow = castShadow;
          visual.add(a);
        }
        if (s) {
          const a = new THREE.Mesh(SHARED_PANE_ARM_S_GEO, [glassM, glassM, edgeM, edgeM, edgeM, inv]);
          a.position.set(0, 0, 0.28125);
          a.castShadow = castShadow;
          visual.add(a);
        }
        if (e) {
          const a = new THREE.Mesh(SHARED_PANE_ARM_E_GEO, [edgeM, inv, edgeM, edgeM, glassM, glassM]);
          a.position.set(0.28125, 0, 0);
          a.castShadow = castShadow;
          visual.add(a);
        }
        if (w) {
          const a = new THREE.Mesh(SHARED_PANE_ARM_W_GEO, [inv, edgeM, edgeM, edgeM, glassM, glassM]);
          a.position.set(-0.28125, 0, 0);
          a.castShadow = castShadow;
          visual.add(a);
        }
      }
    }
  } else if (shape === 'rail') {
    const railShape: RailShape =
      connect.railShape ?? (facing === 'east' || facing === 'west' ? 'east_west' : 'north_south');
    const isSlope =
      railShape === 'ascending_north' ||
      railShape === 'ascending_south' ||
      railShape === 'ascending_east' ||
      railShape === 'ascending_west';
    const isCurve =
      railShape === 'south_east' ||
      railShape === 'south_west' ||
      railShape === 'north_west' ||
      railShape === 'north_east';

    const baseMat = getBlockMaterial(baseId, maxAnisotropy);
    const pivot = new THREE.Group();
    if (isSlope) {
      const plane = new THREE.Mesh(SHARED_RAIL_SLOPE_GEO, baseMat);
      plane.rotation.x = -Math.PI / 4;
      plane.position.set(0, 0.02, 0);
      pivot.add(plane);
      if (railShape === 'ascending_west') pivot.rotation.y = Math.PI / 2;
      else if (railShape === 'ascending_south') pivot.rotation.y = Math.PI;
      else if (railShape === 'ascending_east') pivot.rotation.y = -Math.PI / 2;
    } else if (isCurve) {
      const curveMat = getNamedCutoutMaterial('rail_corner', maxAnisotropy, {
        polygonOffset: true,
        roughness: 0.5,
      });
      const plane = new THREE.Mesh(SHARED_RAIL_GEO, curveMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(0, -0.48, 0);
      pivot.add(plane);
      if (railShape === 'north_east') pivot.rotation.y = Math.PI / 2;
      else if (railShape === 'north_west') pivot.rotation.y = Math.PI;
      else if (railShape === 'south_west') pivot.rotation.y = -Math.PI / 2;
    } else {
      const plane = new THREE.Mesh(SHARED_RAIL_GEO, baseMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(0, -0.48, 0);
      pivot.add(plane);
      if (railShape === 'east_west') pivot.rotation.y = Math.PI / 2;
    }
    visual.add(pivot);
  } else if (shape === 'cross') {
    const shortId = baseId.replace(/^minecraft:/, '');
    if (shortId === 'azalea' || shortId === 'flowering_azalea') {
      // Exact official Minecraft template_azalea.json: open canopy lid + 4 hanging 11px side skirts + crossed inner stem
      const sideMat = getNamedCutoutMaterial(
        shortId === 'flowering_azalea' ? 'flowering_azalea_side' : 'azalea_side',
        maxAnisotropy,
      );
      const topMat = getNamedCutoutMaterial(
        shortId === 'flowering_azalea' ? 'flowering_azalea_top' : 'azalea_top',
        maxAnisotropy,
      );
      const stemMat = getNamedCutoutMaterial('azalea_plant', maxAnisotropy);

      const topPlane = new THREE.Mesh(SHARED_AZALEA_TOP_GEO, topMat);
      topPlane.rotation.x = -Math.PI / 2;
      topPlane.position.set(0, 0.5, 0);
      topPlane.castShadow = castShadow;
      topPlane.receiveShadow = castShadow;

      const sideY = -0.5 + (5 + 16) / 32; // y = 5..16 px
      const sideEdge = 0.5 - 0.001;
      const sideN = new THREE.Mesh(SHARED_AZALEA_SIDE_GEO, sideMat);
      sideN.position.set(0, sideY, -sideEdge);
      sideN.castShadow = castShadow;
      sideN.receiveShadow = castShadow;

      const sideS = new THREE.Mesh(SHARED_AZALEA_SIDE_GEO, sideMat);
      sideS.position.set(0, sideY, sideEdge);
      sideS.rotation.y = Math.PI;
      sideS.castShadow = castShadow;
      sideS.receiveShadow = castShadow;

      const sideW = new THREE.Mesh(SHARED_AZALEA_SIDE_GEO, sideMat);
      sideW.position.set(-sideEdge, sideY, 0);
      sideW.rotation.y = Math.PI / 2;
      sideW.castShadow = castShadow;
      sideW.receiveShadow = castShadow;

      const sideE = new THREE.Mesh(SHARED_AZALEA_SIDE_GEO, sideMat);
      sideE.position.set(sideEdge, sideY, 0);
      sideE.rotation.y = -Math.PI / 2;
      sideE.castShadow = castShadow;
      sideE.receiveShadow = castShadow;

      const s1 = new THREE.Mesh(SHARED_AZALEA_STEM_GEO, stemMat);
      s1.position.set(0, -0.5 + 15.9 / 32, 0);
      s1.rotation.y = Math.PI / 4;
      s1.castShadow = castShadow;

      const s2 = new THREE.Mesh(SHARED_AZALEA_STEM_GEO, stemMat);
      s2.position.set(0, -0.5 + 15.9 / 32, 0);
      s2.rotation.y = -Math.PI / 4;
      s2.castShadow = castShadow;

      visual.add(topPlane, sideN, sideS, sideW, sideE, s1, s2);
    } else if (shortId === 'fire' || shortId === 'soul_fire') {
      const mat = getNamedCutoutMaterial(shortId === 'soul_fire' ? 'soul_fire_0' : 'fire_0', maxAnisotropy, {
        emissive: true,
        emissiveColor: shortId === 'soul_fire' ? '#3eeeff' : '#ffaa33',
        emissiveIntensity: 0.92,
      });
      const p1 = new THREE.Mesh(SHARED_FIRE_PLANE_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_FIRE_PLANE_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'short_dry_grass') {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DRY_GRASS_SHORT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      p1.position.set(0, -0.14, 0);
      const p2 = new THREE.Mesh(SHARED_DRY_GRASS_SHORT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      p2.position.set(0, -0.14, 0);
      visual.add(p1, p2);
    } else if (shortId === 'tall_dry_grass') {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DRY_GRASS_TALL_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DRY_GRASS_TALL_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'bamboo') {
      // Authentic vanilla Minecraft bamboo column: seamless 3x16x3 stalk + top-anchored foliage distribution
      const stalkMat = getNamedCutoutMaterial('bamboo_stalk', maxAnisotropy);
      const stalk = new THREE.Mesh(SHARED_BAMBOO_STALK_GEO, stalkMat);
      stalk.castShadow = castShadow;
      stalk.receiveShadow = castShadow;
      visual.add(stalk);

      const distFromTop = connect.plantDistFromTop ?? 0;
      const totalHeight = connect.plantTotal ?? 1;
      const leafTex =
        distFromTop === 0
          ? 'bamboo_large_leaves'
          : distFromTop === 1
          ? totalHeight >= 4
            ? 'bamboo_large_leaves'
            : 'bamboo_small_leaves'
          : distFromTop === 2
          ? 'bamboo_small_leaves'
          : null;
      if (leafTex) {
        const leavesMat = getNamedCutoutMaterial(leafTex, maxAnisotropy);
        const l1 = new THREE.Mesh(SHARED_BAMBOO_LEAVES_GEO, leavesMat);
        const l2 = new THREE.Mesh(SHARED_BAMBOO_LEAVES_GEO, leavesMat);
        l2.rotation.y = Math.PI / 2;
        visual.add(l1, l2);
      }
    } else if (shortId === 'kelp' || shortId === 'kelp_plant') {
      // Authentic Minecraft kelp: seamless kelp_plant stem below another kelp, wavy kelp tip on top
      const texName = connect.plantUp ? 'kelp_plant' : 'kelp';
      const mat = getNamedCutoutMaterial(texName, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'twisting_vines' || shortId === 'twisting_vines_plant') {
      const texName = connect.plantUp ? 'twisting_vines_plant' : 'twisting_vines';
      const mat = getNamedCutoutMaterial(texName, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'weeping_vines' || shortId === 'weeping_vines_plant') {
      const texName = connect.plantDown ? 'weeping_vines_plant' : 'weeping_vines';
      const mat = getNamedCutoutMaterial(texName, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (
      shortId === 'cave_vines' ||
      shortId === 'cave_vines_plant' ||
      shortId === 'cave_vines_body_with_berries' ||
      shortId === 'cave_vines_head_with_berries'
    ) {
      const hasBerryHash = ((Math.abs(x * 31 + y * 17 + z * 13) % 4) === 0);
      const isLit =
        shortId === 'cave_vines_body_with_berries' ||
        shortId === 'cave_vines_head_with_berries' ||
        !connect.plantDown ||
        hasBerryHash;
      const texName = connect.plantDown
        ? isLit
          ? 'cave_vines_plant_lit'
          : 'cave_vines_plant'
        : isLit
        ? 'cave_vines_lit'
        : 'cave_vines';
      const mat = getNamedCutoutMaterial(
        texName,
        maxAnisotropy,
        isLit ? { emissive: true, emissiveColor: '#ffcb57', emissiveIntensity: 0.35 } : undefined,
      );
      const p1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'pale_hanging_moss') {
      const texName = connect.plantDown ? 'pale_hanging_moss' : 'pale_hanging_moss_tip';
      const mat = getNamedCutoutMaterial(texName, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'tall_seagrass') {
      const botMat = getNamedCutoutMaterial('tall_seagrass_bottom', maxAnisotropy);
      const topMat = getNamedCutoutMaterial('tall_seagrass_top', maxAnisotropy);
      const b1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, botMat);
      b1.rotation.y = Math.PI / 4;
      const b2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, botMat);
      b2.rotation.y = -Math.PI / 4;
      const t1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, topMat);
      t1.position.set(0, 1, 0);
      t1.rotation.y = Math.PI / 4;
      const t2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, topMat);
      t2.position.set(0, 1, 0);
      t2.rotation.y = -Math.PI / 4;
      visual.add(b1, b2, t1, t2);
    } else if (shortId === 'seagrass') {
      const isTall = Boolean(connect.plantUp || connect.plantDown);
      const texName = isTall
        ? connect.plantUp
          ? 'tall_seagrass_bottom'
          : 'tall_seagrass_top'
        : 'seagrass';
      const mat = getNamedCutoutMaterial(texName, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'sugar_cane' || shortId === 'reeds') {
      const mat = getNamedCutoutMaterial('sugar_cane', maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'big_dripleaf' || shortId === 'big_dripleaf_stem') {
      const effFacing = (connect && typeof connect !== 'string' ? connect.columnFacing : undefined) ?? facing;
      visual.rotation.y = facingToRotationY(effFacing);
      if (connect.plantUp || shortId === 'big_dripleaf_stem') {
        const stemM = getNamedCutoutMaterial('big_dripleaf_stem', maxAnisotropy);
        const s1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, stemM);
        s1.position.set(0, 0, 4 / 16);
        s1.rotation.y = Math.PI / 4;
        const s2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, stemM);
        s2.position.set(0, 0, 4 / 16);
        s2.rotation.y = -Math.PI / 4;
        visual.add(s1, s2);
      } else {
        const topM = getNamedCutoutMaterial('big_dripleaf_top', maxAnisotropy);
        const sideM = getNamedCutoutMaterial('big_dripleaf_side', maxAnisotropy);
        const tipM = getNamedCutoutMaterial('big_dripleaf_tip', maxAnisotropy);
        const stemM = getNamedCutoutMaterial('big_dripleaf_stem', maxAnisotropy);
        const leafTop = new THREE.Mesh(SHARED_BIG_DRIPLEAF_TOP_GEO, topM);
        leafTop.rotation.x = -Math.PI / 2;
        leafTop.position.set(0, -0.5 + 15 / 16, 0);
        const frontLip = new THREE.Mesh(SHARED_BIG_DRIPLEAF_LIP_GEO, tipM);
        frontLip.position.set(0, -0.5 + 13 / 16, -0.5);
        const leftLip = new THREE.Mesh(SHARED_BIG_DRIPLEAF_LIP_GEO, sideM);
        leftLip.position.set(-0.5, -0.5 + 13 / 16, 0);
        leftLip.rotation.y = Math.PI / 2;
        const rightLip = new THREE.Mesh(SHARED_BIG_DRIPLEAF_LIP_GEO, sideM);
        rightLip.position.set(0.5, -0.5 + 13 / 16, 0);
        rightLip.rotation.y = Math.PI / 2;
        const s1 = new THREE.Mesh(SHARED_BIG_DRIPLEAF_STEM_GEO, stemM);
        s1.position.set(0, -0.5 + 7.5 / 16, 4 / 16);
        s1.rotation.y = Math.PI / 4;
        const s2 = new THREE.Mesh(SHARED_BIG_DRIPLEAF_STEM_GEO, stemM);
        s2.position.set(0, -0.5 + 7.5 / 16, 4 / 16);
        s2.rotation.y = -Math.PI / 4;
        visual.add(leafTop, frontLip, leftLip, rightLip, s1, s2);
      }
    } else if (shortId === 'small_dripleaf') {
      const effFacing = (connect && typeof connect !== 'string' ? connect.columnFacing : undefined) ?? facing;
      visual.rotation.y = facingToRotationY(effFacing);
      if (connect.plantUp) {
        const stemBotM = getNamedCutoutMaterial('small_dripleaf_stem_bottom', maxAnisotropy);
        const s1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, stemBotM);
        s1.rotation.y = Math.PI / 4;
        const s2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, stemBotM);
        s2.rotation.y = -Math.PI / 4;
        visual.add(s1, s2);
      } else {
        const topM = getNamedCutoutMaterial('small_dripleaf_top', maxAnisotropy);
        const stemM = getNamedCutoutMaterial('small_dripleaf_stem_top', maxAnisotropy);
        const l1 = new THREE.Mesh(SHARED_SMALL_DRIPLEAF_LEAF_GEO, topM);
        l1.position.set(3.5 / 16, -0.5 + 2.5 / 16, 3.5 / 16);
        const l2 = new THREE.Mesh(SHARED_SMALL_DRIPLEAF_LEAF_GEO, topM);
        l2.position.set(-3.5 / 16, -0.5 + 7.5 / 16, -3.5 / 16);
        const l3 = new THREE.Mesh(SHARED_SMALL_DRIPLEAF_LEAF_GEO, topM);
        l3.position.set(-3.5 / 16, -0.5 + 11.5 / 16, 3.5 / 16);
        const s1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, stemM);
        s1.rotation.y = Math.PI / 4;
        const s2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, stemM);
        s2.rotation.y = -Math.PI / 4;
        visual.add(l1, l2, l3, s1, s2);
      }
    } else if (
      shortId === 'sunflower' ||
      shortId === 'lilac' ||
      shortId === 'rose_bush' ||
      shortId === 'peony' ||
      shortId === 'tall_grass' ||
      shortId === 'large_fern'
    ) {
      // Authentic 2-block-tall Minecraft double plants
      const botMat = getNamedCutoutMaterial(`${shortId}_bottom`, maxAnisotropy);
      const topMat = getNamedCutoutMaterial(`${shortId}_top`, maxAnisotropy);
      const b1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, botMat);
      b1.rotation.y = Math.PI / 4;
      const b2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, botMat);
      b2.rotation.y = -Math.PI / 4;
      const t1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, topMat);
      t1.position.set(0, 1, 0);
      t1.rotation.y = Math.PI / 4;
      const t2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, topMat);
      t2.position.set(0, 1, 0);
      t2.rotation.y = -Math.PI / 4;
      visual.add(b1, b2, t1, t2);
      if (shortId === 'sunflower') {
        const faceMat = getNamedCutoutMaterial('sunflower_front', maxAnisotropy);
        const backMat = getNamedCutoutMaterial('sunflower_back', maxAnisotropy);
        const head = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, faceMat);
        head.position.set(0, 1.04, 0.14);
        head.rotation.x = -0.35;
        const headBack = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, backMat);
        headBack.position.set(0, 1.04, 0.13);
        headBack.rotation.x = -0.35;
        headBack.rotation.y = Math.PI;
        visual.add(head, headBack);
      }
    } else if (shortId === 'pointed_dripstone') {
      const hanging = connect.dripHanging ?? (wall === 'ceiling');
      const thick = connect.dripThickness ?? 'tip';
      const texSuffix = thick === 'merge' ? 'tip_merge' : thick;
      const texName = `pointed_dripstone_${hanging ? 'down' : 'up'}_${texSuffix}`;
      const mat = getNamedCutoutMaterial(texName, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_DOUBLE_PLANT_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (shortId === 'cactus_flower') {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_CACTUS_FLOWER_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      p1.position.set(0, -0.19, 0);
      const p2 = new THREE.Mesh(SHARED_CACTUS_FLOWER_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      p2.position.set(0, -0.19, 0);
      visual.add(p1, p2);
    } else {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_CROSS_GEO, mat);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_CROSS_GEO, mat);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
      if (shortId.includes('amethyst_bud') || shortId === 'amethyst_cluster') {
        if (wall === 'ceiling') visual.rotation.x = Math.PI;
        else if (wall === 'east') visual.rotation.z = -Math.PI / 2;
        else if (wall === 'west') visual.rotation.z = Math.PI / 2;
        else if (wall === 'south') visual.rotation.x = Math.PI / 2;
        else if (wall === 'north') visual.rotation.x = -Math.PI / 2;
      }
    }
  } else if (shape === 'fence') {
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const isBambooFence = shortBaseId === 'bamboo_fence';
    const postGeo = isBambooFence ? SHARED_BAMBOO_FENCE_POST_GEO : SHARED_FENCE_POST_GEO;
    const armZGeo = isBambooFence ? SHARED_BAMBOO_FENCE_ARM_Z_GEO : SHARED_FENCE_ARM_Z_GEO;
    const armXGeo = isBambooFence ? SHARED_BAMBOO_FENCE_ARM_X_GEO : SHARED_FENCE_ARM_X_GEO;
    const armOffset = isBambooFence ? 4.5 / 16 : 0.3125;
    const post = new THREE.Mesh(postGeo, mat);
    post.castShadow = castShadow;
    post.receiveShadow = castShadow;
    visual.add(post);

    const railYs = isBambooFence ? [-0.5 + 13.5 / 16, -0.5 + 7.5 / 16] : [0.28125, -0.09375];
    if (connect.n) {
      for (const ry of railYs) {
        const r = new THREE.Mesh(armZGeo, mat);
        r.position.set(0, ry, -armOffset);
        r.castShadow = castShadow;
        r.receiveShadow = castShadow;
        visual.add(r);
      }
    }
    if (connect.s) {
      for (const ry of railYs) {
        const r = new THREE.Mesh(armZGeo, mat);
        r.position.set(0, ry, armOffset);
        r.castShadow = castShadow;
        r.receiveShadow = castShadow;
        visual.add(r);
      }
    }
    if (connect.e) {
      for (const ry of railYs) {
        const r = new THREE.Mesh(armXGeo, mat);
        r.position.set(armOffset, ry, 0);
        r.castShadow = castShadow;
        r.receiveShadow = castShadow;
        visual.add(r);
      }
    }
    if (connect.w) {
      for (const ry of railYs) {
        const r = new THREE.Mesh(armXGeo, mat);
        r.position.set(-armOffset, ry, 0);
        r.castShadow = castShadow;
        r.receiveShadow = castShadow;
        visual.add(r);
      }
    }
  } else if (shape === 'fence_gate') {
    visual.rotation.y = facingToRotationY(facing);
    if (shortBaseId === 'bamboo_fence_gate') {
      const mat = getNamedCutoutMaterial('bamboo_fence_gate', maxAnisotropy);
      const pL = new THREE.Mesh(SHARED_BAMBOO_GATE_POST_L_GEO, mat);
      pL.position.set(-7 / 16, -0.5 + 10.5 / 16, 0);
      pL.castShadow = castShadow;
      const pR = new THREE.Mesh(SHARED_BAMBOO_GATE_POST_R_GEO, mat);
      pR.position.set(7 / 16, -0.5 + 10.5 / 16, 0);
      pR.castShadow = castShadow;
      const iL = new THREE.Mesh(SHARED_BAMBOO_GATE_INNER_L_GEO, mat);
      iL.position.set(-1 / 16, -0.5 + 10.5 / 16, 0);
      iL.castShadow = castShadow;
      const iR = new THREE.Mesh(SHARED_BAMBOO_GATE_INNER_R_GEO, mat);
      iR.position.set(1 / 16, -0.5 + 10.5 / 16, 0);
      iR.castShadow = castShadow;
      const bLL = new THREE.Mesh(SHARED_BAMBOO_GATE_BAR_L_GEO, mat);
      bLL.position.set(-4 / 16, -0.5 + 7.5 / 16, 0);
      bLL.castShadow = castShadow;
      const bLU = new THREE.Mesh(SHARED_BAMBOO_GATE_BAR_L_GEO, mat);
      bLU.position.set(-4 / 16, -0.5 + 13.5 / 16, 0);
      bLU.castShadow = castShadow;
      const bRL = new THREE.Mesh(SHARED_BAMBOO_GATE_BAR_R_GEO, mat);
      bRL.position.set(4 / 16, -0.5 + 7.5 / 16, 0);
      bRL.castShadow = castShadow;
      const bRU = new THREE.Mesh(SHARED_BAMBOO_GATE_BAR_R_GEO, mat);
      bRU.position.set(4 / 16, -0.5 + 13.5 / 16, 0);
      bRU.castShadow = castShadow;
      visual.add(pL, pR, iL, iR, bLL, bLU, bRL, bRU);
    } else {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const pL = new THREE.Mesh(SHARED_GATE_POST_GEO, mat);
      pL.position.set(-0.4375, -0.15625, 0);
      pL.castShadow = castShadow;
      const pR = new THREE.Mesh(SHARED_GATE_POST_GEO, mat);
      pR.position.set(0.4375, -0.15625, 0);
      pR.castShadow = castShadow;
      const gate = new THREE.Mesh(SHARED_GATE_DOOR_GEO, mat);
      gate.position.set(0, -0.125, 0);
      gate.castShadow = castShadow;
      visual.add(pL, pR, gate);
    }
  } else if (shape === 'wall') {
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const straightNS = connect.n && connect.s && !connect.e && !connect.w;
    const straightEW = connect.e && connect.w && !connect.n && !connect.s;
    if (!connect.wallPost && straightNS) {
      const bar = new THREE.Mesh(SHARED_WALL_STRAIGHT_Z_GEO, mat);
      bar.position.set(0, -0.0625, 0);
      bar.castShadow = castShadow;
      bar.receiveShadow = castShadow;
      visual.add(bar);
    } else if (!connect.wallPost && straightEW) {
      const bar = new THREE.Mesh(SHARED_WALL_STRAIGHT_X_GEO, mat);
      bar.position.set(0, -0.0625, 0);
      bar.castShadow = castShadow;
      bar.receiveShadow = castShadow;
      visual.add(bar);
    } else {
      const post = new THREE.Mesh(SHARED_WALL_POST_GEO, mat);
      post.castShadow = castShadow;
      post.receiveShadow = castShadow;
      visual.add(post);
      if (connect.n) {
        const a = new THREE.Mesh(SHARED_WALL_ARM_POST_Z_GEO, mat);
        a.position.set(0, -0.0625, -0.375);
        a.castShadow = castShadow;
        a.receiveShadow = castShadow;
        visual.add(a);
      }
      if (connect.s) {
        const a = new THREE.Mesh(SHARED_WALL_ARM_POST_Z_GEO, mat);
        a.position.set(0, -0.0625, 0.375);
        a.castShadow = castShadow;
        a.receiveShadow = castShadow;
        visual.add(a);
      }
      if (connect.e) {
        const a = new THREE.Mesh(SHARED_WALL_ARM_POST_X_GEO, mat);
        a.position.set(0.375, -0.0625, 0);
        a.castShadow = castShadow;
        a.receiveShadow = castShadow;
        visual.add(a);
      }
      if (connect.w) {
        const a = new THREE.Mesh(SHARED_WALL_ARM_POST_X_GEO, mat);
        a.position.set(-0.375, -0.0625, 0);
        a.castShadow = castShadow;
        a.receiveShadow = castShadow;
        visual.add(a);
      }
    }
  } else if (shape === 'candle') {
    const cCount = Math.max(1, Math.min(4, stackCount));
    if (shortBaseId === 'sea_pickle') {
      const mat = getNamedCutoutMaterial('sea_pickle', maxAnisotropy);
      const pickleLayouts: Record<number, Array<[number, number, number]>> = {
        1: [[0, 0, 1]],
        2: [[-3 / 16, 2 / 16, 1], [3 / 16, -2 / 16, 0.85]],
        3: [[-4 / 16, 2 / 16, 0.85], [0, -3 / 16, 1.05], [4 / 16, 3 / 16, 0.9]],
        4: [[-4 / 16, -3 / 16, 0.9], [3 / 16, -4 / 16, 1.05], [-3 / 16, 4 / 16, 0.82], [4 / 16, 3 / 16, 0.95]],
      };
      for (const [px, pz, sy] of pickleLayouts[cCount] ?? pickleLayouts[1]) {
        const body = new THREE.Mesh(SHARED_SEA_PICKLE_BODY_GEO, mat);
        body.scale.set(1, sy, 1);
        body.position.set(px, -0.5 + (3 * sy) / 16, pz);
        body.castShadow = castShadow;
        const t1 = new THREE.Mesh(SHARED_SEA_PICKLE_TOP1_GEO, mat);
        t1.position.set(px, -0.5 + (6 * sy + 0.95) / 16, pz);
        t1.rotation.y = Math.PI / 4;
        const t2 = new THREE.Mesh(SHARED_SEA_PICKLE_TOP2_GEO, mat);
        t2.position.set(px, -0.5 + (6 * sy + 0.95) / 16, pz);
        t2.rotation.y = -Math.PI / 4;
        visual.add(body, t1, t2);
      }
    } else {
      const mat = getNamedCutoutMaterial(shortBaseId, maxAnisotropy);
      const candleLayouts: Record<number, Array<[number, number, number]>> = {
        1: [[0, 0, 1]],
        2: [[-2 / 16, 1 / 16, 1], [2 / 16, -1 / 16, 0.83]],
        3: [[-2.5 / 16, -2 / 16, 0.83], [2 / 16, -1.5 / 16, 1], [-0.5 / 16, 2 / 16, 0.67]],
        4: [[-2.5 / 16, -2.5 / 16, 0.83], [2.5 / 16, -2 / 16, 1], [-2 / 16, 2.5 / 16, 0.67], [2 / 16, 2 / 16, 0.5]],
      };
      for (const [cx, cz, sy] of candleLayouts[cCount] ?? candleLayouts[1]) {
        const body = new THREE.Mesh(SHARED_CANDLE_BODY_GEO, mat);
        body.scale.set(1, sy, 1);
        body.position.set(cx, -0.5 + (3 * sy) / 16, cz);
        body.castShadow = castShadow;
        const w1 = new THREE.Mesh(SHARED_CANDLE_WICK_GEO, mat);
        w1.position.set(cx, -0.5 + (6 * sy + 0.5) / 16, cz);
        w1.rotation.y = Math.PI / 4;
        const w2 = new THREE.Mesh(SHARED_CANDLE_WICK_GEO, mat);
        w2.position.set(cx, -0.5 + (6 * sy + 0.5) / 16, cz);
        w2.rotation.y = -Math.PI / 4;
        const flame = new THREE.Mesh(SHARED_CANDLE_FLAME_GEO, SHARED_FLAME_NORMAL_MAT);
        flame.scale.set(0.85, 0.85, 0.85);
        flame.position.set(cx, -0.5 + (6 * sy + 1.8) / 16, cz);
        visual.add(body, w1, w2, flame);
      }
    }
  } else if (shape === 'chain') {
    const chainTex = shortBaseId === 'chain' ? 'iron_chain' : shortBaseId;
    const mat = getNamedCutoutMaterial(chainTex, maxAnisotropy);
    const p1 = new THREE.Mesh(SHARED_CHAIN_PLANE1_GEO, mat);
    p1.rotation.y = Math.PI / 4;
    const p2 = new THREE.Mesh(SHARED_CHAIN_PLANE2_GEO, mat);
    p2.rotation.y = -Math.PI / 4;
    visual.add(p1, p2);
    if (axis === 'x') visual.rotation.z = Math.PI / 2;
    else if (axis === 'z') visual.rotation.x = Math.PI / 2;
  } else if (shape === 'end_rod') {
    if (baseId === 'minecraft:brewing_stand') {
      const baseMat = new THREE.MeshStandardMaterial({
        map: getThreeNamedTexture('brewing_stand_base', maxAnisotropy),
        roughness: 0.85,
      });
      const base = new THREE.Mesh(SHARED_BREWING_BASE_GEO, baseMat);
      base.position.set(0, -0.4375, 0);
      const standMat = getNamedCutoutMaterial('brewing_stand', maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_BREWING_PLANE_GEO, standMat);
      p1.position.set(0, -0.02, 0);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_BREWING_PLANE_GEO, standMat);
      p2.position.set(0, -0.02, 0);
      p2.rotation.y = -Math.PI / 4;
      visual.add(base, p1, p2);
    } else {
      const rodMat = getNamedCutoutMaterial('end_rod', maxAnisotropy, {
        roughness: 0.3,
        emissive: true,
        emissiveColor: '#ffffff',
        emissiveIntensity: 0.45,
      });
      const base = new THREE.Mesh(SHARED_VANILLA_END_ROD_BASE_GEO, rodMat);
      base.position.set(0, -0.5 + 0.5 / 16, 0);
      const shaft = new THREE.Mesh(SHARED_VANILLA_END_ROD_SHAFT_GEO, rodMat);
      shaft.position.set(0, -0.5 + 8.5 / 16, 0);
      visual.add(base, shaft);
      if (wall === 'ceiling') visual.rotation.x = Math.PI;
      else if (wall === 'east') visual.rotation.z = -Math.PI / 2;
      else if (wall === 'west') visual.rotation.z = Math.PI / 2;
      else if (wall === 'south') visual.rotation.x = Math.PI / 2;
      else if (wall === 'north') visual.rotation.x = -Math.PI / 2;
    }
  } else if (shape === 'rod') {
    if (baseId === 'minecraft:brewing_stand') {
      const baseMat = new THREE.MeshStandardMaterial({
        map: getThreeNamedTexture('brewing_stand_base', maxAnisotropy),
        roughness: 0.85,
      });
      const base = new THREE.Mesh(SHARED_BREWING_BASE_GEO, baseMat);
      base.position.set(0, -0.4375, 0);
      const standMat = getNamedCutoutMaterial('brewing_stand', maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_BREWING_PLANE_GEO, standMat);
      p1.position.set(0, -0.02, 0);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_BREWING_PLANE_GEO, standMat);
      p2.position.set(0, -0.02, 0);
      p2.rotation.y = -Math.PI / 4;
      visual.add(base, p1, p2);
    } else if (shortBaseId === 'lightning_rod') {
      const mat = getNamedCutoutMaterial('lightning_rod', maxAnisotropy, {
        roughness: 0.35,
        metalness: 0.72,
      });
      const shaft = new THREE.Mesh(SHARED_LIGHTNING_ROD_SHAFT_GEO, mat);
      shaft.position.set(0, -0.5 + 6 / 16, 0);
      shaft.castShadow = castShadow;
      shaft.receiveShadow = castShadow;
      const head = new THREE.Mesh(SHARED_LIGHTNING_ROD_HEAD_GEO, mat);
      head.position.set(0, -0.5 + 14 / 16, 0);
      head.castShadow = castShadow;
      head.receiveShadow = castShadow;
      visual.add(shaft, head);
      if (wall === 'ceiling') visual.rotation.x = Math.PI;
      else if (wall === 'east') visual.rotation.z = -Math.PI / 2;
      else if (wall === 'west') visual.rotation.z = Math.PI / 2;
      else if (wall === 'south') visual.rotation.x = Math.PI / 2;
      else if (wall === 'north') visual.rotation.x = -Math.PI / 2;
    } else {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const shaft = new THREE.Mesh(SHARED_ROD_GEO, mat);
      shaft.position.set(0, -0.07, 0);
      const tip = new THREE.Mesh(SHARED_ROD_TIP_GEO, mat);
      tip.position.set(0, 0.38, 0);
      visual.add(shaft, tip);
    }
  } else if (shape === 'cauldron') {
    if (shortBaseId === 'composter') {
      const sideM = getNamedOpaqueMaterial('composter_side', maxAnisotropy);
      const topM = getNamedCutoutMaterial('composter_top', maxAnisotropy);
      const botM = getNamedOpaqueMaterial('composter_bottom', maxAnisotropy);
      const base = new THREE.Mesh(SHARED_COMPOSTER_BASE_GEO, botM);
      base.position.set(0, -0.5 + 1 / 16, 0);
      const wEWMats = [sideM, sideM, topM, botM, sideM, sideM];
      const wNSMats = [sideM, sideM, topM, botM, sideM, sideM];
      const wW = new THREE.Mesh(SHARED_COMPOSTER_WALL_EW_GEO, wEWMats); wW.position.set(-7 / 16, 0, 0);
      const wE = new THREE.Mesh(SHARED_COMPOSTER_WALL_EW_GEO, wEWMats); wE.position.set(7 / 16, 0, 0);
      const wN = new THREE.Mesh(SHARED_COMPOSTER_WALL_NS_GEO, wNSMats); wN.position.set(0, 0, -7 / 16);
      const wS = new THREE.Mesh(SHARED_COMPOSTER_WALL_NS_GEO, wNSMats); wS.position.set(0, 0, 7 / 16);
      visual.add(base, wW, wE, wN, wS);
    } else {
      const sideM = getNamedOpaqueMaterial('cauldron_side', maxAnisotropy, { roughness: 0.45, metalness: 0.7 });
      const topM = getNamedCutoutMaterial('cauldron_top', maxAnisotropy, { roughness: 0.45, metalness: 0.7 });
      const botM = getNamedCutoutMaterial('cauldron_bottom', maxAnisotropy, { roughness: 0.45, metalness: 0.7 });
      const inM = getNamedOpaqueMaterial('cauldron_inner', maxAnisotropy, { roughness: 0.55, metalness: 0.6 });
      const base = new THREE.Mesh(SHARED_CAULDRON_FLOOR_GEO, [sideM, sideM, inM, botM, sideM, sideM]);
      base.position.set(0, -0.5 + 3.5 / 16, 0);
      const wW = new THREE.Mesh(SHARED_CAULDRON_WALL_EW_GEO, [inM, sideM, topM, botM, sideM, sideM]);
      wW.position.set(-7 / 16, -0.5 + 9.5 / 16, 0);
      const wE = new THREE.Mesh(SHARED_CAULDRON_WALL_EW_GEO, [sideM, inM, topM, botM, sideM, sideM]);
      wE.position.set(7 / 16, -0.5 + 9.5 / 16, 0);
      const wN = new THREE.Mesh(SHARED_CAULDRON_WALL_NS_GEO, [sideM, sideM, topM, botM, inM, sideM]);
      wN.position.set(0, -0.5 + 9.5 / 16, -7 / 16);
      const wS = new THREE.Mesh(SHARED_CAULDRON_WALL_NS_GEO, [sideM, sideM, topM, botM, sideM, inM]);
      wS.position.set(0, -0.5 + 9.5 / 16, 7 / 16);
      visual.add(base, wW, wE, wN, wS);
      if (shortBaseId === 'water_cauldron') {
        const fill = new THREE.Mesh(
          SHARED_CAULDRON_FILL_GEO,
          new THREE.MeshStandardMaterial({
            map: getThreeNamedTexture('water_still', maxAnisotropy),
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
            roughness: 0.18,
            metalness: 0.05,
          }),
        );
        fill.rotation.x = -Math.PI / 2;
        fill.position.set(0, -0.5 + 14 / 16, 0);
        visual.add(fill);
      } else if (shortBaseId === 'lava_cauldron') {
        const fill = new THREE.Mesh(
          SHARED_CAULDRON_FILL_GEO,
          getNamedOpaqueMaterial('lava_still', maxAnisotropy, { emissive: true, emissiveColor: '#ff7711', emissiveIntensity: 0.72 }),
        );
        fill.rotation.x = -Math.PI / 2;
        fill.position.set(0, -0.5 + 14 / 16, 0);
        visual.add(fill);
      } else if (shortBaseId === 'powder_snow_cauldron') {
        const fill = new THREE.Mesh(SHARED_CAULDRON_FILL_GEO, getNamedOpaqueMaterial('powder_snow', maxAnisotropy));
        fill.rotation.x = -Math.PI / 2;
        fill.position.set(0, -0.5 + 14 / 16, 0);
        visual.add(fill);
      }
    }
  } else if (shape === 'anvil') {
    visual.rotation.y = facingToRotationY(facing);
    if (shortBaseId === 'grindstone') {
      const legM = getNamedOpaqueMaterial('dark_oak_log', maxAnisotropy);
      const pivotM = getNamedCutoutMaterial('grindstone_pivot', maxAnisotropy);
      const roundM = getNamedOpaqueMaterial('grindstone_round', maxAnisotropy);
      const sideM = getNamedOpaqueMaterial('grindstone_side', maxAnisotropy);
      const legL = new THREE.Mesh(SHARED_GRINDSTONE_LEG_GEO, legM);
      legL.position.set(-5 / 16, -0.5 + 3.5 / 16, 0);
      const legR = new THREE.Mesh(SHARED_GRINDSTONE_LEG_GEO, legM);
      legR.position.set(5 / 16, -0.5 + 3.5 / 16, 0);
      const brL = new THREE.Mesh(SHARED_GRINDSTONE_BRACKET_GEO, pivotM);
      brL.position.set(-5 / 16, -0.5 + 10 / 16, 0);
      const brR = new THREE.Mesh(SHARED_GRINDSTONE_BRACKET_GEO, pivotM);
      brR.position.set(5 / 16, -0.5 + 10 / 16, 0);
      const wheel = new THREE.Mesh(SHARED_GRINDSTONE_WHEEL_GEO, [sideM, sideM, roundM, roundM, roundM, roundM]);
      wheel.position.set(0, -0.5 + 10 / 16, 0);
      wheel.castShadow = castShadow;
      wheel.receiveShadow = castShadow;
      visual.add(legL, legR, brL, brR, wheel);
    } else if (shortBaseId === 'lectern') {
      const baseM = getNamedOpaqueMaterial('lectern_base', maxAnisotropy);
      const botM = getNamedOpaqueMaterial('oak_planks', maxAnisotropy);
      const frontM = getNamedOpaqueMaterial('lectern_front', maxAnisotropy);
      const sidesM = getNamedOpaqueMaterial('lectern_sides', maxAnisotropy);
      const topM = getNamedOpaqueMaterial('lectern_top', maxAnisotropy);
      const base = new THREE.Mesh(SHARED_LECTERN_BASE_GEO, [baseM, baseM, baseM, botM, baseM, baseM]);
      base.position.set(0, -0.5 + 1 / 16, 0);
      const post = new THREE.Mesh(SHARED_LECTERN_POST_GEO, [sidesM, sidesM, botM, botM, frontM, frontM]);
      post.position.set(0, -0.5 + 8.5 / 16, 0);
      const desk = new THREE.Mesh(SHARED_LECTERN_TOP_GEO, [sidesM, sidesM, topM, botM, sidesM, sidesM]);
      desk.position.set(0, -0.5 + 14 / 16, 1.5 / 16);
      desk.rotation.x = (-22.5 * Math.PI) / 180;
      base.castShadow = castShadow;
      post.castShadow = castShadow;
      desk.castShadow = castShadow;
      visual.add(base, post, desk);
    } else {
      const bodyM = getNamedOpaqueMaterial('anvil', maxAnisotropy, { roughness: 0.45, metalness: 0.75 });
      const topTex =
        shortBaseId === 'damaged_anvil'
          ? 'damaged_anvil_top'
          : shortBaseId === 'chipped_anvil'
          ? 'chipped_anvil_top'
          : 'anvil_top';
      const topM = getNamedCutoutMaterial(topTex, maxAnisotropy, { roughness: 0.45, metalness: 0.75 });
      const b = new THREE.Mesh(SHARED_ANVIL_V_BASE_GEO, bodyM);
      b.position.set(0, -0.5 + 2 / 16, 0);
      const n = new THREE.Mesh(SHARED_ANVIL_V_NECK_GEO, bodyM);
      n.position.set(0, -0.5 + 4.5 / 16, 0);
      const m = new THREE.Mesh(SHARED_ANVIL_V_MID_GEO, bodyM);
      m.position.set(0, -0.5 + 7.5 / 16, 0);
      const t = new THREE.Mesh(SHARED_ANVIL_V_TOP_GEO, [bodyM, bodyM, topM, bodyM, bodyM, bodyM]);
      t.position.set(0, -0.5 + 13 / 16, 0);
      b.castShadow = castShadow;
      m.castShadow = castShadow;
      t.castShadow = castShadow;
      visual.add(b, n, m, t);
    }
  } else if (shape === 'flower_pot') {
    const potM = getNamedCutoutMaterial('flower_pot', maxAnisotropy);
    const dirtM = getNamedOpaqueMaterial('dirt', maxAnisotropy);
    const wW = new THREE.Mesh(SHARED_POT_WALL_EW_GEO, potM);
    wW.position.set(-2.5 / 16, -0.5 + 3 / 16, 0);
    const wE = new THREE.Mesh(SHARED_POT_WALL_EW_GEO, potM);
    wE.position.set(2.5 / 16, -0.5 + 3 / 16, 0);
    const wN = new THREE.Mesh(SHARED_POT_WALL_NS_GEO, potM);
    wN.position.set(0, -0.5 + 3 / 16, -2.5 / 16);
    const wS = new THREE.Mesh(SHARED_POT_WALL_NS_GEO, potM);
    wS.position.set(0, -0.5 + 3 / 16, 2.5 / 16);
    const dirt = new THREE.Mesh(SHARED_POT_DIRT_GEO, [potM, potM, dirtM, potM, potM, potM]);
    dirt.position.set(0, -0.5 + 2 / 16, 0);
    visual.add(wW, wE, wN, wS, dirt);
    const plantTex = getPottedPlantTex(baseId);
    const pottedShort = getPottedPlantEntry(baseId)?.pottedShortId ?? shortBaseId;
    if (pottedShort === 'potted_cactus') {
      const sideM = getNamedCutoutMaterial('cactus_side', maxAnisotropy);
      const topM = getNamedCutoutMaterial('cactus_top', maxAnisotropy);
      const botM = getNamedCutoutMaterial('cactus_bottom', maxAnisotropy);
      const cactus = new THREE.Mesh(SHARED_POTTED_CACTUS_GEO, [sideM, sideM, topM, botM, sideM, sideM]);
      cactus.position.set(0, -0.5 + 10 / 16, 0);
      cactus.castShadow = castShadow;
      cactus.receiveShadow = castShadow;
      visual.add(cactus);
    } else if (pottedShort === 'potted_bamboo') {
      const stalkMat = getNamedCutoutMaterial('bamboo_stalk', maxAnisotropy);
      const stalk = new THREE.Mesh(SHARED_POTTED_BAMBOO_STALK_GEO, stalkMat);
      stalk.position.set(0, -0.5 + 10 / 16, 0);
      stalk.castShadow = castShadow;
      stalk.receiveShadow = castShadow;
      const leavesMat = getNamedCutoutMaterial('bamboo_large_leaves', maxAnisotropy);
      const l1 = new THREE.Mesh(SHARED_POTTED_BAMBOO_LEAF_GEO, leavesMat);
      l1.position.set(0, -0.5 + 11.5 / 16, 0);
      l1.rotation.y = Math.PI / 4;
      const l2 = new THREE.Mesh(SHARED_POTTED_BAMBOO_LEAF_GEO, leavesMat);
      l2.position.set(0, -0.5 + 11.5 / 16, 0);
      l2.rotation.y = -Math.PI / 4;
      visual.add(stalk, l1, l2);
    } else if (
      pottedShort === 'potted_azalea_bush' ||
      pottedShort === 'potted_flowering_azalea_bush'
    ) {
      const isFlowering = pottedShort === 'potted_flowering_azalea_bush';
      const sideMat = getNamedCutoutMaterial(
        isFlowering ? 'flowering_azalea_side' : 'azalea_side',
        maxAnisotropy,
      );
      const topMat = getNamedCutoutMaterial(
        isFlowering ? 'flowering_azalea_top' : 'azalea_top',
        maxAnisotropy,
      );
      const stemMat = getNamedCutoutMaterial('azalea_plant', maxAnisotropy);
      const bush = new THREE.Group();
      bush.scale.set(0.5, 0.5, 0.5);
      bush.position.set(0, 0.25, 0);
      const topPlane = new THREE.Mesh(SHARED_AZALEA_TOP_GEO, topMat);
      topPlane.rotation.x = -Math.PI / 2;
      topPlane.position.set(0, 0.5, 0);
      topPlane.castShadow = castShadow;
      const sideY = -0.5 + (5 + 16) / 32;
      const sideEdge = 0.5 - 0.001;
      const sideN = new THREE.Mesh(SHARED_AZALEA_SIDE_GEO, sideMat);
      sideN.position.set(0, sideY, -sideEdge);
      const sideS = new THREE.Mesh(SHARED_AZALEA_SIDE_GEO, sideMat);
      sideS.position.set(0, sideY, sideEdge);
      sideS.rotation.y = Math.PI;
      const sideW = new THREE.Mesh(SHARED_AZALEA_SIDE_GEO, sideMat);
      sideW.position.set(-sideEdge, sideY, 0);
      sideW.rotation.y = Math.PI / 2;
      const sideE = new THREE.Mesh(SHARED_AZALEA_SIDE_GEO, sideMat);
      sideE.position.set(sideEdge, sideY, 0);
      sideE.rotation.y = -Math.PI / 2;
      bush.add(topPlane, sideN, sideS, sideW, sideE);
      const s1 = new THREE.Mesh(SHARED_AZALEA_STEM_GEO, stemMat);
      s1.scale.set(0.45, 0.62, 1);
      s1.position.set(0, -0.5 + 8.5 / 16, 0);
      s1.rotation.y = Math.PI / 4;
      const s2 = new THREE.Mesh(SHARED_AZALEA_STEM_GEO, stemMat);
      s2.scale.set(0.45, 0.62, 1);
      s2.position.set(0, -0.5 + 8.5 / 16, 0);
      s2.rotation.y = -Math.PI / 4;
      visual.add(bush, s1, s2);
    } else if (plantTex) {
      const plantMat = getNamedCutoutMaterial(plantTex, maxAnisotropy);
      const p1 = new THREE.Mesh(SHARED_POTTED_PLANT_GEO, plantMat);
      p1.position.set(0, 0.125, 0);
      p1.rotation.y = Math.PI / 4;
      const p2 = new THREE.Mesh(SHARED_POTTED_PLANT_GEO, plantMat);
      p2.position.set(0, 0.125, 0);
      p2.rotation.y = -Math.PI / 4;
      visual.add(p1, p2);
    } else if (def.id !== 'minecraft:flower_pot') {
      const sprout = new THREE.Mesh(SHARED_TORCH_STICK_GEO, getTintMat(def.accentColor));
      sprout.position.set(0, 0.14, 0);
      visual.add(sprout);
    }
  } else if (shape === 'cactus') {
    const sideM = getNamedCutoutMaterial('cactus_side', maxAnisotropy);
    const topM = connect.plantUp ? SHARED_PROXY_MAT : getNamedCutoutMaterial('cactus_top', maxAnisotropy);
    const botM = connect.plantDown ? SHARED_PROXY_MAT : getNamedCutoutMaterial('cactus_bottom', maxAnisotropy);
    const tbCap = new THREE.Mesh(SHARED_CACTUS_TB_GEO, [
      SHARED_PROXY_MAT, SHARED_PROXY_MAT, topM, botM, SHARED_PROXY_MAT, SHARED_PROXY_MAT,
    ]);
    const pN = new THREE.Mesh(SHARED_CACTUS_NS_GEO, sideM);
    pN.position.set(0, 0, -7 / 16);
    pN.rotation.y = Math.PI;
    const pS = new THREE.Mesh(SHARED_CACTUS_NS_GEO, sideM);
    pS.position.set(0, 0, 7 / 16);
    const pE = new THREE.Mesh(SHARED_CACTUS_NS_GEO, sideM);
    pE.position.set(7 / 16, 0, 0);
    pE.rotation.y = Math.PI / 2;
    const pW = new THREE.Mesh(SHARED_CACTUS_NS_GEO, sideM);
    pW.position.set(-7 / 16, 0, 0);
    pW.rotation.y = -Math.PI / 2;
    pN.castShadow = castShadow; pS.castShadow = castShadow; pE.castShadow = castShadow; pW.castShadow = castShadow;
    visual.add(tbCap, pN, pS, pE, pW);
  } else if (shape === 'cake') {
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const cake = new THREE.Mesh(SHARED_CAKE_GEO, mat);
    cake.position.set(0, -0.25, 0);
    cake.castShadow = castShadow;
    visual.add(cake);
    if (shortBaseId.endsWith('candle_cake')) {
      const candleCol = def.variantColor ?? '#e8d8b7';
      const cMesh = new THREE.Mesh(SHARED_MINI_CANDLE_GEO, getTintMat(candleCol));
      cMesh.position.set(0, 3 / 16, 0);
      const flame = new THREE.Mesh(SHARED_CANDLE_FLAME_GEO, SHARED_FLAME_NORMAL_MAT);
      flame.scale.set(0.85, 0.85, 0.85);
      flame.position.set(0, 7 / 16, 0);
      visual.add(cMesh, flame);
    }
  } else if (shape === 'banner') {
    const poleMat = getNamedOpaqueMaterial('oak_planks', maxAnisotropy);
    const woolColor = shortBaseId.replace(/_wall_banner$/, '').replace(/_banner$/, '');
    const clothMat = getNamedOpaqueMaterial(`${woolColor}_wool`, maxAnisotropy, { roughness: 0.94 });
    if (wall === 'east' || wall === 'west' || wall === 'south' || wall === 'north') {
      const mount = new THREE.Group();
      if (wall === 'east') { mount.position.set(-0.44, 0, 0); mount.rotation.y = Math.PI / 2; }
      else if (wall === 'west') { mount.position.set(0.44, 0, 0); mount.rotation.y = -Math.PI / 2; }
      else if (wall === 'south') { mount.position.set(0, 0, -0.44); mount.rotation.y = 0; }
      else { mount.position.set(0, 0, 0.44); mount.rotation.y = Math.PI; }
      const pole = new THREE.Mesh(SHARED_BANNER_POLE_GEO, poleMat);
      pole.scale.set(1, 0.6, 1);
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, 0.42, 0.02);
      const cloth = new THREE.Mesh(SHARED_BANNER_CLOTH_GEO, clothMat);
      cloth.position.set(0, -0.16, 0.05);
      mount.add(pole, cloth);
      visual.add(mount);
    } else {
      visual.rotation.y = facingToRotationY(facing);
      const pole = new THREE.Mesh(SHARED_BANNER_POLE_GEO, poleMat);
      pole.position.set(0, 0.25, -0.1);
      const cloth = new THREE.Mesh(SHARED_BANNER_CLOTH_GEO, clothMat);
      cloth.position.set(0, 0.36, 0.02);
      visual.add(pole, cloth);
    }
  } else if (shape === 'sign' || shape === 'hanging_sign') {
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const board = new THREE.Mesh(SHARED_SIGN_BOARD_GEO, mat);
    if (shape === 'sign' && (wall === 'east' || wall === 'west' || wall === 'south' || wall === 'north')) {
      const mount = new THREE.Group();
      if (wall === 'east') { mount.position.set(-0.45, 0, 0); mount.rotation.y = Math.PI / 2; }
      else if (wall === 'west') { mount.position.set(0.45, 0, 0); mount.rotation.y = -Math.PI / 2; }
      else if (wall === 'south') { mount.position.set(0, 0, -0.45); mount.rotation.y = 0; }
      else { mount.position.set(0, 0, 0.45); mount.rotation.y = Math.PI; }
      board.position.set(0, 0, 0);
      mount.add(board);
      visual.add(mount);
    } else if (shape === 'sign') {
      visual.rotation.y = facingToRotationY(facing);
      board.position.set(0, 0.08, 0);
      const post = new THREE.Mesh(SHARED_SIGN_POST_GEO, SHARED_TORCH_STICK_MAT);
      post.position.set(0, -0.2, 0);
      visual.add(post, board);
    } else {
      visual.rotation.y = facingToRotationY(facing);
      board.position.set(0, 0.06, 0);
      const c1 = new THREE.Mesh(SHARED_LANTERN_BAR_GEO, SHARED_IRON_DARK_MAT); c1.position.set(-0.28, 0.38, 0);
      const c2 = new THREE.Mesh(SHARED_LANTERN_BAR_GEO, SHARED_IRON_DARK_MAT); c2.position.set(0.28, 0.38, 0);
      visual.add(c1, c2, board);
    }
  } else if (shape === 'campfire') {
    visual.rotation.y = facingToRotationY(facing);
    const logM = getNamedCutoutMaterial('campfire_log', maxAnisotropy);
    const litTex = def.soul ? 'soul_campfire_log_lit' : 'campfire_log_lit';
    const litM = getNamedOpaqueMaterial(litTex, maxAnisotropy, {
      emissive: true,
      emissiveColor: def.soul ? '#3ce2f2' : '#ff8a1c',
      emissiveIntensity: 0.45,
    });
    const fireTex = def.soul ? 'soul_campfire_fire' : 'campfire_fire';
    const fireM = getNamedCutoutMaterial(fireTex, maxAnisotropy, {
      emissive: true,
      emissiveColor: def.soul ? '#48f2ff' : '#ff9926',
      emissiveIntensity: 0.92,
    });
    const lW = new THREE.Mesh(SHARED_CAMPFIRE_LOG_Z_GEO, [litM, logM, logM, logM, logM, logM]);
    lW.position.set(-5 / 16, -0.5 + 2 / 16, 0);
    const lE = new THREE.Mesh(SHARED_CAMPFIRE_LOG_Z_GEO, [logM, litM, logM, logM, logM, logM]);
    lE.position.set(5 / 16, -0.5 + 2 / 16, 0);
    const lN = new THREE.Mesh(SHARED_CAMPFIRE_LOG_X_GEO, [logM, logM, logM, litM, litM, litM]);
    lN.position.set(0, -0.5 + 5 / 16, -5 / 16);
    const lS = new THREE.Mesh(SHARED_CAMPFIRE_LOG_X_GEO, [logM, logM, logM, litM, litM, litM]);
    lS.position.set(0, -0.5 + 5 / 16, 5 / 16);
    const f1 = new THREE.Mesh(SHARED_CAMPFIRE_FIRE_GEO, fireM);
    f1.position.set(0, 0, 0);
    f1.rotation.y = Math.PI / 4;
    const f2 = new THREE.Mesh(SHARED_CAMPFIRE_FIRE_GEO, fireM);
    f2.position.set(0, 0, 0);
    f2.rotation.y = -Math.PI / 4;
    visual.add(lW, lE, lN, lS, f1, f2);
  } else if (shape === 'head') {
    visual.rotation.y = facingToRotationY(facing);
    if (baseId === 'minecraft:cocoa') {
      // Exact vanilla Minecraft cocoa_stage2.json: 8x9x8 hanging pod + 4x4 stem plane attached to side log
      const cocoaMat = getNamedCutoutMaterial('cocoa_stage2', maxAnisotropy);
      const pod = new THREE.Mesh(SHARED_COCOA_POD_GEO, cocoaMat);
      pod.position.set(0, -0.03125, 0.1875);
      pod.castShadow = castShadow;
      pod.receiveShadow = castShadow;
      const stem = new THREE.Mesh(SHARED_COCOA_STEM_GEO, cocoaMat);
      stem.position.set(0, 0.375, 0.375);
      stem.rotation.y = Math.PI / 2;
      visual.add(pod, stem);
    } else if (shortBaseId === 'heavy_core') {
      const mat = getNamedCutoutMaterial('heavy_core', maxAnisotropy, { roughness: 0.45, metalness: 0.65 });
      const core = new THREE.Mesh(SHARED_HEAVY_CORE_GEO, mat);
      core.position.set(0, -0.25, 0);
      core.castShadow = castShadow;
      core.receiveShadow = castShadow;
      visual.add(core);
    } else if (shortBaseId === 'dragon_egg') {
      const mat = getNamedOpaqueMaterial('dragon_egg', maxAnisotropy, { roughness: 0.72 });
      for (const spec of SHARED_DRAGON_EGG_SPECS) {
        const tier = new THREE.Mesh(spec.geo, mat);
        tier.position.set(0, spec.y, 0);
        tier.castShadow = castShadow;
        visual.add(tier);
      }
    } else if (shortBaseId === 'turtle_egg') {
      const mat = getNamedCutoutMaterial('turtle_egg', maxAnisotropy, { roughness: 0.65 });
      const eggCount = Math.max(1, Math.min(4, stackCount));
      const eggLayouts: Array<[number, number, number]> = [
        [-2.5 / 16, -2.5 / 16, 1],
        [3 / 16, -2 / 16, 0.88],
        [-3 / 16, 3 / 16, 0.94],
        [3.5 / 16, 3.5 / 16, 0.82],
      ];
      for (let i = 0; i < eggCount; i++) {
        const [ex, ez, sc] = eggLayouts[i];
        const egg = new THREE.Mesh(SHARED_TURTLE_EGG_GEO, mat);
        egg.scale.set(sc, sc, sc);
        egg.position.set(ex, -0.5 + (3.5 * sc) / 16, ez);
        egg.castShadow = castShadow;
        visual.add(egg);
      }
    } else if (shortBaseId === 'sniffer_egg') {
      const nM = getNamedCutoutMaterial('sniffer_egg_not_cracked_north', maxAnisotropy);
      const sM = getNamedCutoutMaterial('sniffer_egg_not_cracked_south', maxAnisotropy);
      const eM = getNamedCutoutMaterial('sniffer_egg_not_cracked_east', maxAnisotropy);
      const wM = getNamedCutoutMaterial('sniffer_egg_not_cracked_west', maxAnisotropy);
      const tM = getNamedCutoutMaterial('sniffer_egg_not_cracked_top', maxAnisotropy);
      const bM = getNamedCutoutMaterial('sniffer_egg_not_cracked_bottom', maxAnisotropy);
      const egg = new THREE.Mesh(SHARED_SNIFFER_EGG_GEO, [eM, wM, tM, bM, sM, nM]);
      egg.castShadow = castShadow;
      egg.receiveShadow = castShadow;
      visual.add(egg);
    } else if (shortBaseId === 'conduit') {
      const mat = getNamedCutoutMaterial('conduit', maxAnisotropy, { emissive: true, emissiveColor: '#7be8f5', emissiveIntensity: 0.35 });
      const c = new THREE.Mesh(SHARED_CONDUIT_GEO, mat);
      visual.add(c);
    } else if (shortBaseId === 'decorated_pot') {
      const body = new THREE.Mesh(SHARED_DECORATED_POT_BODY_GEO, SHARED_DECORATED_POT_MAT);
      body.position.set(0, -0.5 + 7 / 16, 0);
      body.castShadow = castShadow;
      body.receiveShadow = castShadow;
      const neck = new THREE.Mesh(SHARED_DECORATED_POT_NECK_GEO, SHARED_DECORATED_POT_DARK_MAT);
      neck.position.set(0, -0.5 + 15 / 16, 0);
      const rim = new THREE.Mesh(SHARED_DECORATED_POT_RIM_GEO, SHARED_DECORATED_POT_MAT);
      rim.position.set(0, 0.5, 0);
      visual.add(body, neck, rim);
    } else if (shortBaseId.includes('copper_golem_statue')) {
      const statueTex = shortBaseId.includes('oxidized')
        ? 'oxidized_copper'
        : shortBaseId.includes('weathered')
        ? 'weathered_copper'
        : shortBaseId.includes('exposed')
        ? 'exposed_copper'
        : 'copper_block';
      const sMat = getNamedOpaqueMaterial(statueTex, maxAnisotropy, {
        roughness: shortBaseId.includes('oxidized') ? 0.62 : shortBaseId.includes('weathered') ? 0.58 : shortBaseId.includes('exposed') ? 0.5 : 0.42,
        metalness: shortBaseId.includes('oxidized') ? 0.35 : shortBaseId.includes('weathered') ? 0.45 : shortBaseId.includes('exposed') ? 0.62 : 0.75,
      });
      const torso = new THREE.Mesh(SHARED_STATUE_PEDESTAL_GEO, sMat);
      torso.position.set(0, -0.5 + 3 / 16, 0);
      const head = new THREE.Mesh(SHARED_STATUE_HEAD_GEO, sMat);
      head.position.set(0, -0.5 + 9 / 16, 0);
      const aL = new THREE.Mesh(SHARED_STATUE_ARM_GEO, sMat);
      aL.position.set(-6.25 / 16, -0.5 + 5 / 16, 0);
      const aR = new THREE.Mesh(SHARED_STATUE_ARM_GEO, sMat);
      aR.position.set(6.25 / 16, -0.5 + 5 / 16, 0);
      const rod = new THREE.Mesh(SHARED_STATUE_ROD_GEO, sMat);
      rod.position.set(0, -0.5 + 14 / 16, 0);
      torso.castShadow = castShadow;
      head.castShadow = castShadow;
      visual.add(torso, head, aL, aR, rod);
    } else if (baseId === 'minecraft:dried_ghast') {
      const eastM = getNamedOpaqueMaterial('dried_ghast_hydration_0_east', maxAnisotropy, { roughness: 0.88 });
      const westM = getNamedOpaqueMaterial('dried_ghast_hydration_0_west', maxAnisotropy, { roughness: 0.88 });
      const topM = getNamedOpaqueMaterial('dried_ghast_hydration_0_top', maxAnisotropy, { roughness: 0.88 });
      const botM = getNamedOpaqueMaterial('dried_ghast_hydration_0_bottom', maxAnisotropy, { roughness: 0.88 });
      const southM = getNamedOpaqueMaterial('dried_ghast_hydration_0_south', maxAnisotropy, { roughness: 0.88 });
      const northM = getNamedOpaqueMaterial('dried_ghast_hydration_0_north', maxAnisotropy, { roughness: 0.88 });
      const tentM = getNamedCutoutMaterial('dried_ghast_hydration_0_tentacles', maxAnisotropy, { roughness: 0.88 });

      const body = new THREE.Mesh(SHARED_DRIED_GHAST_BODY_GEO, [eastM, westM, topM, botM, southM, northM]);
      body.position.set(0, -0.5 + 5 / 16, 0);
      body.castShadow = castShadow;
      body.receiveShadow = castShadow;
      visual.add(body);

      const addTent = (geo: THREE.BufferGeometry, px: number, pz: number) => {
        const t = new THREE.Mesh(geo, tentM);
        t.position.set(px / 16, -0.5 + 0.5 / 16, pz / 16);
        t.castShadow = castShadow;
        t.receiveShadow = castShadow;
        visual.add(t);
      };
      addTent(SHARED_DG_LT1_GEO, -6.5, -2);
      addTent(SHARED_DG_LT2_GEO, -6.5, 2);
      addTent(SHARED_DG_RT1_GEO, 6.5, -2);
      addTent(SHARED_DG_RT2_GEO, 6.5, 2);
      addTent(SHARED_DG_BT1_GEO, -2, 6.5);
      addTent(SHARED_DG_BT2_GEO, 2, 6.5);
    } else {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const h = new THREE.Mesh(SHARED_HEAD_GEO, mat);
      h.position.set(0, -0.22, 0);
      h.castShadow = castShadow;
      visual.add(h);
    }
  } else if (shape === 'ladder') {
    if (shortBaseId === 'vine') {
      const mat = getNamedCutoutMaterial('vine', maxAnisotropy, { polygonOffset: true });
      const addVineFace = (side: BlockWallMount) => {
        const vp = new THREE.Mesh(SHARED_VINE_PLANE_GEO, mat);
        if (side === 'east') {
          vp.position.set(-0.485, 0, 0);
          vp.rotation.y = Math.PI / 2;
        } else if (side === 'west') {
          vp.position.set(0.485, 0, 0);
          vp.rotation.y = -Math.PI / 2;
        } else if (side === 'south') {
          vp.position.set(0, 0, -0.485);
        } else if (side === 'ceiling') {
          vp.position.set(0, 0.485, 0);
          vp.rotation.x = Math.PI / 2;
        } else {
          vp.position.set(0, 0, 0.485);
          vp.rotation.y = Math.PI;
        }
        visual.add(vp);
      };
      if (wall !== 'floor') {
        addVineFace(wall);
      } else if (connect.n || connect.e || connect.s || connect.w) {
        if (connect.n) addVineFace('south');
        if (connect.s) addVineFace('north');
        if (connect.w) addVineFace('east');
        if (connect.e) addVineFace('west');
      } else {
        addVineFace(facing);
      }
    } else {
      const mat = getBlockMaterial(baseId, maxAnisotropy);
      const lad = new THREE.Mesh(SHARED_LADDER_GEO, mat);
      if (wall === 'east') { lad.position.set(-0.46, 0, 0); lad.rotation.y = Math.PI / 2; }
      else if (wall === 'west') { lad.position.set(0.46, 0, 0); lad.rotation.y = -Math.PI / 2; }
      else if (wall === 'south') { lad.position.set(0, 0, -0.46); }
      else { lad.position.set(0, 0, 0.46); lad.rotation.y = Math.PI; }
      visual.add(lad);
    }
  }

  if (waterlogged) {
    const wlGroup = new THREE.Group();
    const wlMat = getBlockMaterial(
      waterlogged === 'flowing_water' ? 'minecraft:flowing_water' : 'minecraft:water',
      maxAnisotropy,
    ) as THREE.MeshStandardMaterial;
    addLiquidFacesToGroup(wlGroup, wlMat, waterlogged === 'water', false);
    group.add(wlGroup);
  }

  return group;
}

function drawIsoCube(
  ctx: CanvasRenderingContext2D,
  topC: HTMLCanvasElement,
  leftC: HTMLCanvasElement,
  rightC: HTMLCanvasElement,
) {
  const ts = topC.width || 16;
  const ls = leftC.width || 16;
  const rs = rightC.width || 16;
  ctx.save();
  ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 5);
  ctx.drawImage(topC, 0, 0, ts, ts, 0, 0, 16, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.02)';
  ctx.fillRect(0, 0, 16, 16);
  ctx.restore();
  ctx.save();
  ctx.transform(1.125, 0.5625, 0, 1.25, 6, 14);
  ctx.drawImage(leftC, 0, 0, ls, ls, 0, 0, 16, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, 0, 16, 16);
  ctx.restore();
  ctx.save();
  ctx.transform(1.125, -0.5625, 0, 1.25, 24, 23);
  ctx.drawImage(rightC, 0, 0, rs, rs, 0, 0, 16, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 0, 16, 16);
  ctx.restore();
}

/**
 * Generates an authentic Minecraft 26.3 thumbnail data URL for the given block ID.
 * Returns null while required real PNG(s) are still downloading so old procedural textures NEVER flash.
 */

interface ThumbRendererState {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
}

let thumbRendererState: ThumbRendererState | null = null;
let thumbRendererFailed = false;
const _thumbBox = new THREE.Box3();
const _thumbCenter = new THREE.Vector3();
const _thumbSize = new THREE.Vector3();
const _thumbCamOffset = new THREE.Vector3(1, 0.8165, 1).normalize().multiplyScalar(6);

function getThumbRendererState(): ThumbRendererState | null {
  if (thumbRendererFailed) return null;
  if (thumbRendererState) return thumbRendererState;
  if (typeof document === 'undefined') {
    thumbRendererFailed = true;
    return null;
  }
  try {
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
    renderer.setSize(64, 64, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      thumbRendererState = null;
      thumbRendererFailed = true;
    });

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();
    renderer.setRenderTarget(null);

    // Balanced Minecraft Creative-tab GUI shading: crisp top/side contrast without white blowout
    const ambient = new THREE.AmbientLight(0xffffff, 0.56);
    const key = new THREE.DirectionalLight(0xffffff, 0.90);
    key.position.set(-4, 10, 8);
    const fill = new THREE.DirectionalLight(0xdbeafe, 0.24);
    fill.position.set(8, 2, -4);
    scene.add(ambient, key, fill);

    const camera = new THREE.OrthographicCamera(-0.88, 0.88, 0.88, -0.88, 0.1, 20);
    thumbRendererState = { renderer, scene, camera };
    return thumbRendererState;
  } catch {
    thumbRendererFailed = true;
    return null;
  }
}

function getBespokeThumbNamedDeps(baseId: string, def: BlockDefinition, shortId: string): string[] {
  const shape = def.shape ?? 'cube';
  if (isShelfBlockId(baseId)) {
    const wood = shortId.startsWith('shelf_') ? shortId.slice(6) : shortId.replace(/_shelf$/, '');
    return [`${wood}_shelf`];
  }
  if (shortId === 'stonecutter' || shortId === 'stonecutter_block') {
    return ['stonecutter_side', 'stonecutter_top', 'stonecutter_bottom', 'stonecutter_saw'];
  }
  if (shortId === 'grass_path' || shortId === 'dirt_path') return ['dirt_path_side', 'dirt_path_top', 'dirt'];
  if (shortId === 'farmland') return ['farmland', 'dirt'];
  if (shortId === 'farmland_wet') return ['farmland_moist', 'dirt'];
  if (shortId === 'enchanting_table') return ['enchanting_table_side', 'enchanting_table_top', 'enchanting_table_bottom'];
  if (shortId === 'end_portal_frame') return ['end_portal_frame_side', 'end_portal_frame_top', 'end_stone'];
  if (shortId === 'daylight_detector') return ['daylight_detector_side', 'daylight_detector_top'];
  if (shortId === 'daylight_detector_inverted') return ['daylight_detector_side', 'daylight_detector_inverted_top'];
  if (shortId === 'sculk_sensor') return ['sculk_sensor_side', 'sculk_sensor_top', 'sculk_sensor_bottom', 'sculk_sensor_tendril_inactive'];
  if (shortId === 'calibrated_sculk_sensor') {
    return ['calibrated_sculk_sensor_input_side', 'calibrated_sculk_sensor_top', 'sculk_sensor_bottom', 'sculk_sensor_tendril_inactive', 'calibrated_sculk_sensor_amethyst'];
  }
  if (shortId === 'sculk_shrieker') return ['sculk_shrieker_side', 'sculk_shrieker_inner_top', 'sculk_shrieker_bottom', 'sculk_shrieker_top'];
  if (shortId === 'scaffolding') return ['scaffolding_side', 'scaffolding_top', 'scaffolding_bottom'];
  if (shortId === 'composter') return ['composter_side', 'composter_top', 'composter_bottom'];
  if (shape === 'cauldron') {
    const list = ['cauldron_side', 'cauldron_top', 'cauldron_bottom', 'cauldron_inner'];
    if (shortId === 'water_cauldron') list.push('water_still');
    else if (shortId === 'lava_cauldron') list.push('lava_still');
    else if (shortId === 'powder_snow_cauldron') list.push('powder_snow');
    return list;
  }
  if (shortId === 'hopper') return ['hopper_outside', 'hopper_top', 'hopper_inside'];
  if (shortId === 'grindstone') return ['dark_oak_log', 'grindstone_pivot', 'grindstone_round', 'grindstone_side'];
  if (shortId === 'lectern') return ['lectern_base', 'oak_planks', 'lectern_front', 'lectern_sides', 'lectern_top'];
  if (shortId === 'anvil') return ['anvil', 'anvil_top'];
  if (shortId === 'chipped_anvil') return ['anvil', 'chipped_anvil_top'];
  if (shortId === 'damaged_anvil') return ['anvil', 'damaged_anvil_top'];
  if (shortId === 'bell') return ['stone', 'dark_oak_planks'];
  if (shortId === 'cactus') return ['cactus_side', 'cactus_top', 'cactus_bottom'];
  if (shortId === 'snow_layer') return ['snow'];
  if (shortId === 'heavy_core') return ['heavy_core'];
  if (shortId === 'dragon_egg') return ['dragon_egg'];
  if (shortId === 'turtle_egg') return ['turtle_egg'];
  if (shortId === 'sniffer_egg') {
    return [
      'sniffer_egg_not_cracked_north', 'sniffer_egg_not_cracked_south',
      'sniffer_egg_not_cracked_east', 'sniffer_egg_not_cracked_west',
      'sniffer_egg_not_cracked_top', 'sniffer_egg_not_cracked_bottom',
    ];
  }
  if (shortId === 'conduit') return ['conduit'];
  if (shortId === 'cocoa') return ['cocoa_stage2'];
  if (shortId === 'end_rod') return ['end_rod'];
  if (shortId === 'lightning_rod') return ['lightning_rod'];
  if (shortId === 'azalea') return ['azalea_side', 'azalea_top', 'azalea_plant'];
  if (shortId === 'flowering_azalea') return ['flowering_azalea_side', 'flowering_azalea_top', 'azalea_plant'];
  if (shortId === 'big_dripleaf') return ['big_dripleaf_top', 'big_dripleaf_side', 'big_dripleaf_tip', 'big_dripleaf_stem'];
  if (shortId === 'small_dripleaf') return ['small_dripleaf_top', 'small_dripleaf_stem_top'];
  if (shortId === 'lever') return ['cobblestone', 'lever'];
  if (shortId === 'tripwire_hook') return ['oak_planks', 'tripwire_hook'];
  if (shortId === 'dried_ghast') {
    return [
      'dried_ghast_hydration_0_north', 'dried_ghast_hydration_0_south',
      'dried_ghast_hydration_0_east', 'dried_ghast_hydration_0_west',
      'dried_ghast_hydration_0_top', 'dried_ghast_hydration_0_bottom',
      'dried_ghast_hydration_0_tentacles',
    ];
  }
  if (shape === 'repeater') return ['smooth_stone', shortId === 'powered_repeater' ? 'repeater_on' : 'repeater'];
  if (shape === 'comparator') return ['smooth_stone', shortId === 'powered_comparator' ? 'comparator_on' : 'comparator'];
  if (shape === 'bed') {
    const color = shortId === 'bed' ? 'red' : shortId.replace(/_bed$/, '');
    return ['oak_planks', `${color}_wool`, 'white_wool'];
  }
  if (shortId.includes('copper_golem_statue')) {
    return [
      shortId.includes('oxidized') ? 'oxidized_copper'
        : shortId.includes('weathered') ? 'weathered_copper'
        : shortId.includes('exposed') ? 'exposed_copper'
        : 'copper_block',
    ];
  }
  const pottedShort = getPottedPlantEntry(shortId)?.pottedShortId ?? shortId;
  if (pottedShort === 'potted_cactus') return ['flower_pot', 'dirt', 'cactus_side', 'cactus_top', 'cactus_bottom'];
  if (pottedShort === 'potted_bamboo') return ['flower_pot', 'dirt', 'bamboo_stalk', 'bamboo_large_leaves'];
  if (pottedShort === 'potted_azalea_bush') return ['flower_pot', 'dirt', 'azalea_side', 'azalea_top', 'azalea_plant'];
  if (pottedShort === 'potted_flowering_azalea_bush') return ['flower_pot', 'dirt', 'flowering_azalea_side', 'flowering_azalea_top', 'azalea_plant'];
  if (shortId === 'bamboo_fence_gate') return ['bamboo_fence_gate'];
  if (shortId === 'bamboo_fence') return ['bamboo_fence'];
  return [];
}

// Asynchronous LIFO thumbnail queue: renders at most 1-2 3D thumbnails per animation frame (<=4ms budget)
// so scrolling the block tab stays locked at 60-120fps without synchronous GPU readback stalls.
const thumb3DQueue: string[] = [];
const thumb3DQueuedSet = new Set<string>();
const thumbReadyListeners = new Set<() => void>();
let thumb3DRafId = 0;
let thumbNotifyTimer: ReturnType<typeof setTimeout> | null = null;

export function subscribeThumbReady(cb: () => void): () => void {
  thumbReadyListeners.add(cb);
  return () => {
    thumbReadyListeners.delete(cb);
  };
}

function scheduleThumbNotify() {
  if (thumbNotifyTimer !== null || thumbReadyListeners.size === 0) return;
  thumbNotifyTimer = setTimeout(() => {
    thumbNotifyTimer = null;
    thumbReadyListeners.forEach((cb) => cb());
  }, 48);
}

function pumpThumb3DQueue() {
  thumb3DRafId = 0;
  const start = performance.now();
  let rendered = 0;
  let updated = false;
  while (thumb3DQueue.length > 0 && rendered < 2) {
    const baseId = thumb3DQueue.pop()!;
    thumb3DQueuedSet.delete(baseId);
    if (thumbCache.has(baseId)) continue;
    const def = BLOCK_MAP.get(baseId);
    if (!def) continue;
    const shortId = baseId.replace(/^minecraft:/, '');
    const url = renderBlockThumb3D(baseId, def, shortId);
    if (url) {
      thumbCache.set(baseId, url);
      updated = true;
    }
    rendered++;
    if (performance.now() - start >= 4) break;
  }
  if (updated) scheduleThumbNotify();
  if (thumb3DQueue.length > 0 && !thumbRendererFailed) {
    thumb3DRafId = requestAnimationFrame(pumpThumb3DQueue);
  }
}

function enqueueThumb3D(baseId: string) {
  if (thumbRendererFailed || thumbCache.has(baseId)) return;
  if (thumb3DQueuedSet.has(baseId)) {
    // Bump to end (LIFO) so currently visible scrolled items always render first
    const idx = thumb3DQueue.indexOf(baseId);
    if (idx >= 0 && idx < thumb3DQueue.length - 1) {
      thumb3DQueue.splice(idx, 1);
      thumb3DQueue.push(baseId);
    }
    return;
  }
  thumb3DQueuedSet.add(baseId);
  thumb3DQueue.push(baseId);
  if (!thumb3DRafId && typeof requestAnimationFrame !== 'undefined') {
    thumb3DRafId = requestAnimationFrame(pumpThumb3DQueue);
  }
}

function shouldUse3DThumb(baseId: string, def: BlockDefinition, shortId: string): boolean {
  const shape = def.shape ?? 'cube';
  // Standard full cubes render via instant 2D drawIsoCube (zero GPU stall, crisp identical look)
  if (
    shape === 'cube' &&
    shortId !== 'stonecutter' &&
    shortId !== 'grass_path' &&
    shortId !== 'dirt_path' &&
    shortId !== 'farmland' &&
    shortId !== 'farmland_wet' &&
    shortId !== 'scaffolding'
  ) {
    return false;
  }
  if (
    shape === 'door' ||
    shape === 'torch' ||
    shape === 'lantern' ||
    shape === 'chain' ||
    shape === 'cross' ||
    shape === 'rail' ||
    shape === 'ladder' ||
    shape === 'pane' ||
    shape === 'redstone_wire' ||
    shape === 'sign' ||
    shape === 'hanging_sign' ||
    shape === 'banner' ||
    shape === 'campfire' ||
    shape === 'candle' ||
    shape === 'flower_pot' ||
    isFlatGroundOverlayId(baseId)
  ) {
    // Bell is a 3D framed block in the Creative tab; 3D potted plants also render crisply in 3D
    return shortId === 'bell' || is3DPottedBlockShortId(shortId);
  }
  if (
    shortId === 'barrier' ||
    shortId === 'structure_void' ||
    shortId === 'light_block' ||
    shortId === 'brewing_stand' ||
    shortId === 'trip_wire' ||
    shortId === 'tripwire' ||
    shortId === 'bamboo' ||
    shortId === 'sea_pickle' ||
    shortId === 'decorated_pot'
  ) {
    return false;
  }
  if (
    shape === 'head' &&
    shortId !== 'heavy_core' &&
    shortId !== 'dragon_egg' &&
    shortId !== 'turtle_egg' &&
    shortId !== 'sniffer_egg' &&
    shortId !== 'dried_ghast' &&
    shortId !== 'conduit' &&
    shortId !== 'cocoa' &&
    !shortId.includes('copper_golem_statue')
  ) {
    return false;
  }
  return true;
}

function renderBlockThumb3D(baseId: string, def: BlockDefinition, shortId: string): string | null {
  const state = getThumbRendererState();
  if (!state) return null;

  const shape = def.shape ?? 'cube';
  let obj: THREE.Object3D;

  if (shape === 'fence') {
    // Official Minecraft fence_inventory model: two posts connected by two horizontal rails along X
    const group = new THREE.Group();
    const mat = getBlockMaterial(baseId, 4);
    const isBambooFence = shortId === 'bamboo_fence';
    const postGeo = isBambooFence ? SHARED_BAMBOO_FENCE_POST_GEO : SHARED_FENCE_POST_GEO;
    const armXGeo = isBambooFence ? SHARED_BAMBOO_FENCE_ARM_X_GEO : SHARED_FENCE_ARM_X_GEO;
    const pL = new THREE.Mesh(postGeo, mat);
    pL.position.set(-0.34, 0, 0);
    const pR = new THREE.Mesh(postGeo, mat);
    pR.position.set(0.34, 0, 0);
    group.add(pL, pR);
    const railYs = isBambooFence ? [-0.5 + 13.5 / 16, -0.5 + 7.5 / 16] : [0.28125, -0.09375];
    for (const ry of railYs) {
      const r1 = new THREE.Mesh(armXGeo, mat);
      r1.position.set(-0.15, ry, 0);
      const r2 = new THREE.Mesh(armXGeo, mat);
      r2.position.set(0.15, ry, 0);
      group.add(r1, r2);
    }
    obj = group;
  } else if (shape === 'wall') {
    // Official Minecraft wall_inventory model: raised center pillar with E/W side wings
    obj = buildBlockObject(baseId, '__thumb__', 0, 0, 0, 4, false, {
      ...DEFAULT_CONNECT,
      e: true,
      w: true,
      wallPost: true,
    });
  } else if (shortId === 'tripwire_hook') {
    obj = buildBlockObject(`${baseId}[wall=south]`, '__thumb__', 0, 0, 0, 4, false);
  } else if (shortId === 'dried_ghast') {
    obj = buildBlockObject(`${baseId}[facing=south]`, '__thumb__', 0, 0, 0, 4, false);
  } else {
    obj = buildBlockObject(baseId, '__thumb__', 0, 0, 0, 4, false);
  }

  // Normalize block center to world origin (buildBlockObject places blocks at y + 0.5)
  obj.position.set(0, 0, 0);

  // Only hide dedicated invisible raycast proxy meshes (SHARED_PROXY_MAT), NOT standard cube meshes
  // which set userData.isProxy = true directly on their visible mesh for viewport picking.
  state.scene.add(obj);
  obj.updateMatrixWorld(true);
  _thumbBox.makeEmpty();
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && mesh.material === SHARED_PROXY_MAT) {
      mesh.visible = false;
    } else if (mesh.isMesh) {
      _thumbBox.expandByObject(mesh);
    }
  });

  let half = 0.88;
  _thumbCenter.set(0, 0, 0);
  if (!_thumbBox.isEmpty()) {
    _thumbBox.getCenter(_thumbCenter);
    _thumbBox.getSize(_thumbSize);
    const maxDim = Math.max(_thumbSize.x, _thumbSize.y, _thumbSize.z);
    if (shape === 'bed') {
      half = Math.max(1.08, maxDim * 0.68);
    } else if (
      shape === 'button' ||
      shape === 'pressure_plate' ||
      shape === 'end_rod' ||
      shape === 'rod' ||
      shape === 'lever' ||
      shortId === 'heavy_core' ||
      shortId === 'turtle_egg' ||
      shortId === 'conduit' ||
      shortId === 'cocoa'
    ) {
      half = Math.min(0.82, Math.max(0.46, maxDim * 0.88));
    } else if (shape === 'slab' || shape === 'carpet' || shape === 'trapdoor' || shape === 'repeater' || shape === 'comparator' || shortId === 'snow_layer') {
      _thumbCenter.y = Math.min(0, _thumbCenter.y + 0.08);
      half = 0.88;
    } else if (shape === 'flower_pot') {
      _thumbCenter.set(0, _thumbCenter.y * 0.65, 0);
      half = Math.max(0.62, maxDim * 0.72);
    } else if (shape === 'chest' || shape === 'fence_gate' || shape === 'anvil' || shape === 'hopper' || shape === 'cauldron' || shape === 'cactus' || shape === 'cake' || shortId === 'bell' || shortId === 'lectern' || shortId === 'grindstone' || shortId === 'composter' || shortId === 'dragon_egg' || shortId === 'sniffer_egg' || shortId === 'dried_ghast' || shortId === 'big_dripleaf' || shortId === 'azalea' || shortId === 'flowering_azalea' || shortId.includes('copper_golem_statue') || isShelfBlockId(baseId)) {
      _thumbCenter.set(0, _thumbCenter.y * 0.35, isShelfBlockId(baseId) ? _thumbCenter.z : 0);
      half = 0.88;
    } else {
      _thumbCenter.set(0, 0, 0);
      half = 0.88;
    }
  }

  const { camera, renderer, scene } = state;
  camera.left = -half;
  camera.right = half;
  camera.top = half;
  camera.bottom = -half;
  camera.position.copy(_thumbCenter).add(_thumbCamOffset);
  camera.lookAt(_thumbCenter);
  camera.updateProjectionMatrix();

  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');
  scene.remove(obj);
  if (!dataUrl || dataUrl.length < 100) return null;
  return dataUrl;
}

export function getBlockThumbnail(rawId: string): string | null {
  const { baseId } = parseBlockSpec(rawId);
  const cached = thumbCache.get(baseId);
  if (cached) return cached;

  const def = resolveBlockDef(baseId);
  const shape = def.shape ?? 'cube';
  const shortId = baseId.replace(/^minecraft:/, '');
  const realFaces = getBlockRealFaces(baseId);
  const pottedPlantTex = getPottedPlantTex(baseId);

  // Official Minecraft 26.3 item icons for technical blocks & tripwire string
  const itemIconMap: Record<string, string> = {
    barrier: 'barrier.png',
    structure_void: 'structure_void.png',
    light_block: 'light_15.png',
    trip_wire: 'string.png',
    tripwire: 'string.png',
  };
  const itemIconFile = itemIconMap[shortId];
  if (itemIconFile) {
    const img = getRealItemImage(itemIconFile);
    if (img) {
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 48;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 4, 4, 40, 40);
      const dataUrl = canvas.toDataURL('image/png');
      thumbCache.set(baseId, dataUrl);
      return dataUrl;
    }
    if (!isRealItemFailed(itemIconFile)) {
      ensureRealItemLoaded(itemIconFile, () => thumbCache.delete(baseId));
      return null;
    }
  }

  // Authentic entity-sheet chest thumbnails (normal, trapped, ender, copper)
  if (shape === 'chest') {
    const kind =
      shortId === 'ender_chest'
        ? 'ender'
        : shortId === 'copper_chest'
        ? 'copper'
        : shortId === 'trapped_chest'
        ? 'trapped'
        : 'normal';
    const rel = `chest/${kind}.png`;
    const img = getRealEntityImage(rel);
    if (img) {
      if (!thumbRendererFailed) {
        enqueueThumb3D(baseId);
        return null;
      }
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 48;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      // Helper to crop a region from 64x64 chest sheet with optional vertical flip (lid/base sides are stored inverted in MC)
      const drawFlipped = (sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, flipY: boolean) => {
        ctx.save();
        if (flipY) {
          ctx.translate(dx, dy + dh);
          ctx.scale(1, -1);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
        } else {
          ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
        }
        ctx.restore();
      };
      // Outer top of lid: (28, 0, 14, 14)
      ctx.save();
      ctx.transform(1.14, 0.57, -1.14, 0.57, 24, 6);
      ctx.drawImage(img, 28, 0, 14, 14, 0, 0, 14, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, 0, 14, 14);
      ctx.restore();
      // Left-front face (lid + base): lid front (42,14,14,5), base front (42,33,14,10)
      ctx.save();
      ctx.transform(1.14, 0.57, 0, 1.14, 8, 14);
      drawFlipped(42, 14, 14, 5, 0, 0, 14, 5, true);
      drawFlipped(42, 33, 14, 10, 0, 5, 14, 10, true);
      ctx.drawImage(img, 1, 1, 2, 4, 6, 3, 2, 4); // latch
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, 0, 14, 15);
      ctx.restore();
      // Right side face (lid + base): lid side (0,14,14,5), base side (0,33,14,10)
      ctx.save();
      ctx.transform(1.14, -0.57, 0, 1.14, 24, 22);
      drawFlipped(0, 14, 14, 5, 0, 0, 14, 5, true);
      drawFlipped(0, 33, 14, 10, 0, 5, 14, 10, true);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(0, 0, 14, 15);
      ctx.restore();
      const dataUrl = canvas.toDataURL('image/png');
      thumbCache.set(baseId, dataUrl);
      return dataUrl;
    }
    if (!isRealEntityFailed(rel)) {
      ensureRealEntityLoaded(rel, () => thumbCache.delete(baseId));
      return null;
    }
  }

  // Authentic entity-skin thumbnails for all mob & player heads/skulls
  const headSkinMap: Record<string, { path: string; size: number; front: [number, number, number, number]; top: [number, number, number, number]; side: [number, number, number, number]; hatFront?: [number, number, number, number]; hatTop?: [number, number, number, number]; hatSide?: [number, number, number, number]; snout?: [number, number, number, number] }> = {
    skeleton_skull: { path: 'skeleton/skeleton.png', size: 8, front: [8, 8, 8, 8], top: [8, 0, 8, 8], side: [16, 8, 8, 8] },
    wither_skeleton_skull: { path: 'skeleton/wither_skeleton.png', size: 8, front: [8, 8, 8, 8], top: [8, 0, 8, 8], side: [16, 8, 8, 8] },
    zombie_head: { path: 'zombie/zombie.png', size: 8, front: [8, 8, 8, 8], top: [8, 0, 8, 8], side: [16, 8, 8, 8] },
    creeper_head: { path: 'creeper/creeper.png', size: 8, front: [8, 8, 8, 8], top: [8, 0, 8, 8], side: [16, 8, 8, 8] },
    piglin_head: { path: 'piglin/piglin.png', size: 8, front: [8, 8, 8, 8], top: [8, 0, 8, 8], side: [16, 8, 8, 8], snout: [31, 1, 4, 4] },
    player_head: { path: 'player/wide/steve.png', size: 8, front: [8, 8, 8, 8], top: [8, 0, 8, 8], side: [16, 8, 8, 8], hatFront: [40, 8, 8, 8], hatTop: [40, 0, 8, 8], hatSide: [48, 8, 8, 8] },
    dragon_head: { path: 'enderdragon/dragon.png', size: 16, front: [128, 46, 16, 16], top: [128, 30, 16, 16], side: [144, 46, 16, 16] },
  };
  const headSpec = headSkinMap[shortId];
  if (headSpec) {
    const img = getRealEntityImage(headSpec.path);
    if (img) {
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 48;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      const sc = 14 / headSpec.size;
      // Top
      ctx.save();
      ctx.transform(sc, sc * 0.5, -sc, sc * 0.5, 24, 12);
      ctx.drawImage(img, ...headSpec.top, 0, 0, headSpec.size, headSpec.size);
      if (headSpec.hatTop) ctx.drawImage(img, ...headSpec.hatTop, 0, 0, headSpec.size, headSpec.size);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, 0, headSpec.size, headSpec.size);
      ctx.restore();
      // Left (front face)
      ctx.save();
      ctx.transform(sc, sc * 0.5, 0, sc * 1.15, 10, 19);
      ctx.drawImage(img, ...headSpec.front, 0, 0, headSpec.size, headSpec.size);
      if (headSpec.hatFront) ctx.drawImage(img, ...headSpec.hatFront, 0, 0, headSpec.size, headSpec.size);
      if (headSpec.snout) ctx.drawImage(img, ...headSpec.snout, 2, 4, 4, 4);
      ctx.restore();
      // Right (side)
      ctx.save();
      ctx.transform(sc, -sc * 0.5, 0, sc * 1.15, 24, 26);
      ctx.drawImage(img, ...headSpec.side, 0, 0, headSpec.size, headSpec.size);
      if (headSpec.hatSide) ctx.drawImage(img, ...headSpec.hatSide, 0, 0, headSpec.size, headSpec.size);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(0, 0, headSpec.size, headSpec.size);
      ctx.restore();
      const dataUrl = canvas.toDataURL('image/png');
      thumbCache.set(baseId, dataUrl);
      return dataUrl;
    }
    if (!isRealEntityFailed(headSpec.path)) {
      ensureRealEntityLoaded(headSpec.path, () => thumbCache.delete(baseId));
      return null;
    }
  }

  // Authentic decorated_pot thumbnail using official entity sheets
  if (shortId === 'decorated_pot') {
    const baseImg = getRealEntityImage('decorated_pot/decorated_pot_base.png');
    const sideImg = getRealEntityImage('decorated_pot/decorated_pot_side.png');
    if (baseImg && sideImg) {
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 48;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sideImg, 1, 0, 14, 16, 10, 14, 28, 28);
      ctx.drawImage(baseImg, 6, 17, 6, 3, 18, 9, 12, 6);
      ctx.drawImage(baseImg, 0, 0, 8, 3, 15, 6, 18, 5);
      const dataUrl = canvas.toDataURL('image/png');
      thumbCache.set(baseId, dataUrl);
      return dataUrl;
    }
    if (!isRealEntityFailed('decorated_pot/decorated_pot_base.png')) {
      ensureRealEntityLoaded('decorated_pot/decorated_pot_base.png', () => thumbCache.delete(baseId));
    }
    if (!isRealEntityFailed('decorated_pot/decorated_pot_side.png')) {
      ensureRealEntityLoaded('decorated_pot/decorated_pot_side.png', () => thumbCache.delete(baseId));
    }
    if (!isRealEntityFailed('decorated_pot/decorated_pot_base.png') && !isRealEntityFailed('decorated_pot/decorated_pot_side.png')) {
      return null;
    }
  }

  // Doors use paired 16x32 authentic door PNGs
  if (shape === 'door') {
    const realDoor = tryDrawRealDoorCanvas(baseId);
    if (!realDoor) {
      ensureRealDoorLoaded(baseId, () => {
        thumbCache.delete(baseId);
      });
      return null;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(realDoor, 14, 4, 20, 40);
    const dataUrl = canvas.toDataURL('image/png');
    thumbCache.set(baseId, dataUrl);
    return dataUrl;
  }

  // Potted plants: 3D isometric model for cactus/bamboo/azaleas; composite PNG for flowers/saplings
  if (pottedPlantTex) {
    if (is3DPottedBlockShortId(shortId)) {
      const deps = getBespokeThumbNamedDeps(baseId, def, shortId);
      let ready = true;
      for (const n of deps) {
        registerNamedThumbDep(n, baseId);
        if (!isNamedRealTexReady(n) && !isNamedRealTexFailed(n)) {
          ready = false;
          ensureNamedRealTex(n);
        }
      }
      if (!ready) return null;
      if (!thumbRendererFailed) {
        enqueueThumb3D(baseId);
        return null;
      }
    }
    const potReady = isNamedRealTexReady('flower_pot') || isNamedRealTexFailed('flower_pot');
    const plantReady = isNamedRealTexReady(pottedPlantTex) || isNamedRealTexFailed(pottedPlantTex);
    registerNamedThumbDep('flower_pot', baseId);
    registerNamedThumbDep(pottedPlantTex, baseId);
    if (!potReady || !plantReady) {
      if (!potReady) ensureNamedRealTex('flower_pot');
      if (!plantReady) ensureNamedRealTex(pottedPlantTex);
      return null;
    }
    const potC = getRealTexCanvas('flower_pot');
    const plantC = getRealTexCanvas(pottedPlantTex);
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    if (plantC) ctx.drawImage(plantC, 8, 2, 32, 32);
    if (potC) ctx.drawImage(potC, 10, 14, 28, 28);
    const dataUrl = canvas.toDataURL('image/png');
    thumbCache.set(baseId, dataUrl);
    return dataUrl;
  }

  // Per-block authentic Minecraft 26.3 PNG override (never falls back to old procedural art)
  if (realFaces) {
    const sideName = realFaces.side ?? realFaces.top ?? realFaces.front;
    const topName = realFaces.top ?? sideName;
    const frontName = realFaces.front ?? sideName;
    const needed = new Set<string>();
    if (sideName) needed.add(sideName);
    if (topName) needed.add(topName);
    if (frontName) needed.add(frontName);

    let allReady = true;
    needed.forEach((n) => {
      registerNamedThumbDep(n, baseId);
      if (!isNamedRealTexReady(n) && !isNamedRealTexFailed(n)) {
        allReady = false;
        ensureNamedRealTex(n);
      }
    });
    if (!allReady) return null;

    // Render 3D Minecraft Creative-tab isometric model once all textures are ready
    if (shouldUse3DThumb(baseId, def, shortId)) {
      const bespokeDeps = getBespokeThumbNamedDeps(baseId, def, shortId);
      let bespokeReady = true;
      for (const n of bespokeDeps) {
        registerNamedThumbDep(n, baseId);
        if (!isNamedRealTexReady(n) && !isNamedRealTexFailed(n)) {
          bespokeReady = false;
          ensureNamedRealTex(n);
        }
      }
      if (!bespokeReady) return null;
      if (!thumbRendererFailed) {
        enqueueThumb3D(baseId);
        return null;
      }
    }

    const sideC = sideName ? getRealTexCanvas(sideName) : null;
    const topC = topName ? getRealTexCanvas(topName) : sideC;
    const frontC = frontName ? getRealTexCanvas(frontName) : sideC;

    if (!sideC) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const isShelf = isShelfBlockId(baseId);
    const isIconShape =
      isShelf ||
      shape === 'torch' ||
      shape === 'lantern' ||
      shape === 'cross' ||
      shape === 'rail' ||
      shape === 'ladder' ||
      shape === 'chain' ||
      shape === 'trapdoor' ||
      shape === 'lever' ||
      shape === 'repeater' ||
      shape === 'comparator' ||
      shape === 'candle' ||
      shape === 'sign' ||
      shape === 'hanging_sign' ||
      shape === 'flower_pot' ||
      shape === 'redstone_wire' ||
      shortId === 'brewing_stand' ||
      shortId === 'tripwire_hook' ||
      shortId === 'trip_wire' ||
      shortId === 'tripwire' ||
      shortId === 'conduit' ||
      isFlatGroundOverlayId(baseId);

    if (shortId === 'bamboo') {
      // Composite real cropped bamboo stalk ([0,0,3,16]) + real bamboo_large_leaves (no raw UV atlas!)
      registerNamedThumbDep('bamboo_stalk', baseId);
      registerNamedThumbDep('bamboo_large_leaves', baseId);
      const stalkReady = isNamedRealTexReady('bamboo_stalk') || isNamedRealTexFailed('bamboo_stalk');
      const leavesReady = isNamedRealTexReady('bamboo_large_leaves') || isNamedRealTexFailed('bamboo_large_leaves');
      if (!stalkReady || !leavesReady) {
        if (!stalkReady) ensureNamedRealTex('bamboo_stalk');
        if (!leavesReady) ensureNamedRealTex('bamboo_large_leaves');
        return null;
      }
      const stalkC = getRealTexCanvas('bamboo_stalk');
      const leavesC = getRealTexCanvas('bamboo_large_leaves');
      if (leavesC) ctx.drawImage(leavesC, 0, 0, 16, 16, 6, 4, 36, 36);
      if (stalkC) ctx.drawImage(stalkC, 0, 0, 3, 16, 20, 4, 8, 40);
    } else if (shortId === 'cocoa') {
      ctx.drawImage(sideC, 12, 0, 4, 4, 21, 5, 10, 10);
      ctx.save(); ctx.transform(1.5, 0.75, -1.5, 0.75, 24, 12); ctx.drawImage(sideC, 0, 0, 8, 8, 0, 0, 8, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 0, 8, 8); ctx.restore();
      ctx.save(); ctx.transform(1.5, 0.75, 0, 1.8, 12, 18); ctx.drawImage(sideC, 8, 4, 8, 9, 0, 0, 8, 9);
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(0, 0, 8, 9); ctx.restore();
      ctx.save(); ctx.transform(1.5, -0.75, 0, 1.8, 24, 24); ctx.drawImage(sideC, 8, 4, 8, 9, 0, 0, 8, 9);
      ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.fillRect(0, 0, 8, 9); ctx.restore();
    } else if (shortId === 'bell') {
      ctx.fillStyle = '#7c828c'; ctx.fillRect(6, 8, 6, 32); ctx.fillRect(36, 8, 6, 32);
      ctx.fillStyle = '#4f3318'; ctx.fillRect(12, 11, 24, 5);
      // Crop authentic bell body ([1,0,7,7]) and flared rim ([0,7,8,9]) from bell_side.png
      ctx.drawImage(sideC, 1, 0, 6, 7, 15, 16, 18, 18);
      ctx.drawImage(sideC, 0, 7, 8, 2, 12, 34, 24, 6);
    } else if (shape === 'lantern') {
      // Exact cropped regions from template_lantern.json (top 16x16 frame of animated strip)
      ctx.drawImage(sideC, 11, 1, 3, 2, 19, 6, 10, 6);
      ctx.drawImage(sideC, 1, 0, 4, 2, 16, 12, 16, 7);
      ctx.drawImage(sideC, 0, 2, 6, 7, 12, 19, 24, 24);
    } else if (shape === 'chain') {
      // Exact cropped [0,0,3,16] vertical chain strip
      ctx.drawImage(sideC, 0, 0, 3, 16, 18, 4, 12, 40);
    } else if (shortId === 'lightning_rod') {
      // Exact cropped head [0,0,4,4] and shaft [0,4,2,12] from template_lightning_rod.json
      ctx.drawImage(sideC, 0, 0, 4, 4, 17, 6, 14, 12);
      ctx.drawImage(sideC, 0, 4, 2, 12, 20, 18, 8, 24);
    } else if (shortId === 'sea_pickle') {
      // Exact cropped [4,5,8,11] body + [1,0,3,5] top nub
      ctx.drawImage(sideC, 1, 0, 2, 5, 21, 7, 6, 12);
      ctx.drawImage(sideC, 4, 5, 4, 6, 15, 18, 18, 24);
    } else if (shape === 'candle') {
      // Exact cropped [0,8,2,14] candle body + [0,5,1,6] wick + flame
      ctx.fillStyle = '#ffbb33'; ctx.fillRect(22, 7, 4, 6);
      ctx.fillStyle = '#fff3b0'; ctx.fillRect(23, 8, 2, 4);
      ctx.drawImage(sideC, 0, 5, 1, 1, 22, 13, 4, 4);
      ctx.drawImage(sideC, 0, 8, 2, 6, 19, 17, 10, 25);
    } else if (shortId === 'turtle_egg') {
      ctx.drawImage(sideC, 1, 4, 4, 7, 15, 10, 18, 30);
    } else if (shortId === 'heavy_core') {
      ctx.save(); ctx.transform(1.5, 0.75, -1.5, 0.75, 24, 12); ctx.drawImage(sideC, 0, 0, 8, 8, 0, 0, 8, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 0, 8, 8); ctx.restore();
      ctx.save(); ctx.transform(1.5, 0.75, 0, 1.5, 12, 18); ctx.drawImage(sideC, 0, 8, 8, 8, 0, 0, 8, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, 8, 8); ctx.restore();
      ctx.save(); ctx.transform(1.5, -0.75, 0, 1.5, 24, 24); ctx.drawImage(sideC, 0, 8, 8, 8, 0, 0, 8, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 8, 8); ctx.restore();
    } else if (shortId === 'stonecutter' || shortId === 'stonecutter_block') {
      registerNamedThumbDep('stonecutter_saw', baseId);
      if (!isNamedRealTexReady('stonecutter_saw') && !isNamedRealTexFailed('stonecutter_saw')) {
        ensureNamedRealTex('stonecutter_saw');
        return null;
      }
      const sawC = getRealTexCanvas('stonecutter_saw');
      const t = topC ?? sideC;
      ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 13); ctx.drawImage(t, 0, 0, 16, 16, 0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, 0.5625, 0, 0.72, 6, 22); ctx.drawImage(sideC, 0, 7, 16, 9, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, -0.5625, 0, 0.72, 24, 31); ctx.drawImage(sideC, 0, 7, 16, 9, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
      if (sawC) ctx.drawImage(sawC, 1, 9, 14, 7, 9, 6, 30, 15);
    } else if (shortId === 'sculk_sensor' || shortId === 'calibrated_sculk_sensor') {
      registerNamedThumbDep('sculk_sensor_tendril_inactive', baseId);
      if (!isNamedRealTexReady('sculk_sensor_tendril_inactive') && !isNamedRealTexFailed('sculk_sensor_tendril_inactive')) {
        ensureNamedRealTex('sculk_sensor_tendril_inactive');
        return null;
      }
      const tendC = getRealTexCanvas('sculk_sensor_tendril_inactive');
      const t = topC ?? sideC;
      ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 14); ctx.drawImage(t, 0, 0, 16, 16, 0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, 0.5625, 0, 0.65, 6, 23); ctx.drawImage(sideC, 0, 8, 16, 8, 0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, -0.5625, 0, 0.65, 24, 32); ctx.drawImage(sideC, 0, 8, 16, 8, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
      if (tendC) {
        ctx.drawImage(tendC, 4, 8, 8, 8, 8, 8, 14, 14);
        ctx.drawImage(tendC, 4, 8, 8, 8, 26, 8, 14, 14);
      }
    } else if (shortId === 'enchanting_table' || shortId === 'end_portal_frame') {
      const hScale = shortId === 'enchanting_table' ? 0.94 : 1.02;
      const cropY = shortId === 'enchanting_table' ? 4 : 3;
      const cropH = shortId === 'enchanting_table' ? 12 : 13;
      const t = topC ?? sideC;
      const yTop = shortId === 'enchanting_table' ? 10 : 8;
      ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, yTop); ctx.drawImage(t, 0, 0, 16, 16, 0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, 0.5625, 0, hScale, 6, yTop + 9); ctx.drawImage(sideC, 0, cropY, 16, cropH, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, -0.5625, 0, hScale, 24, yTop + 18); ctx.drawImage(sideC, 0, cropY, 16, cropH, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
    } else if (shortId === 'daylight_detector' || shortId === 'daylight_detector_inverted') {
      const t = topC ?? sideC;
      ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 16); ctx.drawImage(t, 0, 0, 16, 16, 0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, 0.5625, 0, 0.48, 6, 25); ctx.drawImage(sideC, 0, 10, 16, 6, 0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, -0.5625, 0, 0.48, 24, 34); ctx.drawImage(sideC, 0, 10, 16, 6, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
    } else if (shortId === 'grindstone') {
      ctx.fillStyle = '#4c3318'; ctx.fillRect(10, 28, 7, 14); ctx.fillRect(31, 28, 7, 14);
      ctx.fillStyle = '#6f7378'; ctx.fillRect(10, 15, 7, 13); ctx.fillRect(31, 15, 7, 13);
      ctx.drawImage(sideC, 0, 0, 12, 12, 15, 9, 18, 24);
    } else if (shortId === 'lectern') {
      const t = topC ?? sideC;
      ctx.fillStyle = '#9c7848'; ctx.fillRect(10, 36, 28, 6);
      ctx.drawImage(frontC ?? sideC, 0, 0, 8, 13, 17, 18, 14, 19);
      ctx.save(); ctx.transform(1.25, 0.42, -1.25, 0.42, 24, 7); ctx.drawImage(t, 0, 1, 16, 13, 0, 0, 16, 13); ctx.restore();
    } else if (shortId === 'dragon_egg') {
      ctx.save(); ctx.beginPath();
      ctx.rect(19, 6, 10, 4); ctx.rect(16, 10, 16, 4); ctx.rect(13, 14, 22, 6);
      ctx.rect(9, 20, 30, 12); ctx.rect(13, 32, 22, 8); ctx.rect(17, 40, 14, 3);
      ctx.clip(); ctx.drawImage(sideC, 8, 6, 32, 37); ctx.restore();
    } else if (shortId === 'sniffer_egg') {
      drawIsoCube(ctx, topC ?? sideC, frontC ?? sideC, sideC);
    } else if (shortId === 'composter') {
      ctx.drawImage(sideC, 8, 8, 32, 32);
      ctx.fillStyle = '#3b2410'; ctx.fillRect(12, 10, 24, 10);
      ctx.strokeStyle = '#6f4b25'; ctx.lineWidth = 3; ctx.strokeRect(10, 9, 28, 12);
    } else if (shape === 'campfire') {
      const fireName = shortId === 'soul_campfire' ? 'soul_campfire_fire' : 'campfire_fire';
      registerNamedThumbDep('campfire_log', baseId);
      registerNamedThumbDep(fireName, baseId);
      const logReady = isNamedRealTexReady('campfire_log') || isNamedRealTexFailed('campfire_log');
      const fireReady = isNamedRealTexReady(fireName) || isNamedRealTexFailed(fireName);
      if (!logReady || !fireReady) {
        if (!logReady) ensureNamedRealTex('campfire_log');
        if (!fireReady) ensureNamedRealTex(fireName);
        return null;
      }
      const logC = getRealTexCanvas('campfire_log');
      const fireC = getRealTexCanvas(fireName);
      if (fireC) ctx.drawImage(fireC, 0, 0, 16, 16, 8, 4, 32, 32);
      if (logC) {
        ctx.drawImage(logC, 0, 0, 16, 4, 6, 30, 36, 10);
        ctx.drawImage(logC, 0, 4, 16, 4, 10, 24, 28, 9);
      }
    } else if (shape === 'cauldron') {
      const col = def.variantColor ?? '#404045';
      ctx.drawImage(sideC, 8, 10, 32, 30);
      ctx.fillStyle = '#18181b'; ctx.fillRect(13, 13, 22, 10);
      if (shortId === 'water_cauldron') { ctx.fillStyle = '#3f76e4'; ctx.fillRect(13, 14, 22, 9); }
      else if (shortId === 'lava_cauldron') { ctx.fillStyle = '#ff6b14'; ctx.fillRect(13, 14, 22, 9); ctx.fillStyle = '#ffbb33'; ctx.fillRect(17, 16, 10, 4); }
      else if (shortId === 'powder_snow_cauldron') { ctx.fillStyle = '#f1f5f9'; ctx.fillRect(13, 14, 22, 9); }
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(9, 11, 30, 28);
    } else if (shortId === 'scaffolding') {
      const t = topC ?? sideC;
      ctx.drawImage(t, 9, 7, 30, 12);
      ctx.drawImage(sideC, 9, 15, 30, 26);
    } else if (shape === 'sign' || shape === 'hanging_sign') {
      if (shape === 'sign') {
        ctx.fillStyle = '#6f552f'; ctx.fillRect(21, 27, 6, 15);
        ctx.save(); ctx.beginPath(); ctx.rect(6, 10, 36, 18); ctx.clip(); ctx.drawImage(sideC, 6, 8, 36, 36); ctx.restore();
        ctx.strokeStyle = 'rgba(15,23,42,0.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(6, 10, 36, 18);
      } else {
        ctx.fillStyle = '#3d414a'; ctx.fillRect(13, 6, 3, 11); ctx.fillRect(32, 6, 3, 11);
        ctx.save(); ctx.beginPath(); ctx.rect(8, 17, 32, 22); ctx.clip(); ctx.drawImage(sideC, 8, 10, 32, 32); ctx.restore();
        ctx.strokeStyle = 'rgba(15,23,42,0.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(8, 17, 32, 22);
      }
    } else if (
      shortId === 'sunflower' ||
      shortId === 'lilac' ||
      shortId === 'rose_bush' ||
      shortId === 'peony' ||
      shortId === 'tall_grass' ||
      shortId === 'large_fern' ||
      shortId === 'tall_seagrass'
    ) {
      const botName = `${shortId}_bottom`;
      const topName = shortId === 'sunflower' ? 'sunflower_top' : `${shortId}_top`;
      registerNamedThumbDep(botName, baseId);
      registerNamedThumbDep(topName, baseId);
      if ((!isNamedRealTexReady(botName) && !isNamedRealTexFailed(botName)) || (!isNamedRealTexReady(topName) && !isNamedRealTexFailed(topName))) {
        if (!isNamedRealTexReady(botName)) ensureNamedRealTex(botName);
        if (!isNamedRealTexReady(topName)) ensureNamedRealTex(topName);
        return null;
      }
      const bC = getRealTexCanvas(botName);
      const tC = getRealTexCanvas(topName);
      if (bC) ctx.drawImage(bC, 0, 0, 16, 16, 14, 24, 20, 20);
      if (tC) ctx.drawImage(tC, 0, 0, 16, 16, 14, 4, 20, 20);
      if (shortId === 'sunflower') ctx.drawImage(sideC, 0, 0, 16, 16, 14, 4, 20, 20);
    } else if (shortId === 'big_dripleaf') {
      registerNamedThumbDep('big_dripleaf_stem', baseId);
      if (!isNamedRealTexReady('big_dripleaf_stem') && !isNamedRealTexFailed('big_dripleaf_stem')) {
        ensureNamedRealTex('big_dripleaf_stem');
        return null;
      }
      const stemC = getRealTexCanvas('big_dripleaf_stem');
      if (stemC) ctx.drawImage(stemC, 3, 0, 10, 16, 17, 19, 14, 24);
      ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 8); ctx.drawImage(sideC, 0, 0, 16, 16, 0, 0, 16, 16); ctx.restore();
    } else if (shortId === 'snow_layer') {
      ctx.save(); ctx.transform(1.15, 0.575, -1.15, 0.575, 24, 21); ctx.drawImage(sideC, 0, 0, 16, 16, 0, 0, 16, 16); ctx.restore();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.moveTo(6, 30); ctx.lineTo(24, 39); ctx.lineTo(24, 43); ctx.lineTo(6, 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.moveTo(42, 30); ctx.lineTo(24, 39); ctx.lineTo(24, 43); ctx.lineTo(42, 34); ctx.closePath(); ctx.fill();
    } else if (shortId === 'azalea' || shortId === 'flowering_azalea') {
      if (topC && sideC) {
        ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 6);
        ctx.drawImage(topC, 0, 0, topC.width, topC.height, 0, 0, 16, 16); ctx.restore();
        ctx.save(); ctx.transform(1.125, 0.5625, 0, 0.92, 6, 15);
        ctx.drawImage(sideC, 0, 0, sideC.width, sideC.height, 0, 0, 16, 16); ctx.restore();
        ctx.save(); ctx.transform(1.125, -0.5625, 0, 0.92, 24, 24);
        ctx.drawImage(sideC, 0, 0, sideC.width, sideC.height, 0, 0, 16, 16);
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
        ctx.fillStyle = '#5c4028'; ctx.fillRect(21, 35, 6, 8);
      }
    } else if (shape === 'fence' || shape === 'fence_gate') {
      ctx.save(); ctx.beginPath();
      ctx.rect(8, 9, 8, 32); ctx.rect(32, 9, 8, 32);
      ctx.rect(16, 15, 16, 6); ctx.rect(16, 27, 16, 6);
      ctx.clip(); ctx.drawImage(sideC, 6, 6, 36, 36); ctx.restore();
      ctx.strokeStyle = 'rgba(15,23,42,0.45)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(8, 9, 8, 32); ctx.strokeRect(32, 9, 8, 32);
    } else if (isShelf) {
      // Render authentic 3D recessed shelf icon from cropped 32x32 *_shelf.png regions
      const s = sideC.width / 16;
      // Back wall side thickness
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.drawImage(sideC, 8 * s, 0, 1.5 * s, 8 * s, 8, 8, 6, 32);
      ctx.fillRect(8, 8, 6, 32);
      ctx.restore();
      // Top of top lip
      ctx.drawImage(sideC, 8 * s, 5 * s, 8 * s, 1 * s, 14, 5, 26, 3);
      // Recessed middle panel (3 item slots)
      ctx.save();
      ctx.drawImage(sideC, 0, 2 * s, 8 * s, 4 * s, 14, 16, 26, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(14, 16, 26, 16);
      ctx.restore();
      // Top lip front & left side
      ctx.drawImage(sideC, 0, 0, 8 * s, 2 * s, 14, 8, 26, 8);
      ctx.drawImage(sideC, 1.5 * s, 0, 1 * s, 2 * s, 10, 8, 4, 8);
      // Bottom lip inner floor (ledge), front & left side
      ctx.drawImage(sideC, 8 * s, 3.5 * s, 8 * s, 1 * s, 14, 29, 26, 3);
      ctx.drawImage(sideC, 0, 6 * s, 8 * s, 2 * s, 14, 32, 26, 8);
      ctx.drawImage(sideC, 1.5 * s, 6 * s, 1 * s, 2 * s, 10, 32, 4, 8);
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(10, 8, 30, 32);
    } else if (isIconShape) {
      ctx.drawImage(sideC, 8, 8, 32, 32);
    } else if (shape === 'pane') {
      ctx.drawImage(sideC, 8, 8, 32, 32);
    } else if (shape === 'slab') {
      const t = topC ?? sideC;
      ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 14); ctx.drawImage(t, 0, 0, t.width, t.height, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, 0.5625, 0, 0.65, 6, 23); ctx.drawImage(sideC, 0, 0, sideC.width, sideC.height, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
      ctx.save(); ctx.transform(1.125, -0.5625, 0, 0.65, 24, 32); ctx.drawImage(sideC, 0, 0, sideC.width, sideC.height, 0, 0, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
    } else if (shape === 'hopper') {
      const t = topC ?? sideC;
      ctx.drawImage(t, 10, 6, 28, 12);
      ctx.drawImage(sideC, 12, 16, 24, 12);
      ctx.drawImage(sideC, 17, 28, 14, 12);
    } else if (shape === 'anvil') {
      const t = topC ?? sideC;
      ctx.save(); ctx.beginPath(); ctx.rect(8, 12, 32, 12); ctx.rect(17, 24, 14, 9); ctx.rect(10, 33, 28, 8); ctx.clip();
      ctx.drawImage(sideC, 8, 8, 32, 34); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(8, 10, 32, 5); ctx.clip();
      ctx.drawImage(t, 8, 10, 32, 12); ctx.restore();
    } else if (shortId === 'piston' || shortId === 'sticky_piston') {
      drawIsoCube(ctx, frontC ?? sideC, sideC, sideC);
    } else if (shortId === 'dried_ghast' || shape === 'cube' || shape === 'head') {
      drawIsoCube(ctx, topC ?? sideC, frontC ?? sideC, sideC);
    } else {
      drawIsoCube(ctx, topC ?? sideC, frontC ?? sideC, sideC);
    }

    const dataUrl = canvas.toDataURL('image/png');
    thumbCache.set(baseId, dataUrl);
    return dataUrl;
  }

  // Standard catalog keys: verify required real Minecraft 26.3 PNGs are loaded BEFORE rendering thumbnail!
  registerThumbDep(def.topPattern, baseId);
  registerThumbDep(def.sidePattern, baseId);
  if (def.frontPattern) registerThumbDep(def.frontPattern, baseId);

  const needsPattern =
    shape !== 'bed' &&
    shape !== 'banner' &&
    shape !== 'chest' &&
    shape !== 'campfire' &&
    shape !== 'cauldron' &&
    shape !== 'end_rod' &&
    shape !== 'rod' &&
    shape !== 'redstone_wire';

  if (needsPattern) {
    const keysToCheck: TextureKey[] = [def.sidePattern, def.topPattern];
    if (def.frontPattern) keysToCheck.push(def.frontPattern);
    let pending = false;
    for (const k of keysToCheck) {
      const realName = getRealTexName(k);
      if (realName && !isRealTexReady(k) && !isNamedRealTexFailed(realName)) {
        ensureRealTexLoaded(k, () => upgradeCachedCanvas(k));
        pending = true;
      }
    }
    if (pending) return null;
  }

  // Render 3D Minecraft Creative-tab isometric model for standard catalog 3D blocks
  if (shouldUse3DThumb(baseId, def, shortId)) {
    const bespokeDeps = getBespokeThumbNamedDeps(baseId, def, shortId);
    let bespokeReady = true;
    for (const n of bespokeDeps) {
      registerNamedThumbDep(n, baseId);
      if (!isNamedRealTexReady(n) && !isNamedRealTexFailed(n)) {
        bespokeReady = false;
        ensureNamedRealTex(n);
      }
    }
    if (!bespokeReady) return null;
    if (!thumbRendererFailed) {
      enqueueThumb3D(baseId);
      return null;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (shape === 'button') {
    const c = getCanvasForPattern(def.sidePattern);
    ctx.save(); ctx.beginPath(); ctx.rect(12, 16, 24, 14); ctx.clip(); ctx.drawImage(c, 8, 12, 32, 32); ctx.restore();
    ctx.strokeStyle = 'rgba(15,23,42,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(12, 16, 24, 14);
  } else if (shape === 'pressure_plate') {
    const c = getCanvasForPattern(def.topPattern);
    ctx.save(); ctx.beginPath(); ctx.rect(6, 22, 36, 12); ctx.clip(); ctx.drawImage(c, 6, 16, 36, 36); ctx.restore();
    ctx.strokeStyle = 'rgba(15,23,42,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(6, 22, 36, 12);
  } else if (shape === 'redstone_wire') {
    ctx.fillStyle = '#991108'; ctx.fillRect(19, 8, 10, 32); ctx.fillRect(8, 19, 32, 10);
    ctx.fillStyle = '#ef2318'; ctx.fillRect(21, 10, 6, 28); ctx.fillRect(10, 21, 28, 6);
  } else if (shape === 'bed') {
    const color = def.variantColor ?? '#b52822';
    const dyeName = shortId === 'bed' ? 'red' : shortId.replace(/_bed$/, '').replace(/^silver$/, 'light_gray');
    const woolTex = `${dyeName}_wool`;
    registerNamedThumbDep(woolTex, baseId);
    registerNamedThumbDep('white_wool', baseId);
    registerNamedThumbDep('oak_planks', baseId);
    const woolReady = isNamedRealTexReady(woolTex) || isNamedRealTexFailed(woolTex);
    const whiteReady = isNamedRealTexReady('white_wool') || isNamedRealTexFailed('white_wool');
    const oakReady = isNamedRealTexReady('oak_planks') || isNamedRealTexFailed('oak_planks');
    if (!woolReady || !whiteReady || !oakReady) {
      if (!woolReady) ensureNamedRealTex(woolTex);
      if (!whiteReady) ensureNamedRealTex('white_wool');
      if (!oakReady) ensureNamedRealTex('oak_planks');
      return null;
    }
    const woolC = getRealTexCanvas(woolTex);
    const whiteC = getRealTexCanvas('white_wool');
    const oakC = getRealTexCanvas('oak_planks');
    if (oakC) {
      ctx.save(); ctx.beginPath(); ctx.rect(6, 30, 36, 4); ctx.rect(7, 34, 5, 6); ctx.rect(36, 34, 5, 6); ctx.clip();
      ctx.drawImage(oakC, 6, 16, 36, 26); ctx.restore();
    } else {
      ctx.fillStyle = '#8b683b'; ctx.fillRect(6, 30, 36, 4); ctx.fillRect(7, 34, 5, 6); ctx.fillRect(36, 34, 5, 6);
    }
    if (woolC) {
      ctx.save(); ctx.beginPath(); ctx.rect(18, 20, 23, 11); ctx.clip();
      ctx.drawImage(woolC, 12, 16, 32, 20); ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(18, 20, 23, 3);
    } else {
      ctx.fillStyle = color; ctx.fillRect(18, 20, 23, 11);
    }
    if (whiteC) {
      ctx.save(); ctx.beginPath(); ctx.rect(7, 17, 12, 14); ctx.clip();
      ctx.drawImage(whiteC, 6, 16, 20, 20); ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(7, 25, 12, 6);
    } else {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(7, 17, 12, 14);
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(7, 17, 34, 14);
  } else if (shape === 'chest') {
    if (shortId === 'ender_chest') {
      ctx.fillStyle = '#0b1414'; ctx.fillRect(8, 11, 32, 28);
      ctx.fillStyle = '#1b2b2b'; ctx.fillRect(10, 13, 28, 9); ctx.fillRect(10, 24, 28, 13);
      ctx.fillStyle = '#0b1414'; ctx.fillRect(10, 22, 28, 2);
      ctx.fillStyle = '#64d9c8'; ctx.fillRect(21, 20, 6, 7);
    } else if (shortId === 'copper_chest') {
      ctx.fillStyle = '#7a4431'; ctx.fillRect(8, 11, 32, 28);
      ctx.fillStyle = '#c06b4f'; ctx.fillRect(10, 13, 28, 9); ctx.fillRect(10, 24, 28, 13);
      ctx.fillStyle = '#7a4431'; ctx.fillRect(10, 22, 28, 2);
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(21, 20, 6, 7);
    } else {
      ctx.fillStyle = '#4a3114'; ctx.fillRect(8, 11, 32, 28);
      ctx.fillStyle = '#a36d2d'; ctx.fillRect(10, 13, 28, 9); ctx.fillRect(10, 24, 28, 13);
      ctx.fillStyle = '#3d2810'; ctx.fillRect(10, 22, 28, 2);
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(21, 20, 6, 7);
    }
  } else if (shape === 'stairs') {
    const topC = getCanvasForPattern(def.topPattern);
    const sideC = getCanvasForPattern(def.sidePattern);
    ctx.save(); ctx.beginPath(); ctx.rect(8, 8, 18, 32); ctx.clip(); ctx.drawImage(sideC, 8, 8, 32, 32); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(8, 24, 32, 16); ctx.clip(); ctx.drawImage(sideC, 8, 8, 32, 32); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(8, 8, 18, 5); ctx.rect(26, 24, 14, 5); ctx.clip();
    ctx.drawImage(topC, 8, 8, 32, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(8, 8, 18, 5); ctx.fillRect(26, 24, 14, 5);
    ctx.restore();
    ctx.strokeStyle = 'rgba(15,23,42,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(26, 8); ctx.lineTo(26, 24); ctx.lineTo(40, 24); ctx.lineTo(40, 40); ctx.lineTo(8, 40); ctx.closePath(); ctx.stroke();
  } else if (shape === 'slab') {
    const topC = getCanvasForPattern(def.topPattern);
    const sideC = getCanvasForPattern(def.sidePattern);
    ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 14); ctx.drawImage(topC, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
    ctx.save(); ctx.transform(1.125, 0.5625, 0, 0.65, 6, 23); ctx.drawImage(sideC, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
    ctx.save(); ctx.transform(1.125, -0.5625, 0, 0.65, 24, 32); ctx.drawImage(sideC, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
  } else if (shape === 'carpet') {
    const topC = getCanvasForPattern(def.topPattern);
    ctx.save(); ctx.transform(1.15, 0.575, -1.15, 0.575, 24, 21); ctx.drawImage(topC, 0, 0, 16, 16); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.moveTo(6, 30); ctx.lineTo(24, 39); ctx.lineTo(24, 42); ctx.lineTo(6, 33); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(42, 30); ctx.lineTo(24, 39); ctx.lineTo(24, 42); ctx.lineTo(42, 33); ctx.closePath(); ctx.fill();
  } else if (shape === 'trapdoor') {
    const c = getCanvasForPattern(def.sidePattern);
    ctx.drawImage(c, 8, 8, 32, 32);
  } else if (shape === 'cross' || shape === 'rail' || shape === 'pane' || shape === 'ladder' || shape === 'chain') {
    const c = getCanvasForPattern(def.sidePattern);
    ctx.drawImage(c, 8, 8, 32, 32);
  } else if (shape === 'fence' || shape === 'fence_gate') {
    const sideC = getCanvasForPattern(def.sidePattern);
    ctx.save();
    ctx.beginPath();
    ctx.rect(8, 9, 8, 32);
    ctx.rect(32, 9, 8, 32);
    ctx.rect(16, 15, 16, 6);
    ctx.rect(16, 27, 16, 6);
    ctx.clip();
    ctx.drawImage(sideC, 6, 6, 36, 36);
    ctx.restore();
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(8, 9, 8, 32);
    ctx.strokeRect(32, 9, 8, 32);
  } else if (shape === 'wall') {
    const sideC = getCanvasForPattern(def.sidePattern);
    ctx.save(); ctx.beginPath(); ctx.rect(8, 12, 32, 28); ctx.clip(); ctx.drawImage(sideC, 6, 6, 36, 36); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(14, 6, 20, 34); ctx.clip(); ctx.drawImage(sideC, 6, 6, 36, 36); ctx.restore();
    ctx.strokeStyle = 'rgba(15,23,42,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(14, 6, 20, 34);
  } else if (shape === 'end_rod' || shape === 'rod') {
    const col = def.variantColor ?? '#f0e8ef';
    ctx.fillStyle = shade(col, -36); ctx.fillRect(17, 36, 14, 6);
    ctx.fillStyle = col; ctx.fillRect(21, 10, 6, 26);
    if (shape === 'rod') ctx.fillRect(18, 6, 12, 7);
  } else if (shape === 'cauldron') {
    const col = def.variantColor ?? '#404045';
    ctx.fillStyle = shade(col, -22); ctx.fillRect(8, 12, 32, 28);
    ctx.fillStyle = '#18181b'; ctx.fillRect(13, 15, 22, 12);
    ctx.fillStyle = col; ctx.fillRect(10, 12, 28, 4);
  } else if (shape === 'banner') {
    ctx.fillStyle = '#6f552f'; ctx.fillRect(22, 6, 4, 38); ctx.fillRect(12, 6, 24, 4);
    ctx.fillStyle = def.variantColor ?? '#e9ecec'; ctx.fillRect(13, 10, 22, 26);
    ctx.strokeStyle = 'rgba(15,23,42,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(13, 10, 22, 26);
  } else if (shape === 'campfire') {
    ctx.fillStyle = '#6e4e2a'; ctx.fillRect(8, 32, 32, 8); ctx.fillRect(11, 26, 26, 6);
    ctx.fillStyle = def.soul ? '#3ce2f2' : '#ff7b1c'; ctx.fillRect(15, 13, 18, 15);
    ctx.fillStyle = def.soul ? '#bdfaff' : '#ffe45c'; ctx.fillRect(19, 17, 10, 9);
  } else if (shape === 'head') {
    if (shortId === 'decorated_pot') {
      ctx.fillStyle = '#9c5a43'; ctx.fillRect(11, 14, 26, 26);
      ctx.fillStyle = '#6f3b2b'; ctx.fillRect(18, 10, 12, 5);
      ctx.fillStyle = '#b46e55'; ctx.fillRect(16, 7, 16, 4);
      ctx.strokeStyle = 'rgba(15,23,42,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(11, 14, 26, 26);
    } else if (shortId.includes('copper_golem_statue')) {
      const texName = shortId.includes('oxidized')
        ? 'oxidized_copper'
        : shortId.includes('weathered')
        ? 'weathered_copper'
        : shortId.includes('exposed')
        ? 'exposed_copper'
        : 'copper_block';
      registerNamedThumbDep(texName, baseId);
      const ready = isNamedRealTexReady(texName) || isNamedRealTexFailed(texName);
      if (!ready) {
        ensureNamedRealTex(texName);
        return null;
      }
      const texC = getRealTexCanvas(texName);
      if (texC) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(15, 29, 18, 12);
        ctx.rect(14, 15, 20, 15);
        ctx.rect(10, 20, 5, 13);
        ctx.rect(33, 20, 5, 13);
        ctx.rect(21, 8, 6, 8);
        ctx.clip();
        ctx.drawImage(texC, 8, 8, 34, 34);
        ctx.restore();
        ctx.strokeStyle = 'rgba(15,23,42,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(14, 15, 20, 15);
        ctx.strokeRect(15, 29, 18, 12);
      } else {
        const col = shortId.includes('oxidized') ? '#52a38a' : shortId.includes('weathered') ? '#6b9d83' : shortId.includes('exposed') ? '#a17d67' : '#c06b4f';
        ctx.fillStyle = shade(col, -20); ctx.fillRect(15, 29, 18, 12);
        ctx.fillStyle = col; ctx.fillRect(14, 15, 20, 15);
        ctx.fillStyle = shade(col, 14); ctx.fillRect(10, 20, 5, 13); ctx.fillRect(33, 20, 5, 13);
        ctx.fillStyle = col; ctx.fillRect(21, 8, 6, 8);
      }
    } else {
      const c = getCanvasForPattern(def.sidePattern);
      ctx.drawImage(c, 10, 10, 28, 28);
      ctx.strokeStyle = 'rgba(15,23,42,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(10, 10, 28, 28);
    }
  } else if (shape === 'cactus' || shape === 'cake') {
    const topC = getCanvasForPattern(def.topPattern);
    const sideC = getCanvasForPattern(def.sidePattern);
    ctx.save(); ctx.transform(1.0, 0.5, -1.0, 0.5, 24, 9); ctx.drawImage(topC, 0, 0, 16, 16); ctx.restore();
    ctx.save(); ctx.transform(1.0, 0.5, 0, 1.0, 8, 17); ctx.drawImage(sideC, 0, 0, 16, 16); ctx.restore();
    ctx.save(); ctx.transform(1.0, -0.5, 0, 1.0, 24, 25); ctx.drawImage(sideC, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
    if (shortId.endsWith('candle_cake')) {
      ctx.fillStyle = '#ffbb33'; ctx.fillRect(22, 4, 4, 5);
      ctx.fillStyle = def.variantColor ?? '#e8d8b7'; ctx.fillRect(21, 9, 6, 9);
    }
  } else {
    const topC = getCanvasForPattern(def.topPattern);
    const leftC = getCanvasForPattern(def.frontPattern ?? def.sidePattern);
    const rightC = getCanvasForPattern(def.sidePattern);
    drawIsoCube(ctx, topC, leftC, rightC);
  }

  const dataUrl = canvas.toDataURL('image/png');
  thumbCache.set(baseId, dataUrl);
  return dataUrl;
}
