import type { PointerEvent } from 'react';
import type { InputAction, InputManager } from '@/game/input';

interface TouchControlsProps {
  input: InputManager;
}

interface DialProps {
  input: InputManager;
  action: InputAction;
  label: string;
  sub?: string;
  size: string;
  tone: 'fire' | 'jump';
}

/** 横屏浮层用 --ui-btn（由 GamePage 注入，已单独封顶 1.3） */
const u = (rem: number) => `calc(${rem}rem * var(--ui-btn, var(--ui, 1)))`;

function Dial({ input, action, label, sub, size, tone }: DialProps) {
  const press = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    input.setTouch(action, true);
  };
  const release = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    input.setTouch(action, false);
  };

  const fire = tone === 'fire';
  return (
    <button
      type="button"
      onPointerDown={press}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      className="arcade-dial pointer-events-auto flex select-none flex-col items-center justify-center"
      style={{
        width: size,
        height: size,
        background: fire
          ? 'radial-gradient(circle at 50% 32%, #ff7a63 0%, #ff3b30 42%, #b8160d 100%)'
          : 'radial-gradient(circle at 50% 32%, rgba(255,210,62,0.28) 0%, rgba(255,210,62,0.12) 55%, rgba(30,22,4,0.55) 100%)',
        boxShadow: fire
          ? 'inset 0 3px 0 rgba(255,255,255,0.35), inset 0 -6px 10px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.12), 0 8px 20px rgba(255,59,48,0.35), 0 0 0 3px rgba(0,0,0,0.45)'
          : 'inset 0 3px 0 rgba(255,255,255,0.18), inset 0 -6px 10px rgba(0,0,0,0.35), inset 0 0 0 2px rgba(255,210,62,0.55), 0 8px 20px rgba(0,0,0,0.45), 0 0 0 3px rgba(0,0,0,0.45)',
      }}
    >
      <span
        className="font-pixel leading-none"
        style={{
          fontSize: `calc(${size} * 0.2)`,
          color: fire ? '#ffffff' : 'var(--arcade-amber)',
          textShadow: fire ? '0 2px 0 rgba(0,0,0,0.45)' : '0 0 8px rgba(255,210,62,0.55)',
        }}
      >
        {label}
      </span>
      {sub && (
        <span
          className={`mt-1 leading-none ${fire ? 'text-white/65' : 'text-amber-100/60'}`}
          style={{ fontSize: `calc(${size} * 0.13)`, letterSpacing: '0.16em' }}
        >
          {sub}
        </span>
      )}
    </button>
  );
}

export default function TouchControls({ input }: TouchControlsProps) {
  // 十字整体边长 ≈ 3 个臂宽，臂宽与之前的独立方向键持平
  const pad = u(8.7);

  const armBtn = (action: InputAction, label: string, style: React.CSSProperties) => {
    const press = (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      input.setTouch(action, true);
    };
    const release = (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      input.setTouch(action, false);
    };
    return (
      <button
        key={action}
        type="button"
        onPointerDown={press}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={label}
        className="pointer-events-auto absolute flex touch-none select-none items-center justify-center text-amber-100/85 active:bg-white/10 active:text-white"
        style={{ ...style, fontSize: `calc(${pad} * 0.15)`, lineHeight: 1 }}
      >
        {label}
      </button>
    );
  };

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between"
      style={{
        paddingLeft: `max(${u(0.75)}, var(--sa-left, env(safe-area-inset-left)))`,
        paddingRight: `max(${u(0.75)}, var(--sa-right, env(safe-area-inset-right)))`,
        paddingBottom: `max(${u(0.75)}, env(safe-area-inset-bottom))`,
        paddingTop: u(0.5),
      }}
    >
      {/* 左：整块十字方向键 */}
      <div className="pointer-events-auto relative" style={{ width: pad, height: pad }}>
        <div
          className="dpad-cross absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, rgba(22,30,45,0.82), rgba(8,12,20,0.86))',
            boxShadow: 'inset 0 0 0 2px rgba(255,210,62,0.28), inset 0 2px 0 rgba(255,255,255,0.08)',
            backdropFilter: 'blur(4px)',
          }}
        />
        {/* 四个方向的热区贴在十字的四个臂上 */}
        {/* 上臂＝跳跃键（原 up 动作引擎并不读取，这里直接接管为 jump） */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            input.setTouch('jump', true);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            input.setTouch('jump', false);
          }}
          onPointerLeave={() => input.setTouch('jump', false)}
          onPointerCancel={() => input.setTouch('jump', false)}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="跳跃"
          className="pointer-events-auto absolute flex touch-none select-none flex-col items-center justify-center active:bg-amber-300/25"
          style={{
            left: '33.33%',
            top: 0,
            width: '33.34%',
            height: '33.34%',
            color: 'var(--arcade-amber)',
            textShadow: '0 0 6px rgba(255,210,62,0.5)',
          }}
        >
          <span style={{ fontSize: `calc(${pad} * 0.17)`, lineHeight: 1 }}>▲</span>
          <span
            className="font-pixel"
            style={{ fontSize: `calc(${pad} * 0.06)`, letterSpacing: '0.04em', marginTop: `calc(${pad} * 0.012)` }}
          >
            JUMP
          </span>
        </button>
        {armBtn('down', '▼', { left: '33.33%', top: '66.66%', width: '33.34%', height: '33.34%' })}
        {armBtn('left', '◀', { left: 0, top: '33.33%', width: '33.34%', height: '33.34%' })}
        {armBtn('right', '▶', { left: '66.66%', top: '33.33%', width: '33.34%', height: '33.34%' })}
        {/* 中心指示点 */}
        <span
          className="pointer-events-none absolute"
          style={{
            left: '50%',
            top: '50%',
            width: '8%',
            height: '8%',
            transform: 'translate(-50%, -50%)',
            background: 'rgba(255,210,62,0.28)',
            boxShadow: '0 0 6px rgba(255,210,62,0.35)',
          }}
        />
      </div>

      {/* 右：跳跃圆钮 + 射击圆钮（跳跃略小并抬高半格，街机柜手感） */}
      <div className="pointer-events-auto flex items-end" style={{ gap: u(1.2) }}>
        <div style={{ marginBottom: u(0.45) }}>
          <Dial input={input} action="jump" label="JUMP" sub="跳跃" size={u(3.5)} tone="jump" />
        </div>
        <Dial input={input} action="shoot" label="FIRE" sub="射击" size={u(4.6)} tone="fire" />
      </div>
    </div>
  );
}
