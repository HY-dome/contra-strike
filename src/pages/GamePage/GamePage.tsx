import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { scopedStorage } from '@lark-apaas/client-toolkit-lite';
import { LEVELS } from '@/data/levels';
import { InputManager } from '@/game/input';
import { sfx } from '@/game/audio';
import type { HudSnapshot } from '@/game/engine';
import GameStage from './sections/GameStage';
import HudLayer from './sections/HudLayer';
import TouchControls from './sections/TouchControls';
import MenuOverlay from './sections/MenuOverlay';
import type { UiState } from './sections/MenuOverlay';
import { lockLandscape, unlockOrientation } from '@/game/orientation';

const HS_KEY = 'contra_high_score';
const FLIP_KEY = 'contra_flip_screen';
const STAGE_RATIO = 16 / 9;
const INITIAL_HUD: HudSnapshot = {
  score: 0,
  lives: 3,
  combo: 0,
  multiplier: 1,
  bossHp: -1,
  bossMaxHp: 1,
  progress: 0,
};

/**
 * 在任意容器里算出 16:9 的最大内接矩形（contain）。
 * 用测量而不是纯 CSS 推导，是为了在桌面超宽屏、平板、手机横屏这几种情况下
 * 都得到确定的像素尺寸，让画布渲染倍率与 HUD 缩放有稳定的参考值。
 */
function useContainBox(ratio = STAGE_RATIO) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (!cw || !ch) return;
      const w = Math.floor(Math.min(cw, ch * ratio));
      const h = Math.floor(w / ratio);
      setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    window.addEventListener('orientationchange', update);
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('orientationchange', update);
      window.removeEventListener('resize', update);
    };
  }, [ratio]);

  return { ref, box };
}

/** 视口像素尺寸：强制横屏那层要用它换算 90° 旋转后的宽高 */
function useViewportSize() {
  const [vp, setVp] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));
  useEffect(() => {
    const update = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);
  return vp;
}

/** 手机是否被横着握持（视口宽 >= 高） */
function useIsLandscape() {
  const [isLandscape, setIsLandscape] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= window.innerHeight
  );
  useEffect(() => {
    const update = () => setIsLandscape(window.innerWidth >= window.innerHeight);
    const mql = window.matchMedia('(orientation: landscape)');
    mql.addEventListener('change', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      mql.removeEventListener('change', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);
  return isLandscape;
}

export default function GamePage() {
  const [ui, setUi] = useState<UiState>('idle');
  const [stageIndex, setStageIndex] = useState(0);
  const [runId, setRunId] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [result, setResult] = useState<{ won: boolean; score: number; isRecord: boolean } | null>(null);
  const [highScore, setHighScore] = useState(0);
  const highRef = useRef(0);
  const inputRef = useRef<InputManager | null>(null);
  if (!inputRef.current) inputRef.current = new InputManager();
  const input = inputRef.current;

  // 触屏判定：默认按能力探测，允许用 ?touch=1 / ?touch=0 强制覆盖
  // （笔记本触摸屏、外接键鼠的平板、以及自动化测试都需要这个开关）
  const isTouch = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const forced = new URLSearchParams(window.location.search).get('touch');
    if (forced === '1') return true;
    if (forced === '0') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }, []);

  const isLandscape = useIsLandscape();
  const vp = useViewportSize();
  // 手机竖握：不给竖版将就布局，直接把整个画面转 90° 变成横屏；
  // 能锁系统方向的浏览器会先尝试锁 landscape，锁住了这里自然不触发。
  const forceLandscape = isTouch && !isLandscape;

  // 画面 180° 翻转：手机两个方向的横屏里，系统一般会把画面转正；
  // 少数内置浏览器 / 开了方向锁的环境会把画面留着倒的，这里给一个可记忆的开关。
  const [flip, setFlip] = useState(() => {
    if (typeof window === 'undefined') return false;
    const forced = new URLSearchParams(window.location.search).get('flip');
    if (forced === '1') return true;
    if (forced === '0') return false;
    try {
      return scopedStorage.getItem(FLIP_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggleFlip = useCallback(() => {
    setFlip((prev) => {
      const next = !prev;
      try {
        scopedStorage.setItem(FLIP_KEY, next ? '1' : '0');
      } catch {
        // 存储不可用时忽略
      }
      return next;
    });
  }, []);

  // 挂载输入监听
  useEffect(() => {
    input.attach();
    return () => input.detach();
  }, [input]);

  // 触屏设备上尝试锁系统横屏（失败由 CSS 旋转兜底）；离开页面时解锁
  useEffect(() => {
    if (!isTouch) return;
    lockLandscape();
    return () => unlockOrientation();
  }, [isTouch]);

  // 读取历史最高分
  useEffect(() => {
    try {
      const v = Number(scopedStorage.getItem(HS_KEY));
      if (Number.isFinite(v) && v > 0) {
        highRef.current = v;
        setHighScore(v);
      }
    } catch {
      // 存储不可用时忽略
    }
  }, []);

  const startGame = useCallback(
    (idx: number) => {
      (document.activeElement as HTMLElement | null)?.blur?.();
      sfx.unlock();
      if (isTouch) lockLandscape();
      setStageIndex(idx);
      setResult(null);
      setHud(INITIAL_HUD);
      setRunId((r) => r + 1);
      setUi('playing');
    },
    [isTouch]
  );

  const handleEnd = useCallback((won: boolean, score: number) => {
    const prev = highRef.current;
    const isRecord = score > prev && score > 0;
    if (isRecord) {
      highRef.current = score;
      setHighScore(score);
      try {
        scopedStorage.setItem(HS_KEY, String(score));
      } catch {
        // 存储不可用时忽略
      }
    }
    setResult({ won, score, isRecord });
    setUi(won ? 'won' : 'lost');
  }, []);

  // 标题画面按任意键开始；Esc / P 暂停与恢复
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ui === 'idle') {
        if (e.repeat || ['Escape', 'Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
        e.preventDefault();
        startGame(0);
        return;
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (ui === 'playing') setUi('paused');
        else if (ui === 'paused') setUi('playing');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ui, startGame]);

  const level = LEVELS[Math.min(stageIndex, LEVELS.length - 1)];
  const { ref: fitRef, box } = useContainBox();

  // HUD / 触控件的统一缩放基准：以 960 逻辑宽为 1。
  // 触屏设备下限抬高到 0.82，保证拇指按键不小于 44px；超宽屏封顶 1.8。
  const uiFloor = isTouch ? 0.82 : 0.7;
  const uiScale = box.w ? Math.min(1.8, Math.max(uiFloor, box.w / 960)) : 1;
  // 触控按键单独封顶 1.3：桌面触摸屏上按钮不该跟着 HUD 一起放大到一百多像素
  const btnScale = Math.min(uiScale, 1.3);
  // 舞台比设计分辨率窄时（手机横屏）用平滑缩放，避免像素块被压缩出摩尔纹
  const smoothScale = box.w > 0 && box.w < 960;

  // 旋转 180° 时安全区左/右要互换，否则刘海侧会压到按钮
  const safeStyle = flip
    ? ({ '--sa-left': 'env(safe-area-inset-right)', '--sa-right': 'env(safe-area-inset-left)' } as CSSProperties)
    : undefined;

  const stageContent = ui !== 'idle' && level && (
    <>
      <GameStage
        key={`${stageIndex}-${runId}`}
        level={level}
        bossName={level.bossName}
        stageIndex={stageIndex}
        paused={ui === 'paused'}
        smooth={smoothScale}
        input={input}
        onHud={setHud}
        onEnd={handleEnd}
      />
      {/* CRT 扫描线效果 */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-[repeating-linear-gradient(0deg,rgba(0_0_0_0.16)_0px,rgba(0_0_0_0.16)_1px,transparent_1px,transparent_3px)]" />
      <HudLayer
        hud={hud}
        levelName={level.name}
        highScore={highScore}
        showPause={isTouch}
        isTouch={isTouch}
        flipped={flip}
        onFlip={toggleFlip}
        onPause={() => setUi('paused')}
      />
    </>
  );

  const menu = ui !== 'playing' && (
    <MenuOverlay
      ui={ui}
      stageIndex={stageIndex}
      stageCount={LEVELS.length}
      levelName={level?.name ?? ''}
      score={result?.score ?? 0}
      highScore={highScore}
      isRecord={result?.isRecord ?? false}
      isTouch={isTouch}
      onStart={() => startGame(0)}
      onResume={() => setUi('playing')}
      onRetry={() => startGame(stageIndex)}
      onNext={() => startGame(Math.min(stageIndex + 1, LEVELS.length - 1))}
      onHome={() => setUi('idle')}
    />
  );

  // ---------- 舞台本体：16:9 居中，触控键浮在画面上 ----------
  const stage = (
    <div
      className="flex h-full w-full items-center justify-center overflow-hidden bg-black"
      style={flip ? { transform: 'rotate(180deg)' } : undefined}
    >
      <div ref={fitRef} className="flex h-full w-full items-center justify-center overflow-hidden">
        <div
          className="relative overflow-hidden bg-black shadow-2xl"
          style={
            box.w
              ? ({ width: box.w, height: box.h, '--ui': uiScale, '--ui-btn': btnScale } as CSSProperties)
              : ({ width: '100%', height: '100%', '--ui': 1, '--ui-btn': 1 } as CSSProperties)
          }
        >
          {stageContent}
          {ui === 'playing' && isTouch && <TouchControls input={input} />}
          {menu}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-black" style={safeStyle}>
      {forceLandscape ? (
        // 竖握时把横屏舞台整体转 90°：宽取视口高、高取视口宽，再平移回可视区
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: vp.h,
            height: vp.w,
            transformOrigin: 'top left',
            transform: 'rotate(90deg) translateY(-100%)',
          }}
        >
          {stage}
        </div>
      ) : (
        stage
      )}
    </div>
  );
}
