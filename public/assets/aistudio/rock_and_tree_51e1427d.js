import { system, BlockVolume, BlockPermutation } from "@minecraft/server";

const PALETTE = [
  "minecraft:andesite",
  "minecraft:chest",
  "minecraft:cobblestone",
  "minecraft:grass_block",
  "minecraft:jungle_leaves",
  "minecraft:moss_block",
  "minecraft:oak_leaves",
  "minecraft:oak_wood",
  "minecraft:oak_wood[axis=x]",
  "minecraft:oak_wood[axis=z]",
  "minecraft:stone",
];

const BUILD_DATA = [
  [9, 15, 0, 8],
  [3, 17, 0, 8],
  [5, 13, 0, 9],
  [10, 14, 0, 9, 14, 0, 12],
  [9, 15, 0, 9],
  [7, 16, 0, 9],
  [7, 9, 0, 10],
  [4, 10, 0, 10, 11, 0, 10],
  [0, 12, 0, 10],
  [10, 13, 0, 10, 13, 0, 13],
  [0, 15, 0, 10],
  [4, 16, 0, 10, 16, 1, 10],
  [8, 8, 0, 11],
  [8, 9, 0, 11],
  [0, 10, 0, 11],
  [10, 11, 0, 11, 12, 0, 12],
  [10, 15, 0, 11, 16, 0, 11],
  [10, 9, 0, 12, 10, 0, 12],
  [10, 15, 0, 12, 15, 0, 14],
  [2, 16, 0, 12],
  [5, 9, 0, 13],
  [10, 10, 0, 13, 10, 1, 13],
  [5, 11, 0, 13],
  [0, 12, 0, 13],
  [2, 14, 0, 13],
  [5, 16, 0, 13],
  [0, 10, 0, 14],
  [10, 11, 0, 14, 12, 0, 15],
  [4, 13, 0, 14, 14, 0, 14],
  [10, 16, 0, 14],
  [4, 10, 0, 15, 10, 1, 15],
  [5, 13, 0, 15, 13, 0, 16],
  [0, 14, 0, 15],
  [4, 15, 0, 15, 15, 0, 16],
  [8, 16, 0, 15],
  [8, 17, 0, 15],
  [7, 10, 0, 16],
  [9, 11, 0, 16],
  [10, 12, 0, 16],
  [10, 14, 0, 16],
  [7, 16, 0, 16],
  [9, 11, 0, 17],
  [9, 15, 1, 9],
  [9, 16, 1, 9],
  [8, 9, 1, 10],
  [4, 10, 1, 10],
  [5, 11, 1, 10, 12, 1, 10],
  [10, 13, 1, 10, 13, 1, 12],
  [2, 14, 1, 10],
  [5, 15, 1, 10],
  [8, 9, 1, 11],
  [5, 10, 1, 11],
  [4, 11, 1, 11],
  [2, 12, 1, 11],
  [10, 14, 1, 11, 15, 1, 11],
  [5, 16, 1, 11, 16, 1, 12],
  [2, 10, 1, 12],
  [10, 11, 1, 12, 12, 1, 12],
  [10, 14, 1, 12, 14, 1, 13],
  [0, 15, 1, 12],
  [10, 11, 1, 13],
  [5, 12, 1, 13],
  [0, 13, 1, 13, 13, 2, 13],
  [4, 15, 1, 13, 15, 1, 14],
  [5, 10, 1, 14],
  [2, 11, 1, 14],
  [10, 12, 1, 14, 12, 2, 14],
  [5, 13, 1, 14],
  [2, 14, 1, 14],
  [4, 11, 1, 15],
  [2, 12, 1, 15],
  [10, 13, 1, 15],
  [5, 14, 1, 15, 15, 1, 15],
  [8, 16, 1, 15],
  [9, 10, 1, 16],
  [9, 11, 1, 16],
  [5, 13, 1, 16, 14, 1, 16],
  [4, 15, 1, 16],
  [8, 16, 1, 16],
  [7, 16, 2, 8, 16, 4, 8],
  [9, 16, 2, 9],
  [7, 8, 2, 10, 8, 4, 10],
  [8, 9, 2, 10],
  [0, 14, 2, 10],
  [5, 11, 2, 11, 12, 2, 11],
  [2, 13, 2, 11],
  [10, 14, 2, 11],
  [5, 15, 2, 11, 15, 2, 12],
  [0, 10, 2, 12],
  [10, 11, 2, 12],
  [2, 12, 2, 12],
  [0, 13, 2, 12],
  [2, 14, 2, 12, 14, 2, 13],
  [2, 11, 2, 13],
  [0, 12, 2, 13],
  [5, 11, 2, 14],
  [2, 13, 2, 14],
  [10, 14, 2, 14],
  [0, 15, 2, 14],
  [0, 12, 2, 15],
  [5, 13, 2, 15, 14, 2, 15],
  [9, 10, 2, 16],
  [8, 16, 2, 16],
  [7, 17, 2, 16, 17, 4, 16],
  [7, 10, 2, 17, 10, 4, 17],
  [1, 13, 3, 13],
  [8, 16, 4, 7],
  [8, 17, 4, 7],
  [9, 7, 4, 9],
  [9, 7, 4, 10],
  [9, 18, 4, 16],
  [9, 18, 4, 17],
  [8, 9, 4, 18],
  [8, 10, 4, 18],
  [7, 17, 5, 7, 17, 6, 7],
  [7, 7, 5, 9, 7, 6, 9],
  [7, 18, 5, 17, 18, 6, 17],
  [7, 9, 5, 18, 9, 6, 18],
  [9, 17, 6, 6],
  [8, 6, 6, 9],
  [8, 19, 6, 17],
  [9, 9, 6, 19],
  [7, 17, 7, 6, 17, 8, 6],
  [7, 6, 7, 9, 6, 8, 9],
  [7, 19, 7, 17, 19, 8, 17],
  [7, 9, 7, 19, 9, 8, 19],
  [6, 18, 8, 0, 18, 9, 0],
  [6, 6, 8, 3, 6, 9, 3],
  [6, 13, 8, 6, 13, 9, 6],
  [8, 18, 8, 6],
  [6, 23, 8, 6, 23, 9, 6],
  [6, 0, 8, 8, 0, 9, 8],
  [9, 6, 8, 8],
  [6, 12, 8, 8, 12, 9, 8],
  [6, 18, 8, 12, 18, 9, 12],
  [6, 6, 8, 13, 6, 9, 13],
  [6, 8, 8, 13, 8, 9, 13],
  [6, 19, 8, 13, 19, 9, 13],
  [6, 13, 8, 18, 13, 9, 19],
  [9, 19, 8, 18],
  [6, 25, 8, 18, 25, 9, 18],
  [6, 3, 8, 19, 3, 9, 19],
  [8, 8, 8, 19],
  [6, 19, 8, 23, 19, 9, 23],
  [6, 8, 8, 25, 8, 9, 25],
  [6, 18, 9, 1, 18, 10, 1],
  [6, 14, 9, 2, 14, 10, 2],
  [6, 22, 9, 3, 22, 10, 3],
  [6, 3, 9, 4, 3, 10, 4],
  [6, 6, 9, 4, 6, 10, 4],
  [6, 10, 9, 4, 10, 10, 4],
  [6, 14, 9, 6, 14, 10, 6],
  [7, 18, 9, 6, 18, 10, 6],
  [6, 22, 9, 6, 22, 10, 6],
  [6, 1, 9, 8, 1, 10, 8],
  [7, 6, 9, 8, 6, 10, 8],
  [6, 11, 9, 8, 11, 10, 8],
  [6, 13, 9, 10, 13, 10, 10],
  [6, 22, 9, 10, 22, 10, 10],
  [6, 18, 9, 11, 18, 10, 11],
  [6, 2, 9, 12, 2, 10, 12],
  [6, 6, 9, 12, 6, 10, 12],
  [6, 10, 9, 13, 10, 10, 13],
  [6, 15, 9, 13, 15, 10, 13],
  [6, 8, 9, 14, 8, 10, 14],
  [6, 19, 9, 14, 19, 10, 14],
  [6, 23, 9, 14, 23, 10, 14],
  [6, 4, 9, 15, 4, 10, 15],
  [6, 13, 9, 15, 13, 10, 15],
  [6, 14, 9, 18, 14, 10, 18],
  [7, 19, 9, 18, 19, 10, 18],
  [6, 24, 9, 18, 24, 10, 18],
  [6, 4, 9, 19, 4, 10, 19],
  [7, 8, 9, 19, 8, 10, 19],
  [6, 12, 9, 19, 12, 10, 19],
  [6, 4, 9, 22, 4, 10, 22],
  [6, 15, 9, 22, 15, 10, 22],
  [6, 19, 9, 22, 19, 10, 22],
  [6, 22, 9, 22, 22, 10, 22],
  [6, 12, 9, 23, 12, 10, 23],
  [6, 8, 9, 24, 8, 10, 24],
  [6, 15, 10, 2, 15, 10, 3],
  [6, 18, 10, 2, 18, 10, 3],
  [6, 21, 10, 3, 21, 10, 4],
  [6, 20, 10, 4, 20, 11, 4],
  [6, 3, 10, 5, 4, 10, 5],
  [6, 6, 10, 5, 6, 10, 6],
  [6, 9, 10, 5, 10, 10, 5],
  [6, 4, 10, 6, 4, 11, 6],
  [6, 15, 10, 6, 15, 11, 6],
  [6, 20, 10, 6, 21, 10, 6],
  [6, 2, 10, 8, 3, 10, 8],
  [6, 9, 10, 8, 10, 10, 8],
  [6, 14, 10, 9, 14, 10, 10],
  [6, 18, 10, 9, 18, 10, 10],
  [6, 21, 10, 9, 21, 10, 10],
  [6, 2, 10, 11, 3, 10, 11],
  [6, 6, 10, 11, 6, 11, 11],
  [6, 9, 10, 12, 10, 10, 12],
  [6, 15, 10, 14, 16, 10, 14],
  [6, 5, 10, 15, 5, 10, 16],
  [6, 8, 10, 15, 8, 10, 16],
  [6, 12, 10, 15, 12, 10, 16],
  [6, 19, 10, 15, 19, 11, 15],
  [6, 22, 10, 15, 23, 10, 15],
  [6, 15, 10, 18, 16, 10, 18],
  [6, 22, 10, 18, 23, 10, 18],
  [6, 5, 10, 19, 6, 10, 19],
  [6, 11, 10, 19, 11, 11, 19],
  [6, 19, 10, 20, 19, 10, 21],
  [6, 21, 10, 20, 21, 10, 21],
  [6, 5, 10, 21, 6, 10, 21],
  [6, 15, 10, 21, 16, 10, 21],
  [6, 22, 10, 21],
  [6, 5, 10, 22],
  [6, 8, 10, 22, 8, 10, 23],
  [6, 11, 10, 22, 11, 10, 23],
  [6, 15, 11, 3, 16, 11, 3],
  [6, 18, 11, 3, 18, 11, 9],
  [6, 16, 11, 4, 17, 11, 4],
  [6, 19, 11, 4, 19, 11, 7],
  [6, 9, 11, 5, 9, 11, 6],
  [6, 17, 11, 5, 17, 11, 8],
  [6, 6, 11, 6, 8, 11, 6],
  [6, 16, 11, 6],
  [6, 20, 11, 6, 20, 11, 9],
  [6, 4, 11, 7, 7, 11, 9],
  [6, 3, 11, 8],
  [6, 8, 11, 8, 9, 11, 8],
  [6, 15, 11, 8, 16, 11, 8],
  [6, 8, 11, 9, 8, 11, 11],
  [6, 14, 11, 9, 15, 11, 9],
  [6, 21, 11, 9],
  [6, 3, 11, 10, 4, 11, 10],
  [6, 6, 11, 10],
  [6, 3, 11, 11],
  [6, 9, 11, 11, 9, 11, 12],
  [6, 16, 11, 14, 16, 11, 15],
  [6, 17, 11, 15, 17, 11, 18],
  [6, 22, 11, 15, 22, 11, 16],
  [6, 5, 11, 16, 6, 11, 16],
  [6, 8, 11, 16, 8, 11, 22],
  [6, 11, 11, 16, 12, 11, 16],
  [6, 19, 11, 16, 19, 11, 20],
  [6, 21, 11, 16, 21, 11, 20],
  [6, 6, 11, 17, 6, 11, 19],
  [6, 9, 11, 17, 11, 11, 17],
  [6, 18, 11, 17, 18, 11, 20],
  [6, 20, 11, 17, 20, 11, 19],
  [6, 7, 11, 18, 7, 11, 21],
  [6, 9, 11, 18, 9, 11, 21],
  [6, 16, 11, 18],
  [6, 22, 11, 18],
  [6, 10, 11, 19],
  [6, 16, 11, 20, 17, 11, 20],
  [6, 6, 11, 21],
  [6, 10, 11, 21, 10, 11, 22],
  [6, 16, 11, 21],
  [6, 11, 11, 22],
  [6, 18, 12, 4, 19, 12, 4],
  [6, 18, 12, 5, 18, 12, 6],
  [6, 7, 12, 6, 8, 12, 6],
  [6, 4, 12, 7, 4, 12, 8],
  [6, 7, 12, 7],
  [6, 16, 12, 7, 17, 12, 7],
  [6, 19, 12, 7, 20, 12, 7],
  [6, 5, 12, 8, 6, 12, 8],
  [6, 20, 12, 8, 20, 13, 8],
  [6, 7, 12, 9, 7, 12, 10],
  [6, 18, 12, 16, 18, 12, 17],
  [6, 6, 12, 17, 6, 12, 18],
  [6, 7, 12, 18],
  [6, 9, 12, 18, 10, 12, 18],
  [6, 19, 12, 18, 21, 12, 18],
  [6, 8, 12, 19, 8, 12, 21],
  [6, 18, 12, 19, 18, 12, 20],
  [6, 21, 12, 19, 21, 14, 19],
  [6, 17, 12, 20, 17, 13, 20],
  [6, 7, 12, 21, 7, 14, 21],
  [6, 19, 13, 4, 19, 14, 4],
  [6, 8, 13, 5, 8, 13, 6],
  [6, 4, 13, 7, 4, 14, 7],
  [6, 15, 13, 7, 16, 13, 7],
  [6, 21, 13, 8, 21, 14, 8],
  [6, 7, 13, 10, 7, 13, 11],
  [6, 18, 13, 15, 18, 13, 16],
  [6, 5, 13, 17, 6, 13, 17],
  [6, 10, 13, 18, 11, 13, 18],
  [6, 17, 13, 21, 17, 14, 21],
  [6, 19, 14, 3, 20, 14, 3],
  [6, 9, 14, 4, 9, 14, 5],
  [6, 8, 14, 5],
  [6, 3, 14, 6, 3, 14, 7],
  [6, 15, 14, 7, 15, 14, 8],
  [6, 14, 14, 8, 14, 15, 8],
  [6, 21, 14, 9, 22, 14, 9],
  [6, 7, 14, 11, 8, 14, 11],
  [6, 8, 14, 12, 8, 15, 12],
  [6, 17, 14, 14, 17, 14, 15],
  [6, 18, 14, 15],
  [6, 4, 14, 16, 5, 14, 16],
  [6, 5, 14, 17],
  [6, 11, 14, 17, 12, 14, 17],
  [6, 11, 14, 18],
  [6, 22, 14, 19, 22, 14, 20],
  [6, 16, 14, 21, 16, 14, 22],
  [6, 6, 14, 22, 7, 14, 22],
  [6, 20, 15, 2, 20, 15, 3],
  [6, 9, 15, 4],
  [6, 2, 15, 6, 3, 15, 6],
  [6, 13, 15, 8, 13, 16, 8],
  [6, 22, 15, 9],
  [6, 8, 15, 13, 8, 16, 13],
  [6, 17, 15, 13, 17, 15, 14],
  [6, 4, 15, 16],
  [6, 12, 15, 17, 13, 15, 17],
  [6, 22, 15, 20, 23, 15, 20],
  [6, 6, 15, 22, 6, 15, 23],
  [6, 16, 15, 22],
  [6, 20, 16, 2, 21, 16, 2],
  [6, 2, 16, 5, 2, 16, 6],
  [6, 17, 16, 13],
  [6, 13, 16, 17],
  [6, 23, 16, 20, 23, 16, 21],
  [6, 5, 16, 23, 6, 16, 23],
];

function placeBlock(dimension, location, spec) {
  const bracket = spec.indexOf("[");
  const baseId = bracket === -1 ? spec : spec.slice(0, bracket);
  const facingMatch = spec.match(/facing=(north|east|south|west|up|down)/);
  const wallMatch = spec.match(/wall=(floor|ceiling|north|east|south|west)/);
  const halfMatch = spec.match(/half=(bottom|top)/);
  const axisMatch = spec.match(/axis=(x|y|z)/);
  const openMatch = spec.match(/open=(true|false)/);
  const facing = facingMatch ? facingMatch[1] : "north";
  const wall = wallMatch ? wallMatch[1] : "floor";
  const half = halfMatch ? halfMatch[1] : "bottom";
  const axis = axisMatch ? axisMatch[1] : null;
  const open = openMatch ? openMatch[1] === "true" : false;

  const dirMap = { north: 3, south: 2, west: 1, east: 0 };
  const doorDirMap = { east: 0, south: 1, west: 2, north: 3 };
  const torchDirMap = { floor: "top", east: "west", west: "east", south: "north", north: "south" };
  const buttonFaceMap = { floor: 1, ceiling: 0, south: 2, north: 3, east: 4, west: 5 };
  const sixFaceMap = { down: 0, up: 1, north: 2, south: 3, west: 4, east: 5 };

  const block = dimension.getBlock(location);
  if (!block) return;

  try {
    if (baseId.endsWith("_door")) {
      const upper = dimension.getBlock({ x: location.x, y: location.y + 1, z: location.z });
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: doorDirMap[facing] ?? 3, upper_block_bit: false }));
      if (upper) {
        upper.setPermutation(BlockPermutation.resolve(baseId, { direction: doorDirMap[facing] ?? 3, upper_block_bit: true }));
      }
      return;
    }

    if (baseId === "minecraft:bed" || baseId.endsWith("_bed")) {
      const bedDirMap = {
        south: { dx: 0, dz: 1, dir: 0 },
        west: { dx: -1, dz: 0, dir: 1 },
        north: { dx: 0, dz: -1, dir: 2 },
        east: { dx: 1, dz: 0, dir: 3 },
      };
      const cfg = bedDirMap[facing] ?? bedDirMap.north;
      const head = dimension.getBlock({ x: location.x + cfg.dx, y: location.y, z: location.z + cfg.dz });
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: cfg.dir, head_piece_bit: false }));
      if (head) {
        head.setPermutation(BlockPermutation.resolve(baseId, { direction: cfg.dir, head_piece_bit: true }));
      }
      return;
    }

    if (baseId === "minecraft:torch" || baseId.endsWith("_torch")) {
      const torchDir = torchDirMap[wall] ?? "top";
      block.setPermutation(BlockPermutation.resolve(baseId, { torch_facing_direction: torchDir }));
      return;
    }

    if (baseId.endsWith("_button")) {
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: buttonFaceMap[wall] ?? 1 }));
      return;
    }

    if (baseId.endsWith("_stairs")) {
      block.setPermutation(BlockPermutation.resolve(baseId, {
        weirdo_direction: dirMap[facing] ?? 3,
        upside_down_bit: half === "top",
      }));
      return;
    }

    if (baseId.endsWith("_slab")) {
      block.setPermutation(BlockPermutation.resolve(baseId, {
        "minecraft:vertical_half": half === "top" ? "top" : "bottom",
      }));
      return;
    }

    if (baseId.endsWith("_trapdoor")) {
      block.setPermutation(BlockPermutation.resolve(baseId, {
        direction: dirMap[facing] ?? 3,
        upside_down_bit: half === "top",
        open_bit: open,
      }));
      return;
    }

    if (baseId === "minecraft:lever") {
      const isEW = facing === "east" || facing === "west";
      const leverMap = {
        floor: isEW ? "up_east_west" : "up_north_south",
        ceiling: isEW ? "down_east_west" : "down_north_south",
        north: "north",
        south: "south",
        east: "east",
        west: "west",
      };
      block.setPermutation(BlockPermutation.resolve(baseId, { lever_direction: leverMap[wall] ?? "up_north_south" }));
      return;
    }

    if (
      baseId === "minecraft:piston" ||
      baseId === "minecraft:sticky_piston" ||
      baseId === "minecraft:dispenser" ||
      baseId === "minecraft:dropper" ||
      baseId === "minecraft:barrel" ||
      baseId === "minecraft:command_block" ||
      baseId === "minecraft:repeating_command_block" ||
      baseId === "minecraft:chain_command_block" ||
      baseId === "minecraft:jigsaw"
    ) {
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: sixFaceMap[facing] ?? 1 }));
      return;
    }

    if (baseId === "minecraft:hopper") {
      const hopperDir = facingMatch ? (sixFaceMap[facing] ?? 0) : 0;
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: hopperDir }));
      return;
    }

    if (
      baseId === "minecraft:lightning_rod" ||
      baseId === "minecraft:end_rod" ||
      baseId.includes("amethyst_bud") ||
      baseId === "minecraft:amethyst_cluster"
    ) {
      block.setPermutation(BlockPermutation.resolve(baseId, { facing_direction: buttonFaceMap[wall] ?? 1 }));
      return;
    }

    if (baseId === "minecraft:tripwire_hook") {
      const hookDirMap = { south: 0, west: 1, north: 2, east: 3 };
      const hookDirKey = wall === "floor" || wall === "ceiling" ? facing : wall;
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: hookDirMap[hookDirKey] ?? 2 }));
      return;
    }

    if (baseId === "minecraft:trip_wire" || baseId === "minecraft:tripwire") {
      dimension.setBlockType(location, "minecraft:trip_wire");
      return;
    }

    if (baseId === "minecraft:cocoa" || baseId === "minecraft:end_portal_frame") {
      block.setPermutation(BlockPermutation.resolve(baseId, { direction: dirMap[facing] ?? 3 }));
      return;
    }

    if (
      baseId === "minecraft:rail" ||
      baseId === "minecraft:golden_rail" ||
      baseId === "minecraft:detector_rail" ||
      baseId === "minecraft:activator_rail"
    ) {
      const railDir = facing === "east" || facing === "west" ? 1 : 0;
      block.setPermutation(BlockPermutation.resolve(baseId, { rail_direction: railDir }));
      return;
    }

    if (baseId === "minecraft:observer") {
      block.setPermutation(BlockPermutation.resolve(baseId, { "minecraft:facing_direction": facing }));
      return;
    }

    if (axis) {
      block.setPermutation(BlockPermutation.resolve(baseId, { pillar_axis: axis }));
      return;
    }

    block.setPermutation(BlockPermutation.resolve(baseId, { "minecraft:cardinal_direction": facing }));
  } catch {
    dimension.setBlockType(location, baseId);
  }
}

export function build_Rock_and_Tree(dimension, origin) {
  for (const entry of BUILD_DATA) {
    const blockType = PALETTE[entry[0]];
    if (entry.length === 7) {
      const [, x1, y1, z1, x2, y2, z2] = entry;
      const volume = new BlockVolume(
        { x: origin.x + x1, y: origin.y + y1, z: origin.z + z1 },
        { x: origin.x + x2, y: origin.y + y2, z: origin.z + z2 }
      );
      dimension.fillBlocks(volume, blockType);
    } else {
      const [, x, y, z] = entry;
      placeBlock(dimension, { x: origin.x + x, y: origin.y + y, z: origin.z + z }, blockType);
    }
  }
}

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id !== "builder:RockAndTree") return;
  const source = event.sourceEntity;
  if (!source) return;

  const origin = {
    x: Math.floor(source.location.x) + 1,
    y: Math.floor(source.location.y),
    z: Math.floor(source.location.z) + 1,
  };

  system.run(() => {
    build_Rock_and_Tree(source.dimension, origin);
  });
});
