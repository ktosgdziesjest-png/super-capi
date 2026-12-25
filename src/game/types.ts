export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type GameMode = '1p' | '2p';

export type CharacterSpecies = 'capybara' | 'frenchBulldog' | 'cat';

export type BossId = 'patchwork' | 'pharaoh' | 'pumpkin' | 'gargoyle' | 'vampire';

export type SkinId =
  | 'scarf'
  | 'dj'
  | 'bell'
  | 'sleepy'
  | 'yuzu'
  | 'sky'
  | 'bamboo'
  | 'cactus'
  | 'lava'
  | 'knight'
  | 'king'
  | 'papi'
  | 'leon'
  | 'kajtek';

export type CitrusType = 'lava' | 'pineapple' | 'jump' | 'shield';

export type TileType =
  | 'empty'
  | 'ground'
  | 'dirt'
  | 'brick'
  | 'crackedBrick'
  | 'crate'
  | 'citrusBlock'
  | 'usedBlock'
  | 'platform'
  | 'pow'
  | 'lava'
  | 'water'
  | 'spike'
  | 'stone'
  | 'sand'
  | 'castle';

export type TuftContent = 'turnip' | 'coin' | 'heart' | CitrusType;

export type EnemyKind =
  | 'burbaczek'
  | 'hopper'
  | 'spitter'
  | 'swooper'
  | 'lavaFrog'
  | 'ghost'
  | 'crow'
  | 'werewolf'
  | 'hauntedDoll'
  | 'facelessShadow'
  | 'boss';

export type LevelTheme =
  | 'meadow'
  | 'desert'
  | 'volcano'
  | 'fortress'
  | 'sky'
  | 'forest'
  | 'night';

export interface HighScoreEntry {
  id: string;
  name: string;
  score: number;
  coins: number;
  levelCode: string;
  mode: GameMode;
  skin: SkinId;
  outcome: 'victory' | 'defeat';
  date: string;
}

export interface SkinDef {
  id: SkinId;
  species: CharacterSpecies;
  name: string;
  tagline: string;
  fur: string;
  furDark: string;
  accent: string;
  accentSecondary: string;
  speedBonus: number;
  jumpBonus: number;
  perkLabel: string;
  unlockLevelIndex: number | null;
  unlockLabel: string;
}

export interface CitrusDef {
  id: CitrusType;
  name: string;
  shortLabel: string;
  effectLabel: string;
  color: string;
  highlight: string;
  leafColor: string;
  duration: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MovingPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  phase: number;
  vx: number;
  vy: number;
}

export interface GrassTuft {
  id: string;
  x: number;
  y: number;
  content: TuftContent;
  plucked: boolean;
  swayPhase: number;
}

export interface PickupItem {
  id: number;
  kind: 'coin' | 'cherry' | 'heart' | 'turnip' | 'bird' | CitrusType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  bobPhase: number;
  grounded: boolean;
  ttl: number;
  roll?: boolean;
  rollStopY?: number;
}

export interface Projectile {
  id: number;
  kind: 'pineapple' | 'turnip' | 'seed' | 'coconut' | 'fireball' | 'bandage' | 'lightning' | 'bird';
  ownerId: number | 'enemy';
  targetId?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  spin: number;
  bounces: number;
  ttl: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  bossId?: BossId;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  grounded: boolean;
  homeX: number;
  homeY: number;
  patrolRange: number;
  state: 'patrol' | 'windup' | 'attack' | 'stunned' | 'ko';
  timer: number;
  hitFlash: number;
  walkDist: number;
  carriedBy: number | null;
}

export interface Player {
  id: 1 | 2;
  skin: SkinId;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  grounded: boolean;
  inLava: boolean;
  inWater: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  lavaStrokeTimer: number;
  actionBufferTimer: number;
  doubleJumpUsed: boolean;
  invulnTimer: number;
  hitFlash: number;
  walkDist: number;
  scaleX: number;
  scaleY: number;
  idleTimer: number;
  activePower: CitrusType | null;
  powerTimer: number;
  powerMaxDuration: number;
  powerFlashTimer: number;
  powerFlashColor: string | null;
  shieldActive: boolean;
  shootCooldown: number;
  pluckTimer: number;
  carrying: { kind: 'turnip' | 'enemy'; enemyId?: number } | null;
  bubble: boolean;
  bubbleTimer: number;
  coins: number;
  cherries: number;
  score: number;
  combo: number;
  comboTimer: number;
  reachedGoal: boolean;
  alive: boolean;
}

export interface BlockReward {
  col: number;
  row: number;
  content: 'coin' | 'heart' | CitrusType;
  used: boolean;
  bumpOffset: number;
}

export interface LevelDef {
  id: number;
  code: string;
  name: string;
  theme: LevelTheme;
  description: string;
  cols: number;
  rows: number;
  tiles: TileType[][];
  spawnP1: { col: number; row: number };
  spawnP2: { col: number; row: number };
  goal: { col: number; row: number };
  tufts: Array<{ col: number; row: number; content: TuftContent }>;
  rewards: Array<{ col: number; row: number; content: 'coin' | 'heart' | CitrusType }>;
  coins: Array<{ col: number; row: number; kind?: 'coin' | 'cherry' }>;
  pickups: Array<{ col: number; row: number; kind: CitrusType | 'heart' }>;
  enemies: Array<{
    kind: EnemyKind;
    bossId?: BossId;
    col: number;
    row: number;
    patrolRange?: number;
  }>;
  movingPlatforms: Array<{
    col: number;
    row: number;
    endCol: number;
    endRow: number;
    widthTiles: number;
    speed: number;
  }>;
  hasBoss: boolean;
  bossId?: BossId;
  bossArenaStartCol?: number;
}

export interface PlayerHudSnapshot {
  id: 1 | 2;
  skin: SkinId;
  hp: number;
  maxHp: number;
  activePower: CitrusType | null;
  powerTimer: number;
  powerMaxDuration: number;
  shieldActive: boolean;
  carrying: boolean;
  coins: number;
  score: number;
  bubble: boolean;
  alive: boolean;
  combo: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  levelIndex: number;
  levelCode: string;
  levelName: string;
  theme: LevelTheme;
  elapsed: number;
  totalScore: number;
  totalCoins: number;
  totalCherries: number;
  bestScore: number;
  progressPct: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  damageTaken: number;
  players: PlayerHudSnapshot[];
  muted: boolean;
  musicEnabled: boolean;
  highestUnlocked: number;
  unlockedSkins: SkinId[];
  newlyUnlockedSkin: SkinId | null;
  toastText: string;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'star' | 'leaf' | 'ring' | 'note' | 'puff';
}
