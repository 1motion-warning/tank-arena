import type { Dir, Intent } from '../types';

const MOVE_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '];
const DEADZONE = 12;

/** 移动端摇杆 / 开火按钮的实时状态（供 renderer 绘制） */
export const touchUi = {
  active: false,
  anchorX: 0,
  anchorY: 0,
  dx: 0,
  dy: 0,
  fire: false,
};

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
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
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

  private touchDir: Dir | null = null;
  private touchFire = false;
  private movePointer: number | null = null;
  private originX = 0;
  private originY = 0;
  private uiHitTest: ((x: number, y: number) => boolean) | null = null;
  private mouse: { x: number; y: number } | null = null;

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
      this.mouse = null;
      touchUi.active = false;
      touchUi.fire = false;
      touchUi.dx = 0;
      touchUi.dy = 0;
    });
  }

  onKeyDown(fn: (k: string) => void): void { this.handlers.push(fn); }

  setUiHitTest(fn: ((x: number, y: number) => boolean) | null): void {
    this.uiHitTest = fn;
  }

  /** 左半屏 = 虚拟摇杆（移动），右半屏 = 开火；鼠标移动 = 炮塔瞄准 */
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
      if (e.pointerType === 'mouse') this.mouse = p;

      if (this.uiHitTest && this.uiHitTest(p.x, p.y)) { e.preventDefault(); return; }

      if (p.x < canvas.width / 2) {
        if (this.movePointer === null) {
          this.movePointer = e.pointerId;
          this.originX = p.x;
          this.originY = p.y;
          touchUi.active = true;
          touchUi.anchorX = p.x;
          touchUi.anchorY = p.y;
          touchUi.dx = 0;
          touchUi.dy = 0;
          try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        }
      } else {
        this.touchFire = true;
        touchUi.fire = true;
      }
      e.preventDefault();
    });

    canvas.addEventListener('pointermove', (e: PointerEvent) => {
      const p = toLogical(e);
      if (e.pointerType === 'mouse') this.mouse = p;
      if (e.pointerId !== this.movePointer) return;
      this.touchDir = dirFromDrag(p.x - this.originX, p.y - this.originY);

      const dx = p.x - this.originX;
      const dy = p.y - this.originY;
      touchUi.dx = Math.max(-1, Math.min(1, dx / 48));
      touchUi.dy = Math.max(-1, Math.min(1, dy / 48));
    });

    const end = (e: PointerEvent): void => {
      if (e.pointerId === this.movePointer) {
        this.movePointer = null;
        this.touchDir = null;
        touchUi.active = false;
        touchUi.dx = 0;
        touchUi.dy = 0;
      } else {
        this.touchFire = false;
        touchUi.fire = false;
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', (e: PointerEvent) => {
      if (e.pointerType === 'mouse') this.mouse = null;
      if (e.pointerId === this.movePointer) {
        this.movePointer = null;
        this.touchDir = null;
        touchUi.active = false;
        touchUi.dx = 0;
        touchUi.dy = 0;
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
    return { moveDir, fire: this.keys.has(' ') || this.touchFire, pointer: this.mouse };
  }

  /** 双人 P1：WASD + 空格 + 鼠标瞄准 */
  get intentP1(): Intent {
    let moveDir: Dir | null = null;
    if (this.keys.has('w')) moveDir = 0;
    else if (this.keys.has('d')) moveDir = 1;
    else if (this.keys.has('s')) moveDir = 2;
    else if (this.keys.has('a')) moveDir = 3;
    if (moveDir === null) moveDir = this.touchDir;
    return { moveDir, fire: this.keys.has(' ') || this.touchFire, pointer: this.mouse };
  }

  /** 双人 P2：方向键 + Enter 开火 */
  get intentP2(): Intent {
    let moveDir: Dir | null = null;
    if (this.keys.has('arrowup')) moveDir = 0;
    else if (this.keys.has('arrowright')) moveDir = 1;
    else if (this.keys.has('arrowdown')) moveDir = 2;
    else if (this.keys.has('arrowleft')) moveDir = 3;
    return { moveDir, fire: this.keys.has('enter'), pointer: null };
  }
}
