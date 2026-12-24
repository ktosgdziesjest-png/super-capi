import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCitrusPower,
  applyDamageToPlayer,
  calculateProgressPct,
  calculateScoreGain,
  canShootPineapples,
  canSwimInLava,
  checkAllPlayersDown,
  clampDt,
  isSolidTile,
  rectsOverlap,
  stepLavaVelocity,
} from './rules';

test('rectsOverlap detects collisions and separated bounds accurately', () => {
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }), false);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 5, h: 5 }), false);
});

test('solid tile classification matches gameplay rules', () => {
  assert.equal(isSolidTile('ground'), true);
  assert.equal(isSolidTile('brick'), true);
  assert.equal(isSolidTile('citrusBlock'), true);
  assert.equal(isSolidTile('lava'), false);
  assert.equal(isSolidTile('platform'), false);
  assert.equal(isSolidTile('empty'), false);
});

test('citrus power-ups grant unique abilities and shield stacks independently', () => {
  const player = {
    activePower: null as null | 'lava' | 'pineapple' | 'jump' | 'shield',
    powerTimer: 0,
    powerMaxDuration: 0,
    shieldActive: false,
  };
  applyCitrusPower(player, 'lava');
  assert.equal(canSwimInLava(player), true);
  assert.equal(canShootPineapples(player), false);
  assert.ok(player.powerTimer > 0);

  applyCitrusPower(player, 'shield');
  assert.equal(player.shieldActive, true);
  assert.equal(canSwimInLava(player), true);

  applyCitrusPower(player, 'pineapple');
  assert.equal(canShootPineapples(player), true);
  assert.equal(canSwimInLava(player), false);
  assert.equal(player.shieldActive, true);
});

test('lava swimming moves player smoothly in all directions including upward dive recovery', () => {
  const up = stepLavaVelocity(0, 100, 1, -1, 0.016);
  assert.ok(up.vx > 0);
  assert.ok(up.vy < 100);

  const down = stepLavaVelocity(0, 0, -1, 1, 0.05);
  assert.ok(down.vx < 0);
  assert.ok(down.vy > 0);
});

test('damage respects shield, invulnerability, and co-op rescue bubble', () => {
  const coopPlayer = {
    hp: 1,
    invulnTimer: 0,
    shieldActive: true,
    activePower: 'shield' as const,
    powerTimer: 20,
    bubble: false,
    alive: true,
  };
  const firstHit = applyDamageToPlayer(coopPlayer, 1, true);
  assert.equal(firstHit.shieldBroken, true);
  assert.equal(firstHit.damaged, false);
  assert.equal(coopPlayer.hp, 1);

  const blocked = applyDamageToPlayer(coopPlayer, 1, true);
  assert.equal(blocked.damaged, false);

  coopPlayer.invulnTimer = 0;
  const secondHit = applyDamageToPlayer(coopPlayer, 1, true);
  assert.equal(secondHit.bubbled, true);
  assert.equal(coopPlayer.bubble, true);
  assert.equal(checkAllPlayersDown([coopPlayer]), true);
  assert.equal(checkAllPlayersDown([coopPlayer, { alive: true, bubble: false }]), false);
});

import {
  insertHighScore,
  isHighScoreCandidate,
  MAX_HIGH_SCORES,
  sortAndTrimHighScores,
} from './highscores';

test('score combo, progress percentage, and dt clamp behave safely', () => {
  assert.equal(calculateScoreGain(100, 1), 100);
  assert.equal(calculateScoreGain(100, 3), 300);
  assert.equal(calculateScoreGain(100, 99), 800);
  assert.equal(calculateProgressPct(550, 50, 1050), 50);
  assert.equal(calculateProgressPct(2000, 50, 1050), 100);
  assert.equal(calculateProgressPct(0, 50, 1050), 0);
  assert.equal(clampDt(0.5), 0.05);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(Number.NaN), 0);
});

test('high score board sorts descending, trims to top 10, and sanitizes empty names', () => {
  const base = Array.from({ length: 10 }, (_, i) => ({
    id: `t-${i}`,
    name: `P${i}`,
    score: (i + 1) * 100,
    coins: i,
    levelCode: '1-1',
    mode: '1p' as const,
    skin: 'scarf' as const,
    outcome: 'victory' as const,
    date: '2026-12-24',
  }));
  const sorted = sortAndTrimHighScores(base);
  assert.equal(sorted[0].score, 1000);
  assert.equal(sorted.length, MAX_HIGH_SCORES);
  assert.equal(isHighScoreCandidate(sorted, 50), false);
  assert.equal(isHighScoreCandidate(sorted, 500), true);

  const inserted = insertHighScore(sorted, {
    name: '   ',
    score: 5000,
    coins: 20,
    levelCode: '2-6',
    mode: '2p',
    skin: 'yuzu',
    outcome: 'victory',
  });
  assert.equal(inserted.length, MAX_HIGH_SCORES);
  assert.equal(inserted[0].score, 5000);
  assert.equal(inserted[0].name, 'Kapibara');
});

import { getSkinUnlockedByLevel, unlockSkinForLevel } from './rules';

test('beating each level unlocks a new skin without duplicates', () => {
  assert.equal(getSkinUnlockedByLevel(0), 'dj');
  assert.equal(getSkinUnlockedByLevel(9), 'king');

  const first = unlockSkinForLevel(['scarf'], 0);
  assert.equal(first.newlyUnlocked, 'dj');
  assert.deepEqual(first.unlockedSkins, ['scarf', 'dj']);

  const repeat = unlockSkinForLevel(first.unlockedSkins, 0);
  assert.equal(repeat.newlyUnlocked, null);
  assert.deepEqual(repeat.unlockedSkins, ['scarf', 'dj']);

  const ensured = unlockSkinForLevel([], 5);
  assert.equal(ensured.newlyUnlocked, 'bamboo');
  assert.equal(ensured.unlockedSkins.includes('scarf'), true);
});
