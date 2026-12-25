import { sound } from './audio';
import {
  ACTION_BUFFER_TIME,
  BASE_ACCEL,
  BASE_AIR_ACCEL,
  BASE_FRICTION,
  BASE_JUMP_VY,
  BASE_RUN_SPEED,
  BOSS_DEFS,
  CITRUS_DEFS,
  COYOTE_TIME,
  GRAVITY,
  HITSTOP_HEAVY,
  HITSTOP_KO,
  JUMP_BUFFER_TIME,
  JUMP_CUT_FACTOR,
  LAVA_ESCAPE_KICK,
  LAVA_ESCAPE_STROKE_DURATION,
  MAX_FALL_SPEED,
  PLAYER_H,
  PLAYER_W,
  POWER_FLASH_DURATION,
  SKINS,
  STORAGE_BEST_KEY,
  STORAGE_UNLOCKED_SKINS_KEY,
  STORAGE_UNLOCK_KEY,
  TILE_SIZE,
} from './constants';
import { LEVELS } from './levels';
import { renderGameWorld } from './renderer';
import {
  applyCitrusPower,
  applyDamageToPlayer,
  calculateProgressPct,
  calculateScoreGain,
  canShootPineapples,
  canSwimInLava,
  checkAllPlayersDown,
  clampDt,
  hasJumpBoost,
  isOneWayTile,
  isSolidTile,
  rectsOverlap,
  stepLavaVelocity,
  unlockSkinForLevel,
} from './rules';
import {
  BlockReward,
  CitrusType,
  Enemy,
  FloatingText,
  GameMode,
  GamePhase,
  GrassTuft,
  HudSnapshot,
  LevelDef,
  MovingPlatform,
  Particle,
  PickupItem,
  Player,
  Projectile,
  SkinId,
} from './types';

const PARTICLE_POOL_SIZE = 180;
const TEXT_POOL_SIZE = 32;

function cloneTiles(level: LevelDef): LevelDef {
  return {
    ...level,
    tiles: level.tiles.map((row) => row.slice()),
  };
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;
  private worldTime = 0;

  private phase: GamePhase = 'title';
  private mode: GameMode = '1p';
  private levelIndex = 0;
  private skinP1: SkinId = 'scarf';
  private skinP2: SkinId = 'scarf';
  private unlockedSkins: SkinId[] = ['scarf', 'papi', 'leon', 'kajtek'];
  private newlyUnlockedSkin: SkinId | null = null;
  private highestUnlocked = 3; // Allow exploring all 4 new levels right away!
  private bestScore = 0;

  private level: LevelDef = cloneTiles(LEVELS[0]);
  private players: Player[] = [];
  private enemies: Enemy[] = [];
  private tufts: GrassTuft[] = [];
  private pickups: PickupItem[] = [];
  private projectiles: Projectile[] = [];
  private platforms: MovingPlatform[] = [];
  private rewards = new Map<string, BlockReward>();
  private bossBricksBroken = 0;
  private birdSpawned = false;

  private particles: Particle[] = [];
  private particleCursor = 0;
  private floatingTexts: FloatingText[] = [];
  private textCursor = 0;

  private nextId = 1;
  private elapsed = 0;
  private damageTaken = 0;
  private maxReachedX = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private camX = 0;
  private camY = 0;
  private viewW = 1280;
  private viewH = 720;
  private toastText = '';
  private toastTimer = 0;
  private lastHudSig = '';

  private keysHeld = new Set<string>();
  private keysJustPressed = new Set<string>();
  private virtualHeld = new Set<'left' | 'right' | 'down' | 'jump' | 'action'>();
  private virtualJustPressed = new Set<'jump' | 'action'>();
  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    // Pre-allocate zero-GC pools
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#fff',
        alpha: 1,
        life: 0,
        maxLife: 1,
        gravity: 0,
        shape: 'circle',
      });
    }
    for (let i = 0; i < TEXT_POOL_SIZE; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -40,
        text: '',
        color: '#fff',
        life: 0,
        maxLife: 1,
      });
    }

    try {
      const savedBest = window.localStorage.getItem(STORAGE_BEST_KEY);
      if (savedBest) this.bestScore = Number(savedBest) || 0;
      const savedUnlock = window.localStorage.getItem(STORAGE_UNLOCK_KEY);
      if (savedUnlock) this.highestUnlocked = Math.max(3, Number(savedUnlock) || 3);
      const savedSkins = window.localStorage.getItem(STORAGE_UNLOCKED_SKINS_KEY);
      if (savedSkins) {
        const parsed = JSON.parse(savedSkins);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((id): id is SkinId => typeof id === 'string' && id in SKINS);
          this.unlockedSkins = Array.from(new Set<SkinId>(['scarf', 'papi', 'leon', 'kajtek', ...valid]));
        }
      }
    } catch {
      // Ignore storage access issues
    }

    this.loadLevel(0, 'title');
    this.bindEvents();
    this.handleResize();
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearInputs);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas.parentElement || this.canvas);
    } else {
      window.addEventListener('resize', this.handleResize);
    }
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    sound.stopMusic();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearInputs);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    } else {
      window.removeEventListener('resize', this.handleResize);
    }
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      if (!document.hidden) {
        const dt = clampDt(rawDt);
        this.update(dt);
        this.render();
        this.keysJustPressed.clear();
        this.virtualJustPressed.clear();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private handleResize = () => {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(320, height);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private clearInputs = () => {
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.virtualHeld.clear();
    this.virtualJustPressed.clear();
  };

  setVirtualInput(action: 'left' | 'right' | 'down' | 'jump' | 'action', pressed: boolean) {
    if (pressed) {
      const wasHeld = this.virtualHeld.has(action);
      this.virtualHeld.add(action);
      if (!wasHeld && (action === 'jump' || action === 'action')) {
        this.virtualJustPressed.add(action);
      }
      sound.unlock();
    } else {
      this.virtualHeld.delete(action);
    }
  }

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
      ].includes(code)
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      this.keysJustPressed.add(code);
    }
    this.keysHeld.add(code);

    if (e.repeat) return;

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startGame();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing') {
        this.setPaused(true);
      } else if (this.phase === 'paused') {
        this.setPaused(false);
      }
      return;
    }

    if (code === 'KeyR' && (this.phase === 'playing' || this.phase === 'paused')) {
      this.restartLevel();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  // --- Public UI controls ---
  setMode(mode: GameMode) {
    this.mode = mode;
    if (this.phase === 'title') {
      this.loadLevel(this.levelIndex, 'title');
    } else {
      this.emitHud();
    }
  }

  setSkin(playerId: 1 | 2, skin: SkinId) {
    if (!this.unlockedSkins.includes(skin)) return;
    if (playerId === 1) this.skinP1 = skin;
    else this.skinP2 = skin;
    for (const p of this.players) {
      if (p.id === playerId) p.skin = skin;
    }
    this.emitHud();
  }

  selectLevel(index: number) {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = clamped;
    this.loadLevel(clamped, this.phase === 'title' ? 'title' : 'playing');
  }

  startGame(levelIdx?: number) {
    sound.unlock();
    const target = levelIdx !== undefined ? levelIdx : this.levelIndex;
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, target));
    this.clearInputs();
    this.loadLevel(this.levelIndex, 'playing');
    sound.startMusic(this.level.theme);
    this.canvas.focus?.();
  }

  restartLevel() {
    sound.unlock();
    this.clearInputs();
    this.loadLevel(this.levelIndex, 'playing');
    sound.startMusic(this.level.theme);
  }

  nextLevel() {
    const next = (this.levelIndex + 1) % LEVELS.length;
    this.startGame(next);
  }

  goToTitle() {
    sound.stopMusic();
    this.clearInputs();
    this.loadLevel(this.levelIndex, 'title');
  }

  setPaused(paused: boolean) {
    if (paused && this.phase === 'playing') {
      this.phase = 'paused';
      sound.stopMusic();
      this.syncBodyState();
      this.emitHud();
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      this.clearInputs();
      sound.startMusic(this.level.theme);
      this.syncBodyState();
      this.emitHud();
    }
  }

  toggleMute() {
    sound.unlock();
    const muted = sound.toggleMute();
    if (!muted && this.phase === 'playing') {
      sound.startMusic(this.level.theme);
    }
    this.emitHud();
  }

  toggleMusic() {
    sound.unlock();
    const enabled = sound.toggleMusic();
    if (enabled && this.phase === 'playing') {
      sound.startMusic(this.level.theme);
    }
    this.emitHud();
  }

  private syncBodyState() {
    const stateAttr =
      this.phase === 'victory' || this.phase === 'defeat' ? 'gameover' : this.phase;
    document.body.dataset.state = stateAttr;
    if (this.phase === 'victory' || this.phase === 'defeat') {
      document.body.dataset.outcome = this.phase;
    } else {
      delete document.body.dataset.outcome;
    }
  }

  private loadLevel(index: number, phase: GamePhase) {
    this.level = cloneTiles(LEVELS[index]);
    this.phase = phase;
    this.elapsed = 0;
    this.damageTaken = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.toastText = '';
    this.toastTimer = 0;
    this.newlyUnlockedSkin = null;
    this.pickups = [];
    this.projectiles = [];
    this.enemies = [];
    this.tufts = [];
    this.platforms = [];
    this.rewards.clear();
    this.bossBricksBroken = 0;
    this.birdSpawned = false;

    for (const p of this.particles) p.active = false;
    for (const t of this.floatingTexts) t.active = false;

    this.players = [this.makePlayer(1, this.skinP1, this.level.spawnP1)];
    if (this.mode === '2p') {
      this.players.push(this.makePlayer(2, this.skinP2, this.level.spawnP2));
    }
    this.maxReachedX = this.players[0].x;

    // Grass tufts
    this.level.tufts.forEach((t, idx) => {
      const runDrift = phase === 'playing' ? (Math.random() - 0.5) * 22 : 0;
      this.tufts.push({
        id: `tuft-${idx}`,
        x: (t.col + 0.5) * TILE_SIZE + runDrift,
        y: (t.row + 1) * TILE_SIZE,
        content: t.content,
        plucked: false,
        swayPhase: idx * 0.9,
      });
    });

    // Block rewards
    for (const r of this.level.rewards) {
      this.rewards.set(`${r.col},${r.row}`, {
        col: r.col,
        row: r.row,
        content: r.content,
        used: false,
        bumpOffset: 0,
      });
    }

    // Floating coins / cherries
    for (const c of this.level.coins) {
      const runDrift = phase === 'playing' ? (Math.random() - 0.5) * 28 : 0;
      this.pickups.push({
        id: this.nextId++,
        kind: c.kind || 'coin',
        x: c.col * TILE_SIZE + 10 + runDrift,
        y: c.row * TILE_SIZE + 10,
        vx: 0,
        vy: 0,
        w: 28,
        h: 28,
        bobPhase: c.col * 0.5,
        grounded: true,
        ttl: 9999,
      });
    }

    // Placed citrus power-ups (e.g. Lava Tangerines before the volcanic lakes!)
    for (const pk of this.level.pickups) {
      this.pickups.push({
        id: this.nextId++,
        kind: pk.kind,
        x: pk.col * TILE_SIZE + 8,
        y: pk.row * TILE_SIZE + 4,
        vx: 0,
        vy: 0,
        w: 32,
        h: 32,
        bobPhase: pk.col * 0.7,
        grounded: true,
        ttl: 9999,
      });
    }

    // Enemies
    for (const e of this.level.enemies) {
      const isBoss = e.kind === 'boss';
      const isFlyingEnemy = e.kind === 'swooper' || e.kind === 'ghost' || e.kind === 'crow' || e.kind === 'facelessShadow';
      const w = isBoss ? 68 : 36;
      const h = isBoss ? 76 : 36;
      const runDrift = phase === 'playing' && !isBoss ? (Math.random() - 0.5) * 28 : 0;
      const x = e.col * TILE_SIZE + (TILE_SIZE - w) / 2 + runDrift;
      const facing = phase === 'playing' && !isBoss && Math.random() < 0.5 ? 1 : -1;
      const y = (e.row + 1) * TILE_SIZE - h + (isFlyingEnemy ? TILE_SIZE * 2 : 0);
      this.enemies.push({
        id: this.nextId++,
        kind: e.kind,
        bossId: e.bossId ?? (isBoss ? this.level.bossId ?? 'vampire' : undefined),
        x,
        y,
        w,
        h,
        vx: isBoss ? -55 : facing * 62,
        vy: 0,
        hp: isBoss ? 6 : 1,
        maxHp: isBoss ? 6 : 1,
        facing,
        grounded: false,
        homeX: x,
        homeY: y,
        patrolRange: (e.patrolRange ?? 3) * TILE_SIZE,
        state: 'patrol',
        timer: 0,
        hitFlash: 0,
        walkDist: 0,
        carriedBy: null,
      });
    }

    // Moving platforms
    this.level.movingPlatforms.forEach((mp, idx) => {
      this.platforms.push({
        id: `mp-${idx}`,
        x: mp.col * TILE_SIZE,
        y: mp.row * TILE_SIZE,
        w: mp.widthTiles * TILE_SIZE,
        h: 18,
        startX: mp.col * TILE_SIZE,
        startY: mp.row * TILE_SIZE,
        endX: mp.endCol * TILE_SIZE,
        endY: mp.endRow * TILE_SIZE,
        speed: mp.speed,
        phase: idx * 1.1 + (phase === 'playing' ? Math.random() * Math.PI * 2 : 0),
        vx: 0,
        vy: 0,
      });
    });

    // Set initial camera framing anchored neatly to ground floor
    this.camX = 0;
    this.camY = Math.min(0, this.level.rows * TILE_SIZE - this.viewH);

    this.syncBodyState();
    this.emitHud();
  }

  private makePlayer(id: 1 | 2, skin: SkinId, spawn: { col: number; row: number }): Player {
    return {
      id,
      skin,
      x: spawn.col * TILE_SIZE,
      y: (spawn.row + 2) * TILE_SIZE - PLAYER_H,
      w: PLAYER_W,
      h: PLAYER_H,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: 3,
      maxHp: 3,
      grounded: false,
      inLava: false,
      inWater: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      lavaStrokeTimer: 0,
      actionBufferTimer: 0,
      doubleJumpUsed: false,
      invulnTimer: 0,
      hitFlash: 0,
      walkDist: 0,
      scaleX: 1,
      scaleY: 1,
      idleTimer: 0,
      activePower: null,
      powerTimer: 0,
      powerMaxDuration: 0,
      powerFlashTimer: 0,
      powerFlashColor: null,
      shieldActive: false,
      shootCooldown: 0,
      pluckTimer: 0,
      carrying: null,
      bubble: false,
      bubbleTimer: 0,
      coins: 0,
      cherries: 0,
      score: 0,
      combo: 0,
      comboTimer: 0,
      reachedGoal: false,
      alive: true,
    };
  }

  private showToast(text: string, duration = 2.4) {
    this.toastText = text;
    this.toastTimer = duration;
    this.emitHud();
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    shape: Particle['shape'] = 'circle',
    speed = 140,
    gravity = 360,
    size = 5
  ) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.75) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - speed * 0.25;
      p.size = size * (0.7 + Math.random() * 0.6);
      p.color = color;
      p.alpha = 1;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.gravity = gravity;
      p.shape = shape;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color = '#FFF5C2') {
    const ft = this.floatingTexts[this.textCursor];
    this.textCursor = (this.textCursor + 1) % TEXT_POOL_SIZE;
    ft.active = true;
    ft.x = x;
    ft.y = y;
    ft.vy = -52;
    ft.text = text;
    ft.color = color;
    ft.maxLife = 0.9;
    ft.life = 0.9;
  }

  private readPlayerInput(playerId: 1 | 2) {
    if (this.mode === '1p') {
      const left = this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') || this.virtualHeld.has('left');
      const right = this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') || this.virtualHeld.has('right');
      const up = this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp');
      const down = this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') || this.virtualHeld.has('down');
      const jumpHeld =
        this.keysHeld.has('Space') ||
        this.keysHeld.has('KeyW') ||
        this.keysHeld.has('ArrowUp') ||
        this.virtualHeld.has('jump');
      const jumpPressed =
        this.keysJustPressed.has('Space') ||
        this.keysJustPressed.has('KeyW') ||
        this.keysJustPressed.has('ArrowUp') ||
        this.virtualJustPressed.has('jump');
      const actionPressed =
        this.keysJustPressed.has('KeyE') ||
        this.keysJustPressed.has('KeyF') ||
        this.keysJustPressed.has('ShiftLeft') ||
        this.keysJustPressed.has('ShiftRight') ||
        this.keysJustPressed.has('Enter') ||
        this.keysJustPressed.has('Slash') ||
        this.keysJustPressed.has('KeyX') ||
        this.virtualJustPressed.has('action');
      return {
        moveX: (right ? 1 : 0) - (left ? 1 : 0),
        moveY: (down ? 1 : 0) - (up ? 1 : 0),
        jumpHeld,
        jumpPressed,
        actionPressed,
      };
    }

    if (playerId === 1) {
      const left = this.keysHeld.has('KeyA') || this.virtualHeld.has('left');
      const right = this.keysHeld.has('KeyD') || this.virtualHeld.has('right');
      const up = this.keysHeld.has('KeyW');
      const down = this.keysHeld.has('KeyS') || this.virtualHeld.has('down');
      const jumpHeld = this.keysHeld.has('Space') || this.keysHeld.has('KeyW') || this.virtualHeld.has('jump');
      const jumpPressed =
        this.keysJustPressed.has('Space') ||
        this.keysJustPressed.has('KeyW') ||
        this.virtualJustPressed.has('jump');
      const actionPressed =
        this.keysJustPressed.has('KeyE') ||
        this.keysJustPressed.has('KeyF') ||
        this.keysJustPressed.has('ShiftLeft') ||
        this.virtualJustPressed.has('action');
      return {
        moveX: (right ? 1 : 0) - (left ? 1 : 0),
        moveY: (down ? 1 : 0) - (up ? 1 : 0),
        jumpHeld,
        jumpPressed,
        actionPressed,
      };
    }

    const left = this.keysHeld.has('ArrowLeft');
    const right = this.keysHeld.has('ArrowRight');
    const up = this.keysHeld.has('ArrowUp');
    const down = this.keysHeld.has('ArrowDown');
    const jumpHeld = this.keysHeld.has('ArrowUp');
    const jumpPressed = this.keysJustPressed.has('ArrowUp');
    const actionPressed =
      this.keysJustPressed.has('Enter') ||
      this.keysJustPressed.has('Slash') ||
      this.keysJustPressed.has('ShiftRight');
    return {
      moveX: (right ? 1 : 0) - (left ? 1 : 0),
      moveY: (down ? 1 : 0) - (up ? 1 : 0),
      jumpHeld,
      jumpPressed,
      actionPressed,
    };
  }

  private update(dt: number) {
    this.worldTime += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastText = '';
        this.emitHud();
      }
    }

    // Update particles & floating texts even during hitstop
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.phase === 'title') {
      // Gentle living world animation on title screen, framed low so sky cards stay clear
      this.camX = Math.sin(this.worldTime * 0.22) * 28 + 28;
      this.camY = Math.min(0, this.level.rows * TILE_SIZE - this.viewH);
      for (const p of this.players) {
        p.idleTimer += dt;
        if (Math.random() < dt * 0.5 && p.skin === 'dj') {
          this.spawnParticles(p.x + p.w / 2, p.y - 6, 1, '#2C1A12', 'note', 42, -28, 15);
        }
      }
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // Decay block bump animations
    for (const r of this.rewards.values()) {
      if (r.bumpOffset > 0) {
        r.bumpOffset = Math.max(0, r.bumpOffset - dt * 65);
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.elapsed += dt;

    // 1. Update moving platforms
    this.updatePlatforms(dt);

    // 2. Update players
    for (const player of this.players) {
      this.updatePlayer(player, dt);
    }

    // 3. Co-op rescue bubble touch check
    if (this.mode === '2p') {
      for (const p of this.players) {
        if (!p.bubble) continue;
        const partner = this.players.find((o) => o.id !== p.id && o.alive && !o.bubble);
        if (partner) {
          // Gently float bubble toward active partner
          const tx = partner.x;
          const ty = partner.y - 54;
          p.x += (tx - p.x) * Math.min(1, dt * 2.2);
          p.y += (ty - p.y) * Math.min(1, dt * 2.2);
          if (rectsOverlap(p, partner)) {
            p.bubble = false;
            p.hp = 2;
            p.invulnTimer = 2.0;
            sound.playRevive();
            this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 16, '#8AC7E5', 'puff', 150, 40, 7);
            this.spawnFloatingText(p.x + p.w / 2, p.y - 10, 'Uratowany!', '#8AC7E5');
          }
        }
      }
    }

    // 4. Update pickups
    this.updatePickups(dt);

    // 5. Update projectiles
    this.updateProjectiles(dt);

    // 6. Update enemies
    this.updateEnemies(dt);

    // 7. Update camera
    this.updateCamera(dt);

    // 8. Check win / loss
    this.checkEndConditions();

    // 9. Throttled & dirty-checked HUD snapshot update (max 10 Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updatePlatforms(dt: number) {
    for (const plat of this.platforms) {
      const prevX = plat.x;
      const prevY = plat.y;
      plat.phase += dt * plat.speed;
      const t = (Math.sin(plat.phase) + 1) * 0.5;
      plat.x = plat.startX + (plat.endX - plat.startX) * t;
      plat.y = plat.startY + (plat.endY - plat.startY) * t;
      plat.vx = dt > 0 ? (plat.x - prevX) / dt : 0;
      plat.vy = dt > 0 ? (plat.y - prevY) / dt : 0;
    }
  }

  private updatePlayer(p: Player, dt: number) {
    if (!p.alive || p.bubble) return;

    const input = this.readPlayerInput(p.id);
    const skin = SKINS[p.skin];

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.powerFlashTimer > 0) {
      p.powerFlashTimer = Math.max(0, p.powerFlashTimer - dt);
      if (p.powerFlashTimer <= 0) p.powerFlashColor = null;
    }
    if (p.shootCooldown > 0) p.shootCooldown = Math.max(0, p.shootCooldown - dt);
    if (p.comboTimer > 0) {
      p.comboTimer -= dt;
      if (p.comboTimer <= 0) p.combo = 0;
    }

    // Power timer countdown
    if (p.activePower && p.activePower !== 'shield') {
      p.powerTimer -= dt;
      if (p.powerTimer <= 0) {
        p.activePower = p.shieldActive ? 'shield' : null;
        p.powerTimer = p.shieldActive ? 30 : 0;
      }
    }

    // Spring squash & stretch back to (1, 1)
    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);

    if (input.jumpPressed) p.jumpBufferTimer = JUMP_BUFFER_TIME;
    else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    if (!input.jumpPressed) p.lavaStrokeTimer = Math.max(0, p.lavaStrokeTimer - dt);

    if (input.actionPressed) p.actionBufferTimer = ACTION_BUFFER_TIME;
    else p.actionBufferTimer = Math.max(0, p.actionBufferTimer - dt);

    if (p.grounded) {
      p.coyoteTimer = COYOTE_TIME;
      p.doubleJumpUsed = false;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    // Check liquid tiles around center
    const centerTile = this.getTileAtWorld(p.x + p.w / 2, p.y + p.h * 0.65);
    const feetTile = this.getTileAtWorld(p.x + p.w / 2, p.y + p.h - 4);
    const wasInLava = p.inLava;
    const wasInWater = p.inWater;
    p.inLava = centerTile === 'lava' || feetTile === 'lava';
    p.inWater = centerTile === 'water' || feetTile === 'water';
    if (input.jumpPressed && p.inLava && canSwimInLava(p)) {
      p.lavaStrokeTimer = LAVA_ESCAPE_STROKE_DURATION;
      p.vy = Math.min(p.vy, LAVA_ESCAPE_KICK);
      p.jumpBufferTimer = 0;
    }

    // Entering lava logic!
    if (p.inLava) {
      if (canSwimInLava(p)) {
        if (!wasInLava) {
          sound.playSplash();
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 10, '#FFBE3B', 'circle', 130, 200, 5);
          p.lavaStrokeTimer = Math.max(p.lavaStrokeTimer, 0.6);
          p.vy = Math.min(p.vy, -245);
        }
        const swimUp = input.jumpHeld || input.moveY < 0 || p.lavaStrokeTimer > 0;
        const next = stepLavaVelocity(p.vx, p.vy, input.moveX, swimUp ? -1 : input.moveY, dt);
        p.vx = next.vx;
        p.vy = next.vy;
        if (p.lavaStrokeTimer > 0) p.vy = Math.min(p.vy, LAVA_ESCAPE_KICK * 0.72);
        if (input.moveX !== 0) p.facing = input.moveX > 0 ? 1 : -1;
        if (Math.random() < dt * 9) {
          this.spawnParticles(p.x + p.w / 2, p.y + p.h * 0.6, 1, '#FFD15C', 'circle', 60, -80, 3.5);
        }
      } else {
        // Unprotected in lava: bounce upward & hurt once
        this.hurtPlayer(p, 1, true);
        p.vy = -520;
        p.vx = (p.facing === 1 ? -1 : 1) * 140;
      }
    } else {
      // Standard land / air / water physics
      const shieldBoost = p.shieldActive ? 1.12 : 1.0;
      const maxSpeed = BASE_RUN_SPEED * skin.speedBonus * shieldBoost * (p.inWater ? 0.78 : 1);
      const accel = p.grounded ? BASE_ACCEL : BASE_AIR_ACCEL;

      if (input.moveX !== 0) {
        p.facing = input.moveX > 0 ? 1 : -1;
        p.vx += input.moveX * accel * dt;
        p.vx = Math.max(-maxSpeed, Math.min(maxSpeed, p.vx));
        p.idleTimer = 0;
      } else {
        p.idleTimer += dt;
        const drop = BASE_FRICTION * dt;
        if (Math.abs(p.vx) <= drop) p.vx = 0;
        else p.vx -= Math.sign(p.vx) * drop;
      }

      if (p.inWater && !wasInWater) {
        sound.playSplash();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, 8, '#A9E2F7', 'circle', 110, 220, 4);
      }

      // Jump (coyote + buffered + double jump with Jump Orange!)
      if (p.jumpBufferTimer > 0) {
        if (p.coyoteTimer > 0 || p.inWater) {
          const boost = hasJumpBoost(p) ? 1.09 : 1.0;
          p.vy = BASE_JUMP_VY * skin.jumpBonus * boost * (p.inWater ? 0.76 : 1);
          p.grounded = false;
          p.coyoteTimer = 0;
          p.jumpBufferTimer = 0;
          p.scaleX = 0.84;
          p.scaleY = 1.19;
          sound.playJump(false);
          this.spawnParticles(p.x + p.w / 2, p.y + p.h, 5, '#FFF5D6', 'puff', 90, 90, 5);
        } else if (hasJumpBoost(p) && !p.doubleJumpUsed) {
          p.vy = BASE_JUMP_VY * 0.94;
          p.doubleJumpUsed = true;
          p.jumpBufferTimer = 0;
          p.scaleX = 0.82;
          p.scaleY = 1.22;
          sound.playJump(true);
          this.spawnParticles(p.x + p.w / 2, p.y + p.h, 9, '#FFD08A', 'circle', 130, 80, 5);
        }
      }

      // Variable jump height cut
      if (!input.jumpHeld && p.vy < -180 && !p.inWater && p.lavaStrokeTimer <= 0) {
        p.vy *= Math.pow(JUMP_CUT_FACTOR, dt * 10);
      }

      // Flutter glide when holding jump while falling with Pomarańcza Skoku
      let grav = p.inWater ? GRAVITY * 0.42 : GRAVITY;
      if (hasJumpBoost(p) && input.jumpHeld && p.vy > 40) {
        grav *= 0.28;
      }
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + grav * dt);
    }

    // Action button: throw carried turnip -> pluck grass tuft -> shoot pineapple!
    if (p.actionBufferTimer > 0) {
      if (p.carrying) {
        this.throwCarried(p);
        p.actionBufferTimer = 0;
      } else if (this.tryPluckTuft(p)) {
        p.actionBufferTimer = 0;
      } else if (canShootPineapples(p) && p.shootCooldown <= 0) {
        this.shootPineapple(p);
        p.actionBufferTimer = 0;
      }
    }

    // Move & collide X
    p.x += p.vx * dt;
    this.resolveCollisionsX(p);

    // Move & collide Y
    const wasGrounded = p.grounded;
    p.grounded = false;
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    this.resolveCollisionsY(p, prevBottom, input.moveY > 0);

    // Landing squash juice
    if (p.grounded && !wasGrounded) {
      p.scaleX = 1.2;
      p.scaleY = 0.8;
      this.spawnParticles(p.x + p.w / 2, p.y + p.h, 4, '#EFE0BE', 'puff', 70, 40, 4.5);
    }

    if (p.grounded && Math.abs(p.vx) > 25) {
      p.walkDist += Math.abs(p.vx) * dt;
    }

    // Ambient DJ notes while running/idling
    if (p.skin === 'dj' && Math.random() < dt * 0.6) {
      this.spawnParticles(p.x + p.w / 2, p.y - 6, 1, '#2C1A12', 'note', 42, -25, 14);
    }

    // Pitfall safety
    if (p.y > this.level.rows * TILE_SIZE + 80) {
      this.hurtPlayer(p, 1, true);
      if (p.alive && !p.bubble) {
        p.x = Math.max(TILE_SIZE * 2, p.x - TILE_SIZE * 3);
        p.y = Math.max(TILE_SIZE * 2, this.level.spawnP1.row * TILE_SIZE - 48);
        p.vy = -220;
      }
    }

    // Progress tracking
    if (p.x > this.maxReachedX) {
      this.maxReachedX = p.x;
    }

    // Exit archway goal check!
    const gx = this.level.goal.col * TILE_SIZE;
    const gy = this.level.goal.row * TILE_SIZE;
    if (
      rectsOverlap(p, { x: gx - 16, y: gy - 12, w: 68, h: TILE_SIZE * 2 + 12 })
    ) {
      const bossAlive = this.level.hasBoss && this.enemies.some((e) => e.kind === 'boss' && e.state !== 'ko');
      if (bossAlive) {
        if (this.toastTimer <= 0) {
          const boss = this.enemies.find((e) => e.kind === 'boss' && e.state !== 'ko');
          const bossName = BOSS_DEFS[boss?.bossId ?? this.level.bossId ?? 'vampire'].name;
          this.showToast(`Pokonaj ${bossName}, aby otworzyć bramę!`);
        }
      } else {
        this.triggerVictory();
      }
    }
  }

  private tryPluckTuft(p: Player): boolean {
    for (const tuft of this.tufts) {
      if (tuft.plucked) continue;
      const dist = Math.hypot(p.x + p.w / 2 - tuft.x, p.y + p.h - tuft.y);
      if (dist < 44) {
        tuft.plucked = true;
        sound.playPluck();
        this.spawnParticles(tuft.x, tuft.y - 12, 8, '#7BC25C', 'circle', 130, 260, 4.5);
        p.scaleX = 0.85;
        p.scaleY = 1.18;

        if (tuft.content === 'turnip') {
          p.carrying = { kind: 'turnip' };
          this.spawnFloatingText(tuft.x, tuft.y - 36, 'Rzepa!', '#FFF5C2');
        } else if (tuft.content === 'coin') {
          p.coins += 5;
          p.score += 250;
          sound.playCoin();
          this.spawnParticles(tuft.x, tuft.y - 18, 10, '#F7D560', 'circle', 160, 320, 5);
          this.spawnFloatingText(tuft.x, tuft.y - 36, '+5 Monet', '#F7D560');
        } else {
          // Spawn citrus power-up or heart!
          this.pickups.push({
            id: this.nextId++,
            kind: tuft.content,
            x: tuft.x - 16,
            y: tuft.y - 44,
            vx: (Math.random() - 0.5) * 80,
            vy: -260,
            w: 32,
            h: 32,
            bobPhase: 0,
            grounded: false,
            ttl: 30,
          });
        }
        return true;
      }
    }
    return false;
  }

  private throwCarried(p: Player) {
    if (!p.carrying) return;
    sound.playThrow();
    this.projectiles.push({
      id: this.nextId++,
      kind: 'turnip',
      ownerId: p.id,
      x: p.x + p.w / 2 + p.facing * 20,
      y: p.y + 12,
      vx: p.facing * 430 + p.vx * 0.25,
      vy: -220,
      radius: 12,
      spin: 0,
      bounces: 1,
      ttl: 2.2,
    });
    p.carrying = null;
    p.scaleX = 1.15;
    p.scaleY = 0.88;
  }

  private shootPineapple(p: Player) {
    p.shootCooldown = 0.34;
    sound.playPineapple();
    const spawnX = p.x + p.w / 2 + p.facing * 22;
    const spawnY = p.y + p.h * 0.48;
    this.projectiles.push({
      id: this.nextId++,
      kind: 'pineapple',
      ownerId: p.id,
      x: spawnX,
      y: spawnY,
      vx: p.facing * 490 + p.vx * 0.2,
      vy: -135,
      radius: 13,
      spin: 0,
      bounces: 2,
      ttl: 2.5,
    });
    p.scaleX = 0.88;
    p.scaleY = 1.12;
    this.spawnParticles(spawnX, spawnY, 6, '#F8D947', 'circle', 120, 120, 4);
  }

  private resolveCollisionsX(p: Player) {
    const startCol = Math.max(0, Math.floor(p.x / TILE_SIZE));
    const endCol = Math.min(this.level.cols - 1, Math.floor((p.x + p.w) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor((p.y + 2) / TILE_SIZE));
    const endRow = Math.min(this.level.rows - 1, Math.floor((p.y + p.h - 2) / TILE_SIZE));

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        if (!isSolidTile(this.level.tiles[r][c])) continue;
        const tx = c * TILE_SIZE;
        const ty = r * TILE_SIZE;
        if (rectsOverlap(p, { x: tx, y: ty, w: TILE_SIZE, h: TILE_SIZE })) {
          if (p.vx > 0) {
            p.x = tx - p.w;
            p.vx = 0;
          } else if (p.vx < 0) {
            p.x = tx + TILE_SIZE;
            p.vx = 0;
          }
        }
      }
    }
    p.x = Math.max(0, Math.min(this.level.cols * TILE_SIZE - p.w, p.x));
  }

  private resolveCollisionsY(p: Player, prevBottom: number, dropThrough: boolean) {
    const startCol = Math.max(0, Math.floor((p.x + 3) / TILE_SIZE));
    const endCol = Math.min(this.level.cols - 1, Math.floor((p.x + p.w - 3) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(p.y / TILE_SIZE));
    const endRow = Math.min(this.level.rows - 1, Math.floor((p.y + p.h) / TILE_SIZE));

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tile = this.level.tiles[r][c];
        const tx = c * TILE_SIZE;
        const ty = r * TILE_SIZE;

        if (isOneWayTile(tile)) {
          if (!dropThrough && p.vy >= 0 && prevBottom <= ty + 14 && p.y + p.h >= ty) {
            p.y = ty - p.h;
            p.vy = 0;
            p.grounded = true;
          }
          continue;
        }

        if (!isSolidTile(tile)) continue;

        if (rectsOverlap(p, { x: tx, y: ty, w: TILE_SIZE, h: TILE_SIZE })) {
          if (p.vy >= 0 && prevBottom <= ty + 20) {
            p.y = ty - p.h;
            p.vy = 0;
            p.grounded = true;
          } else if (p.vy < 0) {
            p.y = ty + TILE_SIZE;
            p.vy = 0;
            this.hitBlockFromBelow(p, c, r);
          }
        }
      }
    }

    // Moving platforms (one-way ride!)
    for (const plat of this.platforms) {
      if (
        p.vy >= 0 &&
        prevBottom <= plat.y + 14 &&
        p.x + p.w > plat.x + 2 &&
        p.x < plat.x + plat.w - 2 &&
        p.y + p.h >= plat.y
      ) {
        p.y = plat.y - p.h;
        p.vy = 0;
        p.grounded = true;
        p.x += plat.vx * (1 / 60);
      }
    }
  }

  private hitBlockFromBelow(p: Player, col: number, row: number) {
    const tile = this.level.tiles[row]?.[col];
    if (tile === 'brick') {
      this.level.tiles[row][col] = 'crackedBrick';
      this.spawnParticles(col * TILE_SIZE + 24, row * TILE_SIZE + 24, 5, '#E7A47A', 'circle', 90, 160, 3.5);
      return;
    }
    if (tile === 'crackedBrick') {
      this.level.tiles[row][col] = 'empty';
      sound.playKo();
      this.spawnParticles(col * TILE_SIZE + 24, row * TILE_SIZE + 24, 10, '#C98250', 'circle', 150, 300, 5);

      const bossAlive = this.level.hasBoss && this.enemies.some((e) => e.kind === 'boss' && e.state !== 'ko');
      const arenaStart = this.level.bossArenaStartCol;
      const inBossArena = arenaStart !== undefined && p.x + p.w / 2 >= arenaStart * TILE_SIZE;
      if (bossAlive && inBossArena && !this.birdSpawned) {
        this.bossBricksBroken += 1;
        if (this.bossBricksBroken >= 3) {
          this.birdSpawned = true;
          this.pickups.push({
            id: this.nextId++,
            kind: 'bird',
            x: col * TILE_SIZE + 8,
            y: (row - 1) * TILE_SIZE + 4,
            vx: p.facing * 85,
            vy: -220,
            w: 36,
            h: 36,
            bobPhase: 0,
            grounded: false,
            ttl: 9999,
          });
          this.showToast('Zyzio czeka — zbierz ptaka!', 2.4);
        } else {
          this.showToast(`Cegły: ${this.bossBricksBroken}/3`, 1.2);
        }
      }
    } else if (tile === 'citrusBlock') {
      const key = `${col},${row}`;
      const reward = this.rewards.get(key);
      this.level.tiles[row][col] = 'usedBlock';
      if (reward) {
        reward.used = true;
        reward.bumpOffset = 14;
      }
      sound.playPowerUp();
      const spawnKind = reward ? reward.content : 'pineapple';
      this.pickups.push({
        id: this.nextId++,
        kind: spawnKind,
        x: col * TILE_SIZE + 8,
        y: (row - 1) * TILE_SIZE + 4,
        vx: p.facing * 115,
        vy: -265,
        w: 32,
        h: 32,
        bobPhase: 0,
        grounded: false,
        ttl: 30,
        roll: true,
        rollStopY: row * TILE_SIZE,
      });
      this.spawnParticles(col * TILE_SIZE + 24, row * TILE_SIZE, 10, '#FFD15C', 'circle', 130, 180, 5);
    } else if (tile === 'pow') {
      this.level.tiles[row][col] = 'usedBlock';
      sound.playPow();
      this.trauma = Math.min(1, this.trauma + 0.75);
      this.hitstopTimer = HITSTOP_HEAVY;
      let hitCount = 0;
      for (const e of this.enemies) {
        if (e.state === 'ko' || e.kind === 'boss') continue;
        if (Math.abs(e.x - col * TILE_SIZE) < 520) {
          this.koEnemy(e, p);
          hitCount++;
        }
      }
      this.spawnFloatingText(col * TILE_SIZE + 24, row * TILE_SIZE - 16, hitCount > 0 ? `POW! ×${hitCount}` : 'POW!', '#8AC7E5');
    } else if (tile === 'crate') {
      this.level.tiles[row][col] = 'empty';
      sound.playKo();
      this.spawnParticles(col * TILE_SIZE + 24, row * TILE_SIZE + 24, 12, '#E0A96D', 'puff', 170, 320, 6);
    }
  }

  private updatePickups(dt: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.ttl -= dt;
      if (item.ttl <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }

      if (!item.grounded) {
        item.x += item.vx * dt;

        // Keep rolling items inside level bounds and bounce off side walls
        if (item.roll) {
          const probeX = item.vx >= 0 ? item.x + item.w : item.x;
          const sideTile = this.getTileAtWorld(probeX, item.y + item.h * 0.5);
          if (isSolidTile(sideTile) || item.x < 0 || item.x + item.w > this.level.cols * TILE_SIZE) {
            item.vx = -item.vx;
            item.x = Math.max(0, Math.min(this.level.cols * TILE_SIZE - item.w, item.x));
          }
        }

        const belowCenter = this.getTileAtWorld(item.x + item.w / 2, item.y + item.h + 1);
        const onSurface = isSolidTile(belowCenter) || isOneWayTile(belowCenter);

        if (item.roll && onSurface && item.vy >= 0) {
          item.y = Math.floor((item.y + item.h + 1) / TILE_SIZE) * TILE_SIZE - item.h;
          item.vy = 0;
          // Once the item has dropped below the brick row it spawned from, settle it cleanly on the ground!
          if (item.rollStopY !== undefined && item.y + item.h > item.rollStopY + 8) {
            item.vx = 0;
            item.grounded = true;
            item.roll = false;
          }
        } else {
          item.vy += GRAVITY * 0.75 * dt;
          item.y += item.vy * dt;
          const below = this.getTileAtWorld(item.x + item.w / 2, item.y + item.h);
          if ((isSolidTile(below) || isOneWayTile(below)) && item.vy >= 0) {
            item.y = Math.floor((item.y + item.h) / TILE_SIZE) * TILE_SIZE - item.h;
            item.vy = 0;
            if (item.roll && item.rollStopY !== undefined && item.y + item.h <= item.rollStopY + 8) {
              // Still atop the crate/brick row — keep sliding off the edge so the player can grab it!
            } else {
              item.vx = 0;
              item.grounded = true;
              item.roll = false;
            }
          }
        }
      }

      for (const p of this.players) {
        if (!p.alive || p.bubble) continue;
        if (rectsOverlap(p, item)) {
          this.collectPickup(p, item);
          this.pickups.splice(i, 1);
          break;
        }
      }
    }
  }

  private collectPickup(p: Player, item: PickupItem) {
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;

    if (item.kind === 'coin') {
      p.coins += 1;
      p.score += 50;
      sound.playCoin();
      this.spawnParticles(cx, cy, 5, '#F7D560', 'circle', 90, 80, 4);
    } else if (item.kind === 'cherry') {
      p.cherries += 1;
      p.score += 150;
      sound.playCoin();
      this.spawnParticles(cx, cy, 7, '#DF4B57', 'circle', 110, 110, 4.5);
      this.spawnFloatingText(cx, cy - 12, '+150', '#FFD2D6');
    } else if (item.kind === 'heart') {
      p.hp = Math.min(p.maxHp, p.hp + 1);
      p.score += 200;
      sound.playPowerUp();
      this.spawnParticles(cx, cy, 10, '#F06A78', 'circle', 120, 60, 5);
      this.spawnFloatingText(cx, cy - 12, '+1 Serce', '#FFB0BA');
    } else if (item.kind === 'turnip') {
      p.score += 100;
      sound.playPluck();
    } else if (item.kind === 'bird') {
      const boss = this.enemies.find((e) => e.kind === 'boss' && e.state !== 'ko');
      if (boss) {
        this.projectiles.push({
          id: this.nextId++,
          kind: 'bird',
          ownerId: p.id,
          targetId: boss.id,
          x: cx,
          y: cy,
          vx: 0,
          vy: 0,
          radius: 15,
          spin: 0,
          bounces: 0,
          ttl: 3,
        });
        p.score += 300;
        sound.playPowerUp();
        this.spawnFloatingText(cx, cy - 14, 'Zyzio leci!', '#B5D8C4');
      }
      this.spawnParticles(cx, cy, 12, '#7C9C8C', 'circle', 160, 90, 5);
    } else {
      // Citrus Power-Up! Blink in the fruit's color instead of showing text popups.
      const citrus = item.kind as CitrusType;
      const def = CITRUS_DEFS[citrus];
      applyCitrusPower(p, citrus);
      p.score += 300;
      p.powerFlashTimer = POWER_FLASH_DURATION;
      p.powerFlashColor = def.color;
      sound.playPowerUp();
      this.spawnParticles(cx, cy, 16, def.color, 'circle', 180, 80, 6);
    }
    this.emitHud();
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.ttl -= dt;
      proj.spin += dt * (proj.vx >= 0 ? 11 : -11);

      if (proj.kind === 'bird') {
        const target = this.enemies.find((e) => e.id === proj.targetId && e.kind === 'boss' && e.state !== 'ko');
        if (!target || proj.ttl <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }
        const targetX = target.x + target.w / 2;
        const targetY = target.y + target.h / 2;
        const dx = targetX - proj.x;
        const dy = targetY - proj.y;
        const distance = Math.hypot(dx, dy) || 1;
        const travel = Math.min(distance, 560 * dt);
        proj.x += (dx / distance) * travel;
        proj.y += (dy / distance) * travel;
        if (distance <= travel + proj.radius + Math.min(target.w, target.h) / 2) {
          const owner = this.players.find((player) => player.id === proj.ownerId) ?? this.players[0];
          if (owner) this.damageEnemy(target, owner, 1);
          this.spawnParticles(targetX, targetY, 14, '#B5D8C4', 'circle', 170, 90, 5);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      if (proj.kind === 'pineapple' || proj.kind === 'turnip' || proj.kind === 'coconut') {
        proj.vy += GRAVITY * 0.52 * dt;
      }

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      // Tile collision
      const c = Math.floor(proj.x / TILE_SIZE);
      const r = Math.floor(proj.y / TILE_SIZE);
      const tile = this.level.tiles[r]?.[c];
      if (tile && isSolidTile(tile)) {
        if (tile === 'crate' && proj.ownerId !== 'enemy') {
          this.level.tiles[r][c] = 'empty';
          sound.playKo();
          this.spawnParticles(c * TILE_SIZE + 24, r * TILE_SIZE + 24, 14, '#E0A96D', 'puff', 170, 280, 6);
          this.projectiles.splice(i, 1);
          continue;
        }
        if (proj.bounces > 0 && proj.vy > 0) {
          proj.vy = -270;
          proj.bounces--;
          proj.y = r * TILE_SIZE - proj.radius;
        } else {
          this.spawnParticles(proj.x, proj.y, 7, proj.kind === 'pineapple' ? '#F7C93A' : '#FFF5D6', 'circle', 110, 140, 4);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      const projRect = {
        x: proj.x - proj.radius,
        y: proj.y - proj.radius,
        w: proj.radius * 2,
        h: proj.radius * 2,
      };

      if (proj.ownerId !== 'enemy') {
        const owner = this.players.find((pl) => pl.id === proj.ownerId) || this.players[0];
        let hit = false;
        for (const e of this.enemies) {
          if (e.state === 'ko') continue;
          if (rectsOverlap(projRect, e)) {
            this.damageEnemy(e, owner, 1);
            this.spawnParticles(proj.x, proj.y, 12, '#F7C93A', 'circle', 160, 140, 5);
            hit = true;
            break;
          }
        }
        if (hit) {
          this.projectiles.splice(i, 1);
          continue;
        }
      } else {
        let hitPlayer = false;
        for (const p of this.players) {
          if (!p.alive || p.bubble) continue;
          if (rectsOverlap(projRect, p)) {
            this.hurtPlayer(p, 1, false);
            hitPlayer = true;
            break;
          }
        }
        if (hitPlayer) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (proj.ttl <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.state === 'ko') {
        e.timer += dt;
        e.x += e.vx * dt;
        e.vy += GRAVITY * dt;
        e.y += e.vy * dt;
        if (e.timer > 0.75) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      e.timer += dt;

      if (e.kind === 'burbaczek') {
        e.x += e.vx * dt;
        e.walkDist += Math.abs(e.vx) * dt;
        if (e.x < e.homeX - e.patrolRange) {
          e.x = e.homeX - e.patrolRange;
          e.vx = Math.abs(e.vx);
          e.facing = 1;
        } else if (e.x > e.homeX + e.patrolRange) {
          e.x = e.homeX + e.patrolRange;
          e.vx = -Math.abs(e.vx);
          e.facing = -1;
        }
      } else if (e.kind === 'hopper' || e.kind === 'lavaFrog' || e.kind === 'werewolf') {
        e.vy += GRAVITY * 0.85 * dt;
        e.x += e.vx * (e.kind === 'werewolf' ? 0.95 : 0.65) * dt;
        e.y += e.vy * dt;
        if (e.x < e.homeX - e.patrolRange) e.vx = Math.abs(e.vx);
        if (e.x > e.homeX + e.patrolRange) e.vx = -Math.abs(e.vx);
        e.facing = e.vx >= 0 ? 1 : -1;

        const floorTile = this.getTileAtWorld(e.x + e.w / 2, e.y + e.h);
        if (isSolidTile(floorTile) || (e.kind === 'lavaFrog' && floorTile === 'lava' && e.y + e.h >= e.homeY + e.h)) {
          e.y = e.kind === 'lavaFrog' && floorTile === 'lava'
            ? e.homeY
            : Math.floor((e.y + e.h) / TILE_SIZE) * TILE_SIZE - e.h;
          e.vy = 0;
          if (e.timer > (e.kind === 'werewolf' ? 1.05 : 1.35)) {
            e.vy = e.kind === 'lavaFrog' ? -430 : e.kind === 'werewolf' ? -410 : -360;
            e.timer = 0;
          }
        }
      } else if (e.kind === 'swooper') {
        e.x += e.vx * 1.15 * dt;
        e.y = e.homeY + Math.sin(this.worldTime * 3 + e.id) * 30;
        if (e.x < e.homeX - e.patrolRange) e.vx = Math.abs(e.vx);
        if (e.x > e.homeX + e.patrolRange) e.vx = -Math.abs(e.vx);
        e.facing = e.vx >= 0 ? 1 : -1;
      } else if (e.kind === 'ghost') {
        // Spooky gliding ghost that drifts gently toward nearby capybaras within patrol area
        const nearest = this.findNearestPlayer(e.x, e.y);
        if (nearest && Math.hypot(nearest.x - e.x, nearest.y - e.y) < 340) {
          const dirX = nearest.x > e.x ? 1 : -1;
          e.facing = dirX;
          e.x += dirX * 52 * dt;
          const targetY = Math.max(e.homeY - 48, Math.min(e.homeY + 58, nearest.y - 4));
          e.y += (targetY - e.y) * Math.min(1, dt * 1.4) + Math.sin(this.worldTime * 3 + e.id) * 18 * dt;
          e.x = Math.max(e.homeX - e.patrolRange * 1.25, Math.min(e.homeX + e.patrolRange * 1.25, e.x));
        } else {
          e.x += e.vx * 0.72 * dt;
          e.y = e.homeY + Math.sin(this.worldTime * 2.2 + e.id) * 26;
          if (e.x < e.homeX - e.patrolRange) e.vx = Math.abs(e.vx);
          if (e.x > e.homeX + e.patrolRange) e.vx = -Math.abs(e.vx);
          e.facing = e.vx >= 0 ? 1 : -1;
        }
      } else if (e.kind === 'crow') {
        // Fast scary night crow that swoops sharply down in a rhythmic dive arc
        e.x += e.vx * 1.55 * dt;
        const swoop = Math.sin(this.worldTime * 2.7 + e.id * 1.3);
        e.y = e.homeY + (swoop > 0 ? swoop * 58 : swoop * 16);
        if (e.x < e.homeX - e.patrolRange) e.vx = Math.abs(e.vx);
        if (e.x > e.homeX + e.patrolRange) e.vx = -Math.abs(e.vx);
        e.facing = e.vx >= 0 ? 1 : -1;
      } else if (e.kind === 'facelessShadow') {
        const nearest = this.findNearestPlayer(e.x, e.y);
        if (nearest && Math.hypot(nearest.x - e.x, nearest.y - e.y) < 420) {
          e.facing = nearest.x >= e.x ? 1 : -1;
          e.x += e.facing * 38 * dt;
          const targetY = Math.max(e.homeY - 38, Math.min(e.homeY + 110, nearest.y - 28));
          e.y += (targetY - e.y) * Math.min(1, dt * 1.1);
        } else {
          e.x += e.vx * 0.6 * dt;
          e.y = e.homeY + Math.sin(this.worldTime * 2.1 + e.id) * 20;
          if (e.x < e.homeX - e.patrolRange) e.vx = Math.abs(e.vx);
          if (e.x > e.homeX + e.patrolRange) e.vx = -Math.abs(e.vx);
          e.facing = e.vx >= 0 ? 1 : -1;
        }
      } else if (e.kind === 'hauntedDoll') {
        if (e.state === 'patrol') {
          e.x += e.vx * 0.55 * dt;
          if (e.x < e.homeX - e.patrolRange) e.vx = Math.abs(e.vx);
          if (e.x > e.homeX + e.patrolRange) e.vx = -Math.abs(e.vx);
          e.facing = e.vx >= 0 ? 1 : -1;
          if (e.timer > 1.8) {
            e.state = 'windup';
            e.timer = 0;
          }
        } else if (e.state === 'windup' && e.timer > 0.48) {
          e.state = 'attack';
          e.timer = 0;
          e.vx = e.facing * 230;
        } else if (e.state === 'attack') {
          e.x += e.vx * dt;
          if (e.timer > 0.38 || e.x < e.homeX - e.patrolRange || e.x > e.homeX + e.patrolRange) {
            e.x = Math.max(e.homeX - e.patrolRange, Math.min(e.homeX + e.patrolRange, e.x));
            e.vx = e.facing * 62;
            e.state = 'patrol';
            e.timer = 0;
          }
        }
      } else if (e.kind === 'spitter') {
        const nearest = this.findNearestPlayer(e.x, e.y);
        if (nearest) e.facing = nearest.x >= e.x ? 1 : -1;
        if (e.state === 'patrol' && e.timer > 2.2) {
          e.state = 'windup';
          e.timer = 0;
        } else if (e.state === 'windup' && e.timer > 0.55) {
          e.state = 'patrol';
          e.timer = 0;
          if (nearest && Math.abs(nearest.x - e.x) < 560) {
            this.projectiles.push({
              id: this.nextId++,
              kind: 'seed',
              ownerId: 'enemy',
              x: e.x + e.w / 2 + e.facing * 20,
              y: e.y + 18,
              vx: e.facing * 255,
              vy: -30,
              radius: 7,
              spin: 0,
              bounces: 0,
              ttl: 2.5,
            });
          }
        }
      } else if (e.kind === 'boss') {
        const nearest = this.findNearestPlayer(e.x, e.y);
        if (nearest) e.facing = nearest.x >= e.x ? 1 : -1;
        const bossId = e.bossId ?? this.level.bossId ?? 'vampire';
        const arenaLeft = (this.level.bossArenaStartCol ?? 60) * TILE_SIZE;
        const arenaRight = (this.level.cols - 4) * TILE_SIZE;
        const launchBossProjectile = (
          kind: Projectile['kind'],
          x: number,
          y: number,
          vx: number,
          vy: number,
          radius: number,
          ttl = 2.4,
        ) => {
          this.projectiles.push({
            id: this.nextId++,
            kind,
            ownerId: 'enemy',
            x,
            y,
            vx,
            vy,
            radius,
            spin: 0,
            bounces: 0,
            ttl,
          });
        };
        if (e.state === 'patrol') {
          e.x += Math.sin(this.worldTime * (bossId === 'pumpkin' ? 1.8 : 1.4)) * 58 * dt;
          e.x = Math.max(arenaLeft + 44, Math.min(arenaRight, e.x));
          if (e.timer > (bossId === 'gargoyle' ? 1.75 : 2.1)) {
            e.state = 'windup';
            e.timer = 0;
          }
        } else if (e.state === 'windup' && e.timer > 0.65) {
          if (bossId === 'patchwork') {
            e.state = 'attack';
            e.timer = 0;
            e.vx = e.facing * 430;
            continue;
          }

          if (bossId === 'pharaoh') {
            const x = e.x + e.w / 2 + e.facing * 30;
            for (const vy of [-125, 0, 125]) {
              launchBossProjectile('bandage', x, e.y + 38, e.facing * 280, vy, 10, 2.2);
            }
          } else if (bossId === 'pumpkin' && nearest) {
            const sx = e.x + e.w / 2 + e.facing * 24;
            const sy = e.y + 35;
            const dx = nearest.x + nearest.w / 2 - sx;
            const dy = nearest.y + nearest.h / 2 - sy;
            const angle = Math.atan2(dy, dx);
            for (const spread of [-0.38, 0, 0.38]) {
              launchBossProjectile('fireball', sx, sy, Math.cos(angle + spread) * 335, Math.sin(angle + spread) * 335, 11, 2.2);
            }
          } else if (bossId === 'gargoyle' && nearest) {
            const targetX = nearest.x + nearest.w / 2;
            for (const offset of [-88, 0, 88]) {
              launchBossProjectile('lightning', targetX + offset, nearest.y - 210, 0, 540, 9, 1.6);
            }
          } else if (nearest) {
            const sx = e.x + e.w / 2 + e.facing * 28;
            const sy = e.y + 40;
            const dx = nearest.x + nearest.w / 2 - sx;
            const dy = nearest.y + nearest.h / 2 - sy;
            const length = Math.hypot(dx, dy) || 1;
            launchBossProjectile('fireball', sx, sy, (dx / length) * 320, (dy / length) * 320, 12, 2.8);
          }
          e.state = 'patrol';
          e.timer = 0;
        } else if (e.state === 'attack' && bossId === 'patchwork') {
          e.x += e.vx * dt;
          if (e.x < arenaLeft + 36 || e.x > arenaRight || e.timer > 0.46) {
            e.x = Math.max(arenaLeft + 36, Math.min(arenaRight, e.x));
            e.vx = 0;
            e.state = 'patrol';
            e.timer = 0;
          }
        }
      }

      // Player vs Enemy collisions
      for (const p of this.players) {
        if (!p.alive || p.bubble) continue;
        if (!rectsOverlap(p, e)) continue;

        const stomped = p.vy > 40 && p.y + p.h - e.y < 28;
        if (stomped) {
          p.vy = -440;
          p.doubleJumpUsed = false;
          p.scaleX = 1.18;
          p.scaleY = 0.82;
          sound.playStomp();
          this.damageEnemy(e, p, 1);
        } else {
          this.hurtPlayer(p, 1, false);
        }
      }
    }
  }

  private damageEnemy(e: Enemy, attacker: Player, dmg: number) {
    e.hp -= dmg;
    e.hitFlash = 0.1;
    if (e.hp <= 0) {
      this.koEnemy(e, attacker);
    } else {
      this.hitstopTimer = 0.03;
      this.trauma = Math.min(1, this.trauma + 0.25);
      sound.playStomp();
      this.spawnFloatingText(e.x + e.w / 2, e.y - 10, `HP ${e.hp}`, '#FFD15C');
    }
  }

  private koEnemy(e: Enemy, attacker: Player) {
    e.state = 'ko';
    e.timer = 0;
    e.vy = -310;
    e.vx = attacker.facing * 120;
    attacker.combo += 1;
    attacker.comboTimer = 2.6;
    const pts = calculateScoreGain(e.kind === 'boss' ? 1200 : 120, attacker.combo);
    attacker.score += pts;
    sound.playKo();
    this.hitstopTimer = HITSTOP_KO;
    this.trauma = Math.min(1, this.trauma + (e.kind === 'boss' ? 0.8 : 0.32));
    this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, e.kind === 'boss' ? 28 : 14, '#FFE58F', 'puff', 180, 180, 6);
    this.spawnFloatingText(e.x + e.w / 2, e.y - 8, `+${pts}`, '#FFF5C2');
    if (e.kind === 'boss') {
      const bossId = e.bossId ?? this.level.bossId ?? 'vampire';
      this.showToast(BOSS_DEFS[bossId].defeatText, 3.2);
      this.pickups = this.pickups.filter((pickup) => pickup.kind !== 'bird');
      this.projectiles = this.projectiles.filter((projectile) => projectile.kind !== 'bird');
    }
  }

  private hurtPlayer(p: Player, amount: number, fromLava: boolean) {
    const res = applyDamageToPlayer(p, amount, this.mode === '2p');
    if (res.shieldBroken) {
      sound.playShieldBreak();
      this.trauma = Math.min(1, this.trauma + 0.45);
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 16, '#F4728C', 'circle', 180, 120, 6);
      this.spawnFloatingText(p.x + p.w / 2, p.y - 12, 'Tarcza pękła!', '#FFC4D0');
      return;
    }
    if (!res.damaged) return;

    this.damageTaken += 1;
    p.hitFlash = 0.16;
    this.hitstopTimer = HITSTOP_HEAVY;
    this.trauma = Math.min(1, this.trauma + 0.55);
    sound.playHurt();
    this.spawnParticles(
      p.x + p.w / 2,
      p.y + p.h / 2,
      14,
      fromLava ? '#FF622E' : '#E57E77',
      'circle',
      160,
      200,
      5.5
    );
    if (res.bubbled) {
      this.spawnFloatingText(p.x + p.w / 2, p.y - 16, 'Bańka! Dotknij mnie!', '#8AC7E5');
    }
  }

  private findNearestPlayer(x: number, y: number): Player | null {
    let best: Player | null = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (!p.alive || p.bubble) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  private updateCamera(dt: number) {
    const active = this.players.filter((p) => p.alive && !p.bubble);
    const list = active.length > 0 ? active : this.players;
    const avgX = list.reduce((s, p) => s + p.x + p.w / 2, 0) / Math.max(1, list.length);
    const avgY = list.reduce((s, p) => s + p.y + p.h / 2, 0) / Math.max(1, list.length);

    const worldH = this.level.rows * TILE_SIZE;
    const maxCamX = Math.max(0, this.level.cols * TILE_SIZE - this.viewW);
    const minCamY = Math.min(0, worldH - this.viewH);
    const maxCamY = Math.max(0, worldH - this.viewH);
    const targetX = Math.max(0, Math.min(maxCamX, avgX - this.viewW * 0.42));
    const targetY = worldH <= this.viewH ? minCamY : Math.max(0, Math.min(maxCamY, avgY - this.viewH * 0.56));

    this.camX += (targetX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 5.0);
  }

  private checkEndConditions() {
    if (checkAllPlayersDown(this.players)) {
      this.saveBestScore();
      this.phase = 'defeat';
      sound.stopMusic();
      sound.playDefeat();
      this.syncBodyState();
      this.emitHud();
    }
  }

  private triggerVictory() {
    const bonus = 500 + Math.max(0, Math.round(120 - this.elapsed)) * 5;
    if (this.players[0]) this.players[0].score += bonus;
    this.saveBestScore();
    this.highestUnlocked = Math.min(LEVELS.length - 1, Math.max(this.highestUnlocked, this.levelIndex + 1));
    const unlockRes = unlockSkinForLevel(this.unlockedSkins, this.levelIndex);
    this.unlockedSkins = unlockRes.unlockedSkins;
    this.newlyUnlockedSkin = unlockRes.newlyUnlocked;
    try {
      window.localStorage.setItem(STORAGE_UNLOCK_KEY, String(this.highestUnlocked));
      window.localStorage.setItem(STORAGE_UNLOCKED_SKINS_KEY, JSON.stringify(this.unlockedSkins));
    } catch {
      // ignore
    }
    this.phase = 'victory';
    sound.stopMusic();
    sound.playVictory();
    this.syncBodyState();
    this.emitHud();
  }

  private saveBestScore() {
    const total = this.players.reduce((s, p) => s + p.score, 0);
    if (total > this.bestScore) {
      this.bestScore = total;
      try {
        window.localStorage.setItem(STORAGE_BEST_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }
  }

  private getTileAtWorld(wx: number, wy: number) {
    const col = Math.floor(wx / TILE_SIZE);
    const row = Math.floor(wy / TILE_SIZE);
    return this.level.tiles[row]?.[col] ?? 'empty';
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = p.life / p.maxLife;
    }
  }

  private updateFloatingTexts(dt: number) {
    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private render() {
    const shakeMag = this.trauma * this.trauma * 12;
    const shakeX = (Math.random() * 2 - 1) * shakeMag;
    const shakeY = (Math.random() * 2 - 1) * shakeMag;

    renderGameWorld(this.ctx, this.viewW, this.viewH, {
      level: this.level,
      players: this.players,
      enemies: this.enemies,
      tufts: this.tufts,
      pickups: this.pickups,
      projectiles: this.projectiles,
      platforms: this.platforms,
      rewards: this.rewards,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      time: this.worldTime,
      mode: this.mode,
      isTitle: this.phase === 'title',
    });
  }

  private emitHud(force = false) {
    let bossHp = 0;
    let bossMaxHp = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.kind === 'boss' && e.state !== 'ko') {
        bossHp = e.hp;
        bossMaxHp = e.maxHp;
        break;
      }
    }
    let totalScore = 0;
    let totalCoins = 0;
    let totalCherries = 0;
    let playersSig = '';
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      totalScore += p.score;
      totalCoins += p.coins;
      totalCherries += p.cherries;
      playersSig += `${p.id}:${p.skin}:${p.hp}:${p.activePower ?? ''}:${Math.round(p.powerTimer * 10)}:${p.shieldActive ? 1 : 0}:${p.carrying ? 1 : 0}:${p.bubble ? 1 : 0}:${p.alive ? 1 : 0}:${p.combo}|`;
    }
    const progressPct = calculateProgressPct(
      this.maxReachedX,
      this.level.spawnP1.col * TILE_SIZE,
      this.level.goal.col * TILE_SIZE
    );
    const bossName = this.level.hasBoss ? BOSS_DEFS[this.level.bossId ?? 'vampire'].name : null;
    const sig = `${this.phase}|${this.mode}|${this.levelIndex}|${totalScore}|${totalCoins}|${totalCherries}|${progressPct}|${bossName ?? ''}|${bossHp}|${this.damageTaken}|${sound.isMuted() ? 1 : 0}|${sound.isMusicEnabled() ? 1 : 0}|${this.highestUnlocked}|${this.unlockedSkins.length}|${this.newlyUnlockedSkin ?? ''}|${this.toastText}|${playersSig}`;
    if (!force && sig === this.lastHudSig) return;
    this.lastHudSig = sig;

    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      levelIndex: this.levelIndex,
      levelCode: this.level.code,
      levelName: this.level.name,
      theme: this.level.theme,
      elapsed: this.elapsed,
      totalScore,
      totalCoins,
      totalCherries,
      bestScore: Math.max(this.bestScore, totalScore),
      progressPct,
      bossName,
      bossHp,
      bossMaxHp,
      damageTaken: this.damageTaken,
      players: this.players.map((p) => ({
        id: p.id,
        skin: p.skin,
        hp: p.hp,
        maxHp: p.maxHp,
        activePower: p.activePower,
        powerTimer: p.powerTimer,
        powerMaxDuration: p.powerMaxDuration,
        shieldActive: p.shieldActive,
        carrying: p.carrying !== null,
        coins: p.coins,
        score: p.score,
        bubble: p.bubble,
        alive: p.alive,
        combo: p.combo,
      })),
      muted: sound.isMuted(),
      musicEnabled: sound.isMusicEnabled(),
      highestUnlocked: this.highestUnlocked,
      unlockedSkins: [...this.unlockedSkins],
      newlyUnlockedSkin: this.newlyUnlockedSkin,
      toastText: this.toastText,
    });
  }
}
