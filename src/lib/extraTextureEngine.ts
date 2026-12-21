// Authentic 16x16 Minecraft-style procedural pixel-art texture generator
// for all extended blocks (woods, stones, ores, copper, glazed terracotta,
// stained glass, plants, corals, workstations, nether, end, and decor).

export type ExtraTexRecipe =
  | { kind: 'noise'; base: string; palette?: string[]; spread?: number; seed: number }
  | { kind: 'planks'; base: string; dark: string; seed: number; vertical?: boolean }
  | { kind: 'bamboo_planks'; base: string; dark: string; seed: number }
  | { kind: 'bamboo_mosaic'; base: string; dark: string; seed: number }
  | { kind: 'log_side'; bark: string; ridge: string; seed: number; birch?: boolean; striped?: boolean }
  | { kind: 'log_top'; bark: string; wood: string; seed: number }
  | { kind: 'stripped_log_side'; base: string; ridge: string; seed: number }
  | { kind: 'leaves'; c1: string; c2: string; c3: string; dark: string; seed: number; alpha?: boolean; petal?: string }
  | { kind: 'cobble'; base: string; seed: number; mossy?: boolean }
  | { kind: 'bricks'; brick: string; mortar: string; seed: number; rowH?: number; mossy?: boolean; cracked?: boolean }
  | { kind: 'polished'; base: string; light: string; dark: string; seed: number }
  | { kind: 'chiseled'; base: string; light: string; dark: string; motif: 'square' | 'diamond' | 'creeper' | 'wither' | 'swirl' | 'piglin' | 'grid' | 'resin'; seed: number }
  | { kind: 'sandstone_side'; base: string; top: string; band: string; seed: number }
  | { kind: 'sandstone_cut'; base: string; light: string; dark: string; seed: number }
  | { kind: 'pillar_side'; base: string; groove: string; cap: string; seed: number }
  | { kind: 'pillar_top'; base: string; inner: string; dark: string; seed: number }
  | { kind: 'ore'; bg: 'stone' | 'deepslate' | 'netherrack' | 'blackstone' | 'end'; ore: string; bright: string; dark?: string; seed: number }
  | { kind: 'raw_ore'; base: string; light: string; dark: string; seed: number }
  | { kind: 'mineral'; base: string; light: string; dark: string; seed: number }
  | { kind: 'copper_block'; base: string; light: string; dark: string; seed: number }
  | { kind: 'cut_copper'; base: string; light: string; dark: string; seed: number }
  | { kind: 'copper_grate'; base: string; light: string; dark: string; seed: number }
  | { kind: 'copper_bulb'; base: string; light: string; dark: string; lit: boolean; seed: number }
  | { kind: 'wool'; base: string; seed: number }
  | { kind: 'concrete'; base: string; seed: number }
  | { kind: 'concrete_powder'; base: string; seed: number }
  | { kind: 'terracotta'; base: string; seed: number }
  | { kind: 'glazed_terracotta'; colorIdx: number; primary: string; secondary: string; accent: string; dark: string }
  | { kind: 'stained_glass'; base: string; alpha?: number }
  | { kind: 'shulker'; base: string; light: string; dark: string; isTop?: boolean; seed: number }
  | { kind: 'grass_overhang'; topColors: string[]; base: 'dirt' | 'netherrack' | 'end' | 'stone'; seed: number }
  | { kind: 'trapdoor'; base: string; dark: string; style: 'slat' | 'solid' | 'window' | 'iron' | 'copper' | 'grate'; seed: number }
  | { kind: 'door'; base: string; dark: string; style: 'window' | 'panel' | 'iron' | 'copper' | 'bamboo' | 'cherry'; seed: number }
  | { kind: 'cross_plant'; stem: string; top: string; accent?: string; style: 'flower' | 'tulip' | 'tall' | 'sapling' | 'grass' | 'fern' | 'mushroom' | 'fungus' | 'bush' | 'cane' | 'kelp' | 'coral' | 'coral_fan' | 'cobweb' | 'vine' | 'roots' | 'bamboo' | 'dripstone' | 'torchflower' | 'lily' | 'rose' }
  | { kind: 'sponge'; wet: boolean }
  | { kind: 'sculk'; variant: 'base' | 'catalyst_top' | 'catalyst_side' | 'sensor_top' | 'sensor_side' | 'shrieker_top' | 'shrieker_side' }
  | { kind: 'mushroom_block'; color: string; spots?: string; pore?: boolean; stem?: boolean; seed: number }
  | { kind: 'special'; name: string };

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
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shadeColor(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${clamp(r + delta)},${clamp(g + delta)},${clamp(b + delta)})`;
}

function pxNoise(ctx: CanvasRenderingContext2D, base: string, spread: number, seed: number, palette?: string[]) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = hash2d(x, y, seed);
      if (palette && palette.length > 0) {
        ctx.fillStyle = palette[Math.floor(h * palette.length) % palette.length];
      } else {
        ctx.fillStyle = shadeColor(base, (h - 0.5) * spread);
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawPlanks(ctx: CanvasRenderingContext2D, base: string, dark: string, seed: number, vertical = false) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const u = vertical ? y : x;
      const v = vertical ? x : y;
      const isSeam = v % 4 === 3;
      const row = Math.floor(v / 4);
      const vSeam = (row % 2 === 0 && u === 7) || (row % 2 === 1 && u === 14) || (row === 2 && u === 3);
      if (isSeam || vSeam) {
        ctx.fillStyle = shadeColor(dark, (hash2d(x, y, seed) - 0.5) * 10);
      } else {
        const grain = (hash2d(x, y, seed + row * 7) - 0.5) * 16;
        const streak = (hash2d(Math.floor(u / 3), v, seed + 13) - 0.5) * 14;
        const hi = v % 4 === 0 ? 11 : v % 4 === 2 ? -5 : 0;
        ctx.fillStyle = shadeColor(base, grain + streak + hi);
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawCobble(ctx: CanvasRenderingContext2D, base: string, seed: number, mossy = false) {
  pxNoise(ctx, shadeColor(base, -26), 18, seed);
  const stones = [
    [0, 0, 5, 4], [6, 0, 5, 3], [12, 0, 4, 5],
    [0, 5, 4, 5], [5, 4, 6, 4], [12, 6, 4, 4],
    [0, 11, 6, 5], [7, 9, 5, 4], [13, 11, 3, 5],
    [7, 14, 5, 2],
  ];
  stones.forEach(([sx, sy, sw, sh], i) => {
    const tone = (hash2d(i, 3, seed) - 0.5) * 32;
    for (let y = sy; y < sy + sh && y < 16; y++) {
      for (let x = sx; x < sx + sw && x < 16; x++) {
        const border = x === sx + sw - 1 || y === sy + sh - 1;
        const hi = x === sx || y === sy;
        const n = (hash2d(x, y, seed + i * 11) - 0.5) * 18;
        ctx.fillStyle =
          mossy && hash2d(x, y, seed + 201) > 0.68
            ? shadeColor('#587e3c', n)
            : shadeColor(base, tone + n + (hi ? 14 : 0) + (border ? -24 : 0));
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function drawBricks(
  ctx: CanvasRenderingContext2D,
  brick: string,
  mortar: string,
  seed: number,
  rowH = 4,
  mossy = false,
  cracked = false,
) {
  for (let y = 0; y < 16; y++) {
    const row = Math.floor(y / rowH);
    const inRow = y % rowH;
    const offset = row % 2 === 0 ? 0 : 4;
    for (let x = 0; x < 16; x++) {
      const isMortar = inRow === rowH - 1 || (x + offset) % 8 === 7;
      const h = hash2d(x, y, seed);
      if (isMortar) {
        ctx.fillStyle = mossy && h > 0.42 ? shadeColor('#587e3c', (h - 0.5) * 32) : shadeColor(mortar, (h - 0.5) * 14);
      } else {
        const bevel = inRow === 0 ? 12 : (x + offset) % 8 === 0 ? 6 : 0;
        const tint = (hash2d(Math.floor((x + offset) / 8), row, seed + 5) - 0.5) * 20;
        ctx.fillStyle =
          mossy && hash2d(x, y, seed + 99) > 0.78
            ? shadeColor('#587e3c', (h - 0.5) * 24)
            : shadeColor(brick, (h - 0.5) * 20 + bevel + tint);
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
  if (cracked) {
    ctx.fillStyle = shadeColor(mortar, -24);
    [[3, 1], [4, 2], [4, 3], [5, 4], [11, 5], [10, 6], [10, 7], [9, 8], [10, 9], [11, 10], [6, 12], [7, 13], [6, 14]].forEach(
      ([cx, cy]) => ctx.fillRect(cx, cy, 1, 1),
    );
  }
}

function drawPolished(ctx: CanvasRenderingContext2D, base: string, light: string, dark: string, seed: number) {
  pxNoise(ctx, base, 16, seed);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = light;
    ctx.fillRect(i, 0, 1, 1);
    ctx.fillRect(0, i, 1, 1);
    ctx.fillStyle = dark;
    ctx.fillRect(i, 15, 1, 1);
    ctx.fillRect(15, i, 1, 1);
  }
}

function drawChiseled(
  ctx: CanvasRenderingContext2D,
  base: string,
  light: string,
  dark: string,
  motif: 'square' | 'diamond' | 'creeper' | 'wither' | 'swirl' | 'piglin' | 'grid' | 'resin',
  seed: number,
) {
  pxNoise(ctx, base, 14, seed);
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(0, 0, 1, 16);
  ctx.fillRect(15, 0, 1, 16);
  ctx.fillStyle = light;
  ctx.fillRect(1, 1, 14, 1);
  ctx.fillRect(1, 1, 1, 14);
  if (motif === 'square' || motif === 'resin') {
    ctx.fillStyle = dark;
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = base;
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = light;
    ctx.fillRect(5, 5, 6, 1);
    ctx.fillRect(5, 5, 1, 6);
    ctx.fillStyle = dark;
    ctx.fillRect(6, 6, 4, 4);
    if (motif === 'resin') {
      ctx.fillStyle = light;
      ctx.fillRect(7, 7, 2, 2);
    }
  } else if (motif === 'diamond') {
    ctx.fillStyle = dark;
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(7 - i, 2 + i, 2, 1);
      ctx.fillRect(7 + i, 2 + i, 2, 1);
      ctx.fillRect(7 - i, 13 - i, 2, 1);
      ctx.fillRect(7 + i, 13 - i, 2, 1);
    }
    ctx.fillStyle = light;
    ctx.fillRect(6, 6, 4, 4);
  } else if (motif === 'creeper') {
    ctx.fillStyle = dark;
    ctx.fillRect(4, 4, 3, 3);
    ctx.fillRect(9, 4, 3, 3);
    ctx.fillRect(6, 7, 4, 2);
    ctx.fillRect(5, 9, 6, 3);
    ctx.fillRect(5, 12, 2, 2);
    ctx.fillRect(9, 12, 2, 2);
  } else if (motif === 'wither') {
    ctx.fillStyle = dark;
    ctx.fillRect(5, 3, 6, 4);
    ctx.fillRect(2, 6, 4, 3);
    ctx.fillRect(10, 6, 4, 3);
    ctx.fillRect(7, 7, 2, 5);
    ctx.fillRect(4, 11, 8, 2);
  } else if (motif === 'swirl') {
    ctx.fillStyle = dark;
    ctx.fillRect(3, 3, 10, 1);
    ctx.fillRect(12, 3, 1, 10);
    ctx.fillRect(3, 12, 10, 1);
    ctx.fillRect(3, 6, 1, 7);
    ctx.fillRect(6, 6, 4, 1);
    ctx.fillRect(9, 6, 1, 4);
  } else if (motif === 'piglin') {
    ctx.fillStyle = dark;
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = base;
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = dark;
    ctx.fillRect(5, 6, 2, 2);
    ctx.fillRect(9, 6, 2, 2);
    ctx.fillRect(5, 9, 6, 2);
  } else {
    ctx.fillStyle = dark;
    ctx.fillRect(0, 7, 16, 2);
    ctx.fillRect(7, 0, 2, 16);
    ctx.fillStyle = light;
    ctx.fillRect(3, 3, 2, 2);
    ctx.fillRect(11, 3, 2, 2);
    ctx.fillRect(3, 11, 2, 2);
    ctx.fillRect(11, 11, 2, 2);
  }
}

function drawGlazedTerracotta(
  ctx: CanvasRenderingContext2D,
  colorIdx: number,
  primary: string,
  secondary: string,
  accent: string,
  dark: string,
) {
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 16, 16);
  const mode = colorIdx % 4;
  if (mode === 0) {
    // Diagonal chevron swirl
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = secondary;
      ctx.fillRect(i, i, 3, 3);
      ctx.fillStyle = accent;
      ctx.fillRect((i + 6) % 16, i, 2, 2);
    }
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillStyle = accent;
    ctx.fillRect(4, 9, 5, 5);
    ctx.fillStyle = primary;
    ctx.fillRect(5, 10, 3, 3);
  } else if (mode === 1) {
    // Quarter sun / arc motif
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x, y);
        if (d < 5) ctx.fillStyle = accent;
        else if (d < 8) ctx.fillStyle = dark;
        else if (d < 11) ctx.fillStyle = secondary;
        else if (d < 14) ctx.fillStyle = primary;
        else ctx.fillStyle = secondary;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = accent;
    ctx.fillRect(10, 2, 4, 4);
    ctx.fillRect(2, 10, 4, 4);
  } else if (mode === 2) {
    // Ornamental arrow / diamond tile
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = primary;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = secondary;
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(i, 7 - i, 1, 2 + i * 2 > 14 ? 14 : 2 + i * 2);
    }
    ctx.fillStyle = accent;
    ctx.fillRect(3, 6, 4, 4);
    ctx.fillRect(9, 2, 4, 4);
    ctx.fillRect(9, 10, 4, 4);
  } else {
    // Concentric petal mosaic
    ctx.fillStyle = secondary;
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = dark;
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = accent;
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = primary;
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 4, 2);
    ctx.fillRect(12, 0, 4, 2);
    ctx.fillRect(0, 14, 4, 2);
    ctx.fillRect(12, 14, 4, 2);
  }
}

function drawCrossPlant(
  ctx: CanvasRenderingContext2D,
  recipe: Extract<ExtraTexRecipe, { kind: 'cross_plant' }>,
) {
  ctx.clearRect(0, 0, 16, 16);
  const { stem, top, accent = '#fff4a3', style } = recipe;
  if (style === 'flower') {
    ctx.fillStyle = stem;
    ctx.fillRect(7, 8, 2, 8);
    ctx.fillRect(5, 11, 2, 2);
    ctx.fillRect(9, 10, 2, 2);
    ctx.fillStyle = top;
    ctx.fillRect(5, 3, 6, 5);
    ctx.fillRect(6, 2, 4, 7);
    ctx.fillStyle = accent;
    ctx.fillRect(7, 4, 2, 2);
  } else if (style === 'tulip') {
    ctx.fillStyle = stem;
    ctx.fillRect(7, 8, 2, 8);
    ctx.fillRect(5, 10, 2, 4);
    ctx.fillRect(9, 11, 2, 3);
    ctx.fillStyle = top;
    ctx.fillRect(5, 4, 6, 5);
    ctx.fillRect(5, 2, 2, 2);
    ctx.fillRect(9, 2, 2, 2);
    ctx.fillRect(7, 3, 2, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(6, 4, 1, 3);
  } else if (style === 'tall' || style === 'rose') {
    ctx.fillStyle = stem;
    ctx.fillRect(7, 4, 2, 12);
    ctx.fillRect(4, 7, 3, 2);
    ctx.fillRect(9, 6, 3, 2);
    ctx.fillRect(5, 11, 2, 2);
    ctx.fillRect(9, 12, 2, 2);
    ctx.fillStyle = top;
    ctx.fillRect(5, 1, 6, 5);
    ctx.fillRect(3, 5, 3, 3);
    ctx.fillRect(10, 4, 3, 3);
    ctx.fillRect(6, 9, 4, 3);
    ctx.fillStyle = accent;
    ctx.fillRect(7, 2, 2, 2);
  } else if (style === 'sapling') {
    ctx.fillStyle = stem;
    ctx.fillRect(7, 7, 2, 9);
    ctx.fillRect(5, 10, 2, 1);
    ctx.fillRect(9, 9, 2, 1);
    ctx.fillStyle = top;
    ctx.fillRect(4, 2, 8, 6);
    ctx.fillRect(3, 4, 10, 4);
    ctx.fillRect(6, 1, 4, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(5, 3, 2, 2);
    ctx.fillRect(9, 4, 2, 1);
  } else if (style === 'grass' || style === 'fern') {
    for (let x = 2; x <= 13; x += 2) {
      const h = style === 'fern' ? 12 - Math.abs(x - 7) : 7 + ((x * 5) % 6);
      ctx.fillStyle = x % 4 === 0 ? stem : top;
      ctx.fillRect(x, 16 - h, 1, h);
      if (x > 3 && x < 12) ctx.fillRect(x + (x < 7 ? -1 : 1), 16 - h - 1, 1, 3);
    }
  } else if (style === 'mushroom') {
    ctx.fillStyle = stem;
    ctx.fillRect(6, 9, 4, 7);
    ctx.fillStyle = top;
    ctx.fillRect(4, 5, 8, 5);
    ctx.fillRect(5, 4, 6, 1);
    ctx.fillStyle = accent;
    ctx.fillRect(5, 6, 2, 2);
    ctx.fillRect(9, 5, 2, 2);
    ctx.fillRect(8, 8, 1, 1);
  } else if (style === 'fungus') {
    ctx.fillStyle = stem;
    ctx.fillRect(7, 8, 2, 8);
    ctx.fillStyle = top;
    ctx.fillRect(3, 3, 10, 5);
    ctx.fillRect(4, 2, 8, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(5, 4, 2, 1);
    ctx.fillRect(9, 5, 2, 1);
    ctx.fillRect(7, 3, 1, 2);
  } else if (style === 'bush') {
    ctx.fillStyle = stem;
    ctx.fillRect(7, 9, 2, 7);
    ctx.fillRect(4, 7, 3, 3);
    ctx.fillRect(9, 6, 3, 4);
    ctx.fillRect(3, 4, 2, 3);
    ctx.fillRect(11, 3, 2, 3);
    ctx.fillRect(6, 5, 1, 4);
    ctx.fillRect(9, 8, 1, 3);
    ctx.fillStyle = top;
    ctx.fillRect(5, 6, 2, 1);
    ctx.fillRect(10, 5, 2, 1);
  } else if (style === 'cane' || style === 'bamboo') {
    ctx.fillStyle = stem;
    ctx.fillRect(3, 0, 2, 16);
    ctx.fillRect(7, 0, 2, 16);
    ctx.fillRect(11, 0, 2, 16);
    ctx.fillStyle = top;
    ctx.fillRect(3, 4, 2, 1);
    ctx.fillRect(7, 9, 2, 1);
    ctx.fillRect(11, 6, 2, 1);
    ctx.fillRect(2, 2, 4, 1);
    ctx.fillRect(10, 11, 4, 1);
  } else if (style === 'kelp') {
    for (let y = 0; y < 16; y++) {
      const wave = Math.round(Math.sin(y * 0.7) * 1.4);
      ctx.fillStyle = y % 3 === 0 ? top : stem;
      ctx.fillRect(6 + wave, y, 4, 1);
      if (y % 4 === 1) ctx.fillRect(4 + wave, y, 2, 2);
      if (y % 4 === 3) ctx.fillRect(10 + wave, y, 2, 2);
    }
  } else if (style === 'coral' || style === 'coral_fan') {
    ctx.fillStyle = top;
    const baseY = style === 'coral_fan' ? 14 : 15;
    for (let i = 0; i < 6; i++) {
      const bx = 2 + i * 2;
      const h = style === 'coral_fan' ? 4 + (i % 3) * 2 : 7 + ((i * 3) % 5);
      ctx.fillRect(bx, baseY - h, 2, h);
      ctx.fillStyle = i % 2 === 0 ? accent : stem;
      ctx.fillRect(bx, baseY - h, 1, 2);
      ctx.fillStyle = top;
    }
  } else if (style === 'cobweb') {
    ctx.fillStyle = top;
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(i, i, 1, 1);
      ctx.fillRect(15 - i, i, 1, 1);
    }
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(7, 0, 1, 16);
    ctx.fillRect(3, 3, 10, 1);
    ctx.fillRect(3, 12, 10, 1);
    ctx.fillRect(3, 3, 1, 10);
    ctx.fillRect(12, 3, 1, 10);
  } else if (style === 'vine') {
    ctx.fillStyle = stem;
    for (let y = 0; y < 16; y++) {
      if (y % 2 === 0) ctx.fillRect(2, y, 2, 2);
      if ((y + 1) % 3 === 0) ctx.fillRect(6, y, 3, 2);
      if (y % 3 === 0) ctx.fillRect(12, y, 2, 2);
    }
    ctx.fillStyle = top;
    ctx.fillRect(3, 2, 3, 2);
    ctx.fillRect(8, 6, 4, 2);
    ctx.fillRect(4, 11, 4, 2);
    if (accent) {
      ctx.fillStyle = accent;
      ctx.fillRect(9, 7, 2, 2);
      ctx.fillRect(4, 12, 1, 2);
    }
  } else if (style === 'roots') {
    ctx.fillStyle = stem;
    ctx.fillRect(3, 10, 2, 6);
    ctx.fillRect(6, 7, 2, 9);
    ctx.fillRect(10, 8, 2, 8);
    ctx.fillRect(12, 11, 1, 5);
    ctx.fillStyle = top;
    ctx.fillRect(4, 8, 3, 2);
    ctx.fillRect(9, 6, 2, 3);
  } else if (style === 'dripstone') {
    ctx.fillStyle = top;
    ctx.fillRect(4, 13, 8, 3);
    ctx.fillRect(5, 9, 6, 4);
    ctx.fillRect(6, 5, 4, 4);
    ctx.fillRect(7, 1, 2, 4);
    ctx.fillStyle = stem;
    ctx.fillRect(8, 6, 2, 10);
  } else if (style === 'torchflower') {
    ctx.fillStyle = stem;
    ctx.fillRect(7, 9, 2, 7);
    ctx.fillRect(5, 11, 2, 2);
    ctx.fillRect(9, 12, 2, 2);
    ctx.fillStyle = top;
    ctx.fillRect(5, 4, 6, 5);
    ctx.fillStyle = accent;
    ctx.fillRect(6, 2, 4, 4);
  } else if (style === 'lily') {
    ctx.fillStyle = stem;
    ctx.fillRect(3, 4, 10, 9);
    ctx.fillRect(2, 6, 12, 5);
    ctx.clearRect(7, 2, 2, 5);
    ctx.fillStyle = top;
    ctx.fillRect(4, 6, 3, 2);
    ctx.fillRect(9, 8, 3, 2);
  }
}

export function drawExtraRecipe(ctx: CanvasRenderingContext2D, recipe: ExtraTexRecipe) {
  switch (recipe.kind) {
    case 'noise':
      pxNoise(ctx, recipe.base, recipe.spread ?? 26, recipe.seed, recipe.palette);
      break;
    case 'planks':
      drawPlanks(ctx, recipe.base, recipe.dark, recipe.seed, recipe.vertical);
      break;
    case 'bamboo_planks':
      drawPlanks(ctx, recipe.base, recipe.dark, recipe.seed, false);
      for (let x = 3; x < 16; x += 6) {
        ctx.fillStyle = shadeColor(recipe.dark, -10);
        ctx.fillRect(x, 0, 1, 16);
      }
      break;
    case 'bamboo_mosaic':
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const checker = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
          const border = checker ? y % 4 === 3 : x % 4 === 3;
          ctx.fillStyle = border
            ? shadeColor(recipe.dark, (hash2d(x, y, recipe.seed) - 0.5) * 10)
            : shadeColor(recipe.base, (hash2d(x, y, recipe.seed + 5) - 0.5) * 20 + (checker ? 6 : -6));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    case 'log_side':
      if (recipe.birch) {
        pxNoise(ctx, recipe.bark, 16, recipe.seed, [shadeColor(recipe.bark, 8), recipe.bark, shadeColor(recipe.bark, -10)]);
        for (let i = 0; i < 9; i++) {
          const bx = Math.floor(hash2d(i, 1, recipe.seed + 3) * 12);
          const by = Math.floor(hash2d(i, 2, recipe.seed + 3) * 15);
          const bw = 2 + Math.floor(hash2d(i, 3, recipe.seed + 3) * 4);
          ctx.fillStyle = recipe.ridge;
          ctx.fillRect(bx, by, bw, 1);
        }
      } else {
        for (let x = 0; x < 16; x++) {
          const colTone = (hash2d(x, 1, recipe.seed) - 0.5) * 28;
          const isRidge = recipe.striped ? x % 2 === 0 : x % 3 === 1;
          for (let y = 0; y < 16; y++) {
            const h = (hash2d(x, y, recipe.seed + 7) - 0.5) * 22;
            ctx.fillStyle = shadeColor(isRidge ? recipe.ridge : recipe.bark, colTone + h);
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      break;
    case 'log_top':
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
          const h = (hash2d(x, y, recipe.seed) - 0.5) * 16;
          if (d > 6.4) ctx.fillStyle = shadeColor(recipe.bark, h);
          else if (Math.floor(d) % 2 === 0) ctx.fillStyle = shadeColor(recipe.wood, h - 10);
          else ctx.fillStyle = shadeColor(recipe.wood, h + 14);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    case 'stripped_log_side':
      for (let x = 0; x < 16; x++) {
        const streak = (hash2d(x, 2, recipe.seed) - 0.5) * 18;
        for (let y = 0; y < 16; y++) {
          const n = (hash2d(x, Math.floor(y / 2), recipe.seed + 9) - 0.5) * 14;
          ctx.fillStyle = shadeColor(x % 4 === 2 ? recipe.ridge : recipe.base, streak + n);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    case 'leaves':
      ctx.clearRect(0, 0, 16, 16);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const h = hash2d(x, y, recipe.seed);
          if (recipe.alpha && h < 0.14) continue;
          if (recipe.petal && h > 0.88) ctx.fillStyle = recipe.petal;
          else if (h < 0.25) ctx.fillStyle = recipe.dark;
          else if (h < 0.52) ctx.fillStyle = recipe.c1;
          else if (h < 0.8) ctx.fillStyle = recipe.c2;
          else ctx.fillStyle = recipe.c3;
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    case 'cobble':
      drawCobble(ctx, recipe.base, recipe.seed, recipe.mossy);
      break;
    case 'bricks':
      drawBricks(ctx, recipe.brick, recipe.mortar, recipe.seed, recipe.rowH ?? 4, recipe.mossy, recipe.cracked);
      break;
    case 'polished':
      drawPolished(ctx, recipe.base, recipe.light, recipe.dark, recipe.seed);
      break;
    case 'chiseled':
      drawChiseled(ctx, recipe.base, recipe.light, recipe.dark, recipe.motif, recipe.seed);
      break;
    case 'sandstone_side':
      pxNoise(ctx, recipe.base, 18, recipe.seed);
      ctx.fillStyle = recipe.top;
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillStyle = recipe.band;
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillRect(0, 12, 16, 1);
      break;
    case 'sandstone_cut':
      drawPolished(ctx, recipe.base, recipe.light, recipe.dark, recipe.seed);
      ctx.fillStyle = recipe.dark;
      ctx.fillRect(0, 2, 16, 1);
      ctx.fillRect(0, 13, 16, 1);
      break;
    case 'pillar_side':
      pxNoise(ctx, recipe.base, 12, recipe.seed);
      for (let x = 2; x < 16; x += 4) {
        ctx.fillStyle = recipe.groove;
        ctx.fillRect(x, 0, 1, 16);
      }
      ctx.fillStyle = recipe.cap;
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
      break;
    case 'pillar_top':
      drawPolished(ctx, recipe.base, recipe.inner, recipe.dark, recipe.seed);
      ctx.fillStyle = recipe.dark;
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = recipe.inner;
      ctx.fillRect(5, 5, 6, 6);
      break;
    case 'ore': {
      const bgPal =
        recipe.bg === 'deepslate'
          ? ['#444449', '#505054', '#5b5b60', '#39393d']
          : recipe.bg === 'netherrack'
          ? ['#4f1d1c', '#622625', '#782f2d', '#451716']
          : recipe.bg === 'blackstone'
          ? ['#211c23', '#2e2831', '#3b343f', '#1c181d']
          : recipe.bg === 'end'
          ? ['#c9cc97', '#dddfb0', '#ebedbf', '#b8ba84']
          : ['#787878', '#808080', '#898989', '#707070'];
      pxNoise(ctx, bgPal[1], 20, recipe.seed, bgPal);
      const clusters = [
        [3, 3], [4, 3], [3, 4], [10, 4], [11, 4], [11, 5],
        [6, 8], [7, 8], [7, 9], [12, 11], [13, 11], [12, 12], [3, 11], [4, 12],
      ];
      ctx.fillStyle = recipe.dark ?? shadeColor(bgPal[0], -20);
      for (const [cx, cy] of clusters) {
        if (cx > 0) ctx.fillRect(cx - 1, cy, 1, 1);
        if (cy > 0) ctx.fillRect(cx, cy - 1, 1, 1);
      }
      for (const [cx, cy] of clusters) {
        ctx.fillStyle = hash2d(cx, cy, recipe.seed + 55) > 0.44 ? recipe.ore : recipe.bright;
        ctx.fillRect(cx, cy, 1, 1);
      }
      break;
    }
    case 'raw_ore':
      pxNoise(ctx, recipe.dark, 20, recipe.seed);
      for (let i = 0; i < 14; i++) {
        const bx = Math.floor(hash2d(i, 1, recipe.seed + 3) * 12);
        const by = Math.floor(hash2d(i, 2, recipe.seed + 3) * 12);
        ctx.fillStyle = recipe.base;
        ctx.fillRect(bx, by, 4, 3);
        ctx.fillStyle = recipe.light;
        ctx.fillRect(bx, by, 2, 1);
      }
      break;
    case 'mineral':
    case 'copper_block':
      pxNoise(ctx, recipe.base, 18, recipe.seed);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = recipe.light;
        ctx.fillRect(i, 0, 1, 1);
        ctx.fillRect(0, i, 1, 1);
        ctx.fillStyle = recipe.dark;
        ctx.fillRect(i, 15, 1, 1);
        ctx.fillRect(15, i, 1, 1);
      }
      ctx.fillStyle = shadeColor(recipe.light, 16);
      ctx.fillRect(2, 2, 5, 1);
      ctx.fillRect(2, 3, 1, 4);
      break;
    case 'cut_copper':
      pxNoise(ctx, recipe.base, 20, recipe.seed);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = recipe.dark;
        ctx.fillRect(i, 7, 1, 1);
        ctx.fillRect(7, i, 1, 1);
        ctx.fillRect(i, 15, 1, 1);
        ctx.fillRect(15, i, 1, 1);
        ctx.fillStyle = recipe.light;
        ctx.fillRect(i, 0, 1, 1);
        ctx.fillRect(0, i, 1, 1);
      }
      ctx.fillStyle = recipe.light;
      ctx.fillRect(8, 8, 7, 1);
      ctx.fillRect(8, 8, 1, 7);
      break;
    case 'copper_grate':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = recipe.base;
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillRect(14, 0, 2, 16);
      ctx.fillRect(0, 7, 16, 2);
      ctx.fillRect(7, 0, 2, 16);
      ctx.fillStyle = recipe.light;
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillStyle = recipe.dark;
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(15, 0, 1, 16);
      break;
    case 'copper_bulb':
      drawPolished(ctx, recipe.base, recipe.light, recipe.dark, recipe.seed);
      ctx.fillStyle = recipe.dark;
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = recipe.lit ? '#ffd984' : '#3a2c24';
      ctx.fillRect(5, 5, 6, 6);
      if (recipe.lit) {
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(6, 6, 4, 4);
      } else {
        ctx.fillStyle = '#5c4637';
        ctx.fillRect(6, 6, 2, 2);
      }
      break;
    case 'wool':
      pxNoise(ctx, recipe.base, 24, recipe.seed);
      for (let y = 0; y < 16; y += 4) {
        for (let x = 0; x < 16; x += 4) {
          ctx.fillStyle = shadeColor(recipe.base, -11);
          ctx.fillRect(x + 1, y + 2, 2, 1);
          ctx.fillStyle = shadeColor(recipe.base, 11);
          ctx.fillRect(x, y, 2, 1);
        }
      }
      break;
    case 'concrete':
      pxNoise(ctx, recipe.base, 9, recipe.seed);
      break;
    case 'concrete_powder':
      pxNoise(ctx, recipe.base, 36, recipe.seed);
      break;
    case 'terracotta':
      pxNoise(ctx, recipe.base, 14, recipe.seed);
      break;
    case 'glazed_terracotta':
      drawGlazedTerracotta(ctx, recipe.colorIdx, recipe.primary, recipe.secondary, recipe.accent, recipe.dark);
      break;
    case 'stained_glass': {
      ctx.clearRect(0, 0, 16, 16);
      const [r, g, b] = hexToRgb(recipe.base);
      ctx.fillStyle = `rgba(${r},${g},${b},${recipe.alpha ?? 0.56})`;
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = shadeColor(recipe.base, 36);
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(2, 3, 2, 1);
      ctx.fillRect(3, 2, 1, 1);
      ctx.fillRect(11, 11, 2, 1);
      break;
    }
    case 'shulker':
      pxNoise(ctx, recipe.base, 16, recipe.seed);
      if (recipe.isTop) {
        ctx.fillStyle = recipe.dark;
        ctx.fillRect(0, 0, 16, 1);
        ctx.fillRect(0, 15, 16, 1);
        ctx.fillRect(0, 0, 1, 16);
        ctx.fillRect(15, 0, 1, 16);
        ctx.fillStyle = recipe.light;
        ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = recipe.base;
        ctx.fillRect(4, 4, 8, 8);
      } else {
        ctx.fillStyle = recipe.dark;
        ctx.fillRect(0, 8, 16, 1);
        ctx.fillStyle = recipe.light;
        ctx.fillRect(0, 0, 16, 2);
        ctx.fillRect(2, 10, 12, 4);
      }
      break;
    case 'grass_overhang':
      if (recipe.base === 'netherrack') pxNoise(ctx, '#622625', 28, recipe.seed, ['#4f1d1c', '#622625', '#782f2d']);
      else if (recipe.base === 'end') pxNoise(ctx, '#dddfb0', 22, recipe.seed);
      else if (recipe.base === 'stone') pxNoise(ctx, '#7f7f7f', 24, recipe.seed);
      else pxNoise(ctx, '#866043', 30, recipe.seed, ['#7b563a', '#866043', '#946a49', '#6d4c33']);
      for (let x = 0; x < 16; x++) {
        const drop = 2 + Math.floor(hash2d(x, 7, recipe.seed + 3) * 3.5);
        for (let y = 0; y <= drop; y++) {
          ctx.fillStyle = recipe.topColors[(x + y) % recipe.topColors.length];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    case 'trapdoor':
      if (recipe.style === 'grate') {
        drawExtraRecipe(ctx, { kind: 'copper_grate', base: recipe.base, light: shadeColor(recipe.base, 26), dark: recipe.dark, seed: recipe.seed });
        break;
      }
      pxNoise(ctx, recipe.base, 14, recipe.seed);
      ctx.fillStyle = recipe.dark;
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillRect(0, 13, 16, 3);
      ctx.fillRect(0, 0, 3, 16);
      ctx.fillRect(13, 0, 3, 16);
      if (recipe.style === 'window' || recipe.style === 'iron' || recipe.style === 'copper') {
        ctx.clearRect(3, 3, 4, 4);
        ctx.clearRect(9, 3, 4, 4);
        ctx.clearRect(3, 9, 4, 4);
        ctx.clearRect(9, 9, 4, 4);
      } else if (recipe.style === 'slat') {
        ctx.fillStyle = recipe.dark;
        ctx.fillRect(2, 7, 12, 2);
        ctx.clearRect(3, 3, 10, 3);
        ctx.clearRect(3, 10, 10, 3);
      }
      break;
    case 'door':
      drawPlanks(ctx, recipe.base, recipe.dark, recipe.seed, true);
      ctx.fillStyle = recipe.dark;
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      if (recipe.style === 'window' || recipe.style === 'iron' || recipe.style === 'copper') {
        ctx.fillStyle = '#bfe7f5';
        ctx.fillRect(3, 2, 10, 5);
        ctx.fillStyle = recipe.dark;
        ctx.fillRect(7, 2, 2, 5);
      }
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(12, 8, 2, 2);
      break;
    case 'cross_plant':
      drawCrossPlant(ctx, recipe);
      break;
    case 'sponge':
      pxNoise(ctx, recipe.wet ? '#a8a836' : '#c9c44a', 26, recipe.wet ? 401 : 402);
      ctx.fillStyle = recipe.wet ? '#666b1e' : '#858024';
      [[2, 2], [7, 1], [12, 3], [4, 7], [10, 6], [13, 10], [2, 12], [7, 11], [10, 13]].forEach(([sx, sy]) => {
        ctx.fillRect(sx, sy, 2, 2);
      });
      break;
    case 'sculk':
      if (recipe.variant === 'base') {
        pxNoise(ctx, '#0b2229', 16, 501, ['#07181e', '#0b2229', '#11303b', '#051217']);
        ctx.fillStyle = '#29dfd2';
        [[2, 3], [8, 2], [13, 6], [5, 10], [11, 12], [3, 13]].forEach(([x, y]) => ctx.fillRect(x, y, 2, 1));
      } else if (recipe.variant === 'catalyst_top') {
        pxNoise(ctx, '#d4cdb6', 18, 502);
        ctx.fillStyle = '#29dfd2';
        ctx.fillRect(3, 4, 2, 2);
        ctx.fillRect(11, 3, 2, 3);
        ctx.fillRect(6, 10, 4, 2);
      } else if (recipe.variant === 'catalyst_side') {
        pxNoise(ctx, '#0d262e', 16, 503);
        ctx.fillStyle = '#d4cdb6';
        ctx.fillRect(0, 0, 16, 3);
        ctx.fillStyle = '#29dfd2';
        ctx.fillRect(3, 6, 2, 6);
        ctx.fillRect(10, 5, 2, 7);
      } else {
        pxNoise(ctx, '#133944', 18, 504);
        ctx.fillStyle = '#38f2e6';
        ctx.fillRect(2, 2, 12, 2);
        ctx.fillRect(4, 7, 8, 2);
        ctx.fillStyle = '#071b21';
        ctx.fillRect(3, 10, 10, 5);
      }
      break;
    case 'mushroom_block':
      if (recipe.stem) {
        pxNoise(ctx, '#cbbca1', 18, recipe.seed);
      } else if (recipe.pore) {
        pxNoise(ctx, '#c7b89c', 22, recipe.seed);
        ctx.fillStyle = '#a8997c';
        for (let y = 1; y < 16; y += 3) for (let x = 1; x < 16; x += 3) ctx.fillRect(x, y, 1, 1);
      } else {
        pxNoise(ctx, recipe.color, 20, recipe.seed);
        if (recipe.spots) {
          ctx.fillStyle = recipe.spots;
          ctx.fillRect(2, 2, 3, 3);
          ctx.fillRect(10, 4, 3, 2);
          ctx.fillRect(5, 10, 3, 3);
          ctx.fillRect(11, 11, 2, 2);
        }
      }
      break;
    case 'special':
      drawSpecial(ctx, recipe.name);
      break;
  }
}

function drawSpecial(ctx: CanvasRenderingContext2D, name: string) {
  switch (name) {
    case 'gilded_blackstone':
      pxNoise(ctx, '#2a242c', 22, 601, ['#211c23', '#2e2831', '#3b343f']);
      ctx.fillStyle = '#e6b12b';
      ctx.fillRect(2, 3, 2, 2); ctx.fillRect(9, 2, 3, 2); ctx.fillRect(5, 9, 3, 2); ctx.fillRect(12, 11, 2, 2);
      ctx.fillStyle = '#ffe97a';
      ctx.fillRect(3, 3, 1, 1); ctx.fillRect(10, 2, 1, 1); ctx.fillRect(6, 9, 1, 1);
      break;
    case 'ancient_debris_side':
      pxNoise(ctx, '#5e4239', 24, 602, ['#4a322a', '#5e4239', '#735347', '#3b261f']);
      ctx.fillStyle = '#33201a';
      ctx.fillRect(2, 2, 12, 2); ctx.fillRect(2, 12, 12, 2);
      ctx.fillRect(2, 6, 4, 4); ctx.fillRect(10, 6, 4, 4);
      break;
    case 'ancient_debris_top':
      pxNoise(ctx, '#63463d', 22, 603);
      ctx.fillStyle = '#33201a';
      ctx.fillRect(2, 2, 12, 1); ctx.fillRect(2, 13, 12, 1);
      ctx.fillRect(2, 2, 1, 12); ctx.fillRect(13, 2, 1, 12);
      ctx.fillStyle = '#876356';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#3b261f';
      ctx.fillRect(6, 6, 4, 4);
      break;
    case 'carved_pumpkin':
    case 'jack_o_lantern': {
      pxNoise(ctx, '#d47c1f', 20, 604);
      for (let x = 2; x < 16; x += 4) { ctx.fillStyle = '#9e5410'; ctx.fillRect(x, 0, 1, 16); }
      ctx.fillStyle = name === 'jack_o_lantern' ? '#ffea61' : '#3a220c';
      ctx.fillRect(3, 4, 3, 3); ctx.fillRect(10, 4, 3, 3);
      ctx.fillRect(7, 7, 2, 2);
      ctx.fillRect(3, 10, 10, 3);
      if (name === 'jack_o_lantern') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(4, 5, 1, 1); ctx.fillRect(11, 5, 1, 1);
      }
      break;
    }
    case 'beehive_front':
    case 'bee_nest_front': {
      const base = name === 'beehive_front' ? '#b89456' : '#d6b04d';
      const dark = name === 'beehive_front' ? '#7d5e2e' : '#967122';
      drawPlanks(ctx, base, dark, 605);
      ctx.fillStyle = '#241a0d';
      ctx.fillRect(5, 5, 6, 3);
      ctx.fillRect(6, 10, 4, 3);
      break;
    }
    case 'barrel_side':
      drawPlanks(ctx, '#87643b', '#5c4123', 606, true);
      ctx.fillStyle = '#3e4145';
      ctx.fillRect(0, 3, 16, 2); ctx.fillRect(0, 11, 16, 2);
      break;
    case 'barrel_top':
      drawPlanks(ctx, '#8c693e', '#593f21', 607, false);
      ctx.fillStyle = '#4f381d';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = '#3a3d42';
      ctx.fillRect(11, 7, 2, 2);
      break;
    case 'blast_furnace_front':
      pxNoise(ctx, '#6e6e72', 20, 608);
      ctx.fillStyle = '#323236'; ctx.fillRect(2, 2, 12, 5);
      ctx.fillStyle = '#1b1b1d'; ctx.fillRect(3, 8, 10, 6);
      ctx.fillStyle = '#ff922b'; ctx.fillRect(4, 11, 8, 2);
      break;
    case 'smoker_front':
      drawCobble(ctx, '#66625c', 609, false);
      ctx.fillStyle = '#3a2d1e'; ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillStyle = '#1f1c19'; ctx.fillRect(4, 5, 8, 7);
      ctx.fillStyle = '#4d443c'; ctx.fillRect(4, 7, 8, 1);
      break;
    case 'cartography_top':
      drawPlanks(ctx, '#6e4e2e', '#4a3118', 610);
      ctx.fillStyle = '#d4c392'; ctx.fillRect(2, 2, 10, 10);
      ctx.fillStyle = '#5c946e'; ctx.fillRect(4, 4, 4, 3);
      ctx.fillStyle = '#4c80a8'; ctx.fillRect(7, 7, 4, 4);
      break;
    case 'fletching_top':
      drawPlanks(ctx, '#c9b683', '#998759', 611);
      ctx.fillStyle = '#474747'; ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#d4483d'; ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(7, 7, 2, 2);
      break;
    case 'smithing_top':
      pxNoise(ctx, '#393a40', 18, 612);
      ctx.fillStyle = '#52545c'; ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#25262b'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#8b909c'; ctx.fillRect(5, 5, 6, 6);
      break;
    case 'loom_front':
      drawPlanks(ctx, '#9c7849', '#6b4f2b', 613);
      ctx.fillStyle = '#e8dfd1';
      for (let x = 3; x <= 12; x += 2) ctx.fillRect(x, 3, 1, 10);
      ctx.fillStyle = '#9c3b34'; ctx.fillRect(3, 7, 10, 2);
      break;
    case 'stonecutter_top':
      drawPolished(ctx, '#a8a69e', '#cccac2', '#706e67', 614);
      ctx.fillStyle = '#d4d8de'; ctx.fillRect(2, 7, 12, 2);
      ctx.fillStyle = '#4e5259'; ctx.fillRect(5, 6, 6, 4);
      break;
    case 'chiseled_bookshelf':
      drawPlanks(ctx, '#a2824e', '#6f552f', 615);
      ctx.fillStyle = '#2b1e10';
      ctx.fillRect(2, 2, 12, 5); ctx.fillRect(2, 9, 12, 5);
      ctx.fillStyle = '#47321d';
      ctx.fillRect(5, 2, 1, 5); ctx.fillRect(10, 2, 1, 5);
      ctx.fillRect(5, 9, 1, 5); ctx.fillRect(10, 9, 1, 5);
      break;
    case 'enchanting_top':
      pxNoise(ctx, '#1b142c', 18, 616);
      ctx.fillStyle = '#a82222'; ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#5fe0d6';
      ctx.fillRect(0, 0, 3, 3); ctx.fillRect(13, 0, 3, 3);
      ctx.fillRect(0, 13, 3, 3); ctx.fillRect(13, 13, 3, 3);
      break;
    case 'enchanting_side':
      pxNoise(ctx, '#1b142c', 18, 617);
      ctx.fillStyle = '#a82222'; ctx.fillRect(0, 0, 16, 4);
      ctx.fillStyle = '#5fe0d6'; ctx.fillRect(0, 0, 3, 5); ctx.fillRect(13, 0, 3, 5);
      break;
    case 'jukebox_top':
      drawPlanks(ctx, '#69412d', '#3e2316', 618);
      ctx.fillStyle = '#141414'; ctx.fillRect(3, 7, 10, 2);
      break;
    case 'note_block':
      drawPlanks(ctx, '#69412d', '#3e2316', 619);
      ctx.fillStyle = '#8c5d45'; ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#4a2b1b'; ctx.fillRect(4, 4, 8, 8);
      break;
    case 'beacon':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(180,242,250,0.45)'; ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#251a38'; ctx.fillRect(2, 12, 12, 3);
      ctx.fillStyle = '#6cf7f2'; ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#d4f7ff';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      break;
    case 'ender_chest_front':
      pxNoise(ctx, '#1c3336', 18, 620);
      ctx.fillStyle = '#0c1c1e';
      ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      ctx.fillStyle = '#43e0d3'; ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#218077'; ctx.fillRect(7, 7, 2, 2);
      break;
    case 'respawn_anchor_side':
      pxNoise(ctx, '#261a36', 20, 621);
      ctx.fillStyle = '#9b30ff';
      ctx.fillRect(2, 4, 12, 2); ctx.fillRect(2, 10, 12, 2);
      ctx.fillStyle = '#e0a8ff'; ctx.fillRect(6, 4, 4, 2);
      break;
    case 'respawn_anchor_top':
      pxNoise(ctx, '#261a36', 18, 622);
      ctx.fillStyle = '#ffbf36'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#9b30ff'; ctx.fillRect(5, 5, 6, 6);
      break;
    case 'lodestone_side':
      drawPolished(ctx, '#949399', '#bab9bf', '#5c5b61', 623);
      ctx.fillStyle = '#4f4e54';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#d1d0d6';
      ctx.fillRect(6, 6, 4, 4);
      break;
    case 'crafter_front':
      drawPolished(ctx, '#6b6d73', '#9698a1', '#414247', 624);
      ctx.fillStyle = '#a2724e'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#2e1d10';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ctx.fillRect(4 + c * 3, 4 + r * 3, 2, 2);
      break;
    case 'spawner':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#24313d';
      ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      ctx.fillRect(5, 0, 1, 16); ctx.fillRect(10, 0, 1, 16);
      ctx.fillRect(0, 5, 16, 1); ctx.fillRect(0, 10, 16, 1);
      ctx.fillStyle = '#47657f';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 5, 16, 1);
      break;
    case 'trial_spawner':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#38464a';
      ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      ctx.fillStyle = '#d47f3f';
      ctx.fillRect(5, 0, 2, 16); ctx.fillRect(9, 0, 2, 16);
      ctx.fillRect(0, 6, 16, 2);
      break;
    case 'dried_kelp_side':
      pxNoise(ctx, '#2b381b', 20, 625, ['#212c14', '#2b381b', '#3b4a26']);
      ctx.fillStyle = '#8b8347';
      ctx.fillRect(0, 4, 16, 1); ctx.fillRect(0, 11, 16, 1);
      ctx.fillRect(7, 0, 1, 16);
      break;
    case 'bone_side':
      pxNoise(ctx, '#e3e0d3', 14, 626);
      ctx.fillStyle = '#c4c0b0';
      ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(4, 2, 1, 12); ctx.fillRect(11, 2, 1, 12);
      break;
    case 'bone_top':
      drawPolished(ctx, '#d4d1c3', '#ebe8db', '#aba798', 627);
      ctx.fillStyle = '#8f8b7d'; ctx.fillRect(5, 5, 6, 6);
      break;
    case 'slime_block':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(115, 198, 92, 0.72)'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(92, 173, 71, 0.92)'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#b4f29e'; ctx.fillRect(4, 4, 3, 2);
      break;
    case 'honey_block':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(245, 174, 44, 0.78)'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(219, 134, 18, 0.92)'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#ffe58a'; ctx.fillRect(3, 3, 10, 2);
      break;
    case 'honeycomb':
      pxNoise(ctx, '#e69f1e', 18, 628);
      ctx.fillStyle = '#f8c83c';
      for (let y = 0; y < 16; y += 4) for (let x = (y % 8 === 0 ? 0 : 2); x < 16; x += 4) ctx.fillRect(x, y, 3, 3);
      ctx.fillStyle = '#b56d0b';
      for (let y = 3; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      break;
    case 'cake_top':
      pxNoise(ctx, '#f7f3eb', 10, 629);
      ctx.fillStyle = '#cf2a27';
      ctx.fillRect(3, 3, 2, 2); ctx.fillRect(10, 4, 2, 2); ctx.fillRect(6, 10, 2, 2); ctx.fillRect(11, 11, 2, 2);
      break;
    case 'cake_side':
      pxNoise(ctx, '#c9884f', 18, 630);
      ctx.fillStyle = '#f7f3eb'; ctx.fillRect(0, 0, 16, 5);
      ctx.fillRect(2, 5, 3, 2); ctx.fillRect(8, 5, 2, 3); ctx.fillRect(13, 5, 2, 2);
      break;
    case 'rail':
    case 'powered_rail':
    case 'detector_rail':
    case 'activator_rail':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#6f552f';
      ctx.fillRect(1, 2, 14, 2); ctx.fillRect(1, 7, 14, 2); ctx.fillRect(1, 12, 14, 2);
      ctx.fillStyle = name === 'powered_rail' ? '#d9a429' : '#9ba1a8';
      ctx.fillRect(3, 0, 2, 16); ctx.fillRect(11, 0, 2, 16);
      if (name === 'powered_rail' || name === 'activator_rail') {
        ctx.fillStyle = '#d91e18';
        ctx.fillRect(5, 4, 6, 1); ctx.fillRect(5, 10, 6, 1);
      } else if (name === 'detector_rail') {
        ctx.fillStyle = '#5c5c5c'; ctx.fillRect(5, 5, 6, 6);
        ctx.fillStyle = '#d91e18'; ctx.fillRect(6, 6, 4, 4);
      }
      break;
    case 'cactus_side':
      pxNoise(ctx, '#537b2c', 22, 631);
      for (let x = 2; x < 16; x += 4) { ctx.fillStyle = '#365419'; ctx.fillRect(x, 0, 1, 16); }
      ctx.fillStyle = '#1f2e10';
      ctx.fillRect(1, 3, 1, 1); ctx.fillRect(14, 6, 1, 1); ctx.fillRect(5, 10, 1, 1); ctx.fillRect(10, 12, 1, 1);
      break;
    case 'cactus_top':
      pxNoise(ctx, '#618f34', 18, 632);
      ctx.fillStyle = '#365419';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      break;
    case 'dirt_path_top':
      pxNoise(ctx, '#947941', 26, 633, ['#856b38', '#947941', '#a6894d', '#7d6334']);
      break;
    case 'farmland_dry':
    case 'farmland_wet': {
      const c = name === 'farmland_wet' ? '#4a2e18' : '#855c3c';
      pxNoise(ctx, c, 24, 634);
      ctx.fillStyle = shadeColor(c, -22);
      for (let y = 2; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      break;
    }
    case 'iron_bars':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#6c727a';
      ctx.fillRect(3, 0, 2, 16); ctx.fillRect(11, 0, 2, 16);
      ctx.fillRect(0, 4, 16, 2); ctx.fillRect(0, 11, 16, 2);
      ctx.fillStyle = '#9aa0a8';
      ctx.fillRect(3, 0, 1, 16); ctx.fillRect(11, 0, 1, 16);
      break;
    case 'chain':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#373e47';
      ctx.fillRect(6, 1, 4, 6); ctx.fillRect(6, 9, 4, 6);
      ctx.clearRect(7, 2, 2, 4); ctx.clearRect(7, 10, 2, 4);
      ctx.fillStyle = '#606975'; ctx.fillRect(7, 6, 2, 4);
      break;
    case 'chorus_plant':
      pxNoise(ctx, '#5a365a', 26, 635, ['#482848', '#5a365a', '#6d456d', '#3a1e3a']);
      break;
    case 'chorus_flower':
      pxNoise(ctx, '#a689a6', 20, 636);
      ctx.fillStyle = '#4e2d4e'; ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#d4bed4'; ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#f5f0b8'; ctx.fillRect(6, 6, 4, 4);
      break;
    case 'dragon_egg':
      pxNoise(ctx, '#0f0c14', 18, 637);
      ctx.fillStyle = '#2d1545';
      ctx.fillRect(3, 3, 2, 3); ctx.fillRect(10, 5, 2, 2); ctx.fillRect(6, 10, 3, 2); ctx.fillRect(12, 11, 2, 2);
      break;
    case 'end_portal_frame_top':
      pxNoise(ctx, '#4f7a6d', 20, 638);
      ctx.fillStyle = '#dbd39a';
      ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      ctx.fillStyle = '#1b3d33'; ctx.fillRect(4, 4, 8, 8);
      break;
    case 'end_portal_frame_side':
      pxNoise(ctx, '#dbd39a', 20, 639);
      ctx.fillStyle = '#4f7a6d'; ctx.fillRect(0, 0, 16, 4);
      ctx.fillStyle = '#36574c'; ctx.fillRect(2, 2, 3, 2); ctx.fillRect(11, 2, 3, 2);
      break;
    case 'froglight_ochre':
      pxNoise(ctx, '#f5e08f', 24, 640);
      ctx.fillStyle = '#fff9d6'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#c9a653'; ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      break;
    case 'froglight_verdant':
      pxNoise(ctx, '#b8e8b0', 24, 641);
      ctx.fillStyle = '#ebffe6'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#7bb074'; ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      break;
    case 'froglight_pearlescent':
      pxNoise(ctx, '#e6cce0', 24, 642);
      ctx.fillStyle = '#fff2fc'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#b894b0'; ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      break;
    case 'shroomlight':
      pxNoise(ctx, '#f2993d', 34, 643, ['#d96e21', '#f2993d', '#ffcb5c', '#ffe89c', '#bf5115']);
      break;
    case 'command_block':
    case 'repeating_command_block':
    case 'chain_command_block': {
      const col = name === 'repeating_command_block' ? '#6d479e' : name === 'chain_command_block' ? '#49876e' : '#b87a56';
      drawPolished(ctx, col, shadeColor(col, 24), shadeColor(col, -24), 644);
      ctx.fillStyle = '#1f1f24'; ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#6cf0a8'; ctx.fillRect(5, 5, 6, 6);
      break;
    }
    case 'nether_portal':
      pxNoise(ctx, '#7329d9', 36, 645, ['#4c1499', '#7329d9', '#a65cff', '#c48aff']);
      break;
    case 'end_portal':
      pxNoise(ctx, '#06060a', 10, 646);
      ctx.fillStyle = '#4ad1c8';
      ctx.fillRect(2, 4, 1, 1); ctx.fillRect(11, 2, 1, 1); ctx.fillRect(7, 11, 1, 1); ctx.fillRect(13, 12, 1, 1);
      break;
    case 'creaking_heart':
      pxNoise(ctx, '#474340', 22, 647);
      ctx.fillStyle = '#eb7d1c'; ctx.fillRect(4, 5, 8, 6);
      ctx.fillStyle = '#ffbe47'; ctx.fillRect(6, 6, 4, 4);
      break;
    case 'vault':
      pxNoise(ctx, '#38464d', 20, 648);
      ctx.fillStyle = '#242c30'; ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#d48135'; ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillStyle = '#ffb838'; ctx.fillRect(6, 6, 4, 4);
      break;
    case 'bookshelf':
      drawPlanks(ctx, '#a2824e', '#6f552f', 649);
      [2, 9].forEach((ry) => {
        const cols = ['#9c2a2a', '#2c6896', '#2e7d43', '#c9a12c', '#7c3f8a'];
        ctx.fillStyle = '#2d1c0f'; ctx.fillRect(0, ry, 16, 5);
        for (let bx = 0; bx < 16; bx += 2) {
          ctx.fillStyle = cols[(bx + ry) % cols.length]; ctx.fillRect(bx, ry, 2, 5);
        }
      });
      break;
    case 'powder_snow':
      pxNoise(ctx, '#f2f7fa', 12, 650, ['#f7fbfd', '#eaf2f7', '#ffffff', '#ddeaf2']);
      break;
    case 'blue_ice':
      pxNoise(ctx, '#74a7fd', 20, 651, ['#679cfa', '#74a7fd', '#8cb9ff', '#5889e8']);
      ctx.fillStyle = '#b9d6ff'; ctx.fillRect(2, 3, 5, 1); ctx.fillRect(9, 10, 4, 1);
      break;
    case 'frosted_ice':
      pxNoise(ctx, '#99c4ff', 18, 652);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(2, 2, 4, 1); ctx.fillRect(6, 3, 3, 1); ctx.fillRect(4, 11, 5, 1);
      break;
    case 'dripstone_block':
      pxNoise(ctx, '#866b5c', 26, 653, ['#735b4e', '#866b5c', '#997d6d', '#634d42']);
      break;
    case 'soul_soil':
      pxNoise(ctx, '#4b392e', 24, 654);
      ctx.fillStyle = '#382a21';
      ctx.fillRect(0, 3, 16, 2); ctx.fillRect(0, 9, 16, 2);
      break;
    case 'basalt_side':
      for (let x = 0; x < 16; x++) {
        const tone = (hash2d(x, 1, 655) - 0.5) * 32;
        for (let y = 0; y < 16; y++) {
          ctx.fillStyle = shadeColor('#4f4f54', tone + (hash2d(x, y, 656) - 0.5) * 20);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    case 'basalt_top':
      drawPolished(ctx, '#545459', '#707075', '#343438', 657);
      ctx.fillStyle = '#3f3f44'; ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#5c5c61'; ctx.fillRect(5, 5, 6, 6);
      break;
    case 'mud':
      pxNoise(ctx, '#3c383b', 22, 658, ['#322f32', '#3c383b', '#474246', '#2b282b']);
      break;
    case 'packed_mud':
      pxNoise(ctx, '#8e6a4f', 28, 659, ['#78573f', '#8e6a4f', '#a37e62', '#6e503a']);
      break;
    case 'rooted_dirt':
      pxNoise(ctx, '#866043', 30, 660, ['#79553a', '#866043', '#946c4c', '#6c4b32']);
      ctx.fillStyle = '#b59a7a';
      ctx.fillRect(3, 2, 2, 1); ctx.fillRect(9, 4, 2, 2); ctx.fillRect(4, 9, 3, 1); ctx.fillRect(11, 11, 2, 2);
      break;
    case 'suspicious_sand':
      pxNoise(ctx, '#dbcf9e', 28, 661);
      ctx.fillStyle = '#a89a6a';
      ctx.fillRect(3, 3, 3, 2); ctx.fillRect(10, 7, 3, 2); ctx.fillRect(5, 11, 2, 3);
      break;
    case 'suspicious_gravel':
      pxNoise(ctx, '#847f7e', 42, 662);
      ctx.fillStyle = '#595454';
      ctx.fillRect(4, 3, 2, 3); ctx.fillRect(10, 6, 3, 2); ctx.fillRect(3, 11, 3, 2);
      break;
    case 'heavy_core':
      drawPolished(ctx, '#4f545c', '#7a808a', '#2e3136', 663);
      ctx.fillStyle = '#25282c'; ctx.fillRect(5, 5, 6, 6);
      break;
    case 'lightning_rod':
      drawPolished(ctx, '#c06b4f', '#e69478', '#8c442d', 664);
      break;
    case 'composter_side':
      drawPlanks(ctx, '#73502b', '#4f351a', 665, true);
      ctx.fillStyle = '#472f16'; ctx.fillRect(0, 3, 16, 2); ctx.fillRect(0, 11, 16, 2);
      break;
    case 'cauldron_side':
      drawPolished(ctx, '#404045', '#5e5e66', '#252529', 666);
      break;
    case 'anvil':
      drawPolished(ctx, '#444447', '#66666b', '#272729', 667);
      break;
    case 'ladder':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#8b683b';
      ctx.fillRect(2, 0, 2, 16); ctx.fillRect(12, 0, 2, 16);
      ctx.fillStyle = '#a67f4c';
      ctx.fillRect(2, 2, 12, 2); ctx.fillRect(2, 6, 12, 2); ctx.fillRect(2, 10, 12, 2); ctx.fillRect(2, 14, 12, 2);
      break;
    case 'scaffolding_top':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#b89f51';
      ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      ctx.fillStyle = '#d9c06c';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#8f7836';
      ctx.fillRect(4, 4, 8, 8);
      break;
    case 'scaffolding_side':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#b89f51';
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 7, 16, 2);
      break;
    case 'campfire_log':
      drawPlanks(ctx, '#6e4e2a', '#422c14', 668);
      ctx.fillStyle = '#ff7b1c'; ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#ffe052'; ctx.fillRect(6, 6, 4, 4);
      break;
    case 'sea_pickle':
      pxNoise(ctx, '#586e39', 20, 669);
      ctx.fillStyle = '#89b560'; ctx.fillRect(4, 2, 8, 4);
      break;
    case 'turtle_egg':
      pxNoise(ctx, '#ebe8dc', 14, 670);
      ctx.fillStyle = '#63a884';
      ctx.fillRect(3, 4, 2, 2); ctx.fillRect(10, 6, 2, 2); ctx.fillRect(6, 11, 2, 2);
      break;
    case 'resin_clump':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#e06c1b';
      ctx.fillRect(2, 2, 4, 4); ctx.fillRect(9, 4, 5, 4); ctx.fillRect(4, 9, 6, 5);
      ctx.fillStyle = '#ffa84a'; ctx.fillRect(3, 3, 2, 1); ctx.fillRect(10, 5, 2, 1);
      break;
    case 'glow_lichen':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#6f8f7b';
      ctx.fillRect(1, 2, 5, 2); ctx.fillRect(9, 4, 5, 3); ctx.fillRect(3, 9, 6, 3); ctx.fillRect(10, 11, 4, 3);
      ctx.fillStyle = '#a3e8c0';
      ctx.fillRect(2, 2, 2, 1); ctx.fillRect(11, 5, 2, 1); ctx.fillRect(5, 10, 2, 1);
      break;
    case 'pink_petals':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#6b9445';
      ctx.fillRect(3, 5, 3, 2); ctx.fillRect(9, 10, 3, 2);
      ctx.fillStyle = '#f5b5cb';
      ctx.fillRect(2, 2, 4, 4); ctx.fillRect(10, 2, 4, 4); ctx.fillRect(4, 10, 4, 4); ctx.fillRect(11, 9, 3, 4);
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(3, 3, 1, 1); ctx.fillRect(11, 3, 1, 1); ctx.fillRect(5, 11, 1, 1);
      break;
    case 'barrier':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#d92121';
      ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      for (let i = 2; i < 14; i++) ctx.fillRect(i, i, 2, 2);
      break;
    case 'structure_block':
      pxNoise(ctx, '#4f3a59', 16, 671);
      ctx.fillStyle = '#a985bd';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(6, 3, 4, 2); ctx.fillRect(6, 7, 4, 2); ctx.fillRect(6, 11, 4, 2);
      break;
    case 'jigsaw':
      pxNoise(ctx, '#6e5c78', 16, 672);
      ctx.fillStyle = '#d4d0db';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#3b2f42';
      ctx.fillRect(5, 5, 6, 6);
      break;
    case 'target_top':
      ctx.fillStyle = '#f2e8dc'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d93829'; ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#f2e8dc'; ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#d93829'; ctx.fillRect(7, 7, 2, 2);
      break;
    case 'light_block':
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = 'rgba(255, 240, 150, 0.72)';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#fffbd6';
      ctx.fillRect(6, 6, 4, 4);
      break;
    case 'grindstone':
      pxNoise(ctx, '#8c8c8c', 22, 673);
      ctx.fillStyle = '#634729';
      ctx.fillRect(0, 12, 16, 4);
      break;
    case 'bell':
      drawMineral(ctx, '#f2c738', '#ffea75', '#ab7c0a', 674);
      break;
    case 'head_skeleton':
      pxNoise(ctx, '#d4d1cb', 14, 675);
      ctx.fillStyle = '#333333'; ctx.fillRect(3, 6, 3, 2); ctx.fillRect(10, 6, 3, 2); ctx.fillRect(7, 9, 2, 2); ctx.fillRect(4, 12, 8, 1);
      break;
    case 'head_wither':
      pxNoise(ctx, '#29292b', 14, 676);
      ctx.fillStyle = '#121214'; ctx.fillRect(3, 6, 3, 2); ctx.fillRect(10, 6, 3, 2); ctx.fillRect(7, 9, 2, 2); ctx.fillRect(4, 12, 8, 1);
      break;
    case 'head_zombie':
      pxNoise(ctx, '#5c7d41', 18, 677);
      ctx.fillStyle = '#1f2b14'; ctx.fillRect(3, 6, 3, 2); ctx.fillRect(10, 6, 3, 2); ctx.fillRect(6, 10, 4, 2);
      break;
    case 'head_creeper':
      pxNoise(ctx, '#58a846', 22, 678);
      ctx.fillStyle = '#1b2b17'; ctx.fillRect(3, 4, 3, 3); ctx.fillRect(10, 4, 3, 3);
      ctx.fillRect(6, 7, 4, 3); ctx.fillRect(5, 10, 6, 3);
      break;
    case 'head_piglin':
      pxNoise(ctx, '#c78f69', 18, 679);
      ctx.fillStyle = '#f2ebe1'; ctx.fillRect(4, 10, 2, 2); ctx.fillRect(10, 10, 2, 2);
      ctx.fillStyle = '#5c3c28'; ctx.fillRect(6, 7, 4, 3);
      break;
    case 'head_player':
      pxNoise(ctx, '#b88b68', 14, 680);
      ctx.fillStyle = '#472f1c'; ctx.fillRect(0, 0, 16, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(3, 7, 2, 2); ctx.fillRect(11, 7, 2, 2);
      ctx.fillStyle = '#3f2e8f'; ctx.fillRect(4, 7, 1, 2); ctx.fillRect(11, 7, 1, 2);
      break;
    case 'head_dragon':
      pxNoise(ctx, '#1b1a1f', 16, 681);
      ctx.fillStyle = '#b842e8'; ctx.fillRect(3, 6, 3, 2); ctx.fillRect(10, 6, 3, 2);
      break;
    default:
      pxNoise(ctx, '#888888', 20, 699);
      break;
  }
}

function drawMineral(ctx: CanvasRenderingContext2D, base: string, light: string, dark: string, seed: number) {
  pxNoise(ctx, base, 16, seed);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = light;
    ctx.fillRect(i, 0, 1, 1); ctx.fillRect(0, i, 1, 1);
    ctx.fillStyle = dark;
    ctx.fillRect(i, 15, 1, 1); ctx.fillRect(15, i, 1, 1);
  }
}
