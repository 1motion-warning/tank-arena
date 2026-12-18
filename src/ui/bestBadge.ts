/** 最高分角标：在 renderer.draw() 之后叠加绘制，不修改 dsh 的 renderer.ts。 */
import type { Game } from '../game/game';
import { FONT, INK_SOFT, VIEW_H, VIEW_W } from '../render/theme';

let cachedCtx: CanvasRenderingContext2D | null = null;

function formatScore(v: number): string {
  return String(Math.max(0, Math.floor(v))).padStart(6, '0');
}

/** 叠加绘制历史最高分。每帧在 renderer.draw 之后调用。 */
export function drawBestBadge(canvas: HTMLCanvasElement, game: Game): void {
  if (!cachedCtx) cachedCtx = canvas.getContext('2d');
  const ctx = cachedCtx;
  if (!ctx) return;

  ctx.save();
  ctx.fillStyle = INK_SOFT;
  ctx.font = `500 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`BEST ${formatScore(game.best)}`, VIEW_W / 2, VIEW_H - 16);
  ctx.restore();
}
