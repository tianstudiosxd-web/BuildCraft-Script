import { system, BlockVolume, BlockPermutation } from "@minecraft/server";

const PALETTE = [
  "minecraft:andesite",
  "minecraft:cobblestone",
  "minecraft:dark_oak_log",
  "minecraft:dark_oak_log[axis=z]",
  "minecraft:dark_oak_planks",
  "minecraft:dark_oak_stairs",
  "minecraft:dark_oak_stairs[facing=north,half=top]",
  "minecraft:dark_oak_stairs[facing=south,half=top]",
  "minecraft:dark_oak_stairs[facing=south]",
  "minecraft:flowering_azalea",
  "minecraft:grass_block",
  "minecraft:large_fern",
  "minecraft:oak_planks",
  "minecraft:oak_stairs[facing=east,half=top]",
  "minecraft:oak_stairs[facing=north,half=top]",
  "minecraft:oak_stairs[facing=south,half=top]",
  "minecraft:oak_stairs[facing=west,half=top]",
  "minecraft:oak_trapdoor[facing=east,half=top,open=true]",
  "minecraft:oak_trapdoor[facing=north,open=true]",
  "minecraft:oak_trapdoor[facing=south,open=true]",
  "minecraft:oak_trapdoor[facing=west,open=true]",
  "minecraft:rose_bush",
  "minecraft:spruce_door[facing=west]",
  "minecraft:spruce_fence_gate",
  "minecraft:spruce_fence_gate[facing=east]",
  "minecraft:spruce_fence_gate[facing=south]",
  "minecraft:spruce_fence_gate[facing=west]",
  "minecraft:spruce_log",
  "minecraft:spruce_log[axis=x]",
  "minecraft:spruce_log[axis=z]",
  "minecraft:spruce_planks",
  "minecraft:spruce_slab[facing=east,half=top]",
  "minecraft:spruce_slab[facing=north,half=top]",
  "minecraft:spruce_slab[facing=south,half=top]",
  "minecraft:stone",
  "minecraft:stone_brick_stairs[facing=east,half=top]",
  "minecraft:stone_bricks",
  "minecraft:sweet_berry_bush",
  "minecraft:white_stained_glass_pane",
  "minecraft:white_stained_glass_pane[facing=east]",
  "minecraft:white_stained_glass_pane[facing=west]",
];

const BUILD_DATA = [
  [10, 2, 0, 2, 16, 0, 2],
  [10, 2, 0, 3, 2, 0, 6],
  [12, 3, 0, 3, 15, 0, 11],
  [10, 16, 0, 3, 16, 0, 12],
  [12, 2, 0, 7],
  [10, 2, 0, 8, 2, 0, 12],
  [10, 3, 0, 12, 15, 0, 12],
  [34, 2, 1, 2],
  [1, 3, 1, 2, 3, 2, 2],
  [34, 4, 1, 2],
  [0, 5, 1, 2],
  [1, 6, 1, 2],
  [34, 7, 1, 2, 8, 1, 2],
  [1, 9, 1, 2, 9, 2, 2],
  [0, 10, 1, 2],
  [34, 11, 1, 2, 12, 1, 2],
  [0, 13, 1, 2, 13, 2, 2],
  [1, 14, 1, 2],
  [34, 15, 1, 2, 16, 1, 2],
  [0, 2, 1, 3],
  [0, 16, 1, 3],
  [34, 2, 1, 4],
  [34, 16, 1, 4, 16, 1, 5],
  [1, 2, 1, 5],
  [36, 2, 1, 6, 2, 4, 6],
  [1, 16, 1, 6],
  [22, 2, 1, 7],
  [0, 16, 1, 7],
  [36, 2, 1, 8, 2, 4, 8],
  [34, 16, 1, 8, 16, 1, 10],
  [1, 2, 1, 9, 2, 1, 10],
  [0, 2, 1, 11],
  [0, 16, 1, 11],
  [34, 2, 1, 12, 3, 1, 12],
  [1, 4, 1, 12, 5, 1, 12],
  [34, 6, 1, 12, 7, 1, 12],
  [1, 8, 1, 12, 8, 2, 12],
  [34, 9, 1, 12],
  [1, 10, 1, 12],
  [34, 11, 1, 12, 12, 1, 12],
  [0, 13, 1, 12],
  [34, 14, 1, 12],
  [0, 15, 1, 12, 15, 2, 12],
  [1, 16, 1, 12],
  [0, 2, 2, 2, 2, 3, 2],
  [39, 4, 2, 2],
  [34, 5, 2, 2],
  [39, 6, 2, 2],
  [1, 7, 2, 2],
  [0, 8, 2, 2],
  [34, 10, 2, 2],
  [1, 11, 2, 2],
  [39, 12, 2, 2],
  [39, 14, 2, 2],
  [1, 15, 2, 2],
  [0, 16, 2, 2],
  [1, 2, 2, 3],
  [1, 16, 2, 3],
  [39, 2, 2, 4],
  [40, 16, 2, 4],
  [34, 2, 2, 5],
  [0, 16, 2, 5],
  [34, 16, 2, 6, 16, 2, 7],
  [0, 16, 2, 8],
  [0, 2, 2, 9],
  [1, 16, 2, 9],
  [39, 2, 2, 10],
  [40, 16, 2, 10],
  [34, 2, 2, 11],
  [34, 16, 2, 11, 16, 2, 12],
  [1, 2, 2, 12],
  [34, 3, 2, 12, 3, 3, 12],
  [38, 4, 2, 12, 4, 3, 12],
  [0, 5, 2, 12],
  [38, 6, 2, 12, 6, 3, 12],
  [34, 7, 2, 12],
  [0, 9, 2, 12],
  [34, 10, 2, 12, 11, 2, 12],
  [39, 12, 2, 12],
  [34, 13, 2, 12],
  [39, 14, 2, 12],
  [34, 3, 3, 2],
  [39, 4, 3, 2],
  [1, 5, 3, 2],
  [39, 6, 3, 2],
  [0, 7, 3, 2],
  [1, 8, 3, 2],
  [34, 9, 3, 2, 9, 4, 2],
  [0, 10, 3, 2],
  [34, 11, 3, 2, 11, 4, 2],
  [39, 12, 3, 2],
  [1, 13, 3, 2, 13, 4, 2],
  [39, 14, 3, 2],
  [34, 15, 3, 2],
  [1, 16, 3, 2, 16, 4, 2],
  [34, 2, 3, 3, 2, 4, 3],
  [0, 16, 3, 3],
  [39, 2, 3, 4],
  [40, 16, 3, 4],
  [1, 2, 3, 5, 2, 4, 5],
  [34, 16, 3, 5],
  [0, 16, 3, 6, 16, 4, 6],
  [35, 2, 3, 7],
  [34, 16, 3, 7, 16, 4, 7],
  [1, 16, 3, 8],
  [34, 2, 3, 9],
  [0, 16, 3, 9, 16, 4, 9],
  [39, 2, 3, 10],
  [40, 16, 3, 10],
  [1, 2, 3, 11],
  [1, 16, 3, 11],
  [0, 2, 3, 12],
  [34, 5, 3, 12, 5, 4, 12],
  [0, 7, 3, 12, 7, 4, 12],
  [34, 8, 3, 12, 8, 4, 12],
  [1, 9, 3, 12],
  [34, 10, 3, 12],
  [0, 11, 3, 12],
  [39, 12, 3, 12],
  [0, 13, 3, 12],
  [39, 14, 3, 12],
  [1, 15, 3, 12],
  [0, 16, 3, 12],
  [15, 6, 4, 1],
  [15, 7, 4, 1],
  [15, 8, 4, 1],
  [15, 10, 4, 1],
  [15, 11, 4, 1],
  [15, 12, 4, 1],
  [1, 2, 4, 2],
  [0, 3, 4, 2],
  [34, 4, 4, 2, 5, 4, 2],
  [0, 6, 4, 2],
  [34, 7, 4, 2, 8, 4, 2],
  [1, 10, 4, 2],
  [34, 12, 4, 2],
  [34, 14, 4, 2],
  [0, 15, 4, 2],
  [13, 1, 4, 3],
  [32, 3, 4, 3],
  [32, 4, 4, 3],
  [32, 5, 4, 3],
  [32, 6, 4, 3],
  [31, 7, 4, 3],
  [31, 8, 4, 3],
  [31, 9, 4, 3],
  [31, 10, 4, 3],
  [31, 11, 4, 3],
  [31, 12, 4, 3],
  [31, 13, 4, 3],
  [31, 14, 4, 3],
  [31, 15, 4, 3],
  [34, 16, 4, 3, 16, 4, 4],
  [16, 17, 4, 3],
  [13, 1, 4, 4],
  [0, 2, 4, 4],
  [32, 3, 4, 4],
  [32, 4, 4, 4],
  [32, 5, 4, 4],
  [32, 6, 4, 4],
  [31, 7, 4, 4],
  [31, 8, 4, 4],
  [31, 9, 4, 4],
  [31, 10, 4, 4],
  [31, 11, 4, 4],
  [31, 12, 4, 4],
  [31, 13, 4, 4],
  [31, 14, 4, 4],
  [31, 15, 4, 4],
  [16, 17, 4, 4],
  [13, 1, 4, 5],
  [32, 3, 4, 5],
  [32, 4, 4, 5],
  [33, 5, 4, 5],
  [33, 6, 4, 5],
  [31, 7, 4, 5],
  [31, 8, 4, 5],
  [31, 9, 4, 5],
  [31, 10, 4, 5],
  [31, 11, 4, 5],
  [31, 12, 4, 5],
  [31, 13, 4, 5],
  [31, 14, 4, 5],
  [31, 15, 4, 5],
  [1, 16, 4, 5],
  [16, 17, 4, 5],
  [32, 3, 4, 6],
  [32, 4, 4, 6],
  [33, 5, 4, 6],
  [33, 6, 4, 6],
  [31, 7, 4, 6],
  [31, 8, 4, 6],
  [31, 9, 4, 6],
  [31, 10, 4, 6],
  [31, 11, 4, 6],
  [31, 12, 4, 6],
  [31, 13, 4, 6],
  [31, 14, 4, 6],
  [31, 15, 4, 6],
  [36, 2, 4, 7],
  [33, 3, 4, 7],
  [33, 4, 4, 7],
  [33, 5, 4, 7],
  [33, 6, 4, 7],
  [31, 7, 4, 7],
  [31, 8, 4, 7],
  [31, 9, 4, 7],
  [31, 10, 4, 7],
  [31, 11, 4, 7],
  [31, 12, 4, 7],
  [31, 13, 4, 7],
  [31, 14, 4, 7],
  [31, 15, 4, 7],
  [33, 3, 4, 8],
  [33, 4, 4, 8],
  [33, 5, 4, 8],
  [33, 6, 4, 8],
  [31, 7, 4, 8],
  [31, 8, 4, 8],
  [31, 9, 4, 8],
  [31, 10, 4, 8],
  [31, 11, 4, 8],
  [31, 12, 4, 8],
  [31, 13, 4, 8],
  [31, 14, 4, 8],
  [31, 15, 4, 8],
  [34, 16, 4, 8],
  [13, 1, 4, 9],
  [1, 2, 4, 9],
  [33, 3, 4, 9],
  [33, 4, 4, 9],
  [33, 5, 4, 9],
  [33, 6, 4, 9],
  [31, 7, 4, 9],
  [31, 8, 4, 9],
  [31, 9, 4, 9],
  [31, 10, 4, 9],
  [31, 11, 4, 9],
  [31, 12, 4, 9],
  [31, 13, 4, 9],
  [31, 14, 4, 9],
  [31, 15, 4, 9],
  [16, 17, 4, 9],
  [13, 1, 4, 10],
  [34, 2, 4, 10],
  [33, 3, 4, 10],
  [33, 4, 4, 10],
  [33, 5, 4, 10],
  [33, 6, 4, 10],
  [31, 7, 4, 10],
  [31, 8, 4, 10],
  [31, 9, 4, 10],
  [31, 10, 4, 10],
  [31, 11, 4, 10],
  [31, 12, 4, 10],
  [31, 13, 4, 10],
  [31, 14, 4, 10],
  [31, 15, 4, 10],
  [34, 16, 4, 10],
  [16, 17, 4, 10],
  [13, 1, 4, 11],
  [0, 2, 4, 11],
  [33, 3, 4, 11],
  [33, 4, 4, 11],
  [33, 5, 4, 11],
  [33, 6, 4, 11],
  [31, 7, 4, 11],
  [31, 8, 4, 11],
  [31, 9, 4, 11],
  [31, 10, 4, 11],
  [31, 11, 4, 11],
  [31, 12, 4, 11],
  [31, 13, 4, 11],
  [31, 14, 4, 11],
  [31, 15, 4, 11],
  [0, 16, 4, 11],
  [16, 17, 4, 11],
  [34, 2, 4, 12],
  [1, 3, 4, 12],
  [34, 4, 4, 12],
  [1, 6, 4, 12],
  [34, 9, 4, 12],
  [0, 10, 4, 12],
  [1, 11, 4, 12],
  [34, 12, 4, 12],
  [1, 13, 4, 12, 14, 4, 12],
  [34, 15, 4, 12],
  [1, 16, 4, 12],
  [14, 6, 4, 13],
  [14, 7, 4, 13],
  [14, 8, 4, 13],
  [14, 10, 4, 13],
  [14, 11, 4, 13],
  [14, 12, 4, 13],
  [18, 6, 5, 0],
  [18, 7, 5, 0],
  [18, 8, 5, 0],
  [18, 10, 5, 0],
  [18, 11, 5, 0],
  [18, 12, 5, 0],
  [29, 2, 5, 1],
  [25, 3, 5, 1],
  [25, 4, 5, 1],
  [29, 5, 5, 1],
  [10, 6, 5, 1, 8, 5, 1],
  [29, 9, 5, 1],
  [10, 10, 5, 1, 12, 5, 1],
  [29, 13, 5, 1],
  [25, 14, 5, 1],
  [25, 15, 5, 1],
  [29, 16, 5, 1],
  [28, 1, 5, 2],
  [28, 2, 5, 2],
  [30, 3, 5, 2, 4, 8, 2],
  [27, 5, 5, 2, 5, 8, 2],
  [12, 6, 5, 2, 8, 5, 2],
  [27, 9, 5, 2, 9, 8, 2],
  [12, 10, 5, 2, 12, 5, 2],
  [27, 13, 5, 2, 13, 8, 2],
  [30, 14, 5, 2, 15, 8, 2],
  [28, 16, 5, 2],
  [28, 17, 5, 2],
  [20, 0, 5, 3],
  [10, 1, 5, 3, 1, 5, 5],
  [12, 2, 5, 3, 2, 5, 5],
  [12, 16, 5, 3, 16, 5, 5],
  [10, 17, 5, 3, 17, 5, 5],
  [17, 18, 5, 3],
  [20, 0, 5, 4],
  [17, 18, 5, 4],
  [20, 0, 5, 5],
  [17, 18, 5, 5],
  [28, 1, 5, 6],
  [28, 2, 5, 6],
  [28, 16, 5, 6],
  [28, 17, 5, 6],
  [24, 1, 5, 7],
  [30, 2, 5, 7, 2, 8, 7],
  [30, 16, 5, 7, 16, 8, 7],
  [26, 17, 5, 7],
  [28, 1, 5, 8],
  [28, 2, 5, 8],
  [28, 16, 5, 8],
  [28, 17, 5, 8],
  [20, 0, 5, 9],
  [10, 1, 5, 9, 1, 5, 11],
  [12, 2, 5, 9, 2, 5, 11],
  [12, 16, 5, 9, 16, 5, 11],
  [10, 17, 5, 9, 17, 5, 11],
  [17, 18, 5, 9],
  [20, 0, 5, 10],
  [17, 18, 5, 10],
  [20, 0, 5, 11],
  [17, 18, 5, 11],
  [28, 1, 5, 12],
  [28, 2, 5, 12],
  [30, 3, 5, 12, 4, 8, 12],
  [27, 5, 5, 12, 5, 8, 12],
  [12, 6, 5, 12, 8, 5, 12],
  [27, 9, 5, 12, 9, 8, 12],
  [12, 10, 5, 12, 12, 5, 12],
  [27, 13, 5, 12, 13, 8, 12],
  [30, 14, 5, 12, 15, 8, 12],
  [28, 16, 5, 12],
  [28, 17, 5, 12],
  [29, 2, 5, 13],
  [23, 3, 5, 13, 4, 5, 13],
  [29, 5, 5, 13],
  [10, 6, 5, 13, 8, 5, 13],
  [29, 9, 5, 13],
  [10, 10, 5, 13, 12, 5, 13],
  [29, 13, 5, 13],
  [23, 14, 5, 13, 15, 5, 13],
  [29, 16, 5, 13],
  [19, 6, 5, 14],
  [19, 7, 5, 14],
  [19, 8, 5, 14],
  [19, 10, 5, 14],
  [19, 11, 5, 14],
  [19, 12, 5, 14],
  [21, 6, 6, 1],
  [9, 7, 6, 1],
  [21, 8, 6, 1],
  [21, 10, 6, 1],
  [9, 11, 6, 1],
  [21, 12, 6, 1],
  [27, 2, 6, 2, 2, 8, 2],
  [12, 6, 6, 2, 6, 8, 2],
  [39, 7, 6, 2],
  [12, 8, 6, 2, 8, 8, 2],
  [12, 10, 6, 2, 10, 8, 2],
  [39, 11, 6, 2],
  [12, 12, 6, 2, 12, 8, 2],
  [27, 16, 6, 2, 16, 8, 2],
  [11, 1, 6, 3],
  [12, 2, 6, 3, 2, 8, 3],
  [12, 16, 6, 3, 16, 8, 3],
  [11, 17, 6, 3],
  [37, 1, 6, 4],
  [39, 2, 6, 4],
  [40, 16, 6, 4],
  [37, 17, 6, 4],
  [11, 1, 6, 5],
  [12, 2, 6, 5, 2, 8, 5],
  [12, 16, 6, 5, 16, 8, 5],
  [11, 17, 6, 5],
  [27, 2, 6, 6, 2, 8, 6],
  [27, 16, 6, 6, 16, 8, 6],
  [27, 2, 6, 8, 2, 8, 8],
  [27, 16, 6, 8, 16, 8, 8],
  [11, 1, 6, 9],
  [12, 2, 6, 9, 2, 8, 9],
  [12, 16, 6, 9, 16, 8, 9],
  [11, 17, 6, 9],
  [37, 1, 6, 10],
  [39, 2, 6, 10],
  [40, 16, 6, 10],
  [37, 17, 6, 10],
  [11, 1, 6, 11],
  [12, 2, 6, 11, 2, 8, 11],
  [12, 16, 6, 11, 16, 8, 11],
  [11, 17, 6, 11],
  [27, 2, 6, 12, 2, 8, 12],
  [12, 6, 6, 12, 6, 8, 12],
  [38, 7, 6, 12, 7, 7, 12],
  [12, 8, 6, 12, 8, 8, 12],
  [12, 10, 6, 12, 10, 8, 12],
  [38, 11, 6, 12, 11, 7, 12],
  [12, 12, 6, 12, 12, 8, 12],
  [27, 16, 6, 12, 16, 8, 12],
  [21, 6, 6, 13],
  [9, 7, 6, 13],
  [21, 8, 6, 13],
  [21, 10, 6, 13],
  [9, 11, 6, 13],
  [21, 12, 6, 13],
  [39, 7, 7, 2],
  [39, 11, 7, 2],
  [39, 2, 7, 4],
  [40, 16, 7, 4],
  [39, 2, 7, 10],
  [40, 16, 7, 10],
  [8, 1, 8, 1],
  [8, 2, 8, 1],
  [8, 3, 8, 1],
  [8, 4, 8, 1],
  [8, 5, 8, 1],
  [8, 6, 8, 1],
  [8, 7, 8, 1],
  [8, 8, 8, 1],
  [8, 9, 8, 1],
  [8, 10, 8, 1],
  [8, 11, 8, 1],
  [8, 12, 8, 1],
  [8, 13, 8, 1],
  [8, 14, 8, 1],
  [8, 15, 8, 1],
  [8, 16, 8, 1],
  [8, 17, 8, 1],
  [6, 1, 8, 2],
  [12, 7, 8, 2],
  [12, 11, 8, 2],
  [6, 17, 8, 2],
  [30, 3, 8, 3, 15, 8, 11],
  [12, 2, 8, 4],
  [12, 16, 8, 4],
  [12, 2, 8, 10],
  [12, 16, 8, 10],
  [7, 1, 8, 12],
  [12, 7, 8, 12],
  [12, 11, 8, 12],
  [7, 17, 8, 12],
  [5, 1, 8, 13, 17, 8, 13],
  [4, 1, 9, 2, 17, 9, 2],
  [3, 2, 9, 3],
  [3, 16, 9, 3],
  [3, 2, 9, 4],
  [3, 16, 9, 4],
  [3, 2, 9, 5],
  [3, 16, 9, 5],
  [3, 2, 9, 6],
  [3, 16, 9, 6],
  [3, 2, 9, 7],
  [3, 16, 9, 7],
  [3, 2, 9, 8],
  [3, 16, 9, 8],
  [3, 2, 9, 9],
  [3, 16, 9, 9],
  [3, 2, 9, 10],
  [3, 16, 9, 10],
  [3, 2, 9, 11],
  [3, 16, 9, 11],
  [4, 1, 9, 12, 17, 9, 12],
  [8, 1, 10, 2],
  [8, 2, 10, 2],
  [8, 3, 10, 2],
  [8, 4, 10, 2],
  [8, 5, 10, 2],
  [8, 6, 10, 2],
  [8, 7, 10, 2],
  [8, 8, 10, 2],
  [8, 9, 10, 2],
  [8, 10, 10, 2],
  [8, 11, 10, 2],
  [8, 12, 10, 2],
  [8, 13, 10, 2],
  [8, 14, 10, 2],
  [8, 15, 10, 2],
  [8, 16, 10, 2],
  [8, 17, 10, 2],
  [6, 1, 10, 3],
  [34, 2, 10, 3, 2, 10, 6],
  [34, 16, 10, 3, 16, 10, 6],
  [6, 17, 10, 3],
  [2, 2, 10, 7, 2, 16, 7],
  [2, 16, 10, 7, 16, 16, 7],
  [34, 2, 10, 8, 2, 10, 11],
  [34, 16, 10, 8, 16, 10, 11],
  [7, 1, 10, 11],
  [7, 17, 10, 11],
  [5, 1, 10, 12, 17, 10, 12],
  [4, 1, 11, 3, 17, 11, 3],
  [34, 2, 11, 4, 2, 12, 6],
  [34, 16, 11, 4, 16, 12, 6],
  [34, 2, 11, 8, 2, 12, 10],
  [34, 16, 11, 8, 16, 12, 10],
  [4, 1, 11, 11, 17, 11, 11],
  [8, 1, 12, 3],
  [8, 2, 12, 3],
  [8, 3, 12, 3],
  [8, 4, 12, 3],
  [8, 5, 12, 3],
  [8, 6, 12, 3],
  [8, 7, 12, 3],
  [8, 8, 12, 3],
  [8, 9, 12, 3],
  [8, 10, 12, 3],
  [8, 11, 12, 3],
  [8, 12, 12, 3],
  [8, 13, 12, 3],
  [8, 14, 12, 3],
  [8, 15, 12, 3],
  [8, 16, 12, 3],
  [8, 17, 12, 3],
  [6, 1, 12, 4],
  [6, 17, 12, 4],
  [7, 1, 12, 10],
  [7, 17, 12, 10],
  [5, 1, 12, 11, 17, 12, 11],
  [4, 1, 13, 4, 17, 13, 4],
  [34, 2, 13, 5, 2, 14, 6],
  [34, 16, 13, 5, 16, 14, 6],
  [34, 2, 13, 8, 2, 14, 9],
  [34, 16, 13, 8, 16, 14, 9],
  [4, 1, 13, 10, 17, 13, 10],
  [8, 1, 14, 4],
  [8, 2, 14, 4],
  [8, 3, 14, 4],
  [8, 4, 14, 4],
  [8, 5, 14, 4],
  [8, 6, 14, 4],
  [8, 7, 14, 4],
  [8, 8, 14, 4],
  [8, 9, 14, 4],
  [8, 10, 14, 4],
  [8, 11, 14, 4],
  [8, 12, 14, 4],
  [8, 13, 14, 4],
  [8, 14, 14, 4],
  [8, 15, 14, 4],
  [8, 16, 14, 4],
  [8, 17, 14, 4],
  [6, 1, 14, 5],
  [6, 17, 14, 5],
  [7, 1, 14, 9],
  [7, 17, 14, 9],
  [5, 1, 14, 10, 17, 14, 10],
  [4, 1, 15, 5, 17, 15, 5],
  [34, 2, 15, 6, 2, 16, 6],
  [34, 16, 15, 6, 16, 16, 6],
  [34, 2, 15, 8, 2, 16, 8],
  [34, 16, 15, 8, 16, 16, 8],
  [4, 1, 15, 9, 17, 15, 9],
  [8, 1, 16, 5],
  [8, 2, 16, 5],
  [8, 3, 16, 5],
  [8, 4, 16, 5],
  [8, 5, 16, 5],
  [8, 6, 16, 5],
  [8, 7, 16, 5],
  [8, 8, 16, 5],
  [8, 9, 16, 5],
  [8, 10, 16, 5],
  [8, 11, 16, 5],
  [8, 12, 16, 5],
  [8, 13, 16, 5],
  [8, 14, 16, 5],
  [8, 15, 16, 5],
  [8, 16, 16, 5],
  [8, 17, 16, 5],
  [6, 1, 16, 6],
  [6, 17, 16, 6],
  [7, 1, 16, 8],
  [7, 17, 16, 8],
  [5, 1, 16, 9, 17, 16, 9],
  [8, 1, 17, 6],
  [8, 2, 17, 6],
  [8, 3, 17, 6],
  [8, 4, 17, 6],
  [8, 5, 17, 6],
  [8, 6, 17, 6],
  [8, 7, 17, 6],
  [8, 8, 17, 6],
  [8, 9, 17, 6],
  [8, 10, 17, 6],
  [8, 11, 17, 6],
  [8, 12, 17, 6],
  [8, 13, 17, 6],
  [8, 14, 17, 6],
  [8, 15, 17, 6],
  [8, 16, 17, 6],
  [8, 17, 17, 6],
  [4, 1, 17, 7, 17, 17, 7],
  [5, 1, 17, 8, 17, 17, 8],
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

    if (baseId === "minecraft:tripwire") {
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

export function build_medievalhouse(dimension, origin) {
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
  if (event.id !== "builder:medievalhouse") return;
  const source = event.sourceEntity;
  if (!source) return;

  const origin = {
    x: Math.floor(source.location.x) + 1,
    y: Math.floor(source.location.y),
    z: Math.floor(source.location.z) + 1,
  };

  system.run(() => {
    build_medievalhouse(source.dimension, origin);
  });
});
