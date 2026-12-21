import rawItems from './mcCreativeData.json';
import { isJavaOnlyId, toBedrockItemShortId } from './bedrockIds';

export type CreativeCategoryId =
  | 'building'
  | 'colored'
  | 'natural'
  | 'functional'
  | 'redstone'
  | 'search'
  | 'tools'
  | 'combat'
  | 'food'
  | 'ingredients'
  | 'spawn';

export interface CreativeItem {
  id: string;
  name: string;
  category: Exclude<CreativeCategoryId, 'search'>;
  iconCode: string;
  iconUrl: string;
  maxStack: number;
  tint?: string;
}

export interface CreativeTabDef {
  id: CreativeCategoryId;
  label: string;
  row: 'top' | 'bottom';
  slotIndex: number; // 0..5 for top, 0..4 for bottom
  iconUrl?: string;
  blockThumbId?: string;
}

const MC_26_4_TEX = 'https://assets.mcasset.cloud/26.4/assets/minecraft/textures/';

// Official Plains tints for grayscale alpha-masked PNGs
const ITEM_TINTS: Record<string, string> = {
  grass_block_top: '#91bd59',
  grass_block_side_overlay: '#91bd59',
  oak_leaves: '#77ab2f',
  jungle_leaves: '#77ab2f',
  acacia_leaves: '#77ab2f',
  dark_oak_leaves: '#77ab2f',
  spruce_leaves: '#619961',
  birch_leaves: '#80a755',
  mangrove_leaves: '#92c648',
  short_grass: '#77ab2f',
  tall_grass_top: '#77ab2f',
  tall_grass_bottom: '#77ab2f',
  fern: '#77ab2f',
  large_fern_top: '#77ab2f',
  large_fern_bottom: '#77ab2f',
  vine: '#77ab2f',
  sugar_cane: '#91bd59',
  lily_pad: '#208030',
  bush: '#91bd59',
  water_still: '#3f76e4',
  redstone_dust_dot: '#d91a0d',
};

export function getCreativeIconUrl(iconCode: string): string {
  if (!iconCode) return `${MC_26_4_TEX}block/stone.png`;
  if (iconCode.startsWith('i:')) {
    return `${MC_26_4_TEX}item/${iconCode.slice(2)}.png`;
  }
  if (iconCode.startsWith('b:')) {
    return `${MC_26_4_TEX}block/${iconCode.slice(2)}.png`;
  }
  return `${MC_26_4_TEX}item/${iconCode}.png`;
}

export function getCreativeIconTint(iconCode: string): string | undefined {
  const name = iconCode.startsWith('i:') || iconCode.startsWith('b:') ? iconCode.slice(2) : iconCode;
  return ITEM_TINTS[name];
}

export const CREATIVE_TABS: CreativeTabDef[] = [
  {
    id: 'building',
    label: 'Building Blocks',
    row: 'top',
    slotIndex: 0,
    blockThumbId: 'minecraft:brick_block',
  },
  {
    id: 'colored',
    label: 'Colored Blocks',
    row: 'top',
    slotIndex: 1,
    blockThumbId: 'minecraft:cyan_wool',
  },
  {
    id: 'natural',
    label: 'Natural Blocks',
    row: 'top',
    slotIndex: 2,
    blockThumbId: 'minecraft:grass_block',
  },
  {
    id: 'functional',
    label: 'Functional Blocks',
    row: 'top',
    slotIndex: 3,
    blockThumbId: 'minecraft:crafting_table',
  },
  {
    id: 'redstone',
    label: 'Redstone Blocks',
    row: 'top',
    slotIndex: 4,
    iconUrl: `${MC_26_4_TEX}item/redstone.png`,
  },
  {
    id: 'search',
    label: 'Search Items',
    row: 'top',
    slotIndex: 5,
    iconUrl: `${MC_26_4_TEX}item/compass_16.png`,
  },
  {
    id: 'tools',
    label: 'Tools & Utilities',
    row: 'bottom',
    slotIndex: 0,
    iconUrl: `${MC_26_4_TEX}item/diamond_pickaxe.png`,
  },
  {
    id: 'combat',
    label: 'Combat',
    row: 'bottom',
    slotIndex: 1,
    iconUrl: `${MC_26_4_TEX}item/iron_sword.png`,
  },
  {
    id: 'food',
    label: 'Food & Drinks',
    row: 'bottom',
    slotIndex: 2,
    iconUrl: `${MC_26_4_TEX}item/golden_apple.png`,
  },
  {
    id: 'ingredients',
    label: 'Ingredients',
    row: 'bottom',
    slotIndex: 3,
    iconUrl: `${MC_26_4_TEX}item/iron_ingot.png`,
  },
  {
    id: 'spawn',
    label: 'Spawn Eggs',
    row: 'bottom',
    slotIndex: 4,
    iconUrl: `${MC_26_4_TEX}item/pig_spawn_egg.png`,
  },
];

type RawTuple = [string, string, Exclude<CreativeCategoryId, 'search'>, string, number];

export const CREATIVE_ITEMS: CreativeItem[] = (rawItems as RawTuple[])
  .filter(([id]) => !isJavaOnlyId(id))
  .map(([id, name, category, iconCode, maxStack]) => ({
    id,
    name,
    category,
    iconCode,
    iconUrl: getCreativeIconUrl(iconCode),
    maxStack: maxStack || 64,
    tint: getCreativeIconTint(iconCode),
  }));

export const CREATIVE_ITEM_MAP = new Map<string, CreativeItem>(
  CREATIVE_ITEMS.map((item) => [item.id, item]),
);

export const CREATIVE_ITEMS_BY_CATEGORY: Record<Exclude<CreativeCategoryId, 'search'>, CreativeItem[]> = {
  building: [],
  colored: [],
  natural: [],
  functional: [],
  redstone: [],
  tools: [],
  combat: [],
  food: [],
  ingredients: [],
  spawn: [],
};

for (const item of CREATIVE_ITEMS) {
  CREATIVE_ITEMS_BY_CATEGORY[item.category].push(item);
}

export function getCreativeItemById(rawId: string): CreativeItem | undefined {
  const shortId = rawId.replace(/^minecraft:/, '');
  return CREATIVE_ITEM_MAP.get(shortId) ?? CREATIVE_ITEM_MAP.get(toBedrockItemShortId(shortId));
}
