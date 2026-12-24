import { useEffect, useState } from 'react';
import { Maximize, Minimize, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '@/game/engine';
import { sfx } from '@/game/audio';
import { isFullscreen, toggleFullscreen as toggleFs } from '@/game/fullscreen';

interface HudLayerProps {
  hud: HudSnapshot;
  levelName: string;
  highScore: number;
  showPause: boolean;
  isTouch: boolean;
  /** 画面是否被 180° 翻转（手机另一侧横屏时用） */
  flipped?: boolean;
  onFlip?: () => void;
  onPause: () => void;
}

/** 相对 HUD 缩放基准 --ui（由 GamePage 按舞台宽度注入）的尺寸写法 */
const u = (rem: number) => `calc(${rem}rem * var(--ui, 1))`;

export default function HudLayer({
  hud,
  levelName,
  highScore,
  showPause,
  isTouch,
  flipped = false,
  onFlip,
  onPause,
}: HudLayerProps) {
  const [muted, setMuted] = useState(() => sfx.isMuted);
  const [fs, setFs] = useState(false);
  const lifeSlots = Math.max(3, hud.lives);
  // 触屏用更大的点击区域（≥36px），键鼠保持紧凑
  const btn = isTouch ? u(2.9) : u(2);
  const progress = Math.max(0, Math.min(1, hud.progress));

  useEffect(() => {
    const sync = () => setFs(isFullscreen());
    document.addEventListener('fullscreenchange', sync);
    sync();
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const iconBtn =
    'pointer-events-auto plate chamfer-sm flex items-center justify-center text-amber-200/90 active:translate-y-px';

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 select-none"
      style={{
        paddingTop: `max(${u(0.55)}, env(safe-area-inset-top))`,
        paddingLeft: `max(${u(0.6)}, var(--sa-left, env(safe-area-inset-left)))`,
        paddingRight: `max(${u(0.6)}, var(--sa-right, env(safe-area-inset-right)))`,
      }}
    >
      <div className="flex items-start justify-between" style={{ gap: u(0.5) }}>
        {/* 1P 铭牌：生命 · 分数 · 推进度 */}
        <div
          className="plate chamfer-sm"
          style={{ padding: `${u(0.35)} ${u(0.5)} ${u(0.32)}`, minWidth: u(9.4) }}
        >
          <div className="flex items-center" style={{ gap: u(0.4) }}>
            <span
              className="font-pixel flex items-center justify-center bg-[var(--arcade-amber)] text-black"
              style={{ fontSize: u(0.46), padding: `${u(0.14)} ${u(0.22)}`, lineHeight: 1 }}
            >
              1P
            </span>
            <span className="flex items-center" style={{ gap: u(0.2) }}>
              {Array.from({ length: lifeSlots }).map((_, i) => (
                <svg
                  key={i}
                  viewBox="0 0 7 6"
                  shapeRendering="crispEdges"
                  style={{ width: u(0.82), height: u(0.7) }}
                  className={i < hud.lives ? 'text-[var(--arcade-red)]' : 'text-white/15'}
                  fill="currentColor"
                >
                  {/* 像素心：7×6 的方块拼图，和 16-bit 角色同一套语言 */}
                  <rect x="1" y="0" width="2" height="1" />
                  <rect x="4" y="0" width="2" height="1" />
                  <rect x="0" y="1" width="7" height="2" />
                  <rect x="1" y="3" width="5" height="1" />
                  <rect x="2" y="4" width="3" height="1" />
                  <rect x="3" y="5" width="1" height="1" />
                </svg>
              ))}
            </span>
          </div>

          <div
            className="font-board mt-0.5 tabular-nums text-amber-100"
            style={{ fontSize: u(1.55), letterSpacing: '0.12em', lineHeight: 1, textShadow: '0 0 10px rgba(255,210,62,0.45)' }}
          >
            {String(hud.score).padStart(6, '0')}
          </div>

          {/* 推进度：一条细发光条 */}
          <div
            className="mt-1 overflow-hidden bg-black/60"
            style={{ height: u(0.3), boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.22)' }}
          >
            <div
              className="h-full transition-[width] duration-300"
              style={{
                width: `${Math.round(progress * 100)}%`,
                background: 'linear-gradient(90deg, #ffd23e, #ff8a3d)',
                boxShadow: '0 0 8px rgba(255,210,62,0.55)',
              }}
            />
          </div>
        </div>

        {/* HI · 关卡 · 控制按钮 */}
        <div className="flex flex-col items-end" style={{ gap: u(0.3) }}>
          <div className="flex items-center" style={{ gap: u(0.4) }}>
            <div
              className="plate chamfer-sm flex items-baseline"
              style={{ padding: `${u(0.24)} ${u(0.4)}`, gap: u(0.25) }}
            >
              <span className="font-pixel text-amber-200/60" style={{ fontSize: u(0.4) }}>
                HI
              </span>
              <span className="font-pixel tabular-nums text-amber-100/90" style={{ fontSize: u(0.5) }}>
                {String(Math.max(highScore, hud.score)).padStart(6, '0')}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleFs}
              aria-label={fs ? '退出全屏' : '全屏'}
              className={iconBtn}
              style={{ width: btn, height: btn }}
            >
              {fs ? (
                <Minimize style={{ width: u(1.05), height: u(1.05) }} />
              ) : (
                <Maximize style={{ width: u(1.05), height: u(1.05) }} />
              )}
            </button>
            {onFlip && (
              <button
                type="button"
                onClick={onFlip}
                aria-label="翻转画面"
                aria-pressed={flipped}
                className={`${iconBtn} ${flipped ? 'text-[var(--arcade-amber)]' : ''}`}
                style={{ width: btn, height: btn }}
              >
                <RotateCcw style={{ width: u(1.05), height: u(1.05) }} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMuted(sfx.toggleMuted())}
              aria-label={muted ? '开启声音' : '关闭声音'}
              className={iconBtn}
              style={{ width: btn, height: btn }}
            >
              {muted ? (
                <VolumeX style={{ width: u(1.05), height: u(1.05) }} />
              ) : (
                <Volume2 style={{ width: u(1.05), height: u(1.05) }} />
              )}
            </button>
            {showPause && (
              <button
                type="button"
                onClick={onPause}
                aria-label="暂停"
                className={iconBtn}
                style={{ width: btn, height: btn }}
              >
                <Pause style={{ width: u(1.05), height: u(1.05) }} />
              </button>
            )}
          </div>

          <div
            className="chamfer-sm flex items-center bg-black/55"
            style={{
              padding: `${u(0.16)} ${u(0.4)}`,
              gap: u(0.28),
              boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.16)',
            }}
          >
            <span
              className="inline-block animate-pulse"
              style={{ width: u(0.22), height: u(0.22), background: '#63e6ff', boxShadow: '0 0 8px #63e6ff' }}
            />
            <span className="text-amber-100/75" style={{ fontSize: u(0.62), letterSpacing: '0.18em' }}>
              {levelName}
            </span>
          </div>
        </div>
      </div>

      {hud.combo >= 2 && (
        <div className="absolute left-1/2 -translate-x-1/2" style={{ top: u(3.2) }}>
          <div
            className="font-pixel chamfer-sm glow-amber animate-pulse bg-black/55 text-[var(--arcade-amber)]"
            style={{
              fontSize: u(0.62),
              padding: `${u(0.28)} ${u(0.6)}`,
              boxShadow: 'inset 0 0 0 1px rgba(255,210,62,0.4)',
            }}
          >
            COMBO x{hud.combo} <span className="text-white/70">1.5x</span>
          </div>
        </div>
      )}

      {hud.bossHp >= 0 && (
        <div
          className="absolute inset-x-0 mx-auto"
          style={{ bottom: isTouch ? u(6.6) : u(0.7), width: '62%', maxWidth: u(26) }}
        >
          <div className="mb-1 flex items-center justify-center" style={{ gap: u(0.35) }}>
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[rgba(255,59,48,0.7)]" />
            <span
              className="font-pixel text-[var(--arcade-red)] glow-red"
              style={{ fontSize: u(0.5), letterSpacing: '0.2em' }}
            >
              BOSS
            </span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[rgba(255,59,48,0.7)]" />
          </div>
          <div
            className="chamfer-sm bg-black/70"
            style={{ padding: u(0.12), height: u(0.68), boxShadow: 'inset 0 0 0 1px rgba(255,59,48,0.45)' }}
          >
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${hud.bossMaxHp > 0 ? Math.round((hud.bossHp / hud.bossMaxHp) * 100) : 0}%`,
                background: 'linear-gradient(90deg, #ff3b30, #ff8a3d)',
                boxShadow: '0 0 10px rgba(255,59,48,0.7)',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
