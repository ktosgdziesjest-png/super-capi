import { CITRUS_DEFS, PALETTE, POWER_FLASH_DURATION, SKINS, TILE_SIZE } from './constants';
import {
  BlockReward,
  CitrusType,
  Enemy,
  FloatingText,
  GrassTuft,
  LevelDef,
  MovingPlatform,
  Particle,
  PickupItem,
  Player,
  Projectile,
  SkinId,
} from './types';

export interface RenderState {
  level: LevelDef;
  players: Player[];
  enemies: Enemy[];
  tufts: GrassTuft[];
  pickups: PickupItem[];
  projectiles: Projectile[];
  platforms: MovingPlatform[];
  rewards: Map<string, BlockReward>;
  particles: Particle[];
  floatingTexts: FloatingText[];
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  mode: '1p' | '2p';
  isTitle: boolean;
}

const INK = PALETTE.ink;

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
) {
  const { level, time, camX, camY, shakeX, shakeY } = state;

  // 1. Sky backdrop matching theme
  drawBackground(ctx, width, height, level.theme, camX, time);

  ctx.save();
  ctx.translate(Math.round(-camX + shakeX), Math.round(-camY + shakeY));

  const startCol = Math.max(0, Math.floor((camX - 64) / TILE_SIZE));
  const endCol = Math.min(level.cols - 1, Math.ceil((camX + width + 64) / TILE_SIZE));
  const startRow = Math.max(0, Math.floor((camY - 64) / TILE_SIZE));
  const endRow = Math.min(level.rows - 1, Math.ceil((camY + height + 64) / TILE_SIZE));

  // 2. Exit archway (SMB2 style rounded door)
  const goalX = level.goal.col * TILE_SIZE;
  if (goalX > camX - 140 && goalX < camX + width + 140) {
    drawGoalArch(ctx, level, time);
  }

  // 3. Static tiles (solid & platform)
  for (let r = startRow; r <= endRow; r++) {
    const rowTiles = level.tiles[r];
    const aboveRow = level.tiles[r - 1];
    for (let c = startCol; c <= endCol; c++) {
      const tile = rowTiles[c];
      if (tile === 'empty' || tile === 'lava' || tile === 'water') continue;
      let bump = 0;
      if (tile === 'citrusBlock' || tile === 'usedBlock') {
        const reward = state.rewards.get(`${c},${r}`);
        if (reward) bump = reward.bumpOffset;
      }
      drawTile(ctx, tile, c * TILE_SIZE, r * TILE_SIZE - bump, aboveRow?.[c], time, c, r);
    }
  }

  // 4. Moving platforms
  for (const plat of state.platforms) {
    if (plat.x + plat.w < camX - 60 || plat.x > camX + width + 60) continue;
    drawMovingPlatform(ctx, plat);
  }

  // 5. Grass tufts (SMB2 pluckable spots!)
  for (const tuft of state.tufts) {
    if (tuft.plucked) continue;
    if (tuft.x < camX - 60 || tuft.x > camX + width + 60) continue;
    drawGrassTuft(ctx, tuft, time);
  }

  // 6. Pickups (coins, cherries, hearts, citrus fruits)
  for (const item of state.pickups) {
    if (item.x < camX - 60 || item.x > camX + width + 60) continue;
    drawPickup(ctx, item, time);
  }

  // 7. Enemies
  for (const enemy of state.enemies) {
    if (enemy.x + enemy.w < camX - 80 || enemy.x > camX + width + 80) continue;
    drawEnemy(ctx, enemy, time);
  }

  // 8. Players (Capybaras!)
  for (const player of state.players) {
    if (!player.alive) continue;
    drawCapybaraPlayer(ctx, player, time, state.mode === '2p', state.isTitle);
  }

  // 9. Projectiles (pineapples, turnips, seeds, coconuts)
  for (const proj of state.projectiles) {
    if (proj.x < camX - 60 || proj.x > camX + width + 60) continue;
    drawProjectile(ctx, proj);
  }

  // 10. Lava & water layers (drawn over lower legs for awesome swimming immersion!)
  let hasVisibleLava = false;
  for (let r = startRow; r <= endRow; r++) {
    const rowTiles = level.tiles[r];
    const aboveRow = level.tiles[r - 1];
    for (let c = startCol; c <= endCol; c++) {
      const tile = rowTiles[c];
      if (tile !== 'lava' && tile !== 'water') continue;
      if (tile === 'lava') hasVisibleLava = true;
      const isTop = aboveRow?.[c] !== tile;
      drawLiquidTile(ctx, tile, c * TILE_SIZE, r * TILE_SIZE, isTop, time, c, r, level.rows);
    }
  }

  // Re-draw sunken coins slightly gleaming through lava so players spot swimming treasures!
  if (hasVisibleLava) {
    for (const item of state.pickups) {
      if (item.kind !== 'coin') continue;
      if (item.x < camX - 60 || item.x > camX + width + 60) continue;
      const tc = Math.floor((item.x + item.w / 2) / TILE_SIZE);
      const tr = Math.floor((item.y + item.h / 2) / TILE_SIZE);
      if (level.tiles[tr]?.[tc] === 'lava') {
        ctx.save();
        ctx.globalAlpha = 0.85;
        drawPickup(ctx, item, time);
        ctx.restore();
      }
    }
  }

  // Extend bottom terrain skirt cleanly below last tile row so no awkward flat gap ever shows
  const worldBottomY = level.rows * TILE_SIZE;
  if (worldBottomY < camY + height) {
    const skirtH = camY + height - worldBottomY + 8;
    ctx.fillStyle =
      level.theme === 'meadow'
        ? PALETTE.dirtDark
        : level.theme === 'desert'
        ? '#B3763B'
        : level.theme === 'volcano'
        ? '#B82B14'
        : level.theme === 'night'
        ? '#1E182B'
        : '#4A383E';
    ctx.fillRect(camX - 64, worldBottomY, width + 128, skirtH);
  }
  // Extend left border stone wall cleanly to top of screen when camY < 0
  if (camY < 0 && camX < TILE_SIZE * 2) {
    ctx.fillStyle =
      level.theme === 'fortress' ? '#6D5D66' : level.theme === 'night' ? '#4B4563' : '#7E7268';
    ctx.fillRect(0, camY - 12, TILE_SIZE, -camY + 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(0, camY - 12, TILE_SIZE, -camY + 14);
  }

  // 11. Pooled particles
  drawParticles(ctx, state.particles);

  // 12. Floating score / ability text
  drawFloatingTexts(ctx, state.floatingTexts);

  ctx.restore();
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: LevelDef['theme'],
  camX: number,
  time: number
) {
  // Retro stepped sky bands keep the game's bright, blocky look.
  const bands =
    theme === 'meadow'
      ? ['#4A84F7', '#5C94FC', '#74A9FF', '#92C1FF', '#B7DAFF']
      : theme === 'sky'
      ? ['#3A75EC', '#518CF9', '#6CA6FF', '#8EC0FF', '#C4E4FF']
      : theme === 'forest'
      ? ['#3F8CD6', '#56A4E6', '#72B9F0', '#96CEF7', '#C3E6FF']
      : theme === 'desert'
      ? ['#4E8DF7', '#6CA6FF', '#93C4FF', '#C8DFEB', '#F9DFAA']
      : theme === 'volcano'
      ? ['#2D1C26', '#452424', '#692C21', '#953A1E', '#C44E20']
      : theme === 'night'
      ? ['#0B1026', '#141B3D', '#1E2754', '#28336B', '#344182']
      : ['#241C35', '#362747', '#4D3254', '#6B3E54', '#8F4D4A'];

  const bandH = Math.ceil(h / bands.length);
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, i * bandH, w, bandH + 1);
  }

  // Twinkling retro pixel stars in night sky
  if (theme === 'night') {
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 173 + 41) % w + w) % w;
      const sy = ((i * 89 + 19) % Math.max(80, Math.floor(h * 0.56)));
      const twinkle = 0.45 + Math.sin(time * (2.5 + (i % 4) * 0.7) + i * 1.9) * 0.45;
      ctx.fillStyle = i % 3 === 0 ? '#FFEFA8' : '#E8F2FF';
      ctx.globalAlpha = twinkle;
      const sz = i % 4 === 0 ? 4 : 3;
      ctx.fillRect(sx, sy, sz, sz);
    }
    ctx.globalAlpha = 1;
  } else {
    // Subtle retro pixel sky dither strip between top bands
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let x = 0; x < w; x += 24) {
      ctx.fillRect(x, bandH - 4, 12, 4);
      ctx.fillRect(x + 12, bandH * 2 - 4, 12, 4);
    }
  }

  // Retro blocky-warm sun / full moon glow
  ctx.save();
  const sunX = w * 0.84 - (camX * 0.02) % 100;
  const sunY = h * 0.19;
  const moonR = theme === 'volcano' ? 42 : theme === 'night' ? 46 : 48;
  if (theme === 'night') {
    ctx.fillStyle = 'rgba(220, 232, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, moonR + 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle =
    theme === 'meadow' || theme === 'sky' || theme === 'forest'
      ? '#FFE76B'
      : theme === 'desert'
      ? '#FFD95A'
      : theme === 'volcano'
      ? '#FF964A'
      : theme === 'night'
      ? '#F2F5DE'
      : '#FFE0A3';
  ctx.beginPath();
  ctx.arc(sunX, sunY, moonR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (theme === 'night') {
    ctx.fillStyle = 'rgba(155, 168, 198, 0.45)';
    ctx.beginPath();
    ctx.arc(sunX - 14, sunY - 10, 7, 0, Math.PI * 2);
    ctx.arc(sunX + 12, sunY + 8, 9, 0, Math.PI * 2);
    ctx.arc(sunX - 4, sunY + 18, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Classic retro puffy flat-bottom clouds
  const cloudColor =
    theme === 'volcano' || theme === 'fortress'
      ? 'rgba(255, 218, 190, 0.24)'
      : theme === 'night'
      ? 'rgba(164, 182, 232, 0.22)'
      : '#FFFFFF';
  const cloudShadow =
    theme === 'volcano' || theme === 'fortress'
      ? 'rgba(255, 190, 160, 0.12)'
      : theme === 'night'
      ? 'rgba(40, 52, 98, 0.35)'
      : '#DCEBFF';
  const cloudStroke =
    theme === 'volcano' || theme === 'fortress' || theme === 'night'
      ? 'rgba(20, 18, 34, 0.48)'
      : INK;
  for (let i = 0; i < 6; i++) {
    const cx =
      (((i * 290 - camX * 0.1 + time * (5 + (i % 3) * 2)) % (w + 260)) + (w + 260)) % (w + 260) -
      130;
    const cy = 78 + (i % 3) * 52;
    const sc = 0.82 + (i % 2) * 0.24;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.fillStyle = cloudColor;
    ctx.strokeStyle = cloudStroke;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, 14);
    ctx.bezierCurveTo(-48, 14, -50, -6, -30, -8);
    ctx.bezierCurveTo(-24, -26, 6, -30, 16, -12);
    ctx.bezierCurveTo(36, -16, 48, 0, 38, 14);
    ctx.closePath();
    ctx.fill();
    // Subtle retro bottom shadow lip on cloud
    ctx.fillStyle = cloudShadow;
    ctx.fillRect(-32, 8, 64, 5);
    ctx.stroke();
    ctx.restore();
  }

  // Ambient floating warm embers in volcano/fortress or spooky wisps in night themes
  if (theme === 'volcano' || theme === 'fortress' || theme === 'night') {
    ctx.save();
    const isNight = theme === 'night';
    for (let i = 0; i < 14; i++) {
      const ex = (i * 137 + time * (isNight ? 14 : 18) + Math.sin(time + i) * 25) % w;
      const ey = h - (((time * ((isNight ? 18 : 28) + (i % 4) * 9) + i * 73) % (h * 0.75)) + 60);
      ctx.fillStyle = isNight
        ? i % 2 === 0
          ? '#9EEAF9'
          : '#FFE87A'
        : i % 2 === 0
        ? '#FFD15C'
        : '#FF7B2E';
      ctx.globalAlpha = 0.4 + Math.sin(time * 4 + i) * 0.25;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Parallax hills / dunes / volcanoes lifted clearly above the ground line
  const hillBase = h * 0.69;
  const farColor =
    theme === 'meadow' || theme === 'sky'
      ? '#6DC468'
      : theme === 'forest'
      ? '#499F57'
      : theme === 'desert'
      ? '#E5AF72'
      : theme === 'volcano'
      ? '#4A241A'
      : theme === 'night'
      ? '#1B2344'
      : '#422C31';
  const nearColor =
    theme === 'meadow' || theme === 'sky'
      ? '#4EA64B'
      : theme === 'forest'
      ? '#347A42'
      : theme === 'desert'
      ? '#D69656'
      : theme === 'volcano'
      ? '#63291A'
      : theme === 'night'
      ? '#121830'
      : '#563638';

  ctx.fillStyle = farColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = -48; x <= w + 96; x += 48) {
    const wx = x + camX * 0.14;
    const wave =
      theme === 'volcano'
        ? Math.abs(Math.sin(wx * 0.0042)) * 115 + Math.cos(wx * 0.011) * 18
        : Math.sin(wx * 0.0048) * 58 + Math.cos(wx * 0.009) * 24;
    ctx.lineTo(x, hillBase - 75 - wave);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Near rolling hills
  ctx.fillStyle = nearColor;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = -48; x <= w + 96; x += 48) {
    const wx = x + camX * 0.26;
    const y = hillBase - 18 - Math.sin(wx * 0.0075 + 1.2) * 32;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: string,
  x: number,
  y: number,
  above: string | undefined,
  time: number,
  col: number,
  row: number
) {
  const s = TILE_SIZE;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (tile === 'ground') {
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(x, y, s, s);
    // Retro blocky dirt pebbles
    ctx.fillStyle = PALETTE.dirtDark;
    ctx.fillRect(x + 6, y + 26, 8, 6);
    ctx.fillRect(x + 28, y + 34, 10, 6);
    // Cute retro grass cap with crisp pixel highlight lip
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(x, y, s + 0.5, 18);
    ctx.fillStyle = '#9CE077';
    ctx.fillRect(x, y + 2, s, 5);
    ctx.fillStyle = '#4E823C';
    ctx.fillRect(x, y + 14, s, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y + 1);
    ctx.lineTo(x + s, y + 1);
    ctx.moveTo(x, y + 18);
    ctx.lineTo(x + s, y + 18);
    ctx.stroke();
    return;
  }

  if (tile === 'dirt') {
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = PALETTE.dirtDark;
    if ((col + row) % 2 === 0) {
      ctx.fillRect(x + 8, y + 10, 12, 6);
      ctx.fillRect(x + 28, y + 28, 10, 6);
      ctx.fillStyle = '#B58052';
      ctx.fillRect(x + 8, y + 8, 8, 3);
    } else {
      ctx.fillRect(x + 20, y + 14, 14, 6);
      ctx.fillRect(x + 6, y + 32, 8, 6);
    }
    return;
  }

  if (tile === 'sand') {
    ctx.fillStyle = above === 'sand' ? '#D69A59' : '#EDC27D';
    ctx.fillRect(x, y, s, s);
    if (above !== 'sand') {
      ctx.fillStyle = '#F9DEAA';
      ctx.fillRect(x, y + 2, s, 7);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, y + 1);
      ctx.lineTo(x + s, y + 1);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#BA7D40';
      ctx.fillRect(x + 10, y + 18, 10, 5);
      ctx.fillRect(x + 28, y + 32, 8, 5);
    }
    return;
  }

  if (tile === 'stone' || tile === 'castle') {
    const base = tile === 'castle' ? '#6D5D66' : '#7E7268';
    const hi = tile === 'castle' ? '#9B8993' : '#A99C90';
    const lo = tile === 'castle' ? '#4F4249' : '#5E544C';
    ctx.fillStyle = base;
    ctx.fillRect(x, y, s, s);
    // Retro bevel brick faces
    ctx.fillStyle = hi;
    ctx.fillRect(x + 3, y + 3, s * 0.44, 4);
    ctx.fillRect(x + s * 0.5, y + s * 0.52, s * 0.44, 4);
    ctx.fillStyle = lo;
    ctx.fillRect(x + 3, y + s * 0.44, s * 0.44, 4);
    ctx.fillRect(x + s * 0.5, y + s - 6, s * 0.44, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
    return;
  }

  if (tile === 'brick' || tile === 'crackedBrick') {
    roundRectPath(ctx, x + 1, y + 1, s - 2, s - 2, 3);
    ctx.fillStyle = '#CF744A';
    ctx.fill();
    // Retro top highlight & bottom shade
    ctx.fillStyle = '#EC9C72';
    ctx.fillRect(x + 3, y + 3, s - 6, 4);
    ctx.fillStyle = '#9D4D2B';
    ctx.fillRect(x + 3, y + s - 6, s - 6, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 2, y + s / 2);
    ctx.lineTo(x + s - 2, y + s / 2);
    ctx.moveTo(x + s / 2, y + 2);
    ctx.lineTo(x + s / 2, y + s / 2);
    ctx.moveTo(x + s / 4, y + s / 2);
    ctx.lineTo(x + s / 4, y + s - 2);
    ctx.moveTo(x + (s * 3) / 4, y + s / 2);
    ctx.lineTo(x + (s * 3) / 4, y + s - 2);
    ctx.stroke();
    if (tile === 'crackedBrick') {
      ctx.strokeStyle = '#5B2E22';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x + 27, y + 4);
      ctx.lineTo(x + 21, y + 14);
      ctx.lineTo(x + 26, y + 21);
      ctx.lineTo(x + 18, y + 31);
      ctx.moveTo(x + 21, y + 14);
      ctx.lineTo(x + 13, y + 17);
      ctx.stroke();
    }
    return;
  }

  if (tile === 'crate') {
    roundRectPath(ctx, x + 2, y + 2, s - 4, s - 4, 4);
    ctx.fillStyle = '#E0A96D';
    ctx.fill();
    ctx.fillStyle = '#F5CF9A';
    ctx.fillRect(x + 4, y + 4, s - 8, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8);
    ctx.lineTo(x + s - 8, y + s - 8);
    ctx.moveTo(x + s - 8, y + 8);
    ctx.lineTo(x + 8, y + s - 8);
    ctx.stroke();
    return;
  }

  if (tile === 'citrusBlock') {
    const pulse = Math.sin(time * 5 + col) * 0.5 + 0.5;
    const bob = Math.sin(time * 3.8 + col * 1.4) * 1.1;

    // Subtle dark wood back rim / crate interior behind the peeking fruits
    roundRectPath(ctx, x + 2, y + 6, s - 4, s - 7, 3);
    ctx.fillStyle = '#5A2E14';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Back-left wooden side post tip peeking behind fruits
    ctx.fillStyle = '#B87630';
    ctx.fillRect(x + 3, y + 4, 6, 12);
    ctx.fillRect(x + s - 9, y + 4, 6, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 4, 6, 12);
    ctx.strokeRect(x + s - 9, y + 4, 6, 12);

    // Peeking red apple (left)
    const appleX = x + 14;
    const appleY = y + 7 + bob * 0.7;
    ctx.fillStyle = '#4FA642';
    ctx.beginPath();
    ctx.ellipse(appleX - 5, appleY - 7, 4.5, 2.5, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#E54B43';
    ctx.beginPath();
    ctx.arc(appleX, appleY, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#FFABA6';
    ctx.beginPath();
    ctx.arc(appleX - 2.6, appleY - 2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Peeking yellow lemon / pineapple (right)
    const lemonX = x + s - 14;
    const lemonY = y + 6.5 - bob * 0.6;
    ctx.fillStyle = '#4EA844';
    ctx.beginPath();
    ctx.moveTo(lemonX - 4, lemonY - 6);
    ctx.lineTo(lemonX - 6, lemonY - 12);
    ctx.lineTo(lemonX - 1, lemonY - 8.5);
    ctx.lineTo(lemonX + 1, lemonY - 13);
    ctx.lineTo(lemonX + 3, lemonY - 8.5);
    ctx.lineTo(lemonX + 7, lemonY - 11.5);
    ctx.lineTo(lemonX + 4.5, lemonY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.ellipse(lemonX, lemonY, 8.4, 7.6, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#C99316';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lemonX - 4.5, lemonY - 2);
    ctx.lineTo(lemonX + 4.5, lemonY + 3.5);
    ctx.moveTo(lemonX - 5, lemonY + 2.5);
    ctx.lineTo(lemonX + 3, lemonY - 3);
    ctx.stroke();

    // Peeking plump orange tangerine (center front)
    const orangeX = x + s / 2;
    const orangeY = y + 5.5 + bob;
    ctx.fillStyle = '#62BC4E';
    ctx.beginPath();
    ctx.ellipse(orangeX + 5.5, orangeY - 7.5, 5, 2.6, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#F78C23';
    ctx.beginPath();
    ctx.arc(orangeX, orangeY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.fillStyle = '#FFD096';
    ctx.beginPath();
    ctx.arc(orangeX - 3, orangeY - 2.8, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Front wooden crate body (recessed slats frame)
    const crateTop = y + 12;
    const crateH = s - 13;
    roundRectPath(ctx, x + 2, crateTop, s - 4, crateH, 3);
    ctx.fillStyle = '#5A2E14';
    ctx.fill();

    // Left & right vertical corner posts behind horizontal slats
    ctx.fillStyle = '#B87630';
    ctx.fillRect(x + 3, crateTop + 1, 7, crateH - 2);
    ctx.fillRect(x + s - 10, crateTop + 1, 7, crateH - 2);

    // Three horizontal wooden slats with warm highlights and dark gaps
    const slatColors = ['#EAB66A', '#DD9A4C', '#CC8538'];
    const slatH = 9.5;
    const slatGap = 2.5;
    for (let i = 0; i < 3; i++) {
      const sy = crateTop + 1 + i * (slatH + slatGap);
      ctx.fillStyle = slatColors[i];
      ctx.fillRect(x + 2.5, sy, s - 5, slatH);
      // Top bevel highlight
      ctx.fillStyle = '#FBE1AD';
      ctx.fillRect(x + 3.5, sy + 1, s - 7, 2);
      // Bottom wood shadow
      ctx.fillStyle = '#9D6022';
      ctx.fillRect(x + 3.5, sy + slatH - 2, s - 7, 1.8);
      // Slat outline
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.strokeRect(x + 2.5, sy, s - 5, slatH);
      // Corner nails
      ctx.fillStyle = INK;
      ctx.fillRect(x + 6, sy + 3.5, 2.4, 2.4);
      ctx.fillRect(x + s - 8.4, sy + 3.5, 2.4, 2.4);
    }

    // Outer chunky crate border
    roundRectPath(ctx, x + 2, crateTop, s - 4, crateH, 3);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Subtle pulsing sparkle gleam on the fruit so power-up crates pop visually
    if (pulse > 0.62) {
      const sx = x + s / 2 + 8;
      const sy = y - 1 + bob * 0.5;
      ctx.fillStyle = '#FFFCE0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4.5);
      ctx.lineTo(sx + 1.4, sy - 1.4);
      ctx.lineTo(sx + 4.5, sy);
      ctx.lineTo(sx + 1.4, sy + 1.4);
      ctx.lineTo(sx, sy + 4.5);
      ctx.lineTo(sx - 1.4, sy + 1.4);
      ctx.lineTo(sx - 4.5, sy);
      ctx.lineTo(sx - 1.4, sy - 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return;
  }

  if (tile === 'usedBlock') {
    // Empty muted slatted wooden fruit crate
    const crateTop = y + 10;
    const crateH = s - 11;

    // Dark empty interior rim behind front slats
    roundRectPath(ctx, x + 2, y + 4, s - 4, s - 5, 3);
    ctx.fillStyle = '#473628';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Side posts
    ctx.fillStyle = '#7E654D';
    ctx.fillRect(x + 3, crateTop + 1, 7, crateH - 2);
    ctx.fillRect(x + s - 10, crateTop + 1, 7, crateH - 2);

    // Three muted empty horizontal slats
    const emptyColors = ['#A89075', '#998167', '#897158'];
    const slatH = 10;
    const slatGap = 2.5;
    for (let i = 0; i < 3; i++) {
      const sy = crateTop + 1 + i * (slatH + slatGap);
      ctx.fillStyle = emptyColors[i];
      ctx.fillRect(x + 2.5, sy, s - 5, slatH);
      ctx.fillStyle = '#BEA98E';
      ctx.fillRect(x + 3.5, sy + 1, s - 7, 1.8);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.strokeRect(x + 2.5, sy, s - 5, slatH);
      ctx.fillStyle = INK;
      ctx.fillRect(x + 6, sy + 3.8, 2.2, 2.2);
      ctx.fillRect(x + s - 8.2, sy + 3.8, 2.2, 2.2);
    }

    roundRectPath(ctx, x + 2, crateTop, s - 4, crateH, 3);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    return;
  }

  if (tile === 'pow') {
    roundRectPath(ctx, x + 1, y + 1, s - 2, s - 2, 8);
    ctx.fillStyle = '#4B7EC9';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#FFF7D6';
    ctx.font = '700 16px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POW', x + s / 2, y + s / 2 + 1);
    return;
  }

  if (tile === 'platform') {
    roundRectPath(ctx, x - 1, y + 2, s + 2, 16, 4);
    ctx.fillStyle = '#D2945B';
    ctx.fill();
    ctx.fillStyle = '#EBB780';
    ctx.fillRect(x, y + 4, s, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x - 1, y + 2);
    ctx.lineTo(x + s + 1, y + 2);
    ctx.moveTo(x - 1, y + 18);
    ctx.lineTo(x + s + 1, y + 18);
    ctx.stroke();
  }
}

function drawMovingPlatform(ctx: CanvasRenderingContext2D, plat: MovingPlatform) {
  roundRectPath(ctx, plat.x, plat.y, plat.w, plat.h, 8);
  ctx.fillStyle = '#C9894C';
  ctx.fill();
  ctx.fillStyle = '#E8B782';
  ctx.fillRect(plat.x + 6, plat.y + 3, plat.w - 12, 4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();
}

function drawLiquidTile(
  ctx: CanvasRenderingContext2D,
  tile: 'lava' | 'water',
  x: number,
  y: number,
  isTop: boolean,
  time: number,
  col: number,
  row: number,
  totalRows: number
) {
  const s = TILE_SIZE;
  const waveAt = (wx: number) => Math.sin(wx * 0.055 + time * 3.4) * 4.5;
  const depthT = Math.max(0, Math.min(1, (row - (totalRows - 5)) / 5));

  if (tile === 'lava') {
    if (!isTop) {
      ctx.fillStyle = depthT > 0.66 ? '#B83610' : depthT > 0.33 ? '#CE4215' : '#E2501A';
      ctx.fillRect(x - 0.5, y - 0.5, s + 1, s + 1);
      return;
    }
    ctx.fillStyle = '#FF7624';
    ctx.beginPath();
    ctx.moveTo(x - 0.5, y + s + 1);
    for (let i = 0; i <= 4; i++) {
      const px = x + (s * i) / 4;
      ctx.lineTo(px, y + 7 + waveAt(px));
    }
    ctx.lineTo(x + s + 0.5, y + s + 1);
    ctx.closePath();
    ctx.fill();

    // Soft molten crest band
    ctx.strokeStyle = '#FFD35C';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const px = x + (s * i) / 4;
      const py = y + 7 + waveAt(px);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Occasional lava bubble
    const bubblePhase = (time * 0.85 + col * 0.43) % 2.6;
    if (bubblePhase < 0.72) {
      const br = 2.5 + Math.sin(bubblePhase * Math.PI * 1.4) * 5;
      ctx.fillStyle = '#FFE491';
      ctx.beginPath();
      ctx.arc(x + 24, y + 10 - bubblePhase * 7, Math.max(1, br), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    if (!isTop) {
      ctx.fillStyle = 'rgba(62, 148, 192, 0.82)';
      ctx.fillRect(x, y, s, s);
      return;
    }
    ctx.fillStyle = 'rgba(98, 190, 228, 0.78)';
    ctx.beginPath();
    ctx.moveTo(x - 0.5, y + s + 1);
    for (let i = 0; i <= 4; i++) {
      const px = x + (s * i) / 4;
      ctx.lineTo(px, y + 7 + waveAt(px) * 0.7);
    }
    ctx.lineTo(x + s + 0.5, y + s + 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E8F8FF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const px = x + (s * i) / 4;
      const py = y + 7 + waveAt(px) * 0.7;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function drawGoalArch(ctx: CanvasRenderingContext2D, level: LevelDef, time: number) {
  const gx = level.goal.col * TILE_SIZE;
  const gy = (level.goal.row + 2) * TILE_SIZE;
  ctx.save();
  // Cute stone archway (openSMB2 finish door!)
  ctx.fillStyle = '#F5E7B8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(gx - 32, gy);
  ctx.lineTo(gx - 32, gy - 54);
  ctx.arc(gx + 16, gy - 54, 48, Math.PI, 0);
  ctx.lineTo(gx + 64, gy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner glowing doorway
  const glow = 0.85 + Math.sin(time * 4) * 0.15;
  ctx.fillStyle = `rgba(255, 198, 72, ${glow})`;
  ctx.beginPath();
  ctx.moveTo(gx - 12, gy);
  ctx.lineTo(gx - 12, gy - 44);
  ctx.arc(gx + 16, gy - 44, 28, Math.PI, 0);
  ctx.lineTo(gx + 44, gy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Yuzu pennant on top!
  ctx.fillStyle = '#F48C25';
  ctx.beginPath();
  ctx.arc(gx + 16, gy - 110, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#58A84D';
  ctx.beginPath();
  ctx.ellipse(gx + 22, gy - 124, 9, 4.5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGrassTuft(ctx: CanvasRenderingContext2D, tuft: GrassTuft, time: number) {
  const sway = Math.sin(time * 3.8 + tuft.swayPhase) * 3;
  ctx.save();
  ctx.translate(tuft.x, tuft.y);

  // Subtle glow hint for citrus tufts
  const isCitrus =
    tuft.content === 'lava' ||
    tuft.content === 'pineapple' ||
    tuft.content === 'jump' ||
    tuft.content === 'shield';
  if (isCitrus) {
    ctx.fillStyle = 'rgba(255, 224, 102, 0.36)';
    ctx.beginPath();
    ctx.arc(0, -10, 18 + Math.sin(time * 5 + tuft.swayPhase) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = isCitrus ? '#68BA54' : '#7BC25C';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-18 + sway, -18, -8 + sway, -24);
  ctx.quadraticCurveTo(-2 + sway, -12, 0 + sway * 0.7, -28);
  ctx.quadraticCurveTo(4 + sway, -12, 10 + sway, -23);
  ctx.quadraticCurveTo(18 + sway, -16, 14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiny peek of citrus color or turnip leaves so players know to pluck!
  if (isCitrus) {
    ctx.fillStyle = CITRUS_DEFS[tuft.content as CitrusType].color;
    ctx.beginPath();
    ctx.arc(0, -6, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCitrusIcon(
  ctx: CanvasRenderingContext2D,
  kind: CitrusType,
  x: number,
  y: number,
  r: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';

  // Gentle aura sparkle
  const def = CITRUS_DEFS[kind];
  ctx.fillStyle = def.highlight;
  ctx.globalAlpha = 0.38 + Math.sin(time * 6) * 0.14;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (kind === 'lava') {
    // Mandarynka Lawy: plump fiery tangerine with flame crest!
    ctx.fillStyle = '#FF622E';
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFB547';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.18, r * 0.28, r * 0.18, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // Little flame leaf on top
    ctx.fillStyle = '#FFD15C';
    ctx.beginPath();
    ctx.moveTo(-4, -r * 0.72);
    ctx.quadraticCurveTo(0, -r * 1.45, 6, -r * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#58A84D';
    ctx.beginPath();
    ctx.ellipse(r * 0.48, -r * 0.78, r * 0.38, r * 0.2, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'pineapple') {
    // Cytryna Ananasowa: bright golden lemon with spiky pineapple crown!
    ctx.fillStyle = '#F8D947';
    ctx.beginPath();
    ctx.ellipse(0, 3, r * 0.95, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crosshatch hint
    ctx.strokeStyle = 'rgba(196, 128, 12, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -2);
    ctx.lineTo(r * 0.35, r * 0.55);
    ctx.moveTo(r * 0.45, -2);
    ctx.lineTo(-r * 0.35, r * 0.55);
    ctx.stroke();
    // Spiky green pineapple crown
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#4E9C45';
    ctx.beginPath();
    ctx.moveTo(-7, -r * 0.6);
    ctx.lineTo(-11, -r * 1.25);
    ctx.lineTo(-3, -r * 0.85);
    ctx.lineTo(0, -r * 1.42);
    ctx.lineTo(4, -r * 0.85);
    ctx.lineTo(11, -r * 1.22);
    ctx.lineTo(7, -r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'jump') {
    // Pomarańcza Skoku: winged bouncy orange!
    const flap = Math.sin(time * 12) * 0.25;
    ctx.fillStyle = '#FFF9E5';
    ctx.save();
    ctx.rotate(-0.2 + flap);
    ctx.beginPath();
    ctx.ellipse(-r * 1.05, 0, r * 0.5, r * 0.26, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.rotate(0.2 - flap);
    ctx.beginPath();
    ctx.ellipse(r * 1.05, 0, r * 0.5, r * 0.26, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#F48C25';
    ctx.beginPath();
    ctx.arc(0, 1, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD08A';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.24, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Grejpfrut Tarczy: juicy rosy grapefruit slice!
    ctx.fillStyle = '#FFF4DA';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4728C';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFF4DA';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPickup(ctx: CanvasRenderingContext2D, item: PickupItem, time: number) {
  const bob = Math.sin(time * 5 + item.bobPhase) * 4;
  const cx = item.x + item.w / 2;
  const cy = item.y + item.h / 2 + bob;

  if (item.kind === 'lava' || item.kind === 'pineapple' || item.kind === 'jump' || item.kind === 'shield') {
    drawCitrusIcon(ctx, item.kind, cx, cy, 15, time);
    return;
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;

  if (item.kind === 'coin') {
    const squeeze = 0.72 + Math.abs(Math.sin(time * 4 + item.bobPhase)) * 0.28;
    ctx.scale(squeeze, 1);
    ctx.fillStyle = '#F7D560';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFEFA6';
    ctx.beginPath();
    ctx.arc(-3, -3, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'cherry') {
    ctx.strokeStyle = '#4B8E3F';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.quadraticCurveTo(-2, -14, 6, -12);
    ctx.moveTo(6, 6);
    ctx.quadraticCurveTo(8, -8, 6, -12);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#DF4B57';
    ctx.beginPath();
    ctx.arc(-6, 6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, 8, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'heart') {
    ctx.fillStyle = '#F06A78';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-15, -1, -13, -13, 0, -5);
    ctx.bezierCurveTo(13, -13, 15, -1, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'bird') {
    const flap = Math.sin(time * 16 + item.bobPhase) * 4;
    ctx.fillStyle = '#7C9C8C';
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#AFC9BB';
    ctx.beginPath();
    ctx.ellipse(-4, -2, 8, 4 + flap * 0.15, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F0B84B';
    ctx.beginPath();
    ctx.moveTo(12, -5);
    ctx.lineTo(20, -2);
    ctx.lineTo(12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(9, -6, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'turnip') {
    drawTurnipShape(ctx, 0, 2, 11);
  }
  ctx.restore();
}

function drawTurnipShape(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#62B356';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.6);
  ctx.ellipse(-5, -r * 1.1, 4, 7, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(5, -r * 1.1, 4, 7, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFF9EE';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#DE6B9A';
  ctx.beginPath();
  ctx.arc(0, r * 0.25, r * 0.55, 0, Math.PI);
  ctx.fill();
  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, proj: Projectile) {
  ctx.save();
  ctx.translate(proj.x, proj.y);
  ctx.rotate(proj.spin);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  if (proj.kind === 'pineapple') {
    // Spiky flying pineapple projectile!
    ctx.fillStyle = '#4E9C45';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-7, -21);
    ctx.lineTo(-1, -13);
    ctx.lineTo(0, -23);
    ctx.lineTo(3, -13);
    ctx.lineTo(8, -20);
    ctx.lineTo(5, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7C93A';
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#B87B0E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(6, 8);
    ctx.moveTo(6, -4);
    ctx.lineTo(-6, 8);
    ctx.stroke();
  } else if (proj.kind === 'turnip') {
    drawTurnipShape(ctx, 0, 0, 11);
  } else if (proj.kind === 'coconut') {
    ctx.fillStyle = '#855336';
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2C1A12';
    ctx.beginPath();
    ctx.arc(-4, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(3, -3, 2.2, 0, Math.PI * 2);
    ctx.arc(0, 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (proj.kind === 'seed') {
    ctx.fillStyle = '#4E7D34';
    ctx.beginPath();
    ctx.ellipse(0, 0, proj.radius + 2, proj.radius - 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (proj.kind === 'bandage') {
    ctx.fillStyle = '#E8DCC2';
    roundRectPath(ctx, -proj.radius - 4, -proj.radius, proj.radius * 2 + 8, proj.radius * 2, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#A99A7B';
    ctx.beginPath();
    ctx.moveTo(-proj.radius - 1, -3);
    ctx.lineTo(proj.radius + 1, 3);
    ctx.moveTo(-proj.radius, 4);
    ctx.lineTo(proj.radius, -4);
    ctx.stroke();
  } else if (proj.kind === 'lightning') {
    ctx.strokeStyle = '#FFF1A8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-2, -proj.radius - 4);
    ctx.lineTo(3, -3);
    ctx.lineTo(-2, -1);
    ctx.lineTo(4, proj.radius + 5);
    ctx.stroke();
    ctx.strokeStyle = '#8BD7F0';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (proj.kind === 'bird') {
    ctx.fillStyle = '#7C9C8C';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B5D8C4';
    ctx.beginPath();
    ctx.ellipse(-3, -3, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD15C';
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(18, 1);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FF6B26';
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number) {
  ctx.save();
  const cx = enemy.x + enemy.w / 2;
  const cy = enemy.y + enemy.h;
  ctx.translate(cx, cy);

  if (enemy.state === 'ko') {
    ctx.rotate(Math.sin(enemy.timer * 14) * 0.5 + 3.14);
    ctx.globalAlpha = Math.max(0.2, 1 - enemy.timer * 1.4);
  } else if (enemy.state === 'windup') {
    const shake = Math.sin(time * 40) * 2.5;
    ctx.translate(shake, 0);
    ctx.scale(1.12, 0.88);
  }

  ctx.scale(enemy.facing, 1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  const flash = enemy.hitFlash > 0;
  const hop = Math.abs(Math.sin(enemy.walkDist * 0.08)) * 4;

  if (enemy.kind === 'burbaczek') {
    // Retro horror Frankenstein / stitched Zombie walker
    const step = Math.sin(enemy.walkDist * 0.14) * 5;
    const armBob = Math.sin(enemy.walkDist * 0.12) * 2;
    // Heavy boots
    ctx.fillStyle = '#252029';
    ctx.beginPath();
    ctx.ellipse(-6 + step, -4, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(7 - step, -4, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tattered dark coat body
    ctx.fillStyle = flash ? '#FFF' : '#3E3347';
    ctx.beginPath();
    ctx.moveTo(-14, -22 - hop);
    ctx.lineTo(14, -22 - hop);
    ctx.lineTo(15, -7 - hop);
    ctx.lineTo(8, -11 - hop);
    ctx.lineTo(1, -6 - hop);
    ctx.lineTo(-6, -11 - hop);
    ctx.lineTo(-15, -7 - hop);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Outstretched zombie arm
    ctx.fillStyle = flash ? '#FFF' : '#7FA37A';
    roundRectPath(ctx, 8, -21 - hop + armBob, 14, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    // Square retro zombie head
    ctx.fillStyle = flash ? '#FFF' : '#7FA37A';
    roundRectPath(ctx, -14, -40 - hop, 28, 22, 5);
    ctx.fill();
    ctx.stroke();
    // Dark jagged hair cap
    ctx.fillStyle = '#222624';
    ctx.beginPath();
    ctx.moveTo(-14, -33 - hop);
    ctx.lineTo(-14, -41 - hop);
    ctx.lineTo(14, -41 - hop);
    ctx.lineTo(14, -33 - hop);
    ctx.lineTo(8, -36 - hop);
    ctx.lineTo(2, -32 - hop);
    ctx.lineTo(-5, -36 - hop);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Silver neck bolt
    ctx.fillStyle = '#C9D6DF';
    roundRectPath(ctx, -19, -27 - hop, 6, 5, 1.5);
    ctx.fill();
    ctx.stroke();
    // Stitched scar on forehead
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7, -33 - hop);
    ctx.lineTo(2, -31 - hop);
    ctx.moveTo(-4, -35 - hop);
    ctx.lineTo(-5, -29 - hop);
    ctx.moveTo(-1, -34 - hop);
    ctx.lineTo(-2, -29 - hop);
    ctx.stroke();
    // Glowing eerie yellow eye
    ctx.fillStyle = '#FFE76B';
    ctx.beginPath();
    ctx.arc(6, -27 - hop, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1B0E14';
    ctx.beginPath();
    ctx.arc(7, -27 - hop, 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Angry stitched grin
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -21 - hop);
    ctx.lineTo(11, -21 - hop);
    ctx.stroke();
  } else if (enemy.kind === 'hopper') {
    // Retro horror bouncing Cursed Skull with glowing red eye sockets!
    const bob = hop * 0.8;
    // Lower jaw with teeth
    ctx.fillStyle = flash ? '#FFF' : '#D8CEBA';
    roundRectPath(ctx, -10, -14 - bob, 20, 11, 3);
    ctx.fill();
    ctx.stroke();
    // Teeth dividers
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -14 - bob);
    ctx.lineTo(-4, -3 - bob);
    ctx.moveTo(2, -14 - bob);
    ctx.lineTo(2, -3 - bob);
    ctx.moveTo(7, -14 - bob);
    ctx.lineTo(7, -3 - bob);
    ctx.stroke();
    // Cranium dome
    ctx.lineWidth = 2.8;
    ctx.fillStyle = flash ? '#FFF' : '#F4ECDC';
    ctx.beginPath();
    ctx.ellipse(0, -23 - bob, 17, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Subtle retro bone crack
    ctx.strokeStyle = '#6E6254';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -35 - bob);
    ctx.lineTo(-3, -30 - bob);
    ctx.lineTo(-7, -27 - bob);
    ctx.stroke();
    // Hollow dark eye sockets
    ctx.fillStyle = '#1B0E14';
    ctx.beginPath();
    ctx.ellipse(-2, -23 - bob, 4.4, 5.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(9, -23 - bob, 4.4, 5.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Glowing crimson pinpoints inside sockets
    ctx.fillStyle = '#FF3B30';
    ctx.beginPath();
    ctx.arc(-1, -23 - bob, 2.0, 0, Math.PI * 2);
    ctx.arc(10, -23 - bob, 2.0, 0, Math.PI * 2);
    ctx.fill();
    // Triangle nasal hole
    ctx.fillStyle = '#1B0E14';
    ctx.beginPath();
    ctx.moveTo(4, -19 - bob);
    ctx.lineTo(1.5, -14.5 - bob);
    ctx.lineTo(6.5, -14.5 - bob);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'spitter') {
    // Retro horror Crypt Mummy spitting cursed orbs!
    const sway = Math.sin(time * 5) * 1.5;
    // Trailing loose bandage behind
    ctx.fillStyle = flash ? '#FFF' : '#D4C7AD';
    ctx.beginPath();
    ctx.moveTo(-14, -28);
    ctx.lineTo(-24, -24 + sway * 2);
    ctx.lineTo(-21, -18 + sway * 2);
    ctx.lineTo(-14, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Main wrapped body
    ctx.fillStyle = flash ? '#FFF' : '#E3D8C0';
    roundRectPath(ctx, -16, -39, 32, 37, 10);
    ctx.fill();
    ctx.stroke();
    // Diagonal bandage wrap lines
    ctx.strokeStyle = '#8F8066';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-15, -12);
    ctx.lineTo(15, -16);
    ctx.moveTo(-15, -20);
    ctx.lineTo(15, -24);
    ctx.moveTo(-15, -34);
    ctx.lineTo(15, -36);
    ctx.stroke();
    // Dark recessed eye slit
    ctx.fillStyle = '#1B0E14';
    roundRectPath(ctx, -4, -32, 19, 8, 3);
    ctx.fill();
    // Glowing eerie lime-green eyes
    ctx.fillStyle = enemy.state === 'windup' ? '#FF3B30' : '#9CE077';
    ctx.beginPath();
    ctx.arc(3, -28, 2.7, 0, Math.PI * 2);
    ctx.arc(11, -28, 2.7, 0, Math.PI * 2);
    ctx.fill();
    // Open dark cursed mouth / firing snout
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = enemy.state === 'windup' ? '#FFD15C' : '#3C2F3D';
    roundRectPath(ctx, 11, -22, 11, 9, 4);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === 'swooper') {
    // Retro horror Vampire Bat with scalloped wings & white fangs!
    const flap = Math.sin(time * 14) * 9;
    // Back/far wing
    ctx.fillStyle = flash ? '#FFF' : '#372647';
    ctx.beginPath();
    ctx.moveTo(-2, -20);
    ctx.lineTo(-26, -32 - flap);
    ctx.lineTo(-20, -18 - flap * 0.4);
    ctx.lineTo(-14, -22 - flap * 0.3);
    ctx.lineTo(-8, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pointed bat ears
    ctx.fillStyle = flash ? '#FFF' : '#563D6E';
    ctx.beginPath();
    ctx.moveTo(-8, -28);
    ctx.lineTo(-11, -40);
    ctx.lineTo(-1, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -28);
    ctx.lineTo(8, -40);
    ctx.lineTo(11, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Fuzzy dark bat body
    ctx.fillStyle = flash ? '#FFF' : '#563D6E';
    ctx.beginPath();
    ctx.ellipse(0, -19, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Front wing membrane
    ctx.fillStyle = flash ? '#FFF' : '#2E1E3B';
    ctx.beginPath();
    ctx.moveTo(-2, -17);
    ctx.lineTo(-20, -8 + flap * 0.7);
    ctx.lineTo(-12, -14 + flap * 0.35);
    ctx.lineTo(-5, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing crimson vampire eyes
    ctx.fillStyle = '#FF3B30';
    ctx.beginPath();
    ctx.arc(3, -21, 2.8, 0, Math.PI * 2);
    ctx.arc(10, -21, 2.8, 0, Math.PI * 2);
    ctx.fill();
    // Sharp white vampire fangs
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.moveTo(2, -14);
    ctx.lineTo(4.5, -8.5);
    ctx.lineTo(6.5, -14);
    ctx.moveTo(7.5, -14);
    ctx.lineTo(10, -8.5);
    ctx.lineTo(11.5, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === 'lavaFrog') {
    // Retro horror Cursed Jack-o'-Lantern Pumpkin!
    const flicker = Math.sin(time * 16) * 0.15 + 0.85;
    // Twisted dark stem
    ctx.fillStyle = '#3B542E';
    ctx.beginPath();
    ctx.moveTo(-3, -31);
    ctx.lineTo(-2, -41);
    ctx.lineTo(5, -39);
    ctx.lineTo(3, -31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ribbed pumpkin body
    ctx.fillStyle = flash ? '#FFF' : '#E05B1E';
    ctx.beginPath();
    ctx.ellipse(-7, -17, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(7, -17, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFF' : '#F27427';
    ctx.beginPath();
    ctx.ellipse(0, -17, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing carved triangular eyes
    ctx.fillStyle = `rgba(255, 224, 92, ${flicker})`;
    ctx.beginPath();
    ctx.moveTo(-9, -20);
    ctx.lineTo(-4, -27);
    ctx.lineTo(0, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -20);
    ctx.lineTo(7, -27);
    ctx.lineTo(12, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Carved jagged evil grin
    ctx.beginPath();
    ctx.moveTo(-10, -12);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-2, -11);
    ctx.lineTo(2, -8);
    ctx.lineTo(6, -11);
    ctx.lineTo(10, -8);
    ctx.lineTo(12, -13);
    ctx.lineTo(6, -14);
    ctx.lineTo(0, -13);
    ctx.lineTo(-6, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === 'ghost') {
    // Retro horror Floating Ghost (Duch) with spectral glow & wavy tattered tail!
    const float = Math.sin(time * 4.5 + enemy.id) * 4;
    const wave = Math.sin(time * 7 + enemy.id) * 3;
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#7CE8FF';
    ctx.beginPath();
    ctx.arc(0, -19 + float, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Spectral stubby arms
    ctx.fillStyle = flash ? '#FFF' : '#DDF2FF';
    ctx.beginPath();
    ctx.ellipse(15, -18 + float, 7, 4.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Wavy sheet body
    ctx.fillStyle = flash ? '#FFF' : '#EFF8FF';
    ctx.beginPath();
    ctx.arc(0, -23 + float, 15, Math.PI, 0, false);
    ctx.lineTo(15, -4 + float + wave * 0.4);
    ctx.lineTo(8, -10 + float - wave * 0.5);
    ctx.lineTo(1, -3 + float + wave * 0.6);
    ctx.lineTo(-7, -10 + float - wave * 0.4);
    ctx.lineTo(-15, -4 + float + wave * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Soft blue bottom shading
    ctx.fillStyle = '#B8DAF2';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(0, -11 + float, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Hollow dark haunting eyes + glowing cyan pupils
    ctx.fillStyle = '#191D32';
    ctx.beginPath();
    ctx.ellipse(1, -24 + float, 3.6, 4.8, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -24 + float, 3.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7CE8FF';
    ctx.beginPath();
    ctx.arc(2.2, -24 + float, 1.3, 0, Math.PI * 2);
    ctx.arc(10.8, -24 + float, 1.2, 0, Math.PI * 2);
    ctx.fill();
    // Spooky O-shaped wailing mouth
    ctx.fillStyle = '#191D32';
    ctx.beginPath();
    ctx.ellipse(5.5, -15 + float, 3.8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'crow') {
    // Retro horror Scary Crow (Straszny Kruk) with moonlit sheen, jagged wings, red eyes & amber hooked beak!
    const flap = Math.sin(time * 16 + enemy.id) * 11;
    // Subtle moonlit silhouette rim so the dark raven pops clearly against night skies
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#9EB4F0';
    ctx.beginPath();
    ctx.ellipse(0, -19, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Splayed tail feathers
    ctx.fillStyle = flash ? '#FFF' : '#2C2545';
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-27, -20);
    ctx.lineTo(-21, -14);
    ctx.lineTo(-26, -8);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Back wing sweeping high
    ctx.fillStyle = flash ? '#FFF' : '#453B6B';
    ctx.beginPath();
    ctx.moveTo(-2, -22);
    ctx.lineTo(-18, -40 - flap * 0.6);
    ctx.lineTo(-8, -32 - flap * 0.35);
    ctx.lineTo(2, -37 - flap * 0.5);
    ctx.lineTo(6, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sleek dark slate-violet raven body
    ctx.fillStyle = flash ? '#FFF' : '#31294E';
    ctx.beginPath();
    ctx.ellipse(0, -17, 15, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Spiky raven head + crest feathers
    ctx.fillStyle = flash ? '#FFF' : '#413766';
    ctx.beginPath();
    ctx.arc(9, -25, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFF' : '#2C2545';
    ctx.beginPath();
    ctx.moveTo(4, -33);
    ctx.lineTo(0, -40);
    ctx.lineTo(7, -34);
    ctx.lineTo(9, -41);
    ctx.lineTo(12, -33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Front jagged wing with moonlit feather edge
    ctx.fillStyle = flash ? '#FFF' : '#241E3B';
    ctx.beginPath();
    ctx.moveTo(1, -18);
    ctx.lineTo(-16, -6 + flap * 0.75);
    ctx.lineTo(-8, -11 + flap * 0.4);
    ctx.lineTo(-2, -5 + flap * 0.5);
    ctx.lineTo(4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sharp hooked yellow-amber beak
    ctx.fillStyle = '#FFBE3B';
    ctx.beginPath();
    ctx.moveTo(16, -27);
    ctx.lineTo(28, -23);
    ctx.lineTo(24, -18);
    ctx.lineTo(16, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Fierce glowing red eye + furrowed brow
    ctx.fillStyle = '#FF3B30';
    ctx.beginPath();
    ctx.arc(12.5, -26, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(9.5, -30);
    ctx.lineTo(16, -27.5);
    ctx.stroke();
  } else if (enemy.kind === 'werewolf') {
    const snarl = enemy.state === 'windup' ? 2 : 0;
    ctx.fillStyle = flash ? '#FFF' : '#66506B';
    ctx.beginPath();
    ctx.ellipse(-1, -17, 15, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -28);
    ctx.lineTo(-16, -43);
    ctx.lineTo(-5, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -31);
    ctx.lineTo(12, -44);
    ctx.lineTo(14, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFF' : '#D9C6B0';
    ctx.beginPath();
    ctx.ellipse(7, -18, 11, 8, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF4D45';
    ctx.beginPath();
    ctx.arc(1, -28, 2.4, 0, Math.PI * 2);
    ctx.arc(11, -27, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#382331';
    ctx.beginPath();
    ctx.ellipse(15, -20, 2.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF7E9';
    ctx.beginPath();
    ctx.moveTo(4, -14);
    ctx.lineTo(6, -8 + snarl);
    ctx.lineTo(8, -14);
    ctx.moveTo(11, -14);
    ctx.lineTo(13, -8 + snarl);
    ctx.lineTo(15, -14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#443344';
    ctx.fillRect(-10, -5, 8, 5);
    ctx.fillRect(4, -5, 8, 5);
  } else if (enemy.kind === 'hauntedDoll') {
    const sway = Math.sin(time * 5 + enemy.id) * 2;
    ctx.fillStyle = flash ? '#FFF' : '#67455A';
    ctx.beginPath();
    ctx.moveTo(-17, -4);
    ctx.lineTo(-11, -28);
    ctx.lineTo(10, -28);
    ctx.lineTo(17, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFF' : '#EBD8BE';
    ctx.beginPath();
    ctx.arc(0, -31 + sway, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B44B56';
    ctx.beginPath();
    ctx.moveTo(-9, -38 + sway);
    ctx.quadraticCurveTo(0, -49 + sway, 10, -38 + sway);
    ctx.lineTo(7, -35 + sway);
    ctx.lineTo(-7, -35 + sway);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3A2635';
    ctx.beginPath();
    ctx.arc(-4, -31 + sway, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -31 + sway, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9F4851';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -22 + sway);
    ctx.lineTo(4, -22 + sway);
    ctx.stroke();
    ctx.fillStyle = '#D8C6AE';
    ctx.beginPath();
    ctx.arc(-14, -13, 3, 0, Math.PI * 2);
    ctx.arc(14, -13, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === 'facelessShadow') {
    const drift = Math.sin(time * 4 + enemy.id) * 3;
    ctx.save();
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = flash ? '#FFF' : '#28223F';
    ctx.beginPath();
    ctx.moveTo(-15, -6 + drift);
    ctx.quadraticCurveTo(-23, -29 + drift, -9, -39 + drift);
    ctx.quadraticCurveTo(0, -48 + drift, 10, -39 + drift);
    ctx.quadraticCurveTo(23, -27 + drift, 16, -6 + drift);
    ctx.lineTo(8, -12 + drift);
    ctx.lineTo(1, -4 + drift);
    ctx.lineTo(-6, -12 + drift);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#8B84B2';
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.ellipse(0, -29 + drift, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (enemy.kind === 'boss' && enemy.bossId === 'patchwork') {
    const bounce = Math.sin(time * 4) * 3;
    ctx.fillStyle = flash ? '#FFF' : '#53615E';
    ctx.beginPath();
    ctx.ellipse(0, -36 + bounce, 30, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9C6D68';
    ctx.beginPath();
    ctx.arc(-20, -58 + bounce, 12, 0, Math.PI * 2);
    ctx.arc(20, -58 + bounce, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E5D8BC';
    ctx.beginPath();
    ctx.ellipse(1, -53 + bounce, 20, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E84248';
    ctx.beginPath();
    ctx.arc(-7, -55 + bounce, 3.5, 0, Math.PI * 2);
    ctx.arc(8, -55 + bounce, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4B4040';
    ctx.beginPath();
    ctx.moveTo(-10, -35 + bounce);
    ctx.lineTo(11, -45 + bounce);
    ctx.moveTo(-10, -44 + bounce);
    ctx.lineTo(12, -34 + bounce);
    ctx.stroke();
  } else if (enemy.kind === 'boss' && enemy.bossId === 'pharaoh') {
    const float = Math.sin(time * 3) * 3;
    ctx.fillStyle = flash ? '#FFF' : '#D8C9A6';
    roundRectPath(ctx, -27, -72 + float, 54, 65, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E4B642';
    ctx.beginPath();
    ctx.moveTo(-26, -68 + float);
    ctx.lineTo(0, -82 + float);
    ctx.lineTo(27, -68 + float);
    ctx.lineTo(23, -58 + float);
    ctx.lineTo(-22, -58 + float);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#263446';
    ctx.beginPath();
    ctx.ellipse(0, -45 + float, 19, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#67D6D0';
    ctx.beginPath();
    ctx.arc(-8, -46 + float, 3, 0, Math.PI * 2);
    ctx.arc(8, -46 + float, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9D8F76';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, -30 + float);
    ctx.lineTo(22, -34 + float);
    ctx.moveTo(-22, -19 + float);
    ctx.lineTo(22, -23 + float);
    ctx.moveTo(-20, -9 + float);
    ctx.lineTo(19, -12 + float);
    ctx.stroke();
  } else if (enemy.kind === 'boss' && enemy.bossId === 'pumpkin') {
    const flicker = Math.sin(time * 12) * 2;
    ctx.fillStyle = '#42613B';
    ctx.beginPath();
    ctx.moveTo(-5, -68);
    ctx.lineTo(-1, -84);
    ctx.lineTo(8, -76);
    ctx.lineTo(5, -65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFF' : '#E56A27';
    ctx.beginPath();
    ctx.ellipse(-14, -39, 19, 28, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -39, 19, 28, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -40, 23, 31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE06A';
    ctx.beginPath();
    ctx.moveTo(-16, -49);
    ctx.lineTo(-7, -59 + flicker);
    ctx.lineTo(-3, -48);
    ctx.closePath();
    ctx.moveTo(3, -48);
    ctx.lineTo(9, -59 - flicker);
    ctx.lineTo(17, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#51252C';
    ctx.beginPath();
    ctx.moveTo(-16, -33);
    ctx.lineTo(-8, -27);
    ctx.lineTo(-2, -33);
    ctx.lineTo(4, -27);
    ctx.lineTo(10, -33);
    ctx.lineTo(17, -28);
    ctx.lineTo(15, -20);
    ctx.lineTo(-14, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === 'boss' && enemy.bossId === 'gargoyle') {
    const flap = Math.sin(time * 9) * 5;
    ctx.fillStyle = flash ? '#FFF' : '#667788';
    ctx.beginPath();
    ctx.moveTo(-10, -42);
    ctx.lineTo(-38, -70 - flap);
    ctx.lineTo(-31, -35);
    ctx.lineTo(-16, -27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -42);
    ctx.lineTo(38, -70 + flap);
    ctx.lineTo(31, -35);
    ctx.lineTo(16, -27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#FFF' : '#8493A0';
    ctx.beginPath();
    ctx.ellipse(0, -34, 25, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-19, -51);
    ctx.lineTo(-15, -74);
    ctx.lineTo(-5, -53);
    ctx.closePath();
    ctx.moveTo(5, -53);
    ctx.lineTo(15, -74);
    ctx.lineTo(19, -51);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D4F4FF';
    ctx.beginPath();
    ctx.arc(-9, -40, 4, 0, Math.PI * 2);
    ctx.arc(9, -40, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#526171';
    ctx.beginPath();
    ctx.moveTo(-13, -11);
    ctx.lineTo(-8, -19);
    ctx.lineTo(-2, -11);
    ctx.moveTo(2, -11);
    ctx.lineTo(8, -19);
    ctx.lineTo(13, -11);
    ctx.fill();
    ctx.stroke();
  } else {
    // Boss: Retro Horror Vampire Count / Demon Lich King!
    const breath = Math.sin(time * 4) * 3;
    // High dramatic Dracula cape (outer dark violet)
    ctx.fillStyle = flash ? '#FFF' : '#2E1B38';
    ctx.beginPath();
    ctx.moveTo(-40, -68 - breath);
    ctx.lineTo(-24, -84 - breath);
    ctx.lineTo(22, -82 - breath);
    ctx.lineTo(36, -64 - breath);
    ctx.lineTo(34, -8 - breath);
    ctx.lineTo(18, -16 - breath);
    ctx.lineTo(2, -6 - breath);
    ctx.lineTo(-14, -16 - breath);
    ctx.lineTo(-32, -6 - breath);
    ctx.lineTo(-42, -18 - breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crimson inner cape lining
    ctx.fillStyle = flash ? '#FFF' : '#A82433';
    ctx.beginPath();
    ctx.moveTo(-26, -66 - breath);
    ctx.lineTo(24, -64 - breath);
    ctx.lineTo(24, -16 - breath);
    ctx.lineTo(-26, -16 - breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pale ghostly vampire head
    ctx.fillStyle = flash ? '#FFF' : '#DED6E3';
    ctx.beginPath();
    ctx.ellipse(2, -56 - breath, 22, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Widow's peak dark hair
    ctx.fillStyle = '#1B1124';
    ctx.beginPath();
    ctx.moveTo(-20, -56 - breath);
    ctx.lineTo(-18, -74 - breath);
    ctx.lineTo(22, -74 - breath);
    ctx.lineTo(24, -56 - breath);
    ctx.lineTo(12, -65 - breath);
    ctx.lineTo(2, -58 - breath);
    ctx.lineTo(-8, -65 - breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Spiked gold-and-ruby horror crown
    ctx.fillStyle = '#F7C93A';
    ctx.beginPath();
    ctx.moveTo(-16, -73 - breath);
    ctx.lineTo(-12, -93 - breath);
    ctx.lineTo(-3, -80 - breath);
    ctx.lineTo(2, -96 - breath);
    ctx.lineTo(8, -80 - breath);
    ctx.lineTo(18, -93 - breath);
    ctx.lineTo(20, -73 - breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D93240';
    ctx.beginPath();
    ctx.arc(2, -79 - breath, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing red vampire eyes + angry brows
    ctx.fillStyle = '#FF3B30';
    ctx.beginPath();
    ctx.arc(-3, -55 - breath, 4.4, 0, Math.PI * 2);
    ctx.arc(13, -55 - breath, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, -62 - breath);
    ctx.lineTo(1, -59 - breath);
    ctx.moveTo(19, -62 - breath);
    ctx.lineTo(9, -59 - breath);
    ctx.stroke();
    // Snarling mouth + sharp white fangs (glows when firing!)
    ctx.fillStyle = enemy.state === 'windup' ? '#FFD15C' : '#2E111B';
    roundRectPath(ctx, -4, -47 - breath, 22, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.moveTo(0, -47 - breath);
    ctx.lineTo(3, -39 - breath);
    ctx.lineTo(6, -47 - breath);
    ctx.moveTo(9, -47 - breath);
    ctx.lineTo(12, -39 - breath);
    ctx.lineTo(15, -47 - breath);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Clawed glowing attack orb during windup
    if (enemy.state === 'windup') {
      ctx.fillStyle = 'rgba(255, 59, 48, 0.45)';
      ctx.beginPath();
      ctx.arc(28, -42 - breath, 12 + Math.sin(time * 35) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD15C';
      ctx.beginPath();
      ctx.arc(28, -42 - breath, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Floating clawed dark boots
    ctx.fillStyle = '#1B1124';
    ctx.beginPath();
    ctx.ellipse(-14, -6, 12, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(14, -6, 12, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawCompanionAnimal(
  ctx: CanvasRenderingContext2D,
  skin: (typeof SKINS)[SkinId],
  options: { hurt: boolean; flashColor: string | null; walk: number; time: number; shieldActive: boolean },
) {
  const fill = options.hurt ? '#FFF3E6' : options.flashColor ?? skin.fur;
  const dark = options.flashColor ?? skin.furDark;
  const step = Math.sin(options.walk) * 3.2;
  const bob = Math.abs(Math.cos(options.walk)) * 1.8;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (skin.species === 'frenchBulldog') {
    ctx.fillStyle = '#FFF8E8';
    ctx.beginPath();
    ctx.ellipse(-5, -12, 4.5, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -12, 4.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const leg of [
      { x: -13 + step * 0.35 },
      { x: 4 - step * 0.35 },
    ]) {
      ctx.fillStyle = fill;
      roundRectPath(ctx, leg.x, -14, 9, 13, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF8E8';
      roundRectPath(ctx, leg.x, -7, 9, 6, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(-1, -22 - bob, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF8E8';
    ctx.beginPath();
    ctx.ellipse(-4, -14 - bob, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Broad head and the tall rounded ears give Papi a clear French bulldog profile.
    ctx.beginPath();
    ctx.ellipse(8, -31 - bob, 15, 13, 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -39 - bob);
    ctx.quadraticCurveTo(-7, -59 - bob, 5, -51 - bob);
    ctx.lineTo(9, -42 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, -42 - bob);
    ctx.quadraticCurveTo(22, -61 - bob, 25, -45 - bob);
    ctx.lineTo(22, -36 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(18, -27 - bob, 9.5, 7.5, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(10, -33 - bob, 2.2, 0, Math.PI * 2);
    ctx.arc(20, -32 - bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#24252A';
    ctx.beginPath();
    ctx.ellipse(23, -29 - bob, 2.6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5B6269';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(13, -24 - bob);
    ctx.lineTo(19, -22 - bob);
    ctx.lineTo(24, -24 - bob);
    ctx.stroke();
  } else {
    // Leon's curled tail and pointed ears make the silhouette read as a cat at game scale.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-16, -18 - bob);
    ctx.bezierCurveTo(-30, -23, -27, -39, -18, -37);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -18 - bob);
    ctx.bezierCurveTo(-30, -23, -27, -39, -18, -37);
    ctx.stroke();
    ctx.strokeStyle = '#FFF8E8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-23, -34);
    ctx.quadraticCurveTo(-20, -37, -18, -37);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-23, -34);
    ctx.quadraticCurveTo(-20, -37, -18, -37);
    ctx.stroke();
    ctx.fillStyle = '#FFF8E8';
    ctx.beginPath();
    ctx.ellipse(-7 + step, -10, 4.5, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(10 - step, -10, 4.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(-2, -20 - bob, 19, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF8E8';
    ctx.beginPath();
    ctx.ellipse(-4, -12 - bob, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(8, -30 - bob, 13.5, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, -36 - bob);
    ctx.lineTo(-2, -51 - bob);
    ctx.lineTo(8, -41 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9, -41 - bob);
    ctx.lineTo(20, -52 - bob);
    ctx.lineTo(20, -34 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2D2B6';
    ctx.beginPath();
    ctx.ellipse(15, -25 - bob, 7, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(5, -32 - bob, 1.7, 2.3, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -32 - bob, 1.7, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8F4D3D';
    ctx.beginPath();
    ctx.moveTo(16, -27 - bob);
    ctx.lineTo(20, -25 - bob);
    ctx.lineTo(16, -23 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#68402D';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(16, -23 - bob);
    ctx.lineTo(15, -20 - bob);
    ctx.moveTo(13, -23 - bob);
    ctx.lineTo(20, -21 - bob);
    ctx.moveTo(13, -26 - bob);
    ctx.lineTo(20, -28 - bob);
    ctx.stroke();
  }

  if (options.shieldActive) {
    ctx.fillStyle = 'rgba(244, 114, 140, 0.22)';
    ctx.strokeStyle = '#F4728C';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(2, -20, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawCapybaraSprite(
  ctx: CanvasRenderingContext2D,
  skinId: SkinId,
  options: {
    x: number;
    y: number;
    scale?: number;
    facing?: 1 | -1;
    walkPhase?: number;
    sleepy?: boolean;
    hurt?: boolean;
    flashColor?: string | null;
    scaleX?: number;
    scaleY?: number;
    time?: number;
    activePower?: CitrusType | null;
    shieldActive?: boolean;
    inLava?: boolean;
    isTitle?: boolean;
  }
) {
  const skin = SKINS[skinId];
  const sc = options.scale ?? 1;
  const facing = options.facing ?? 1;
  const walk = options.walkPhase ?? 0;
  const time = options.time ?? 0;
  const isSleepy = options.sleepy ?? skinId === 'sleepy';
  const sx = options.scaleX ?? 1;
  const sy = options.scaleY ?? 1;

  ctx.save();
  ctx.translate(options.x, options.y);
  ctx.scale(sc * facing * sx, sc * sy);

  // Lava swimming warm tangerine aura
  if (options.activePower === 'lava') {
    ctx.save();
    const auraR = 30 + Math.sin(time * 9) * 3;
    ctx.fillStyle = options.inLava ? 'rgba(255, 190, 62, 0.42)' : 'rgba(255, 108, 36, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, -18, auraR, auraR * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFCF54';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  // Wing leaves when Jump Orange active
  if (options.activePower === 'jump') {
    const flap = Math.sin(time * 14) * 0.35;
    ctx.save();
    ctx.translate(-12, -24);
    ctx.rotate(-0.4 + flap);
    ctx.fillStyle = '#FFF7DB';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-8, 0, 9, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const pawStep = Math.sin(walk) * 4.5;
  const bob = Math.abs(Math.cos(walk)) * 2.2;
  const flashColor = options.hurt ? null : options.flashColor ?? null;

  // Soft outer glow pulse while blinking from a freshly collected power-up
  if (flashColor) {
    ctx.save();
    ctx.fillStyle = flashColor;
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.ellipse(2, -20 - bob, 32, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (skin.species !== 'capybara') {
    drawCompanionAnimal(ctx, skin, {
      hurt: options.hurt ?? false,
      flashColor,
      walk,
      time,
      shieldActive: options.shieldActive ?? false,
    });
    ctx.restore();
    return;
  }

  // Back stubby paws (darker brown matching attachment!)
  ctx.fillStyle = flashColor ?? skin.furDark;
  roundRectPath(ctx, -17 - pawStep, -9, 9, 9, 4);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, 5 + pawStep, -9, 9, 9, 4);
  ctx.fill();
  ctx.stroke();

  // Plump loaf capybara body (matching the cute silhouette!)
  ctx.fillStyle = options.hurt ? '#FFF3E6' : (flashColor ?? skin.fur);
  ctx.beginPath();
  ctx.ellipse(-2, -19 - bob, 20, 14.5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front stubby paws
  ctx.fillStyle = flashColor ?? skin.furDark;
  roundRectPath(ctx, -12 + pawStep, -8, 8.5, 8.5, 3.8);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, 10 - pawStep, -8, 8.5, 8.5, 3.8);
  ctx.fill();
  ctx.stroke();

  // Cute round ear behind head
  ctx.fillStyle = flashColor ?? skin.furDark;
  ctx.beginPath();
  ctx.ellipse(2, -36 - bob, 4.5, 5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Adorable rounded capybara head
  ctx.fillStyle = options.hurt ? '#FFF3E6' : (flashColor ?? skin.fur);
  ctx.beginPath();
  ctx.ellipse(10, -27 - bob, 13.5, 11.5, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Darker front snout (signature capybara look from the drawing!)
  ctx.fillStyle = flashColor ?? skin.furDark;
  roundRectPath(ctx, 15, -31 - bob, 10.5, 12.5, 5);
  ctx.fill();
  ctx.stroke();

  // Y-shaped cute nose/mouth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(21, -26 - bob);
  ctx.lineTo(22.5, -24.5 - bob);
  ctx.moveTo(22.5, -24.5 - bob);
  ctx.lineTo(22.5, -20.5 - bob);
  ctx.moveTo(22.5, -21 - bob);
  ctx.lineTo(20, -19.5 - bob);
  ctx.stroke();

  // Rosy pink blush cheek (#E57E77!)
  ctx.fillStyle = PALETTE.blush;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(11, -22 - bob, 3.8, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Expressive eyes
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 2.1;
  if (options.hurt) {
    ctx.beginPath();
    ctx.moveTo(9, -30 - bob);
    ctx.lineTo(13, -27 - bob);
    ctx.moveTo(13, -30 - bob);
    ctx.lineTo(9, -27 - bob);
    ctx.stroke();
  } else if (isSleepy || skinId === 'dj') {
    ctx.beginPath();
    ctx.moveTo(8, -28.5 - bob);
    ctx.lineTo(13, -28 - bob);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(11, -28.5 - bob, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Skin-specific signature accessories directly matching the user's drawing!
  ctx.lineWidth = 2.6;
  if (skinId === 'scarf') {
    // Mint green scarf with fluttering tail
    ctx.fillStyle = '#82BFA8';
    roundRectPath(ctx, -2, -21 - bob, 14, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    const flutter = Math.sin(time * 8 + walk) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-1, -17 - bob);
    ctx.lineTo(-9, -10 + flutter - bob);
    ctx.lineTo(-4, -8 + flutter - bob);
    ctx.lineTo(3, -15 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (skinId === 'dj') {
    // Sky-blue headphones + coral pom-pom on head!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, -32 - bob, 9.5, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.fillStyle = '#8AC7E5';
    roundRectPath(ctx, -1, -34 - bob, 7.5, 11, 3.5);
    ctx.fill();
    ctx.stroke();
    // Coral pom-pom berry on top
    ctx.fillStyle = '#F07D6C';
    ctx.beginPath();
    ctx.arc(8, -42 - bob, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little straw piece being munched!
    ctx.strokeStyle = '#5C3C2D';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(22, -21 - bob);
    ctx.lineTo(27, -15 - bob);
    ctx.moveTo(22, -21 - bob);
    ctx.lineTo(28, -19 - bob);
    ctx.stroke();
  } else if (skinId === 'bell') {
    // Crimson collar + golden bell!
    ctx.fillStyle = '#D44E49';
    roundRectPath(ctx, -1, -20 - bob, 14, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7D560';
    ctx.beginPath();
    ctx.arc(12, -14 - bob, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(12, -13 - bob, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (skinId === 'yuzu') {
    // Onsen white towel + bright orange yuzu tangerine on head!
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, 2, -41 - bob, 13, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F48C25';
    ctx.beginPath();
    ctx.arc(9, -46 - bob, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#58A84D';
    ctx.beginPath();
    ctx.ellipse(12, -52 - bob, 4, 2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (skinId === 'sky') {
    // Sky-blue aviator cap + brass/yellow goggles
    ctx.fillStyle = '#5C94FC';
    ctx.beginPath();
    ctx.arc(8, -32 - bob, 11.5, Math.PI * 1.05, Math.PI * 1.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ear flap
    ctx.fillStyle = '#3B6FD4';
    roundRectPath(ctx, -3, -32 - bob, 7, 10, 3);
    ctx.fill();
    ctx.stroke();
    // Goggle strap & yellow lens on forehead
    ctx.fillStyle = '#FFE76B';
    ctx.beginPath();
    ctx.arc(14, -35 - bob, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C9F0FF';
    ctx.beginPath();
    ctx.arc(14, -35 - bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (skinId === 'bamboo') {
    // Green ninja headband + trailing ribbon + tiny leaf
    const flutter = Math.sin(time * 9 + walk) * 3;
    ctx.fillStyle = '#4F9E54';
    ctx.beginPath();
    ctx.moveTo(-2, -35 - bob);
    ctx.lineTo(-13, -38 + flutter - bob);
    ctx.lineTo(-11, -31 + flutter - bob);
    ctx.lineTo(-1, -31 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, -1, -37 - bob, 19, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Tiny leaf pin
    ctx.fillStyle = '#9CE077';
    ctx.beginPath();
    ctx.ellipse(7, -40 - bob, 4.5, 2.2, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (skinId === 'cactus') {
    // Warm tan cowboy hat + dark band + red neck bandana
    ctx.fillStyle = '#E55A4E';
    ctx.beginPath();
    ctx.moveTo(-2, -20 - bob);
    ctx.lineTo(14, -20 - bob);
    ctx.lineTo(7, -10 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hat brim
    ctx.fillStyle = '#D98C45';
    roundRectPath(ctx, -4, -40 - bob, 28, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Hat crown
    roundRectPath(ctx, 2, -50 - bob, 16, 11, 4);
    ctx.fill();
    ctx.stroke();
    // Dark hat band
    ctx.fillStyle = '#5C3C2D';
    ctx.fillRect(3, -43 - bob, 14, 3);
  } else if (skinId === 'lava') {
    // Glowing magma crown/band + bright flame crest
    ctx.fillStyle = '#FF622E';
    roundRectPath(ctx, 0, -40 - bob, 18, 6, 3);
    ctx.fill();
    ctx.stroke();
    // Flame crest flickering softly
    const flicker = Math.sin(time * 12) * 1.5;
    ctx.fillStyle = '#FFD15C';
    ctx.beginPath();
    ctx.moveTo(3, -39 - bob);
    ctx.lineTo(5, -49 + flicker - bob);
    ctx.lineTo(9, -43 - bob);
    ctx.lineTo(12, -52 - flicker - bob);
    ctx.lineTo(15, -42 - bob);
    ctx.lineTo(17, -46 + flicker - bob);
    ctx.lineTo(16, -39 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (skinId === 'knight') {
    // Silver-blue visor helm crest + blue plume
    ctx.fillStyle = '#5C94FC';
    ctx.beginPath();
    ctx.moveTo(4, -42 - bob);
    ctx.quadraticCurveTo(-6, -54 - bob, 10, -52 - bob);
    ctx.quadraticCurveTo(13, -46 - bob, 10, -41 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Silver helm dome
    ctx.fillStyle = '#A9C2D9';
    ctx.beginPath();
    ctx.arc(8, -33 - bob, 11, Math.PI * 1.08, Math.PI * 1.94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Visor slit
    ctx.fillStyle = '#6B88A3';
    roundRectPath(ctx, 11, -36 - bob, 9, 4.5, 2);
    ctx.fill();
    ctx.stroke();
  } else if (skinId === 'king') {
    // Crimson royal collar/cape clasp
    ctx.fillStyle = '#D44E49';
    roundRectPath(ctx, -3, -21 - bob, 16, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8D947';
    ctx.beginPath();
    ctx.arc(10, -18 - bob, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Royal cape tail behind body
    const sway = Math.sin(time * 7 + walk) * 2.5;
    ctx.fillStyle = '#D44E49';
    ctx.beginPath();
    ctx.moveTo(-2, -20 - bob);
    ctx.lineTo(-14, -10 + sway - bob);
    ctx.lineTo(-8, -5 + sway - bob);
    ctx.lineTo(1, -15 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Golden pineapple crown with red gem
    ctx.fillStyle = '#F8D947';
    ctx.beginPath();
    ctx.moveTo(1, -38 - bob);
    ctx.lineTo(2, -50 - bob);
    ctx.lineTo(6.5, -43 - bob);
    ctx.lineTo(10, -52 - bob);
    ctx.lineTo(13.5, -43 - bob);
    ctx.lineTo(18, -50 - bob);
    ctx.lineTo(18, -38 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D44E49';
    ctx.beginPath();
    ctx.arc(10, -42 - bob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (skinId === 'kajtek') {
    // Kajtek's small green bow tie and golden knot.
    ctx.fillStyle = '#56A34B';
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(6, -18 - bob);
    ctx.lineTo(0, -22 - bob);
    ctx.lineTo(1, -14 - bob);
    ctx.closePath();
    ctx.moveTo(6, -18 - bob);
    ctx.lineTo(12, -22 - bob);
    ctx.lineTo(11, -14 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7D560';
    ctx.beginPath();
    ctx.arc(6, -18 - bob, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Pineapple crown peek when Pineapple Lemon is active!
  if (options.activePower === 'pineapple') {
    ctx.fillStyle = '#4E9C45';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(4, -38 - bob);
    ctx.lineTo(2, -49 - bob);
    ctx.lineTo(8, -42 - bob);
    ctx.lineTo(11, -50 - bob);
    ctx.lineTo(14, -42 - bob);
    ctx.lineTo(18, -47 - bob);
    ctx.lineTo(15, -37 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Protective Grapefruit Shield bubble
  if (options.shieldActive) {
    ctx.fillStyle = 'rgba(244, 114, 140, 0.22)';
    ctx.strokeStyle = '#F4728C';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(2, -20, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(2, -20, 27, Math.PI * 1.15, Math.PI * 1.48);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCapybaraPlayer(
  ctx: CanvasRenderingContext2D,
  player: Player,
  time: number,
  showTag: boolean,
  isTitle: boolean
) {
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h;

  // Flicker gently during invulnerability
  if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0 && !player.bubble) {
    ctx.save();
    ctx.globalAlpha = 0.5;
  } else {
    ctx.save();
  }

  if (player.bubble) {
    // Co-op Rescue Bubble!
    const floatY = Math.sin(time * 4) * 5;
    drawCapybaraSprite(ctx, player.skin, {
      x: cx,
      y: cy + floatY,
      scale: 0.72,
      facing: player.facing,
      sleepy: true,
      time,
    });
    ctx.fillStyle = 'rgba(138, 199, 229, 0.35)';
    ctx.strokeStyle = '#FFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 16 + floatY, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const blinkPhase = (POWER_FLASH_DURATION - player.powerFlashTimer) * 10;
  const flashColor =
    player.powerFlashTimer > 0 && player.powerFlashColor && Math.floor(blinkPhase) % 2 === 0
      ? player.powerFlashColor
      : null;

  drawCapybaraSprite(ctx, player.skin, {
    x: cx,
    y: cy,
    scale: 1.12,
    facing: player.facing,
    walkPhase: player.grounded ? player.walkDist * 0.13 : 0.4,
    sleepy: player.skin === 'sleepy' && Math.abs(player.vx) < 20,
    hurt: player.hitFlash > 0,
    flashColor,
    scaleX: player.scaleX,
    scaleY: player.scaleY,
    time,
    activePower: player.activePower,
    shieldActive: player.shieldActive,
    inLava: player.inLava,
    isTitle,
  });

  // Carrying turnip above head!
  if (player.carrying?.kind === 'turnip') {
    drawTurnipShape(ctx, cx, cy - 52, 11);
  }

  // Cute ambient "z" for sleepy capybara when idling
  if (player.idleTimer > 1.8 && player.skin === 'sleepy') {
    const zOff = (time * 18) % 24;
    ctx.fillStyle = INK;
    ctx.font = '700 13px Fredoka, sans-serif';
    ctx.globalAlpha = Math.max(0, 1 - zOff / 24);
    ctx.fillText('z', cx + player.facing * 20, cy - 42 - zOff);
    ctx.globalAlpha = 1;
  }

  // Tiny P1 / P2 indicator in 2P Co-op
  if (showTag) {
    const tagBg = player.id === 1 ? '#82BFA8' : '#F07D6C';
    roundRectPath(ctx, cx - 14, cy - 68, 28, 17, 6);
    ctx.fillStyle = tagBg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '700 11px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${player.id}G`, cx, cy - 59.5);
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  ctx.save();
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (!p.active) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (p.shape === 'note') {
      ctx.fillStyle = p.color;
      ctx.font = `700 ${Math.round(p.size)}px Fredoka, sans-serif`;
      ctx.fillText('♪', p.x, p.y);
    } else if (p.shape === 'puff') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]) {
  let hasActive = false;
  for (let i = 0; i < texts.length; i++) {
    if (texts[i].active) {
      hasActive = true;
      break;
    }
  }
  if (!hasActive) return;
  ctx.save();
  ctx.font = '700 16px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  for (let i = 0; i < texts.length; i++) {
    const ft = texts[i];
    if (!ft.active) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}
