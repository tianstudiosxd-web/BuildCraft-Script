import * as THREE from 'three';

export type BlockCategory =
  | 'All'
  | 'Nature'
  | 'Wood'
  | 'Stone'
  | 'Stairs'
  | 'Doors'
  | 'Redstone'
  | 'Minerals'
  | 'Decor'
  | 'Glass & Light'
  | 'Nether & End';

export type BlockShape =
  | 'cube'
  | 'stairs'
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

export interface BlockSpec {
  baseId: string;
  facing: BlockFacing;
  wall: BlockWallMount;
  half: BlockHalf;
  vertical: BlockVertical;
}

export interface BlockDefinition {
  id: string;
  name: string;
  category: Exclude<BlockCategory, 'All'>;
  shape?: BlockShape;
  rotatable?: boolean;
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
  | 'tuff';

export const BLOCK_CATEGORIES: BlockCategory[] = [
  'All',
  'Nature',
  'Wood',
  'Stone',
  'Stairs',
  'Doors',
  'Redstone',
  'Minerals',
  'Decor',
  'Glass & Light',
  'Nether & End',
];

export const BLOCK_CATALOG: BlockDefinition[] = [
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
  { id: 'minecraft:packed_ice', name: 'Packed Ice', category: 'Nature', topPattern: 'packed_ice', sidePattern: 'packed_ice', accentColor: '#8cb3ed', roughness: 0.28 },
  { id: 'minecraft:oak_leaves', name: 'Oak Leaves', category: 'Nature', topPattern: 'oak_leaves', sidePattern: 'oak_leaves', accentColor: '#487e28', roughness: 0.92 },
  { id: 'minecraft:spruce_leaves', name: 'Spruce Leaves', category: 'Nature', topPattern: 'spruce_leaves', sidePattern: 'spruce_leaves', accentColor: '#375c3e', roughness: 0.92 },
  { id: 'minecraft:cherry_leaves', name: 'Cherry Leaves', category: 'Nature', topPattern: 'cherry_leaves', sidePattern: 'cherry_leaves', accentColor: '#e59fb5', roughness: 0.86 },
  { id: 'minecraft:moss_block', name: 'Moss Block', category: 'Nature', topPattern: 'moss_block', sidePattern: 'moss_block', accentColor: '#596d2f', roughness: 0.94 },
  { id: 'minecraft:water', name: 'Water', category: 'Nature', topPattern: 'water', sidePattern: 'water', transparent: true, opacity: 0.72, accentColor: '#2c6fe0', roughness: 0.12 },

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
  { id: 'minecraft:bricks', name: 'Bricks', category: 'Stone', topPattern: 'bricks', sidePattern: 'bricks', accentColor: '#966153', roughness: 0.88 },
  { id: 'minecraft:mud_bricks', name: 'Mud Bricks', category: 'Stone', topPattern: 'mud_bricks', sidePattern: 'mud_bricks', accentColor: '#8d6c53', roughness: 0.9 },
  { id: 'minecraft:sandstone', name: 'Sandstone', category: 'Stone', topPattern: 'sandstone_top', sidePattern: 'sandstone_side', bottomPattern: 'sandstone_top', accentColor: '#d9d0a0', roughness: 0.86 },
  { id: 'minecraft:red_sandstone', name: 'Red Sandstone', category: 'Stone', topPattern: 'red_sand', sidePattern: 'red_sandstone_side', accentColor: '#b76024', roughness: 0.86 },
  { id: 'minecraft:andesite', name: 'Andesite', category: 'Stone', topPattern: 'andesite', sidePattern: 'andesite', accentColor: '#888888', roughness: 0.9 },
  { id: 'minecraft:granite', name: 'Granite', category: 'Stone', topPattern: 'granite', sidePattern: 'granite', accentColor: '#996c59', roughness: 0.88 },
  { id: 'minecraft:diorite', name: 'Diorite', category: 'Stone', topPattern: 'diorite', sidePattern: 'diorite', accentColor: '#bababa', roughness: 0.88 },
  { id: 'minecraft:calcite', name: 'Calcite', category: 'Stone', topPattern: 'calcite', sidePattern: 'calcite', accentColor: '#dfe0dc', roughness: 0.82 },
  { id: 'minecraft:tuff', name: 'Tuff', category: 'Stone', topPattern: 'tuff', sidePattern: 'tuff', accentColor: '#6c6d66', roughness: 0.93 },
  { id: 'minecraft:deepslate', name: 'Deepslate', category: 'Stone', topPattern: 'deepslate', sidePattern: 'deepslate', accentColor: '#505054', roughness: 0.9 },
  { id: 'minecraft:cobbled_deepslate', name: 'Cobbled Deepslate', category: 'Stone', topPattern: 'cobbled_deepslate', sidePattern: 'cobbled_deepslate', accentColor: '#4a4a4f', roughness: 0.94 },
  { id: 'minecraft:deepslate_bricks', name: 'Deepslate Bricks', category: 'Stone', topPattern: 'deepslate_bricks', sidePattern: 'deepslate_bricks', accentColor: '#48484c', roughness: 0.86 },
  { id: 'minecraft:deepslate_tiles', name: 'Deepslate Tiles', category: 'Stone', topPattern: 'deepslate_tiles', sidePattern: 'deepslate_tiles', accentColor: '#37373c', roughness: 0.86 },
  { id: 'minecraft:quartz_block', name: 'Quartz Block', category: 'Stone', topPattern: 'quartz_block', sidePattern: 'quartz_block', accentColor: '#ebe6df', roughness: 0.5 },
  { id: 'minecraft:quartz_pillar', name: 'Quartz Pillar', category: 'Stone', topPattern: 'quartz_block', sidePattern: 'quartz_pillar_side', bottomPattern: 'quartz_block', accentColor: '#e9e4dc', roughness: 0.5 },
  { id: 'minecraft:terracotta', name: 'Terracotta', category: 'Stone', topPattern: 'terracotta', sidePattern: 'terracotta', accentColor: '#985e43', roughness: 0.9 },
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
  { id: 'minecraft:smooth_sandstone_stairs', name: 'Smooth Sandstone Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'sand', sidePattern: 'sand', accentColor: '#dcd4a6', roughness: 0.72 },
  { id: 'minecraft:red_sandstone_stairs', name: 'Red Sandstone Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'red_sand', sidePattern: 'red_sandstone_side', accentColor: '#b76024', roughness: 0.86 },
  { id: 'minecraft:smooth_red_sandstone_stairs', name: 'Smooth Red Sand Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'red_sand', sidePattern: 'red_sand', accentColor: '#bc6429', roughness: 0.72 },
  { id: 'minecraft:quartz_stairs', name: 'Quartz Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'quartz_block', sidePattern: 'quartz_block', accentColor: '#ebe6df', roughness: 0.5 },
  { id: 'minecraft:smooth_quartz_stairs', name: 'Smooth Quartz Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: 'snow', sidePattern: 'snow', accentColor: '#efeae2', roughness: 0.44 },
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
  { id: 'minecraft:unpowered_repeater', name: 'Repeater', category: 'Redstone', shape: 'repeater', rotatable: true, topPattern: 'smooth_stone', sidePattern: 'smooth_stone', accentColor: '#a6a6a6', roughness: 0.78 },
  { id: 'minecraft:unpowered_comparator', name: 'Comparator', category: 'Redstone', shape: 'comparator', rotatable: true, topPattern: 'smooth_stone', sidePattern: 'smooth_stone', accentColor: '#a6a6a6', roughness: 0.78 },
  { id: 'minecraft:piston', name: 'Piston', category: 'Redstone', rotatable: true, verticalRotatable: true, topPattern: 'piston_top', sidePattern: 'piston_side', frontPattern: 'piston_top', bottomPattern: 'cobblestone', accentColor: '#b08f5a', roughness: 0.84 },
  { id: 'minecraft:sticky_piston', name: 'Sticky Piston', category: 'Redstone', rotatable: true, verticalRotatable: true, topPattern: 'sticky_piston_top', sidePattern: 'piston_side', frontPattern: 'sticky_piston_top', bottomPattern: 'cobblestone', accentColor: '#6fbf52', roughness: 0.72 },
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
  { id: 'minecraft:bed', name: 'Red Bed', category: 'Decor', shape: 'bed', rotatable: true, topPattern: 'red_wool', sidePattern: 'oak_planks', accentColor: '#b52822', variantColor: '#b52822', roughness: 0.86 },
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
  { id: 'minecraft:tinted_glass', name: 'Tinted Glass', category: 'Glass & Light', topPattern: 'tinted_glass', sidePattern: 'tinted_glass', transparent: true, opacity: 0.65, accentColor: '#312937', roughness: 0.1 },
  { id: 'minecraft:glowstone', name: 'Glowstone', category: 'Glass & Light', topPattern: 'glowstone', sidePattern: 'glowstone', emissive: true, emissiveColor: '#e6a844', accentColor: '#e0b35e', roughness: 0.65 },
  { id: 'minecraft:sea_lantern', name: 'Sea Lantern', category: 'Glass & Light', topPattern: 'sea_lantern', sidePattern: 'sea_lantern', emissive: true, emissiveColor: '#8adfd9', accentColor: '#b7ebe6', roughness: 0.42 },
  { id: 'minecraft:redstone_lamp', name: 'Redstone Lamp', category: 'Glass & Light', topPattern: 'redstone_lamp', sidePattern: 'redstone_lamp', emissive: true, emissiveColor: '#a65d1e', accentColor: '#b87638', roughness: 0.6 },
  { id: 'minecraft:magma', name: 'Magma Block', category: 'Glass & Light', topPattern: 'magma', sidePattern: 'magma', emissive: true, emissiveColor: '#d65611', accentColor: '#c94f18', roughness: 0.85 },

  // Nether & End
  { id: 'minecraft:obsidian', name: 'Obsidian', category: 'Nether & End', topPattern: 'obsidian', sidePattern: 'obsidian', accentColor: '#1b142c', roughness: 0.48, metalness: 0.2 },
  { id: 'minecraft:crying_obsidian', name: 'Crying Obsidian', category: 'Nether & End', topPattern: 'crying_obsidian', sidePattern: 'crying_obsidian', emissive: true, emissiveColor: '#6d1cc9', accentColor: '#381563', roughness: 0.48 },
  { id: 'minecraft:netherrack', name: 'Netherrack', category: 'Nether & End', topPattern: 'netherrack', sidePattern: 'netherrack', accentColor: '#622625', roughness: 0.94 },
  { id: 'minecraft:nether_bricks', name: 'Nether Bricks', category: 'Nether & End', topPattern: 'nether_bricks', sidePattern: 'nether_bricks', accentColor: '#2d161b', roughness: 0.88 },
  { id: 'minecraft:red_nether_bricks', name: 'Red Nether Bricks', category: 'Nether & End', topPattern: 'red_nether_bricks', sidePattern: 'red_nether_bricks', accentColor: '#480709', roughness: 0.88 },
  { id: 'minecraft:blackstone', name: 'Blackstone', category: 'Nether & End', topPattern: 'blackstone', sidePattern: 'blackstone', accentColor: '#2a242c', roughness: 0.9 },
  { id: 'minecraft:polished_blackstone', name: 'Polished Blackstone', category: 'Nether & End', topPattern: 'polished_blackstone', sidePattern: 'polished_blackstone', accentColor: '#353139', roughness: 0.65 },
  { id: 'minecraft:soul_sand', name: 'Soul Sand', category: 'Nether & End', topPattern: 'soul_sand', sidePattern: 'soul_sand', accentColor: '#4f3b30', roughness: 0.96 },
  { id: 'minecraft:crimson_planks', name: 'Crimson Planks', category: 'Nether & End', topPattern: 'crimson_planks', sidePattern: 'crimson_planks', accentColor: '#663146', roughness: 0.84 },
  { id: 'minecraft:warped_planks', name: 'Warped Planks', category: 'Nether & End', topPattern: 'warped_planks', sidePattern: 'warped_planks', accentColor: '#2b6863', roughness: 0.84 },
  { id: 'minecraft:end_stone', name: 'End Stone', category: 'Nether & End', topPattern: 'end_stone', sidePattern: 'end_stone', accentColor: '#dddfb0', roughness: 0.92 },
  { id: 'minecraft:end_stone_bricks', name: 'End Bricks', category: 'Nether & End', topPattern: 'end_stone_bricks', sidePattern: 'end_stone_bricks', accentColor: '#d9dca9', roughness: 0.86 },
  { id: 'minecraft:purpur_block', name: 'Purpur Block', category: 'Nether & End', topPattern: 'purpur_block', sidePattern: 'purpur_block', accentColor: '#aa7eaa', roughness: 0.78 },
  { id: 'minecraft:prismarine', name: 'Prismarine', category: 'Nether & End', topPattern: 'prismarine', sidePattern: 'prismarine', accentColor: '#639c97', roughness: 0.78 },
  { id: 'minecraft:prismarine_bricks', name: 'Prismarine Bricks', category: 'Nether & End', topPattern: 'prismarine_bricks', sidePattern: 'prismarine_bricks', accentColor: '#63ab9e', roughness: 0.72 },
  { id: 'minecraft:dark_prismarine', name: 'Dark Prismarine', category: 'Nether & End', topPattern: 'dark_prismarine', sidePattern: 'dark_prismarine', accentColor: '#335c4d', roughness: 0.76 },
];

export const BLOCK_MAP = new Map<string, BlockDefinition>(
  BLOCK_CATALOG.map((b) => [b.id, b]),
);

const FACING_CYCLE: BlockFacing[] = ['north', 'east', 'south', 'west'];

export function parseBlockSpec(rawId: string): BlockSpec {
  const bracketIdx = rawId.indexOf('[');
  if (bracketIdx === -1) {
    return { baseId: rawId, facing: 'north', wall: 'floor', half: 'bottom', vertical: 'none' };
  }
  const baseId = rawId.slice(0, bracketIdx);
  const meta = rawId.slice(bracketIdx + 1, rawId.lastIndexOf(']'));
  const facingMatch = meta.match(/facing=(north|east|south|west|up|down)/);
  const wallMatch = meta.match(/wall=(floor|ceiling|north|east|south|west)/);
  const halfMatch = meta.match(/half=(bottom|top)/);

  const rawFacing = facingMatch ? facingMatch[1] : 'north';
  const vertical: BlockVertical =
    rawFacing === 'up' || rawFacing === 'down' ? rawFacing : 'none';
  const facing: BlockFacing =
    rawFacing === 'up' || rawFacing === 'down' ? 'north' : (rawFacing as BlockFacing);

  return {
    baseId,
    facing,
    wall: (wallMatch ? wallMatch[1] : 'floor') as BlockWallMount,
    half: (halfMatch ? halfMatch[1] : 'bottom') as BlockHalf,
    vertical,
  };
}

export function formatBlockSpec(
  baseId: string,
  facing: BlockFacing,
  wall: BlockWallMount = 'floor',
  half: BlockHalf = 'bottom',
  vertical: BlockVertical = 'none',
): string {
  const def = BLOCK_MAP.get(baseId);
  if (def?.wallMountable && wall !== 'floor') {
    if (wall === 'ceiling' && !def.ceilingMountable) {
      return baseId;
    }
    return `${baseId}[wall=${wall}]`;
  }
  if (def?.verticalRotatable && vertical !== 'none') {
    return `${baseId}[facing=${vertical}]`;
  }
  if (def?.shape === 'stairs' && half === 'top') {
    return `${baseId}[facing=${facing},half=top]`;
  }
  if (def?.rotatable && facing !== 'north') {
    return `${baseId}[facing=${facing}]`;
  }
  return baseId;
}

/**
 * Rotates an existing placed block spec 90° clockwise around the Y axis.
 * Stairs cycle upright N->E->S->W then upside-down N->E->S->W.
 * Vertical redstone cubes cycle N->E->S->W->UP->DOWN.
 */
export function rotateBlockSpecCW(rawId: string): string {
  const { baseId, facing, wall, half, vertical } = parseBlockSpec(rawId);
  const def = BLOCK_MAP.get(baseId);
  if (!def) return rawId;

  if (wall !== 'floor' && wall !== 'ceiling') {
    const nextWall = FACING_CYCLE[(FACING_CYCLE.indexOf(wall) + 1) % 4];
    return `${baseId}[wall=${nextWall}]`;
  }
  if (def.shape === 'stairs') {
    const idx = FACING_CYCLE.indexOf(facing);
    if (idx < 3) {
      return formatBlockSpec(baseId, FACING_CYCLE[idx + 1], wall, half);
    }
    return formatBlockSpec(baseId, 'north', wall, half === 'bottom' ? 'top' : 'bottom');
  }
  if (def.verticalRotatable) {
    if (vertical === 'up') return formatBlockSpec(baseId, 'north', wall, 'bottom', 'down');
    if (vertical === 'down') return formatBlockSpec(baseId, 'north', wall, 'bottom', 'none');
    const idx = FACING_CYCLE.indexOf(facing);
    if (idx < 3) return formatBlockSpec(baseId, FACING_CYCLE[idx + 1], wall, 'bottom', 'none');
    return formatBlockSpec(baseId, 'north', wall, 'bottom', 'up');
  }
  if (def.rotatable) {
    const nextFacing = FACING_CYCLE[(FACING_CYCLE.indexOf(facing) + 1) % 4];
    return formatBlockSpec(baseId, nextFacing, wall);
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
export function getChestPartnerMap(blocks: Record<string, string>): Map<string, ChestConnect> {
  const result = new Map<string, ChestConnect>();
  const chests: Array<{ key: string; x: number; y: number; z: number; facing: BlockFacing }> = [];

  for (const [key, rawId] of Object.entries(blocks)) {
    const spec = parseBlockSpec(rawId);
    if (BLOCK_MAP.get(spec.baseId)?.shape !== 'chest') continue;
    const [x, y, z] = key.split(',').map(Number);
    chests.push({ key, x: x || 0, y: y || 0, z: z || 0, facing: spec.facing });
  }

  chests.sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  const byKey = new Map(chests.map((c) => [c.key, c]));

  for (const c of chests) {
    if (result.has(c.key)) continue;
    const [px, pz] = chestLocalPosXOffset(c.facing);
    const posKey = `${c.x + px},${c.y},${c.z + pz}`;
    const posPartner = byKey.get(posKey);
    if (posPartner && posPartner.facing === c.facing && !result.has(posKey)) {
      result.set(c.key, 'posX');
      result.set(posKey, 'negX');
      continue;
    }
    const negKey = `${c.x - px},${c.y},${c.z - pz}`;
    const negPartner = byKey.get(negKey);
    if (negPartner && negPartner.facing === c.facing && !result.has(negKey)) {
      result.set(c.key, 'negX');
      result.set(negKey, 'posX');
    }
  }

  return result;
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
  }
}

const textureCache = new Map<TextureKey, THREE.CanvasTexture>();
const thumbCache = new Map<string, string>();
const materialCache = new Map<string, THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[]>();

function getCanvasForPattern(key: TextureKey): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  drawPattern(ctx, key);
  return canvas;
}

export function getThreeTexture(key: TextureKey, maxAnisotropy = 4): THREE.CanvasTexture {
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = getCanvasForPattern(key);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function createTiledTexture(
  key: 'grass_top' | 'grass_side' | 'dirt',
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
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function makeMaterialForKey(
  key: TextureKey,
  def: BlockDefinition,
  maxAnisotropy: number,
): THREE.MeshStandardMaterial {
  const map = getThreeTexture(key, maxAnisotropy);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: def.roughness ?? 0.85,
    metalness: def.metalness ?? 0.0,
    transparent: Boolean(def.transparent),
    opacity: def.opacity ?? 1,
    alphaTest: def.id === 'minecraft:glass' ? 0.01 : 0,
    depthWrite: !def.transparent,
  });
  if (def.emissive && def.emissiveColor) {
    mat.emissive = new THREE.Color(def.emissiveColor);
    mat.emissiveMap = map;
    mat.emissiveIntensity = 0.65;
  }
  return mat;
}

export function getBlockMaterial(
  rawId: string,
  maxAnisotropy = 4,
): THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] {
  const { baseId } = parseBlockSpec(rawId);
  const cached = materialCache.get(baseId);
  if (cached) return cached;

  const def = BLOCK_MAP.get(baseId) ?? BLOCK_CATALOG[0];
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

// Shared reusable geometries
const SHARED_UNIT_GEO = new THREE.BoxGeometry(1, 1, 1);
const SHARED_STAIR_BOTTOM_GEO = new THREE.BoxGeometry(1, 0.5, 1);
const SHARED_STAIR_TOP_GEO = new THREE.BoxGeometry(1, 0.5, 0.5);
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
const SHARED_DOOR_SLAB_GEO = new THREE.BoxGeometry(1, 2, 0.18);
const SHARED_DOOR_LOWER_PANEL_GEO = new THREE.BoxGeometry(0.7, 0.72, 0.21);
const SHARED_DOOR_WINDOW_GEO = new THREE.BoxGeometry(0.66, 0.62, 0.22);
const SHARED_DOOR_KNOB_GEO = new THREE.BoxGeometry(0.1, 0.14, 0.26);
const SHARED_DOOR_PROXY_GEO = new THREE.BoxGeometry(1, 2, 1);
const SHARED_BUTTON_GEO = new THREE.BoxGeometry(0.38, 0.14, 0.26);
const SHARED_PLATE_GEO = new THREE.BoxGeometry(0.88, 0.08, 0.88);
const SHARED_LEVER_BASE_GEO = new THREE.BoxGeometry(0.38, 0.18, 0.48);
const SHARED_LEVER_ROD_GEO = new THREE.BoxGeometry(0.12, 0.62, 0.12);
const SHARED_WIRE_BAR_GEO = new THREE.BoxGeometry(0.92, 0.05, 0.16);
const SHARED_REDSTONE_BASE_GEO = new THREE.BoxGeometry(1, 0.14, 1);
const SHARED_MINI_TORCH_GEO = new THREE.BoxGeometry(0.12, 0.28, 0.12);
const SHARED_HOPPER_TOP_GEO = new THREE.BoxGeometry(0.96, 0.36, 0.96);
const SHARED_HOPPER_MID_GEO = new THREE.BoxGeometry(0.56, 0.34, 0.56);
const SHARED_HOPPER_BOT_GEO = new THREE.BoxGeometry(0.28, 0.3, 0.28);

const SHARED_PROXY_MAT = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
  colorWrite: false,
});

const SHARED_IRON_DARK_MAT = new THREE.MeshStandardMaterial({ color: '#343942', roughness: 0.42, metalness: 0.78 });
const SHARED_PILLOW_MAT = new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.92 });
const SHARED_CHEST_WOOD_MAT = new THREE.MeshStandardMaterial({ color: '#a36d2d', roughness: 0.78 });
const SHARED_CHEST_TRIM_MAT = new THREE.MeshStandardMaterial({ color: '#3d2810', roughness: 0.85 });
const SHARED_LATCH_MAT = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.3, metalness: 0.85 });
const SHARED_TORCH_STICK_MAT = new THREE.MeshStandardMaterial({ color: '#785634', roughness: 0.9 });
const SHARED_FLAME_NORMAL_MAT = new THREE.MeshStandardMaterial({ color: '#ffce4a', emissive: '#ff9500', emissiveIntensity: 1.5, roughness: 0.2 });
const SHARED_FLAME_SOUL_MAT = new THREE.MeshStandardMaterial({ color: '#6df6ff', emissive: '#00c8d7', emissiveIntensity: 1.5, roughness: 0.2 });
const SHARED_FLAME_REDSTONE_MAT = new THREE.MeshStandardMaterial({ color: '#ff5247', emissive: '#e61c0e', emissiveIntensity: 1.4, roughness: 0.2 });
const SHARED_LANTERN_NORMAL_MAT = new THREE.MeshStandardMaterial({ color: '#ffcf66', emissive: '#ff991a', emissiveIntensity: 1.3, roughness: 0.25 });
const SHARED_LANTERN_SOUL_MAT = new THREE.MeshStandardMaterial({ color: '#6ef4ff', emissive: '#00b8c9', emissiveIntensity: 1.3, roughness: 0.25 });
const SHARED_DOOR_GLASS_MAT = new THREE.MeshStandardMaterial({ color: '#bfe7f5', transparent: true, opacity: 0.52, roughness: 0.12 });
const SHARED_REDSTONE_DUST_MAT = new THREE.MeshStandardMaterial({ color: '#d91a0d', emissive: '#8f0a04', emissiveIntensity: 0.65, roughness: 0.65 });
const SHARED_COBBLE_BASE_MAT = new THREE.MeshStandardMaterial({ color: '#767676', roughness: 0.92 });
const SHARED_HOPPER_MAT = new THREE.MeshStandardMaterial({ color: '#474c54', roughness: 0.45, metalness: 0.72 });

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
export function buildBlockObject(
  rawId: string,
  key: string,
  x: number,
  y: number,
  z: number,
  maxAnisotropy: number,
  castShadow: boolean,
  chestConnect: ChestConnect = 'none',
): THREE.Object3D {
  const { baseId, facing, wall, half, vertical } = parseBlockSpec(rawId);
  const def = BLOCK_MAP.get(baseId) ?? BLOCK_CATALOG[0];
  const shape = def.shape ?? 'cube';

  if (shape === 'cube') {
    const mesh = new THREE.Mesh(SHARED_UNIT_GEO, getBlockMaterial(baseId, maxAnisotropy));
    mesh.position.set(x, y + 0.5, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = castShadow;
    if (def.verticalRotatable && vertical !== 'none') {
      mesh.rotation.x = vertical === 'up' ? -Math.PI / 2 : Math.PI / 2;
    } else if (def.rotatable) {
      mesh.rotation.y = facingToRotationY(facing);
    }
    mesh.userData = { blockKey: key, blockId: rawId, x, y, z, chestConnect: 'none', isProxy: true };
    return mesh;
  }

  const group = new THREE.Group();
  group.position.set(x, y + 0.5, z);
  group.userData = { blockKey: key, blockId: rawId, x, y, z, chestConnect };

  // Invisible raycast proxy covering cell (2 blocks tall for doors, 2 blocks long for beds!)
  if (shape === 'door') {
    const proxy = new THREE.Mesh(SHARED_DOOR_PROXY_GEO, SHARED_PROXY_MAT);
    proxy.position.set(0, 0.5, 0);
    proxy.userData = { blockKey: key, blockId: rawId, x, y, z, isProxy: true };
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

  if (shape === 'stairs') {
    visual.rotation.y = facingToRotationY(facing);
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const isUpsideDown = half === 'top';
    const slab = new THREE.Mesh(SHARED_STAIR_BOTTOM_GEO, mat);
    slab.position.set(0, isUpsideDown ? 0.25 : -0.25, 0);
    slab.castShadow = castShadow;
    slab.receiveShadow = castShadow;
    const step = new THREE.Mesh(SHARED_STAIR_TOP_GEO, mat);
    step.position.set(0, isUpsideDown ? -0.25 : 0.25, -0.25);
    step.castShadow = castShadow;
    step.receiveShadow = castShadow;
    visual.add(slab, step);
  } else if (shape === 'door') {
    visual.rotation.y = facingToRotationY(facing);
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const slab = new THREE.Mesh(SHARED_DOOR_SLAB_GEO, mat);
    slab.position.set(0, 0.5, 0.41);
    slab.castShadow = castShadow;
    slab.receiveShadow = castShadow;
    visual.add(slab);

    const panel = new THREE.Mesh(SHARED_DOOR_LOWER_PANEL_GEO, getTintMat(def.variantColor ?? '#7d5f36'));
    panel.position.set(0, 0.02, 0.41);
    visual.add(panel);

    if (def.doorWindow) {
      const win = new THREE.Mesh(SHARED_DOOR_WINDOW_GEO, SHARED_DOOR_GLASS_MAT);
      win.position.set(0, 1.0, 0.41);
      visual.add(win);
    }

    const knob = new THREE.Mesh(SHARED_DOOR_KNOB_GEO, SHARED_LATCH_MAT);
    knob.position.set(0.32, 0.42, 0.41);
    visual.add(knob);
  } else if (shape === 'torch') {
    const stick = new THREE.Mesh(SHARED_TORCH_STICK_GEO, SHARED_TORCH_STICK_MAT);
    const flameMat = def.redstoneTorch
      ? SHARED_FLAME_REDSTONE_MAT
      : def.soul
      ? SHARED_FLAME_SOUL_MAT
      : SHARED_FLAME_NORMAL_MAT;
    const flame = new THREE.Mesh(SHARED_TORCH_FLAME_GEO, flameMat);

    const torchPivot = new THREE.Group();
    stick.position.set(0, 0.31, 0);
    flame.position.set(0, 0.68, 0);
    torchPivot.add(stick, flame);

    if (wall === 'floor' || wall === 'ceiling') {
      // Upright on ground / top of block!
      torchPivot.position.set(0, -0.5, 0);
    } else {
      // Authentic Minecraft tilted wall-mounted torch!
      const tilt = 0.43; // ~24.6 degrees outward from supporting wall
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
    const btn = new THREE.Mesh(SHARED_BUTTON_GEO, btnMat);
    btn.castShadow = castShadow;
    if (wall === 'floor') {
      btn.position.set(0, -0.43, 0);
    } else if (wall === 'ceiling') {
      btn.position.set(0, 0.43, 0);
    } else if (wall === 'east') {
      btn.position.set(-0.43, 0, 0);
      btn.rotation.z = -Math.PI / 2;
      btn.rotation.y = Math.PI / 2;
    } else if (wall === 'west') {
      btn.position.set(0.43, 0, 0);
      btn.rotation.z = Math.PI / 2;
      btn.rotation.y = Math.PI / 2;
    } else if (wall === 'south') {
      btn.position.set(0, 0, -0.43);
      btn.rotation.x = Math.PI / 2;
    } else if (wall === 'north') {
      btn.position.set(0, 0, 0.43);
      btn.rotation.x = -Math.PI / 2;
    }
    visual.add(btn);
  } else if (shape === 'pressure_plate') {
    const mat = getBlockMaterial(baseId, maxAnisotropy);
    const plate = new THREE.Mesh(SHARED_PLATE_GEO, mat);
    plate.position.set(0, -0.46, 0);
    plate.receiveShadow = castShadow;
    visual.add(plate);
  } else if (shape === 'lever') {
    const mount = new THREE.Group();
    const base = new THREE.Mesh(SHARED_LEVER_BASE_GEO, SHARED_COBBLE_BASE_MAT);
    base.position.set(0, 0.09, 0);
    const rod = new THREE.Mesh(SHARED_LEVER_ROD_GEO, SHARED_TORCH_STICK_MAT);
    rod.position.set(0, 0.34, 0.08);
    rod.rotation.x = 0.55;
    mount.add(base, rod);

    if (wall === 'floor') {
      mount.position.set(0, -0.5, 0);
    } else if (wall === 'ceiling') {
      mount.position.set(0, 0.5, 0);
      mount.rotation.x = Math.PI;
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
  } else if (shape === 'redstone_wire') {
    const bar1 = new THREE.Mesh(SHARED_WIRE_BAR_GEO, SHARED_REDSTONE_DUST_MAT);
    bar1.position.set(0, -0.47, 0);
    const bar2 = new THREE.Mesh(SHARED_WIRE_BAR_GEO, SHARED_REDSTONE_DUST_MAT);
    bar2.position.set(0, -0.47, 0);
    bar2.rotation.y = Math.PI / 2;
    visual.add(bar1, bar2);
  } else if (shape === 'repeater' || shape === 'comparator') {
    visual.rotation.y = facingToRotationY(facing);
    const slab = new THREE.Mesh(SHARED_REDSTONE_BASE_GEO, getBlockMaterial('minecraft:smooth_stone', maxAnisotropy));
    slab.position.set(0, -0.43, 0);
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
    const top = new THREE.Mesh(SHARED_HOPPER_TOP_GEO, SHARED_HOPPER_MAT);
    top.position.set(0, 0.32, 0);
    const mid = new THREE.Mesh(SHARED_HOPPER_MID_GEO, SHARED_HOPPER_MAT);
    mid.position.set(0, -0.02, 0);
    const bot = new THREE.Mesh(SHARED_HOPPER_BOT_GEO, SHARED_HOPPER_MAT);
    bot.position.set(0, -0.34, 0);
    visual.add(top, mid, bot);
  } else if (shape === 'bed') {
    visual.rotation.y = facingToRotationY(facing);
    const woodMat = getBlockMaterial('minecraft:oak_planks', maxAnisotropy);
    const blanketMat = getTintMat(def.variantColor ?? '#b52822');

    // Authentic 2-block-long Minecraft bed spanning foot (z = 0) to head (z = -1)
    const base = new THREE.Mesh(SHARED_BED_BASE_GEO, woodMat);
    base.position.set(0, -0.23, -0.5);
    base.castShadow = castShadow;
    base.receiveShadow = castShadow;

    const blanket = new THREE.Mesh(SHARED_BED_BLANKET_GEO, blanketMat);
    blanket.position.set(0, -0.04, -0.28);
    blanket.castShadow = castShadow;
    blanket.receiveShadow = castShadow;

    const headSheet = new THREE.Mesh(SHARED_BED_HEAD_SHEET_GEO, SHARED_PILLOW_MAT);
    headSheet.position.set(0, -0.04, -1.26);
    headSheet.castShadow = castShadow;
    headSheet.receiveShadow = castShadow;

    const pillow = new THREE.Mesh(SHARED_BED_PILLOW_GEO, SHARED_PILLOW_MAT);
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
    const core = new THREE.Mesh(
      SHARED_LANTERN_CORE_GEO,
      def.soul ? SHARED_LANTERN_SOUL_MAT : SHARED_LANTERN_NORMAL_MAT,
    );
    core.position.set(0, -0.22, 0);
    const frame = new THREE.Mesh(SHARED_LANTERN_BODY_GEO, SHARED_IRON_DARK_MAT);
    frame.scale.set(1.06, 0.14, 1.06);
    frame.position.set(0, -0.44, 0);
    const topCap = new THREE.Mesh(SHARED_LANTERN_CAP_GEO, SHARED_IRON_DARK_MAT);
    topCap.position.set(0, -0.02, 0);
    const ring = new THREE.Mesh(SHARED_LANTERN_RING_GEO, SHARED_IRON_DARK_MAT);
    ring.position.set(0, 0.09, 0);
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([cx, cz]) => {
      const bar = new THREE.Mesh(SHARED_LANTERN_BAR_GEO, SHARED_IRON_DARK_MAT);
      bar.position.set(cx, -0.22, cz);
      visual.add(bar);
    });
    visual.add(core, frame, topCap, ring);
  } else if (shape === 'chest') {
    visual.rotation.y = facingToRotationY(facing);
    if (chestConnect === 'none') {
      const base = new THREE.Mesh(SHARED_CHEST_BASE_GEO, SHARED_CHEST_WOOD_MAT);
      base.position.set(0, -0.22, 0);
      base.castShadow = castShadow;
      base.receiveShadow = castShadow;
      const lid = new THREE.Mesh(SHARED_CHEST_LID_GEO, SHARED_CHEST_WOOD_MAT);
      lid.position.set(0, 0.2, 0);
      lid.castShadow = castShadow;
      lid.receiveShadow = castShadow;
      const rim = new THREE.Mesh(SHARED_CHEST_RIM_GEO, SHARED_CHEST_TRIM_MAT);
      rim.position.set(0, 0.06, 0);
      const latch = new THREE.Mesh(SHARED_CHEST_LATCH_GEO, SHARED_LATCH_MAT);
      latch.position.set(0, 0.05, 0.44);
      visual.add(base, lid, rim, latch);
    } else {
      const dir = chestConnect === 'posX' ? 1 : -1;
      const base = new THREE.Mesh(SHARED_CHEST_HALF_BASE_GEO, SHARED_CHEST_WOOD_MAT);
      base.position.set(dir * 0.035, -0.22, 0);
      base.castShadow = castShadow;
      base.receiveShadow = castShadow;
      const lid = new THREE.Mesh(SHARED_CHEST_HALF_LID_GEO, SHARED_CHEST_WOOD_MAT);
      lid.position.set(dir * 0.035, 0.2, 0);
      lid.castShadow = castShadow;
      lid.receiveShadow = castShadow;
      const rim = new THREE.Mesh(SHARED_CHEST_HALF_RIM_GEO, SHARED_CHEST_TRIM_MAT);
      rim.position.set(dir * 0.03, 0.06, 0);
      visual.add(base, lid, rim);
      // Render one centered latch right across the seam on the posX half
      if (chestConnect === 'posX') {
        const latch = new THREE.Mesh(SHARED_CHEST_LATCH_GEO, SHARED_LATCH_MAT);
        latch.position.set(0.5, 0.05, 0.44);
        visual.add(latch);
      }
    }
  }

  return group;
}

export function getBlockThumbnail(rawId: string): string {
  const { baseId } = parseBlockSpec(rawId);
  const cached = thumbCache.get(baseId);
  if (cached) return cached;

  const def = BLOCK_MAP.get(baseId) ?? BLOCK_CATALOG[0];
  const shape = def.shape ?? 'cube';

  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (shape === 'torch') {
    ctx.fillStyle = '#5c3f21'; ctx.fillRect(21, 18, 6, 24);
    ctx.fillStyle = '#8b6336'; ctx.fillRect(22, 18, 3, 24);
    ctx.fillStyle = def.redstoneTorch ? '#d91a0d' : def.soul ? '#00b7d1' : '#f58216';
    ctx.fillRect(19, 10, 10, 10);
    ctx.fillStyle = def.redstoneTorch ? '#ff665c' : def.soul ? '#6df6ff' : '#ffd84d';
    ctx.fillRect(21, 12, 6, 6);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(23, 13, 2, 3);
  } else if (shape === 'lantern') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(20, 4, 8, 3); ctx.fillRect(19, 7, 3, 6); ctx.fillRect(26, 7, 3, 6);
    ctx.fillStyle = '#1f2937'; ctx.fillRect(13, 13, 22, 5);
    ctx.fillStyle = def.soul ? '#22d3ee' : '#f59e0b'; ctx.fillRect(16, 18, 16, 17);
    ctx.fillStyle = def.soul ? '#a5f3fc' : '#fef08a'; ctx.fillRect(19, 21, 10, 11);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(14, 18, 3, 17); ctx.fillRect(31, 18, 3, 17);
    ctx.fillRect(13, 35, 22, 5);
  } else if (shape === 'door') {
    const baseHex = def.accentColor;
    ctx.fillStyle = shade(baseHex, -28); ctx.fillRect(12, 4, 24, 40);
    ctx.fillStyle = baseHex; ctx.fillRect(14, 6, 20, 36);
    if (def.doorWindow) {
      ctx.fillStyle = '#bae6fd'; ctx.fillRect(17, 10, 14, 12);
      ctx.fillStyle = shade(baseHex, -25); ctx.fillRect(23, 10, 2, 12); ctx.fillRect(17, 15, 14, 2);
    } else {
      ctx.fillStyle = shade(baseHex, -18); ctx.fillRect(17, 10, 14, 12);
    }
    ctx.fillStyle = shade(baseHex, -18); ctx.fillRect(17, 26, 14, 13);
    ctx.fillStyle = '#f1f5f9'; ctx.fillRect(29, 22, 3, 4);
  } else if (shape === 'button') {
    const col = def.variantColor ?? '#888888';
    ctx.fillStyle = shade(col, -32); ctx.fillRect(12, 19, 24, 14);
    ctx.fillStyle = col; ctx.fillRect(12, 16, 24, 12);
    ctx.fillStyle = shade(col, 24); ctx.fillRect(12, 16, 24, 3);
  } else if (shape === 'pressure_plate') {
    const col = def.variantColor ?? '#888888';
    ctx.fillStyle = shade(col, -34); ctx.fillRect(6, 28, 36, 8);
    ctx.fillStyle = col; ctx.fillRect(6, 22, 36, 8);
    ctx.fillStyle = shade(col, 24); ctx.fillRect(8, 22, 32, 3);
  } else if (shape === 'lever') {
    ctx.fillStyle = '#525252'; ctx.fillRect(14, 30, 20, 10);
    ctx.fillStyle = '#737373'; ctx.fillRect(14, 28, 20, 5);
    ctx.fillStyle = '#6f552f';
    ctx.beginPath(); ctx.moveTo(22, 30); ctx.lineTo(28, 30); ctx.lineTo(34, 10); ctx.lineTo(28, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8b6939'; ctx.fillRect(27, 8, 8, 5);
  } else if (shape === 'redstone_wire') {
    ctx.fillStyle = '#991108'; ctx.fillRect(19, 8, 10, 32); ctx.fillRect(8, 19, 32, 10);
    ctx.fillStyle = '#ef2318'; ctx.fillRect(21, 10, 6, 28); ctx.fillRect(10, 21, 28, 6);
  } else if (shape === 'repeater' || shape === 'comparator') {
    ctx.fillStyle = '#737373'; ctx.fillRect(6, 22, 36, 16);
    ctx.fillStyle = '#a3a3a3'; ctx.fillRect(6, 18, 36, 8);
    ctx.fillStyle = '#dc2626';
    if (shape === 'repeater') {
      ctx.fillRect(16, 12, 5, 10); ctx.fillRect(28, 12, 5, 10);
      ctx.fillStyle = '#fca5a5'; ctx.fillRect(17, 12, 3, 4); ctx.fillRect(29, 12, 3, 4);
    } else {
      ctx.fillRect(14, 14, 5, 8); ctx.fillRect(29, 14, 5, 8); ctx.fillRect(21, 9, 5, 10);
    }
  } else if (shape === 'hopper') {
    ctx.fillStyle = '#374151'; ctx.fillRect(8, 10, 32, 12);
    ctx.fillStyle = '#4b5563'; ctx.fillRect(14, 22, 20, 10);
    ctx.fillStyle = '#1f2937'; ctx.fillRect(19, 32, 10, 10);
  } else if (shape === 'bed') {
    const color = def.variantColor ?? '#b52822';
    ctx.fillStyle = '#6f552f'; ctx.fillRect(7, 13, 34, 18);
    ctx.fillStyle = color; ctx.fillRect(7, 22, 34, 11);
    ctx.fillStyle = shade(color, 22); ctx.fillRect(7, 20, 34, 4);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(9, 17, 14, 7);
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(9, 22, 14, 2);
    ctx.fillStyle = '#8b683b'; ctx.fillRect(6, 31, 36, 4); ctx.fillRect(7, 35, 5, 6); ctx.fillRect(36, 35, 5, 6);
  } else if (shape === 'chest') {
    ctx.fillStyle = '#4a3114'; ctx.fillRect(8, 11, 32, 28);
    ctx.fillStyle = '#a36d2d'; ctx.fillRect(10, 13, 28, 9); ctx.fillRect(10, 24, 28, 13);
    ctx.fillStyle = '#3d2810'; ctx.fillRect(10, 22, 28, 2);
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(21, 20, 6, 7);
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
  } else {
    const topC = getCanvasForPattern(def.topPattern);
    const leftC = getCanvasForPattern(def.frontPattern ?? def.sidePattern);
    const rightC = getCanvasForPattern(def.sidePattern);
    ctx.save(); ctx.transform(1.125, 0.5625, -1.125, 0.5625, 24, 5); ctx.drawImage(topC, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
    ctx.save(); ctx.transform(1.125, 0.5625, 0, 1.25, 6, 14); ctx.drawImage(leftC, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
    ctx.save(); ctx.transform(1.125, -0.5625, 0, 1.25, 24, 23); ctx.drawImage(rightC, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 16, 16); ctx.restore();
  }

  const dataUrl = canvas.toDataURL('image/png');
  thumbCache.set(baseId, dataUrl);
  return dataUrl;
}
