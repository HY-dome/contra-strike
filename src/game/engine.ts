// 魂斗罗风格横版卷轴射击引擎：Canvas 2D + requestAnimationFrame
import type { ILevel } from '@/data/levels';
import type { InputManager } from './input';
import { sfx } from './audio';
import {
  drawSprite,
  eliteA,
  eliteB,
  heroCrouch,
  heroIdle,
  heroJump,
  heroRunA,
  heroRunB,
  runnerA,
  runnerB,
  turret,
} from './sprites';

export interface HudSnapshot {
  score: number;
  lives: number;
  combo: number;
  multiplier: number;
  bossHp: number; // -1 表示无 Boss
  bossMaxHp: number;
  progress: number; // 0~1 关卡推进度
}

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  level: ILevel;
  bossName: string;
  stageIndex: number;
  input: InputManager;
  onHud: (hud: HudSnapshot) => void;
  onEnd: (won: boolean, score: number) => void;
}

export const VIEW_W = 960;
export const VIEW_H = 540;

const GRAVITY = 2100;
const MOVE_SPEED = 265;
const JUMP_VEL = 780;
const PLAYER_W = 39;
const PLAYER_H = 66;
const CROUCH_H = 45;
const BULLET_SPEED = 800;
const SHOOT_CD = 0.16;
const START_LIVES = 3;
const FONT = '"VT323", "Press Start 2P", monospace';

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  float?: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

type EnemyKind = 'runner' | 'shooter' | 'elite';

interface Enemy {
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  w: number;
  h: number;
  hp: number;
  dir: number;
  patrolMin: number;
  patrolMax: number;
  shootT: number;
  flashT: number;
  animT: number;
  score: number;
}

interface BossState {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  shootT: number;
  attacks: number;
  flashT: number;
  entered: boolean;
  t: number;
  targetX: number;
  summonT: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  grav: number;
}

interface FloatText {
  x: number;
  y: number;
  life: number;
  text: string;
  color: string;
  size: number;
}

interface Hill {
  x: number;
  w: number;
  h: number;
}

interface Deco {
  x: number;
  w: number;
  h: number;
  kind: number;
}

interface Star {
  x: number;
  y: number;
  s: number;
  p: number;
}

interface PendingSpawn {
  x: number;
  kind: EnemyKind;
  /** 落地高度，缺省为地面 */
  y?: number;
}

interface Theme {
  skyTop: string;
  skyBottom: string;
  glow: string;
  far: string;
  mid: string;
  accent: string;
  groundFill: string;
  groundTop: string;
  platformFill: string;
  platformTop: string;
}

const THEMES: Record<string, Theme> = {
  '1': {
    skyTop: '#050d18',
    skyBottom: '#1d3a52',
    glow: '#e2543e',
    far: '#0c2233',
    mid: '#123528',
    accent: '#3e8e52',
    groundFill: '#131f16',
    groundTop: '#3e8e52',
    platformFill: '#1d3324',
    platformTop: '#57a86b',
  },
  '2': {
    skyTop: '#0d0a10',
    skyBottom: '#3a1f1c',
    glow: '#ff7a3d',
    far: '#1d1418',
    mid: '#33201a',
    accent: '#8f6b3f',
    groundFill: '#1e1a20',
    groundTop: '#8f6b3f',
    platformFill: '#2c2730',
    platformTop: '#a8834f',
  },
  '3': {
    skyTop: '#070417',
    skyBottom: '#241448',
    glow: '#7a5cff',
    far: '#120b2e',
    mid: '#1b1440',
    accent: '#6f5bd6',
    groundFill: '#14102c',
    groundTop: '#6f5bd6',
    platformFill: '#201a42',
    platformTop: '#8d78f0',
  },
};

function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const overlap = (
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  // 设备渲染倍率：画布 backing store 放大 k 倍，绘制仍用 960×540 逻辑坐标
  private renderScale = 1;
  private level: ILevel;
  private bossName: string;
  private stageIndex: number;
  private input: InputManager;
  private cb: Pick<EngineOptions, 'onHud' | 'onEnd'>;
  private theme: Theme;

  private raf = 0;
  private lastT = 0;
  private paused = false;
  private destroyed = false;
  private frozen = false;

  private timeScale = 1;
  private ending = false;
  private endWon = false;
  private endTimer = 0;
  private endFired = false;

  private camX = 0;
  private shakeT = 0;
  private hitFlashT = 0;
  private introT = 3;
  private bossWarnT = 0;
  private bossPhase = 1;
  private time = 0;

  private killScore = 0;
  private distScore = 0;
  private score = 0;
  private comboCount = 0;
  private comboT = 0;

  private player = {
    x: 120,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    crouching: false,
    dead: false,
    lives: START_LIVES,
    invincibleT: 0,
    shootCd: 0,
    runPhase: 0,
    lastSafeX: 120,
    lastSafeY: 0,
  };

  private platforms: Platform[] = [];
  private pitList: { x: number; w: number }[] = [];
  private pendingSpawns: PendingSpawn[] = [];
  private enemies: Enemy[] = [];
  private boss: BossState | null = null;
  private bossSpawned = false;
  private playerBullets: Bullet[] = [];
  private enemyBullets: Bullet[] = [];
  private particles: Particle[] = [];
  private texts: FloatText[] = [];
  private farHills: Hill[] = [];
  private midDeco: Deco[] = [];
  private stars: Star[] = [];
  private skyGrad: CanvasGradient | null = null;
  private glowGrad: CanvasGradient | null = null;
  private lastHudKey = '';

  constructor(opts: EngineOptions) {
    this.canvas = opts.canvas;
    const ctx = opts.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.level = opts.level;
    this.bossName = opts.bossName;
    this.stageIndex = opts.stageIndex;
    this.input = opts.input;
    this.cb = { onHud: opts.onHud, onEnd: opts.onEnd };
    this.theme = THEMES[opts.level.id] ?? THEMES['1'];
    this.player.y = opts.level.groundY;
    this.player.lastSafeY = opts.level.groundY;
    this.buildLevel();
    this.buildDeco();
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, this.theme.skyTop);
    grad.addColorStop(1, this.theme.skyBottom);
    this.skyGrad = grad;
    const gx = VIEW_W - 220;
    const gy = 130;
    const rg = ctx.createRadialGradient(gx, gy, 6, gx, gy, 120);
    rg.addColorStop(0, `${this.theme.glow}99`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    this.glowGrad = rg;
  }

  // ---------- 关卡构建 ----------
  private buildLevel() {
    const rng = mulberry32(parseInt(this.level.id, 10) * 9973 + 17);
    const g = this.level.groundY;
    // 深渊位置（避开起点与 Boss 区）
    const pitZoneStart = 640;
    const pitZoneEnd = this.level.bossTriggerX - 360;
    const span = (pitZoneEnd - pitZoneStart) / 3;
    for (let i = 0; i < 3; i++) {
      const w = 100 + rng() * 60;
      const x = pitZoneStart + span * i + span * 0.5 - w / 2 + (rng() - 0.5) * span * 0.3;
      this.pitList.push({ x, w });
    }
    this.pitList.sort((a, b) => a.x - b.x);
    let cursor = 0;
    for (const p of this.pitList) {
      this.platforms.push({ x: cursor, y: g, w: p.x - cursor, h: 480 });
      cursor = p.x + p.w;
    }
    this.platforms.push({ x: cursor, y: g, w: this.level.width - cursor, h: 480 });
    // 浮空平台
    const floats: Platform[] = [];
    for (let i = 0; i < 5; i++) {
      const px = 480 + (pitZoneEnd - 620) * ((i + 0.2 + rng() * 0.5) / 5);
      const py = g - 118 - rng() * 96;
      const pw = 130 + rng() * 90;
      const plat: Platform = { x: px, y: py, w: pw, h: 16, float: true };
      floats.push(plat);
      this.platforms.push(plat);
    }
    // 敌人出生点 → 类型分配（每处再补一个错位的敌人，提高推进节奏）
    const pts = this.level.enemySpawnPoints.filter((x) => x < this.level.bossTriggerX - 280);
    pts.forEach((x, i) => {
      const kind: EnemyKind = i === pts.length - 1 ? 'elite' : i % 2 === 0 ? 'runner' : 'shooter';
      this.pendingSpawns.push({ x, kind });
      if (i % 2 === 1) {
        this.pendingSpawns.push({ x: Math.min(x + 200, this.level.bossTriggerX - 300), kind: i % 4 === 1 ? 'runner' : 'elite' });
      }
    });
    // 浮空平台上架炮台兵，形成高低差火力
    floats.forEach((plat, i) => {
      if (i % 2 !== 0) return;
      this.pendingSpawns.push({ x: plat.x + plat.w / 2, kind: 'shooter', y: plat.y });
    });
    this.pendingSpawns.sort((a, b) => a.x - b.x);
  }

  private buildDeco() {
    const rng = mulberry32(parseInt(this.level.id, 10) * 1031 + 5);
    let x = -200;
    while (x < this.level.width + 400) {
      this.farHills.push({ x, w: 260 + rng() * 320, h: 90 + rng() * 140 });
      x += 300 + rng() * 260;
    }
    let mx = -100;
    while (mx < this.level.width + 200) {
      this.midDeco.push({
        x: mx,
        w: 30 + rng() * 60,
        h: 60 + rng() * 150,
        kind: Math.floor(rng() * 3),
      });
      mx += 150 + rng() * 170;
    }
    for (let i = 0; i < 46; i++) {
      this.stars.push({ x: rng() * VIEW_W, y: rng() * 250, s: rng() < 0.2 ? 2 : 1, p: rng() * Math.PI * 2 });
    }
  }

  // ---------- 生命周期 ----------
  start() {
    this.lastT = performance.now();
    sfx.startMusic(this.stageIndex);
    this.raf = requestAnimationFrame(this.loop);
  }

  /** 设置渲染倍率（画布 backing store / VIEW_W），用于高分屏与不同尺寸设备 */
  setRenderScale(scale: number) {
    const k = Number.isFinite(scale) && scale > 0 ? scale : 1;
    this.renderScale = k;
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (!p) {
      this.lastT = performance.now();
      sfx.startMusic(this.stageIndex);
    } else if (!this.ending) {
      sfx.stopMusic();
    }
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    sfx.stopMusic();
  }

  private loop = (t: number) => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.loop);
    const rawDt = clamp((t - this.lastT) / 1000, 0, 0.05);
    this.lastT = t;
    if (!this.paused && !this.frozen) this.update(rawDt);
    this.draw();
  };

  // ---------- 更新 ----------
  private update(rawDt: number) {
    const dt = rawDt * this.timeScale;
    this.time += dt;
    this.shakeT = Math.max(0, this.shakeT - rawDt);
    this.hitFlashT = Math.max(0, this.hitFlashT - rawDt);
    this.introT = Math.max(0, this.introT - rawDt);
    this.bossWarnT = Math.max(0, this.bossWarnT - rawDt);
    this.updateParticles(dt);
    this.updateTexts(dt);

    if (this.ending) {
      this.endTimer -= rawDt;
      if (this.endTimer <= 0 && !this.endFired) {
        this.endFired = true;
        this.frozen = true;
        this.cb.onEnd(this.endWon, Math.floor(this.score));
      }
      return;
    }

    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.comboCount = 0;
    }

    const prevX = this.player.x;
    this.updatePlayer(dt);
    this.distScore += Math.max(0, this.player.x - prevX) * 0.1;
    this.score = this.killScore + Math.floor(this.distScore);
    this.updateCamera(rawDt);
    this.spawnPending();
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateBullets(dt);
    this.pushHud();
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    if (p.dead) return;
    p.invincibleT = Math.max(0, p.invincibleT - dt);
    p.shootCd = Math.max(0, p.shootCd - dt);
    const inp = this.input.state;
    p.crouching = inp.down && p.onGround;
    const target = p.crouching ? 0 : inp.left ? -MOVE_SPEED : inp.right ? MOVE_SPEED : 0;
    const accel = 2600;
    if (p.vx < target) p.vx = Math.min(target, p.vx + accel * dt);
    else if (p.vx > target) p.vx = Math.max(target, p.vx - accel * dt);
    if (target !== 0) p.facing = target > 0 ? 1 : -1;
    if (inp.jump && p.onGround) {
      p.vy = -JUMP_VEL;
      p.onGround = false;
      this.dust(p.x, p.y, 6);
      sfx.jump();
    }
    p.vy = Math.min(p.vy + GRAVITY * dt, 980);
    const h = p.crouching ? CROUCH_H : PLAYER_H;

    // 水平移动与碰撞
    p.x += p.vx * dt;
    p.x = clamp(p.x, PLAYER_W / 2, this.level.width - PLAYER_W / 2);
    for (const plat of this.platforms) {
      if (overlap(p.x - PLAYER_W / 2, p.y - h, PLAYER_W, h, plat.x, plat.y, plat.w, plat.h)) {
        if (p.vx > 0) p.x = plat.x - PLAYER_W / 2;
        else if (p.vx < 0) p.x = plat.x + plat.w + PLAYER_W / 2;
        p.vx = 0;
      }
    }

    // 垂直移动与碰撞
    p.y += p.vy * dt;
    const falling = p.vy > 0;
    p.onGround = false;
    for (const plat of this.platforms) {
      if (overlap(p.x - PLAYER_W / 2, p.y - h, PLAYER_W, h, plat.x, plat.y, plat.w, plat.h)) {
        if (falling) {
          p.y = plat.y;
          if (p.vy > 520) {
            this.dust(p.x, p.y, 4);
            sfx.land();
          }
          p.vy = 0;
          p.onGround = true;
        } else if (p.vy < 0) {
          p.y = plat.y + plat.h + h;
          p.vy = 0;
        }
      }
    }
    if (p.onGround) {
      // 只有站在离坑边足够远的地面上才刷新安全点，避免重生点正好落在坑沿
      const support = this.supportPlatformAt(p.x, p.y);
      const margin = support ? (p.facing > 0 ? support.x + support.w - p.x : p.x - support.x) : 0;
      if (support && margin > 56) {
        p.lastSafeX = p.x;
        p.lastSafeY = p.y;
      }
    }
    if (Math.abs(p.vx) > 20 && p.onGround) p.runPhase += Math.abs(p.vx) * dt * 0.09;

    // 坠落深渊
    if (p.y > this.level.height + 60) {
      this.fallDeath();
      return;
    }

    // 射击
    if (inp.shoot && p.shootCd <= 0) {
      p.shootCd = SHOOT_CD;
      sfx.shoot();
      const gy = p.y - (p.crouching ? 30 : 44);
      const gx = p.x + p.facing * 24;
      this.playerBullets.push({ x: gx, y: gy, vx: p.facing * BULLET_SPEED, vy: 0, life: 1.1 });
      p.vx -= p.facing * 14;
      for (let i = 0; i < 3; i++) {
        this.particles.push({
          x: gx + p.facing * 6,
          y: gy,
          vx: p.facing * (60 + Math.random() * 120),
          vy: (Math.random() - 0.5) * 60,
          life: 0.12,
          maxLife: 0.12,
          size: 3,
          color: '#ffd23e',
          grav: 0,
        });
      }
    }
  }

  private updateCamera(rawDt: number) {
    const targetX = this.player.x - VIEW_W * 0.38;
    if (!this.bossSpawned) {
      // 镜头只前进不回退
      this.camX = Math.max(this.camX, targetX);
    } else {
      // Boss 战锁定镜头
      this.camX += (Math.max(0, this.level.width - VIEW_W) - this.camX) * Math.min(1, rawDt * 3);
    }
    this.camX = clamp(this.camX, 0, Math.max(0, this.level.width - VIEW_W));
  }

  private spawnPending() {
    while (this.pendingSpawns.length > 0 && this.pendingSpawns[0].x < this.camX + VIEW_W + 60) {
      const s = this.pendingSpawns.shift();
      if (!s) break;
      this.spawnEnemy(s.kind, s.x, s.y);
    }
  }

  private spawnEnemy(kind: EnemyKind, x: number, y?: number) {
    const g = y ?? this.level.groundY;
    if (kind === 'runner') {
      this.enemies.push({ kind, x, y: g, vx: 0, w: 39, h: 60, hp: 1, dir: -1, patrolMin: x - 90, patrolMax: x + 90, shootT: 0, flashT: 0, animT: Math.random() * 10, score: 100 });
    } else if (kind === 'shooter') {
      this.enemies.push({ kind, x, y: g, vx: 0, w: 54, h: 48, hp: 2, dir: -1, patrolMin: x, patrolMax: x, shootT: 0.8, flashT: 0, animT: 0, score: 150 });
    } else {
      this.enemies.push({ kind, x, y: g, vx: 0, w: 48, h: 72, hp: 3, dir: -1, patrolMin: x - 120, patrolMax: x + 120, shootT: 0, flashT: 0, animT: Math.random() * 10, score: 300 });
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    const ph = p.crouching ? CROUCH_H : PLAYER_H;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.flashT = Math.max(0, e.flashT - dt);
      e.animT += dt;
      const dx = p.x - e.x;
      if (e.kind === 'shooter') {
        e.dir = dx < 0 ? -1 : 1;
        e.shootT -= dt;
        if (e.shootT <= 0 && Math.abs(dx) < 560 && !p.dead && !this.ending) {
          e.shootT = 1.5 + Math.random() * 0.7;
          const sx = e.x + e.dir * 20;
          const sy = e.y - e.h * 0.62;
          const ang = Math.atan2(p.y - 26 - sy, p.x - sx);
          this.enemyBullets.push({ x: sx, y: sy, vx: Math.cos(ang) * 250, vy: Math.sin(ang) * 250, life: 4 });
        }
      } else {
        const speed = e.kind === 'elite' ? 175 : 105;
        const chasing = !p.dead && !this.ending && Math.abs(dx) < 340 && Math.abs(p.y - e.y) < 90;
        if (chasing) {
          e.dir = dx > 0 ? 1 : -1;
          e.vx = e.dir * speed * 1.2;
        } else {
          if (e.x <= e.patrolMin) e.dir = 1;
          else if (e.x >= e.patrolMax) e.dir = -1;
          e.vx = e.dir * speed * 0.5;
        }
        e.x += e.vx * dt;
      }
      // 接触伤害
      if (
        !p.dead &&
        !this.ending &&
        p.invincibleT <= 0 &&
        overlap(p.x - PLAYER_W / 2, p.y - ph, PLAYER_W, ph, e.x - e.w / 2, e.y - e.h, e.w, e.h)
      ) {
        this.damagePlayer(p.x >= e.x ? 1 : -1);
      }
      // 远离镜头后回收
      if (e.x < this.camX - 240) this.enemies.splice(i, 1);
    }
  }

  private updateBoss(dt: number) {
    if (!this.bossSpawned && !this.ending && this.player.x > this.level.bossTriggerX - VIEW_W * 0.5) {
      this.bossSpawned = true;
      this.bossWarnT = 2.2;
      sfx.bossWarn();
      this.shakeT = Math.max(this.shakeT, 0.5);
      const maxHp = 45 + this.stageIndex * 25;
      this.boss = {
        x: this.level.width + 140,
        y: this.level.groundY,
        w: 130,
        h: 150,
        hp: maxHp,
        maxHp,
        shootT: 1.4,
        attacks: 0,
        flashT: 0,
        entered: false,
        t: 0,
        targetX: this.level.width - 300,
        summonT: 6,
      };
    }
    const b = this.boss;
    if (!b) return;
    b.t += dt;
    b.flashT = Math.max(0, b.flashT - dt);
    if (!b.entered) {
      b.x += (b.targetX - b.x) * Math.min(1, dt * 1.6);
      if (Math.abs(b.x - b.targetX) < 6) b.entered = true;
      return;
    }
    if (this.ending) return;
    b.y = this.level.groundY + Math.sin(b.t * 2) * 4;
    b.shootT -= dt;
    const p = this.player;
    const hpRatio = b.hp / b.maxHp;
    // 阶段性行为：满血三连点射 → 半血加入扇形弹幕与召唤 → 残血狂暴
    const phase = hpRatio > 0.6 ? 1 : hpRatio > 0.3 ? 2 : 3;
    this.bossPhase = phase;
    if (phase >= 2) {
      b.summonT -= dt;
      if (b.summonT <= 0 && this.enemies.length < 4) {
        b.summonT = phase === 3 ? 4.5 : 6.5;
        const spot = clamp(p.x + (p.x > b.x ? 260 : -260), 40, this.level.width - 40);
        this.spawnEnemy(phase === 3 ? 'elite' : 'runner', spot);
        this.explode(spot, this.level.groundY - 20, 10, ['#ffd23e', '#ff8c42']);
      }
    }
    if (b.shootT <= 0 && !p.dead) {
      const pattern = b.attacks % 3;
      b.attacks += 1;
      b.shootT = (1.7 - this.stageIndex * 0.25) * (phase === 3 ? 0.55 : phase === 2 ? 0.78 : 1);
      const mx = b.x - b.w * 0.45;
      const my = b.y - b.h * 0.55;
      const baseAng = Math.atan2(p.y - 26 - my, p.x - mx);
      let spread = pattern === 0 ? [-0.18, 0, 0.18] : pattern === 1 ? [-0.5, -0.28, -0.08, 0.12, 0.32] : [-0.04, 0.04];
      if (phase === 3) spread = spread.length >= 3 ? [...spread, -0.34, 0.34] : [...spread, -0.026, 0.026];
      const speed = pattern === 2 ? 380 : 280;
      for (const off of spread) {
        this.enemyBullets.push({ x: mx, y: my, vx: Math.cos(baseAng + off) * speed, vy: Math.sin(baseAng + off) * speed, life: 5 });
      }
      if (phase === 3 && b.attacks % 2 === 0) {
        // 环形弹幕，逼迫玩家走位
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8 + b.t;
          this.enemyBullets.push({ x: b.x, y: b.y - b.h * 0.5, vx: Math.cos(ang) * 210, vy: Math.sin(ang) * 210, life: 4 });
        }
        this.shakeT = Math.max(this.shakeT, 0.25);
      }
    }
    const ph = p.crouching ? CROUCH_H : PLAYER_H;
    if (
      !p.dead &&
      p.invincibleT <= 0 &&
      overlap(p.x - PLAYER_W / 2, p.y - ph, PLAYER_W, ph, b.x - b.w / 2, b.y - b.h, b.w, b.h)
    ) {
      this.damagePlayer(p.x >= b.x ? 1 : -1);
    }
  }

  private updateBullets(dt: number) {
    // 玩家子弹
    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const b = this.playerBullets[i];
      b.x += b.vx * dt;
      b.life -= dt;
      let hit = b.life <= 0 || b.x < this.camX - 40 || b.x > this.camX + VIEW_W + 40;
      if (!hit) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (overlap(b.x - 7, b.y - 2, 14, 4, e.x - e.w / 2, e.y - e.h, e.w, e.h)) {
            e.hp -= 1;
            e.flashT = 0.08;
            this.particles.push({
              x: b.x,
              y: b.y,
              vx: (Math.random() - 0.5) * 120,
              vy: -60 - Math.random() * 60,
              life: 0.25,
              maxLife: 0.25,
              size: 3,
              color: '#ffffff',
              grav: 400,
            });
            if (e.hp <= 0) this.killEnemy(j);
            hit = true;
            break;
          }
        }
      }
      if (!hit && this.boss && this.boss.entered) {
        const bo = this.boss;
        if (overlap(b.x - 7, b.y - 2, 14, 4, bo.x - bo.w / 2, bo.y - bo.h, bo.w, bo.h)) {
          this.hitBoss();
          hit = true;
        }
      }
      if (hit) this.playerBullets.splice(i, 1);
    }
    // 敌方子弹
    const p = this.player;
    const ph = p.crouching ? CROUCH_H : PLAYER_H;
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let dead = b.life <= 0 || b.x < this.camX - 60 || b.x > this.camX + VIEW_W + 60 || b.y > this.level.height + 40;
      if (
        !dead &&
        !p.dead &&
        !this.ending &&
        overlap(b.x - 4, b.y - 4, 8, 8, p.x - PLAYER_W / 2, p.y - ph, PLAYER_W, ph)
      ) {
        this.damagePlayer(b.vx >= 0 ? 1 : -1);
        dead = true;
      }
      if (dead) this.enemyBullets.splice(i, 1);
    }
  }

  // ---------- 战斗结算 ----------
  private killEnemy(index: number) {
    const e = this.enemies[index];
    this.comboCount = this.comboT > 0 ? this.comboCount + 1 : 1;
    this.comboT = 2;
    const mult = this.comboCount >= 2 ? 1.5 : 1;
    const gain = Math.floor(e.score * mult);
    this.killScore += gain;
    this.texts.push({ x: e.x, y: e.y - e.h - 8, life: 0.9, text: `+${gain}`, color: '#ffd23e', size: 18 });
    this.explode(e.x, e.y - e.h / 2, 14, ['#ffd23e', '#ff8c42', '#ffffff']);
    sfx.enemyDown();
    this.enemies.splice(index, 1);
  }

  private hitBoss() {
    const b = this.boss;
    if (!b) return;
    b.hp -= 1;
    b.flashT = 0.1;
    sfx.bossHit();
    this.particles.push({
      x: b.x - b.w * 0.2,
      y: b.y - b.h * 0.5,
      vx: (Math.random() - 0.5) * 160,
      vy: -80 - Math.random() * 80,
      life: 0.3,
      maxLife: 0.3,
      size: 3,
      color: '#ff8c42',
      grav: 400,
    });
    if (b.hp <= 0) {
      const mult = this.comboT > 0 ? 1.5 : 1;
      const gain = Math.floor(2000 * mult);
      this.killScore += gain;
      this.texts.push({ x: b.x, y: b.y - b.h, life: 1.4, text: `+${gain}`, color: '#ffd23e', size: 26 });
      this.explode(b.x, b.y - b.h / 2, 46, ['#ff5544', '#ffd23e', '#ffffff', '#ff8c42']);
      sfx.explode();
      this.boss = null;
      this.shakeT = 0.8;
      this.startEnding(true);
    }
  }

  private damagePlayer(fromDir: number) {
    const p = this.player;
    if (p.invincibleT > 0 || this.ending || p.dead) return;
    p.lives -= 1;
    sfx.playerHit();
    this.hitFlashT = 0.45;
    this.shakeT = Math.max(this.shakeT, 0.4);
    this.texts.push({ x: p.x, y: p.y - 60, life: 0.9, text: '-1', color: '#ff5544', size: 20 });
    if (p.lives <= 0) {
      this.startEnding(false);
    } else {
      p.invincibleT = 1.6;
      p.vy = -320;
      p.vx = fromDir * 240;
    }
    this.pushHud();
  }

  private fallDeath() {
    const p = this.player;
    if (this.ending || p.dead) return;
    // 重生保护期内再坠落：不扣命，直接拉回安全点（否则一直按右会在坑沿连锁掉命）
    if (p.invincibleT > 0) {
      this.respawnAtSafeX();
      this.texts.push({ x: p.x, y: p.y - 60, life: 0.7, text: 'MISS', color: '#8a94a6', size: 16 });
      return;
    }
    p.lives -= 1;
    this.hitFlashT = 0.4;
    sfx.fall();
    if (p.lives <= 0) {
      this.startEnding(false);
    } else {
      this.respawnAtSafeX();
      p.invincibleT = 2.2;
      this.texts.push({ x: p.x, y: p.y - 60, life: 1, text: '-1', color: '#ff5544', size: 20 });
    }
    this.pushHud();
  }

  // 回到坑前安全点，并把镜头一起拉回去，避免重生在画面外
  private respawnAtSafeX() {
    const p = this.player;
    p.x = p.lastSafeX;
    p.y = p.lastSafeY - 6;
    p.vx = 0;
    p.vy = 0;
    p.onGround = true;
    if (!this.bossSpawned) {
      this.camX = clamp(p.x - VIEW_W * 0.38, 0, Math.max(0, this.level.width - VIEW_W));
    }
  }

  // ---------- 调试接口（仅 ?debug=1 时由 GameStage 调用） ----------
  setPlayerPosition(x: number, y?: number) {
    this.player.x = x;
    this.player.y = y ?? this.level.groundY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.dead = false;
    this.player.lastSafeX = this.player.x;
    this.player.lastSafeY = this.player.y;
    this.camX = clamp(this.player.x - VIEW_W * 0.38, 0, Math.max(0, this.level.width - VIEW_W));
  }

  setBossHp(hp: number) {
    if (this.boss) this.boss.hp = Math.max(1, Math.min(this.boss.maxHp, hp));
  }

  setLives(lives: number) {
    this.player.lives = Math.max(1, lives);
    this.pushHud();
  }

  setInvincible(seconds: number) {
    this.player.invincibleT = Math.max(0, seconds);
  }

  private supportPlatformAt(x: number, y: number) {
    for (const plat of this.platforms) {
      if (x >= plat.x - 2 && x <= plat.x + plat.w + 2 && Math.abs(plat.y - y) < 3) return plat;
    }
    return null;
  }

  private startEnding(won: boolean) {
    if (this.ending) return;
    this.ending = true;
    this.endWon = won;
    // 结算前把最后一击的加分算进总分（update 在 ending 后提前 return，不会重算）
    this.score = this.killScore + Math.floor(this.distScore);
    this.endTimer = won ? 2.2 : 2.0;
    this.timeScale = 0.3;
    this.shakeT = Math.max(this.shakeT, 0.6);
    sfx.stopMusic();
    if (won) {
      sfx.win();
    } else {
      sfx.lose();
      this.player.dead = true;
      this.explode(this.player.x, this.player.y - 24, 30, ['#ff5544', '#ffd23e', '#ffffff']);
    }
  }

  // ---------- 粒子与飘字 ----------
  private explode(x: number, y: number, n: number, colors: string[]) {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 260;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 60,
        life: 0.4 + Math.random() * 0.5,
        maxLife: 0.9,
        size: 2 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        grav: 300,
      });
    }
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
  }

  private dust(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y - 2,
        vx: (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 50,
        life: 0.3 + Math.random() * 0.2,
        maxLife: 0.5,
        size: 2 + Math.random() * 2,
        color: '#8a8f9c',
        grav: 120,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.grav * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  private updateTexts(dt: number) {
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 42 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  private pushHud() {
    const p = this.player;
    const snap: HudSnapshot = {
      score: Math.floor(this.score),
      lives: Math.max(0, p.lives),
      combo: this.comboT > 0 ? this.comboCount : 0,
      multiplier: this.comboCount >= 2 && this.comboT > 0 ? 1.5 : 1,
      bossHp: this.boss ? Math.max(0, this.boss.hp) : -1,
      bossMaxHp: this.boss ? this.boss.maxHp : 1,
      progress: clamp(p.x / this.level.bossTriggerX, 0, 1),
    };
    const key = `${snap.score}|${snap.lives}|${snap.combo}|${snap.bossHp}|${Math.floor(snap.progress * 100)}`;
    if (key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.cb.onHud(snap);
    }
  }

  // ---------- 渲染 ----------
  private draw() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    // 逻辑坐标始终是 960×540，backing store 可能更大（见 setRenderScale）
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    const camY = this.level.height - VIEW_H;
    const horizon = this.level.groundY - camY;

    // 天空
    if (this.skyGrad) {
      ctx.fillStyle = this.skyGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    // 星星
    for (const s of this.stars) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 1.5 + s.p));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    // 地平线光晕
    if (this.glowGrad) {
      ctx.fillStyle = this.glowGrad;
      ctx.fillRect(VIEW_W - 340, 10, 340, 260);
    }
    // 远景山丘（视差 0.2）
    const farOff = this.camX * 0.2;
    ctx.fillStyle = this.theme.far;
    for (const h of this.farHills) {
      const sx = h.x - farOff;
      if (sx + h.w < -50 || sx > VIEW_W + 50) continue;
      ctx.beginPath();
      ctx.moveTo(sx, horizon);
      ctx.lineTo(sx + h.w / 2, horizon - h.h);
      ctx.lineTo(sx + h.w, horizon);
      ctx.closePath();
      ctx.fill();
    }
    // 中景植被/建筑（视差 0.5）
    const midOff = this.camX * 0.5;
    ctx.fillStyle = this.theme.mid;
    for (const d of this.midDeco) {
      const sx = d.x - midOff;
      if (sx + d.w < -40 || sx > VIEW_W + 40) continue;
      if (d.kind === 0) {
        ctx.fillRect(sx + d.w / 2 - 4, horizon - d.h, 8, d.h);
        ctx.fillRect(sx, horizon - d.h, d.w, 18);
      } else if (d.kind === 1) {
        ctx.fillRect(sx, horizon - d.h * 0.7, d.w, d.h * 0.7);
      } else {
        ctx.beginPath();
        ctx.moveTo(sx, horizon);
        ctx.lineTo(sx + d.w / 2, horizon - d.h);
        ctx.lineTo(sx + d.w, horizon);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 世界空间
    const shakeX = this.shakeT > 0 ? (Math.random() - 0.5) * this.shakeT * 30 : 0;
    const shakeY = this.shakeT > 0 ? (Math.random() - 0.5) * this.shakeT * 20 : 0;
    ctx.save();
    ctx.translate(Math.round(-this.camX + shakeX), Math.round(-camY + shakeY));

    // 深渊
    for (const pit of this.pitList) {
      ctx.fillStyle = '#04050a';
      ctx.fillRect(pit.x, this.level.groundY, pit.w, VIEW_H);
    }
    // 地面与平台
    for (const plat of this.platforms) {
      if (plat.x + plat.w < this.camX - 20 || plat.x > this.camX + VIEW_W + 20) continue;
      ctx.fillStyle = plat.float ? this.theme.platformFill : this.theme.groundFill;
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = plat.float ? this.theme.platformTop : this.theme.groundTop;
      ctx.fillRect(plat.x, plat.y, plat.w, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      const start = Math.floor(plat.x / 28) * 28;
      for (let sx = start; sx < plat.x + plat.w; sx += 28) {
        const hsh = ((sx * 73856093) ^ Math.round(plat.y * 19349663)) >>> 0;
        if (hsh % 3 === 0) {
          ctx.fillRect(Math.max(sx, plat.x) + (hsh % 17), plat.y + 8 + (hsh % 20), 4, 4);
        }
      }
    }

    for (const e of this.enemies) this.drawEnemy(e);
    if (this.boss) this.drawBoss(this.boss);
    this.drawPlayer();

    // 子弹
    for (const b of this.playerBullets) {
      ctx.fillStyle = 'rgba(255,210,62,0.4)';
      ctx.fillRect(b.x - 16, b.y - 1, 10, 2);
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(b.x - 7, b.y - 2, 14, 4);
    }
    for (const b of this.enemyBullets) {
      ctx.fillStyle = 'rgba(255,77,77,0.35)';
      ctx.fillRect(b.x - 6, b.y - 6, 12, 12);
      ctx.fillStyle = '#ff4d4d';
      ctx.fillRect(b.x - 4, b.y - 4, 8, 8);
    }

    // 粒子
    for (const pt of this.particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 飘字
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = clamp(t.life / 0.9, 0, 1);
      ctx.fillStyle = t.color;
      ctx.font = `${t.size}px ${FONT}`;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 屏幕空间：受伤红框
    if (this.hitFlashT > 0) {
      ctx.strokeStyle = `rgba(255,60,50,${(this.hitFlashT / 0.45).toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, VIEW_W - 10, VIEW_H - 10);
    }
    // 关卡开场字
    if (this.introT > 0 && !this.ending) {
      const a = this.introT > 2.4 ? (3 - this.introT) / 0.6 : Math.min(1, this.introT / 0.6);
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd23e';
      ctx.font = `34px ${FONT}`;
      ctx.fillText(`STAGE ${this.stageIndex + 1}  ${this.level.name}`, VIEW_W / 2, 180);
      ctx.fillStyle = '#ffffff';
      ctx.font = `18px ${FONT}`;
      ctx.fillText('向右推进，消灭敌方 Boss！', VIEW_W / 2, 214);
      ctx.globalAlpha = 1;
    }
    // Boss 警告
    if (this.bossWarnT > 0 && Math.floor(this.bossWarnT * 6) % 2 === 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff4d4d';
      ctx.font = `30px ${FONT}`;
      ctx.fillText(`!! WARNING - ${this.bossName} 接近 !!`, VIEW_W / 2, 120);
    }
    ctx.textAlign = 'left';
  }

  private drawEnemy(e: Enemy) {
    const ctx = this.ctx;
    const f: 1 | -1 = e.dir > 0 ? 1 : -1;
    let sprite;
    if (e.kind === 'shooter') sprite = turret();
    else if (e.kind === 'elite') sprite = Math.floor(e.animT * 7) % 2 === 0 ? eliteA() : eliteB();
    else sprite = Math.floor(e.animT * 9) % 2 === 0 ? runnerA() : runnerB();
    drawSprite(ctx, sprite, { x: e.x, bottom: e.y, facing: f, flash: e.flashT > 0, scale: 3 });

    // 枪口 / 炮口
    if (e.kind === 'shooter') {
      const by = Math.round(e.y - e.h * 0.55);
      ctx.fillStyle = '#12161f';
      ctx.fillRect(f > 0 ? e.x + 6 : e.x - 30, by, 24, 6);
      ctx.fillStyle = '#ff4d4d';
      ctx.fillRect(Math.round(e.x - 3), by - 6, 6, 4);
    } else {
      const gunY = Math.round(e.y - e.h * 0.62);
      ctx.fillStyle = '#232a36';
      ctx.fillRect(f > 0 ? e.x : e.x - 20, gunY, 20, 4);
      if (e.kind === 'elite') {
        // 精英兵血条（受伤后可见）
        const pct = clamp(e.hp / 3, 0, 1);
        if (pct < 1) {
          const bw = 30;
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - e.h - 10), bw, 4);
          ctx.fillStyle = '#ffb35c';
          ctx.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - e.h - 10), Math.round(bw * pct), 4);
        }
      }
    }
  }

  private drawBoss(b: BossState) {
    const ctx = this.ctx;
    const left = Math.round(b.x - b.w / 2);
    const top = Math.round(b.y - b.h);
    const coreX = b.x - b.w * 0.18;
    const coreY = top + b.h * 0.45;
    // 投影
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 4, b.w * 0.62, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // 履带（滚动条纹）
    const treadTop = Math.round(b.y - 30);
    ctx.fillStyle = '#151922';
    ctx.fillRect(left - 16, treadTop, b.w + 32, 30);
    ctx.fillStyle = '#2b3242';
    ctx.fillRect(left - 16, treadTop, b.w + 32, 19);
    ctx.fillStyle = '#0d1017';
    const roll = (b.t * 26) % 14;
    for (let x = left - 16 - 14; x < left + b.w + 16; x += 14) {
      ctx.fillRect(Math.round(x + roll), treadTop + 4, 6, 11);
    }
    // 承重轮
    ctx.fillStyle = '#3d4763';
    for (let i = 0; i < 5; i++) {
      const wx = left + 4 + Math.round(i * ((b.w - 8) / 4));
      ctx.beginPath();
      ctx.arc(wx, treadTop + 24, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b2130';
      ctx.beginPath();
      ctx.arc(wx, treadTop + 24, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d4763';
    }
    // 机身
    ctx.fillStyle = '#39415a';
    ctx.fillRect(left, top + 34, b.w, b.h - 66);
    ctx.fillStyle = '#2a3145';
    ctx.fillRect(left + 6, top + 40, b.w - 12, 12);
    ctx.fillStyle = '#4a5474';
    ctx.fillRect(left + 6, top + 36, b.w - 12, 4);
    // 装甲铆钉
    ctx.fillStyle = '#586180';
    for (let x = left + 12; x < left + b.w - 8; x += 22) {
      ctx.fillRect(x, top + 56, 3, 3);
      ctx.fillRect(x, top + b.h - 58, 3, 3);
    }
    // 炮塔颈部
    ctx.fillStyle = '#2b3245';
    ctx.fillRect(left + 26, top + 26, b.w - 62, 14);
    // 炮塔
    ctx.fillStyle = '#424c68';
    ctx.fillRect(left + 18, top + 2, b.w - 58, 30);
    ctx.fillStyle = '#5a6688';
    ctx.fillRect(left + 18, top + 2, b.w - 58, 5);
    // 主炮（开火后坐）
    const recoil = b.shootT > 1.45 - this.stageIndex * 0.25 ? 8 : 0;
    const barrelY = top + 12 + recoil;
    ctx.fillStyle = '#161b26';
    ctx.fillRect(left - 52 + recoil, barrelY, 62, 13);
    ctx.fillStyle = '#39415a';
    ctx.fillRect(left - 52 + recoil, barrelY, 62, 4);
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(left - 54 + recoil, barrelY - 2, 8, 17);
    // 警示灯
    const blink = Math.sin(b.t * 9) > 0;
    ctx.fillStyle = blink ? '#ff4d4d' : '#5a1d1d';
    ctx.fillRect(left + 26, top + 6, 5, 5);
    ctx.fillStyle = blink ? '#5a1d1d' : '#ffd23e';
    ctx.fillRect(left + b.w - 44, top + 6, 5, 5);
    // 天线
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(left + b.w - 28, top - 24, 7, 34);
    ctx.fillStyle = '#6b7699';
    ctx.fillRect(left + b.w - 26, top - 22, 3, 32);
    ctx.fillStyle = blink ? '#ff4d4d' : '#3a2a2a';
    ctx.fillRect(left + b.w - 27, top - 26, 5, 5);
    // 核心（弱点）
    const pulse = 0.55 + 0.45 * Math.sin(b.t * 6);
    ctx.fillStyle = `rgba(255,77,77,${(pulse * 0.45).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(coreX, coreY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,77,77,${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(coreX, coreY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(coreX, coreY, 6, 0, Math.PI * 2);
    ctx.fill();
    // 硬边描边：统一像素美术的轮廓语言
    ctx.strokeStyle = '#0b0e14';
    ctx.lineWidth = 3;
    ctx.strokeRect(left - 1.5, top + 0.5, b.w - 54, 31);
    ctx.strokeRect(left - 1.5, top + 33.5, b.w + 3, b.h - 64);
    // 主题色饰条与排气
    ctx.fillStyle = this.theme.accent;
    ctx.fillRect(left, top + b.h - 40, b.w, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < 3; i++) ctx.fillRect(left + 14 + i * 10, top + b.h - 30, 6, 18);
    if (b.flashT > 0) {
      ctx.fillStyle = `rgba(255,255,255,${(b.flashT / 0.1 * 0.6).toFixed(3)})`;
      ctx.fillRect(left - 16, top - 26, b.w + 32, b.h + 30);
    }
  }

  private drawPlayer() {
    const ctx = this.ctx;
    const p = this.player;
    if (p.dead) return;
    // 无敌闪烁
    if (p.invincibleT > 0 && Math.floor(p.invincibleT * 14) % 2 === 0) return;
    const f: 1 | -1 = p.facing >= 0 ? 1 : -1;
    let sprite = heroIdle();
    if (p.crouching) sprite = heroCrouch();
    else if (!p.onGround) sprite = heroJump();
    else if (Math.abs(p.vx) > 20) sprite = Math.floor(p.runPhase * 1.4) % 2 === 0 ? heroRunA() : heroRunB();
    drawSprite(ctx, sprite, { x: p.x, bottom: p.y, facing: f, scale: 3 });

    // 步枪与枪口火光（跟随朝向，蹲下时枪口压低）
    const gunY = Math.round(p.y - (p.crouching ? 30 : 44));
    const shoulderX = Math.round(p.x + f * 2);
    const gunLen = 24;
    ctx.fillStyle = '#2b3140';
    ctx.fillRect(f > 0 ? shoulderX : shoulderX - gunLen, gunY, gunLen, 4);
    ctx.fillStyle = '#59637a';
    ctx.fillRect(f > 0 ? shoulderX : shoulderX - gunLen, gunY, gunLen, 1);
    ctx.fillStyle = '#1a1e28';
    ctx.fillRect(f > 0 ? shoulderX + 14 : shoulderX - 20, gunY + 2, 8, 6);
    if (p.shootCd > SHOOT_CD - 0.06) {
      const mx = f > 0 ? shoulderX + gunLen : shoulderX - gunLen;
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(mx, gunY - 2, f > 0 ? 6 : -6, 7);
      ctx.fillStyle = 'rgba(255,210,62,0.3)';
      ctx.fillRect(mx, gunY - 4, f > 0 ? 10 : -10, 11);
    }
  }
}
