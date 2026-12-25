import { BossId, LevelDef, TileType } from './types';

function makeGrid(cols: number, rows: number): TileType[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 'empty' as TileType));
}

function fillRect(
  tiles: TileType[][],
  c1: number,
  r1: number,
  c2: number,
  r2: number,
  tile: TileType
) {
  for (let r = Math.max(0, r1); r <= Math.min(tiles.length - 1, r2); r++) {
    for (let c = Math.max(0, c1); c <= Math.min(tiles[0].length - 1, c2); c++) {
      tiles[r][c] = tile;
    }
  }
}

function buildMeadowLevel(): LevelDef {
  const cols = 96;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  // Main rolling meadow ground (row 12 top, 13..15 dirt)
  fillRect(tiles, 0, 12, 24, 12, 'ground');
  fillRect(tiles, 0, 13, 24, 15, 'dirt');

  // Gap of 2 tiles (25-26)
  fillRect(tiles, 27, 12, 46, 12, 'ground');
  fillRect(tiles, 27, 13, 46, 15, 'dirt');

  // Elevated step meadow
  fillRect(tiles, 40, 10, 46, 10, 'ground');
  fillRect(tiles, 40, 11, 46, 11, 'dirt');

  // Calm shallow stream pond for playful splash (47..51)
  fillRect(tiles, 47, 13, 51, 15, 'water');
  fillRect(tiles, 47, 12, 51, 12, 'empty');
  fillRect(tiles, 48, 10, 50, 10, 'platform');

  // Continue meadow
  fillRect(tiles, 52, 12, 72, 12, 'ground');
  fillRect(tiles, 52, 13, 72, 15, 'dirt');

  // Gap with moving log bridge (73..78)
  fillRect(tiles, 79, 12, 95, 12, 'ground');
  fillRect(tiles, 79, 13, 95, 15, 'dirt');

  // Floating brick + citrus power-up blocks
  tiles[8][9] = 'brick';
  tiles[8][10] = 'citrusBlock';
  tiles[8][11] = 'brick';

  tiles[8][17] = 'citrusBlock';
  tiles[7][22] = 'platform';
  tiles[7][23] = 'platform';
  tiles[7][24] = 'platform';

  // Mid arena crates & POW block
  tiles[11][31] = 'crate';
  tiles[10][31] = 'crate';
  tiles[11][32] = 'crate';
  tiles[8][34] = 'brick';
  tiles[8][35] = 'pow';
  tiles[8][36] = 'citrusBlock';
  tiles[8][37] = 'brick';

  // High bonus canopy
  fillRect(tiles, 55, 8, 60, 8, 'platform');
  tiles[5][57] = 'citrusBlock';
  tiles[5][58] = 'brick';

  // Small stone arch pillar before goal
  fillRect(tiles, 82, 10, 82, 11, 'brick');
  tiles[9][66] = 'citrusBlock';

  // Left & right invisible border walls made of low decorative cliffs
  fillRect(tiles, 0, 0, 0, 15, 'stone');
  fillRect(tiles, 95, 0, 95, 11, 'stone');

  const coins: LevelDef['coins'] = [];
  for (let c = 13; c <= 16; c++) coins.push({ col: c, row: 10 });
  coins.push({ col: 25, row: 9, kind: 'cherry' });
  coins.push({ col: 26, row: 9, kind: 'cherry' });
  for (let c = 28; c <= 30; c++) coins.push({ col: c, row: 10 });
  for (let c = 41; c <= 45; c++) coins.push({ col: c, row: 8 });
  coins.push({ col: 49, row: 8, kind: 'cherry' });
  for (let c = 56; c <= 59; c++) coins.push({ col: c, row: 6 });
  for (let c = 74; c <= 77; c++) coins.push({ col: c, row: 9 });
  coins.push({ col: 84, row: 10, kind: 'cherry' });

  return {
    id: 0,
    code: '1-1',
    name: 'Słoneczna Łąka',
    theme: 'meadow',
    description: 'Zrywaj rzepy z trawy, wypróbuj ananasowe strzały i poznaj świat kapibar.',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 10 },
    spawnP2: { col: 5, row: 10 },
    goal: { col: 90, row: 10 },
    tufts: [
      { col: 7, row: 11, content: 'turnip' },
      { col: 15, row: 11, content: 'pineapple' },
      { col: 21, row: 11, content: 'coin' },
      { col: 29, row: 11, content: 'turnip' },
      { col: 38, row: 11, content: 'jump' },
      { col: 44, row: 9, content: 'heart' },
      { col: 54, row: 11, content: 'turnip' },
      { col: 62, row: 11, content: 'shield' },
      { col: 69, row: 11, content: 'pineapple' },
      { col: 81, row: 11, content: 'turnip' },
    ],
    rewards: [
      { col: 10, row: 8, content: 'pineapple' },
      { col: 17, row: 8, content: 'jump' },
      { col: 36, row: 8, content: 'shield' },
      { col: 57, row: 5, content: 'heart' },
      { col: 66, row: 9, content: 'pineapple' },
    ],
    coins,
    pickups: [{ col: 12, row: 11, kind: 'pineapple' }],
    enemies: [
      { kind: 'burbaczek', col: 16, row: 11, patrolRange: 3 },
      { kind: 'burbaczek', col: 21, row: 11, patrolRange: 2.5 },
      { kind: 'hopper', col: 34, row: 11, patrolRange: 3 },
      { kind: 'burbaczek', col: 43, row: 9, patrolRange: 2.5 },
      { kind: 'swooper', col: 50, row: 7, patrolRange: 5 },
      { kind: 'burbaczek', col: 58, row: 11, patrolRange: 4 },
      { kind: 'spitter', col: 68, row: 11, patrolRange: 2 },
      { kind: 'hopper', col: 85, row: 11, patrolRange: 3 },
    ],
    movingPlatforms: [
      { col: 73, row: 11, endCol: 76, endRow: 10, widthTiles: 2.5, speed: 1.6 },
    ],
    hasBoss: false,
  };
}

function buildDesertLevel(): LevelDef {
  const cols = 100;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  // Opening desert dune
  fillRect(tiles, 0, 12, 20, 12, 'sand');
  fillRect(tiles, 0, 13, 20, 15, 'dirt');

  // Stepped sandstone ruins
  fillRect(tiles, 22, 11, 32, 15, 'sand');
  fillRect(tiles, 26, 9, 30, 9, 'platform');

  // Shallow canyon with mini lava oasis (introduces Lava Tangerine!)
  fillRect(tiles, 33, 13, 45, 15, 'lava');
  fillRect(tiles, 36, 10, 38, 10, 'platform');
  fillRect(tiles, 41, 10, 43, 10, 'platform');

  // Sandstone pyramid ridge
  fillRect(tiles, 46, 12, 66, 15, 'sand');
  fillRect(tiles, 52, 10, 60, 11, 'sand');
  fillRect(tiles, 55, 8, 57, 9, 'brick');

  // Pillar jump stretch
  fillRect(tiles, 69, 11, 71, 15, 'sand');
  fillRect(tiles, 74, 9, 76, 15, 'sand');
  fillRect(tiles, 79, 11, 82, 15, 'sand');

  // Final desert fortress approach
  fillRect(tiles, 84, 12, 99, 12, 'sand');
  fillRect(tiles, 84, 13, 99, 15, 'dirt');

  // Bonus blocks & POW
  tiles[8][10] = 'citrusBlock';
  tiles[8][11] = 'brick';
  tiles[8][12] = 'citrusBlock';
  tiles[7][28] = 'pow';
  tiles[5][56] = 'citrusBlock';
  tiles[8][87] = 'citrusBlock';

  // Crates to blast with pineapples
  fillRect(tiles, 16, 10, 17, 11, 'crate');
  fillRect(tiles, 63, 10, 64, 11, 'crate');

  // Border walls
  fillRect(tiles, 0, 0, 0, 15, 'stone');
  fillRect(tiles, 99, 0, 99, 11, 'stone');

  const coins: LevelDef['coins'] = [];
  for (let c = 13; c <= 15; c++) coins.push({ col: c, row: 10 });
  coins.push({ col: 28, row: 8, kind: 'cherry' });
  // Sunken lava coins for players with Mandarynka Lawy!
  for (let c = 35; c <= 43; c += 2) coins.push({ col: c, row: 13 });
  for (let c = 53; c <= 59; c++) coins.push({ col: c, row: 6 });
  coins.push({ col: 70, row: 9, kind: 'cherry' });
  coins.push({ col: 75, row: 7, kind: 'cherry' });
  coins.push({ col: 80, row: 9, kind: 'cherry' });

  return {
    id: 1,
    code: '1-2',
    name: 'Cytrusowa Pustynia',
    theme: 'desert',
    description: 'Ciepłe wydmy, lawowa oaza i strzelce pestkowe. Idealne miejsce na testy cytrusów!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 10 },
    spawnP2: { col: 5, row: 10 },
    goal: { col: 94, row: 10 },
    tufts: [
      { col: 8, row: 11, content: 'turnip' },
      { col: 19, row: 11, content: 'pineapple' },
      { col: 24, row: 10, content: 'turnip' },
      { col: 31, row: 10, content: 'lava' },
      { col: 48, row: 11, content: 'jump' },
      { col: 56, row: 7, content: 'heart' },
      { col: 65, row: 11, content: 'shield' },
      { col: 86, row: 11, content: 'pineapple' },
    ],
    rewards: [
      { col: 10, row: 8, content: 'jump' },
      { col: 12, row: 8, content: 'pineapple' },
      { col: 56, row: 5, content: 'shield' },
      { col: 87, row: 8, content: 'heart' },
    ],
    coins,
    pickups: [{ col: 32, row: 9, kind: 'lava' }],
    enemies: [
      { kind: 'burbaczek', col: 13, row: 11, patrolRange: 3 },
      { kind: 'spitter', col: 29, row: 10, patrolRange: 2 },
      { kind: 'swooper', col: 39, row: 7, patrolRange: 5 },
      { kind: 'lavaFrog', col: 42, row: 12, patrolRange: 2 },
      { kind: 'hopper', col: 50, row: 11, patrolRange: 3 },
      { kind: 'spitter', col: 58, row: 9, patrolRange: 2 },
      { kind: 'swooper', col: 73, row: 7, patrolRange: 6 },
      { kind: 'burbaczek', col: 89, row: 11, patrolRange: 3 },
    ],
    movingPlatforms: [
      { col: 66, row: 10, endCol: 68, endRow: 10, widthTiles: 2, speed: 1.5 },
    ],
    hasBoss: false,
  };
}

function buildVolcanoLevel(): LevelDef {
  const cols = 104;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  // Starting hot-spring stone ledge with guaranteed Lava Tangerine right ahead!
  fillRect(tiles, 0, 11, 14, 15, 'stone');

  // Grand Lava Onsen Lake 1 (swim right through it!)
  fillRect(tiles, 15, 11, 44, 15, 'lava');
  // Optional upper stepping stones for jumping or resting
  fillRect(tiles, 19, 8, 22, 8, 'platform');
  fillRect(tiles, 28, 7, 32, 7, 'platform');
  fillRect(tiles, 37, 8, 40, 8, 'platform');

  // Mid magma island with citrus refresh & POW block
  fillRect(tiles, 45, 10, 56, 15, 'stone');
  tiles[7][49] = 'citrusBlock';
  tiles[7][51] = 'pow';
  tiles[7][53] = 'citrusBlock';

  // Deep Lava Cavern Lake 2 (huge fun swimming zone with sunken treasure & lava frogs!)
  fillRect(tiles, 57, 10, 85, 15, 'lava');
  // Suspended rock pillars / arches above lava
  fillRect(tiles, 62, 8, 65, 8, 'stone');
  fillRect(tiles, 71, 6, 74, 6, 'platform');
  fillRect(tiles, 78, 8, 81, 8, 'stone');

  // Safe hot-spring finish shrine
  fillRect(tiles, 86, 10, 103, 15, 'stone');

  // Crates & secret blocks
  tiles[7][9] = 'citrusBlock';
  tiles[7][11] = 'citrusBlock';
  tiles[6][63] = 'brick';
  tiles[6][64] = 'citrusBlock';
  tiles[9][92] = 'crate';
  tiles[8][92] = 'crate';

  // Boundary walls
  fillRect(tiles, 0, 0, 0, 15, 'stone');
  fillRect(tiles, 103, 0, 103, 10, 'stone');

  const coins: LevelDef['coins'] = [];
  // Sunken lava coin trails inviting players to swim!
  for (let c = 17; c <= 42; c += 2) {
    coins.push({ col: c, row: c % 4 === 1 ? 12 : 13 });
  }
  coins.push({ col: 30, row: 5, kind: 'cherry' });
  for (let c = 59; c <= 83; c += 2) {
    coins.push({ col: c, row: 12 + (c % 2) });
  }
  coins.push({ col: 64, row: 5, kind: 'cherry' });
  coins.push({ col: 72, row: 4, kind: 'cherry' });
  coins.push({ col: 79, row: 6, kind: 'cherry' });
  coins.push({ col: 94, row: 8, kind: 'cherry' });

  return {
    id: 2,
    code: '1-3',
    name: 'Wulkaniczne Termy',
    theme: 'volcano',
    description: 'Zjedz Mandarynkę Lawy i zanurkuj prosto w gorące termy pełne skarbów!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 9 },
    spawnP2: { col: 5, row: 9 },
    goal: { col: 98, row: 8 },
    tufts: [
      { col: 7, row: 10, content: 'lava' },
      { col: 12, row: 10, content: 'pineapple' },
      { col: 47, row: 9, content: 'lava' },
      { col: 54, row: 9, content: 'heart' },
      { col: 88, row: 9, content: 'shield' },
    ],
    rewards: [
      { col: 9, row: 7, content: 'lava' },
      { col: 11, row: 7, content: 'pineapple' },
      { col: 49, row: 7, content: 'lava' },
      { col: 53, row: 7, content: 'jump' },
      { col: 64, row: 6, content: 'heart' },
    ],
    coins,
    // Always place visible Lava Tangerines right in front of the lava lakes!
    pickups: [
      { col: 10, row: 10, kind: 'lava' },
      { col: 13, row: 10, kind: 'lava' },
      { col: 50, row: 9, kind: 'lava' },
    ],
    enemies: [
      { kind: 'lavaFrog', col: 21, row: 10, patrolRange: 3 },
      { kind: 'swooper', col: 29, row: 7, patrolRange: 5 },
      { kind: 'lavaFrog', col: 36, row: 10, patrolRange: 4 },
      { kind: 'burbaczek', col: 48, row: 9, patrolRange: 2.5 },
      { kind: 'lavaFrog', col: 62, row: 10, patrolRange: 4 },
      { kind: 'lavaFrog', col: 72, row: 10, patrolRange: 4 },
      { kind: 'spitter', col: 80, row: 7, patrolRange: 1.5 },
      { kind: 'hopper', col: 90, row: 9, patrolRange: 3 },
    ],
    movingPlatforms: [
      { col: 23, row: 9, endCol: 27, endRow: 9, widthTiles: 2.5, speed: 1.5 },
      { col: 66, row: 9, endCol: 70, endRow: 8, widthTiles: 2.5, speed: 1.7 },
    ],
    hasBoss: false,
  };
}

function buildFortressLevel(): LevelDef {
  const cols = 96;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  // Fortress entrance
  fillRect(tiles, 0, 12, 16, 15, 'castle');

  // Lava moat under drawbridge
  fillRect(tiles, 17, 13, 30, 15, 'lava');
  fillRect(tiles, 19, 10, 22, 10, 'platform');
  fillRect(tiles, 25, 9, 28, 9, 'platform');

  // Fortress hall with vertical platforms
  fillRect(tiles, 31, 12, 54, 15, 'castle');
  fillRect(tiles, 36, 9, 41, 9, 'platform');
  fillRect(tiles, 44, 7, 49, 7, 'platform');
  tiles[9][33] = 'citrusBlock';
  tiles[6][46] = 'pow';
  tiles[6][47] = 'citrusBlock';

  // Narrow lava pit
  fillRect(tiles, 55, 13, 62, 15, 'lava');
  fillRect(tiles, 57, 10, 60, 10, 'platform');

  // Grand Boss Arena (63..95)
  fillRect(tiles, 63, 12, 95, 15, 'castle');
  // Side high ledges for dodging boss
  fillRect(tiles, 66, 8, 70, 8, 'platform');
  fillRect(tiles, 79, 8, 83, 8, 'platform');
  tiles[5][74] = 'citrusBlock';
  tiles[5][75] = 'citrusBlock';
  tiles[9][70] = 'brick';
  tiles[9][72] = 'brick';
  tiles[9][74] = 'brick';

  // Wall boundaries & ceiling beams
  fillRect(tiles, 0, 0, 0, 15, 'castle');
  fillRect(tiles, 95, 0, 95, 11, 'castle');

  const coins: LevelDef['coins'] = [];
  for (let c = 19; c <= 29; c += 2) coins.push({ col: c, row: 12 });
  for (let c = 37; c <= 40; c++) coins.push({ col: c, row: 7 });
  for (let c = 45; c <= 48; c++) coins.push({ col: c, row: 5, kind: 'cherry' });
  coins.push({ col: 68, row: 6, kind: 'cherry' });
  coins.push({ col: 81, row: 6, kind: 'cherry' });

  return {
    id: 3,
    code: '1-4',
    name: 'Zamek Ananasowego Króla',
    theme: 'fortress',
    description: 'Pokonaj Zszywańca za pomocą rzep i ananasowych pocisków!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 10 },
    spawnP2: { col: 5, row: 10 },
    goal: { col: 91, row: 10 },
    tufts: [
      { col: 8, row: 11, content: 'pineapple' },
      { col: 13, row: 11, content: 'lava' },
      { col: 34, row: 11, content: 'turnip' },
      { col: 51, row: 11, content: 'shield' },
      { col: 65, row: 11, content: 'turnip' },
      { col: 73, row: 11, content: 'pineapple' },
      { col: 84, row: 11, content: 'turnip' },
    ],
    rewards: [
      { col: 33, row: 9, content: 'pineapple' },
      { col: 47, row: 6, content: 'heart' },
      { col: 74, row: 5, content: 'shield' },
      { col: 75, row: 5, content: 'pineapple' },
    ],
    coins,
    pickups: [
      { col: 10, row: 11, kind: 'pineapple' },
      { col: 15, row: 11, kind: 'lava' },
    ],
    enemies: [
      { kind: 'burbaczek', col: 11, row: 11, patrolRange: 2.5 },
      { kind: 'lavaFrog', col: 23, row: 12, patrolRange: 3 },
      { kind: 'hopper', col: 39, row: 11, patrolRange: 3 },
      { kind: 'spitter', col: 47, row: 6, patrolRange: 2 },
      { kind: 'swooper', col: 58, row: 7, patrolRange: 4 },
      { kind: 'boss', col: 82, row: 9, patrolRange: 6 },
    ],
    movingPlatforms: [],
    hasBoss: true,
    bossId: 'patchwork',
    bossArenaStartCol: 63,
  };
}

function buildSkyLevel(): LevelDef {
  const cols = 98;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  // Starting sky island
  fillRect(tiles, 0, 11, 14, 15, 'ground');
  fillRect(tiles, 18, 9, 24, 9, 'platform');
  fillRect(tiles, 28, 7, 35, 7, 'platform');
  fillRect(tiles, 39, 9, 46, 9, 'platform');

  // Floating mid sky meadow island
  fillRect(tiles, 50, 10, 62, 15, 'ground');
  fillRect(tiles, 54, 7, 58, 7, 'platform');
  tiles[4][56] = 'citrusBlock';

  // High cloud bridge steps
  fillRect(tiles, 66, 8, 71, 8, 'platform');
  fillRect(tiles, 75, 6, 80, 6, 'platform');

  // Finish cloud terrace
  fillRect(tiles, 83, 10, 97, 15, 'ground');

  tiles[8][9] = 'citrusBlock';
  tiles[8][10] = 'brick';
  tiles[8][11] = 'citrusBlock';
  tiles[6][52] = 'pow';
  tiles[7][88] = 'citrusBlock';

  fillRect(tiles, 0, 0, 0, 15, 'stone');
  fillRect(tiles, 97, 0, 97, 10, 'stone');

  const coins: LevelDef['coins'] = [];
  for (let c = 19; c <= 23; c++) coins.push({ col: c, row: 7 });
  for (let c = 29; c <= 34; c++) coins.push({ col: c, row: 5, kind: c % 2 === 0 ? 'cherry' : 'coin' });
  for (let c = 40; c <= 45; c++) coins.push({ col: c, row: 7 });
  for (let c = 67; c <= 70; c++) coins.push({ col: c, row: 6 });
  for (let c = 76; c <= 79; c++) coins.push({ col: c, row: 4, kind: 'cherry' });

  return {
    id: 4,
    code: '2-1',
    name: 'Błękitne Chmury',
    theme: 'sky',
    description: 'Wysokie chmury, długie skoki i Pomarańcza Skoku!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 9 },
    spawnP2: { col: 5, row: 9 },
    goal: { col: 92, row: 8 },
    tufts: [
      { col: 7, row: 10, content: 'jump' },
      { col: 12, row: 10, content: 'turnip' },
      { col: 55, row: 9, content: 'pineapple' },
      { col: 60, row: 9, content: 'heart' },
      { col: 85, row: 9, content: 'shield' },
    ],
    rewards: [
      { col: 9, row: 8, content: 'jump' },
      { col: 11, row: 8, content: 'pineapple' },
      { col: 56, row: 4, content: 'heart' },
      { col: 88, row: 7, content: 'jump' },
    ],
    coins,
    pickups: [{ col: 13, row: 10, kind: 'jump' }],
    enemies: [
      { kind: 'swooper', col: 22, row: 7, patrolRange: 4 },
      { kind: 'swooper', col: 36, row: 7, patrolRange: 5 },
      { kind: 'burbaczek', col: 53, row: 9, patrolRange: 3 },
      { kind: 'hopper', col: 59, row: 9, patrolRange: 2.5 },
      { kind: 'swooper', col: 73, row: 7, patrolRange: 5 },
      { kind: 'burbaczek', col: 87, row: 9, patrolRange: 3 },
    ],
    movingPlatforms: [
      { col: 46, row: 9, endCol: 49, endRow: 8, widthTiles: 2, speed: 1.5 },
    ],
    hasBoss: false,
  };
}

function buildForestLevel(): LevelDef {
  const cols = 102;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  fillRect(tiles, 0, 12, 26, 15, 'ground');
  fillRect(tiles, 12, 9, 17, 9, 'platform');
  fillRect(tiles, 18, 6, 23, 6, 'platform');

  // Stream crossing with stepping log
  fillRect(tiles, 27, 13, 35, 15, 'water');
  fillRect(tiles, 30, 10, 32, 10, 'platform');

  // Forest canopy ridges
  fillRect(tiles, 36, 12, 66, 15, 'ground');
  fillRect(tiles, 41, 9, 49, 11, 'dirt');
  fillRect(tiles, 41, 9, 49, 9, 'ground');
  fillRect(tiles, 55, 8, 61, 8, 'platform');
  tiles[5][58] = 'citrusBlock';
  tiles[5][59] = 'pow';

  // Crate ambush valley
  fillRect(tiles, 69, 12, 101, 15, 'ground');
  fillRect(tiles, 76, 10, 77, 11, 'crate');
  fillRect(tiles, 82, 9, 86, 9, 'platform');

  tiles[8][9] = 'citrusBlock';
  tiles[8][10] = 'brick';
  tiles[8][11] = 'citrusBlock';
  tiles[8][91] = 'citrusBlock';

  fillRect(tiles, 0, 0, 0, 15, 'stone');
  fillRect(tiles, 101, 0, 101, 11, 'stone');

  const coins: LevelDef['coins'] = [];
  for (let c = 13; c <= 16; c++) coins.push({ col: c, row: 7 });
  for (let c = 19; c <= 22; c++) coins.push({ col: c, row: 4, kind: 'cherry' });
  for (let c = 42; c <= 48; c++) coins.push({ col: c, row: 7 });
  for (let c = 56; c <= 60; c++) coins.push({ col: c, row: 6 });
  for (let c = 83; c <= 85; c++) coins.push({ col: c, row: 7, kind: 'cherry' });

  return {
    id: 5,
    code: '2-2',
    name: 'Bambusowy Las',
    theme: 'forest',
    description: 'Zielone tarasy, leśny potok i mnóstwo rzep oraz wiśni!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 10 },
    spawnP2: { col: 5, row: 10 },
    goal: { col: 96, row: 10 },
    tufts: [
      { col: 7, row: 11, content: 'pineapple' },
      { col: 15, row: 11, content: 'turnip' },
      { col: 24, row: 11, content: 'jump' },
      { col: 38, row: 11, content: 'turnip' },
      { col: 45, row: 8, content: 'heart' },
      { col: 64, row: 11, content: 'shield' },
      { col: 74, row: 11, content: 'pineapple' },
      { col: 89, row: 11, content: 'turnip' },
    ],
    rewards: [
      { col: 9, row: 8, content: 'pineapple' },
      { col: 11, row: 8, content: 'shield' },
      { col: 58, row: 5, content: 'jump' },
      { col: 91, row: 8, content: 'heart' },
    ],
    coins,
    pickups: [{ col: 10, row: 11, kind: 'pineapple' }],
    enemies: [
      { kind: 'burbaczek', col: 16, row: 11, patrolRange: 3 },
      { kind: 'spitter', col: 22, row: 5, patrolRange: 2 },
      { kind: 'hopper', col: 44, row: 8, patrolRange: 3 },
      { kind: 'burbaczek', col: 54, row: 11, patrolRange: 4 },
      { kind: 'swooper', col: 67, row: 7, patrolRange: 4 },
      { kind: 'spitter', col: 84, row: 8, patrolRange: 2 },
      { kind: 'hopper', col: 90, row: 11, patrolRange: 3 },
    ],
    movingPlatforms: [
      { col: 28, row: 8, endCol: 34, endRow: 8, widthTiles: 2.5, speed: 1.4 },
    ],
    hasBoss: false,
  };
}

function buildCanyonLevel(): LevelDef {
  const cols = 104;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  fillRect(tiles, 0, 12, 18, 15, 'sand');
  fillRect(tiles, 21, 10, 26, 15, 'sand');
  fillRect(tiles, 29, 8, 34, 15, 'sand');
  fillRect(tiles, 37, 11, 45, 15, 'sand');

  // Deep canyon lava river
  fillRect(tiles, 46, 13, 61, 15, 'lava');
  fillRect(tiles, 49, 9, 52, 9, 'platform');
  fillRect(tiles, 55, 8, 58, 8, 'platform');

  // High sandstone plateau
  fillRect(tiles, 62, 12, 82, 15, 'sand');
  fillRect(tiles, 68, 9, 75, 9, 'crate');
  fillRect(tiles, 86, 11, 103, 15, 'sand');

  tiles[8][10] = 'citrusBlock';
  tiles[8][12] = 'citrusBlock';
  tiles[5][31] = 'citrusBlock';
  tiles[6][71] = 'pow';
  tiles[7][91] = 'citrusBlock';

  fillRect(tiles, 0, 0, 0, 15, 'stone');
  fillRect(tiles, 103, 0, 103, 10, 'stone');

  const coins: LevelDef['coins'] = [];
  for (let c = 22; c <= 25; c++) coins.push({ col: c, row: 8 });
  for (let c = 30; c <= 33; c++) coins.push({ col: c, row: 6, kind: 'cherry' });
  for (let c = 48; c <= 59; c += 2) coins.push({ col: c, row: 13 });
  for (let c = 69; c <= 74; c++) coins.push({ col: c, row: 7 });

  return {
    id: 6,
    code: '2-3',
    name: 'Kaktusowy Kanion',
    theme: 'desert',
    description: 'Skaliste przepaście, lawowy wąwóz i skrzynie do rozbicia ananasami!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 10 },
    spawnP2: { col: 5, row: 10 },
    goal: { col: 98, row: 9 },
    tufts: [
      { col: 8, row: 11, content: 'jump' },
      { col: 15, row: 11, content: 'pineapple' },
      { col: 41, row: 10, content: 'lava' },
      { col: 64, row: 11, content: 'shield' },
      { col: 78, row: 11, content: 'turnip' },
      { col: 88, row: 10, content: 'heart' },
    ],
    rewards: [
      { col: 10, row: 8, content: 'pineapple' },
      { col: 12, row: 8, content: 'jump' },
      { col: 31, row: 5, content: 'shield' },
      { col: 91, row: 7, content: 'pineapple' },
    ],
    coins,
    pickups: [{ col: 43, row: 10, kind: 'lava' }],
    enemies: [
      { kind: 'burbaczek', col: 14, row: 11, patrolRange: 3 },
      { kind: 'spitter', col: 24, row: 9, patrolRange: 1.5 },
      { kind: 'hopper', col: 32, row: 7, patrolRange: 2 },
      { kind: 'lavaFrog', col: 52, row: 12, patrolRange: 4 },
      { kind: 'swooper', col: 58, row: 7, patrolRange: 5 },
      { kind: 'burbaczek', col: 66, row: 11, patrolRange: 3 },
      { kind: 'spitter', col: 79, row: 11, patrolRange: 2 },
      { kind: 'hopper', col: 93, row: 10, patrolRange: 3 },
    ],
    movingPlatforms: [
      { col: 82, row: 10, endCol: 85, endRow: 10, widthTiles: 2, speed: 1.5 },
    ],
    hasBoss: false,
  };
}

function buildHotSpringsLevel(): LevelDef {
  const cols = 108;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  // Starting safe stone dock
  fillRect(tiles, 0, 11, 12, 15, 'stone');

  // Huge steaming lava lake 1
  fillRect(tiles, 13, 11, 50, 15, 'lava');
  fillRect(tiles, 18, 8, 22, 8, 'platform');
  fillRect(tiles, 29, 7, 34, 7, 'stone');
  fillRect(tiles, 41, 8, 45, 8, 'platform');

  // Central onsen island
  fillRect(tiles, 51, 10, 62, 15, 'stone');
  tiles[7][54] = 'citrusBlock';
  tiles[7][56] = 'pow';
  tiles[7][58] = 'citrusBlock';

  // Huge steaming lava lake 2
  fillRect(tiles, 63, 10, 92, 15, 'lava');
  fillRect(tiles, 69, 7, 73, 7, 'platform');
  fillRect(tiles, 79, 6, 84, 6, 'stone');

  // Finish shrine
  fillRect(tiles, 93, 10, 107, 15, 'stone');

  tiles[7][8] = 'citrusBlock';
  tiles[7][10] = 'citrusBlock';
  tiles[3][81] = 'citrusBlock';

  fillRect(tiles, 0, 0, 0, 15, 'stone');
  fillRect(tiles, 107, 0, 107, 10, 'stone');

  const coins: LevelDef['coins'] = [];
  for (let c = 15; c <= 48; c += 2) coins.push({ col: c, row: c % 4 === 1 ? 12 : 13 });
  for (let c = 65; c <= 90; c += 2) coins.push({ col: c, row: 12 + (c % 2) });
  coins.push({ col: 31, row: 5, kind: 'cherry' });
  coins.push({ col: 81, row: 4, kind: 'cherry' });

  return {
    id: 7,
    code: '2-4',
    name: 'Gorące Źródła',
    theme: 'volcano',
    description: 'Największe lawowe termy pełne zatopionych skarbów dla kapibary z Mandarynką Lawy!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 9 },
    spawnP2: { col: 5, row: 9 },
    goal: { col: 102, row: 8 },
    tufts: [
      { col: 6, row: 10, content: 'lava' },
      { col: 11, row: 10, content: 'shield' },
      { col: 53, row: 9, content: 'lava' },
      { col: 60, row: 9, content: 'heart' },
      { col: 95, row: 9, content: 'pineapple' },
    ],
    rewards: [
      { col: 8, row: 7, content: 'lava' },
      { col: 10, row: 7, content: 'pineapple' },
      { col: 54, row: 7, content: 'lava' },
      { col: 58, row: 7, content: 'jump' },
      { col: 81, row: 3, content: 'heart' },
    ],
    coins,
    pickups: [
      { col: 9, row: 10, kind: 'lava' },
      { col: 55, row: 9, kind: 'lava' },
    ],
    enemies: [
      { kind: 'lavaFrog', col: 20, row: 10, patrolRange: 4 },
      { kind: 'swooper', col: 28, row: 7, patrolRange: 5 },
      { kind: 'lavaFrog', col: 38, row: 10, patrolRange: 4 },
      { kind: 'spitter', col: 32, row: 6, patrolRange: 1.5 },
      { kind: 'lavaFrog', col: 68, row: 10, patrolRange: 4 },
      { kind: 'lavaFrog', col: 78, row: 10, patrolRange: 4 },
      { kind: 'swooper', col: 85, row: 7, patrolRange: 5 },
      { kind: 'hopper', col: 98, row: 9, patrolRange: 2.5 },
    ],
    movingPlatforms: [
      { col: 24, row: 9, endCol: 28, endRow: 8, widthTiles: 2.5, speed: 1.6 },
      { col: 74, row: 8, endCol: 78, endRow: 7, widthTiles: 2.5, speed: 1.7 },
    ],
    hasBoss: false,
  };
}

function buildCitadelLevel(): LevelDef {
  const cols = 100;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  fillRect(tiles, 0, 12, 16, 15, 'castle');
  fillRect(tiles, 17, 13, 28, 15, 'lava');
  fillRect(tiles, 19, 10, 22, 10, 'platform');
  fillRect(tiles, 24, 7, 27, 7, 'platform');

  fillRect(tiles, 29, 11, 48, 15, 'castle');
  fillRect(tiles, 34, 8, 42, 8, 'platform');
  tiles[5][38] = 'pow';
  tiles[5][39] = 'citrusBlock';

  fillRect(tiles, 49, 13, 62, 15, 'lava');
  fillRect(tiles, 52, 9, 55, 9, 'castle');
  fillRect(tiles, 57, 7, 60, 7, 'platform');

  fillRect(tiles, 63, 10, 82, 15, 'castle');
  fillRect(tiles, 67, 7, 72, 7, 'platform');
  tiles[4][70] = 'citrusBlock';
  fillRect(tiles, 76, 8, 80, 8, 'crate');

  fillRect(tiles, 85, 11, 99, 15, 'castle');

  tiles[8][9] = 'citrusBlock';
  tiles[8][12] = 'citrusBlock';

  fillRect(tiles, 0, 0, 0, 15, 'castle');
  fillRect(tiles, 99, 0, 99, 11, 'castle');

  const coins: LevelDef['coins'] = [];
  for (let c = 18; c <= 27; c += 2) coins.push({ col: c, row: 12 });
  for (let c = 35; c <= 41; c++) coins.push({ col: c, row: 6 });
  for (let c = 50; c <= 61; c += 2) coins.push({ col: c, row: 12 });
  for (let c = 68; c <= 71; c++) coins.push({ col: c, row: 5, kind: 'cherry' });

  return {
    id: 8,
    code: '2-5',
    name: 'Podniebna Cytadela',
    theme: 'sky',
    description: 'Wysoka twierdza zawieszona między błękitnym niebem a lawową fosą!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 10 },
    spawnP2: { col: 5, row: 10 },
    goal: { col: 94, row: 9 },
    tufts: [
      { col: 7, row: 11, content: 'pineapple' },
      { col: 14, row: 11, content: 'lava' },
      { col: 31, row: 10, content: 'jump' },
      { col: 45, row: 10, content: 'shield' },
      { col: 65, row: 9, content: 'turnip' },
      { col: 88, row: 10, content: 'heart' },
    ],
    rewards: [
      { col: 9, row: 8, content: 'pineapple' },
      { col: 12, row: 8, content: 'lava' },
      { col: 39, row: 5, content: 'shield' },
      { col: 70, row: 4, content: 'heart' },
    ],
    coins,
    pickups: [
      { col: 11, row: 11, kind: 'jump' },
      { col: 15, row: 11, kind: 'lava' },
    ],
    enemies: [
      { kind: 'burbaczek', col: 11, row: 11, patrolRange: 2.5 },
      { kind: 'lavaFrog', col: 22, row: 12, patrolRange: 3 },
      { kind: 'spitter', col: 36, row: 7, patrolRange: 2 },
      { kind: 'hopper', col: 44, row: 10, patrolRange: 3 },
      { kind: 'lavaFrog', col: 54, row: 12, patrolRange: 3 },
      { kind: 'swooper', col: 60, row: 7, patrolRange: 4 },
      { kind: 'spitter', col: 70, row: 6, patrolRange: 2 },
      { kind: 'burbaczek', col: 90, row: 10, patrolRange: 2.5 },
    ],
    movingPlatforms: [
      { col: 82, row: 9, endCol: 84, endRow: 10, widthTiles: 2, speed: 1.5 },
    ],
    hasBoss: false,
  };
}

function buildFinaleLevel(): LevelDef {
  const cols = 98;
  const rows = 16;
  const tiles = makeGrid(cols, rows);

  // Royal approach
  fillRect(tiles, 0, 12, 18, 15, 'castle');
  // Grand lava moat with bonus underwater treasure
  fillRect(tiles, 19, 13, 38, 15, 'lava');
  fillRect(tiles, 22, 9, 26, 9, 'platform');
  fillRect(tiles, 30, 8, 35, 8, 'platform');

  // Guard hall
  fillRect(tiles, 39, 12, 58, 15, 'castle');
  fillRect(tiles, 44, 8, 53, 8, 'platform');
  tiles[5][47] = 'pow';
  tiles[5][49] = 'citrusBlock';

  // Royal boss arena!
  fillRect(tiles, 61, 12, 97, 15, 'castle');
  fillRect(tiles, 64, 8, 69, 8, 'platform');
  fillRect(tiles, 80, 8, 85, 8, 'platform');
  tiles[5][73] = 'citrusBlock';
  tiles[5][75] = 'citrusBlock';
  tiles[9][70] = 'brick';
  tiles[9][72] = 'brick';
  tiles[9][74] = 'brick';

  tiles[8][7] = 'citrusBlock';
  tiles[8][10] = 'citrusBlock';
  tiles[8][13] = 'citrusBlock';
  tiles[8][16] = 'citrusBlock';

  fillRect(tiles, 0, 0, 0, 15, 'castle');
  fillRect(tiles, 97, 0, 97, 11, 'castle');

  const coins: LevelDef['coins'] = [];
  for (let c = 21; c <= 37; c += 2) coins.push({ col: c, row: 13 });
  for (let c = 45; c <= 52; c++) coins.push({ col: c, row: 6, kind: 'cherry' });
  coins.push({ col: 66, row: 6, kind: 'cherry' });
  coins.push({ col: 82, row: 6, kind: 'cherry' });

  return {
    id: 9,
    code: '2-6',
    name: 'Tron Cytrusowego Króla',
    theme: 'fortress',
    description: 'Wielki finał! Wszystkie 4 cytrusy, lawowa fosa i starcie z Gargulcem Burzowym!',
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 10 },
    spawnP2: { col: 5, row: 10 },
    goal: { col: 92, row: 10 },
    tufts: [
      { col: 8, row: 11, content: 'pineapple' },
      { col: 14, row: 11, content: 'lava' },
      { col: 42, row: 11, content: 'jump' },
      { col: 55, row: 11, content: 'shield' },
      { col: 63, row: 11, content: 'turnip' },
      { col: 72, row: 11, content: 'pineapple' },
      { col: 78, row: 11, content: 'turnip' },
      { col: 87, row: 11, content: 'heart' },
    ],
    rewards: [
      { col: 7, row: 8, content: 'pineapple' },
      { col: 10, row: 8, content: 'lava' },
      { col: 13, row: 8, content: 'jump' },
      { col: 16, row: 8, content: 'shield' },
      { col: 49, row: 5, content: 'heart' },
      { col: 73, row: 5, content: 'shield' },
      { col: 75, row: 5, content: 'pineapple' },
    ],
    coins,
    pickups: [
      { col: 9, row: 11, kind: 'pineapple' },
      { col: 15, row: 11, kind: 'lava' },
    ],
    enemies: [
      { kind: 'burbaczek', col: 12, row: 11, patrolRange: 2 },
      { kind: 'lavaFrog', col: 25, row: 12, patrolRange: 4 },
      { kind: 'swooper', col: 33, row: 7, patrolRange: 5 },
      { kind: 'spitter', col: 48, row: 7, patrolRange: 2 },
      { kind: 'hopper', col: 54, row: 11, patrolRange: 3 },
      { kind: 'boss', col: 83, row: 9, patrolRange: 6 },
    ],
    movingPlatforms: [
      { col: 58, row: 10, endCol: 60, endRow: 10, widthTiles: 2, speed: 1.6 },
    ],
    hasBoss: true,
    bossId: 'gargoyle',
    bossArenaStartCol: 61,
  };
}

interface ExtraLevelConfig {
  code: string;
  name: string;
  theme: LevelDef['theme'];
  description: string;
  groundTile: TileType;
  fillTile: TileType;
  hazard: 'water' | 'lava' | 'gap';
  variant: 0 | 1 | 2 | 3;
  hasBoss?: boolean;
  bossId?: BossId;
  enemyPack: LevelDef['enemies'][number]['kind'][];
  extraEnemies?: LevelDef['enemies'];
}

function buildExtraLevel(cfg: ExtraLevelConfig): LevelDef {
  const cols = cfg.hasBoss ? 96 : 92;
  const rows = 16;
  const tiles = makeGrid(cols, rows);
  const g = cfg.groundTile;
  const f = cfg.fillTile;

  // Opening safe ground
  fillRect(tiles, 0, 12, 18, 12, g);
  fillRect(tiles, 0, 13, 18, 15, f);

  // First hazard section (water / lava / sky gap)
  if (cfg.hazard === 'lava') {
    fillRect(tiles, 19, 13, 27, 15, 'lava');
    fillRect(tiles, 21, 10, 25, 10, 'platform');
  } else if (cfg.hazard === 'water') {
    fillRect(tiles, 19, 13, 27, 15, 'water');
    fillRect(tiles, 21, 10, 24, 10, 'platform');
  } else {
    fillRect(tiles, 20, 11, 22, 11, 'platform');
    fillRect(tiles, 24, 9, 26, 9, 'platform');
  }

  // Middle mainland
  fillRect(tiles, 28, 12, 48, 12, g);
  fillRect(tiles, 28, 13, 48, 15, f);

  // Elevated terrace shaped by variant
  if (cfg.variant % 2 === 0) {
    fillRect(tiles, 34, 9, 43, 9, g);
    fillRect(tiles, 34, 10, 43, 10, f);
  } else {
    fillRect(tiles, 32, 10, 38, 10, 'platform');
    fillRect(tiles, 40, 8, 46, 8, 'platform');
  }

  // Second hazard / chasm
  if (cfg.hazard === 'lava') {
    fillRect(tiles, 49, 13, 59, 15, 'lava');
    fillRect(tiles, 51, 9, 55, 9, 'platform');
  } else if (cfg.hazard === 'water') {
    fillRect(tiles, 49, 13, 58, 15, 'water');
    fillRect(tiles, 51, 10, 56, 10, 'platform');
  } else {
    fillRect(tiles, 51, 10, 54, 10, 'platform');
  }

  // Final plateau or Boss Arena
  fillRect(tiles, 60, 12, cols - 1, 12, g);
  fillRect(tiles, 60, 13, cols - 1, 15, f);

  if (cfg.hasBoss) {
    fillRect(tiles, 66, 8, 72, 8, 'platform');
    fillRect(tiles, 78, 8, 84, 8, 'platform');
    tiles[5][75] = 'citrusBlock';
    tiles[9][70] = 'brick';
    tiles[9][72] = 'brick';
    tiles[9][74] = 'brick';
  } else {
    fillRect(tiles, 68, 9, 73, 9, 'platform');
    tiles[6][70] = 'citrusBlock';
    tiles[11][79] = 'crate';
    tiles[10][79] = 'crate';
  }

  // Bonus blocks & bricks
  tiles[8][8] = 'brick';
  tiles[8][9] = 'citrusBlock';
  tiles[8][10] = 'brick';
  tiles[8][14] = 'citrusBlock';
  tiles[6][37] = 'pow';
  tiles[6][39] = 'citrusBlock';
  tiles[8][63] = 'citrusBlock';

  // Left & right border walls
  fillRect(tiles, 0, 0, 0, 15, cfg.theme === 'fortress' || cfg.theme === 'night' ? 'castle' : 'stone');
  fillRect(tiles, cols - 1, 0, cols - 1, 11, cfg.theme === 'fortress' || cfg.theme === 'night' ? 'castle' : 'stone');

  const coins: LevelDef['coins'] = [];
  for (let c = 11; c <= 16; c++) coins.push({ col: c, row: 10 });
  for (let c = 20; c <= 26; c += 2) coins.push({ col: c, row: 8, kind: c === 22 ? 'cherry' : 'coin' });
  for (let c = 33; c <= 43; c += 2) coins.push({ col: c, row: 6 });
  for (let c = 51; c <= 57; c += 2) coins.push({ col: c, row: 8, kind: 'cherry' });
  for (let c = 67; c <= 74; c += 2) coins.push({ col: c, row: 7 });

  const isFlyer = (k: LevelDef['enemies'][number]['kind']) =>
    k === 'swooper' || k === 'ghost' || k === 'crow' || k === 'facelessShadow';
  const [e0, e1, e2, e3] = cfg.enemyPack;
  const enemies: LevelDef['enemies'] = [
    { kind: e0, col: 13, row: isFlyer(e0) ? 7 : 11, patrolRange: 3.5 },
    { kind: e1, col: 23, row: isFlyer(e1) ? 7 : 9, patrolRange: 4.5 },
    { kind: e2, col: 36, row: isFlyer(e2) ? 7 : cfg.variant % 2 === 0 ? 8 : 11, patrolRange: 3.5 },
    { kind: e3, col: 45, row: isFlyer(e3) ? 7 : 11, patrolRange: 4 },
    { kind: e1, col: 54, row: isFlyer(e1) ? 7 : cfg.hazard === 'lava' ? 12 : 8, patrolRange: 4.5 },
    { kind: e0, col: 69, row: isFlyer(e0) ? 7 : cfg.hasBoss ? 11 : 8, patrolRange: 3.5 },
  ];
  if (cfg.extraEnemies) {
    enemies.push(...cfg.extraEnemies);
  }
  if (cfg.hasBoss) {
    enemies.push({ kind: 'boss', col: 83, row: 9, patrolRange: 6 });
  } else {
    enemies.push({ kind: e2, col: 76, row: isFlyer(e2) ? 7 : 11, patrolRange: 3.5 });
  }

  return {
    id: 0,
    code: cfg.code,
    name: cfg.name,
    theme: cfg.theme,
    description: cfg.description,
    cols,
    rows,
    tiles,
    spawnP1: { col: 3, row: 10 },
    spawnP2: { col: 5, row: 10 },
    goal: { col: cols - 5, row: 10 },
    tufts: [
      { col: 7, row: 11, content: 'turnip' },
      { col: 15, row: 11, content: cfg.hazard === 'lava' ? 'lava' : 'pineapple' },
      { col: 30, row: 11, content: 'turnip' },
      { col: 35, row: cfg.variant % 2 === 0 ? 8 : 11, content: 'jump' },
      { col: 47, row: 11, content: 'shield' },
      { col: 62, row: 11, content: 'heart' },
      { col: 71, row: 11, content: 'pineapple' },
      { col: 81, row: 11, content: 'turnip' },
    ],
    rewards: [
      { col: 9, row: 8, content: cfg.hazard === 'lava' ? 'lava' : 'pineapple' },
      { col: 14, row: 8, content: 'shield' },
      { col: 39, row: 6, content: 'jump' },
      { col: 63, row: 8, content: cfg.hazard === 'lava' ? 'lava' : 'pineapple' },
      ...(cfg.hasBoss ? [{ col: 75, row: 5, content: 'heart' as const }] : [{ col: 70, row: 6, content: 'heart' as const }]),
    ],
    coins,
    pickups: [
      ...(cfg.hazard === 'lava'
        ? [
            { col: 16, row: 11, kind: 'lava' as const },
            { col: 47, row: 11, kind: 'lava' as const },
          ]
        : [{ col: 12, row: 11, kind: 'pineapple' as const }]),
      ...(cfg.bossId === 'vampire'
        ? [
            { col: 61, row: 11, kind: 'pineapple' as const },
            { col: 76, row: 11, kind: 'pineapple' as const },
          ]
        : []),
    ],
    enemies,
    movingPlatforms:
      cfg.hazard === 'gap'
        ? [
            { col: 20, row: 11, endCol: 25, endRow: 11, widthTiles: 3, speed: 1.5 },
            { col: 50, row: 10, endCol: 57, endRow: 10, widthTiles: 3, speed: 1.7 },
          ]
        : [{ col: 55, row: 10, endCol: 59, endRow: 10, widthTiles: 2, speed: 1.4 }],
    hasBoss: Boolean(cfg.hasBoss),
    bossId: cfg.bossId,
    bossArenaStartCol: cfg.hasBoss ? 60 : undefined,
  };
}

export const WORLDS = [
  { id: 1, name: 'Słoneczna Kraina', startIndex: 0, count: 5 },
  { id: 2, name: 'Złote Wydmy', startIndex: 5, count: 5 },
  { id: 3, name: 'Wulkaniczny Żar', startIndex: 10, count: 5 },
  { id: 4, name: 'Podniebna Cytadela', startIndex: 15, count: 5 },
  { id: 5, name: 'Mroczna Noc', startIndex: 20, count: 5 },
] as const;

const RAW_LEVELS: LevelDef[] = [
  // Świat 1: Słoneczna Kraina (5 poziomów)
  buildMeadowLevel(),
  buildExtraLevel({
    code: '1-2',
    name: 'Zielony Zagajnik',
    theme: 'forest',
    description: 'Leśna ścieżka pełna zombie, czaszek i leśnych potyczek.',
    groundTile: 'ground',
    fillTile: 'dirt',
    hazard: 'water',
    variant: 0,
    enemyPack: ['burbaczek', 'hopper', 'spitter', 'swooper'],
  }),
  buildForestLevel(),
  buildExtraLevel({
    code: '1-4',
    name: 'Poranna Polana',
    theme: 'meadow',
    description: 'Wysokie tarasy, skaczące czaszki i cytrusowe skarby.',
    groundTile: 'ground',
    fillTile: 'dirt',
    hazard: 'gap',
    variant: 1,
    enemyPack: ['hopper', 'swooper', 'burbaczek', 'spitter'],
  }),
  buildFortressLevel(),

  // Świat 2: Złote Wydmy (5 poziomów)
  buildDesertLevel(),
  buildCanyonLevel(),
  buildExtraLevel({
    code: '2-3',
    name: 'Oaza Cieni',
    theme: 'desert',
    description: 'Mumie i nietoperze pilnują pustynnej oazy.',
    groundTile: 'sand',
    fillTile: 'sand',
    hazard: 'water',
    variant: 2,
    enemyPack: ['spitter', 'swooper', 'hopper', 'burbaczek'],
  }),
  buildExtraLevel({
    code: '2-4',
    name: 'Wydmy Skorpiona',
    theme: 'desert',
    description: 'Piaskowe mosty i zasadzki nieumarłych.',
    groundTile: 'sand',
    fillTile: 'sand',
    hazard: 'gap',
    variant: 3,
    enemyPack: ['hopper', 'spitter', 'swooper', 'burbaczek'],
  }),
  buildExtraLevel({
    code: '2-5',
    name: 'Grobowiec Faraona',
    theme: 'fortress',
    description: 'Pustynna twierdza i starcie z Faraonem Bandażnikiem!',
    groundTile: 'castle',
    fillTile: 'castle',
    hazard: 'lava',
    variant: 0,
    hasBoss: true,
    bossId: 'pharaoh',
    enemyPack: ['spitter', 'lavaFrog', 'hopper', 'swooper'],
  }),

  // Świat 3: Wulkaniczny Żar (5 poziomów)
  buildVolcanoLevel(),
  buildHotSpringsLevel(),
  buildExtraLevel({
    code: '3-3',
    name: 'Most nad Magmą',
    theme: 'volcano',
    description: 'Przepłyń jezioro lawy z mandarynką lawową!',
    groundTile: 'stone',
    fillTile: 'stone',
    hazard: 'lava',
    variant: 1,
    enemyPack: ['lavaFrog', 'swooper', 'spitter', 'burbaczek'],
  }),
  buildExtraLevel({
    code: '3-4',
    name: 'Krater Dyni',
    theme: 'volcano',
    description: 'Upiorne dynie czają się nad rozgrzanym kraterem.',
    groundTile: 'stone',
    fillTile: 'stone',
    hazard: 'lava',
    variant: 2,
    enemyPack: ['lavaFrog', 'hopper', 'swooper', 'spitter'],
  }),
  buildExtraLevel({
    code: '3-5',
    name: 'Twierdza Popiołów',
    theme: 'fortress',
    description: 'Ognista sala tronowa Dyniowego Demona!',
    groundTile: 'castle',
    fillTile: 'castle',
    hazard: 'lava',
    variant: 3,
    hasBoss: true,
    bossId: 'pumpkin',
    enemyPack: ['burbaczek', 'lavaFrog', 'spitter', 'swooper'],
  }),

  // Świat 4: Podniebna Cytadela (5 poziomów)
  buildSkyLevel(),
  buildCitadelLevel(),
  buildExtraLevel({
    code: '4-3',
    name: 'Burzowe Tarasy',
    theme: 'sky',
    description: 'Skoki między platformami wśród nietoperzy.',
    groundTile: 'stone',
    fillTile: 'stone',
    hazard: 'gap',
    variant: 0,
    enemyPack: ['swooper', 'hopper', 'spitter', 'burbaczek'],
  }),
  buildExtraLevel({
    code: '4-4',
    name: 'Wieża Nietoperzy',
    theme: 'fortress',
    description: 'Mroczny przedsionek przed wielkim finałem.',
    groundTile: 'castle',
    fillTile: 'castle',
    hazard: 'gap',
    variant: 1,
    enemyPack: ['swooper', 'spitter', 'hopper', 'lavaFrog'],
  }),
  buildFinaleLevel(),

  // Świat 5: Mroczna Noc (5 nocnych poziomów: więcej nietoperzy, duchy i straszne kruki!)
  buildExtraLevel({
    code: '5-1',
    name: 'Nocna Polana',
    theme: 'night',
    description: 'Pod pełnią księżyca krążą duchy, kruki i chmary nietoperzy.',
    groundTile: 'ground',
    fillTile: 'dirt',
    hazard: 'water',
    variant: 0,
    enemyPack: ['ghost', 'werewolf', 'crow', 'hauntedDoll'],
    extraEnemies: [
      { kind: 'swooper', col: 18, row: 7, patrolRange: 4 },
      { kind: 'swooper', col: 32, row: 7, patrolRange: 5 },
      { kind: 'crow', col: 61, row: 7, patrolRange: 5.5 },
      { kind: 'ghost', col: 80, row: 7, patrolRange: 4 },
      { kind: 'facelessShadow', col: 47, row: 7, patrolRange: 4 },
    ],
  }),
  buildExtraLevel({
    code: '5-2',
    name: 'Las Cieni',
    theme: 'night',
    description: 'Mglisty las pełen pikujących kruków i bezszelestnych duchów.',
    groundTile: 'ground',
    fillTile: 'dirt',
    hazard: 'water',
    variant: 1,
    enemyPack: ['crow', 'hauntedDoll', 'ghost', 'werewolf'],
    extraEnemies: [
      { kind: 'swooper', col: 28, row: 7, patrolRange: 4.5 },
      { kind: 'ghost', col: 41, row: 7, patrolRange: 4 },
      { kind: 'swooper', col: 65, row: 7, patrolRange: 5 },
      { kind: 'crow', col: 73, row: 7, patrolRange: 6 },
      { kind: 'facelessShadow', col: 52, row: 7, patrolRange: 4 },
    ],
  }),
  buildExtraLevel({
    code: '5-3',
    name: 'Stary Cmentarz',
    theme: 'night',
    description: 'Kamienne mosty nad przepaścią strzeżone przez duchy i kruki.',
    groundTile: 'stone',
    fillTile: 'dirt',
    hazard: 'gap',
    variant: 2,
    enemyPack: ['ghost', 'crow', 'facelessShadow', 'hauntedDoll'],
    extraEnemies: [
      { kind: 'swooper', col: 16, row: 7, patrolRange: 4 },
      { kind: 'swooper', col: 38, row: 7, patrolRange: 5 },
      { kind: 'swooper', col: 58, row: 7, patrolRange: 4.5 },
      { kind: 'crow', col: 66, row: 7, patrolRange: 5 },
    ],
  }),
  buildExtraLevel({
    code: '5-4',
    name: 'Krucza Wieża',
    theme: 'night',
    description: 'Rój nietoperzy i stado wściekłych kruków na nocnym niebie!',
    groundTile: 'castle',
    fillTile: 'castle',
    hazard: 'gap',
    variant: 3,
    enemyPack: ['crow', 'werewolf', 'hauntedDoll', 'ghost'],
    extraEnemies: [
      { kind: 'swooper', col: 19, row: 7, patrolRange: 5 },
      { kind: 'swooper', col: 31, row: 7, patrolRange: 4.5 },
      { kind: 'swooper', col: 49, row: 7, patrolRange: 5 },
      { kind: 'ghost', col: 63, row: 7, patrolRange: 4.5 },
      { kind: 'crow', col: 79, row: 7, patrolRange: 6 },
    ],
  }),
  buildExtraLevel({
    code: '5-5',
    name: 'Zamek Północy',
    theme: 'night',
    description: 'Nocny finał z duchami, krukami, nietoperzami i Hrabią Wampirem!',
    groundTile: 'castle',
    fillTile: 'castle',
    hazard: 'lava',
    variant: 0,
    hasBoss: true,
    bossId: 'vampire',
    enemyPack: ['ghost', 'facelessShadow', 'crow', 'werewolf'],
    extraEnemies: [
      { kind: 'werewolf', col: 25, row: 11, patrolRange: 5 },
      { kind: 'crow', col: 42, row: 7, patrolRange: 6 },
      { kind: 'swooper', col: 61, row: 7, patrolRange: 4.5 },
      { kind: 'ghost', col: 74, row: 7, patrolRange: 4 },
      { kind: 'hauntedDoll', col: 52, row: 11, patrolRange: 3 },
    ],
  }),
];

function levelSeed(code: string, index: number): number {
  let seed = 2166136261;
  for (let i = 0; i < code.length; i++) {
    seed = Math.imul(seed ^ code.charCodeAt(i), 16777619);
  }
  return (seed ^ index) >>> 0;
}

function findFloorTile(level: LevelDef, row: number, anchorCol: number): TileType {
  const startCol = Math.max(1, Math.min(level.cols - 2, anchorCol));
  for (let col = startCol; col >= Math.max(1, startCol - 10); col--) {
    const tile = level.tiles[row]?.[col];
    if (tile && tile !== 'empty' && tile !== 'lava' && tile !== 'water' && tile !== 'spike') {
      return tile;
    }
  }
  for (let col = startCol + 1; col <= Math.min(level.cols - 2, startCol + 10); col++) {
    const tile = level.tiles[row]?.[col];
    if (tile && tile !== 'empty' && tile !== 'lava' && tile !== 'water' && tile !== 'spike') {
      return tile;
    }
  }
  return level.theme === 'night' || level.theme === 'fortress' ? 'castle' : 'ground';
}

function extendAndVaryLevel(level: LevelDef, index: number): LevelDef {
  const seed = levelSeed(level.code, index);
  const extraCols = 22 + (seed % 5);
  const insertionCol = level.hasBoss
    ? level.bossArenaStartCol ?? Math.max(12, level.goal.col - 12)
    : Math.max(12, level.goal.col - 8);
  const newCols = level.cols + extraCols;
  const floorRow = Math.min(level.rows - 2, level.goal.row + 2);
  const floorTile = findFloorTile(level, floorRow, insertionCol);
  const belowTile = findFloorTile(level, Math.min(level.rows - 1, floorRow + 1), insertionCol);
  const tiles = level.tiles.map((row) => [
    ...row.slice(0, insertionCol),
    ...Array.from({ length: extraCols }, () => 'empty' as TileType),
    ...row.slice(insertionCol),
  ]);

  // Insert a longer, varied route before the final approach or boss arena.
  for (let col = insertionCol; col < insertionCol + extraCols; col++) {
    tiles[floorRow][col] = floorTile;
    for (let row = floorRow + 1; row < level.rows; row++) {
      tiles[row][col] = belowTile;
    }
  }

  const routeStart = insertionCol + 2;
  const pattern = seed % 4;
  const movingPlatforms: LevelDef['movingPlatforms'] = level.movingPlatforms.map((platform) => ({
    ...platform,
    col: platform.col >= insertionCol ? platform.col + extraCols : platform.col,
    endCol: platform.endCol >= insertionCol ? platform.endCol + extraCols : platform.endCol,
  }));
  if (pattern === 0) {
    fillRect(tiles, routeStart, floorRow - 3, routeStart + 3, floorRow - 3, 'platform');
    fillRect(tiles, routeStart + 11, floorRow - 4, routeStart + 14, floorRow - 4, 'platform');
  } else if (pattern === 1) {
    if (level.hasBoss) {
      fillRect(tiles, routeStart + 2, floorRow - 3, routeStart + 5, floorRow - 3, 'platform');
      fillRect(tiles, routeStart + 12, floorRow - 2, routeStart + 15, floorRow - 2, 'platform');
    } else {
      tiles[floorRow - 3][routeStart + 2] = 'brick';
      tiles[floorRow - 3][routeStart + 3] = 'citrusBlock';
      tiles[floorRow - 3][routeStart + 4] = 'brick';
      tiles[floorRow - 2][routeStart + 12] = 'citrusBlock';
    }
    tiles[floorRow - 1][routeStart + 8] = floorTile;
  } else if (pattern === 2) {
    movingPlatforms.push({
      col: routeStart + 5,
      row: floorRow - 3,
      endCol: routeStart + 11,
      endRow: floorRow - 4,
      widthTiles: 2.5,
      speed: 1.15,
    });
    fillRect(tiles, routeStart + 14, floorRow - 3, routeStart + 17, floorRow - 3, 'platform');
  } else {
    fillRect(tiles, routeStart + 2, floorRow - 3, routeStart + 5, floorRow - 3, 'platform');
    fillRect(tiles, routeStart + 10, floorRow - 4, routeStart + 13, floorRow - 4, 'platform');
    tiles[floorRow - 1][routeStart + 18] = floorTile;
  }

  const bonusCoins: LevelDef['coins'] = [];
  for (let coin = 0; coin < 6; coin++) {
    const col = routeStart + 2 + coin * 3;
    const row = floorRow - 5 + ((pattern + coin) % 2);
    bonusCoins.push({ col, row, kind: coin === 2 || coin === 5 ? 'cherry' : 'coin' });
  }

  const groundEnemyKinds = level.enemies
    .map((enemy) => enemy.kind)
    .filter((kind) => kind !== 'boss' && kind !== 'swooper' && kind !== 'ghost' && kind !== 'crow' && kind !== 'facelessShadow');
  const extraEnemyKind = groundEnemyKinds.length > 0 ? groundEnemyKinds[seed % groundEnemyKinds.length] : 'hopper';
  const enemies: LevelDef['enemies'] = [
    ...level.enemies.map((enemy) => ({
      ...enemy,
      col: enemy.col >= insertionCol ? enemy.col + extraCols : enemy.col,
    })),
    { kind: extraEnemyKind, col: insertionCol + 10, row: floorRow - 1, patrolRange: 2.5 },
  ];

  return {
    ...level,
    cols: newCols,
    tiles,
    goal: { ...level.goal, col: level.goal.col + extraCols },
    bossArenaStartCol:
      level.bossArenaStartCol === undefined
        ? undefined
        : level.bossArenaStartCol + extraCols,
    tufts: level.tufts.map((tuft) => ({
      ...tuft,
      col: tuft.col >= insertionCol ? tuft.col + extraCols : tuft.col,
    })),
    rewards: level.rewards.map((reward) => ({
      ...reward,
      col: reward.col >= insertionCol ? reward.col + extraCols : reward.col,
    })),
    coins: [
      ...level.coins.map((coin) => ({
        ...coin,
        col: coin.col >= insertionCol ? coin.col + extraCols : coin.col,
      })),
      ...bonusCoins,
    ],
    pickups: level.pickups.map((pickup) => ({
      ...pickup,
      col: pickup.col >= insertionCol ? pickup.col + extraCols : pickup.col,
    })),
    enemies,
    movingPlatforms,
  };
}

export const LEVELS: LevelDef[] = RAW_LEVELS.map((lvl, idx) => {
  const world = Math.floor(idx / 5) + 1;
  const stage = (idx % 5) + 1;
  return {
    ...extendAndVaryLevel(lvl, idx),
    id: idx,
    code: `${world}-${stage}`,
  };
});
