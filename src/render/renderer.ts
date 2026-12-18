import type { Tank } from '../types';
import type { Game } from '../game/game';
import type { World } from '../game/world';
import {
  DIRS, FIELD_W, ROWS, COLS, TILE, VIEW_H, VIEW_W,
  TILE_BASE, TILE_BRICK, TILE_GRASS, TILE_STEEL, TILE_WATER,
} from '../game/rules';

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D 不可用');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
  }

  draw(game: Game): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const w = game.world;
    if (!w) { this.drawOverlay(game); return; }

    const sx = w.shake > 0.3 ? (Math.random() - 0.5) * w.shake * 2 : 0;
    const sy = w.shake > 0.3 ? (Math.random() - 0.5) * w.shake * 2 : 0;

    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    this.drawTiles(w);
    for (const e of w.enemies) if (e.alive) this.drawTank(e);
    if (w.player.alive) this.drawTank(w.player);
    ctx.fillStyle = '#ffffff';
    for (const b of w.bullets) ctx.fillRect(Math.round(b.x), Math.round(b.y), 4, 4);
    for (const p of w.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    this.drawHud(game, w);
    this.drawOverlay(game);
  }

  private drawTiles(w: World): void {
    const ctx = this.ctx;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const g = w.grid[y][x];
        const px = x * TILE;
        const py = y * TILE;
        if (g === TILE_BRICK) {
          const m = w.brickMask[y][x];
          ctx.fillStyle = '#8b4a2f';
          if (m & 1) ctx.fillRect(px, py, 8, 8);
          if (m & 2) ctx.fillRect(px + 8, py, 8, 8);
          if (m & 4) ctx.fillRect(px, py + 8, 8, 8);
          if (m & 8) ctx.fillRect(px + 8, py + 8, 8, 8);
          ctx.fillStyle = '#6d3a24';
          if (m & 1) { ctx.fillRect(px + 3, py, 1, 8); ctx.fillRect(px, py + 3, 8, 1); }
          if (m & 2) { ctx.fillRect(px + 11, py, 1, 8); ctx.fillRect(px + 8, py + 3, 8, 1); }
          if (m & 4) { ctx.fillRect(px + 3, py + 8, 1, 8); ctx.fillRect(px, py + 11, 8, 1); }
          if (m & 8) { ctx.fillRect(px + 11, py + 8, 1, 8); ctx.fillRect(px + 8, py + 11, 8, 1); }
        } else if (g === TILE_STEEL) {
          ctx.fillStyle = '#7f868d'; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#b8bfc6'; ctx.fillRect(px + 2, py + 2, 5, 5); ctx.fillRect(px + 9, py + 9, 5, 5);
          ctx.fillStyle = '#5c6369'; ctx.fillRect(px + 9, py + 2, 5, 5); ctx.fillRect(px + 2, py + 9, 5, 5);
        } else if (g === TILE_WATER) {
          ctx.fillStyle = '#2b5f8a'; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#3f7ab0'; ctx.fillRect(px + 2, py + 4, 12, 2); ctx.fillRect(px + 4, py + 10, 8, 2);
        } else if (g === TILE_GRASS) {
          ctx.fillStyle = '#3f6b2a'; ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#568a3a'; ctx.fillRect(px + 2, py + 2, 4, 4); ctx.fillRect(px + 9, py + 8, 4, 4);
        } else if (g === TILE_BASE) {
          ctx.fillStyle = '#8a7a52'; ctx.fillRect(px + 2, py + 8, 12, 6);
          ctx.fillStyle = '#e8dcc0'; ctx.fillRect(px + 4, py + 2, 8, 8);
          ctx.fillStyle = '#1a1a1a'; ctx.fillRect(px + 6, py + 5, 2, 2); ctx.fillRect(px + 9, py + 5, 2, 2);
        }
      }
    }
  }

  private drawTank(t: Tank): void {
    const ctx = this.ctx;
    const px = Math.round(t.x);
    const py = Math.round(t.y);
    const body = t.team === 'player' ? '#5fbf5f' : '#d05a4a';
    const light = t.team === 'player' ? '#a8e6a8' : '#f0a090';

    ctx.fillStyle = '#111111'; ctx.fillRect(px, py, 16, 16);
    ctx.fillStyle = body; ctx.fillRect(px + 2, py + 3, 12, 10);
    ctx.fillStyle = light; ctx.fillRect(px + 2, py + 3, 12, 3);

    const [dx, dy] = DIRS[t.dir];
    ctx.fillStyle = body;
    if (dx !== 0) ctx.fillRect(px + 8 + dx * 6 - 2, py + 7, 6, 2);
    else ctx.fillRect(px + 7, py + 8 + dy * 6 - 2, 2, 6);

    ctx.fillStyle = light; ctx.fillRect(px + 6, py + 6, 4, 4);

    if (t.shield > 0) {
      ctx.strokeStyle = '#6fd3ff';
      ctx.strokeRect(px - 1.5, py - 1.5, 19, 19);
    }
  }

  private drawHud(game: Game, w: World): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#000000';
    ctx.fillRect(FIELD_W, 0, VIEW_W - FIELD_W, VIEW_H);
    ctx.fillStyle = '#e8dcc0';
    ctx.font = '8px monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    ctx.fillText('SCORE', FIELD_W + 6, 10);
    ctx.fillText(String(game.score).padStart(5, '0'), FIELD_W + 6, 20);
    ctx.fillText('LIVES', FIELD_W + 6, 38);
    ctx.fillText('x' + Math.max(0, game.lives), FIELD_W + 6, 48);

    let left = w.level.enemyQueue.length - w.spawnIndex;
    for (const e of w.enemies) if (e.alive) left++;
    ctx.fillText('ENEMY', FIELD_W + 6, 66);
    ctx.fillText(String(Math.max(0, left)).padStart(2, '0'), FIELD_W + 6, 76);

    ctx.fillStyle = '#555555';
    ctx.fillText('WASD/方向', FIELD_W + 6, VIEW_H - 46);
    ctx.fillText('SPACE 开火', FIELD_W + 6, VIEW_H - 34);
    ctx.fillText('P 暂停', FIELD_W + 6, VIEW_H - 22);
  }

  private drawOverlay(game: Game): void {
    const ctx = this.ctx;
    const center = (title: string, sub: string): void => {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#e8dcc0';
      ctx.textAlign = 'center';
      ctx.font = '16px monospace';
      ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 10);
      ctx.font = '9px monospace';
      ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 14);
      ctx.textAlign = 'left';
    };
    if (game.phase === 'menu') center('TANK ARENA', '按 Enter 开始');
    else if (game.phase === 'paused') center('PAUSED', '按 P 继续');
    else if (game.phase === 'levelClear') center('LEVEL CLEAR', `第 ${game.levelIndex + 1} 关完成 · 按 Enter 下一关`);
    else if (game.phase === 'gameOver') center(game.won ? 'YOU WIN' : 'GAME OVER', '按 Enter 重新开始');
  }
}
