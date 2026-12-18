import type { Dir, Intent } from '../types';

const MOVE_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '];

export class Input {
  private keys = new Set<string>();
  private handlers: Array<(k: string) => void> = [];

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
    win.addEventListener('blur', () => this.keys.clear());
  }

  onKeyDown(fn: (k: string) => void): void { this.handlers.push(fn); }

  get intent(): Intent {
    let moveDir: Dir | null = null;
    if (this.keys.has('arrowup') || this.keys.has('w')) moveDir = 0;
    else if (this.keys.has('arrowright') || this.keys.has('d')) moveDir = 1;
    else if (this.keys.has('arrowdown') || this.keys.has('s')) moveDir = 2;
    else if (this.keys.has('arrowleft') || this.keys.has('a')) moveDir = 3;
    return { moveDir, fire: this.keys.has(' ') };
  }
}
