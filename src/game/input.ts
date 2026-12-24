// 输入管理器：统一键盘与触屏输入，供游戏引擎读取
export type InputAction = 'left' | 'right' | 'down' | 'jump' | 'shoot';

const KEY_MAP: Record<string, InputAction> = {
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right',
  arrowdown: 'down',
  s: 'down',
  arrowup: 'jump',
  w: 'jump',
  ' ': 'jump',
  j: 'jump',
  k: 'shoot',
  l: 'shoot',
};

const PREVENT_KEYS = [' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

export class InputManager {
  private held = new Set<InputAction>();
  private touchState: Record<InputAction, boolean> = {
    left: false,
    right: false,
    down: false,
    jump: false,
    shoot: false,
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const action = KEY_MAP[key];
    if (!action) return;
    if (PREVENT_KEYS.includes(key)) e.preventDefault();
    if (e.repeat) return;
    this.held.add(action);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const action = KEY_MAP[e.key.toLowerCase()];
    if (action) this.held.delete(action);
  };

  private handleBlur = () => {
    this.held.clear();
  };

  attach() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  detach() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.held.clear();
    this.touchState = { left: false, right: false, down: false, jump: false, shoot: false };
  }

  setTouch(action: InputAction, pressed: boolean) {
    this.touchState[action] = pressed;
  }

  get state() {
    return {
      left: this.held.has('left') || this.touchState.left,
      right: this.held.has('right') || this.touchState.right,
      down: this.held.has('down') || this.touchState.down,
      jump: this.held.has('jump') || this.touchState.jump,
      shoot: this.held.has('shoot') || this.touchState.shoot,
    };
  }
}
