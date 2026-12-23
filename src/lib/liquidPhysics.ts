// Authentic Minecraft liquid physics engine for water, flowing_water, lava, and flowing_lava.
// Handles BFS path-to-dropoff spreading, vertical falling, infinite 2x2 water sources,
// receding/draining when sources are removed, and water+lava cobblestone/obsidian reactions.

import { BLOCK_MAP, isWaterloggablePlantId, parseBlockSpec, withWaterlogged } from './blocks';

export type LiquidFamily = 'water' | 'lava';

export const LIQUID_GRID_HALF = 68;
export const LIQUID_MAX_Y = 31;
export const WATER_TICK_MS = 220;
export const LAVA_TICK_MS = 680;
const MAX_CELLS_PER_TICK = 350;

const CARDINAL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [0, -1], // north
  [1, 0],  // east
  [0, 1],  // south
  [-1, 0], // west
];

// Fragile land blocks that liquids wash away (like vanilla Minecraft).
// Underwater plants (seagrass, tall_seagrass, kelp, coral*) are intentionally preserved.
function isWashableByLiquid(rawId: string): boolean {
  const s = parseBlockSpec(rawId).baseId.replace(/^minecraft:/, '');
  if (
    s === 'short_grass' ||
    s === 'tall_grass' ||
    s === 'fern' ||
    s === 'large_fern' ||
    s === 'deadbush' ||
    s === 'dead_bush' ||
    s === 'short_dry_grass' ||
    s === 'tall_dry_grass' ||
    s === 'dandelion' ||
    s === 'poppy' ||
    s === 'blue_orchid' ||
    s === 'allium' ||
    s === 'azure_bluet' ||
    s === 'oxeye_daisy' ||
    s === 'cornflower' ||
    s === 'lily_of_the_valley' ||
    s === 'wither_rose' ||
    s === 'torchflower' ||
    s === 'open_eyeblossom' ||
    s === 'closed_eyeblossom' ||
    s === 'pink_petals' ||
    s === 'wildflowers' ||
    s === 'leaf_litter' ||
    s === 'red_mushroom' ||
    s === 'brown_mushroom' ||
    s === 'crimson_roots' ||
    s === 'warped_roots' ||
    s === 'nether_sprouts' ||
    s === 'torch' ||
    s === 'soul_torch' ||
    s === 'redstone_torch' ||
    s === 'copper_torch' ||
    s === 'redstone_wire' ||
    s === 'snow_layer' ||
    s === 'trip_wire' ||
    s === 'web' ||
    s === 'sugar_cane' ||
    s === 'reeds' ||
    s === 'fire' ||
    s === 'soul_fire'
  ) {
    return true;
  }
  return s.endsWith('_tulip') || s.endsWith('_carpet') || s.endsWith('_button');
}

function isAirOrEmpty(blocks: Record<string, string>, key: string): boolean {
  const raw = blocks[key];
  if (!raw) return true;
  const s = parseBlockSpec(raw).baseId.replace(/^minecraft:/, '');
  return s === 'air' || s === 'cave_air' || s === 'void_air' || s === 'structure_void';
}

export function getLiquidFamily(rawId: string | undefined): LiquidFamily | null {
  if (!rawId) return null;
  const sp = parseBlockSpec(rawId);
  const s = sp.baseId.replace(/^minecraft:/, '');
  if (s === 'flowing_water' || sp.waterlogged === 'flowing_water') return 'water';
  if (s === 'flowing_lava') return 'lava';
  return null;
}

export function getLiquidDepth(rawId: string | undefined): number {
  if (!rawId) return 0;
  const sp = parseBlockSpec(rawId);
  const s = sp.baseId.replace(/^minecraft:/, '');
  if (s === 'flowing_water' || s === 'flowing_lava' || sp.waterlogged === 'flowing_water') {
    const d = sp.depth ?? 0;
    return Number.isFinite(d) ? Math.max(0, Math.min(8, Math.round(d))) : 0;
  }
  return 0;
}

export function isLiquidSource(rawId: string | undefined): boolean {
  if (!rawId) return false;
  const fam = getLiquidFamily(rawId);
  if (!fam) return false;
  return getLiquidDepth(rawId) === 0;
}

export function formatLiquidSpec(family: LiquidFamily, depth: number): string {
  const clamped = Math.max(0, Math.min(8, Math.round(depth)));
  const id = family === 'water' ? 'minecraft:flowing_water' : 'minecraft:flowing_lava';
  return clamped === 0 ? id : `${id}[depth=${clamped}]`;
}

/**
 * Returns the visual height (0..1) of a liquid block based on its Minecraft depth (0..8).
 */
export function getLiquidHeightForDepth(depth: number): number {
  if (depth >= 8) return 1.0;
  if (depth <= 0) return 14 / 16;
  const table = [14 / 16, 12 / 16, 10 / 16, 8.5 / 16, 7 / 16, 5.5 / 16, 4 / 16, 2 / 16];
  return table[Math.min(7, depth)];
}

function getSpreadStep(family: LiquidFamily): number {
  return family === 'water' ? 1 : 2;
}

function isInBounds(x: number, y: number, z: number): boolean {
  return (
    x >= -LIQUID_GRID_HALF &&
    x < LIQUID_GRID_HALF &&
    z >= -LIQUID_GRID_HALF &&
    z < LIQUID_GRID_HALF &&
    y >= 0 &&
    y <= LIQUID_MAX_Y
  );
}

function canLiquidOccupy(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  if (!isInBounds(x, y, z)) return false;
  const key = `${x},${y},${z}`;
  if (isAirOrEmpty(blocks, key)) return true;
  const raw = blocks[key];
  if (!raw) return true;
  const fam = getLiquidFamily(raw);
  if (fam) return true;
  if (isWaterloggablePlantId(raw) && !parseBlockSpec(raw).waterlogged) return true;
  return isWashableByLiquid(raw);
}

function canLiquidFlowInto(blocks: Record<string, string>, x: number, y: number, z: number, family: LiquidFamily): boolean {
  if (!isInBounds(x, y, z)) return false;
  const key = `${x},${y},${z}`;
  if (isAirOrEmpty(blocks, key)) return true;
  const raw = blocks[key];
  if (!raw) return true;
  const sp = parseBlockSpec(raw);
  const otherFam = getLiquidFamily(raw);
  if (otherFam === family) return true;
  if (otherFam && otherFam !== family) return false; // handled via reaction
  if (family === 'water' && isWaterloggablePlantId(raw) && !sp.waterlogged) return true;
  return isWashableByLiquid(raw);
}

function isSolidBelow(blocks: Record<string, string>, x: number, y: number, z: number): boolean {
  if (y < 0) return true; // virtual ground floor
  const key = `${x},${y},${z}`;
  const raw = blocks[key];
  if (!raw) return false;
  const fam = getLiquidFamily(raw);
  if (fam) return false;
  if (isAirOrEmpty(blocks, key) || isWashableByLiquid(raw)) return false;
  const sp = parseBlockSpec(raw);
  if (sp.waterlogged) return false;
  const def = BLOCK_MAP.get(sp.baseId);
  if (def?.shape === 'cross' || def?.shape === 'torch' || def?.shape === 'rail' || def?.shape === 'redstone_wire') {
    return false;
  }
  return true;
}

function isInfiniteWaterCandidate(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
): boolean {
  const supportBelow =
    isSolidBelow(blocks, x, y - 1, z) ||
    (getLiquidFamily(blocks[`${x},${y - 1},${z}`]) === 'water' &&
      getLiquidDepth(blocks[`${x},${y - 1},${z}`]) === 0);
  if (!supportBelow) return false;
  let sourceNeighbors = 0;
  for (const [dx, dz] of CARDINAL_DIRS) {
    const nRaw = blocks[`${x + dx},${y},${z + dz}`];
    if (getLiquidFamily(nRaw) === 'water' && getLiquidDepth(nRaw) === 0) {
      sourceNeighbors++;
      if (sourceNeighbors >= 2) return true;
    }
  }
  return false;
}

/**
 * Computes vanilla Minecraft shortest path-to-dropoff distance (max 4 steps)
 * so water/lava naturally pours toward ledges and cliffs instead of flooding uniformly.
 */
function findDropOffDistance(
  blocks: Record<string, string>,
  startX: number,
  startY: number,
  startZ: number,
  family: LiquidFamily,
  fromDx: number,
  fromDz: number,
): number {
  const MAX_DIST = 4;
  // BFS queue: [x, z, dist, prevDx, prevDz]
  const queue: Array<[number, number, number, number, number]> = [[startX, startZ, 1, fromDx, fromDz]];
  const visited = new Set<string>();
  visited.add(`${startX},${startZ}`);

  while (queue.length > 0) {
    const [cx, cz, dist, pDx, pDz] = queue.shift()!;
    // Check if there is a drop-off directly beneath (cx, startY, cz)
    if (canLiquidOccupy(blocks, cx, startY - 1, cz)) {
      return dist;
    }
    if (dist >= MAX_DIST) continue;
    for (const [dx, dz] of CARDINAL_DIRS) {
      if (dx === -pDx && dz === -pDz) continue;
      const nx = cx + dx;
      const nz = cz + dz;
      const vk = `${nx},${nz}`;
      if (visited.has(vk)) continue;
      if (!canLiquidFlowInto(blocks, nx, startY, nz, family)) continue;
      visited.add(vk);
      queue.push([nx, nz, dist + 1, dx, dz]);
    }
  }
  return 1000;
}

function parseKey(key: string): [number, number, number] {
  const parts = key.split(',');
  return [Number(parts[0]) || 0, Number(parts[1]) || 0, Number(parts[2]) || 0];
}

function addNeighbors(set: Set<string>, x: number, y: number, z: number): void {
  const candidates: Array<[number, number, number]> = [
    [x, y, z],
    [x + 1, y, z],
    [x - 1, y, z],
    [x, y, z + 1],
    [x, y, z - 1],
    [x, y + 1, z],
    [x, y - 1, z],
  ];
  for (const [nx, ny, nz] of candidates) {
    if (isInBounds(nx, ny, nz)) {
      set.add(`${nx},${ny},${nz}`);
    }
  }
}

export interface LiquidStepResult {
  nextBlocks: Record<string, string>;
  changed: boolean;
  nextActiveKeys: Set<string>;
}

/**
 * Returns the water+lava reaction result block when `incomingFamily` flows into `targetRaw`.
 */
function getLiquidReaction(
  incomingFamily: LiquidFamily,
  targetRaw: string,
  vertical: boolean,
): string | null {
  const targetFam = getLiquidFamily(targetRaw);
  if (!targetFam || targetFam === incomingFamily) return null;
  const targetDepth = getLiquidDepth(targetRaw);
  if (incomingFamily === 'water') {
    // Water hitting lava source -> obsidian, water hitting flowing lava -> cobblestone
    return targetDepth === 0 ? 'minecraft:obsidian' : 'minecraft:cobblestone';
  }
  // Lava hitting water: falling vertically -> cobblestone/stone, source -> obsidian, flowing -> cobblestone
  if (vertical) return 'minecraft:cobblestone';
  return targetDepth === 0 ? 'minecraft:obsidian' : 'minecraft:cobblestone';
}

/**
 * Advances simulation by one tick for the specified liquid family ('water' or 'lava').
 * Only processes coordinates in `activeKeys` so static scenes cost zero CPU.
 */
export function stepLiquidPhysicsForFamily(
  prevBlocks: Record<string, string>,
  activeKeys: Set<string>,
  family: LiquidFamily,
): LiquidStepResult {
  if (activeKeys.size === 0) {
    return { nextBlocks: prevBlocks, changed: false, nextActiveKeys: new Set() };
  }

  const batch: string[] = [];
  const nextActiveKeys = new Set<string>();
  let idx = 0;
  for (const key of activeKeys) {
    if (idx < MAX_CELLS_PER_TICK) {
      batch.push(key);
    } else {
      nextActiveKeys.add(key);
    }
    idx++;
  }

  const step = getSpreadStep(family);
  const updates = new Map<string, string | null>(); // null = delete
  const setBlock = (key: string, val: string | null) => {
    const cur = prevBlocks[key];
    if (val === null && !cur) return;
    let nextVal = val;
    if (cur && nextVal !== null && nextVal.startsWith('minecraft:flowing_water')) {
      const curSp = parseBlockSpec(cur);
      if (curSp.waterlogged === 'flowing_water' || (isWaterloggablePlantId(cur) && !curSp.waterlogged)) {
        const d = getLiquidDepth(nextVal);
        nextVal = withWaterlogged(cur, 'flowing_water', d);
      }
    }
    if (cur === nextVal) return;
    // Prefer solid reaction blocks (obsidian/cobblestone) over liquid updates in the same tick
    const existing = updates.get(key);
    if (existing === 'minecraft:obsidian' || existing === 'minecraft:cobblestone') return;
    updates.set(key, nextVal);
  };

  for (const key of batch) {
    const raw = prevBlocks[key];
    const [x, y, z] = parseKey(key);
    if (!isInBounds(x, y, z)) continue;

    const myFam = getLiquidFamily(raw);
    if (myFam !== family) continue;

    const curDepth = getLiquidDepth(raw);

    // 1. Check immediate water <-> lava contact reactions for sources & flowing blocks
    for (const [dx, dz] of CARDINAL_DIRS) {
      const nk = `${x + dx},${y},${z + dz}`;
      const nRaw = prevBlocks[nk];
      const nFam = getLiquidFamily(nRaw);
      if (nFam && nFam !== family) {
        if (family === 'lava') {
          if (curDepth === 0) {
            // Lava source touching water turns into obsidian
            setBlock(key, 'minecraft:obsidian');
            addNeighbors(nextActiveKeys, x, y, z);
            break;
          }
          // Flowing lava touching water turns the flowing lava into cobblestone (preserves water source!)
          setBlock(key, 'minecraft:cobblestone');
          addNeighbors(nextActiveKeys, x, y, z);
          break;
        }
        // Water touching lava: convert the lava cell (source -> obsidian, flowing -> cobblestone)
        const reaction = getLiquidReaction(family, nRaw!, false);
        if (reaction) {
          setBlock(nk, reaction);
          addNeighbors(nextActiveKeys, x + dx, y, z + dz);
        }
      }
    }
    if (updates.get(key) === 'minecraft:obsidian' || updates.get(key) === 'minecraft:cobblestone') {
      continue;
    }

    // 2. If NOT a source (depth > 0), recalculate upstream depth (drain/recede if source was removed!)
    let myDepth = curDepth;
    if (curDepth > 0) {
      const aboveRaw = prevBlocks[`${x},${y + 1},${z}`];
      const aboveFam = getLiquidFamily(aboveRaw);
      if (aboveFam === family) {
        myDepth = 8;
      } else {
        let minHoriz = 999;
        for (const [dx, dz] of CARDINAL_DIRS) {
          const nRaw = prevBlocks[`${x + dx},${y},${z + dz}`];
          const nFam = getLiquidFamily(nRaw);
          if (nFam === family) {
            const nd = getLiquidDepth(nRaw);
            // A falling column (depth=8) resting on a solid floor acts as depth 0 for spreading!
            const nSolidBelow = isSolidBelow(prevBlocks, x + dx, y - 1, z + dz);
            const eff = nd === 8 && nSolidBelow ? 0 : nd;
            if (eff < minHoriz) minHoriz = eff;
          }
        }
        if (family === 'water' && isInfiniteWaterCandidate(prevBlocks, x, y, z)) {
          setBlock(key, 'minecraft:flowing_water');
          addNeighbors(nextActiveKeys, x, y, z);
          continue;
        }

        const expectedDepth = minHoriz < 999 ? minHoriz + step : 999;
        if (expectedDepth > 7) {
          // Recede/drain smoothly!
          if (curDepth === 8) {
            setBlock(key, null);
          } else if (curDepth + step > 7) {
            setBlock(key, null);
          } else {
            setBlock(key, formatLiquidSpec(family, curDepth + step));
          }
          addNeighbors(nextActiveKeys, x, y, z);
          continue;
        } else if (expectedDepth !== curDepth) {
          myDepth = expectedDepth;
          setBlock(key, formatLiquidSpec(family, myDepth));
          addNeighbors(nextActiveKeys, x, y, z);
        }
      }

      if (myDepth !== curDepth && curDepth === 8 && myDepth === 8) {
        // stayed falling
      }
    }

    // 3. Fall vertically if below is passable or opposite liquid
    const belowKey = `${x},${y - 1},${z}`;
    const belowRaw = prevBlocks[belowKey];
    const belowFam = getLiquidFamily(belowRaw);
    const canFallDown = y > 0 && canLiquidOccupy(prevBlocks, x, y - 1, z);

    if (y > 0 && belowFam && belowFam !== family) {
      const reaction = getLiquidReaction(family, belowRaw!, true);
      if (reaction) {
        setBlock(belowKey, reaction);
        addNeighbors(nextActiveKeys, x, y - 1, z);
      }
    } else if (canFallDown) {
      if (belowFam !== family || getLiquidDepth(belowRaw) !== 8) {
        setBlock(belowKey, formatLiquidSpec(family, 8));
        addNeighbors(nextActiveKeys, x, y - 1, z);
      }
      // In vanilla Minecraft, non-source falling liquid does NOT spread sideways when dropping into air/liquid below.
      if (myDepth !== 0) {
        continue;
      }
    }

    // 4. Horizontal spread (only if resting on a solid surface OR is a source block)
    const canSpreadHoriz = myDepth === 0 || isSolidBelow(prevBlocks, x, y - 1, z);
    if (!canSpreadHoriz) continue;

    const nextDepth = myDepth === 8 ? step : myDepth + step;
    if (nextDepth > 7) continue;

    // Score each cardinal direction using vanilla Minecraft shortest drop-off BFS
    const dirScores: Array<{ dx: number; dz: number; score: number }> = [];
    let bestScore = Infinity;

    for (const [dx, dz] of CARDINAL_DIRS) {
      const nx = x + dx;
      const nz = z + dz;
      const nk = `${nx},${y},${nz}`;
      const nRaw = prevBlocks[nk];
      const nFam = getLiquidFamily(nRaw);

      if (nFam && nFam !== family) continue; // handled by reaction step
      if (!canLiquidFlowInto(prevBlocks, nx, y, nz, family)) continue;

      const score = canLiquidOccupy(prevBlocks, nx, y - 1, nz)
        ? 0
        : findDropOffDistance(prevBlocks, nx, y, nz, family, dx, dz);
      dirScores.push({ dx, dz, score });
      if (score < bestScore) bestScore = score;
    }

    for (const { dx, dz, score } of dirScores) {
      const nx = x + dx;
      const nz = z + dz;
      const nk = `${nx},${y},${nz}`;
      const nRaw = prevBlocks[nk];
      const nFam = getLiquidFamily(nRaw);

      // Infinite water: any supported cell adjacent to 2+ flowing_water sources always becomes a source
      // (even on open/unwalled floors where another direction has a shorter drop-off!).
      if (family === 'water' && isInfiniteWaterCandidate(prevBlocks, nx, y, nz)) {
        if (nFam !== 'water' || getLiquidDepth(nRaw) !== 0) {
          setBlock(nk, 'minecraft:flowing_water');
          addNeighbors(nextActiveKeys, nx, y, nz);
        }
        continue;
      }

      // Only flow toward the best drop-off direction(s) if a drop-off exists within 4 blocks
      if (bestScore < 1000 && score > bestScore) continue;

      if (nFam === family) {
        const nd = getLiquidDepth(nRaw);
        if (nd > nextDepth && nd !== 8) {
          setBlock(nk, formatLiquidSpec(family, nextDepth));
          addNeighbors(nextActiveKeys, nx, y, nz);
        }
      } else {
        setBlock(nk, formatLiquidSpec(family, nextDepth));
        addNeighbors(nextActiveKeys, nx, y, nz);
      }
    }
  }

  if (updates.size === 0) {
    return { nextBlocks: prevBlocks, changed: false, nextActiveKeys };
  }

  const nextBlocks = { ...prevBlocks };
  for (const [key, val] of updates) {
    if (val === null) delete nextBlocks[key];
    else nextBlocks[key] = val;
  }

  return { nextBlocks, changed: true, nextActiveKeys };
}

/**
 * Checks whether a coordinate or any of its 6 neighbors is liquid, and returns the
 * affected keys split by liquid family.
 */
export function collectNearbyLiquidKeys(
  blocks: Record<string, string>,
  seeds: Iterable<string>,
): { water: string[]; lava: string[] } {
  const waterSet = new Set<string>();
  const lavaSet = new Set<string>();
  const visit = (x: number, y: number, z: number) => {
    if (!isInBounds(x, y, z)) return;
    const k = `${x},${y},${z}`;
    const fam = getLiquidFamily(blocks[k]);
    if (fam === 'water') waterSet.add(k);
    else if (fam === 'lava') lavaSet.add(k);
  };
  for (const seed of seeds) {
    const [x, y, z] = parseKey(seed);
    visit(x, y, z);
    visit(x + 1, y, z);
    visit(x - 1, y, z);
    visit(x, y, z + 1);
    visit(x, y, z - 1);
    visit(x, y + 1, z);
    visit(x, y - 1, z);
  }
  return {
    water: Array.from(waterSet),
    lava: Array.from(lavaSet),
  };
}

/**
 * Helper used by the renderer to compute smooth corner heights [hNW, hNE, hSE, hSW]
 * for a liquid block matching Minecraft's FluidRenderer corner averaging.
 */
export function getLiquidNeighborHeights(
  blocks: Record<string, string>,
  x: number,
  y: number,
  z: number,
  family: LiquidFamily,
): [number, number, number, number] {
  const sameAt = (nx: number, ny: number, nz: number): boolean =>
    getLiquidFamily(blocks[`${nx},${ny},${nz}`]) === family;

  const myRaw = blocks[`${x},${y},${z}`];
  const myDepth = getLiquidDepth(myRaw);

  // If liquid of same family is directly above or falling column, all corners are full 1.0
  if (sameAt(x, y + 1, z) || myDepth >= 8) {
    return [1, 1, 1, 1];
  }
  // Source blocks stay flat 14/16 on all corners unless a neighbor has liquid above
  if (myDepth === 0) {
    const cornerSource = (cx: number, cz: number): number => {
      if (
        sameAt(x + cx, y + 1, z) ||
        sameAt(x, y + 1, z + cz) ||
        sameAt(x + cx, y + 1, z + cz)
      ) {
        return 1.0;
      }
      return 14 / 16;
    };
    return [cornerSource(-1, -1), cornerSource(1, -1), cornerSource(1, 1), cornerSource(-1, 1)];
  }

  const cornerHeight = (cx: number, cz: number): number => {
    // Each corner is shared by 4 cells: (x,z), (x+cx,z), (x,z+cz), (x+cx,z+cz)
    const cells: Array<[number, number]> = [
      [x, z],
      [x + cx, z],
      [x, z + cz],
      [x + cx, z + cz],
    ];
    let weightedSum = 0;
    let totalWeight = 0;
    for (const [qx, qz] of cells) {
      if (sameAt(qx, y + 1, qz)) {
        return 1.0;
      }
      const qRaw = blocks[`${qx},${y},${qz}`];
      if (getLiquidFamily(qRaw) === family) {
        const qd = getLiquidDepth(qRaw);
        const h = getLiquidHeightForDepth(qd);
        if (qd === 0) {
          // Vanilla Minecraft weights sources heavily so rivers hug source height smoothly
          weightedSum += h * 10;
          totalWeight += 10;
        } else {
          weightedSum += h;
          totalWeight += 1;
        }
      } else if (isAirOrEmpty(blocks, `${qx},${y},${qz}`) || (qRaw && isWashableByLiquid(qRaw))) {
        weightedSum += 0;
        totalWeight += 1;
      }
    }
    if (totalWeight === 0) return getLiquidHeightForDepth(myDepth);
    return Math.max(2 / 16, Math.min(1, weightedSum / totalWeight));
  };

  const hNW = cornerHeight(-1, -1); // -X, -Z
  const hNE = cornerHeight(1, -1);  // +X, -Z
  const hSE = cornerHeight(1, 1);   // +X, +Z
  const hSW = cornerHeight(-1, 1);  // -X, +Z
  return [hNW, hNE, hSE, hSW];
}
