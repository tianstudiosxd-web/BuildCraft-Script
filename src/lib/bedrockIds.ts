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

export interface PottedPlantEntry {
  pottedShortId: string;
  plantShortId: string;
  bedrockPlantId: string;
  displayName: string;
  accentColor: string;
}

/**
 * Complete catalog of blocks that can be placed inside a Minecraft flower pot,
 * including cactus, bamboo, saplings, flowers, mushrooms, fern, dead bush,
 * fungi, roots, azaleas, and eyeblossoms.
 */
export const POTTED_PLANT_ENTRIES: PottedPlantEntry[] = [
  { pottedShortId: 'potted_cactus', plantShortId: 'cactus', bedrockPlantId: 'cactus', displayName: 'Cactus', accentColor: '#537b2c' },
  { pottedShortId: 'potted_bamboo', plantShortId: 'bamboo', bedrockPlantId: 'bamboo', displayName: 'Bamboo', accentColor: '#76ab41' },
  { pottedShortId: 'potted_oak_sapling', plantShortId: 'oak_sapling', bedrockPlantId: 'oak_sapling', displayName: 'Oak Sapling', accentColor: '#4e8a29' },
  { pottedShortId: 'potted_spruce_sapling', plantShortId: 'spruce_sapling', bedrockPlantId: 'spruce_sapling', displayName: 'Spruce Sapling', accentColor: '#3b6138' },
  { pottedShortId: 'potted_birch_sapling', plantShortId: 'birch_sapling', bedrockPlantId: 'birch_sapling', displayName: 'Birch Sapling', accentColor: '#6b9444' },
  { pottedShortId: 'potted_jungle_sapling', plantShortId: 'jungle_sapling', bedrockPlantId: 'jungle_sapling', displayName: 'Jungle Sapling', accentColor: '#3c7a1f' },
  { pottedShortId: 'potted_acacia_sapling', plantShortId: 'acacia_sapling', bedrockPlantId: 'acacia_sapling', displayName: 'Acacia Sapling', accentColor: '#5c8f2e' },
  { pottedShortId: 'potted_dark_oak_sapling', plantShortId: 'dark_oak_sapling', bedrockPlantId: 'dark_oak_sapling', displayName: 'Dark Oak Sapling', accentColor: '#3b6e20' },
  { pottedShortId: 'potted_mangrove_propagule', plantShortId: 'mangrove_propagule', bedrockPlantId: 'mangrove_propagule', displayName: 'Mangrove Propagule', accentColor: '#5e822e' },
  { pottedShortId: 'potted_cherry_sapling', plantShortId: 'cherry_sapling', bedrockPlantId: 'cherry_sapling', displayName: 'Cherry Sapling', accentColor: '#f2adc6' },
  { pottedShortId: 'potted_pale_oak_sapling', plantShortId: 'pale_oak_sapling', bedrockPlantId: 'pale_oak_sapling', displayName: 'Pale Oak Sapling', accentColor: '#737a6f' },
  { pottedShortId: 'potted_poplar_sapling', plantShortId: 'poplar_sapling', bedrockPlantId: 'poplar_sapling', displayName: 'Poplar Sapling', accentColor: '#d48a2e' },
  { pottedShortId: 'potted_dandelion', plantShortId: 'dandelion', bedrockPlantId: 'dandelion', displayName: 'Dandelion', accentColor: '#f7da33' },
  { pottedShortId: 'potted_poppy', plantShortId: 'poppy', bedrockPlantId: 'poppy', displayName: 'Poppy', accentColor: '#e32b2b' },
  { pottedShortId: 'potted_blue_orchid', plantShortId: 'blue_orchid', bedrockPlantId: 'blue_orchid', displayName: 'Blue Orchid', accentColor: '#2bb8e3' },
  { pottedShortId: 'potted_allium', plantShortId: 'allium', bedrockPlantId: 'allium', displayName: 'Allium', accentColor: '#b86be3' },
  { pottedShortId: 'potted_azure_bluet', plantShortId: 'azure_bluet', bedrockPlantId: 'azure_bluet', displayName: 'Azure Bluet', accentColor: '#e8eef2' },
  { pottedShortId: 'potted_red_tulip', plantShortId: 'red_tulip', bedrockPlantId: 'red_tulip', displayName: 'Red Tulip', accentColor: '#cf2b2b' },
  { pottedShortId: 'potted_orange_tulip', plantShortId: 'orange_tulip', bedrockPlantId: 'orange_tulip', displayName: 'Orange Tulip', accentColor: '#e87e24' },
  { pottedShortId: 'potted_white_tulip', plantShortId: 'white_tulip', bedrockPlantId: 'white_tulip', displayName: 'White Tulip', accentColor: '#e8ecee' },
  { pottedShortId: 'potted_pink_tulip', plantShortId: 'pink_tulip', bedrockPlantId: 'pink_tulip', displayName: 'Pink Tulip', accentColor: '#eb8fb5' },
  { pottedShortId: 'potted_oxeye_daisy', plantShortId: 'oxeye_daisy', bedrockPlantId: 'oxeye_daisy', displayName: 'Oxeye Daisy', accentColor: '#f0f4f5' },
  { pottedShortId: 'potted_cornflower', plantShortId: 'cornflower', bedrockPlantId: 'cornflower', displayName: 'Cornflower', accentColor: '#3f6fe3' },
  { pottedShortId: 'potted_lily_of_the_valley', plantShortId: 'lily_of_the_valley', bedrockPlantId: 'lily_of_the_valley', displayName: 'Lily of the Valley', accentColor: '#f2f5f7' },
  { pottedShortId: 'potted_wither_rose', plantShortId: 'wither_rose', bedrockPlantId: 'wither_rose', displayName: 'Wither Rose', accentColor: '#292929' },
  { pottedShortId: 'potted_torchflower', plantShortId: 'torchflower', bedrockPlantId: 'torchflower', displayName: 'Torchflower', accentColor: '#f5761a' },
  { pottedShortId: 'potted_open_eyeblossom', plantShortId: 'open_eyeblossom', bedrockPlantId: 'open_eyeblossom', displayName: 'Open Eyeblossom', accentColor: '#e87e24' },
  { pottedShortId: 'potted_closed_eyeblossom', plantShortId: 'closed_eyeblossom', bedrockPlantId: 'closed_eyeblossom', displayName: 'Closed Eyeblossom', accentColor: '#6e6a63' },
  { pottedShortId: 'potted_red_mushroom', plantShortId: 'red_mushroom', bedrockPlantId: 'red_mushroom', displayName: 'Red Mushroom', accentColor: '#d92b2b' },
  { pottedShortId: 'potted_brown_mushroom', plantShortId: 'brown_mushroom', bedrockPlantId: 'brown_mushroom', displayName: 'Brown Mushroom', accentColor: '#8f6c4e' },
  { pottedShortId: 'potted_fern', plantShortId: 'fern', bedrockPlantId: 'fern', displayName: 'Fern', accentColor: '#529132' },
  { pottedShortId: 'potted_dead_bush', plantShortId: 'deadbush', bedrockPlantId: 'deadbush', displayName: 'Dead Bush', accentColor: '#8c6b43' },
  { pottedShortId: 'potted_crimson_fungus', plantShortId: 'crimson_fungus', bedrockPlantId: 'crimson_fungus', displayName: 'Crimson Fungus', accentColor: '#a3262e' },
  { pottedShortId: 'potted_warped_fungus', plantShortId: 'warped_fungus', bedrockPlantId: 'warped_fungus', displayName: 'Warped Fungus', accentColor: '#169c92' },
  { pottedShortId: 'potted_crimson_roots', plantShortId: 'crimson_roots', bedrockPlantId: 'crimson_roots', displayName: 'Crimson Roots', accentColor: '#a82a34' },
  { pottedShortId: 'potted_warped_roots', plantShortId: 'warped_roots', bedrockPlantId: 'warped_roots', displayName: 'Warped Roots', accentColor: '#26a399' },
  { pottedShortId: 'potted_azalea_bush', plantShortId: 'azalea', bedrockPlantId: 'azalea', displayName: 'Azalea', accentColor: '#597a33' },
  { pottedShortId: 'potted_flowering_azalea_bush', plantShortId: 'flowering_azalea', bedrockPlantId: 'flowering_azalea', displayName: 'Flowering Azalea', accentColor: '#b366a8' },
];

const PLANT_SHORT_TO_POTTED_ENTRY = new Map<string, PottedPlantEntry>();
const POTTED_SHORT_TO_ENTRY = new Map<string, PottedPlantEntry>();
for (const entry of POTTED_PLANT_ENTRIES) {
  PLANT_SHORT_TO_POTTED_ENTRY.set(entry.plantShortId, entry);
  PLANT_SHORT_TO_POTTED_ENTRY.set(entry.bedrockPlantId, entry);
  POTTED_SHORT_TO_ENTRY.set(entry.pottedShortId, entry);
}
// Extra Bedrock/Java aliases
const deadBushEntry = POTTED_SHORT_TO_ENTRY.get('potted_dead_bush');
if (deadBushEntry) PLANT_SHORT_TO_POTTED_ENTRY.set('dead_bush', deadBushEntry);
const bambooEntry = POTTED_SHORT_TO_ENTRY.get('potted_bamboo');
if (bambooEntry) PLANT_SHORT_TO_POTTED_ENTRY.set('bamboo_sapling', bambooEntry);
const azaleaEntry = POTTED_SHORT_TO_ENTRY.get('potted_azalea_bush');
if (azaleaEntry) PLANT_SHORT_TO_POTTED_ENTRY.set('azalea_bush', azaleaEntry);
const floweringAzaleaEntry = POTTED_SHORT_TO_ENTRY.get('potted_flowering_azalea_bush');
if (floweringAzaleaEntry) PLANT_SHORT_TO_POTTED_ENTRY.set('flowering_azalea_bush', floweringAzaleaEntry);
const extraPlantAliases: Array<[string, string]> = [
  ['orchid', 'potted_blue_orchid'],
  ['houstonia', 'potted_azure_bluet'],
  ['tulip_red', 'potted_red_tulip'],
  ['tulip_orange', 'potted_orange_tulip'],
  ['tulip_white', 'potted_white_tulip'],
  ['tulip_pink', 'potted_pink_tulip'],
  ['oxeye', 'potted_oxeye_daisy'],
  ['eyeblossom', 'potted_open_eyeblossom'],
  ['rose', 'potted_poppy'],
  ['yellow_flower', 'potted_dandelion'],
];
for (const [alias, pottedKey] of extraPlantAliases) {
  const e = POTTED_SHORT_TO_ENTRY.get(pottedKey);
  if (e) PLANT_SHORT_TO_POTTED_ENTRY.set(alias, e);
}

function getShortBaseId(rawId: string): string {
  const bracketIdx = rawId.indexOf('[');
  const base = bracketIdx === -1 ? rawId : rawId.slice(0, bracketIdx);
  return base.replace(/^minecraft:/, '');
}

export function isEmptyFlowerPotBlockId(rawId: string): boolean {
  return getShortBaseId(rawId) === 'flower_pot';
}

export function isFlowerPotBlockId(rawId: string): boolean {
  const shortId = getShortBaseId(rawId);
  return shortId === 'flower_pot' || POTTED_SHORT_TO_ENTRY.has(shortId);
}

export function getPottedBlockIdForPlant(rawId: string): string | null {
  const shortId = getShortBaseId(rawId);
  const entry = PLANT_SHORT_TO_POTTED_ENTRY.get(shortId);
  return entry ? `minecraft:${entry.pottedShortId}` : null;
}

export function getPottedPlantEntry(rawId: string): PottedPlantEntry | null {
  const shortId = getShortBaseId(rawId);
  return POTTED_SHORT_TO_ENTRY.get(shortId) ?? PLANT_SHORT_TO_POTTED_ENTRY.get(shortId) ?? null;
}

export function getPlantBlockIdFromPotted(rawId: string): string | null {
  const shortId = getShortBaseId(rawId);
  const entry = POTTED_SHORT_TO_ENTRY.get(shortId);
  return entry ? `minecraft:${entry.bedrockPlantId}` : null;
}

export function is3DPottedBlockShortId(shortId: string): boolean {
  return (
    shortId === 'potted_cactus' ||
    shortId === 'potted_bamboo' ||
    shortId === 'potted_azalea_bush' ||
    shortId === 'potted_flowering_azalea_bush'
  );
}

