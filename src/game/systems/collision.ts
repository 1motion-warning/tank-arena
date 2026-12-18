import type { Tank } from '../../types';
import { BULLET_SIZE, TILE } from '../rules';

export interface Rect { x: number; y: number; w: number; h: number; }

export function rectOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** 坦克判定盒内缩 2px，手感更宽松 */
export function tankHitbox(t: Tank): Rect {
  return { x: t.x + 2, y: t.y + 2, w: 12, h: 12 };
}

export function bulletBox(b: { x: number; y: number }): Rect {
  return { x: b.x, y: b.y, w: BULLET_SIZE, h: BULLET_SIZE };
}

export function tileOfPoint(x: number, y: number): { tx: number; ty: number } {
  return { tx: Math.floor(x / TILE), ty: Math.floor(y / TILE) };
}
