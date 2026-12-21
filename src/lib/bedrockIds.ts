// Single source of truth for Minecraft Bedrock Edition block & item identifiers.
// Used across the Builder palette, Creative chest inventory, Script API export,
// and .mcstructure NBT generator so every displayed & exported ID targets Bedrock Edition.

/**
 * Items and blocks exclusive to Minecraft: Java Edition (or technical Java-only blocks)
 * that do not exist in Minecraft: Bedrock Edition and must be excluded.
 */
export const JAVA_ONLY_IDS = new Set<string>([
  'debug_stick',
  'furnace_minecart',
  'knowledge_book',
  'petrified_oak_slab',
  'spectral_arrow',
  'test_block',
  'test_instance_block',
  'tipped_arrow',
]);

/**
 * Maps Java Edition (or legacy/alias) block short IDs to their canonical
 * Minecraft: Bedrock Edition block short IDs (verified against Mojang/bedrock-samples).
 */
export const JAVA_TO_BEDROCK_BLOCK_ID: Record<string, string> = {
  bricks: 'brick_block',
  nether_bricks: 'nether_brick',
  red_nether_bricks: 'red_nether_brick',
  end_stone_bricks: 'end_bricks',
  end_stone_brick_stairs: 'end_brick_stairs',
  prismarine_brick_stairs: 'prismarine_bricks_stairs',
  terracotta: 'hardened_clay',
  dirt_path: 'grass_path',
  oak_door: 'wooden_door',
  oak_button: 'wooden_button',
  oak_pressure_plate: 'wooden_pressure_plate',
  oak_trapdoor: 'trapdoor',
  cobweb: 'web',
  sugar_cane: 'reeds',
  lily_pad: 'waterlily',
  dead_bush: 'deadbush',
  melon: 'melon_block',
  powered_rail: 'golden_rail',
  note_block: 'noteblock',
  jack_o_lantern: 'lit_pumpkin',
  magma_block: 'magma',
  spawner: 'mob_spawner',
  light: 'light_block',
  stonecutter: 'stonecutter_block',
  tripwire: 'trip_wire',
  snow_block: 'snow',
  chain: 'iron_chain',
  light_gray_glazed_terracotta: 'silver_glazed_terracotta',
  // Legacy reversed shelf naming -> official Bedrock <wood>_shelf naming
  shelf_oak: 'oak_shelf',
  shelf_spruce: 'spruce_shelf',
  shelf_birch: 'birch_shelf',
  shelf_jungle: 'jungle_shelf',
  shelf_acacia: 'acacia_shelf',
  shelf_dark_oak: 'dark_oak_shelf',
  shelf_mangrove: 'mangrove_shelf',
  shelf_cherry: 'cherry_shelf',
  shelf_bamboo: 'bamboo_shelf',
  shelf_crimson: 'crimson_shelf',
  shelf_warped: 'warped_shelf',
  shelf_pale_oak: 'pale_oak_shelf',
  shelf_poplar: 'poplar_shelf',
};

/**
 * Converts a full or short block ID (with optional `[state=...]` suffix)
 * into its canonical Minecraft: Bedrock Edition block ID.
 */
export function toBedrockBlockId(rawSpec: string): string {
  const bracketIdx = rawSpec.indexOf('[');
  const base = bracketIdx === -1 ? rawSpec : rawSpec.slice(0, bracketIdx);
  const suffix = bracketIdx === -1 ? '' : rawSpec.slice(bracketIdx);
  const hasNs = base.startsWith('minecraft:');
  const shortId = hasNs ? base.slice('minecraft:'.length) : base;
  const mapped = JAVA_TO_BEDROCK_BLOCK_ID[shortId] ?? shortId;
  return `${hasNs ? 'minecraft:' : ''}${mapped}${suffix}`;
}

/**
 * Converts a short Creative catalog item ID (and its category) to its canonical
 * Minecraft: Bedrock Edition item/block short identifier.
 */
export function toBedrockItemShortId(shortId: string, category?: string): string {
  // Distinguish Nether Brick ingot item vs Nether Bricks building block
  if (shortId === 'nether_brick' && category === 'ingredients') {
    return 'netherbrick';
  }
  // In Java's creative dump, `snow` is the thin layer and `snow_block` is the full block.
  // In Bedrock Edition, `snow_layer` is the thin layer and `snow` is the full block.
  if (shortId === 'snow') {
    return 'snow_layer';
  }
  if (shortId === 'snow_block') {
    return 'snow';
  }
  return JAVA_TO_BEDROCK_BLOCK_ID[shortId] ?? shortId;
}

/**
 * Maps certain Bedrock inventory item IDs to their placed block ID in BLOCK_MAP
 * so the Creative tab can reuse the Builder's exact 3D block render.
 */
export const ITEM_TO_BUILDER_BLOCK_ID: Record<string, string> = {
  repeater: 'unpowered_repeater',
  comparator: 'unpowered_comparator',
  redstone: 'redstone_wire',
  string: 'trip_wire',
  oak_door: 'wooden_door',
  oak_button: 'wooden_button',
  oak_pressure_plate: 'wooden_pressure_plate',
  oak_trapdoor: 'trapdoor',
  bricks: 'brick_block',
  nether_bricks: 'nether_brick',
  red_nether_bricks: 'red_nether_brick',
  end_stone_bricks: 'end_bricks',
  end_stone_brick_stairs: 'end_brick_stairs',
  prismarine_brick_stairs: 'prismarine_bricks_stairs',
  terracotta: 'hardened_clay',
  dirt_path: 'grass_path',
  dead_bush: 'deadbush',
  sugar_cane: 'reeds',
  lily_pad: 'waterlily',
  cobweb: 'web',
  melon: 'melon_block',
  powered_rail: 'golden_rail',
  note_block: 'noteblock',
  jack_o_lantern: 'lit_pumpkin',
  magma_block: 'magma',
  spawner: 'mob_spawner',
  stonecutter: 'stonecutter_block',
  tripwire: 'trip_wire',
  snow_block: 'snow',
  chain: 'iron_chain',
  light_gray_glazed_terracotta: 'silver_glazed_terracotta',
  waxed_lightning_rod: 'lightning_rod',
  waxed_copper_chest: 'copper_chest',
  waxed_copper_golem_statue: 'copper_golem_statue',
};

export function resolveBuilderBlockShortId(bedrockShortId: string): string {
  return ITEM_TO_BUILDER_BLOCK_ID[bedrockShortId] ?? bedrockShortId;
}

export function isJavaOnlyId(shortId: string): boolean {
  const clean = shortId.replace(/^minecraft:/, '');
  return JAVA_ONLY_IDS.has(clean);
}
