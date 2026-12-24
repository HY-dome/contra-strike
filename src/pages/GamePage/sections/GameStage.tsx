import { useEffect, useRef } from 'react';
import type { ILevel } from '@/data/levels';
import { GameEngine, VIEW_W, VIEW_H } from '@/game/engine';
import type { HudSnapshot } from '@/game/engine';
import type { InputManager } from '@/game/input';

interface GameStageProps {
  level: ILevel;
  bossName: string;
  stageIndex: number;
  paused: boolean;
  /** 舞台小于 960 逻辑宽时用平滑缩放（手机横屏），否则保持像素硬边 */
  smooth?: boolean;
  input: InputManager;
  onHud: (hud: HudSnapshot) => void;
  onEnd: (won: boolean, score: number) => void;
}

export default function GameStage({
  level,
  bossName,
  stageIndex,
  paused,
  smooth = false,
  input,
  onHud,
  onEnd,
}: GameStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const cbRef = useRef({ onHud, onEnd });
  cbRef.current = { onHud, onEnd };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine({
      canvas,
      level,
      bossName,
      stageIndex,
      input,
      onHud: (hud) => cbRef.current.onHud(hud),
      onEnd: (won, score) => cbRef.current.onEnd(won, score),
    });
    engineRef.current = engine;

    // 按容器实际尺寸与设备像素比确定 backing store 倍率：
    // 逻辑坐标固定 960×540，倍率取整数，保证像素艺术放大后不会出现大小不均的像素。
    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 8) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const k = Math.min(3, Math.max(1, Math.floor((rect.width * dpr) / VIEW_W)));
      if (canvas.width !== VIEW_W * k || canvas.height !== VIEW_H * k) {
        canvas.width = VIEW_W * k;
        canvas.height = VIEW_H * k;
        engine.setRenderScale(k);
      }
    };
    syncCanvasSize();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncCanvasSize()) : null;
    ro?.observe(canvas);
    // 调试句柄：控制台可用 __engine 观察/跳转关卡状态
    (window as unknown as { __engine?: GameEngine }).__engine = engine;

    // 调试指令通道：?debug=1 时可用
    // document.dispatchEvent(new CustomEvent('contra:debug', { detail: { playerX: 2700, bossHp: 10 } }))
    const debugEnabled = typeof location !== 'undefined' && /[?&]debug=1/.test(location.search);
    const onDebug = (ev: Event) => {
      const d = (ev as CustomEvent<{ playerX?: number; playerY?: number; bossHp?: number; lives?: number; invincible?: number }>).detail;
      if (!d) return;
      if (typeof d.playerX === 'number') engine.setPlayerPosition(d.playerX, d.playerY);
      if (typeof d.bossHp === 'number') engine.setBossHp(d.bossHp);
      if (typeof d.lives === 'number') engine.setLives(d.lives);
      if (typeof d.invincible === 'number') engine.setInvincible(d.invincible);
    };
    if (debugEnabled) document.addEventListener('contra:debug', onDebug);

    engine.start();
    return () => {
      ro?.disconnect();
      if (debugEnabled) document.removeEventListener('contra:debug', onDebug);
      engine.destroy();
      engineRef.current = null;
    };
  }, [level, bossName, stageIndex, input]);

  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      width={VIEW_W}
      height={VIEW_H}
      className={`absolute inset-0 block h-full w-full touch-none select-none object-contain ${
        smooth ? '[image-rendering:auto]' : '[image-rendering:pixelated]'
      }`}
    />
  );
}
