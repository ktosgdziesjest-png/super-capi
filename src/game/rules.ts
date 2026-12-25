import { CITRUS_DEFS, LAVA_DRAG, LAVA_GRAVITY, LAVA_SWIM_SPEED, SKIN_LIST } from './constants';
import { CitrusType, Player, Rect, SkinId, TileType } from './types';

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function isSolidTile(tile: TileType): boolean {
  return (
    tile === 'ground' ||
    tile === 'dirt' ||
    tile === 'brick' ||
    tile === 'crackedBrick' ||
    tile === 'crate' ||
    tile === 'citrusBlock' ||
    tile === 'usedBlock' ||
    tile === 'pow' ||
    tile === 'stone' ||
    tile === 'sand' ||
    tile === 'castle'
  );
}

export function isOneWayTile(tile: TileType): boolean {
  return tile === 'platform';
}

export function isHazardTile(tile: TileType): boolean {
  return tile === 'spike';
}

export function calculateScoreGain(basePoints: number, combo: number): number {
  const safeCombo = Math.max(1, Math.min(8, Math.floor(combo)));
  return Math.round(basePoints * safeCombo);
}

export function canSwimInLava(player: Pick<Player, 'activePower'>): boolean {
  return player.activePower === 'lava';
}

export function canShootPineapples(player: Pick<Player, 'activePower'>): boolean {
  return player.activePower === 'pineapple';
}

export function hasJumpBoost(player: Pick<Player, 'activePower'>): boolean {
  return player.activePower === 'jump';
}

export function applyCitrusPower(
  player: Pick<Player, 'activePower' | 'powerTimer' | 'powerMaxDuration' | 'shieldActive'>,
  citrus: CitrusType
): void {
  const def = CITRUS_DEFS[citrus];
  if (citrus === 'shield') {
    player.shieldActive = true;
    if (!player.activePower) {
      player.activePower = 'shield';
      player.powerTimer = def.duration;
      player.powerMaxDuration = def.duration;
    }
    return;
  }
  player.activePower = citrus;
  player.powerTimer = def.duration;
  player.powerMaxDuration = def.duration;
}

export function stepLavaVelocity(
  vx: number,
  vy: number,
  inputX: number,
  inputY: number,
  dt: number
): { vx: number; vy: number } {
  const targetVx = inputX * LAVA_SWIM_SPEED;
  const targetVy = inputY < 0 ? -LAVA_SWIM_SPEED * 1.4 : inputY > 0 ? LAVA_SWIM_SPEED : 26;
  const blend = Math.min(1, LAVA_DRAG * dt);
  const nextVx = vx + (targetVx - vx) * blend;
  const nextVy = vy + (targetVy - vy) * blend + LAVA_GRAVITY * dt * (inputY < 0 ? 0.15 : 0.45);
  return {
    vx: Math.max(-LAVA_SWIM_SPEED * 1.15, Math.min(LAVA_SWIM_SPEED * 1.15, nextVx)),
    vy: Math.max(-LAVA_SWIM_SPEED * 1.6, Math.min(LAVA_SWIM_SPEED * 0.95, nextVy)),
  };
}

export function applyDamageToPlayer(
  player: Pick<Player, 'hp' | 'invulnTimer' | 'shieldActive' | 'activePower' | 'powerTimer' | 'bubble' | 'alive'>,
  amount: number,
  isCoop: boolean
): { damaged: boolean; shieldBroken: boolean; bubbled: boolean; defeated: boolean } {
  if (player.invulnTimer > 0 || player.bubble || !player.alive) {
    return { damaged: false, shieldBroken: false, bubbled: false, defeated: false };
  }
  if (player.shieldActive) {
    player.shieldActive = false;
    if (player.activePower === 'shield') {
      player.activePower = null;
      player.powerTimer = 0;
    }
    player.invulnTimer = 1.2;
    return { damaged: false, shieldBroken: true, bubbled: false, defeated: false };
  }
  player.hp = Math.max(0, player.hp - Math.max(1, Math.round(amount)));
  player.invulnTimer = 1.45;

  if (player.hp <= 0) {
    if (isCoop) {
      player.bubble = true;
      player.alive = true;
      return { damaged: true, shieldBroken: false, bubbled: true, defeated: false };
    }
    player.alive = false;
    return { damaged: true, shieldBroken: false, bubbled: false, defeated: true };
  }
  return { damaged: true, shieldBroken: false, bubbled: false, defeated: false };
}

export function checkAllPlayersDown(players: Array<Pick<Player, 'alive' | 'bubble'>>): boolean {
  if (players.length === 0) return true;
  return players.every((p) => !p.alive || p.bubble);
}

export function calculateProgressPct(maxReachedX: number, startX: number, goalX: number): number {
  const span = Math.max(1, goalX - startX);
  return Math.max(0, Math.min(100, Math.round(((maxReachedX - startX) / span) * 100)));
}

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt < 0) return 0;
  return Math.min(0.05, rawDt);
}

export function getSkinUnlockedByLevel(levelIndex: number): SkinId | null {
  const match = SKIN_LIST.find((s) => s.unlockLevelIndex === levelIndex);
  return match ? match.id : null;
}

export function unlockSkinForLevel(
  currentUnlocked: SkinId[],
  levelIndex: number
): { unlockedSkins: SkinId[]; newlyUnlocked: SkinId | null } {
  const ensured = currentUnlocked.includes('scarf')
    ? [...currentUnlocked]
    : (['scarf', ...currentUnlocked] as SkinId[]);
  const reward = getSkinUnlockedByLevel(levelIndex);
  if (!reward || ensured.includes(reward)) {
    return { unlockedSkins: ensured, newlyUnlocked: null };
  }
  return { unlockedSkins: [...ensured, reward], newlyUnlocked: reward };
}
