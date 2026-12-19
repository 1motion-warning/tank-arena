import type { Dir, Intent } from '../types';

const MOVE_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '];
const DEADZONE = 12;

/** 拖拽向量 → 4 向方向；死区返回 null */
export function dirFromDrag(dx: number, dy: number, deadzone = DEADZONE): Dir | null {
  if (Math.abs(dx) < deadzone && Math.abs(dy) < deadzone) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 1 : 3;
  return dy > 0 ? 2 : 0;
}

/** 点是否在矩形内（UI 命中测试） */
export function inRect(
  r: { x: number; y: number; w: number; h: number },
  x: number, y: number,
): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** 把 PointerEvent 转成画布逻辑坐标（640×560） */
export function toLogicalPoint(canvas: HTMLCanvasElement, e: PointerEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
    y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
  };
}

export class Input {
  private keys = new Set<string>();
  private handlers: Array<(k: string) => void> = [];

  // 触摸：左半屏拖拽=移动，右半屏按住=开火
  private touchDir: Dir | null = null;
  private touchFire = false;
  private movePointer: number | null = null;
  private originX = 0;
  private originY = 0;
  private uiHitTest: ((x: number, y: number) => boolean) | null = null;

  constructor(win: Window = window) {
    win.addEventListener('keydown', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (MOVE_KEYS.includes(k)) e.preventDefault();
      this.keys.add(k);
      for (const h of this.handlers) h(k);
    });
    win.addEventListener('keyup', (e: KeyboardEvent) => {
      this.keys.delete(e.key.toLowerCase());
    });
    win.addEventListener('blur', () => {
      this.keys.clear();
      this.touchDir = null;
      this.touchFire = false;
      this.movePointer = null;
    });
  }

  onKeyDown(fn: (k: string) => void): void { this.handlers.push(fn); }

  /** 注册 UI 命中测试：返回 true 的点不触发移动/开火（画布上的暂停按钮用） */
  setUiHitTest(fn: ((x: number, y: number) => boolean) | null): void {
    this.uiHitTest = fn;
  }

  /** 绑定画布指针控制（触摸与鼠标拖动都生效） */
  attachTouch(canvas: HTMLCanvasElement): void {
    const toLogical = (e: PointerEvent): { x: number; y: number } => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
      };
    };

    canvas.addEventListener('pointerdown', (e: PointerEvent) => {
      const p = toLogical(e);
      if (this.uiHitTest && this.uiHitTest(p.x, p.y)) { e.preventDefault(); return; }
      if (p.x < canvas.width / 2) {
        if (this.movePointer === null) {
          this.movePointer = e.pointerId;
          this.originX = p.x;
          this.originY = p.y;
          try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        }
      } else {
        this.touchFire = true;
      }
      e.preventDefault();
    });

    canvas.addEventListener('pointermove', (e: PointerEvent) => {
      if (e.pointerId !== this.movePointer) return;
      const p = toLogical(e);
      this.touchDir = dirFromDrag(p.x - this.originX, p.y - this.originY);
    });

    const end = (e: PointerEvent): void => {
      if (e.pointerId === this.movePointer) {
        this.movePointer = null;
        this.touchDir = null;
      } else {
        this.touchFire = false;
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', (e: PointerEvent) => {
      if (e.pointerId === this.movePointer) {
        this.movePointer = null;
        this.touchDir = null;
      }
    });
  }

  get intent(): Intent {
    let moveDir: Dir | null = null;
    if (this.keys.has('arrowup') || this.keys.has('w')) moveDir = 0;
    else if (this.keys.has('arrowright') || this.keys.has('d')) moveDir = 1;
    else if (this.keys.has('arrowdown') || this.keys.has('s')) moveDir = 2;
    else if (this.keys.has('arrowleft') || this.keys.has('a')) moveDir = 3;
    if (moveDir === null) moveDir = this.touchDir;
    return { moveDir, fire: this.keys.has(' ') || this.touchFire };
  }
}
