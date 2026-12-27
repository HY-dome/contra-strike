import type { ReactNode } from 'react';
import heroArt from '@/assets/hero-jungle.jpg';

export type UiState = 'idle' | 'playing' | 'paused' | 'won' | 'lost';

interface MenuOverlayProps {
  ui: Exclude<UiState, 'playing'>;
  stageIndex: number;
  stageCount: number;
  levelName: string;
  score: number;
  highScore: number;
  isRecord: boolean;
  isTouch: boolean;
  onStart: () => void;
  onResume: () => void;
  onRetry: () => void;
  onNext: () => void;
  onHome: () => void;
}

function rating(score: number) {
  if (score >= 4200) return 'S';
  if (score >= 3400) return 'A';
  if (score >= 2600) return 'B';
  return 'C';
}

function Key({ children }: { children: ReactNode }) {
  return <kbd className="keycap font-board text-[0.95em]">{children}</kbd>;
}

function StatCell({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div
      className="chamfer-sm bg-black/45 px-2 py-2 text-center"
      style={{ boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.22)' }}
    >
      <div className="text-[clamp(0.5rem,1.35vmin,0.66rem)] tracking-[0.18em] text-amber-200/55">{label}</div>
      <div
        className={`font-pixel mt-1.5 tabular-nums ${accent ? 'glow-amber text-[var(--arcade-amber)]' : 'text-amber-50'}`}
        style={{ fontSize: 'clamp(0.85rem,2.4vmin,1.4rem)' }}
      >
        {value}
      </div>
    </div>
  );
}

/** 面板顶部的斜纹标题条 */
function Ribbon({ label, tone }: { label: string; tone: 'amber' | 'red' | 'cyan' }) {
  const color = tone === 'red' ? '#ff3b30' : tone === 'cyan' ? '#63e6ff' : '#ffd23e';
  return (
    <div
      className="relative overflow-hidden"
      style={{
        background: `linear-gradient(90deg, ${color}22, ${color}0a 40%, ${color}22)`,
        boxShadow: `inset 0 -1px 0 ${color}55`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage: `repeating-linear-gradient(115deg, ${color} 0 6px, transparent 6px 14px)`,
        }}
      />
      <div
        className="font-pixel relative py-2.5 text-center"
        style={{
          color,
          fontSize: 'clamp(0.66rem,1.9vmin,1rem)',
          letterSpacing: '0.22em',
          textShadow: `0 0 14px ${color}80`,
        }}
      >
        {label}
      </div>
    </div>
  );
}

function PrimaryBtn({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="arcade-btn chamfer-btn w-full py-2.5 text-[clamp(0.72rem,1.9vmin,0.95rem)] font-bold tracking-[0.28em]"
    >
      {children}
    </button>
  );
}

function GhostBtn({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="arcade-ghost chamfer-btn w-full py-2 text-[clamp(0.66rem,1.7vmin,0.86rem)] tracking-[0.24em]"
    >
      {children}
    </button>
  );
}

function RecordTag() {
  return (
    <div
      className="font-pixel inline-block"
      style={{
        fontSize: 'clamp(0.5rem,1.5vmin,0.7rem)',
        padding: '0.4em 0.8em',
        color: '#1a1206',
        background: 'linear-gradient(180deg,#ffe98a,#ffc21f)',
        boxShadow: '0 0 18px rgba(255,210,62,0.55), inset 0 -2px 0 rgba(0,0,0,0.25)',
        letterSpacing: '0.16em',
      }}
    >
      NEW RECORD
    </div>
  );
}

export default function MenuOverlay({
  ui,
  stageIndex,
  stageCount,
  levelName,
  score,
  highScore,
  isRecord,
  isTouch,
  onStart,
  onResume,
  onRetry,
  onNext,
  onHome,
}: MenuOverlayProps) {
  if (ui === 'idle') {
    return (
      <div className="absolute inset-0 z-40 overflow-hidden bg-black">
        <img
          src={heroArt}
          alt="魂斗罗突击像素主视觉"
          className="absolute inset-0 h-full w-full object-cover opacity-80 [image-rendering:auto]"
          style={{ filter: 'saturate(1.08) contrast(1.06)' }}
          draggable={false}
        />
        {/* 上压暗给标题留对比，下压暗给按钮与提示留底 */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,6,11,0.92) 0%, rgba(4,6,11,0.42) 34%, rgba(4,6,11,0.82) 74%, rgba(4,6,11,0.96) 100%)',
          }}
        />
        <div className="scanlines vignette pointer-events-none absolute inset-0" />

        <div className="relative z-10 flex h-full flex-col">
          {/* 顶栏：品牌 + 关卡数 */}
          <div className="flex items-center justify-between px-4 py-2.5 [@media(max-height:430px)]:py-1.5">
            <div className="flex items-center gap-2">
              <img
                src={`${import.meta.env.BASE_URL}logo-96.png`}
                alt="CONTRA STRIKE"
                className="shrink-0 rounded-[3px] ring-1 ring-amber-300/40"
                style={{
                  height: 'clamp(18px, 2.9vmin, 26px)',
                  width: 'clamp(18px, 2.9vmin, 26px)',
                  boxShadow: '0 0 10px rgba(255,59,48,0.45)',
                  imageRendering: 'pixelated',
                }}
              />
              <span className="font-pixel text-[clamp(0.42rem,1.2vmin,0.6rem)] tracking-[0.2em] text-amber-100/70">
                LUOGENG ARCADE
              </span>
            </div>
            <span className="font-pixel text-[clamp(0.42rem,1.2vmin,0.6rem)] tracking-[0.14em] text-amber-100/45">
              {String(stageCount).padStart(2, '0')} STAGES
            </span>
          </div>

          {/* 主视觉区 */}
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-5 text-center">
            <div className="flex items-center justify-center gap-2">
              <span className="h-px w-6 bg-[var(--arcade-amber)]/60" />
              <span className="font-pixel text-[clamp(0.4rem,1.15vmin,0.58rem)] tracking-[0.34em] text-[var(--arcade-amber)]/80">
                RUN AND GUN
              </span>
              <span className="h-px w-6 bg-[var(--arcade-amber)]/60" />
            </div>

            <h1
              className="title-arcade font-pixel mt-2 leading-[1.15]"
              style={{ fontSize: 'clamp(1.15rem,7.4vmin,3rem)', letterSpacing: '0.04em' }}
            >
              CONTRA STRIKE
            </h1>

            <div className="mt-2 flex items-center justify-center gap-2.5">
              <span className="h-px w-8 bg-white/25" />
              <span className="text-[clamp(0.72rem,1.9vmin,1rem)] tracking-[0.42em] text-amber-50/90">
                魂斗罗 · 突击行动
              </span>
              <span className="h-px w-8 bg-white/25" />
            </div>

            <button
              type="button"
              onClick={onStart}
              className="arcade-btn chamfer-btn mt-4 px-9 py-2.5 text-[clamp(0.72rem,2vmin,1rem)] font-bold tracking-[0.3em]"
            >
              开始任务
            </button>

            <div
              className="chamfer-sm mt-3 inline-flex animate-pulse items-center bg-black/65 px-3.5 py-1.5"
              style={{ boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.28)' }}
            >
              <span className="font-pixel text-[clamp(0.44rem,1.3vmin,0.62rem)] tracking-[0.26em] text-amber-100">
                PRESS ANY KEY
              </span>
              <span className="font-pixel ml-2 text-[clamp(0.4rem,1.15vmin,0.55rem)] tracking-[0.2em] text-amber-100/45">
                / TAP TO START
              </span>
            </div>

            {/* 关卡清单 */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {Array.from({ length: stageCount }).map((_, i) => {
                const diff = ['EASY', 'NORMAL', 'HARD'][i] ?? '';
                return (
                  <span
                    key={i}
                    className="chamfer-sm flex items-center gap-1.5 bg-black/55 px-2 py-1"
                    style={{ boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.18)' }}
                  >
                    <span className="font-pixel text-[clamp(0.44rem,1.25vmin,0.62rem)] text-[var(--arcade-amber)]/85">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[clamp(0.58rem,1.5vmin,0.78rem)] tracking-[0.16em] text-white/70">{diff}</span>
                  </span>
                );
              })}
            </div>

            {/* 操作说明 */}
            <div
              className="chamfer-sm mt-2.5 w-full max-w-[min(32rem,66%)] bg-black/55 px-3 py-2 text-left backdrop-blur-sm"
              style={{ boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.16)' }}
            >
              {isTouch ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[clamp(0.55rem,1.45vmin,0.75rem)] text-white/65">
                  <div className="flex items-center gap-1">
                    <span className="text-[var(--arcade-amber)]/80">十字</span>移动 / 蹲下
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[var(--arcade-amber)]">JUMP</span>跳跃
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[var(--arcade-red)]">FIRE</span>射击
                  </div>
                  <div>向右推进，击败关底 BOSS</div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[clamp(0.55rem,1.45vmin,0.75rem)] text-white/65">
                  <span className="flex items-center gap-1">
                    移动
                    <Key>A</Key>
                    <Key>D</Key>
                    <span className="text-white/30">/</span>
                    <Key>←</Key>
                    <Key>→</Key>
                  </span>
                  <span className="flex items-center gap-1">
                    跳跃
                    <Key>W</Key>
                    <Key>空格</Key>
                  </span>
                  <span className="flex items-center gap-1">
                    射击
                    <Key>K</Key>
                    <Key>L</Key>
                  </span>
                  <span className="flex items-center gap-1">
                    蹲下
                    <Key>S</Key>
                    <Key>↓</Key>
                  </span>
                  <span className="flex items-center gap-1">
                    暂停
                    <Key>Esc</Key>
                  </span>
                  <span className="flex items-center gap-1">
                    目标
                    <span className="text-amber-100/70">推进并击败 BOSS</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 底栏：最高分 */}
          <div className="flex items-center justify-between px-4 pb-2.5 pt-1.5">
            <span className="font-pixel text-[clamp(0.36rem,1vmin,0.5rem)] tracking-[0.2em] text-amber-100/30">
              1 CREDIT
            </span>
            <div
              className="plate chamfer-sm flex items-baseline gap-2 px-3 py-1"
            >
              <span className="font-pixel text-[clamp(0.42rem,1.2vmin,0.6rem)] tracking-[0.2em] text-amber-200/55">
                HI-SCORE
              </span>
              <span className="font-board glow-amber tabular-nums text-[clamp(0.8rem,2vmin,1.05rem)] leading-none text-[var(--arcade-amber)]">
                {String(highScore).padStart(6, '0')}
              </span>
            </div>
            <span className="font-pixel text-[clamp(0.36rem,1vmin,0.5rem)] tracking-[0.2em] text-amber-100/30">
              v1.0
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (ui === 'paused') {
    return (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/72 backdrop-blur-[3px]">
        <div className="panel chamfer max-h-[94%] w-[min(22rem,90%)] overflow-y-auto">
          <Ribbon label="PAUSED" tone="amber" />
          <div className="px-5 py-4 text-center">
            <div className="text-[clamp(0.7rem,1.8vmin,0.9rem)] tracking-[0.2em] text-white/55">游戏已暂停</div>
            <div
              className="chamfer-sm mt-3 grid grid-cols-2 gap-2 bg-black/45 px-3 py-2 text-left"
              style={{ boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.18)' }}
            >
              <div>
                <div className="text-[clamp(0.45rem,1.2vmin,0.6rem)] tracking-[0.18em] text-amber-200/50">STAGE</div>
                <div className="mt-1 text-[clamp(0.7rem,1.8vmin,0.9rem)] tracking-[0.12em] text-amber-50/85">
                  {String(stageIndex + 1).padStart(2, '0')} · {levelName}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[clamp(0.45rem,1.2vmin,0.6rem)] tracking-[0.18em] text-amber-200/50">SCORE</div>
                <div className="font-board mt-0.5 tabular-nums text-[clamp(0.95rem,2.4vmin,1.25rem)] leading-none text-amber-100">
                  {String(score).padStart(6, '0')}
                </div>
              </div>
            </div>
            <div className="mt-3.5 flex flex-col gap-2">
              <PrimaryBtn onClick={onResume}>继续战斗</PrimaryBtn>
              <GhostBtn onClick={onHome}>返回标题</GhostBtn>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isLastStage = stageIndex + 1 >= stageCount;

  if (ui === 'won') {
    return (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/78 backdrop-blur-[3px]">
        <div className="panel chamfer max-h-[94%] w-[min(24rem,92%)] overflow-y-auto">
          <Ribbon label={isLastStage ? 'ALL CLEAR' : 'MISSION COMPLETE'} tone="amber" />
          <div className="px-5 py-4 text-center">
            <div className="text-[clamp(0.66rem,1.7vmin,0.86rem)] tracking-[0.16em] text-white/55">
              {isLastStage ? '全部关卡攻克，你就是传说突击兵' : `${levelName} 已攻克`}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <StatCell label="SCORE" value={String(score)} />
              <div
                className="chamfer-sm flex flex-col items-center justify-center bg-black/45 py-2"
                style={{ boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.45)' }}
              >
                <div className="text-[clamp(0.5rem,1.35vmin,0.66rem)] tracking-[0.18em] text-amber-200/55">RANK</div>
                <div
                  className="font-pixel glow-amber mt-1 leading-none text-[var(--arcade-amber)]"
                  style={{ fontSize: 'clamp(1.35rem,4vmin,2.3rem)' }}
                >
                  {rating(score)}
                </div>
              </div>
              <StatCell label="BEST" value={String(highScore)} />
            </div>

            {isRecord && (
              <div className="mt-3">
                <RecordTag />
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              {!isLastStage && <PrimaryBtn onClick={onNext}>下一关</PrimaryBtn>}
              <GhostBtn onClick={onRetry}>重玩本关</GhostBtn>
              <GhostBtn onClick={onHome}>返回标题</GhostBtn>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/78 backdrop-blur-[3px]">
      <div className="panel chamfer max-h-[94%] w-[min(24rem,92%)] overflow-y-auto">
        <Ribbon label="GAME OVER" tone="red" />
        <div className="px-5 py-4 text-center">
          <div className="text-[clamp(0.66rem,1.7vmin,0.86rem)] tracking-[0.16em] text-white/55">
            突击失败，重整旗鼓再来一次
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <StatCell label="SCORE" value={String(score)} />
            <StatCell label="BEST" value={String(highScore)} />
          </div>
          {isRecord && (
            <div className="mt-3">
              <RecordTag />
            </div>
          )}
          <div className="mt-4 flex flex-col gap-2">
            <PrimaryBtn onClick={onRetry}>重试本关</PrimaryBtn>
            <GhostBtn onClick={onHome}>返回标题</GhostBtn>
          </div>
        </div>
      </div>
    </div>
  );
}
