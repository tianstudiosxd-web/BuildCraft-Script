import { CREATIVE_ITEMS, getCreativeItemById } from './mcCreativeCatalog';
import type { ChestSlotItem } from './projects';

export interface LootEntry {
  id: string;
  min: number;
  max: number;
  weight: number;
  repeatable?: boolean;
}

export const FOOD_POOL: LootEntry[] = [
  { id: 'bread', min: 1, max: 5, weight: 10, repeatable: true },
  { id: 'apple', min: 1, max: 4, weight: 8 },
  { id: 'cooked_beef', min: 1, max: 4, weight: 7 },
  { id: 'cooked_porkchop', min: 1, max: 4, weight: 6 },
  { id: 'cooked_chicken', min: 1, max: 4, weight: 6 },
  { id: 'cooked_mutton', min: 1, max: 4, weight: 5 },
  { id: 'cooked_cod', min: 1, max: 3, weight: 4 },
  { id: 'cooked_salmon', min: 1, max: 3, weight: 4 },
  { id: 'carrot', min: 2, max: 6, weight: 6 },
  { id: 'potato', min: 2, max: 6, weight: 6 },
  { id: 'baked_potato', min: 1, max: 4, weight: 5 },
  { id: 'beetroot', min: 1, max: 5, weight: 4 },
  { id: 'beetroot_soup', min: 1, max: 1, weight: 4 },
  { id: 'mushroom_stew', min: 1, max: 1, weight: 4 },
  { id: 'cookie', min: 2, max: 6, weight: 4 },
  { id: 'pumpkin_pie', min: 1, max: 2, weight: 4 },
  { id: 'sweet_berries', min: 2, max: 6, weight: 4 },
  { id: 'honey_bottle', min: 1, max: 2, weight: 3 },
  { id: 'wheat', min: 2, max: 7, weight: 6 },
  { id: 'golden_apple', min: 1, max: 1, weight: 1.5 },
];

export const GEAR_POOL: LootEntry[] = [
  { id: 'wooden_sword', min: 1, max: 1, weight: 4 },
  { id: 'stone_sword', min: 1, max: 1, weight: 6 },
  { id: 'iron_sword', min: 1, max: 1, weight: 5 },
  { id: 'stone_axe', min: 1, max: 1, weight: 4 },
  { id: 'iron_axe', min: 1, max: 1, weight: 4 },
  { id: 'stone_pickaxe', min: 1, max: 1, weight: 4 },
  { id: 'iron_pickaxe', min: 1, max: 1, weight: 4 },
  { id: 'bow', min: 1, max: 1, weight: 5 },
  { id: 'crossbow', min: 1, max: 1, weight: 3 },
  { id: 'arrow', min: 3, max: 12, weight: 8, repeatable: true },
  { id: 'shield', min: 1, max: 1, weight: 5 },
  { id: 'flint_and_steel', min: 1, max: 1, weight: 3 },
  { id: 'fishing_rod', min: 1, max: 1, weight: 3 },
  { id: 'shears', min: 1, max: 1, weight: 3 },
  { id: 'leather_helmet', min: 1, max: 1, weight: 4 },
  { id: 'leather_chestplate', min: 1, max: 1, weight: 4 },
  { id: 'leather_leggings', min: 1, max: 1, weight: 3 },
  { id: 'leather_boots', min: 1, max: 1, weight: 4 },
  { id: 'chainmail_helmet', min: 1, max: 1, weight: 3 },
  { id: 'chainmail_chestplate', min: 1, max: 1, weight: 2.5 },
  { id: 'chainmail_leggings', min: 1, max: 1, weight: 2.5 },
  { id: 'chainmail_boots', min: 1, max: 1, weight: 3 },
  { id: 'iron_helmet', min: 1, max: 1, weight: 2.5 },
  { id: 'iron_chestplate', min: 1, max: 1, weight: 2 },
  { id: 'iron_leggings', min: 1, max: 1, weight: 2 },
  { id: 'iron_boots', min: 1, max: 1, weight: 2.5 },
  { id: 'leather_horse_armor', min: 1, max: 1, weight: 2 },
  { id: 'iron_horse_armor', min: 1, max: 1, weight: 1.5 },
];

export const ORE_MATERIAL_POOL: LootEntry[] = [
  { id: 'iron_ingot', min: 1, max: 5, weight: 9, repeatable: true },
  { id: 'gold_ingot', min: 1, max: 4, weight: 6 },
  { id: 'copper_ingot', min: 2, max: 6, weight: 6 },
  { id: 'raw_iron', min: 1, max: 4, weight: 6 },
  { id: 'raw_gold', min: 1, max: 3, weight: 4 },
  { id: 'raw_copper', min: 2, max: 5, weight: 5 },
  { id: 'iron_nugget', min: 2, max: 9, weight: 7 },
  { id: 'gold_nugget', min: 2, max: 8, weight: 7 },
  { id: 'coal', min: 2, max: 8, weight: 9, repeatable: true },
  { id: 'charcoal', min: 2, max: 6, weight: 5 },
  { id: 'emerald', min: 1, max: 3, weight: 4 },
  { id: 'lapis_lazuli', min: 1, max: 5, weight: 3 },
  { id: 'iron_ore', min: 1, max: 3, weight: 3 },
  { id: 'gold_ore', min: 1, max: 2, weight: 2 },
  { id: 'copper_ore', min: 1, max: 3, weight: 2.5 },
  { id: 'coal_ore', min: 1, max: 3, weight: 3 },
  { id: 'flint', min: 1, max: 4, weight: 5 },
  { id: 'leather', min: 1, max: 4, weight: 6 },
  { id: 'string', min: 1, max: 5, weight: 6 },
  { id: 'feather', min: 1, max: 5, weight: 5 },
  { id: 'stick', min: 2, max: 7, weight: 6 },
  { id: 'bone', min: 1, max: 4, weight: 6 },
  { id: 'gunpowder', min: 1, max: 3, weight: 3 },
  { id: 'paper', min: 1, max: 5, weight: 6 },
  { id: 'oak_planks', min: 2, max: 8, weight: 5 },
  { id: 'spruce_planks', min: 2, max: 8, weight: 5 },
  { id: 'cobblestone', min: 3, max: 10, weight: 4 },
  { id: 'mossy_cobblestone', min: 2, max: 6, weight: 4 },
  { id: 'hay_block', min: 1, max: 3, weight: 3 },
];

export const DECOR_POOL: LootEntry[] = [
  { id: 'web', min: 1, max: 3, weight: 10, repeatable: true },
  { id: 'torch', min: 2, max: 6, weight: 8 },
  { id: 'lantern', min: 1, max: 2, weight: 6 },
  { id: 'candle', min: 1, max: 4, weight: 6 },
  { id: 'chain', min: 1, max: 4, weight: 5 },
  { id: 'iron_bars', min: 1, max: 4, weight: 4 },
  { id: 'book', min: 1, max: 3, weight: 7 },
  { id: 'writable_book', min: 1, max: 1, weight: 3 },
  { id: 'glass_bottle', min: 1, max: 3, weight: 6 },
  { id: 'bucket', min: 1, max: 1, weight: 4 },
  { id: 'bowl', min: 1, max: 3, weight: 5 },
  { id: 'compass', min: 1, max: 1, weight: 3.5 },
  { id: 'clock', min: 1, max: 1, weight: 3 },
  { id: 'map', min: 1, max: 2, weight: 4 },
  { id: 'spyglass', min: 1, max: 1, weight: 2 },
  { id: 'bundle', min: 1, max: 1, weight: 3 },
  { id: 'flower_pot', min: 1, max: 2, weight: 4 },
  { id: 'oak_sapling', min: 1, max: 3, weight: 4 },
  { id: 'spruce_sapling', min: 1, max: 3, weight: 3.5 },
  { id: 'bell', min: 1, max: 1, weight: 1.5 },
  { id: 'barrel', min: 1, max: 2, weight: 3.5 },
  { id: 'item_frame', min: 1, max: 2, weight: 3.5 },
  { id: 'painting', min: 1, max: 1, weight: 3 },
  { id: 'name_tag', min: 1, max: 1, weight: 2.5 },
  { id: 'lead', min: 1, max: 2, weight: 3 },
  { id: 'saddle', min: 1, max: 1, weight: 2.5 },
  { id: 'rotten_flesh', min: 1, max: 4, weight: 4 },
  { id: 'spider_eye', min: 1, max: 2, weight: 3 },
  { id: 'bone_meal', min: 1, max: 4, weight: 4 },
  { id: 'experience_bottle', min: 1, max: 2, weight: 2 },
];

export const MEDIEVAL_ENCHANT_IDS = new Set([
  'sharpness',
  'smite',
  'unbreaking',
  'protection',
  'fire_protection',
  'projectile_protection',
  'power',
  'punch',
  'knockback',
  'fire_aspect',
  'looting',
  'efficiency',
  'fortune',
  'feather_falling',
  'mending',
  'thorns',
]);

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pickWeighted(
  pool: LootEntry[],
  usedCounts: Map<string, number>,
): LootEntry | null {
  const candidates = pool.filter((entry) => {
    const used = usedCounts.get(entry.id) ?? 0;
    return entry.repeatable ? used < 2 : used < 1;
  });
  if (candidates.length === 0) return null;
  const totalWeight = candidates.reduce((sum, e) => sum + e.weight, 0);
  let r = Math.random() * totalWeight;
  for (const entry of candidates) {
    r -= entry.weight;
    if (r <= 0) return entry;
  }
  return candidates[candidates.length - 1];
}

function buildSlotItem(entry: LootEntry): ChestSlotItem | null {
  const meta = getCreativeItemById(entry.id);
  if (!meta) return null;
  const maxStack = meta.maxStack || 64;
  const count = Math.max(1, Math.min(maxStack, randInt(entry.min, entry.max)));
  return {
    id: meta.itemId ?? meta.id,
    name: meta.name,
    icon: meta.iconUrl,
    count,
  };
}

function pickMedievalEnchantedBook(): ChestSlotItem | null {
  const books = CREATIVE_ITEMS.filter(
    (it) =>
      it.itemId === 'enchanted_book' &&
      it.enchantments?.length &&
      it.enchantments.every(
        (en) => MEDIEVAL_ENCHANT_IDS.has(en.id) && en.level <= 3,
      ),
  );
  if (books.length === 0) return null;
  const chosen = books[Math.floor(Math.random() * books.length)];
  return {
    id: 'enchanted_book',
    name: chosen.name,
    icon: chosen.iconUrl,
    count: 1,
    enchantments: chosen.enchantments?.map((e) => ({ ...e })),
  };
}

/**
 * Generates a unique, sparse medieval-themed loot array scattered across random slots.
 * Single chests get 6-11 filled slots; large chests get 11-20 filled slots (never packed).
 */
export function generateMedievalLoot(slotCount: 27 | 54): (ChestSlotItem | null)[] {
  const slots = new Array<ChestSlotItem | null>(slotCount).fill(null);
  const usedCounts = new Map<string, number>();
  const picked: ChestSlotItem[] = [];

  const isLarge = slotCount === 54;
  const foodCount = isLarge ? randInt(3, 5) : randInt(2, 3);
  const gearCount = isLarge ? randInt(2, 4) : randInt(1, 2);
  const oreCount = isLarge ? randInt(3, 6) : randInt(2, 3);
  const decorCount = isLarge ? randInt(3, 5) : randInt(1, 3);

  const fillFrom = (pool: LootEntry[], count: number) => {
    for (let i = 0; i < count; i++) {
      const entry = pickWeighted(pool, usedCounts);
      if (!entry) break;
      const item = buildSlotItem(entry);
      if (!item) continue;
      usedCounts.set(entry.id, (usedCounts.get(entry.id) ?? 0) + 1);
      picked.push(item);
    }
  };

  fillFrom(FOOD_POOL, foodCount);
  fillFrom(GEAR_POOL, gearCount);
  fillFrom(ORE_MATERIAL_POOL, oreCount);
  fillFrom(DECOR_POOL, decorCount);

  // Small chance for one fitting medieval enchanted book (kept sparse)
  if (Math.random() < (isLarge ? 0.55 : 0.32)) {
    const book = pickMedievalEnchantedBook();
    if (book) picked.push(book);
  }

  // Cap density so chests always feel open and naturally scavenged, never overcrowded
  const maxFilled = isLarge ? 20 : 11;
  if (picked.length > maxFilled) {
    picked.length = maxFilled;
  }

  // Fisher-Yates shuffle slot indices so every chest has a completely different layout
  const indices = Array.from({ length: slotCount }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }

  for (let i = 0; i < picked.length; i++) {
    slots[indices[i]] = picked[i];
  }

  return slots;
}
