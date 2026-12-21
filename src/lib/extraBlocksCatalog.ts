import type { BlockCategory, BlockDefinition, BlockShape } from './blocks';
import type { ExtraTexRecipe } from './extraTextureEngine';

// Stores all procedural 16x16 texture recipes generated for the extended Minecraft blocks.
export const EXTRA_TEXTURE_RECIPES = new Map<string, ExtraTexRecipe>();

function regTex(key: string, recipe: ExtraTexRecipe): string {
  if (!EXTRA_TEXTURE_RECIPES.has(key)) {
    EXTRA_TEXTURE_RECIPES.set(key, recipe);
  }
  return key;
}

interface WoodFamily {
  id: string;
  name: string;
  planks: string;
  planksDark: string;
  bark: string;
  ridge: string;
  woodTop: string;
  stripped: string;
  strippedRidge: string;
  leaf?: [string, string, string, string];
  leafPetal?: string;
  logWord?: 'log' | 'stem';
  woodWord?: 'wood' | 'hyphae';
  saplingTop?: string;
  saplingStem?: string;
  seed: number;
  nether?: boolean;
}

const WOOD_FAMILIES: WoodFamily[] = [
  { id: 'oak', name: 'Oak', planks: '#a2824e', planksDark: '#6f552f', bark: '#6d5532', ridge: '#4c3a20', woodTop: '#b3905c', stripped: '#b18f54', strippedRidge: '#9c7c44', leaf: ['#487e28', '#589432', '#6ba841', '#2c5316'], saplingTop: '#4e8a29', saplingStem: '#5c4123', seed: 10 },
  { id: 'spruce', name: 'Spruce', planks: '#725430', planksDark: '#4d371e', bark: '#3a2510', ridge: '#241608', woodTop: '#7c5c36', stripped: '#725934', strippedRidge: '#5d4728', leaf: ['#375c3e', '#446f4c', '#2e4e34', '#213a25'], saplingTop: '#3a613c', saplingStem: '#3a2510', seed: 20 },
  { id: 'birch', name: 'Birch', planks: '#c3b27b', planksDark: '#938354', bark: '#e2ddd6', ridge: '#332f2c', woodTop: '#c6b581', stripped: '#c4b179', strippedRidge: '#ae9b65', leaf: ['#608a42', '#73a34e', '#4e7334', '#3d5c28'], saplingTop: '#649444', saplingStem: '#d9d4cc', seed: 30 },
  { id: 'jungle', name: 'Jungle', planks: '#a07250', planksDark: '#704c33', bark: '#584422', ridge: '#3d2e15', woodTop: '#a4774c', stripped: '#a8784f', strippedRidge: '#91653f', leaf: ['#39751d', '#498f26', '#2e5e17', '#1f4210'], saplingTop: '#3c7a1f', saplingStem: '#543c22', seed: 40 },
  { id: 'acacia', name: 'Acacia', planks: '#a85a32', planksDark: '#753b1e', bark: '#686157', ridge: '#4e4841', woodTop: '#a85830', stripped: '#ad5e35', strippedRidge: '#964e29', leaf: ['#58872c', '#6ba137', '#4a7024', '#345218'], saplingTop: '#5c8f2e', saplingStem: '#635c53', seed: 50 },
  { id: 'dark_oak', name: 'Dark Oak', planks: '#422b14', planksDark: '#28180a', bark: '#3c2e1c', ridge: '#271e12', woodTop: '#4a3117', stripped: '#4a3925', strippedRidge: '#3b2d1c', leaf: ['#386b1e', '#458225', '#2b5416', '#1e3d0f'], saplingTop: '#3b6e20', saplingStem: '#3c2e1c', seed: 60 },
  { id: 'mangrove', name: 'Mangrove', planks: '#753630', planksDark: '#4e211c', bark: '#54432a', ridge: '#3b2e1c', woodTop: '#7a352f', stripped: '#77352e', strippedRidge: '#632a24', leaf: ['#5c7e2c', '#6f9637', '#4b6822', '#364d17'], saplingTop: '#5e822e', saplingStem: '#54432a', seed: 70 },
  { id: 'cherry', name: 'Cherry', planks: '#e2b2ac', planksDark: '#b6837f', bark: '#39222c', ridge: '#26151d', woodTop: '#e3b4b0', stripped: '#dfada7', strippedRidge: '#c7958f', leaf: ['#e59fb5', '#f2bad0', '#d4829c', '#bf6a86'], leafPetal: '#ffd9e8', saplingTop: '#f2adc6', saplingStem: '#452835', seed: 80 },
  { id: 'bamboo', name: 'Bamboo', planks: '#c4ab4d', planksDark: '#8e782d', bark: '#688c34', ridge: '#4e6b24', woodTop: '#c4ad54', stripped: '#c9b252', strippedRidge: '#a8923d', saplingTop: '#688c34', saplingStem: '#537328', seed: 90 },
  { id: 'crimson', name: 'Crimson', planks: '#663146', planksDark: '#431d2d', bark: '#5c1a1d', ridge: '#7a2540', woodTop: '#6f3246', stripped: '#883a5d', strippedRidge: '#702f4d', logWord: 'stem', woodWord: 'hyphae', saplingTop: '#a3262e', saplingStem: '#7d4455', seed: 100, nether: true },
  { id: 'warped', name: 'Warped', planks: '#2b6863', planksDark: '#194542', bark: '#16605c', ridge: '#23827d', woodTop: '#33756f', stripped: '#38968f', strippedRidge: '#2a7872', logWord: 'stem', woodWord: 'hyphae', saplingTop: '#169c92', saplingStem: '#4f7a78', seed: 110, nether: true },
  { id: 'pale_oak', name: 'Pale Oak', planks: '#e3e0d8', planksDark: '#b3b0a6', bark: '#59554e', ridge: '#403d38', woodTop: '#dbd7ce', stripped: '#d6d1c6', strippedRidge: '#bab5aa', leaf: ['#6e756a', '#7e857a', '#5e645b', '#4d524a'], saplingTop: '#737a6f', saplingStem: '#59554e', seed: 120 },
  { id: 'poplar', name: 'Poplar', planks: '#a89f91', planksDark: '#787063', bark: '#685f56', ridge: '#453e37', woodTop: '#b5ac9d', stripped: '#ada497', strippedRidge: '#91897c', leaf: ['#d4aa2e', '#e3bc42', '#bd9222', '#8c6914'], saplingTop: '#d48a2e', saplingStem: '#685f56', seed: 130 },
];

interface DyeColor {
  id: string;
  name: string;
  wool: string;
  concrete: string;
  terracotta: string;
  glass: string;
  shulker: string;
  shulkerLight: string;
  shulkerDark: string;
  glazed: [string, string, string, string];
  idx: number;
}

const DYES: DyeColor[] = [
  { id: 'white', name: 'White', wool: '#e9ecec', concrete: '#cfd5d6', terracotta: '#d1b1a1', glass: '#e6e8ea', shulker: '#d9dfdf', shulkerLight: '#eff2f2', shulkerDark: '#a9b3b3', glazed: ['#d6dedf', '#89c4c4', '#ece2c8', '#7aa1a3'], idx: 0 },
  { id: 'orange', name: 'Orange', wool: '#f07613', concrete: '#e06100', terracotta: '#a05325', glass: '#d87f33', shulker: '#ea6b0b', shulkerLight: '#fa943c', shulkerDark: '#a84703', glazed: ['#e37a2b', '#4db8b8', '#f7b952', '#a84b14'], idx: 1 },
  { id: 'magenta', name: 'Magenta', wool: '#bd44b3', concrete: '#a9309f', terracotta: '#95576c', glass: '#b24cd8', shulker: '#a8349f', shulkerLight: '#cf5bc4', shulkerDark: '#73216c', glazed: ['#b849b8', '#3c254d', '#eb9ce8', '#6b2273'], idx: 2 },
  { id: 'light_blue', name: 'Light Blue', wool: '#3aafd9', concrete: '#2489c7', terracotta: '#706c8a', glass: '#6699d8', shulker: '#34a3d4', shulkerLight: '#6cc8eb', shulkerDark: '#1c6d94', glazed: ['#4bb3e3', '#f2e8c9', '#8cdfff', '#226587'], idx: 3 },
  { id: 'yellow', name: 'Yellow', wool: '#f8c627', concrete: '#f1af15', terracotta: '#ba8524', glass: '#e5e533', shulker: '#f5be20', shulkerLight: '#ffda59', shulkerDark: '#b38509', glazed: ['#edc132', '#64a6c2', '#fff09c', '#9c7813'], idx: 4 },
  { id: 'lime', name: 'Lime', wool: '#70b919', concrete: '#5ea918', terracotta: '#677535', glass: '#7fcc19', shulker: '#63ad17', shulkerLight: '#8fd93b', shulkerDark: '#41780a', glazed: ['#77bf2a', '#2c4a3e', '#c6f073', '#3f6e15'], idx: 5 },
  { id: 'pink', name: 'Pink', wool: '#ed8dac', concrete: '#d5658f', terracotta: '#a04d4e', glass: '#f27fa5', shulker: '#e67c9f', shulkerLight: '#f7adc7', shulkerDark: '#ab4e6f', glazed: ['#e383a5', '#3d7d63', '#ffd1e1', '#914260'], idx: 6 },
  { id: 'gray', name: 'Gray', wool: '#3e4447', concrete: '#36393d', terracotta: '#392a23', glass: '#4c4c4c', shulker: '#3b4045', shulkerLight: '#5a6066', shulkerDark: '#232629', glazed: ['#4d5257', '#d1d5d6', '#7e868c', '#2b2e33'], idx: 7 },
  { id: 'light_gray', name: 'Light Gray', wool: '#8e8e86', concrete: '#7d7d73', terracotta: '#876a61', glass: '#999999', shulker: '#85857e', shulkerLight: '#abab9f', shulkerDark: '#595954', glazed: ['#9e9e97', '#38706e', '#d6d6d0', '#5e5e59'], idx: 8 },
  { id: 'cyan', name: 'Cyan', wool: '#158991', concrete: '#157788', terracotta: '#565a5b', glass: '#4c7f99', shulker: '#167c87', shulkerLight: '#33adb8', shulkerDark: '#0b4f57', glazed: ['#1e828f', '#6b757d', '#7ee3eb', '#124a52'], idx: 9 },
  { id: 'purple', name: 'Purple', wool: '#792aac', concrete: '#64209c', terracotta: '#764556', glass: '#7f3fb2', shulker: '#6b259c', shulkerLight: '#9447c9', shulkerDark: '#47156b', glazed: ['#7c35ab', '#e6c645', '#bd80e8', '#411a5e'], idx: 10 },
  { id: 'blue', name: 'Blue', wool: '#35399d', concrete: '#2d2f8f', terracotta: '#4a3c5b', glass: '#334cb2', shulker: '#2d3391', shulkerLight: '#4e55bd', shulkerDark: '#1b1f61', glazed: ['#3747a6', '#d6e3f5', '#68a2eb', '#1d2769'], idx: 11 },
  { id: 'brown', name: 'Brown', wool: '#724728', concrete: '#603b1f', terracotta: '#4d3223', glass: '#664c33', shulker: '#6b4226', shulkerLight: '#94623d', shulkerDark: '#452814', glazed: ['#785334', '#409eb0', '#c49d78', '#422c1a'], idx: 12 },
  { id: 'green', name: 'Green', wool: '#546d1b', concrete: '#495b24', terracotta: '#4c522a', glass: '#667f33', shulker: '#4f641c', shulkerLight: '#738f30', shulkerDark: '#334210', glazed: ['#587526', '#ebe6cc', '#9bc259', '#2f4211'], idx: 13 },
  { id: 'red', name: 'Red', wool: '#a12722', concrete: '#8e2121', terracotta: '#8f3d2e', glass: '#993333', shulker: '#8f2222', shulkerLight: '#bf3e3b', shulkerDark: '#5e1212', glazed: ['#b0302c', '#3d2222', '#f08981', '#691916'], idx: 14 },
  { id: 'black', name: 'Black', wool: '#1e1c20', concrete: '#0f1116', terracotta: '#251610', glass: '#191919', shulker: '#1c1b21', shulkerLight: '#373540', shulkerDark: '#0e0d12', glazed: ['#242229', '#b82e2a', '#5a5566', '#111014'], idx: 15 },
];

interface StoneFamily {
  id: string;
  name: string;
  texKey: string;
  accent: string;
  rough?: number;
  category?: Exclude<BlockCategory, 'All'>;
  hasStairs?: boolean;
  hasSlab?: boolean;
  hasWall?: boolean;
}

const COPPER_STAGES = [
  { prefix: '', name: '', base: '#c06b4f', light: '#e08e72', dark: '#8a432c', rough: 0.34, metal: 0.72 },
  { prefix: 'exposed_', name: 'Exposed ', base: '#a07862', light: '#ba927b', dark: '#755341', rough: 0.44, metal: 0.56 },
  { prefix: 'weathered_', name: 'Weathered ', base: '#69996d', light: '#86b58a', dark: '#48704b', rough: 0.54, metal: 0.4 },
  { prefix: 'oxidized_', name: 'Oxidized ', base: '#52a386', light: '#72bfa3', dark: '#36755e', rough: 0.6, metal: 0.3 },
];

export function buildExtraBlocksCatalog(existingIds: Set<string>): BlockDefinition[] {
  const out: BlockDefinition[] = [];
  const seen = new Set<string>(existingIds);

  const add = (def: BlockDefinition) => {
    if (seen.has(def.id)) return;
    seen.add(def.id);
    out.push(def);
  };

  // --- 1. ALL 16 DYE COLORS (Wool, Carpet, Concrete, Concrete Powder, Terracotta, Glazed Terracotta, Stained Glass, Glass Pane, Shulker Box, Banner, Candle, Bed) ---
  for (const d of DYES) {
    const woolKey = regTex(`ex_wool_${d.id}`, { kind: 'wool', base: d.wool, seed: 1000 + d.idx });
    const concKey = regTex(`ex_conc_${d.id}`, { kind: 'concrete', base: d.concrete, seed: 1100 + d.idx });
    const powdKey = regTex(`ex_powd_${d.id}`, { kind: 'concrete_powder', base: d.concrete, seed: 1200 + d.idx });
    const terraKey = regTex(`ex_terra_${d.id}`, { kind: 'terracotta', base: d.terracotta, seed: 1300 + d.idx });
    const glazeKey = regTex(`ex_glaze_${d.id}`, { kind: 'glazed_terracotta', colorIdx: d.idx, primary: d.glazed[0], secondary: d.glazed[1], accent: d.glazed[2], dark: d.glazed[3] });
    const glassKey = regTex(`ex_glass_${d.id}`, { kind: 'stained_glass', base: d.glass, alpha: 0.58 });
    const shulkSide = regTex(`ex_shulk_s_${d.id}`, { kind: 'shulker', base: d.shulker, light: d.shulkerLight, dark: d.shulkerDark, seed: 1400 + d.idx });
    const shulkTop = regTex(`ex_shulk_t_${d.id}`, { kind: 'shulker', base: d.shulker, light: d.shulkerLight, dark: d.shulkerDark, isTop: true, seed: 1450 + d.idx });

    add({ id: `minecraft:${d.id}_wool`, name: `${d.name} Wool`, category: 'Colored', topPattern: woolKey, sidePattern: woolKey, accentColor: d.wool, roughness: 0.98 });
    add({ id: `minecraft:${d.id}_carpet`, name: `${d.name} Carpet`, category: 'Colored', shape: 'carpet', topPattern: woolKey, sidePattern: woolKey, accentColor: d.wool, variantColor: d.wool, roughness: 0.98 });
    add({ id: `minecraft:${d.id}_concrete`, name: `${d.name} Concrete`, category: 'Colored', topPattern: concKey, sidePattern: concKey, accentColor: d.concrete, roughness: 0.78 });
    add({ id: `minecraft:${d.id}_concrete_powder`, name: `${d.name} Concrete Powder`, category: 'Colored', topPattern: powdKey, sidePattern: powdKey, accentColor: d.concrete, roughness: 0.96 });
    add({ id: `minecraft:${d.id}_terracotta`, name: `${d.name} Terracotta`, category: 'Colored', topPattern: terraKey, sidePattern: terraKey, accentColor: d.terracotta, roughness: 0.88 });
    add({ id: `minecraft:${d.id}_glazed_terracotta`, name: `${d.name} Glazed Terracotta`, category: 'Colored', rotatable: true, topPattern: glazeKey, sidePattern: glazeKey, accentColor: d.glazed[0], roughness: 0.52 });
    add({ id: `minecraft:${d.id}_stained_glass`, name: `${d.name} Stained Glass`, category: 'Glass & Light', transparent: true, opacity: 0.58, topPattern: glassKey, sidePattern: glassKey, accentColor: d.glass, roughness: 0.08 });
    add({ id: `minecraft:${d.id}_stained_glass_pane`, name: `${d.name} Glass Pane`, category: 'Glass & Light', shape: 'pane', rotatable: true, transparent: true, opacity: 0.58, topPattern: glassKey, sidePattern: glassKey, accentColor: d.glass, variantColor: d.glass, roughness: 0.08 });
    add({ id: `minecraft:${d.id}_shulker_box`, name: `${d.name} Shulker Box`, category: 'Decor', topPattern: shulkTop, sidePattern: shulkSide, bottomPattern: shulkSide, accentColor: d.shulker, roughness: 0.65 });
    add({ id: `minecraft:${d.id}_banner`, name: `${d.name} Banner`, category: 'Decor', shape: 'banner', rotatable: true, topPattern: woolKey, sidePattern: woolKey, accentColor: d.wool, variantColor: d.wool, roughness: 0.92 });
    add({ id: `minecraft:${d.id}_candle`, name: `${d.name} Candle`, category: 'Glass & Light', shape: 'candle', emissive: true, emissiveColor: '#ffbf47', topPattern: woolKey, sidePattern: woolKey, accentColor: d.wool, variantColor: d.wool, roughness: 0.7 });
    add({ id: `minecraft:${d.id}_bed`, name: `${d.name} Bed`, category: 'Decor', shape: 'bed', rotatable: true, topPattern: woolKey, sidePattern: 'oak_planks', accentColor: d.wool, variantColor: d.wool, roughness: 0.86 });
  }

  // Uncolored Shulker Box, Candle, Glass Pane, Iron Bars
  const shulkUndyedS = regTex('ex_shulk_undyed_s', { kind: 'shulker', base: '#8c628c', light: '#a97da9', dark: '#5e3d5e', seed: 1500 });
  const shulkUndyedT = regTex('ex_shulk_undyed_t', { kind: 'shulker', base: '#8c628c', light: '#a97da9', dark: '#5e3d5e', isTop: true, seed: 1501 });
  add({ id: 'minecraft:shulker_box', name: 'Shulker Box', category: 'Decor', topPattern: shulkUndyedT, sidePattern: shulkUndyedS, accentColor: '#8c628c', roughness: 0.65 });
  const candleBase = regTex('ex_candle_wax', { kind: 'noise', base: '#e8d8b7', spread: 14, seed: 1502 });
  add({ id: 'minecraft:candle', name: 'Candle', category: 'Glass & Light', shape: 'candle', emissive: true, emissiveColor: '#ffbf47', topPattern: candleBase, sidePattern: candleBase, accentColor: '#e8d8b7', variantColor: '#e8d8b7', roughness: 0.7 });
  add({ id: 'minecraft:glass_pane', name: 'Glass Pane', category: 'Glass & Light', shape: 'pane', rotatable: true, transparent: true, opacity: 0.45, topPattern: 'glass', sidePattern: 'glass', accentColor: '#d0eef4', variantColor: '#d0eef4', roughness: 0.08 });
  const barsKey = regTex('ex_iron_bars', { kind: 'special', name: 'iron_bars' });
  add({ id: 'minecraft:iron_bars', name: 'Iron Bars', category: 'Walls & Fences', shape: 'pane', rotatable: true, transparent: true, topPattern: barsKey, sidePattern: barsKey, accentColor: '#828791', variantColor: '#828791', roughness: 0.35, metalness: 0.72 });

  // --- 2. ALL 12 WOOD FAMILIES ---
  for (const w of WOOD_FAMILIES) {
    const pKey = regTex(`ex_planks_${w.id}`, w.id === 'bamboo' ? { kind: 'bamboo_planks', base: w.planks, dark: w.planksDark, seed: w.seed + 1 } : { kind: 'planks', base: w.planks, dark: w.planksDark, seed: w.seed + 1 });
    const lSide = regTex(`ex_log_s_${w.id}`, { kind: 'log_side', bark: w.bark, ridge: w.ridge, seed: w.seed + 2, birch: w.id === 'birch', striped: w.nether });
    const lTop = regTex(`ex_log_t_${w.id}`, { kind: 'log_top', bark: w.bark, wood: w.woodTop, seed: w.seed + 3 });
    const sSide = regTex(`ex_slog_s_${w.id}`, { kind: 'stripped_log_side', base: w.stripped, ridge: w.strippedRidge, seed: w.seed + 4 });
    const sTop = regTex(`ex_slog_t_${w.id}`, { kind: 'log_top', bark: w.strippedRidge, wood: w.stripped, seed: w.seed + 5 });
    const trapKey = regTex(`ex_trap_${w.id}`, { kind: 'trapdoor', base: w.planks, dark: w.planksDark, style: w.id === 'spruce' || w.id === 'dark_oak' ? 'solid' : 'window', seed: w.seed + 6 });
    const doorKey = regTex(`ex_door_${w.id}`, { kind: 'door', base: w.planks, dark: w.planksDark, style: w.id === 'spruce' || w.id === 'dark_oak' || w.id === 'crimson' || w.id === 'warped' ? 'panel' : 'window', seed: w.seed + 7 });
    const logWord = w.logWord ?? 'log';
    const woodWord = w.woodWord ?? 'wood';
    const cat: Exclude<BlockCategory, 'All'> = w.nether ? 'Nether & End' : 'Wood';

    if (w.id === 'bamboo') {
      const mKey = regTex('ex_bamboo_mosaic', { kind: 'bamboo_mosaic', base: '#c4ab4d', dark: '#8e782d', seed: 95 });
      add({ id: 'minecraft:bamboo_block', name: 'Bamboo Block', category: 'Wood', topPattern: lTop, sidePattern: lSide, bottomPattern: lTop, accentColor: w.bark, roughness: 0.86 });
      add({ id: 'minecraft:stripped_bamboo_block', name: 'Stripped Bamboo Block', category: 'Wood', topPattern: sTop, sidePattern: sSide, bottomPattern: sTop, accentColor: w.stripped, roughness: 0.84 });
      add({ id: 'minecraft:bamboo_mosaic', name: 'Bamboo Mosaic', category: 'Wood', topPattern: mKey, sidePattern: mKey, accentColor: w.planks, roughness: 0.82 });
      add({ id: 'minecraft:bamboo_mosaic_stairs', name: 'Bamboo Mosaic Stairs', category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: mKey, sidePattern: mKey, accentColor: w.planks, roughness: 0.82 });
      add({ id: 'minecraft:bamboo_mosaic_slab', name: 'Bamboo Mosaic Slab', category: 'Slabs', shape: 'slab', topPattern: mKey, sidePattern: mKey, accentColor: w.planks, roughness: 0.82 });
    } else {
      add({ id: `minecraft:${w.id}_${logWord}`, name: `${w.name} ${w.nether ? 'Stem' : 'Log'}`, category: cat, topPattern: lTop, sidePattern: lSide, bottomPattern: lTop, accentColor: w.bark, roughness: 0.9 });
      add({ id: `minecraft:stripped_${w.id}_${logWord}`, name: `Stripped ${w.name} ${w.nether ? 'Stem' : 'Log'}`, category: cat, topPattern: sTop, sidePattern: sSide, bottomPattern: sTop, accentColor: w.stripped, roughness: 0.86 });
      add({ id: `minecraft:${w.id}_${woodWord}`, name: `${w.name} ${w.nether ? 'Hyphae' : 'Wood'}`, category: cat, topPattern: lSide, sidePattern: lSide, accentColor: w.bark, roughness: 0.9 });
      add({ id: `minecraft:stripped_${w.id}_${woodWord}`, name: `Stripped ${w.name} ${w.nether ? 'Hyphae' : 'Wood'}`, category: cat, topPattern: sSide, sidePattern: sSide, accentColor: w.stripped, roughness: 0.86 });
    }

    add({ id: `minecraft:${w.id}_planks`, name: `${w.name} Planks`, category: cat, topPattern: pKey, sidePattern: pKey, accentColor: w.planks, roughness: 0.82 });
    add({ id: `minecraft:${w.id}_stairs`, name: `${w.name} Stairs`, category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: pKey, sidePattern: pKey, accentColor: w.planks, roughness: 0.82 });
    add({ id: `minecraft:${w.id}_slab`, name: `${w.name} Slab`, category: 'Slabs', shape: 'slab', topPattern: pKey, sidePattern: pKey, accentColor: w.planks, roughness: 0.82 });
    add({ id: `minecraft:${w.id}_fence`, name: `${w.name} Fence`, category: 'Walls & Fences', shape: 'fence', topPattern: pKey, sidePattern: pKey, accentColor: w.planks, variantColor: w.planks, roughness: 0.84 });
    add({ id: `minecraft:${w.id}_fence_gate`, name: `${w.name} Fence Gate`, category: 'Walls & Fences', shape: 'fence_gate', rotatable: true, topPattern: pKey, sidePattern: pKey, accentColor: w.planks, variantColor: w.planks, roughness: 0.84 });
    add({ id: `minecraft:${w.id}_door`, name: `${w.name} Door`, category: 'Doors', shape: 'door', rotatable: true, doorWindow: w.id !== 'spruce' && w.id !== 'dark_oak', topPattern: doorKey, sidePattern: doorKey, accentColor: w.planks, variantColor: w.planksDark, roughness: 0.82 });
    add({ id: `minecraft:${w.id}_trapdoor`, name: `${w.name} Trapdoor`, category: 'Doors', shape: 'trapdoor', topPattern: trapKey, sidePattern: trapKey, accentColor: w.planks, variantColor: w.planksDark, transparent: true, roughness: 0.82 });
    add({ id: `minecraft:${w.id}_button`, name: `${w.name} Button`, category: 'Redstone', shape: 'button', wallMountable: true, ceilingMountable: true, topPattern: pKey, sidePattern: pKey, accentColor: w.planks, variantColor: w.planks, roughness: 0.82 });
    add({ id: `minecraft:${w.id}_pressure_plate`, name: `${w.name} Plate`, category: 'Redstone', shape: 'pressure_plate', topPattern: pKey, sidePattern: pKey, accentColor: w.planks, variantColor: w.planks, roughness: 0.82 });
    add({ id: `minecraft:${w.id}_sign`, name: `${w.name} Sign`, category: 'Decor', shape: 'sign', rotatable: true, topPattern: pKey, sidePattern: pKey, accentColor: w.planks, variantColor: w.planks, roughness: 0.82 });
    add({ id: `minecraft:${w.id}_hanging_sign`, name: `${w.name} Hanging Sign`, category: 'Decor', shape: 'hanging_sign', rotatable: true, topPattern: sSide, sidePattern: sSide, accentColor: w.stripped, variantColor: w.stripped, roughness: 0.82 });

    if (w.leaf) {
      const lfKey = regTex(`ex_leaf_${w.id}`, { kind: 'leaves', c1: w.leaf[0], c2: w.leaf[1], c3: w.leaf[2], dark: w.leaf[3], seed: w.seed + 8, alpha: true, petal: w.leafPetal });
      add({ id: `minecraft:${w.id}_leaves`, name: `${w.name} Leaves`, category: 'Nature', transparent: true, topPattern: lfKey, sidePattern: lfKey, accentColor: w.leaf[0], roughness: 0.92 });
    }
    if (w.saplingTop && w.saplingStem) {
      const spKey = regTex(`ex_sapling_${w.id}`, { kind: 'cross_plant', stem: w.saplingStem, top: w.saplingTop, accent: w.leafPetal ?? '#88cf4e', style: w.nether ? 'fungus' : 'sapling' });
      const spId = w.id === 'mangrove' ? 'mangrove_propagule' : w.nether ? `${w.id}_fungus` : `${w.id}_sapling`;
      const spName = w.id === 'mangrove' ? 'Mangrove Propagule' : w.nether ? `${w.name} Fungus` : `${w.name} Sapling`;
      add({ id: `minecraft:${spId}`, name: spName, category: 'Plants', shape: 'cross', transparent: true, topPattern: spKey, sidePattern: spKey, accentColor: w.saplingTop, roughness: 0.86 });
    }
  }

  // Mangrove roots, Muddy roots, Azalea leaves, Double slabs
  const mRoots = regTex('ex_mangrove_roots', { kind: 'trapdoor', base: '#4a3c26', dark: '#2e2415', style: 'slat', seed: 201 });
  add({ id: 'minecraft:mangrove_roots', name: 'Mangrove Roots', category: 'Nature', transparent: true, topPattern: mRoots, sidePattern: mRoots, accentColor: '#4a3c26', roughness: 0.92 });
  const mudRoots = regTex('ex_muddy_mangrove_roots', { kind: 'noise', base: '#423930', palette: ['#38312d', '#4a3d2d', '#544636', '#2e2a29'], seed: 202 });
  add({ id: 'minecraft:muddy_mangrove_roots', name: 'Muddy Mangrove Roots', category: 'Nature', topPattern: mudRoots, sidePattern: mudRoots, accentColor: '#423930', roughness: 0.95 });
  const azLeaf = regTex('ex_azalea_leaves', { kind: 'leaves', c1: '#597a33', c2: '#6b913d', c3: '#4a662a', dark: '#384f1f', seed: 203, alpha: true });
  const flAzLeaf = regTex('ex_flowering_azalea_leaves', { kind: 'leaves', c1: '#597a33', c2: '#6b913d', c3: '#4a662a', dark: '#384f1f', seed: 204, alpha: true, petal: '#c471b8' });
  add({ id: 'minecraft:azalea_leaves', name: 'Azalea Leaves', category: 'Nature', transparent: true, topPattern: azLeaf, sidePattern: azLeaf, accentColor: '#597a33', roughness: 0.92 });
  add({ id: 'minecraft:flowering_azalea_leaves', name: 'Flowering Azalea Leaves', category: 'Nature', transparent: true, topPattern: flAzLeaf, sidePattern: flAzLeaf, accentColor: '#8d739e', roughness: 0.92 });
  add({ id: 'minecraft:azalea', name: 'Azalea', category: 'Plants', shape: 'cross', transparent: true, topPattern: azLeaf, sidePattern: azLeaf, accentColor: '#597a33', roughness: 0.9 });
  add({ id: 'minecraft:flowering_azalea', name: 'Flowering Azalea', category: 'Plants', shape: 'cross', transparent: true, topPattern: flAzLeaf, sidePattern: flAzLeaf, accentColor: '#b366a8', roughness: 0.9 });

  // Autumn Poplar leaf color variants (Wilderness Bound / Dappled Forest)
  const redPoplarLeaf = regTex('ex_leaf_poplar_red', { kind: 'leaves', c1: '#b83820', c2: '#cf4a2d', c3: '#962916', dark: '#6b1b0d', seed: 205, alpha: true, petal: '#e86a3a' });
  const orangePoplarLeaf = regTex('ex_leaf_poplar_orange', { kind: 'leaves', c1: '#d46a1e', c2: '#e8822e', c3: '#b55414', dark: '#80380b', seed: 206, alpha: true, petal: '#f5a638' });
  const yellowPoplarLeaf = regTex('ex_leaf_poplar_yellow', { kind: 'leaves', c1: '#d4aa2e', c2: '#e8c448', c3: '#b58d1f', dark: '#826311', seed: 207, alpha: true, petal: '#fae070' });
  add({ id: 'minecraft:red_poplar_leaves', name: 'Red Poplar Leaves', category: 'Nature', transparent: true, topPattern: redPoplarLeaf, sidePattern: redPoplarLeaf, accentColor: '#b83820', roughness: 0.92 });
  add({ id: 'minecraft:orange_poplar_leaves', name: 'Orange Poplar Leaves', category: 'Nature', transparent: true, topPattern: orangePoplarLeaf, sidePattern: orangePoplarLeaf, accentColor: '#d46a1e', roughness: 0.92 });
  add({ id: 'minecraft:yellow_poplar_leaves', name: 'Yellow Poplar Leaves', category: 'Nature', transparent: true, topPattern: yellowPoplarLeaf, sidePattern: yellowPoplarLeaf, accentColor: '#d4aa2e', roughness: 0.92 });

  // --- 3. STONE, BRICK, DEEPSLATE, TUFF, BASALT, SANDSTONE, QUARTZ, NETHER & END FAMILIES ---
  const stPolGranite = regTex('ex_pol_granite', { kind: 'polished', base: '#9c6e5a', light: '#bc8f7b', dark: '#754c3b', seed: 301 });
  const stPolDiorite = regTex('ex_pol_diorite', { kind: 'polished', base: '#cfcfcf', light: '#efefef', dark: '#969696', seed: 302 });
  const stPolAndesite = regTex('ex_pol_andesite', { kind: 'polished', base: '#8d8d8d', light: '#a8a8a8', dark: '#686868', seed: 303 });
  const stChisStone = regTex('ex_chis_stone', { kind: 'chiseled', base: '#7c7c7c', light: '#999999', dark: '#4f4f4f', motif: 'square', seed: 304 });
  const stPolDeep = regTex('ex_pol_deepslate', { kind: 'polished', base: '#48484c', light: '#626268', dark: '#303033', seed: 305 });
  const stChisDeep = regTex('ex_chis_deepslate', { kind: 'chiseled', base: '#3d3d42', light: '#58585e', dark: '#242429', motif: 'swirl', seed: 306 });
  const stCrDeepBrick = regTex('ex_cr_deepslate_bricks', { kind: 'bricks', brick: '#4a4a4f', mortar: '#2b2b30', seed: 307, cracked: true });
  const stCrDeepTile = regTex('ex_cr_deepslate_tiles', { kind: 'bricks', brick: '#37373c', mortar: '#202024', seed: 308, cracked: true });
  const stReinfDeep = regTex('ex_reinf_deepslate', { kind: 'chiseled', base: '#4f5452', light: '#8c9487', dark: '#262928', motif: 'grid', seed: 309 });
  const stPolTuff = regTex('ex_pol_tuff', { kind: 'polished', base: '#6e7068', light: '#8a8c82', dark: '#4d4f48', seed: 310 });
  const stTuffBrick = regTex('ex_tuff_bricks', { kind: 'bricks', brick: '#6b6d65', mortar: '#484a43', seed: 311, rowH: 8 });
  const stChisTuff = regTex('ex_chis_tuff', { kind: 'chiseled', base: '#6a6c64', light: '#888a80', dark: '#464741', motif: 'square', seed: 312 });
  const stChisTuffBrick = regTex('ex_chis_tuff_bricks', { kind: 'chiseled', base: '#686a62', light: '#87897f', dark: '#454640', motif: 'diamond', seed: 313 });
  const stBasaltS = regTex('ex_basalt_s', { kind: 'special', name: 'basalt_side' });
  const stBasaltT = regTex('ex_basalt_t', { kind: 'special', name: 'basalt_top' });
  const stSmoothBasalt = regTex('ex_smooth_basalt', { kind: 'noise', base: '#4a4a50', palette: ['#3f3f45', '#4a4a50', '#54545c', '#36363b'], seed: 314 });
  const stPolBasaltS = regTex('ex_pol_basalt_s', { kind: 'pillar_side', base: '#5f5f66', groove: '#3d3d42', cap: '#4f4f54', seed: 315 });
  const stCutSand = regTex('ex_cut_sandstone', { kind: 'sandstone_cut', base: '#dbd2a2', light: '#ebe4bc', dark: '#b5ab79', seed: 316 });
  const stChisSand = regTex('ex_chis_sandstone', { kind: 'chiseled', base: '#dbd2a2', light: '#ebe4bc', dark: '#9e9362', motif: 'creeper', seed: 317 });
  const stSmoothSand = regTex('ex_smooth_sandstone', { kind: 'noise', base: '#dfd6a8', spread: 12, seed: 318 });
  const stCutRedSand = regTex('ex_cut_red_sandstone', { kind: 'sandstone_cut', base: '#ba6329', light: '#d1783c', dark: '#8c4416', seed: 319 });
  const stChisRedSand = regTex('ex_chis_red_sandstone', { kind: 'chiseled', base: '#ba6329', light: '#d1783c', dark: '#7a3b12', motif: 'wither', seed: 320 });
  const stSmoothRedSand = regTex('ex_smooth_red_sandstone', { kind: 'noise', base: '#bf682e', spread: 12, seed: 321 });
  const stQuartzBricks = regTex('ex_quartz_bricks', { kind: 'bricks', brick: '#ede8e0', mortar: '#cfcac2', seed: 322, rowH: 8 });
  const stChisQuartz = regTex('ex_chis_quartz', { kind: 'chiseled', base: '#ede8e0', light: '#ffffff', dark: '#c7c1b8', motif: 'square', seed: 323 });
  const stSmoothQuartz = regTex('ex_smooth_quartz', { kind: 'noise', base: '#f0ebe4', spread: 8, seed: 324 });
  const stCrNetherBrick = regTex('ex_cr_nether_bricks', { kind: 'bricks', brick: '#33191e', mortar: '#1a0c0f', seed: 325, cracked: true });
  const stChisNetherBrick = regTex('ex_chis_nether_bricks', { kind: 'chiseled', base: '#33191e', light: '#4d2830', dark: '#170a0d', motif: 'wither', seed: 326 });
  const stNetherBrickFence = regTex('ex_nether_brick_tex', { kind: 'bricks', brick: '#33191e', mortar: '#1a0c0f', seed: 327 });
  const stGildedBlack = regTex('ex_gilded_blackstone', { kind: 'special', name: 'gilded_blackstone' });
  const stPolBlackBricks = regTex('ex_pol_black_bricks', { kind: 'bricks', brick: '#36323a', mortar: '#1e1b21', seed: 328, rowH: 8 });
  const stCrPolBlackBricks = regTex('ex_cr_pol_black_bricks', { kind: 'bricks', brick: '#36323a', mortar: '#1e1b21', seed: 329, rowH: 8, cracked: true });
  const stChisPolBlack = regTex('ex_chis_pol_black', { kind: 'chiseled', base: '#353139', light: '#514b57', dark: '#1c191f', motif: 'piglin', seed: 330 });
  const stPurpurPillarS = regTex('ex_purpur_pillar_s', { kind: 'pillar_side', base: '#aa7eaa', groove: '#7d547d', cap: '#996a99', seed: 331 });
  const stPurpurPillarT = regTex('ex_purpur_pillar_t', { kind: 'pillar_top', base: '#aa7eaa', inner: '#c49ac4', dark: '#734a73', seed: 332 });
  const stResin = regTex('ex_resin_block', { kind: 'noise', base: '#df6c1e', palette: ['#cc5d14', '#df6c1e', '#f2822e', '#ba500d'], seed: 333 });
  const stResinBricks = regTex('ex_resin_bricks', { kind: 'bricks', brick: '#cf601b', mortar: '#87380a', seed: 334, rowH: 4 });
  const stChisResin = regTex('ex_chis_resin', { kind: 'chiseled', base: '#cf601b', light: '#f28c3a', dark: '#7d3309', motif: 'resin', seed: 335 });
  const stMud = regTex('ex_mud', { kind: 'special', name: 'mud' });
  const stPackedMud = regTex('ex_packed_mud', { kind: 'special', name: 'packed_mud' });
  const stDripstone = regTex('ex_dripstone_block', { kind: 'special', name: 'dripstone_block' });
  const stDeepslateTop = regTex('ex_deepslate_top', { kind: 'noise', base: '#505054', spread: 24, seed: 336 });

  const fullExtraStones: BlockDefinition[] = [
    { id: 'minecraft:polished_granite', name: 'Polished Granite', category: 'Stone', topPattern: stPolGranite, sidePattern: stPolGranite, accentColor: '#9c6e5a', roughness: 0.65 },
    { id: 'minecraft:polished_diorite', name: 'Polished Diorite', category: 'Stone', topPattern: stPolDiorite, sidePattern: stPolDiorite, accentColor: '#cfcfcf', roughness: 0.65 },
    { id: 'minecraft:polished_andesite', name: 'Polished Andesite', category: 'Stone', topPattern: stPolAndesite, sidePattern: stPolAndesite, accentColor: '#8d8d8d', roughness: 0.65 },
    { id: 'minecraft:chiseled_stone_bricks', name: 'Chiseled Stone Bricks', category: 'Stone', topPattern: stChisStone, sidePattern: stChisStone, accentColor: '#7c7c7c', roughness: 0.86 },
    { id: 'minecraft:polished_deepslate', name: 'Polished Deepslate', category: 'Stone', topPattern: stPolDeep, sidePattern: stPolDeep, accentColor: '#48484c', roughness: 0.68 },
    { id: 'minecraft:chiseled_deepslate', name: 'Chiseled Deepslate', category: 'Stone', topPattern: stChisDeep, sidePattern: stChisDeep, accentColor: '#3d3d42', roughness: 0.85 },
    { id: 'minecraft:cracked_deepslate_bricks', name: 'Cracked Deepslate Bricks', category: 'Stone', topPattern: stCrDeepBrick, sidePattern: stCrDeepBrick, accentColor: '#4a4a4f', roughness: 0.9 },
    { id: 'minecraft:cracked_deepslate_tiles', name: 'Cracked Deepslate Tiles', category: 'Stone', topPattern: stCrDeepTile, sidePattern: stCrDeepTile, accentColor: '#37373c', roughness: 0.9 },
    { id: 'minecraft:reinforced_deepslate', name: 'Reinforced Deepslate', category: 'Stone', topPattern: stReinfDeep, sidePattern: stReinfDeep, accentColor: '#4f5452', roughness: 0.72 },
    { id: 'minecraft:polished_tuff', name: 'Polished Tuff', category: 'Stone', topPattern: stPolTuff, sidePattern: stPolTuff, accentColor: '#6e7068', roughness: 0.68 },
    { id: 'minecraft:tuff_bricks', name: 'Tuff Bricks', category: 'Stone', topPattern: stTuffBrick, sidePattern: stTuffBrick, accentColor: '#6b6d65', roughness: 0.86 },
    { id: 'minecraft:chiseled_tuff', name: 'Chiseled Tuff', category: 'Stone', topPattern: stChisTuff, sidePattern: stChisTuff, accentColor: '#6a6c64', roughness: 0.85 },
    { id: 'minecraft:chiseled_tuff_bricks', name: 'Chiseled Tuff Bricks', category: 'Stone', topPattern: stChisTuffBrick, sidePattern: stChisTuffBrick, accentColor: '#686a62', roughness: 0.85 },
    { id: 'minecraft:basalt', name: 'Basalt', category: 'Nether & End', topPattern: stBasaltT, sidePattern: stBasaltS, bottomPattern: stBasaltT, accentColor: '#4f4f54', roughness: 0.9 },
    { id: 'minecraft:smooth_basalt', name: 'Smooth Basalt', category: 'Nether & End', topPattern: stSmoothBasalt, sidePattern: stSmoothBasalt, accentColor: '#4a4a50', roughness: 0.76 },
    { id: 'minecraft:polished_basalt', name: 'Polished Basalt', category: 'Nether & End', topPattern: stBasaltT, sidePattern: stPolBasaltS, bottomPattern: stBasaltT, accentColor: '#5f5f66', roughness: 0.68 },
    { id: 'minecraft:cut_sandstone', name: 'Cut Sandstone', category: 'Stone', topPattern: 'sandstone_top', sidePattern: stCutSand, accentColor: '#dbd2a2', roughness: 0.84 },
    { id: 'minecraft:chiseled_sandstone', name: 'Chiseled Sandstone', category: 'Stone', topPattern: 'sandstone_top', sidePattern: stChisSand, accentColor: '#dbd2a2', roughness: 0.84 },
    { id: 'minecraft:smooth_sandstone', name: 'Smooth Sandstone', category: 'Stone', topPattern: stSmoothSand, sidePattern: stSmoothSand, accentColor: '#dfd6a8', roughness: 0.72 },
    { id: 'minecraft:cut_red_sandstone', name: 'Cut Red Sandstone', category: 'Stone', topPattern: 'red_sand', sidePattern: stCutRedSand, accentColor: '#ba6329', roughness: 0.84 },
    { id: 'minecraft:chiseled_red_sandstone', name: 'Chiseled Red Sandstone', category: 'Stone', topPattern: 'red_sand', sidePattern: stChisRedSand, accentColor: '#ba6329', roughness: 0.84 },
    { id: 'minecraft:smooth_red_sandstone', name: 'Smooth Red Sandstone', category: 'Stone', topPattern: stSmoothRedSand, sidePattern: stSmoothRedSand, accentColor: '#bf682e', roughness: 0.72 },
    { id: 'minecraft:quartz_bricks', name: 'Quartz Bricks', category: 'Stone', topPattern: stQuartzBricks, sidePattern: stQuartzBricks, accentColor: '#ede8e0', roughness: 0.55 },
    { id: 'minecraft:chiseled_quartz_block', name: 'Chiseled Quartz', category: 'Stone', topPattern: stChisQuartz, sidePattern: stChisQuartz, accentColor: '#ede8e0', roughness: 0.55 },
    { id: 'minecraft:smooth_quartz', name: 'Smooth Quartz', category: 'Stone', topPattern: stSmoothQuartz, sidePattern: stSmoothQuartz, accentColor: '#f0ebe4', roughness: 0.45 },
    { id: 'minecraft:cracked_nether_bricks', name: 'Cracked Nether Bricks', category: 'Nether & End', topPattern: stCrNetherBrick, sidePattern: stCrNetherBrick, accentColor: '#33191e', roughness: 0.9 },
    { id: 'minecraft:chiseled_nether_bricks', name: 'Chiseled Nether Bricks', category: 'Nether & End', topPattern: stChisNetherBrick, sidePattern: stChisNetherBrick, accentColor: '#33191e', roughness: 0.86 },
    { id: 'minecraft:nether_brick_fence', name: 'Nether Brick Fence', category: 'Walls & Fences', shape: 'fence', topPattern: stNetherBrickFence, sidePattern: stNetherBrickFence, accentColor: '#33191e', variantColor: '#33191e', roughness: 0.88 },
    { id: 'minecraft:gilded_blackstone', name: 'Gilded Blackstone', category: 'Nether & End', topPattern: stGildedBlack, sidePattern: stGildedBlack, accentColor: '#5c4d2d', roughness: 0.72 },
    { id: 'minecraft:polished_blackstone_bricks', name: 'Blackstone Bricks', category: 'Nether & End', topPattern: stPolBlackBricks, sidePattern: stPolBlackBricks, accentColor: '#36323a', roughness: 0.72 },
    { id: 'minecraft:cracked_polished_blackstone_bricks', name: 'Cracked Blackstone Bricks', category: 'Nether & End', topPattern: stCrPolBlackBricks, sidePattern: stCrPolBlackBricks, accentColor: '#36323a', roughness: 0.8 },
    { id: 'minecraft:chiseled_polished_blackstone', name: 'Chiseled Blackstone', category: 'Nether & End', topPattern: stChisPolBlack, sidePattern: stChisPolBlack, accentColor: '#353139', roughness: 0.72 },
    { id: 'minecraft:purpur_pillar', name: 'Purpur Pillar', category: 'Nether & End', topPattern: stPurpurPillarT, sidePattern: stPurpurPillarS, bottomPattern: stPurpurPillarT, accentColor: '#aa7eaa', roughness: 0.78 },
    { id: 'minecraft:mud', name: 'Mud', category: 'Nature', topPattern: stMud, sidePattern: stMud, accentColor: '#3c383b', roughness: 0.96 },
    { id: 'minecraft:packed_mud', name: 'Packed Mud', category: 'Stone', topPattern: stPackedMud, sidePattern: stPackedMud, accentColor: '#8e6a4f', roughness: 0.92 },
    { id: 'minecraft:dripstone_block', name: 'Dripstone Block', category: 'Stone', topPattern: stDripstone, sidePattern: stDripstone, accentColor: '#866b5c', roughness: 0.9 },
    { id: 'minecraft:resin_block', name: 'Resin Block', category: 'Decor', topPattern: stResin, sidePattern: stResin, accentColor: '#df6c1e', roughness: 0.62 },
    { id: 'minecraft:resin_bricks', name: 'Resin Bricks', category: 'Stone', topPattern: stResinBricks, sidePattern: stResinBricks, accentColor: '#cf601b', roughness: 0.74 },
    { id: 'minecraft:chiseled_resin_bricks', name: 'Chiseled Resin Bricks', category: 'Stone', topPattern: stChisResin, sidePattern: stChisResin, accentColor: '#cf601b', roughness: 0.74 },
    { id: 'minecraft:infested_stone', name: 'Infested Stone', category: 'Stone', topPattern: 'stone', sidePattern: 'stone', accentColor: '#7f7f7f', roughness: 0.9 },
    { id: 'minecraft:infested_cobblestone', name: 'Infested Cobblestone', category: 'Stone', topPattern: 'cobblestone', sidePattern: 'cobblestone', accentColor: '#7d7d7d', roughness: 0.94 },
    { id: 'minecraft:infested_stone_bricks', name: 'Infested Stone Bricks', category: 'Stone', topPattern: 'stone_bricks', sidePattern: 'stone_bricks', accentColor: '#7a7a7a', roughness: 0.86 },
    { id: 'minecraft:infested_mossy_stone_bricks', name: 'Infested Mossy Bricks', category: 'Stone', topPattern: 'mossy_stone_bricks', sidePattern: 'mossy_stone_bricks', accentColor: '#737969', roughness: 0.88 },
    { id: 'minecraft:infested_cracked_stone_bricks', name: 'Infested Cracked Bricks', category: 'Stone', topPattern: 'cracked_stone_bricks', sidePattern: 'cracked_stone_bricks', accentColor: '#747474', roughness: 0.92 },
    { id: 'minecraft:infested_chiseled_stone_bricks', name: 'Infested Chiseled Bricks', category: 'Stone', topPattern: stChisStone, sidePattern: stChisStone, accentColor: '#7c7c7c', roughness: 0.86 },
    { id: 'minecraft:infested_deepslate', name: 'Infested Deepslate', category: 'Stone', topPattern: stDeepslateTop, sidePattern: 'deepslate', accentColor: '#505054', roughness: 0.9 },
  ];
  fullExtraStones.forEach(add);

  // Slabs, Stairs & Walls for every stone family
  const stoneFamilies: StoneFamily[] = [
    { id: 'stone', name: 'Stone', texKey: 'stone', accent: '#7f7f7f', hasSlab: true },
    { id: 'smooth_stone', name: 'Smooth Stone', texKey: 'smooth_stone', accent: '#9f9f9f', hasSlab: true },
    { id: 'cobblestone', name: 'Cobblestone', texKey: 'cobblestone', accent: '#7d7d7d', hasSlab: true, hasWall: true },
    { id: 'mossy_cobblestone', name: 'Mossy Cobble', texKey: 'mossy_cobblestone', accent: '#6d7b64', hasSlab: true, hasWall: true },
    { id: 'stone_brick', name: 'Stone Brick', texKey: 'stone_bricks', accent: '#7a7a7a', hasSlab: true, hasWall: true },
    { id: 'mossy_stone_brick', name: 'Mossy Stone Brick', texKey: 'mossy_stone_bricks', accent: '#737969', hasSlab: true, hasWall: true },
    { id: 'granite', name: 'Granite', texKey: 'granite', accent: '#996c59', hasSlab: true, hasWall: true },
    { id: 'polished_granite', name: 'Polished Granite', texKey: stPolGranite, accent: '#9c6e5a', hasSlab: true },
    { id: 'diorite', name: 'Diorite', texKey: 'diorite', accent: '#bababa', hasSlab: true, hasWall: true },
    { id: 'polished_diorite', name: 'Polished Diorite', texKey: stPolDiorite, accent: '#c9c9c9', hasSlab: true },
    { id: 'andesite', name: 'Andesite', texKey: 'andesite', accent: '#888888', hasSlab: true, hasWall: true },
    { id: 'polished_andesite', name: 'Polished Andesite', texKey: stPolAndesite, accent: '#8d8d8d', hasSlab: true },
    { id: 'cobbled_deepslate', name: 'Cobbled Deepslate', texKey: 'cobbled_deepslate', accent: '#4a4a4f', hasSlab: true, hasWall: true },
    { id: 'polished_deepslate', name: 'Polished Deepslate', texKey: stPolDeep, accent: '#48484c', hasStairs: true, hasSlab: true, hasWall: true },
    { id: 'deepslate_brick', name: 'Deepslate Brick', texKey: 'deepslate_bricks', accent: '#48484c', hasSlab: true, hasWall: true },
    { id: 'deepslate_tile', name: 'Deepslate Tile', texKey: 'deepslate_tiles', accent: '#37373c', hasSlab: true, hasWall: true },
    { id: 'tuff', name: 'Tuff', texKey: 'tuff', accent: '#6c6d66', hasStairs: true, hasSlab: true, hasWall: true },
    { id: 'polished_tuff', name: 'Polished Tuff', texKey: stPolTuff, accent: '#6e7068', hasStairs: true, hasSlab: true, hasWall: true },
    { id: 'tuff_brick', name: 'Tuff Brick', texKey: stTuffBrick, accent: '#6b6d65', hasStairs: true, hasSlab: true, hasWall: true },
    { id: 'brick', name: 'Brick', texKey: 'bricks', accent: '#966153', hasSlab: true, hasWall: true },
    { id: 'mud_brick', name: 'Mud Brick', texKey: 'mud_bricks', accent: '#8d6c53', hasSlab: true, hasWall: true },
    { id: 'resin_brick', name: 'Resin Brick', texKey: stResinBricks, accent: '#cf601b', hasStairs: true, hasSlab: true, hasWall: true },
    { id: 'sandstone', name: 'Sandstone', texKey: 'sandstone_side', accent: '#d9d0a0', hasSlab: true, hasWall: true },
    { id: 'smooth_sandstone', name: 'Smooth Sandstone', texKey: stSmoothSand, accent: '#dfd6a8', hasSlab: true },
    { id: 'cut_sandstone', name: 'Cut Sandstone', texKey: stCutSand, accent: '#dbd2a2', hasSlab: true },
    { id: 'red_sandstone', name: 'Red Sandstone', texKey: 'red_sandstone_side', accent: '#b76024', hasSlab: true, hasWall: true },
    { id: 'smooth_red_sandstone', name: 'Smooth Red Sand', texKey: stSmoothRedSand, accent: '#bf682e', hasSlab: true },
    { id: 'cut_red_sandstone', name: 'Cut Red Sand', texKey: stCutRedSand, accent: '#ba6329', hasSlab: true },
    { id: 'prismarine', name: 'Prismarine', texKey: 'prismarine', accent: '#639c97', hasSlab: true, hasWall: true },
    { id: 'prismarine_brick', name: 'Prismarine Brick', texKey: 'prismarine_bricks', accent: '#63ab9e', hasSlab: true },
    { id: 'dark_prismarine', name: 'Dark Prismarine', texKey: 'dark_prismarine', accent: '#335c4d', hasSlab: true },
    { id: 'nether_brick', name: 'Nether Brick', texKey: 'nether_bricks', accent: '#2d161b', hasSlab: true, hasWall: true },
    { id: 'red_nether_brick', name: 'Red Nether Brick', texKey: 'red_nether_bricks', accent: '#480709', hasSlab: true, hasWall: true },
    { id: 'blackstone', name: 'Blackstone', texKey: 'blackstone', accent: '#2a242c', hasSlab: true, hasWall: true },
    { id: 'polished_blackstone', name: 'Polished Blackstone', texKey: 'polished_blackstone', accent: '#353139', hasSlab: true, hasWall: true },
    { id: 'polished_blackstone_brick', name: 'Blackstone Brick', texKey: stPolBlackBricks, accent: '#36323a', hasSlab: true, hasWall: true },
    { id: 'quartz', name: 'Quartz', texKey: 'quartz_block', accent: '#ebe6df', hasSlab: true },
    { id: 'smooth_quartz', name: 'Smooth Quartz', texKey: stSmoothQuartz, accent: '#f0ebe4', hasSlab: true },
    { id: 'end_stone_brick', name: 'End Stone Brick', texKey: 'end_stone_bricks', accent: '#d9dca9', hasSlab: true, hasWall: true },
    { id: 'purpur', name: 'Purpur', texKey: 'purpur_block', accent: '#aa7eaa', hasSlab: true },
  ];

  for (const sf of stoneFamilies) {
    if (sf.hasStairs) {
      add({ id: `minecraft:${sf.id}_stairs`, name: `${sf.name} Stairs`, category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: sf.texKey, sidePattern: sf.texKey, accentColor: sf.accent, roughness: sf.rough ?? 0.85 });
    }
    if (sf.hasSlab) {
      add({ id: `minecraft:${sf.id}_slab`, name: `${sf.name} Slab`, category: 'Slabs', shape: 'slab', topPattern: sf.texKey, sidePattern: sf.texKey, accentColor: sf.accent, roughness: sf.rough ?? 0.85 });
    }
    if (sf.hasWall) {
      add({ id: `minecraft:${sf.id}_wall`, name: `${sf.name} Wall`, category: 'Walls & Fences', shape: 'wall', topPattern: sf.texKey, sidePattern: sf.texKey, accentColor: sf.accent, variantColor: sf.accent, roughness: sf.rough ?? 0.85 });
    }
  }

  // --- 4. COMPLETE COPPER FAMILY (Normal, Exposed, Weathered, Oxidized + Waxed) ---
  for (const st of COPPER_STAGES) {
    const blk = regTex(`ex_cop_b_${st.prefix}`, { kind: 'copper_block', base: st.base, light: st.light, dark: st.dark, seed: 400 + st.name.length });
    const cut = regTex(`ex_cop_c_${st.prefix}`, { kind: 'cut_copper', base: st.base, light: st.light, dark: st.dark, seed: 410 + st.name.length });
    const chi = regTex(`ex_cop_ch_${st.prefix}`, { kind: 'chiseled', base: st.base, light: st.light, dark: st.dark, motif: 'diamond', seed: 420 + st.name.length });
    const grt = regTex(`ex_cop_g_${st.prefix}`, { kind: 'copper_grate', base: st.base, light: st.light, dark: st.dark, seed: 430 + st.name.length });
    const blb = regTex(`ex_cop_blb_${st.prefix}`, { kind: 'copper_bulb', base: st.base, light: st.light, dark: st.dark, lit: true, seed: 440 + st.name.length });
    const trp = regTex(`ex_cop_trp_${st.prefix}`, { kind: 'trapdoor', base: st.base, dark: st.dark, style: 'copper', seed: 450 + st.name.length });
    const dor = regTex(`ex_cop_dor_${st.prefix}`, { kind: 'door', base: st.base, dark: st.dark, style: 'copper', seed: 460 + st.name.length });

    for (const waxed of [false, true]) {
      const wp = waxed ? 'waxed_' : '';
      const wn = waxed ? 'Waxed ' : '';
      const pfx = `${wp}${st.prefix}`;
      const nm = `${wn}${st.name}`;

      add({ id: `minecraft:${pfx}copper_block`, name: `${nm}Copper Block`, category: 'Minerals', topPattern: blk, sidePattern: blk, accentColor: st.base, roughness: st.rough, metalness: st.metal });
      add({ id: `minecraft:${pfx}cut_copper`, name: `${nm}Cut Copper`, category: 'Minerals', topPattern: cut, sidePattern: cut, accentColor: st.base, roughness: st.rough, metalness: st.metal });
      add({ id: `minecraft:${pfx}cut_copper_stairs`, name: `${nm}Cut Copper Stairs`, category: 'Stairs', shape: 'stairs', rotatable: true, topPattern: cut, sidePattern: cut, accentColor: st.base, roughness: st.rough, metalness: st.metal });
      add({ id: `minecraft:${pfx}cut_copper_slab`, name: `${nm}Cut Copper Slab`, category: 'Slabs', shape: 'slab', topPattern: cut, sidePattern: cut, accentColor: st.base, roughness: st.rough, metalness: st.metal });
      add({ id: `minecraft:${pfx}chiseled_copper`, name: `${nm}Chiseled Copper`, category: 'Minerals', topPattern: chi, sidePattern: chi, accentColor: st.base, roughness: st.rough, metalness: st.metal });
      add({ id: `minecraft:${pfx}copper_grate`, name: `${nm}Copper Grate`, category: 'Minerals', transparent: true, topPattern: grt, sidePattern: grt, accentColor: st.base, roughness: st.rough, metalness: st.metal });
      add({ id: `minecraft:${pfx}copper_bulb`, name: `${nm}Copper Bulb`, category: 'Glass & Light', topPattern: blb, sidePattern: blb, accentColor: st.base, roughness: st.rough, metalness: st.metal });
      add({ id: `minecraft:${pfx}copper_door`, name: `${nm}Copper Door`, category: 'Doors', shape: 'door', rotatable: true, doorWindow: true, topPattern: dor, sidePattern: dor, accentColor: st.base, variantColor: st.dark, roughness: st.rough, metalness: st.metal });
      add({ id: `minecraft:${pfx}copper_trapdoor`, name: `${nm}Copper Trapdoor`, category: 'Doors', shape: 'trapdoor', transparent: true, topPattern: trp, sidePattern: trp, accentColor: st.base, variantColor: st.dark, roughness: st.rough, metalness: st.metal });
    }
  }
  const lrKey = regTex('ex_lightning_rod', { kind: 'special', name: 'lightning_rod' });
  add({ id: 'minecraft:lightning_rod', name: 'Lightning Rod', category: 'Redstone', shape: 'rod', topPattern: lrKey, sidePattern: lrKey, accentColor: '#c06b4f', variantColor: '#c06b4f', roughness: 0.35, metalness: 0.72 });

  // --- 5. ALL ORES, DEEPSLATE ORES, RAW BLOCKS & AMETHYST ---
  const oreSpecs: Array<[string, string, 'stone' | 'deepslate' | 'netherrack', string, string, string]> = [
    ['lapis_ore', 'Lapis Ore', 'stone', '#1f449c', '#5e88f5', '#2a58bf'],
    ['copper_ore', 'Copper Ore', 'stone', '#c46c47', '#5eb59a', '#c46c47'],
    ['deepslate_coal_ore', 'Deepslate Coal Ore', 'deepslate', '#262626', '#4a4a4a', '#303033'],
    ['deepslate_iron_ore', 'Deepslate Iron Ore', 'deepslate', '#c99776', '#e6c3ab', '#d8af93'],
    ['deepslate_copper_ore', 'Deepslate Copper Ore', 'deepslate', '#c46c47', '#5eb59a', '#c46c47'],
    ['deepslate_gold_ore', 'Deepslate Gold Ore', 'deepslate', '#d9a41a', '#ffea61', '#f5cb5c'],
    ['deepslate_redstone_ore', 'Deepslate Redstone Ore', 'deepslate', '#a6140c', '#ff473d', '#cf2318'],
    ['deepslate_emerald_ore', 'Deepslate Emerald Ore', 'deepslate', '#14ad4b', '#69ff9c', '#17dd62'],
    ['deepslate_lapis_ore', 'Deepslate Lapis Ore', 'deepslate', '#1f449c', '#5e88f5', '#2a58bf'],
    ['deepslate_diamond_ore', 'Deepslate Diamond Ore', 'deepslate', '#2ab3a9', '#8af7f0', '#67d4ce'],
    ['nether_gold_ore', 'Nether Gold Ore', 'netherrack', '#d9a41a', '#ffea61', '#f5cb5c'],
    ['nether_quartz_ore', 'Nether Quartz Ore', 'netherrack', '#dcd6cc', '#ffffff', '#eae4dc'],
  ];
  oreSpecs.forEach(([id, name, bg, ore, bright, accent], i) => {
    const k = regTex(`ex_ore_${id}`, { kind: 'ore', bg, ore, bright, seed: 500 + i });
    add({ id: `minecraft:${id}`, name, category: bg === 'netherrack' ? 'Nether & End' : 'Minerals', topPattern: k, sidePattern: k, accentColor: accent, roughness: 0.82 });
  });

  const rawBlocks: Array<[string, string, string, string, string]> = [
    ['raw_iron_block', 'Raw Iron Block', '#b0896b', '#d9b598', '#7d5c43'],
    ['raw_copper_block', 'Raw Copper Block', '#b56143', '#db8a6c', '#589c84'],
    ['raw_gold_block', 'Raw Gold Block', '#d9a626', '#fadd64', '#9e7013'],
  ];
  rawBlocks.forEach(([id, name, base, light, dark], i) => {
    const k = regTex(`ex_${id}`, { kind: 'raw_ore', base, light, dark, seed: 540 + i });
    add({ id: `minecraft:${id}`, name, category: 'Minerals', topPattern: k, sidePattern: k, accentColor: base, roughness: 0.6, metalness: 0.45 });
  });

  const adSide = regTex('ex_anc_deb_s', { kind: 'special', name: 'ancient_debris_side' });
  const adTop = regTex('ex_anc_deb_t', { kind: 'special', name: 'ancient_debris_top' });
  add({ id: 'minecraft:ancient_debris', name: 'Ancient Debris', category: 'Nether & End', topPattern: adTop, sidePattern: adSide, bottomPattern: adTop, accentColor: '#5e4239', roughness: 0.78 });
  const budAme = regTex('ex_budding_amethyst', { kind: 'chiseled', base: '#8d65c4', light: '#d6a8ff', dark: '#543285', motif: 'diamond', seed: 550 });
  add({ id: 'minecraft:budding_amethyst', name: 'Budding Amethyst', category: 'Minerals', topPattern: budAme, sidePattern: budAme, accentColor: '#9b71d4', roughness: 0.34 });
  const ameBud = regTex('ex_amethyst_bud', { kind: 'cross_plant', stem: '#734aa8', top: '#a870eb', accent: '#f0ccff', style: 'coral' });
  ['small_amethyst_bud', 'medium_amethyst_bud', 'large_amethyst_bud', 'amethyst_cluster'].forEach((id, i) => {
    add({ id: `minecraft:${id}`, name: id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), category: 'Minerals', shape: 'cross', transparent: true, emissive: i >= 2, emissiveColor: '#b366ff', topPattern: ameBud, sidePattern: ameBud, accentColor: '#a870eb', roughness: 0.3 });
  });
  const heavyKey = regTex('ex_heavy_core', { kind: 'special', name: 'heavy_core' });
  add({ id: 'minecraft:heavy_core', name: 'Heavy Core', category: 'Minerals', shape: 'head', topPattern: heavyKey, sidePattern: heavyKey, accentColor: '#4f545c', variantColor: '#4f545c', roughness: 0.4, metalness: 0.75 });
  const chainKey = regTex('ex_chain', { kind: 'special', name: 'chain' });
  add({ id: 'minecraft:chain', name: 'Chain', category: 'Decor', shape: 'chain', transparent: true, topPattern: chainKey, sidePattern: chainKey, accentColor: '#373e47', variantColor: '#373e47', roughness: 0.45, metalness: 0.78 });

  // --- 6. NATURE, TERRAIN, ICE, SCULK, SPONGE, CORALS, MUSHROOMS & PLANTS ---
  const mycTop = regTex('ex_myc_top', { kind: 'noise', base: '#6f6265', palette: ['#5e5356', '#6f6265', '#7f7175', '#52474a'], seed: 601 });
  const mycSide = regTex('ex_myc_side', { kind: 'grass_overhang', topColors: ['#6f6265', '#7f7175', '#5e5356'], base: 'dirt', seed: 602 });
  add({ id: 'minecraft:mycelium', name: 'Mycelium', category: 'Nature', topPattern: mycTop, sidePattern: mycSide, bottomPattern: 'dirt', accentColor: '#6f6265', roughness: 0.94 });
  const pathTop = regTex('ex_dirt_path_top', { kind: 'special', name: 'dirt_path_top' });
  const pathSide = regTex('ex_dirt_path_side', { kind: 'grass_overhang', topColors: ['#947941', '#a6894d'], base: 'dirt', seed: 603 });
  add({ id: 'minecraft:dirt_path', name: 'Dirt Path', category: 'Nature', topPattern: pathTop, sidePattern: pathSide, bottomPattern: 'dirt', accentColor: '#947941', roughness: 0.92 });
  const farmDry = regTex('ex_farmland_dry', { kind: 'special', name: 'farmland_dry' });
  const farmWet = regTex('ex_farmland_wet', { kind: 'special', name: 'farmland_wet' });
  add({ id: 'minecraft:farmland', name: 'Farmland', category: 'Nature', topPattern: farmDry, sidePattern: 'dirt', bottomPattern: 'dirt', accentColor: '#855c3c', roughness: 0.96 });
  add({ id: 'minecraft:farmland_wet', name: 'Wet Farmland', category: 'Nature', topPattern: farmWet, sidePattern: 'dirt', bottomPattern: 'dirt', accentColor: '#4a2e18', roughness: 0.85 });
  const rooted = regTex('ex_rooted_dirt', { kind: 'special', name: 'rooted_dirt' });
  add({ id: 'minecraft:rooted_dirt', name: 'Rooted Dirt', category: 'Nature', topPattern: rooted, sidePattern: rooted, accentColor: '#866043', roughness: 0.96 });
  const suspSand = regTex('ex_susp_sand', { kind: 'special', name: 'suspicious_sand' });
  const suspGravel = regTex('ex_susp_gravel', { kind: 'special', name: 'suspicious_gravel' });
  add({ id: 'minecraft:suspicious_sand', name: 'Suspicious Sand', category: 'Nature', topPattern: suspSand, sidePattern: suspSand, accentColor: '#dbcf9e', roughness: 0.92 });
  add({ id: 'minecraft:suspicious_gravel', name: 'Suspicious Gravel', category: 'Nature', topPattern: suspGravel, sidePattern: suspGravel, accentColor: '#847f7e', roughness: 0.96 });
  const paleMoss = regTex('ex_pale_moss', { kind: 'noise', base: '#6c7369', palette: ['#5e635c', '#6c7369', '#7d8579', '#525750'], seed: 604 });
  add({ id: 'minecraft:pale_moss_block', name: 'Pale Moss Block', category: 'Nature', topPattern: paleMoss, sidePattern: paleMoss, accentColor: '#6c7369', roughness: 0.94 });
  add({ id: 'minecraft:pale_moss_carpet', name: 'Pale Moss Carpet', category: 'Nature', shape: 'carpet', topPattern: paleMoss, sidePattern: paleMoss, accentColor: '#6c7369', variantColor: '#6c7369', roughness: 0.94 });
  add({ id: 'minecraft:moss_carpet', name: 'Moss Carpet', category: 'Nature', shape: 'carpet', topPattern: 'moss_block', sidePattern: 'moss_block', accentColor: '#596d2f', variantColor: '#596d2f', roughness: 0.94 });
  add({ id: 'minecraft:snow_layer', name: 'Snow Layer', category: 'Nature', shape: 'carpet', topPattern: 'snow', sidePattern: 'snow', accentColor: '#eef5f8', variantColor: '#eef5f8', roughness: 0.88 });
  const powSnow = regTex('ex_powder_snow', { kind: 'special', name: 'powder_snow' });
  const blueIce = regTex('ex_blue_ice', { kind: 'special', name: 'blue_ice' });
  const frostIce = regTex('ex_frosted_ice', { kind: 'special', name: 'frosted_ice' });
  add({ id: 'minecraft:powder_snow', name: 'Powder Snow', category: 'Nature', topPattern: powSnow, sidePattern: powSnow, accentColor: '#f2f7fa', roughness: 0.92 });
  add({ id: 'minecraft:blue_ice', name: 'Blue Ice', category: 'Nature', topPattern: blueIce, sidePattern: blueIce, accentColor: '#74a7fd', roughness: 0.14 });
  add({ id: 'minecraft:frosted_ice', name: 'Frosted Ice', category: 'Nature', transparent: true, opacity: 0.8, topPattern: frostIce, sidePattern: frostIce, accentColor: '#99c4ff', roughness: 0.2 });

  // Sponge, Slime, Honey, Honeycomb, Dried Kelp, Bone, Cactus, Carved Pumpkin, Jack o'Lantern
  const spgDry = regTex('ex_sponge', { kind: 'sponge', wet: false });
  const spgWet = regTex('ex_wet_sponge', { kind: 'sponge', wet: true });
  add({ id: 'minecraft:sponge', name: 'Sponge', category: 'Nature', topPattern: spgDry, sidePattern: spgDry, accentColor: '#c9c44a', roughness: 0.92 });
  add({ id: 'minecraft:wet_sponge', name: 'Wet Sponge', category: 'Nature', topPattern: spgWet, sidePattern: spgWet, accentColor: '#a8a836', roughness: 0.86 });
  const slimeKey = regTex('ex_slime_block', { kind: 'special', name: 'slime_block' });
  const honeyKey = regTex('ex_honey_block', { kind: 'special', name: 'honey_block' });
  const hcKey = regTex('ex_honeycomb', { kind: 'special', name: 'honeycomb' });
  add({ id: 'minecraft:slime_block', name: 'Slime Block', category: 'Redstone', transparent: true, opacity: 0.82, topPattern: slimeKey, sidePattern: slimeKey, accentColor: '#73c65c', roughness: 0.25 });
  add({ id: 'minecraft:honey_block', name: 'Honey Block', category: 'Redstone', transparent: true, opacity: 0.86, topPattern: honeyKey, sidePattern: honeyKey, accentColor: '#f5ae2c', roughness: 0.2 });
  add({ id: 'minecraft:honeycomb_block', name: 'Honeycomb Block', category: 'Decor', topPattern: hcKey, sidePattern: hcKey, accentColor: '#e69f1e', roughness: 0.62 });
  const kelpSide = regTex('ex_dried_kelp_s', { kind: 'special', name: 'dried_kelp_side' });
  const boneS = regTex('ex_bone_s', { kind: 'special', name: 'bone_side' });
  const boneT = regTex('ex_bone_t', { kind: 'special', name: 'bone_top' });
  add({ id: 'minecraft:dried_kelp_block', name: 'Dried Kelp Block', category: 'Decor', topPattern: kelpSide, sidePattern: kelpSide, accentColor: '#2b381b', roughness: 0.92 });
  add({ id: 'minecraft:bone_block', name: 'Bone Block', category: 'Stone', topPattern: boneT, sidePattern: boneS, bottomPattern: boneT, accentColor: '#e3e0d3', roughness: 0.82 });
  const cactS = regTex('ex_cactus_s', { kind: 'special', name: 'cactus_side' });
  const cactT = regTex('ex_cactus_t', { kind: 'special', name: 'cactus_top' });
  add({ id: 'minecraft:cactus', name: 'Cactus', category: 'Plants', shape: 'cactus', topPattern: cactT, sidePattern: cactS, bottomPattern: cactT, accentColor: '#537b2c', roughness: 0.88 });
  const carvedP = regTex('ex_carved_pumpkin', { kind: 'special', name: 'carved_pumpkin' });
  const jackL = regTex('ex_jack_o_lantern', { kind: 'special', name: 'jack_o_lantern' });
  add({ id: 'minecraft:carved_pumpkin', name: 'Carved Pumpkin', category: 'Decor', rotatable: true, topPattern: 'pumpkin_top', sidePattern: 'pumpkin_side', frontPattern: carvedP, bottomPattern: 'pumpkin_top', accentColor: '#d27b1d', roughness: 0.84 });
  add({ id: 'minecraft:lit_pumpkin', name: "Jack o'Lantern", category: 'Glass & Light', rotatable: true, emissive: true, emissiveColor: '#ffa826', topPattern: 'pumpkin_top', sidePattern: 'pumpkin_side', frontPattern: jackL, bottomPattern: 'pumpkin_top', accentColor: '#ffbf36', roughness: 0.78 });

  // Sculk family
  const sculkB = regTex('ex_sculk_b', { kind: 'sculk', variant: 'base' });
  const sculkCT = regTex('ex_sculk_ct', { kind: 'sculk', variant: 'catalyst_top' });
  const sculkCS = regTex('ex_sculk_cs', { kind: 'sculk', variant: 'catalyst_side' });
  const sculkST = regTex('ex_sculk_st', { kind: 'sculk', variant: 'sensor_top' });
  add({ id: 'minecraft:sculk', name: 'Sculk', category: 'Nature', topPattern: sculkB, sidePattern: sculkB, accentColor: '#0b2229', roughness: 0.86 });
  add({ id: 'minecraft:sculk_catalyst', name: 'Sculk Catalyst', category: 'Nature', emissive: true, emissiveColor: '#1fd6cb', topPattern: sculkCT, sidePattern: sculkCS, accentColor: '#0d262e', roughness: 0.78 });
  add({ id: 'minecraft:sculk_sensor', name: 'Sculk Sensor', category: 'Redstone', shape: 'slab', emissive: true, emissiveColor: '#1fd6cb', topPattern: sculkST, sidePattern: sculkCS, accentColor: '#133944', roughness: 0.75 });
  add({ id: 'minecraft:calibrated_sculk_sensor', name: 'Calibrated Sculk Sensor', category: 'Redstone', shape: 'slab', emissive: true, emissiveColor: '#b04cff', topPattern: sculkST, sidePattern: sculkCS, accentColor: '#5c3c8a', roughness: 0.72 });
  add({ id: 'minecraft:sculk_shrieker', name: 'Sculk Shrieker', category: 'Nature', shape: 'slab', topPattern: sculkCT, sidePattern: sculkCS, accentColor: '#133944', roughness: 0.78 });
  add({ id: 'minecraft:sculk_vein', name: 'Sculk Vein', category: 'Nature', shape: 'carpet', transparent: true, topPattern: sculkB, sidePattern: sculkB, accentColor: '#29dfd2', variantColor: '#104a54', roughness: 0.82 });

  // Nether & End additions
  const crimNylT = regTex('ex_crim_nyl_t', { kind: 'noise', base: '#821f1e', palette: ['#6b1716', '#821f1e', '#a32827', '#5c1413'], seed: 640 });
  const crimNylS = regTex('ex_crim_nyl_s', { kind: 'grass_overhang', topColors: ['#821f1e', '#a32827', '#6b1716'], base: 'netherrack', seed: 641 });
  const warpNylT = regTex('ex_warp_nyl_t', { kind: 'noise', base: '#2b736b', palette: ['#1d5e57', '#2b736b', '#38968b', '#174d47'], seed: 642 });
  const warpNylS = regTex('ex_warp_nyl_s', { kind: 'grass_overhang', topColors: ['#2b736b', '#38968b', '#1d5e57'], base: 'netherrack', seed: 643 });
  const nWartBlk = regTex('ex_nether_wart_blk', { kind: 'noise', base: '#750c0e', palette: ['#5e090b', '#750c0e', '#8f1215', '#4c0708'], seed: 644 });
  const wWartBlk = regTex('ex_warped_wart_blk', { kind: 'noise', base: '#167873', palette: ['#11635f', '#167873', '#1f968f', '#0d4f4c'], seed: 645 });
  const sSoil = regTex('ex_soul_soil', { kind: 'special', name: 'soul_soil' });
  const shroom = regTex('ex_shroomlight', { kind: 'special', name: 'shroomlight' });
  const fgO = regTex('ex_frog_ochre', { kind: 'special', name: 'froglight_ochre' });
  const fgV = regTex('ex_frog_verdant', { kind: 'special', name: 'froglight_verdant' });
  const fgP = regTex('ex_frog_pearl', { kind: 'special', name: 'froglight_pearlescent' });
  const chPlant = regTex('ex_chorus_plant', { kind: 'special', name: 'chorus_plant' });
  const chFlow = regTex('ex_chorus_flower', { kind: 'special', name: 'chorus_flower' });
  const dragEgg = regTex('ex_dragon_egg', { kind: 'special', name: 'dragon_egg' });
  const epfT = regTex('ex_epf_t', { kind: 'special', name: 'end_portal_frame_top' });
  const epfS = regTex('ex_epf_s', { kind: 'special', name: 'end_portal_frame_side' });
  const endRodK = regTex('ex_end_rod', { kind: 'noise', base: '#f0e8ef', spread: 10, seed: 646 });
  const nPort = regTex('ex_nether_portal', { kind: 'special', name: 'nether_portal' });
  const ePort = regTex('ex_end_portal', { kind: 'special', name: 'end_portal' });

  add({ id: 'minecraft:crimson_nylium', name: 'Crimson Nylium', category: 'Nether & End', topPattern: crimNylT, sidePattern: crimNylS, bottomPattern: 'netherrack', accentColor: '#821f1e', roughness: 0.92 });
  add({ id: 'minecraft:warped_nylium', name: 'Warped Nylium', category: 'Nether & End', topPattern: warpNylT, sidePattern: warpNylS, bottomPattern: 'netherrack', accentColor: '#2b736b', roughness: 0.92 });
  add({ id: 'minecraft:nether_wart_block', name: 'Nether Wart Block', category: 'Nether & End', topPattern: nWartBlk, sidePattern: nWartBlk, accentColor: '#750c0e', roughness: 0.92 });
  add({ id: 'minecraft:warped_wart_block', name: 'Warped Wart Block', category: 'Nether & End', topPattern: wWartBlk, sidePattern: wWartBlk, accentColor: '#167873', roughness: 0.92 });
  add({ id: 'minecraft:soul_soil', name: 'Soul Soil', category: 'Nether & End', topPattern: sSoil, sidePattern: sSoil, accentColor: '#4b392e', roughness: 0.96 });
  add({ id: 'minecraft:shroomlight', name: 'Shroomlight', category: 'Glass & Light', emissive: true, emissiveColor: '#f2993d', topPattern: shroom, sidePattern: shroom, accentColor: '#f2993d', roughness: 0.7 });
  add({ id: 'minecraft:ochre_froglight', name: 'Ochre Froglight', category: 'Glass & Light', emissive: true, emissiveColor: '#f5dc78', topPattern: fgO, sidePattern: fgO, accentColor: '#f5e08f', roughness: 0.55 });
  add({ id: 'minecraft:verdant_froglight', name: 'Verdant Froglight', category: 'Glass & Light', emissive: true, emissiveColor: '#a6e89b', topPattern: fgV, sidePattern: fgV, accentColor: '#b8e8b0', roughness: 0.55 });
  add({ id: 'minecraft:pearlescent_froglight', name: 'Pearlescent Froglight', category: 'Glass & Light', emissive: true, emissiveColor: '#e6b8dc', topPattern: fgP, sidePattern: fgP, accentColor: '#e6cce0', roughness: 0.55 });
  add({ id: 'minecraft:end_rod', name: 'End Rod', category: 'Glass & Light', shape: 'end_rod', emissive: true, emissiveColor: '#ffffff', topPattern: endRodK, sidePattern: endRodK, accentColor: '#f0e8ef', variantColor: '#f0e8ef', roughness: 0.3 });
  add({ id: 'minecraft:chorus_plant', name: 'Chorus Plant', category: 'Nether & End', topPattern: chPlant, sidePattern: chPlant, accentColor: '#5a365a', roughness: 0.88 });
  add({ id: 'minecraft:chorus_flower', name: 'Chorus Flower', category: 'Nether & End', topPattern: chFlow, sidePattern: chFlow, accentColor: '#a689a6', roughness: 0.85 });
  add({ id: 'minecraft:dragon_egg', name: 'Dragon Egg', category: 'Nether & End', shape: 'head', topPattern: dragEgg, sidePattern: dragEgg, accentColor: '#1e102e', variantColor: '#170d24', roughness: 0.7 });
  add({ id: 'minecraft:end_portal_frame', name: 'End Portal Frame', category: 'Nether & End', shape: 'slab', topPattern: epfT, sidePattern: epfS, accentColor: '#4f7a6d', roughness: 0.72 });
  add({ id: 'minecraft:portal', name: 'Nether Portal', category: 'Nether & End', transparent: true, opacity: 0.78, emissive: true, emissiveColor: '#8d36f2', topPattern: nPort, sidePattern: nPort, accentColor: '#7329d9', roughness: 0.2 });
  add({ id: 'minecraft:end_portal', name: 'End Portal', category: 'Nether & End', shape: 'carpet', emissive: true, emissiveColor: '#1f7a73', topPattern: ePort, sidePattern: ePort, accentColor: '#06060a', variantColor: '#0a1414', roughness: 0.1 });

  // Mushroom blocks
  const redMushBlk = regTex('ex_red_mush_blk', { kind: 'mushroom_block', color: '#c42e29', spots: '#e8e0d5', seed: 650 });
  const brownMushBlk = regTex('ex_brown_mush_blk', { kind: 'mushroom_block', color: '#946e52', seed: 651 });
  const mushStem = regTex('ex_mush_stem', { kind: 'mushroom_block', color: '#cbbca1', stem: true, seed: 652 });
  add({ id: 'minecraft:red_mushroom_block', name: 'Red Mushroom Block', category: 'Nature', topPattern: redMushBlk, sidePattern: redMushBlk, accentColor: '#c42e29', roughness: 0.9 });
  add({ id: 'minecraft:brown_mushroom_block', name: 'Brown Mushroom Block', category: 'Nature', topPattern: brownMushBlk, sidePattern: brownMushBlk, accentColor: '#946e52', roughness: 0.9 });
  add({ id: 'minecraft:mushroom_stem', name: 'Mushroom Stem', category: 'Nature', topPattern: mushStem, sidePattern: mushStem, accentColor: '#cbbca1', roughness: 0.9 });

  // Flowers, Tall Flowers, Grasses, Mushrooms, Vines, Dripstone, Bamboo, Sugar Cane, Kelp, Cobweb
  const plants: Array<[string, string, string, string, string, 'flower' | 'tulip' | 'tall' | 'sapling' | 'grass' | 'fern' | 'mushroom' | 'fungus' | 'bush' | 'cane' | 'kelp' | 'cobweb' | 'vine' | 'roots' | 'bamboo' | 'dripstone' | 'torchflower' | 'lily' | 'rose', Exclude<BlockCategory, 'All'>?]> = [
    ['dandelion', 'Dandelion', '#4e8a29', '#f7da33', '#fff48f', 'flower'],
    ['poppy', 'Poppy', '#4e8a29', '#e32b2b', '#4a1b1b', 'flower'],
    ['blue_orchid', 'Blue Orchid', '#4e8a29', '#2bb8e3', '#a6edff', 'flower'],
    ['allium', 'Allium', '#4e8a29', '#b86be3', '#f0d6ff', 'flower'],
    ['azure_bluet', 'Azure Bluet', '#4e8a29', '#e8eef2', '#f7da33', 'flower'],
    ['red_tulip', 'Red Tulip', '#4e8a29', '#cf2b2b', '#f2665c', 'tulip'],
    ['orange_tulip', 'Orange Tulip', '#4e8a29', '#e87e24', '#ffbd69', 'tulip'],
    ['white_tulip', 'White Tulip', '#4e8a29', '#e8ecee', '#c9d1d6', 'tulip'],
    ['pink_tulip', 'Pink Tulip', '#4e8a29', '#eb8fb5', '#ffd6e6', 'tulip'],
    ['oxeye_daisy', 'Oxeye Daisy', '#4e8a29', '#f0f4f5', '#f5cb2f', 'flower'],
    ['cornflower', 'Cornflower', '#4e8a29', '#3f6fe3', '#23429c', 'flower'],
    ['lily_of_the_valley', 'Lily of the Valley', '#4e8a29', '#f2f5f7', '#d8e3e8', 'flower'],
    ['wither_rose', 'Wither Rose', '#292929', '#1c1a1c', '#453f42', 'flower'],
    ['torchflower', 'Torchflower', '#4e8a29', '#f5761a', '#ffda47', 'torchflower'],
    ['closed_eyeblossom', 'Closed Eyeblossom', '#4a4742', '#6e6a63', '#3b3835', 'flower'],
    ['open_eyeblossom', 'Open Eyeblossom', '#4a4742', '#e87e24', '#ffd04d', 'flower'],
    ['sunflower', 'Sunflower', '#4e8a29', '#f7ca1e', '#6e4c1e', 'tall'],
    ['lilac', 'Lilac', '#4e8a29', '#c299d9', '#edd9f7', 'tall'],
    ['rose_bush', 'Rose Bush', '#3f7322', '#c92424', '#ff6969', 'rose'],
    ['peony', 'Peony', '#4e8a29', '#ed9cc0', '#ffdbf0', 'tall'],
    ['pitcher_plant', 'Pitcher Plant', '#4e8a29', '#39a399', '#e68c5c', 'tall'],
    ['short_grass', 'Short Grass', '#4f8a2a', '#6ca840', '#84bd55', 'grass'],
    ['tall_grass', 'Tall Grass', '#4f8a2a', '#6ca840', '#84bd55', 'tall'],
    ['fern', 'Fern', '#3e7323', '#529132', '#6bad47', 'fern'],
    ['large_fern', 'Large Fern', '#3e7323', '#529132', '#6bad47', 'fern'],
    ['dead_bush', 'Dead Bush', '#6e502f', '#8c6b43', '#4f381f', 'bush'],
    ['brown_mushroom', 'Brown Mushroom', '#b89f82', '#8f6c4e', '#a88463', 'mushroom'],
    ['red_mushroom', 'Red Mushroom', '#d9d0c1', '#d92b2b', '#ffffff', 'mushroom'],
    ['crimson_roots', 'Crimson Roots', '#781d25', '#a82a34', '#cf4853', 'roots', 'Nether & End'],
    ['warped_roots', 'Warped Roots', '#166b64', '#26a399', '#52d6cb', 'roots', 'Nether & End'],
    ['nether_sprouts', 'Nether Sprouts', '#19665e', '#2da69a', '#52d6cb', 'grass', 'Nether & End'],
    ['sugar_cane', 'Sugar Cane', '#629e40', '#8fd164', '#4d8230', 'cane'],
    ['bamboo', 'Bamboo', '#53822c', '#76ab41', '#3d631d', 'bamboo'],
    ['kelp', 'Kelp', '#3d6e28', '#528f37', '#2b521a', 'kelp'],
    ['seagrass', 'Seagrass', '#2d7540', '#40a35a', '#1e542c', 'grass'],
    ['web', 'Cobweb', '#d8dee0', '#eef2f5', '#ffffff', 'cobweb', 'Decor'],
    ['vine', 'Vines', '#386b24', '#4f8f34', '#284f19', 'vine'],
    ['cave_vines', 'Glow Berries', '#3c6e2c', '#54913e', '#ffbe3b', 'vine'],
    ['weeping_vines', 'Weeping Vines', '#75151a', '#a32127', '#cf383f', 'vine', 'Nether & End'],
    ['twisting_vines', 'Twisting Vines', '#156b64', '#24998f', '#42d1c4', 'vine', 'Nether & End'],
    ['pointed_dripstone', 'Pointed Dripstone', '#6e584c', '#8c7263', '#a68b7c', 'dripstone', 'Stone'],
    ['hanging_roots', 'Hanging Roots', '#785a40', '#a37e5c', '#5c432e', 'roots'],
    ['spore_blossom', 'Spore Blossom', '#4f8a29', '#e07ca8', '#fff29c', 'flower'],
    ['small_dripleaf', 'Small Dripleaf', '#437528', '#68a642', '#355c1f', 'sapling'],
    ['big_dripleaf', 'Big Dripleaf', '#437528', '#68a642', '#355c1f', 'sapling'],
    ['sweet_berry_bush', 'Sweet Berry Bush', '#2e5c24', '#468238', '#bd1c27', 'bush'],
    ['waterlily', 'Lily Pad', '#2e6e24', '#49993a', '#1f4f18', 'lily'],
    ['pale_hanging_moss', 'Pale Hanging Moss', '#666e64', '#7d857b', '#525951', 'vine'],
    ['nether_wart', 'Nether Wart', '#6e1416', '#9e1c1f', '#cc2d31', 'roots', 'Nether & End'],
    ['wheat', 'Wheat Crop', '#7a9e33', '#d9be4c', '#f2dc79', 'grass'],
    ['carrots', 'Carrot Crop', '#4d8a2c', '#69ad42', '#eb7e1e', 'roots'],
    ['potatoes', 'Potato Crop', '#4d8a2c', '#69ad42', '#d1a85e', 'roots'],
    ['beetroots', 'Beetroot Crop', '#4d8a2c', '#a3283d', '#69ad42', 'roots'],
  ];
  plants.forEach(([id, name, stem, top, accent, style, cat]) => {
    const k = regTex(`ex_plant_${id}`, { kind: 'cross_plant', stem, top, accent, style });
    add({ id: `minecraft:${id}`, name, category: cat ?? 'Plants', shape: style === 'lily' ? 'carpet' : 'cross', transparent: true, topPattern: k, sidePattern: k, accentColor: top, variantColor: top, roughness: 0.88 });
  });

  // Ground overlays: Pink Petals, Glow Lichen, Resin Clump, Sea Pickle, Turtle Egg, Frogspawn, Sniffer Egg
  const ppK = regTex('ex_pink_petals', { kind: 'special', name: 'pink_petals' });
  add({ id: 'minecraft:pink_petals', name: 'Pink Petals', category: 'Plants', shape: 'carpet', transparent: true, topPattern: ppK, sidePattern: ppK, accentColor: '#f5b5cb', variantColor: '#f5b5cb', roughness: 0.85 });
  const glK = regTex('ex_glow_lichen', { kind: 'special', name: 'glow_lichen' });
  add({ id: 'minecraft:glow_lichen', name: 'Glow Lichen', category: 'Glass & Light', shape: 'carpet', transparent: true, emissive: true, emissiveColor: '#78d4a2', topPattern: glK, sidePattern: glK, accentColor: '#8ad4ac', variantColor: '#6f8f7b', roughness: 0.8 });
  const rcK = regTex('ex_resin_clump', { kind: 'special', name: 'resin_clump' });
  add({ id: 'minecraft:resin_clump', name: 'Resin Clump', category: 'Decor', shape: 'carpet', transparent: true, topPattern: rcK, sidePattern: rcK, accentColor: '#e06c1b', variantColor: '#e06c1b', roughness: 0.6 });
  const spK = regTex('ex_sea_pickle', { kind: 'special', name: 'sea_pickle' });
  add({ id: 'minecraft:sea_pickle', name: 'Sea Pickle', category: 'Glass & Light', shape: 'candle', emissive: true, emissiveColor: '#b5f598', topPattern: spK, sidePattern: spK, accentColor: '#6e8c45', variantColor: '#6e8c45', roughness: 0.65 });
  const teK = regTex('ex_turtle_egg', { kind: 'special', name: 'turtle_egg' });
  add({ id: 'minecraft:turtle_egg', name: 'Turtle Egg', category: 'Nature', shape: 'head', topPattern: teK, sidePattern: teK, accentColor: '#ebe8dc', variantColor: '#ebe8dc', roughness: 0.72 });
  const seK = regTex('ex_sniffer_egg', { kind: 'noise', base: '#a64d3f', palette: ['#913c31', '#a64d3f', '#6b9452', '#ba5d4d'], seed: 675 });
  add({ id: 'minecraft:sniffer_egg', name: 'Sniffer Egg', category: 'Nature', shape: 'head', topPattern: seK, sidePattern: seK, accentColor: '#a64d3f', variantColor: '#a64d3f', roughness: 0.8 });
  const fsK = regTex('ex_frogspawn', { kind: 'noise', base: '#6e6359', palette: ['#574e47', '#6e6359', '#38302b', '#b8a99e'], seed: 676 });
  add({ id: 'minecraft:frogspawn', name: 'Frogspawn', category: 'Nature', shape: 'carpet', transparent: true, topPattern: fsK, sidePattern: fsK, accentColor: '#6e6359', variantColor: '#6e6359', roughness: 0.6 });

  // All 5 Corals × (Block, Coral, Fan) × (Alive + Dead) = 30 blocks!
  const corals: Array<[string, string, string, string]> = [
    ['tube', 'Tube', '#3158cf', '#5c85ff'],
    ['brain', 'Brain', '#cf5c9d', '#ff8fcf'],
    ['bubble', 'Bubble', '#9e1c9e', '#d647d6'],
    ['fire', 'Fire', '#c72630', '#ff5964'],
    ['horn', 'Horn', '#d4c328', '#ffef5c'],
  ];
  for (const [cid, cname, col, hi] of corals) {
    for (const dead of [false, true]) {
      const dp = dead ? 'dead_' : '';
      const dn = dead ? 'Dead ' : '';
      const cBase = dead ? '#7a7775' : col;
      const cHi = dead ? '#999592' : hi;
      const bk = regTex(`ex_cor_b_${dp}${cid}`, { kind: 'noise', base: cBase, palette: [cBase, cHi, dead ? '#63605e' : col], spread: 34, seed: 700 + cname.length + (dead ? 50 : 0) });
      const pk = regTex(`ex_cor_p_${dp}${cid}`, { kind: 'cross_plant', stem: cBase, top: cBase, accent: cHi, style: 'coral' });
      const fk = regTex(`ex_cor_f_${dp}${cid}`, { kind: 'cross_plant', stem: cBase, top: cBase, accent: cHi, style: 'coral_fan' });
      add({ id: `minecraft:${dp}${cid}_coral_block`, name: `${dn}${cname} Coral Block`, category: 'Nature', topPattern: bk, sidePattern: bk, accentColor: cBase, roughness: 0.88 });
      add({ id: `minecraft:${dp}${cid}_coral`, name: `${dn}${cname} Coral`, category: 'Plants', shape: 'cross', transparent: true, topPattern: pk, sidePattern: pk, accentColor: cBase, roughness: 0.88 });
      add({ id: `minecraft:${dp}${cid}_coral_fan`, name: `${dn}${cname} Coral Fan`, category: 'Plants', shape: 'cross', transparent: true, topPattern: fk, sidePattern: fk, accentColor: cBase, roughness: 0.88 });
    }
  }

  // --- 7. WORKSTATIONS, RAILS, UTILITY, REDSTONE, SKULLS & TECHNICAL BLOCKS ---
  const mkSpec = (name: string) => regTex(`ex_sp_${name}`, { kind: 'special', name });
  const barrelS = mkSpec('barrel_side');
  const barrelT = mkSpec('barrel_top');
  const blastF = mkSpec('blast_furnace_front');
  const smokerF = mkSpec('smoker_front');
  const cartoT = mkSpec('cartography_top');
  const fletchT = mkSpec('fletching_top');
  const smithT = mkSpec('smithing_top');
  const loomF = mkSpec('loom_front');
  const cutT = mkSpec('stonecutter_top');
  const compS = mkSpec('composter_side');
  const chBook = mkSpec('chiseled_bookshelf');
  const enchT = mkSpec('enchanting_top');
  const enchS = mkSpec('enchanting_side');
  const jukeT = mkSpec('jukebox_top');
  const noteK = mkSpec('note_block');
  const beaconK = mkSpec('beacon');
  const eChestF = mkSpec('ender_chest_front');
  const respS = mkSpec('respawn_anchor_side');
  const respT = mkSpec('respawn_anchor_top');
  const lodeS = mkSpec('lodestone_side');
  const craftF = mkSpec('crafter_front');
  const spawnK = mkSpec('spawner');
  const tSpawnK = mkSpec('trial_spawner');
  const vaultK = mkSpec('vault');
  const beehiveF = mkSpec('beehive_front');
  const beeNestF = mkSpec('bee_nest_front');
  const caulK = mkSpec('cauldron_side');
  const anvilK = mkSpec('anvil');
  const ladderK = mkSpec('ladder');
  const scafT = mkSpec('scaffolding_top');
  const scafS = mkSpec('scaffolding_side');
  const campK = mkSpec('campfire_log');
  const cakeT = mkSpec('cake_top');
  const cakeS = mkSpec('cake_side');
  const creakK = mkSpec('creaking_heart');
  const grindK = mkSpec('grindstone');
  const bellK = mkSpec('bell');
  const ironTrap = regTex('ex_iron_trapdoor', { kind: 'trapdoor', base: '#cfd4db', dark: '#8d9299', style: 'iron', seed: 777 });
  const dayTop = regTex('ex_daylight_top', { kind: 'chiseled', base: '#d4c39e', light: '#f2ead0', dark: '#70654e', motif: 'grid', seed: 778 });
  const redLampOn = regTex('ex_redstone_lamp_on', { kind: 'copper_bulb', base: '#b87638', light: '#ffd994', dark: '#472a13', lit: true, seed: 779 });

  const utils: BlockDefinition[] = [
    { id: 'minecraft:barrel', name: 'Barrel', category: 'Decor', rotatable: true, topPattern: barrelT, sidePattern: barrelS, bottomPattern: barrelT, accentColor: '#87643b', roughness: 0.84 },
    { id: 'minecraft:trapped_chest', name: 'Trapped Chest', category: 'Redstone', shape: 'chest', rotatable: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#b0642e', roughness: 0.8 },
    { id: 'minecraft:ender_chest', name: 'Ender Chest', category: 'Nether & End', shape: 'chest', rotatable: true, topPattern: eChestF, sidePattern: eChestF, frontPattern: eChestF, accentColor: '#1c3336', roughness: 0.5 },
    { id: 'minecraft:blast_furnace', name: 'Blast Furnace', category: 'Decor', rotatable: true, topPattern: 'smooth_stone', sidePattern: 'furnace_side', frontPattern: blastF, accentColor: '#6e6e72', roughness: 0.72 },
    { id: 'minecraft:smoker', name: 'Smoker', category: 'Decor', rotatable: true, topPattern: 'oak_log_top', sidePattern: 'furnace_side', frontPattern: smokerF, accentColor: '#5c4e3e', roughness: 0.88 },
    { id: 'minecraft:cartography_table', name: 'Cartography Table', category: 'Decor', topPattern: cartoT, sidePattern: 'dark_oak_planks', accentColor: '#6e4e2e', roughness: 0.82 },
    { id: 'minecraft:fletching_table', name: 'Fletching Table', category: 'Decor', topPattern: fletchT, sidePattern: 'birch_planks', accentColor: '#c9b683', roughness: 0.82 },
    { id: 'minecraft:smithing_table', name: 'Smithing Table', category: 'Decor', topPattern: smithT, sidePattern: 'dark_oak_planks', accentColor: '#393a40', roughness: 0.65 },
    { id: 'minecraft:loom', name: 'Loom', category: 'Decor', rotatable: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', frontPattern: loomF, accentColor: '#9c7849', roughness: 0.82 },
    { id: 'minecraft:stonecutter_block', name: 'Stonecutter', category: 'Decor', shape: 'slab', topPattern: cutT, sidePattern: 'smooth_stone', accentColor: '#a8a69e', roughness: 0.75 },
    { id: 'minecraft:grindstone', name: 'Grindstone', category: 'Decor', shape: 'anvil', topPattern: grindK, sidePattern: grindK, accentColor: '#8c8c8c', variantColor: '#8c8c8c', roughness: 0.82 },
    { id: 'minecraft:composter', name: 'Composter', category: 'Decor', shape: 'cauldron', topPattern: compS, sidePattern: compS, accentColor: '#73502b', variantColor: '#73502b', roughness: 0.86 },
    { id: 'minecraft:lectern', name: 'Lectern', category: 'Decor', shape: 'anvil', rotatable: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', accentColor: '#a2824e', variantColor: '#a2824e', roughness: 0.82 },
    { id: 'minecraft:chiseled_bookshelf', name: 'Chiseled Bookshelf', category: 'Decor', rotatable: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', frontPattern: chBook, accentColor: '#8c693e', roughness: 0.82 },
    { id: 'minecraft:enchanting_table', name: 'Enchanting Table', category: 'Decor', shape: 'slab', topPattern: enchT, sidePattern: enchS, accentColor: '#4c2654', roughness: 0.5 },
    { id: 'minecraft:brewing_stand', name: 'Brewing Stand', category: 'Decor', shape: 'end_rod', topPattern: 'gold_block', sidePattern: 'cobblestone', accentColor: '#c9a632', variantColor: '#e6be3a', roughness: 0.55 },
    { id: 'minecraft:cauldron', name: 'Cauldron', category: 'Decor', shape: 'cauldron', topPattern: caulK, sidePattern: caulK, accentColor: '#404045', variantColor: '#404045', roughness: 0.45, metalness: 0.7 },
    { id: 'minecraft:anvil', name: 'Anvil', category: 'Decor', shape: 'anvil', rotatable: true, topPattern: anvilK, sidePattern: anvilK, accentColor: '#444447', variantColor: '#444447', roughness: 0.42, metalness: 0.78 },
    { id: 'minecraft:chipped_anvil', name: 'Chipped Anvil', category: 'Decor', shape: 'anvil', rotatable: true, topPattern: anvilK, sidePattern: anvilK, accentColor: '#3f3f42', variantColor: '#3f3f42', roughness: 0.48, metalness: 0.72 },
    { id: 'minecraft:damaged_anvil', name: 'Damaged Anvil', category: 'Decor', shape: 'anvil', rotatable: true, topPattern: anvilK, sidePattern: anvilK, accentColor: '#38383b', variantColor: '#38383b', roughness: 0.55, metalness: 0.65 },
    { id: 'minecraft:bell', name: 'Bell', category: 'Decor', shape: 'lantern', topPattern: bellK, sidePattern: bellK, accentColor: '#f2c738', variantColor: '#f2c738', roughness: 0.28, metalness: 0.82 },
    { id: 'minecraft:noteblock', name: 'Note Block', category: 'Redstone', topPattern: noteK, sidePattern: noteK, accentColor: '#69412d', roughness: 0.82 },
    { id: 'minecraft:jukebox', name: 'Jukebox', category: 'Decor', topPattern: jukeT, sidePattern: noteK, accentColor: '#69412d', roughness: 0.82 },
    { id: 'minecraft:beehive', name: 'Beehive', category: 'Decor', rotatable: true, topPattern: 'oak_planks', sidePattern: 'oak_planks', frontPattern: beehiveF, accentColor: '#b89456', roughness: 0.84 },
    { id: 'minecraft:bee_nest', name: 'Bee Nest', category: 'Nature', rotatable: true, topPattern: 'yellow_wool', sidePattern: 'yellow_wool', frontPattern: beeNestF, accentColor: '#d6b04d', roughness: 0.88 },
    { id: 'minecraft:beacon', name: 'Beacon', category: 'Glass & Light', transparent: true, emissive: true, emissiveColor: '#80f7f2', topPattern: beaconK, sidePattern: beaconK, accentColor: '#6cf7f2', roughness: 0.15 },
    { id: 'minecraft:conduit', name: 'Conduit', category: 'Glass & Light', shape: 'head', emissive: true, emissiveColor: '#52f0ff', topPattern: beaconK, sidePattern: beaconK, accentColor: '#6ed4e0', variantColor: '#85b3b8', roughness: 0.35 },
    { id: 'minecraft:respawn_anchor', name: 'Respawn Anchor', category: 'Nether & End', emissive: true, emissiveColor: '#9b30ff', topPattern: respT, sidePattern: respS, accentColor: '#4c2673', roughness: 0.55 },
    { id: 'minecraft:lodestone', name: 'Lodestone', category: 'Decor', topPattern: lodeS, sidePattern: lodeS, accentColor: '#949399', roughness: 0.5, metalness: 0.35 },
    { id: 'minecraft:crafter', name: 'Crafter', category: 'Redstone', rotatable: true, verticalRotatable: true, topPattern: 'smooth_stone', sidePattern: 'furnace_side', frontPattern: craftF, accentColor: '#6b6d73', roughness: 0.72 },
    { id: 'minecraft:mob_spawner', name: 'Monster Spawner', category: 'Decor', transparent: true, topPattern: spawnK, sidePattern: spawnK, accentColor: '#24313d', roughness: 0.5, metalness: 0.6 },
    { id: 'minecraft:trial_spawner', name: 'Trial Spawner', category: 'Decor', transparent: true, emissive: true, emissiveColor: '#eb8f34', topPattern: tSpawnK, sidePattern: tSpawnK, accentColor: '#38464a', roughness: 0.5, metalness: 0.65 },
    { id: 'minecraft:vault', name: 'Vault', category: 'Decor', rotatable: true, emissive: true, emissiveColor: '#ffba38', topPattern: vaultK, sidePattern: vaultK, accentColor: '#38464d', roughness: 0.45, metalness: 0.7 },
    { id: 'minecraft:creaking_heart', name: 'Creaking Heart', category: 'Nature', emissive: true, emissiveColor: '#eb7d1c', topPattern: creakK, sidePattern: creakK, accentColor: '#eb7d1c', roughness: 0.85 },
    { id: 'minecraft:iron_trapdoor', name: 'Iron Trapdoor', category: 'Doors', shape: 'trapdoor', transparent: true, topPattern: ironTrap, sidePattern: ironTrap, accentColor: '#cfd4db', variantColor: '#8d9299', roughness: 0.3, metalness: 0.72 },
    { id: 'minecraft:daylight_detector', name: 'Daylight Detector', category: 'Redstone', shape: 'slab', topPattern: dayTop, sidePattern: 'oak_planks', accentColor: '#d4c39e', roughness: 0.58 },
    { id: 'minecraft:daylight_detector_inverted', name: 'Inverted Daylight Sensor', category: 'Redstone', shape: 'slab', topPattern: 'tinted_glass', sidePattern: 'oak_planks', accentColor: '#5c6b80', roughness: 0.55 },
    { id: 'minecraft:lit_redstone_lamp', name: 'Redstone Lamp (Lit)', category: 'Glass & Light', emissive: true, emissiveColor: '#ffbe4d', topPattern: redLampOn, sidePattern: redLampOn, accentColor: '#ffd994', roughness: 0.5 },
    { id: 'minecraft:rail', name: 'Rail', category: 'Redstone', shape: 'rail', transparent: true, topPattern: mkSpec('rail'), sidePattern: mkSpec('rail'), accentColor: '#9ba1a8', roughness: 0.5 },
    { id: 'minecraft:golden_rail', name: 'Powered Rail', category: 'Redstone', shape: 'rail', transparent: true, topPattern: mkSpec('powered_rail'), sidePattern: mkSpec('powered_rail'), accentColor: '#d9a429', roughness: 0.4 },
    { id: 'minecraft:detector_rail', name: 'Detector Rail', category: 'Redstone', shape: 'rail', transparent: true, topPattern: mkSpec('detector_rail'), sidePattern: mkSpec('detector_rail'), accentColor: '#b34d4d', roughness: 0.5 },
    { id: 'minecraft:activator_rail', name: 'Activator Rail', category: 'Redstone', shape: 'rail', transparent: true, topPattern: mkSpec('activator_rail'), sidePattern: mkSpec('activator_rail'), accentColor: '#9c2d2a', roughness: 0.5 },
    { id: 'minecraft:ladder', name: 'Ladder', category: 'Decor', shape: 'ladder', wallMountable: true, transparent: true, topPattern: ladderK, sidePattern: ladderK, accentColor: '#8b683b', variantColor: '#8b683b', roughness: 0.85 },
    { id: 'minecraft:scaffolding', name: 'Scaffolding', category: 'Decor', transparent: true, topPattern: scafT, sidePattern: scafS, accentColor: '#c9b05a', roughness: 0.84 },
    { id: 'minecraft:campfire', name: 'Campfire', category: 'Glass & Light', shape: 'campfire', emissive: true, emissiveColor: '#ff8a1c', topPattern: campK, sidePattern: campK, accentColor: '#ff9926', roughness: 0.86 },
    { id: 'minecraft:soul_campfire', name: 'Soul Campfire', category: 'Glass & Light', shape: 'campfire', soul: true, emissive: true, emissiveColor: '#3ce2f2', topPattern: campK, sidePattern: campK, accentColor: '#48dce8', roughness: 0.86 },
    { id: 'minecraft:cake', name: 'Cake', category: 'Decor', shape: 'cake', topPattern: cakeT, sidePattern: cakeS, bottomPattern: 'oak_planks', accentColor: '#f7f3eb', roughness: 0.8 },
    { id: 'minecraft:flower_pot', name: 'Flower Pot', category: 'Decor', shape: 'flower_pot', topPattern: 'bricks', sidePattern: 'bricks', accentColor: '#8c5343', variantColor: '#8c5343', roughness: 0.88 },
    { id: 'minecraft:skeleton_skull', name: 'Skeleton Skull', category: 'Decor', shape: 'head', rotatable: true, topPattern: mkSpec('head_skeleton'), sidePattern: mkSpec('head_skeleton'), accentColor: '#d4d1cb', variantColor: '#d4d1cb', roughness: 0.82 },
    { id: 'minecraft:wither_skeleton_skull', name: 'Wither Skull', category: 'Decor', shape: 'head', rotatable: true, topPattern: mkSpec('head_wither'), sidePattern: mkSpec('head_wither'), accentColor: '#29292b', variantColor: '#29292b', roughness: 0.82 },
    { id: 'minecraft:zombie_head', name: 'Zombie Head', category: 'Decor', shape: 'head', rotatable: true, topPattern: mkSpec('head_zombie'), sidePattern: mkSpec('head_zombie'), accentColor: '#5c7d41', variantColor: '#5c7d41', roughness: 0.85 },
    { id: 'minecraft:creeper_head', name: 'Creeper Head', category: 'Decor', shape: 'head', rotatable: true, topPattern: mkSpec('head_creeper'), sidePattern: mkSpec('head_creeper'), accentColor: '#58a846', variantColor: '#58a846', roughness: 0.85 },
    { id: 'minecraft:piglin_head', name: 'Piglin Head', category: 'Decor', shape: 'head', rotatable: true, topPattern: mkSpec('head_piglin'), sidePattern: mkSpec('head_piglin'), accentColor: '#c78f69', variantColor: '#c78f69', roughness: 0.85 },
    { id: 'minecraft:player_head', name: 'Player Head', category: 'Decor', shape: 'head', rotatable: true, topPattern: mkSpec('head_player'), sidePattern: mkSpec('head_player'), accentColor: '#b88b68', variantColor: '#b88b68', roughness: 0.85 },
    { id: 'minecraft:dragon_head', name: 'Dragon Head', category: 'Decor', shape: 'head', rotatable: true, topPattern: mkSpec('head_dragon'), sidePattern: mkSpec('head_dragon'), accentColor: '#1b1a1f', variantColor: '#1b1a1f', roughness: 0.72 },
    { id: 'minecraft:command_block', name: 'Command Block', category: 'Redstone', topPattern: mkSpec('command_block'), sidePattern: mkSpec('command_block'), accentColor: '#b87a56', roughness: 0.6 },
    { id: 'minecraft:repeating_command_block', name: 'Repeating Command Block', category: 'Redstone', topPattern: mkSpec('repeating_command_block'), sidePattern: mkSpec('repeating_command_block'), accentColor: '#6d479e', roughness: 0.6 },
    { id: 'minecraft:chain_command_block', name: 'Chain Command Block', category: 'Redstone', topPattern: mkSpec('chain_command_block'), sidePattern: mkSpec('chain_command_block'), accentColor: '#49876e', roughness: 0.6 },
    { id: 'minecraft:structure_block', name: 'Structure Block', category: 'Redstone', topPattern: mkSpec('structure_block'), sidePattern: mkSpec('structure_block'), accentColor: '#6b4d78', roughness: 0.65 },
    { id: 'minecraft:jigsaw', name: 'Jigsaw Block', category: 'Redstone', topPattern: mkSpec('jigsaw'), sidePattern: mkSpec('jigsaw'), accentColor: '#6e5c78', roughness: 0.65 },
    { id: 'minecraft:barrier', name: 'Barrier', category: 'Decor', transparent: true, topPattern: mkSpec('barrier'), sidePattern: mkSpec('barrier'), accentColor: '#d92121', roughness: 0.3 },
    { id: 'minecraft:light_block', name: 'Light Block', category: 'Glass & Light', transparent: true, emissive: true, emissiveColor: '#fff080', topPattern: mkSpec('light_block'), sidePattern: mkSpec('light_block'), accentColor: '#fff096', roughness: 0.2 },
    { id: 'minecraft:border_block', name: 'Border Block', category: 'Walls & Fences', shape: 'wall', topPattern: mkSpec('barrier'), sidePattern: mkSpec('barrier'), accentColor: '#d92121', variantColor: '#d92121', roughness: 0.7 },
    { id: 'minecraft:allow', name: 'Allow Block', category: 'Decor', topPattern: regTex('ex_allow', { kind: 'chiseled', base: '#6b8c42', light: '#a3c96e', dark: '#3e5424', motif: 'square', seed: 790 }), sidePattern: regTex('ex_allow', { kind: 'chiseled', base: '#6b8c42', light: '#a3c96e', dark: '#3e5424', motif: 'square', seed: 790 }), accentColor: '#6b8c42', roughness: 0.75 },
    { id: 'minecraft:deny', name: 'Deny Block', category: 'Decor', topPattern: regTex('ex_deny', { kind: 'chiseled', base: '#8c3d3d', light: '#c96767', dark: '#542020', motif: 'square', seed: 791 }), sidePattern: regTex('ex_deny', { kind: 'chiseled', base: '#8c3d3d', light: '#c96767', dark: '#542020', motif: 'square', seed: 791 }), accentColor: '#8c3d3d', roughness: 0.75 },
  ];
  utils.forEach(add);

  // Additional authentic Minecraft Bedrock/Java blocks: double slabs, wall variants, coral wall fans,
  // colored banners/candles/cakes, wood bark variants, redstone powered states, etc.
  const extras: Array<[string, string, Exclude<BlockCategory, 'All'>, BlockShape, string, string]> = [];

  // Lit/powered/stage variants & iconic Bedrock blocks (real Minecraft IDs!)
  const realBedrockExtras: Array<[string, string, Exclude<BlockCategory, 'All'>, BlockShape, string, string, boolean?]> = [
    ['lit_furnace', 'Lit Furnace', 'Glass & Light', 'cube', 'furnace_side', '#ff9924', true],
    ['lit_blast_furnace', 'Lit Blast Furnace', 'Glass & Light', 'cube', blastF, '#ff9924', true],
    ['lit_smoker', 'Lit Smoker', 'Glass & Light', 'cube', smokerF, '#ff9924', true],
    ['lit_redstone_ore', 'Lit Redstone Ore', 'Minerals', 'cube', 'redstone_ore', '#ff3b2e', true],
    ['lit_deepslate_redstone_ore', 'Lit Deepslate Redstone Ore', 'Minerals', 'cube', 'ex_ore_deepslate_redstone_ore', '#ff3b2e', true],
    ['powered_repeater', 'Powered Repeater', 'Redstone', 'repeater', 'smooth_stone', '#ff2b1c', true],
    ['powered_comparator', 'Powered Comparator', 'Redstone', 'comparator', 'smooth_stone', '#ff2b1c', true],
    ['unlit_redstone_torch', 'Unlit Redstone Torch', 'Redstone', 'torch', 'redstone_block', '#522926', false],
    ['piston_arm_collision', 'Piston Head', 'Redstone', 'slab', 'piston_top', '#b08f5a', false],
    ['sticky_piston_arm_collision', 'Sticky Piston Head', 'Redstone', 'slab', 'sticky_piston_top', '#6fbf52', false],
    ['redstone_lamp_off', 'Redstone Lamp (Off)', 'Redstone', 'cube', 'redstone_lamp', '#6e4926', false],
    ['glowingobsidian', 'Glowing Obsidian', 'Nether & End', 'cube', 'crying_obsidian', '#ff4733', true],
    ['netherreactor', 'Nether Reactor Core', 'Nether & End', 'cube', 'lapis_block', '#386be3', false],
    ['stonecutter', 'Legacy Stonecutter', 'Stone', 'cube', 'cobblestone', '#7f7f7f', false],
    ['lava', 'Lava', 'Nether & End', 'cube', 'magma', '#ff5900', true],
    ['flowing_lava', 'Flowing Lava', 'Nether & End', 'cube', 'magma', '#ff6e14', true],
    ['flowing_water', 'Flowing Water', 'Nature', 'cube', 'water', '#367df0', false],
    ['bubble_column', 'Bubble Column', 'Nature', 'cube', 'water', '#62a4ff', false],
    ['fire', 'Fire', 'Glass & Light', 'cross', 'ex_plant_torchflower', '#ff991a', true],
    ['soul_fire', 'Soul Fire', 'Glass & Light', 'cross', 'ex_plant_warped_roots', '#3ce2f2', true],
    ['bamboo_sapling', 'Bamboo Shoot', 'Plants', 'cross', 'ex_plant_bamboo', '#5d8f34', false],
    ['melon_stem', 'Melon Stem', 'Plants', 'cross', 'ex_plant_short_grass', '#7fa83b', false],
    ['pumpkin_stem', 'Pumpkin Stem', 'Plants', 'cross', 'ex_plant_short_grass', '#91a83b', false],
    ['cocoa', 'Cocoa Pod', 'Plants', 'head', 'ex_wool_brown', '#9e5d2e', false],
    ['kelp_plant', 'Kelp Plant', 'Plants', 'cross', 'ex_plant_kelp', '#3d6e28', false],
    ['tall_seagrass', 'Tall Seagrass', 'Plants', 'cross', 'ex_plant_seagrass', '#2d7540', false],
    ['cave_vines_body_with_berries', 'Cave Vines (Berries)', 'Plants', 'cross', 'ex_plant_cave_vines', '#ffbf36', true],
    ['cave_vines_head_with_berries', 'Glow Berry Vine Tip', 'Plants', 'cross', 'ex_plant_cave_vines', '#ffbf36', true],
    ['big_dripleaf_stem', 'Big Dripleaf Stem', 'Plants', 'cross', 'ex_plant_bamboo', '#4f7a2c', false],
    ['pitcher_crop', 'Pitcher Crop', 'Plants', 'cross', 'ex_plant_pitcher_plant', '#3ca399', false],
    ['torchflower_crop', 'Torchflower Crop', 'Plants', 'cross', 'ex_plant_torchflower', '#f5761a', false],
    ['chorus_flower_dead', 'Dead Chorus Flower', 'Nether & End', 'cube', chFlow, '#6e526e', false],
    ['structure_void', 'Structure Void', 'Decor', 'cube', 'ex_sp_barrier', '#d948c7', false],
    ['invisible_bedrock', 'Invisible Bedrock', 'Stone', 'cube', 'bedrock', '#707070', false],
    ['camera', 'Camera Block', 'Decor', 'cube', 'iron_block', '#525259', false],
    ['end_gateway', 'End Gateway', 'Nether & End', 'cube', ePort, '#0a0f12', false],
    ['frosted_ice_cracked', 'Cracked Frosted Ice', 'Nature', 'cube', frostIce, '#b8d7ff', false],
    ['reinforced_glass', 'Hardened Glass', 'Glass & Light', 'cube', 'glass', '#d9f2fa', false],
    ['chemistry_table', 'Compound Creator', 'Decor', 'cube', 'iron_block', '#8c949e', false],
    ['element_constructor', 'Element Constructor', 'Decor', 'cube', 'smooth_stone', '#4d6685', false],
    ['lab_table', 'Lab Table', 'Decor', 'cube', 'polished_andesite', '#a3a8b0', false],
    ['material_reducer', 'Material Reducer', 'Decor', 'cube', 'iron_block', '#5f6875', false],
    ['underwater_torch', 'Underwater Torch', 'Glass & Light', 'torch', 'sea_lantern', '#84f0f5', true],
    ['colored_torch_rg', 'Red Torch', 'Glass & Light', 'torch', 'redstone_block', '#ff473d', true],
    ['colored_torch_bp', 'Blue Torch', 'Glass & Light', 'torch', 'lapis_block', '#478eff', true],
    ['hard_glass_pane', 'Hardened Glass Pane', 'Glass & Light', 'pane', 'glass', '#d9f2fa', false],
    ['ochre_froglight_side', 'Ochre Froglight (Alt)', 'Glass & Light', 'cube', fgO, '#f5e08f', true],
    ['verdant_froglight_side', 'Verdant Froglight (Alt)', 'Glass & Light', 'cube', fgV, '#b8e8b0', true],
    ['pearlescent_froglight_side', 'Pearlescent Froglight (Alt)', 'Glass & Light', 'cube', fgP, '#e6cce0', true],
    ['tripwire_hook', 'Tripwire Hook', 'Redstone', 'lever', 'oak_planks', '#9498a1', false],
    ['tripwire', 'Tripwire', 'Redstone', 'redstone_wire', 'white_wool', '#e6e8ea', false],
    ['copper_lantern', 'Copper Lantern', 'Glass & Light', 'lantern', 'cut_copper', '#e08543', true],
    ['iron_chain', 'Heavy Iron Chain', 'Decor', 'chain', chainKey, '#4c525c', false],
    ['decorated_pot', 'Decorated Pot', 'Decor', 'head', 'terracotta', '#9c5a43', false],
    ['dried_ghast', 'Dried Ghast', 'Nether & End', 'head', boneS, '#d6d2cc', false],
    ['bush', 'Wild Bush', 'Plants', 'cross', 'ex_plant_short_grass', '#4f822b', false],
    ['firefly_bush', 'Firefly Bush', 'Plants', 'cross', 'ex_plant_cave_vines', '#96d947', true],
    ['leaf_litter', 'Leaf Litter', 'Nature', 'carpet', 'podzol_top', '#8c693a', false],
    ['wildflowers', 'Wildflowers', 'Plants', 'carpet', ppK, '#f5d94c', false],
    ['short_dry_grass', 'Short Dry Grass', 'Plants', 'cross', 'ex_plant_dead_bush', '#a89652', false],
    ['tall_dry_grass', 'Tall Dry Grass', 'Plants', 'cross', 'ex_plant_dead_bush', '#b8a45e', false],
    ['cactus_flower', 'Cactus Flower', 'Plants', 'cross', 'ex_plant_pink_tulip', '#eb75a8', false],
    ['test_block', 'Test Block', 'Redstone', 'cube', 'ex_sp_jigsaw', '#697282', false],
    ['test_instance_block', 'Test Instance Block', 'Redstone', 'cube', 'ex_sp_structure_block', '#4f5d78', false],
    ['copper_chest', 'Copper Chest', 'Decor', 'chest', 'copper_block', '#c06b4f', false],
    ['shelf_oak', 'Oak Shelf', 'Decor', 'slab', 'oak_planks', '#a2824e', false],
    ['shelf_spruce', 'Spruce Shelf', 'Decor', 'slab', 'spruce_planks', '#725430', false],
    ['shelf_birch', 'Birch Shelf', 'Decor', 'slab', 'birch_planks', '#c3b27b', false],
    ['shelf_jungle', 'Jungle Shelf', 'Decor', 'slab', 'jungle_planks', '#a07250', false],
    ['shelf_acacia', 'Acacia Shelf', 'Decor', 'slab', 'acacia_planks', '#a85a32', false],
    ['shelf_dark_oak', 'Dark Oak Shelf', 'Decor', 'slab', 'dark_oak_planks', '#422b14', false],
    ['shelf_mangrove', 'Mangrove Shelf', 'Decor', 'slab', 'mangrove_planks', '#753630', false],
    ['shelf_cherry', 'Cherry Shelf', 'Decor', 'slab', 'cherry_planks', '#e2b2ac', false],
    ['shelf_bamboo', 'Bamboo Shelf', 'Decor', 'slab', 'bamboo_planks', '#c4ab4d', false],
    ['shelf_crimson', 'Crimson Shelf', 'Nether & End', 'slab', 'crimson_planks', '#663146', false],
    ['shelf_warped', 'Warped Shelf', 'Nether & End', 'slab', 'warped_planks', '#2b6863', false],
    ['shelf_pale_oak', 'Pale Oak Shelf', 'Decor', 'slab', 'ex_planks_pale_oak', '#e3e0d8', false],
    ['shelf_poplar', 'Poplar Shelf', 'Decor', 'slab', 'ex_planks_poplar', '#a89f91', false],
  ];
  realBedrockExtras.forEach(([id, name, cat, shape, tex, accent, em]) => {
    add({
      id: `minecraft:${id}`,
      name,
      category: cat,
      shape,
      transparent: shape === 'cross' || shape === 'pane' || shape === 'carpet' || shape === 'chain' || id.includes('glass') || id.includes('water'),
      emissive: Boolean(em),
      emissiveColor: em ? accent : undefined,
      topPattern: tex,
      sidePattern: tex,
      accentColor: accent,
      variantColor: accent,
      roughness: 0.78,
    });
  });

  // Wall signs, wall banners, wall torches, candle cakes, potted plants & hardened stained glass
  // — all genuine Minecraft Bedrock/Java registered block IDs!
  for (const w of WOOD_FAMILIES) {
    const pKey = `ex_planks_${w.id}`;
    extras.push([`${w.id}_wall_sign`, `${w.name} Wall Sign`, 'Decor', 'sign', pKey, w.planks]);
    extras.push([`${w.id}_double_slab`, `${w.name} Double Slab`, w.nether ? 'Nether & End' : 'Wood', 'cube', pKey, w.planks]);
  }
  extras.push(['pale_oak_wall_hanging_sign', 'Pale Oak Wall Hanging Sign', 'Decor', 'hanging_sign', 'ex_slog_s_pale_oak', '#d6d1c6']);
  extras.push(['poplar_wall_hanging_sign', 'Poplar Wall Hanging Sign', 'Decor', 'hanging_sign', 'ex_slog_s_poplar', '#ada497']);
  for (const d of DYES) {
    extras.push([`${d.id}_wall_banner`, `${d.name} Wall Banner`, 'Decor', 'banner', `ex_wool_${d.id}`, d.wool]);
    extras.push([`${d.id}_candle_cake`, `${d.name} Candle Cake`, 'Decor', 'cake', cakeT, d.wool]);
    extras.push([`hard_${d.id}_stained_glass`, `Hardened ${d.name} Glass`, 'Glass & Light', 'cube', `ex_glass_${d.id}`, d.glass]);
    extras.push([`hard_${d.id}_stained_glass_pane`, `Hardened ${d.name} Pane`, 'Glass & Light', 'pane', `ex_glass_${d.id}`, d.glass]);
  }
  extras.push(['candle_cake', 'Candle Cake', 'Decor', 'cake', cakeT, '#f7f3eb']);
  extras.push(['wall_torch', 'Wall Torch', 'Glass & Light', 'torch', 'oak_planks', '#ffbe44']);
  extras.push(['soul_wall_torch', 'Soul Wall Torch', 'Glass & Light', 'torch', 'oak_planks', '#55effc']);
  extras.push(['redstone_wall_torch', 'Redstone Wall Torch', 'Redstone', 'torch', 'redstone_block', '#ff3b2e']);

  // Potted plants (real Minecraft block IDs: minecraft:potted_*)
  const pottedList: Array<[string, string, string]> = [
    ['potted_oak_sapling', 'Potted Oak Sapling', '#4e8a29'],
    ['potted_spruce_sapling', 'Potted Spruce Sapling', '#3a613c'],
    ['potted_birch_sapling', 'Potted Birch Sapling', '#649444'],
    ['potted_jungle_sapling', 'Potted Jungle Sapling', '#3c7a1f'],
    ['potted_acacia_sapling', 'Potted Acacia Sapling', '#5c8f2e'],
    ['potted_dark_oak_sapling', 'Potted Dark Oak Sapling', '#3b6e20'],
    ['potted_mangrove_propagule', 'Potted Mangrove', '#5e822e'],
    ['potted_cherry_sapling', 'Potted Cherry Sapling', '#f2adc6'],
    ['potted_pale_oak_sapling', 'Potted Pale Oak Sapling', '#737a6f'],
    ['potted_poplar_sapling', 'Potted Poplar Sapling', '#d48a2e'],
    ['potted_dandelion', 'Potted Dandelion', '#f7da33'],
    ['potted_poppy', 'Potted Poppy', '#e32b2b'],
    ['potted_blue_orchid', 'Potted Blue Orchid', '#2bb8e3'],
    ['potted_allium', 'Potted Allium', '#b86be3'],
    ['potted_azure_bluet', 'Potted Azure Bluet', '#e8eef2'],
    ['potted_red_tulip', 'Potted Red Tulip', '#cf2b2b'],
    ['potted_orange_tulip', 'Potted Orange Tulip', '#e87e24'],
    ['potted_white_tulip', 'Potted White Tulip', '#e8ecee'],
    ['potted_pink_tulip', 'Potted Pink Tulip', '#eb8fb5'],
    ['potted_oxeye_daisy', 'Potted Oxeye Daisy', '#f0f4f5'],
    ['potted_cornflower', 'Potted Cornflower', '#3f6fe3'],
    ['potted_lily_of_the_valley', 'Potted Lily of Valley', '#f2f5f7'],
    ['potted_wither_rose', 'Potted Wither Rose', '#292929'],
    ['potted_torchflower', 'Potted Torchflower', '#f5761a'],
    ['potted_red_mushroom', 'Potted Red Mushroom', '#d92b2b'],
    ['potted_brown_mushroom', 'Potted Brown Mushroom', '#8f6c4e'],
    ['potted_fern', 'Potted Fern', '#529132'],
    ['potted_dead_bush', 'Potted Dead Bush', '#8c6b43'],
    ['potted_cactus', 'Potted Cactus', '#537b2c'],
    ['potted_bamboo', 'Potted Bamboo', '#688c34'],
    ['potted_crimson_fungus', 'Potted Crimson Fungus', '#a3262e'],
    ['potted_warped_fungus', 'Potted Warped Fungus', '#169c92'],
    ['potted_crimson_roots', 'Potted Crimson Roots', '#a82a34'],
    ['potted_warped_roots', 'Potted Warped Roots', '#26a399'],
    ['potted_azalea_bush', 'Potted Azalea', '#597a33'],
    ['potted_flowering_azalea_bush', 'Potted Flowering Azalea', '#b366a8'],
    ['potted_open_eyeblossom', 'Potted Open Eyeblossom', '#e87e24'],
    ['potted_closed_eyeblossom', 'Potted Closed Eyeblossom', '#6e6a63'],
  ];
  for (const [id, name, accent] of pottedList) {
    extras.push([id, name, 'Decor', 'flower_pot', 'bricks', accent]);
  }

  // Water/Lava Cauldron & Compost/Double Stone Slab real Minecraft IDs
  const miscReal: Array<[string, string, Exclude<BlockCategory, 'All'>, BlockShape, string, string]> = [
    ['water_cauldron', 'Water Cauldron', 'Decor', 'cauldron', caulK, '#2c6fe0'],
    ['lava_cauldron', 'Lava Cauldron', 'Decor', 'cauldron', caulK, '#ff5900'],
    ['powder_snow_cauldron', 'Powder Snow Cauldron', 'Decor', 'cauldron', caulK, '#eef5f8'],
    ['double_stone_block_slab', 'Double Stone Slab', 'Stone', 'cube', 'smooth_stone', '#9f9f9f'],
    ['double_stone_brick_slab', 'Double Stone Brick Slab', 'Stone', 'cube', 'stone_bricks', '#7a7a7a'],
    ['double_cobblestone_slab', 'Double Cobble Slab', 'Stone', 'cube', 'cobblestone', '#7d7d7d'],
    ['double_sandstone_slab', 'Double Sandstone Slab', 'Stone', 'cube', 'sandstone_side', '#d9d0a0'],
    ['double_red_sandstone_slab', 'Double Red Sand Slab', 'Stone', 'cube', 'red_sandstone_side', '#b76024'],
    ['double_brick_slab', 'Double Brick Slab', 'Stone', 'cube', 'bricks', '#966153'],
    ['double_quartz_slab', 'Double Quartz Slab', 'Stone', 'cube', 'quartz_block', '#ebe6df'],
    ['double_nether_brick_slab', 'Double Nether Brick Slab', 'Nether & End', 'cube', 'nether_bricks', '#2d161b'],
    ['double_purpur_slab', 'Double Purpur Slab', 'Nether & End', 'cube', 'purpur_block', '#aa7eaa'],
    ['double_prismarine_slab', 'Double Prismarine Slab', 'Nether & End', 'cube', 'prismarine', '#639c97'],
    ['double_deepslate_brick_slab', 'Double Deepslate Brick Slab', 'Stone', 'cube', 'deepslate_bricks', '#48484c'],
    ['double_deepslate_tile_slab', 'Double Deepslate Tile Slab', 'Stone', 'cube', 'deepslate_tiles', '#37373c'],
    ['double_blackstone_slab', 'Double Blackstone Slab', 'Nether & End', 'cube', 'blackstone', '#2a242c'],
    ['double_mud_brick_slab', 'Double Mud Brick Slab', 'Stone', 'cube', 'mud_bricks', '#8d6c53'],
    ['double_tuff_slab', 'Double Tuff Slab', 'Stone', 'cube', 'tuff', '#6c6d66'],
    ['double_resin_brick_slab', 'Double Resin Brick Slab', 'Stone', 'cube', stResinBricks, '#cf601b'],
    ['double_cut_copper_slab', 'Double Cut Copper Slab', 'Minerals', 'cube', 'cut_copper', '#c06b4f'],
    ['waxed_double_cut_copper_slab', 'Waxed Double Copper Slab', 'Minerals', 'cube', 'cut_copper', '#c06b4f'],
    ['exposed_double_cut_copper_slab', 'Exposed Double Copper Slab', 'Minerals', 'cube', 'exposed_cut_copper', '#a07862'],
    ['weathered_double_cut_copper_slab', 'Weathered Double Copper Slab', 'Minerals', 'cube', 'weathered_cut_copper', '#69996d'],
    ['oxidized_double_cut_copper_slab', 'Oxidized Double Copper Slab', 'Minerals', 'cube', 'oxidized_cut_copper', '#52a386'],
    ['waxed_exposed_double_cut_copper_slab', 'Waxed Exp. Double Copper', 'Minerals', 'cube', 'exposed_cut_copper', '#a07862'],
    ['waxed_weathered_double_cut_copper_slab', 'Waxed Wth. Double Copper', 'Minerals', 'cube', 'weathered_cut_copper', '#69996d'],
    ['waxed_oxidized_double_cut_copper_slab', 'Waxed Ox. Double Copper', 'Minerals', 'cube', 'oxidized_cut_copper', '#52a386'],
    ['copper_wall_lantern', 'Copper Wall Lantern', 'Glass & Light', 'lantern', 'cut_copper', '#e08543'],
    ['waxed_copper_lantern', 'Waxed Copper Lantern', 'Glass & Light', 'lantern', 'cut_copper', '#e08543'],
    ['exposed_copper_lantern', 'Exposed Copper Lantern', 'Glass & Light', 'lantern', 'exposed_cut_copper', '#c9935f'],
    ['weathered_copper_lantern', 'Weathered Copper Lantern', 'Glass & Light', 'lantern', 'weathered_cut_copper', '#8ab886'],
    ['oxidized_copper_lantern', 'Oxidized Copper Lantern', 'Glass & Light', 'lantern', 'oxidized_cut_copper', '#6ec9a8'],
    ['copper_bars', 'Copper Bars', 'Walls & Fences', 'pane', 'cut_copper', '#c06b4f'],
    ['exposed_copper_bars', 'Exposed Copper Bars', 'Walls & Fences', 'pane', 'exposed_cut_copper', '#a07862'],
    ['weathered_copper_bars', 'Weathered Copper Bars', 'Walls & Fences', 'pane', 'weathered_cut_copper', '#69996d'],
    ['oxidized_copper_bars', 'Oxidized Copper Bars', 'Walls & Fences', 'pane', 'oxidized_cut_copper', '#52a386'],
    ['waxed_copper_bars', 'Waxed Copper Bars', 'Walls & Fences', 'pane', 'cut_copper', '#c06b4f'],
    ['copper_chain', 'Copper Chain', 'Decor', 'chain', 'cut_copper', '#c06b4f'],
    ['exposed_copper_chain', 'Exposed Copper Chain', 'Decor', 'chain', 'exposed_cut_copper', '#a07862'],
    ['weathered_copper_chain', 'Weathered Copper Chain', 'Decor', 'chain', 'weathered_cut_copper', '#69996d'],
    ['oxidized_copper_chain', 'Oxidized Copper Chain', 'Decor', 'chain', 'oxidized_cut_copper', '#52a386'],
    ['copper_torch', 'Copper Torch', 'Glass & Light', 'torch', 'cut_copper', '#6ef5a4'],
    ['copper_golem_statue', 'Copper Golem Statue', 'Decor', 'head', 'cut_copper', '#c06b4f'],
    ['exposed_copper_golem_statue', 'Exposed Copper Statue', 'Decor', 'head', 'exposed_cut_copper', '#a07862'],
    ['weathered_copper_golem_statue', 'Weathered Copper Statue', 'Decor', 'head', 'weathered_cut_copper', '#69996d'],
    ['oxidized_copper_golem_statue', 'Oxidized Copper Statue', 'Decor', 'head', 'oxidized_cut_copper', '#52a386'],
  ];
  miscReal.forEach((e) => extras.push(e));

  for (const [id, name, cat, shape, tex, accent] of extras) {
    add({
      id: `minecraft:${id}`,
      name,
      category: cat,
      shape,
      rotatable: shape === 'sign' || shape === 'hanging_sign' || shape === 'banner' || shape === 'pane',
      transparent: shape === 'pane' || id.includes('glass') || shape === 'torch',
      emissive: !id.startsWith('potted_') && (id.includes('torch') || id.includes('lantern')),
      emissiveColor: id.startsWith('potted_') ? undefined : id.includes('soul') ? '#3ce2f2' : id.includes('redstone') ? '#ff2b1c' : id.includes('copper_torch') ? '#57f2a0' : id.includes('torch') || id.includes('lantern') ? '#ffae34' : undefined,
      topPattern: tex,
      sidePattern: tex,
      accentColor: accent,
      variantColor: accent,
      roughness: id.includes('glass') ? 0.1 : 0.84,
    });
  }

  return out;
}
