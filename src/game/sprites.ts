// 像素精灵：用字符网格定义，运行时烘焙成离屏 canvas，绘制时整数倍放大保持像素锐利
export type Palette = Record<string, string>;

export interface Sprite {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}

const OUTLINE = '#0b0e14';

const HERO_PALETTE: Palette = {
  K: OUTLINE,
  S: '#f2c08d',
  s: '#c98a5e',
  R: '#e8402f',
  r: '#a21f1a',
  T: '#6b3f22',
  P: '#2f5bb7',
  p: '#1b3a7d',
  B: '#7a5230',
  b: '#4a2f1a',
  G: '#39414f',
  g: '#7d8998',
};

const ENEMY_PALETTE: Palette = {
  K: OUTLINE,
  H: '#48566b',
  h: '#2f3a49',
  S: '#d9a06f',
  s: '#a97247',
  U: '#6e798c',
  u: '#454e5e',
  P: '#333a4a',
  p: '#20252f',
  B: '#2a2018',
  M: '#1d232e',
  R: '#ef3b3b',
};

const ELITE_PALETTE: Palette = {
  K: OUTLINE,
  H: '#8a4d2f',
  h: '#5c2f1c',
  S: '#e8a874',
  s: '#b87a4a',
  U: '#a85c33',
  u: '#6f3a1f',
  P: '#4a2a1a',
  p: '#2d1a10',
  B: '#2a2018',
  M: '#241a14',
  R: '#ffb35c',
};

// 主角（13 × 23 网格，×2 = 26 × 46）
const HERO_BASE = [
  '.....KKK.....',
  '....KRRRK....',
  '...KRRRRRK...',
  '...KSSSSSK...',
  '...KSKSKSK...',
  '...KSSSSSK...',
  '....KSSSK....',
  '..KSSSSSSSK..',
  '..KSSSSSSSK..',
  '..KSSTTSSSK..',
  '..KSttttSSK..',
  '..KSSSSSSSK..',
  '..KSSSSSSSK..',
  '...KSSSSSK...',
  '...KTTTTTK...',
  '..KPPPPPPPK..',
  '..KPPPKPPPK..',
  '..KPPPKPPPK..',
  '..KpPPKPPpK..',
  '..KBBBKBBBK..',
  '..KBBBKBBBK..',
  '...KKK.KKK...',
];

function withLowerBody(base: string[], legs: string[]) {
  const rows = [...base];
  for (let i = 0; i < legs.length; i++) rows[15 + i] = legs[i];
  return rows;
}

const HERO_RUN_A = withLowerBody(HERO_BASE, [
  '..KPPPPPPPK..',
  '..KPPPPKPPK..',
  '.KPPPK.KPPK..',
  '.KpPK..KpPK..',
  '.KBBB..KBBBK.',
  'KBBK....KBBBK',
  '.KK......KKK.',
]);

const HERO_RUN_B = withLowerBody(HERO_BASE, [
  '..KPPPPPPPK..',
  '..KPPKPPPPK..',
  '..KPPK.KPPPK.',
  '..KpPK..KpPK.',
  '.KBBBK..KBBB.',
  'KBBBK....KBBK',
  '.KKK......KK.',
]);

const HERO_JUMP = withLowerBody(HERO_BASE, [
  '..KPPPPPPPK..',
  '.KPPPPKPPPK..',
  '.KPPPK.KPPPK.',
  'KpPK....KpPK.',
  'KBBK....KBBBK',
  '.KK......KKKK',
  '.............',
]);

const HERO_CROUCH = [
  '.............',
  '.............',
  '.............',
  '.............',
  '.............',
  '.............',
  '.....KKK.....',
  '....KRRRK....',
  '...KRRRRRK...',
  '...KSSSSSK...',
  '...KSKSKSK...',
  '...KSSSSSK...',
  '....KSSSK....',
  '..KSSSSSSSK..',
  '..KTTTTTTTK..',
  '..KPPPPPPPK..',
  '..KPPPPPPPK..',
  '..KpPPPPPPK..',
  '..KBBBBBBBK..',
  '..KBBBBBBBK..',
  '...KKKKKKK...',
];

// 杂兵（13 × 21 网格，×2 = 26 × 42）
const RUNNER_A = [
  '....KKKKK....',
  '...KHHHHHK...',
  '...KHHHHHK...',
  '...KSSSSSK...',
  '...KSKSKSK...',
  '...KSSSSSK...',
  '..KUUUUUUUK..',
  '..KUUUUUUUK..',
  '..KUUUUUUUK..',
  '..KUuuuuuUK..',
  '..KUUUUUUUK..',
  '...KUUUUUK...',
  '...KuuuuuK...',
  '...KPPKPPK...',
  '..KPPPKPPPK..',
  '.KPPPK.KPPPK.',
  '.KpPK...KpPK.',
  'KBBBK...KBBK.',
  'KBBK.....KBBK',
  '.KK.......KK.',
];

const RUNNER_B = [
  '....KKKKK....',
  '...KHHHHHK...',
  '...KHHHHHK...',
  '...KSSSSSK...',
  '...KSKSKSK...',
  '...KSSSSSK...',
  '..KUUUUUUUK..',
  '..KUUUUUUUK..',
  '..KUUUUUUUK..',
  '..KUuuuuuUK..',
  '..KUUUUUUUK..',
  '...KUUUUUK...',
  '...KuuuuuK...',
  '...KPPKPPK...',
  '..KPPKPPK....',
  '..KPPKPPK....',
  '.KpPK.KpPK...',
  'KBBBK..KBBBK.',
  'KBBK....KBBK.',
  '.KK......KK..',
];

// 精英兵（16 × 25 网格，×2 = 32 × 50）
const ELITE_A = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '....KHHHHHHK....',
  '....KSSSSSSK....',
  '....KSKSSKSK....',
  '....KSSSSSSK....',
  '.....KSSSSK.....',
  '...KUUUUUUUUK...',
  '..KUUUUUUUUUUK..',
  '..KUUURRRUUUU K.',
  '..KUUURRRUUUUU K',
  '..KUUUUUUUUUUUK.',
  '..KUuuuuuuuuUK..',
  '..KUUUUUUUUUUK..',
  '...KUUUUUUUUK...',
  '...KuuuuuuuuK...',
  '...KPPPPPPPPK...',
  '...KPPPKPPPPK...',
  '...KPPPKPPPPK...',
  '..KPPPK.KPPPK...',
  '..KpPPK.KPpPK...',
  '.KBBBBK.KBBBBK..',
  '.KBBBK...KBBBK..',
  '..KKK.....KKK...',
];

const ELITE_B = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '....KHHHHHHK....',
  '....KSSSSSSK....',
  '....KSKSSKSK....',
  '....KSSSSSSK....',
  '.....KSSSSK.....',
  '...KUUUUUUUUK...',
  '..KUUUUUUUUUUK..',
  '..KUUURRRUUUUUK.',
  '..KUUURRRUUUUUK.',
  '..KUUUUUUUUUUUK.',
  '..KUuuuuuuuuUK..',
  '..KUUUUUUUUUUK..',
  '...KUUUUUUUUK...',
  '...KuuuuuuuuK...',
  '...KPPPPPPPPK...',
  '...KPPPKKPPPK...',
  '...KPPPK.KPPPK..',
  '..KPPPK...KPPPK.',
  '..KpPK.....KpPK.',
  '..KBBK.....KBBK.',
  '.KBBBK.....KBBBK',
  '..KKK.......KKK.',
];

// 炮台兵（18 × 17 网格，×2 = 36 × 34）
const TURRET = [
  '..................',
  '.....KKKKKKK......',
  '....KHHHHHHHK.....',
  '....KHHHHHHHK.....',
  '....KSSSSSSSK.....',
  '....KSKSSKSSK.....',
  '....KSSSSSSSK.....',
  '.....KSSSSSK......',
  '...KUUUUUUUUUK....',
  '..KUUUUUUUUUUUK...',
  '..KUuuuuuuuuuUK...',
  '..KUUUUUUUUUUUK...',
  '.KMMUUUUUUUUUMMK..',
  'KMMMMMMMMMMMMMMMK.',
  '.KKPPKPPPPPKPPKK..',
  '...KBBKKKKBBK.....',
  '...KKK....KKK.....',
];

function buildSprite(rows: string[], palette: Palette, name: string): Sprite {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvas, w, h };
  ctx.imageSmoothingEnabled = false;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  canvas.dataset.sprite = name;
  return { canvas, w, h };
}

const cache = new Map<string, Sprite>();

function sprite(name: string, rows: string[], palette: Palette) {
  const hit = cache.get(name);
  if (hit) return hit;
  const built = buildSprite(rows, palette, name);
  cache.set(name, built);
  return built;
}

export const heroIdle = () => sprite('hero-idle', HERO_BASE, HERO_PALETTE);
export const heroRunA = () => sprite('hero-runA', HERO_RUN_A, HERO_PALETTE);
export const heroRunB = () => sprite('hero-runB', HERO_RUN_B, HERO_PALETTE);
export const heroJump = () => sprite('hero-jump', HERO_JUMP, HERO_PALETTE);
export const heroCrouch = () => sprite('hero-crouch', HERO_CROUCH, HERO_PALETTE);
export const runnerA = () => sprite('runner-a', RUNNER_A, ENEMY_PALETTE);
export const runnerB = () => sprite('runner-b', RUNNER_B, ENEMY_PALETTE);
export const eliteA = () => sprite('elite-a', ELITE_A, ELITE_PALETTE);
export const eliteB = () => sprite('elite-b', ELITE_B, ELITE_PALETTE);
export const turret = () => sprite('turret', TURRET, ENEMY_PALETTE);

export interface DrawSpriteOptions {
  /** 中心 x（世界坐标） */
  x: number;
  /** 底部 y（世界坐标） */
  bottom: number;
  facing?: 1 | -1;
  scale?: number;
  alpha?: number;
  /** 受击闪白 */
  flash?: boolean;
}

export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, opts: DrawSpriteOptions) {
  const scale = opts.scale ?? 2;
  const w = s.w * scale;
  const h = s.h * scale;
  const dx = Math.round(opts.x - w / 2);
  const dy = Math.round(opts.bottom - h);
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.imageSmoothingEnabled = false;
  if (opts.flash) ctx.filter = 'brightness(3.4) saturate(0.2)';
  if (opts.facing === -1) {
    const cx = Math.round(opts.x) * 2;
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(s.canvas, dx, dy, w, h);
  ctx.restore();
  return { w, h, dx, dy };
}
