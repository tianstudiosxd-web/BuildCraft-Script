export interface ItemEnchantment {
  /** Official Minecraft Bedrock Edition enchantment ID (e.g. "sharpness", "binding", "lunge"). */
  id: string;
  level: number;
}

export type EnchantmentCategory =
  | 'armor'
  | 'melee'
  | 'tools'
  | 'bow'
  | 'crossbow'
  | 'trident'
  | 'fishing'
  | 'mace'
  | 'spear'
  | 'universal';

export interface EnchantmentDef {
  id: string;
  name: string;
  /** Short slot tag shown on enchanted book icons (e.g. "PR", "SH", "WB"). */
  shortCode: string;
  maxLevel: number;
  category: EnchantmentCategory;
  isCurse?: boolean;
  isTreasure?: boolean;
}

/**
 * Complete list of official Minecraft Bedrock Edition enchantments,
 * including Tricky Trials (1.21 Mace: Density, Breach, Wind Burst)
 * and Mounts of Mayhem (1.21.130 Spear: Lunge).
 *
 * Uses official Bedrock Script API / EnchantmentTypes IDs
 * (e.g. "binding" and "vanishing" instead of Java's "binding_curse" / "vanishing_curse").
 */
export const BEDROCK_ENCHANTMENTS: EnchantmentDef[] = [
  // Armor (12)
  { id: 'protection', name: 'Protection', shortCode: 'PR', maxLevel: 4, category: 'armor' },
  { id: 'fire_protection', name: 'Fire Protection', shortCode: 'FP', maxLevel: 4, category: 'armor' },
  { id: 'feather_falling', name: 'Feather Falling', shortCode: 'FF', maxLevel: 4, category: 'armor' },
  { id: 'blast_protection', name: 'Blast Protection', shortCode: 'BP', maxLevel: 4, category: 'armor' },
  { id: 'projectile_protection', name: 'Projectile Protection', shortCode: 'PP', maxLevel: 4, category: 'armor' },
  { id: 'thorns', name: 'Thorns', shortCode: 'TH', maxLevel: 3, category: 'armor' },
  { id: 'respiration', name: 'Respiration', shortCode: 'RS', maxLevel: 3, category: 'armor' },
  { id: 'aqua_affinity', name: 'Aqua Affinity', shortCode: 'AA', maxLevel: 1, category: 'armor' },
  { id: 'depth_strider', name: 'Depth Strider', shortCode: 'DS', maxLevel: 3, category: 'armor' },
  { id: 'frost_walker', name: 'Frost Walker', shortCode: 'FW', maxLevel: 2, category: 'armor', isTreasure: true },
  { id: 'soul_speed', name: 'Soul Speed', shortCode: 'SS', maxLevel: 3, category: 'armor', isTreasure: true },
  { id: 'swift_sneak', name: 'Swift Sneak', shortCode: 'SN', maxLevel: 3, category: 'armor', isTreasure: true },

  // Melee: Swords & Axes (6)
  { id: 'sharpness', name: 'Sharpness', shortCode: 'SH', maxLevel: 5, category: 'melee' },
  { id: 'smite', name: 'Smite', shortCode: 'SM', maxLevel: 5, category: 'melee' },
  { id: 'bane_of_arthropods', name: 'Bane of Arthropods', shortCode: 'BA', maxLevel: 5, category: 'melee' },
  { id: 'knockback', name: 'Knockback', shortCode: 'KB', maxLevel: 2, category: 'melee' },
  { id: 'fire_aspect', name: 'Fire Aspect', shortCode: 'FA', maxLevel: 2, category: 'melee' },
  { id: 'looting', name: 'Looting', shortCode: 'LT', maxLevel: 3, category: 'melee' },

  // Tools (3)
  { id: 'efficiency', name: 'Efficiency', shortCode: 'EF', maxLevel: 5, category: 'tools' },
  { id: 'silk_touch', name: 'Silk Touch', shortCode: 'ST', maxLevel: 1, category: 'tools' },
  { id: 'fortune', name: 'Fortune', shortCode: 'FT', maxLevel: 3, category: 'tools' },

  // Bow (4)
  { id: 'power', name: 'Power', shortCode: 'PW', maxLevel: 5, category: 'bow' },
  { id: 'punch', name: 'Punch', shortCode: 'PN', maxLevel: 2, category: 'bow' },
  { id: 'flame', name: 'Flame', shortCode: 'FL', maxLevel: 1, category: 'bow' },
  { id: 'infinity', name: 'Infinity', shortCode: 'IN', maxLevel: 1, category: 'bow' },

  // Crossbow (3)
  { id: 'quick_charge', name: 'Quick Charge', shortCode: 'QC', maxLevel: 3, category: 'crossbow' },
  { id: 'multishot', name: 'Multishot', shortCode: 'MS', maxLevel: 1, category: 'crossbow' },
  { id: 'piercing', name: 'Piercing', shortCode: 'PC', maxLevel: 4, category: 'crossbow' },

  // Trident (4)
  { id: 'impaling', name: 'Impaling', shortCode: 'IM', maxLevel: 5, category: 'trident' },
  { id: 'loyalty', name: 'Loyalty', shortCode: 'LY', maxLevel: 3, category: 'trident' },
  { id: 'riptide', name: 'Riptide', shortCode: 'RT', maxLevel: 3, category: 'trident' },
  { id: 'channeling', name: 'Channeling', shortCode: 'CH', maxLevel: 1, category: 'trident' },

  // Fishing Rod (2)
  { id: 'luck_of_the_sea', name: 'Luck of the Sea', shortCode: 'LS', maxLevel: 3, category: 'fishing' },
  { id: 'lure', name: 'Lure', shortCode: 'LR', maxLevel: 3, category: 'fishing' },

  // Mace — 1.21 Tricky Trials (3)
  { id: 'density', name: 'Density', shortCode: 'DN', maxLevel: 5, category: 'mace' },
  { id: 'breach', name: 'Breach', shortCode: 'BR', maxLevel: 4, category: 'mace' },
  { id: 'wind_burst', name: 'Wind Burst', shortCode: 'WB', maxLevel: 3, category: 'mace', isTreasure: true },

  // Spear — 1.21.130 Mounts of Mayhem (1)
  { id: 'lunge', name: 'Lunge', shortCode: 'LG', maxLevel: 3, category: 'spear' },

  // Universal & Curses (4)
  { id: 'unbreaking', name: 'Unbreaking', shortCode: 'UN', maxLevel: 3, category: 'universal' },
  { id: 'mending', name: 'Mending', shortCode: 'MN', maxLevel: 1, category: 'universal', isTreasure: true },
  { id: 'binding', name: 'Curse of Binding', shortCode: 'CB', maxLevel: 1, category: 'universal', isCurse: true, isTreasure: true },
  { id: 'vanishing', name: 'Curse of Vanishing', shortCode: 'CV', maxLevel: 1, category: 'universal', isCurse: true, isTreasure: true },
];

export const ENCHANTMENT_MAP = new Map<string, EnchantmentDef>(
  BEDROCK_ENCHANTMENTS.map((def) => [def.id, def]),
);

const ROMAN_NUMERALS: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
  10: 'X',
};

export function toRoman(level: number): string {
  return ROMAN_NUMERALS[level] ?? String(level);
}

export function formatEnchantmentLabel(ench: ItemEnchantment): string {
  const def = ENCHANTMENT_MAP.get(ench.id);
  const name = def?.name ?? ench.id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  if (def && def.maxLevel === 1 && ench.level === 1) {
    return name;
  }
  return `${name} ${toRoman(ench.level)}`;
}

export function formatEnchantmentShortTag(ench: ItemEnchantment): string {
  const def = ENCHANTMENT_MAP.get(ench.id);
  if (!def) return '';
  if (def.maxLevel === 1 && ench.level === 1) {
    return def.shortCode;
  }
  return `${def.shortCode}${ench.level}`;
}

export function getEnchantmentBookMeta(enchantments?: ItemEnchantment[]): {
  subtitle?: string;
  isCurse?: boolean;
  isTreasure?: boolean;
  shortTag?: string;
} {
  if (!Array.isArray(enchantments) || enchantments.length === 0) return {};
  const valid = enchantments.filter(
    (e): e is ItemEnchantment => Boolean(e && typeof e.id === 'string' && Number.isFinite(Number(e.level))),
  );
  if (valid.length === 0) return {};
  const first = valid[0];
  const subtitle = valid.map(formatEnchantmentLabel).join(', ');
  const isCurse = valid.some((e) => ENCHANTMENT_MAP.get(e.id)?.isCurse);
  const isTreasure = !isCurse && valid.some((e) => ENCHANTMENT_MAP.get(e.id)?.isTreasure);
  const shortTag = valid.length === 1 ? formatEnchantmentShortTag(first) : `+${valid.length}`;
  return { subtitle, isCurse, isTreasure, shortTag };
}

export function makeEnchantedBookKey(enchantId: string, level: number): string {
  return `enchanted_book__${enchantId}_${level}`;
}

export function areEnchantmentsEqual(
  a?: ItemEnchantment[],
  b?: ItemEnchantment[],
): boolean {
  const listA = Array.isArray(a) ? a : [];
  const listB = Array.isArray(b) ? b : [];
  if (listA.length !== listB.length) return false;
  for (let i = 0; i < listA.length; i++) {
    if (!listA[i] || !listB[i]) return false;
    if (listA[i].id !== listB[i].id || listA[i].level !== listB[i].level) {
      return false;
    }
  }
  return true;
}

export interface EnchantedBookEntry {
  key: string;
  enchantment: ItemEnchantment;
  def: EnchantmentDef;
  label: string;
  shortTag: string;
}

/**
 * Generates every Enchanted Book variant (all levels I..maxLevel)
 * for all 42 official Minecraft Bedrock Edition enchantments.
 */
export const ENCHANTED_BOOK_ENTRIES: EnchantedBookEntry[] = BEDROCK_ENCHANTMENTS.flatMap((def) => {
  const list: EnchantedBookEntry[] = [];
  for (let level = 1; level <= def.maxLevel; level++) {
    const enchantment: ItemEnchantment = { id: def.id, level };
    list.push({
      key: makeEnchantedBookKey(def.id, level),
      enchantment,
      def,
      label: formatEnchantmentLabel(enchantment),
      shortTag: formatEnchantmentShortTag(enchantment),
    });
  }
  return list;
});
