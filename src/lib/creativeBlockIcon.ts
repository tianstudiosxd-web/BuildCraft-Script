import { BLOCK_MAP, getBlockThumbnail } from './blocks';
import { resolveBuilderBlockShortId, toBedrockBlockId } from './bedrockIds';

export interface CreativeIconInput {
  id: string;
  iconCode: string;
  iconUrl: string;
  tint?: string;
}

const iconCache = new Map<string, string>();
const imgCache = new Map<string, HTMLImageElement | 'loading' | 'failed'>();
const listeners = new Set<() => void>();
let notifyTimer: ReturnType<typeof setTimeout> | null = null;

function notifyIconReady() {
  if (notifyTimer !== null) return;
  notifyTimer = setTimeout(() => {
    notifyTimer = null;
    listeners.forEach((cb) => cb());
  }, 60);
}

export function subscribeCreativeIconUpdates(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

type FallbackShape =
  | 'cube'
  | 'slab'
  | 'stairs'
  | 'wall'
  | 'fence'
  | 'fence_gate'
  | 'carpet'
  | 'button'
  | 'trapdoor'
  | 'lightning_rod'
  | 'copper_chest'
  | 'straw_bed';

const MC_CHEST_ENTITY_BASE = 'https://assets.mcasset.cloud/26.4/assets/minecraft/textures/entity/chest/';

function getCopperChestEntityUrl(shortId: string): string | null {
  if (!shortId.endsWith('copper_chest')) return null;
  if (shortId.includes('oxidized')) return `${MC_CHEST_ENTITY_BASE}copper_oxidized.png`;
  if (shortId.includes('weathered')) return `${MC_CHEST_ENTITY_BASE}copper_weathered.png`;
  if (shortId.includes('exposed')) return `${MC_CHEST_ENTITY_BASE}copper_exposed.png`;
  return `${MC_CHEST_ENTITY_BASE}copper.png`;
}

const FLAT_SPRITE_PATTERN =
  /(^|_)(sapling|flower|tulip|orchid|poppy|dandelion|allium|bluet|daisy|cornflower|lily|rose|bush|grass|fern|vine|vines|kelp|seagrass|roots|rail|ladder|chain|bars|pane|torch|lantern|door|sign|hanging_sign|banner|bed|candle|coral|coral_fan|dripleaf|dripstone|amethyst_bud|amethyst_cluster|lichen|vein|petals|wildflowers|leaf_litter|frogspawn|egg|web|cobweb|reeds|sugar_cane|waterlily|deadbush|dead_bush|bamboo|sprouts|fungus|blossom|brewing_stand|cauldron|hopper|campfire|repeater|comparator|hook|lever|bell|rod|pot|item_frame|painting|string|redstone|powder|fire|water|lava|portal|scaffolding)($|_)/;

function detectFallbackShape(shortId: string, iconCode: string): FallbackShape | null {
  if (!iconCode.startsWith('b:')) return null;

  if (shortId === 'straw_bed') return 'straw_bed';
  if (shortId.endsWith('lightning_rod')) return 'lightning_rod';
  if (shortId.endsWith('_stairs')) return 'stairs';
  if (shortId.endsWith('_slab')) return 'slab';
  if (shortId.endsWith('_wall')) return 'wall';
  if (shortId.endsWith('_fence_gate')) return 'fence_gate';
  if (shortId.endsWith('_fence')) return 'fence';
  if (shortId.endsWith('_carpet') || shortId.endsWith('_pressure_plate')) {
    return 'carpet';
  }
  if (shortId.endsWith('_button')) return 'button';
  if (shortId.endsWith('_trapdoor')) return 'trapdoor';
  if (shortId.endsWith('_block') || shortId.endsWith('_powder')) return 'cube';

  if (FLAT_SPRITE_PATTERN.test(shortId)) return null;
  return 'cube';
}

function getLoadedImage(url: string): HTMLImageElement | null {
  const cached = imgCache.get(url);
  if (cached && cached !== 'loading' && cached !== 'failed') return cached;
  if (cached === 'loading' || cached === 'failed') return null;

  imgCache.set(url, 'loading');
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    imgCache.set(url, img);
    notifyIconReady();
  };
  img.onerror = () => {
    imgCache.set(url, 'failed');
    notifyIconReady();
  };
  img.src = url;
  return null;
}

// Isometric projection helper matching Minecraft inventory 3D block orientation (x right-down, z left-down, y up)
function projectIso(x: number, y: number, z: number, scale = 1): [number, number] {
  const cx = 24;
  const cy = 24.5;
  const sx = 17.2 * scale;
  const sy = 10.0 * scale;
  const sh = 19.6 * scale;
  const px = cx + (x - z) * sx;
  const py = cy + (x + z) * sy - (y - 0.5) * sh;
  return [px, py];
}

function drawQuadUV(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  shade: number,
  tint?: string,
) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Affine map from unit square [0..sw, 0..sh] -> parallelogram (p0, p1, p2)
  const a = (p1[0] - p0[0]) / sw;
  const b = (p1[1] - p0[1]) / sw;
  const c = (p2[0] - p0[0]) / sh;
  const d = (p2[1] - p0[1]) / sh;
  ctx.transform(a, b, c, d, p0[0], p0[1]);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  if (tint) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, sw, sh);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  if (shade < 1) {
    ctx.fillStyle = `rgba(0, 0, 0, ${(1 - shade).toFixed(3)})`;
    ctx.fillRect(0, 0, sw, sh);
  }
  ctx.restore();
}

function drawQuad(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  shade: number,
  tint?: string,
) {
  const sw = Math.min(16, img.naturalWidth || 16);
  const sh = Math.min(16, img.naturalHeight || 16);
  drawQuadUV(ctx, img, 0, 0, sw, sh, p0, p1, p2, shade, tint);
}

function drawIsoBoxUV(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  sideUV: [number, number, number, number],
  topUV: [number, number, number, number],
  scale = 1,
  tint?: string,
) {
  const ox0 = x0 - 0.5;
  const ox1 = x1 - 0.5;
  const oz0 = z0 - 0.5;
  const oz1 = z1 - 0.5;

  // Front-left face (+Z)
  drawQuadUV(
    ctx,
    img,
    sideUV[0],
    sideUV[1],
    sideUV[2],
    sideUV[3],
    projectIso(ox0, y1, oz1, scale),
    projectIso(ox1, y1, oz1, scale),
    projectIso(ox0, y0, oz1, scale),
    0.86,
    tint,
  );
  // Front-right face (+X)
  drawQuadUV(
    ctx,
    img,
    sideUV[0],
    sideUV[1],
    sideUV[2],
    sideUV[3],
    projectIso(ox1, y1, oz1, scale),
    projectIso(ox1, y1, oz0, scale),
    projectIso(ox1, y0, oz1, scale),
    0.66,
    tint,
  );
  // Top face (+Y)
  drawQuadUV(
    ctx,
    img,
    topUV[0],
    topUV[1],
    topUV[2],
    topUV[3],
    projectIso(ox0, y1, oz0, scale),
    projectIso(ox1, y1, oz0, scale),
    projectIso(ox0, y1, oz1, scale),
    1.0,
    tint,
  );
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  tint?: string,
) {
  // Coordinates centered around origin in [-0.5, 0.5]
  const ox0 = x0 - 0.5;
  const ox1 = x1 - 0.5;
  const oz0 = z0 - 0.5;
  const oz1 = z1 - 0.5;

  // Front-left face (+Z)
  drawQuad(
    ctx,
    img,
    projectIso(ox0, y1, oz1),
    projectIso(ox1, y1, oz1),
    projectIso(ox0, y0, oz1),
    0.84,
    tint,
  );
  // Front-right face (+X)
  drawQuad(
    ctx,
    img,
    projectIso(ox1, y1, oz1),
    projectIso(ox1, y1, oz0),
    projectIso(ox1, y0, oz1),
    0.66,
    tint,
  );
  // Top face (+Y)
  drawQuad(
    ctx,
    img,
    projectIso(ox0, y1, oz0),
    projectIso(ox1, y1, oz0),
    projectIso(ox0, y1, oz1),
    1.0,
    tint,
  );
}

function renderFallbackShape(
  img: HTMLImageElement,
  shape: FallbackShape,
  tint?: string,
): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;

    switch (shape) {
      case 'cube':
        drawIsoBox(ctx, img, 0, 0, 0, 1, 1, 1, tint);
        break;
      case 'slab':
        drawIsoBox(ctx, img, 0, 0, 0, 1, 0.5, 1, tint);
        break;
      case 'stairs':
        // Bottom full step + back upper step
        drawIsoBox(ctx, img, 0, 0, 0, 1, 0.5, 1, tint);
        drawIsoBox(ctx, img, 0, 0.5, 0, 1, 1, 0.5, tint);
        break;
      case 'wall':
        drawIsoBox(ctx, img, 0.25, 0, 0.25, 0.75, 1, 0.75, tint);
        drawIsoBox(ctx, img, 0.0, 0, 0.3125, 1.0, 0.8125, 0.6875, tint);
        break;
      case 'fence':
        // Back-left and front-right posts + 2 rails
        drawIsoBox(ctx, img, 0.125, 0, 0.375, 0.375, 1, 0.625, tint);
        drawIsoBox(ctx, img, 0.625, 0, 0.375, 0.875, 1, 0.625, tint);
        drawIsoBox(ctx, img, 0.0, 0.375, 0.4375, 1.0, 0.5625, 0.5625, tint);
        drawIsoBox(ctx, img, 0.0, 0.75, 0.4375, 1.0, 0.9375, 0.5625, tint);
        break;
      case 'fence_gate':
        drawIsoBox(ctx, img, 0.0, 0.3125, 0.4375, 0.125, 1.0, 0.5625, tint);
        drawIsoBox(ctx, img, 0.875, 0.3125, 0.4375, 1.0, 1.0, 0.5625, tint);
        drawIsoBox(ctx, img, 0.125, 0.375, 0.4375, 0.875, 0.5625, 0.5625, tint);
        drawIsoBox(ctx, img, 0.125, 0.75, 0.4375, 0.875, 0.9375, 0.5625, tint);
        break;
      case 'carpet':
        drawIsoBox(ctx, img, 0, 0.0, 0, 1, 0.125, 1, tint);
        break;
      case 'button':
        drawIsoBox(ctx, img, 0.3125, 0.35, 0.375, 0.6875, 0.56, 0.625, tint);
        break;
      case 'trapdoor':
        drawIsoBox(ctx, img, 0, 0.0, 0, 1, 0.1875, 1, tint);
        break;
      case 'lightning_rod':
        // Official template_lightning_rod.json UV crops: shaft [0,4,2,12], head [0,0,4,4]
        drawIsoBoxUV(
          ctx,
          img,
          7 / 16,
          0,
          7 / 16,
          9 / 16,
          12 / 16,
          9 / 16,
          [0, 4, 2, 12],
          [0, 4, 2, 2],
          1.42,
          tint,
        );
        drawIsoBoxUV(
          ctx,
          img,
          6 / 16,
          12 / 16,
          6 / 16,
          10 / 16,
          1,
          10 / 16,
          [0, 0, 4, 4],
          [0, 0, 4, 4],
          1.42,
          tint,
        );
        break;
      case 'copper_chest': {
        const drawFlipped = (
          sx: number,
          sy: number,
          sw: number,
          sh: number,
          dx: number,
          dy: number,
          dw: number,
          dh: number,
          flipY: boolean,
        ) => {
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
        // Left-front face (lid + base)
        ctx.save();
        ctx.transform(1.14, 0.57, 0, 1.14, 8, 14);
        drawFlipped(42, 14, 14, 5, 0, 0, 14, 5, true);
        drawFlipped(42, 33, 14, 10, 0, 5, 14, 10, true);
        ctx.drawImage(img, 1, 1, 2, 4, 6, 3, 2, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, 0, 14, 15);
        ctx.restore();
        // Right side face (lid + base)
        ctx.save();
        ctx.transform(1.14, -0.57, 0, 1.14, 24, 22);
        drawFlipped(0, 14, 14, 5, 0, 0, 14, 5, true);
        drawFlipped(0, 33, 14, 10, 0, 5, 14, 10, true);
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        ctx.fillRect(0, 0, 14, 15);
        ctx.restore();
        break;
      }
      case 'straw_bed': {
        // Authentic Minecraft 26.4 64x64 UV layout from straw_bed_head.json & straw_bed_foot.json
        // Scaled down (0.68) and shifted slightly along Z so the 2-block bed + frills center in 48x48.
        const sc = 0.68;
        const p = (x: number, y: number, z: number): [number, number] =>
          projectIso(x - 0.5, y + 0.34, z, sc);

        // Helper for flat straw frill plane facing +Y
        const drawFrill = (
          uv: [number, number, number, number],
          x0: number,
          z0: number,
          x1: number,
          z1: number,
          y: number,
          shade = 1.0,
        ) => {
          drawQuadUV(ctx, img, uv[0], uv[1], uv[2], uv[3], p(x0, y, z0), p(x1, y, z0), p(x0, y, z1), shade);
        };

        // Back-to-front painter's order along +Z:
        // 1) Foot & head back-right (+X) frills slightly protruding underneath
        drawFrill([48, 25, 3, 16], 1.0, 0.0, 1.1875, 1.0, 0.01, 0.94);
        drawFrill([48, 17, 3, 8], 1.0, -0.5, 1.1875, 0.0, 0.01, 0.94);
        // Back-left (-X) frills tucked just visible near top edge
        drawFrill([54, 25, 3, 16], -0.1875, 0.0, 0.0, 1.0, 0.01, 0.96);
        drawFrill([54, 17, 3, 8], -0.1875, -0.5, 0.0, 0.0, 0.01, 0.96);

        // 2) Pillow (far back end: z in [-1.0, -0.5], y in [0, 5/16])
        drawQuadUV(ctx, img, 0, 8, 8, 5, p(1, 5 / 16, -0.5), p(1, 5 / 16, -1.0), p(1, 0, -0.5), 0.7);
        drawQuadUV(ctx, img, 8, 0, 16, 8, p(0, 5 / 16, -1.0), p(1, 5 / 16, -1.0), p(0, 5 / 16, -0.5), 1.0);
        // Top pillow side frills
        drawFrill([40, 0, 2, 8], 1.0, -1.0, 1.125, -0.5, 5 / 16, 0.98);
        drawFrill([0, 0, 2, 8], -0.125, -1.0, 0.0, -0.5, 5 / 16, 0.98);

        // 3) Head base (middle-back: z in [-0.5, 0.0], y in [0, 4/16])
        drawQuadUV(ctx, img, 0, 21, 8, 4, p(1, 4 / 16, 0.0), p(1, 4 / 16, -0.5), p(1, 0, 0.0), 0.7);
        drawQuadUV(ctx, img, 8, 13, 16, 8, p(0, 4 / 16, -0.5), p(1, 4 / 16, -0.5), p(0, 4 / 16, 0.0), 1.0);

        // 4) Foot base (front half: z in [0.0, 1.0], y in [0, 4/16])
        drawQuadUV(ctx, img, 16, 41, 16, 4, p(0, 4 / 16, 1.0), p(1, 4 / 16, 1.0), p(0, 0, 1.0), 0.85);
        drawQuadUV(ctx, img, 0, 41, 16, 4, p(1, 4 / 16, 1.0), p(1, 4 / 16, 0.0), p(1, 0, 1.0), 0.68);
        drawQuadUV(ctx, img, 16, 25, 16, 16, p(0, 4 / 16, 0.0), p(1, 4 / 16, 0.0), p(0, 4 / 16, 1.0), 1.0);

        // 5) Front (+Z) straw frill
        drawFrill([0, 45, 16, 3], 0.0, 1.0, 1.0, 1.1875, 0.01, 0.95);
        break;
      }
    }

    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export type CreativeIconResult =
  | { kind: 'block3d'; src: string }
  | { kind: 'loading' }
  | { kind: 'sprite' };

/**
 * Resolves how a Creative inventory slot should render:
 * - `{ kind: 'block3d', src }`: Ready 3D rendered block icon matching the Builder palette.
 * - `{ kind: 'loading' }`: Confirmed 3D block whose thumbnail is still rendering/loading.
 *   Callers MUST render a blank/neutral placeholder instead of falling back to a flat 2D texture.
 * - `{ kind: 'sprite' }`: Authentic 2D Minecraft item/plant sprite (cushions, swords, food,
 *   ingots, spawn eggs, flowers, etc.) that should render its pixelated `item/` or `block/` PNG.
 */
export function resolveCreativeIcon(item: CreativeIconInput): CreativeIconResult {
  const shortId = toBedrockBlockId(item.id.replace(/^minecraft:/, ''));
  const builderShortId = resolveBuilderBlockShortId(shortId);
  const fullBuilderId = `minecraft:${builderShortId}`;

  if (BLOCK_MAP.has(fullBuilderId)) {
    const thumb = getBlockThumbnail(fullBuilderId);
    return thumb ? { kind: 'block3d', src: thumb } : { kind: 'loading' };
  }

  // Waxed copper blocks share the exact same 3D model & thumbnail as their unwaxed counterpart
  if (shortId.startsWith('waxed_')) {
    const unwaxed = shortId.slice(6);
    const unwaxedBuilderId = `minecraft:${resolveBuilderBlockShortId(unwaxed)}`;
    if (BLOCK_MAP.has(unwaxedBuilderId)) {
      const thumb = getBlockThumbnail(unwaxedBuilderId);
      return thumb ? { kind: 'block3d', src: thumb } : { kind: 'loading' };
    }
  }

  // Oxidized/weathered/exposed copper chests use authentic 64x64 entity chest sheets
  const chestEntityUrl = getCopperChestEntityUrl(shortId);
  if (chestEntityUrl) {
    const cacheKey = `copper_chest|${chestEntityUrl}`;
    const cached = iconCache.get(cacheKey);
    if (cached) return { kind: 'block3d', src: cached };
    const state = imgCache.get(chestEntityUrl);
    if (state !== 'failed') {
      const img = getLoadedImage(chestEntityUrl);
      if (!img) return { kind: 'loading' };
      const dataUrl = renderFallbackShape(img, 'copper_chest');
      if (dataUrl) {
        iconCache.set(cacheKey, dataUrl);
        return { kind: 'block3d', src: dataUrl };
      }
    }
  }

  const shape = detectFallbackShape(shortId, item.iconCode);
  if (!shape) return { kind: 'sprite' };

  const cacheKey = `${shape}|${item.iconUrl}|${item.tint ?? ''}`;
  const cached = iconCache.get(cacheKey);
  if (cached) return { kind: 'block3d', src: cached };

  const state = imgCache.get(item.iconUrl);
  if (state === 'failed') return { kind: 'sprite' };

  const img = getLoadedImage(item.iconUrl);
  if (!img) return { kind: 'loading' };

  const dataUrl = renderFallbackShape(img, shape, item.tint);
  if (dataUrl) {
    iconCache.set(cacheKey, dataUrl);
    return { kind: 'block3d', src: dataUrl };
  }
  return { kind: 'sprite' };
}

export function getCreativeBlockIcon(item: CreativeIconInput): string | null {
  const res = resolveCreativeIcon(item);
  return res.kind === 'block3d' ? res.src : null;
}
