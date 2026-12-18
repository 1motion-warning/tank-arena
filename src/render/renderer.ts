import type { EnemyType, Tank } from '../types';
import type { Game } from '../game/game';
import type { World } from '../game/world';
import {
  DIRS, FIELD_W, FIELD_H, ROWS, COLS, TILE,
  TILE_BASE, TILE_BRICK, TILE_GRASS, TILE_STEEL, TILE_WATER,
} from '../game/rules';
import {
  FONT, FIELD_X, FIELD_Y, INK, INK_SOFT, PANEL, PAPER, SCALE, TANK_COLORS, VIEW_H, VIEW_W, WHITE,
} from './theme';

const KIND_LIST: EnemyType[] = ['normal', 'fast', 'heavy'];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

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
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    this.drawHeader(game);
    if (game.world) {
      this.drawField(game.world);
      this.drawPanel(game, game.world);
    }
    this.drawScoreboard(game);
    this.drawOverlay(game);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  /* ============ 顶部标题栏 ============ */
  private drawHeader(game: Game): void {
    const ctx = this.ctx;
    ctx.fillStyle = INK;
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('TANK ARENA', 24, 28);

    ctx.textAlign = 'center';
    ctx.font = `600 10px ${FONT}`;
    const stage = game.world
      ? `SEASON 01  SMALL MAP  STAGE ${String(game.levelIndex + 1).padStart(2, '0')}`
      : 'SEASON 01  SMALL MAP  STAGE --';
    ctx.fillText(stage, VIEW_W / 2 + 20, 26);

    ctx.textAlign = 'right';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(formatTime(game.time), VIEW_W - 24, 28);
  }

  /* ============ 战场 ============ */
  private drawField(w: World): void {
    const ctx = this.ctx;
    const S = SCALE;
    const fw = FIELD_W * S;
    const fh = FIELD_H * S;

    ctx.fillStyle = WHITE;
    ctx.fillRect(FIELD_X, FIELD_Y, fw, fh);

    const sx = w.shake > 0.3 ? (Math.random() - 0.5) * w.shake * 2 : 0;
    const sy = w.shake > 0.3 ? (Math.random() - 0.5) * w.shake * 2 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.rect(FIELD_X, FIELD_Y, fw, fh);
    ctx.clip();
    ctx.translate(FIELD_X + Math.round(sx), FIELD_Y + Math.round(sy));

    this.drawWalls(ctx, w);

    for (const e of w.enemies) if (e.alive) this.drawTank(ctx, e);
    if (w.player.alive) this.drawTank(ctx, w.player);

    // 子弹：黑点
    ctx.fillStyle = INK;
    for (const b of w.bullets) {
      ctx.beginPath();
      ctx.arc((b.x + 2) * S, (b.y + 2) * S, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 粒子：小黑点
    for (const p of w.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      ctx.beginPath();
      ctx.arc(p.x * S, p.y * S, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 外框（不跟随抖动）
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(FIELD_X - 1.5, FIELD_Y - 1.5, fw + 3, fh + 3);
  }

  private drawWalls(ctx: CanvasRenderingContext2D, w: World): void {
    const S = SCALE;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const g = w.grid[y][x];
        if (g === TILE_GRASS) continue; // 草最后画（盖在坦克上）
        const px = x * TILE * S;
        const py = y * TILE * S;
        const t = TILE * S;
        const h = t / 2;

        if (g === TILE_BRICK) {
          const m = w.brickMask[y][x];
          ctx.fillStyle = INK;
          if (m & 1) ctx.fillRect(px, py, h, h);
          if (m & 2) ctx.fillRect(px + h, py, h, h);
          if (m & 4) ctx.fillRect(px, py + h, h, h);
          if (m & 8) ctx.fillRect(px + h, py + h, h, h);
        } else if (g === TILE_STEEL) {
          ctx.fillStyle = INK;
          ctx.fillRect(px, py, t, t);
          ctx.strokeStyle = PAPER;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 4, py + 4, t - 8, t - 8);
        } else if (g === TILE_WATER) {
          ctx.strokeStyle = TANK_COLORS.fast;
          ctx.lineWidth = 2;
          for (let i = 0; i < 2; i++) {
            const yy = py + 8 + i * 14;
            ctx.beginPath();
            ctx.moveTo(px + 3, yy);
            ctx.quadraticCurveTo(px + t / 4, yy - 5, px + t / 2, yy);
            ctx.quadraticCurveTo(px + (t * 3) / 4, yy + 5, px + t - 3, yy);
            ctx.stroke();
          }
        } else if (g === TILE_BASE) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 5, py + 5, t - 10, t - 10);
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(px + t / 2, py + t / 2, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // 草：画在最上层
    ctx.fillStyle = TANK_COLORS.player;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (w.grid[y][x] !== TILE_GRASS) continue;
        const px = x * TILE * S;
        const py = y * TILE * S;
        for (let i = 0; i < 4; i++) {
          ctx.fillRect(px + 5 + (i % 2) * 14, py + 7 + Math.floor(i / 2) * 12, 3, 3);
        }
      }
    }
  }

  private drawTank(ctx: CanvasRenderingContext2D, t: Tank): void {
    const S = SCALE;
    const cx = (t.x + 8) * S;
    const cy = (t.y + 8) * S;
    const body = t.team === 'player'
      ? TANK_COLORS.player
      : TANK_COLORS[t.kind as EnemyType];
    const half = 13;
    const [dx, dy] = DIRS[t.dir];

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;

    // 炮管（底层）
    const bl = 13;
    const bw = 7;
    ctx.fillStyle = body;
    if (dx !== 0) {
      const bx = dx > 0 ? cx + half - 4 : cx - half - bl + 4;
      roundRectPath(ctx, bx, cy - bw / 2, bl, bw, 2);
      ctx.fill(); ctx.stroke();
    } else {
      const by = dy > 0 ? cy + half - 4 : cy - half - bl + 4;
      roundRectPath(ctx, cx - bw / 2, by, bw, bl, 2);
      ctx.fill(); ctx.stroke();
    }

    // 车身
    ctx.fillStyle = body;
    roundRectPath(ctx, cx - half, cy - half, half * 2, half * 2, 5);
    ctx.fill(); ctx.stroke();

    // 炮塔
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 护盾：虚线圆
    if (t.shield > 0) {
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, half + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 头顶名字
    ctx.fillStyle = INK;
    ctx.font = `600 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(t.team === 'player' ? 'YOU' : t.kind.toUpperCase(), cx, cy - half - 5);
  }

  /* ============ 右侧 TANKS 面板 ============ */
  private drawPanel(game: Game, w: World): void {
    const ctx = this.ctx;
    const { x, y, w: pw, h: ph } = PANEL;

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, pw, ph);

    ctx.fillStyle = INK;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('TANKS', x + 10, y + 10);

    ctx.fillStyle = INK_SOFT;
    ctx.font = `400 8px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('win = last tank standing', x + pw - 10, y + 14);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 36);
    ctx.lineTo(x + pw, y + 36);
    ctx.stroke();

    ctx.textBaseline = 'middle';
    let rowY = y + 54;
    for (const k of KIND_LIST) {
      const alive = w.enemies.filter(e => e.alive && e.kind === k).length;
      const total = w.level.enemyQueue.filter(q => q === k).length;

      ctx.fillStyle = TANK_COLORS[k];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.fillRect(x + 10, rowY - 6, 12, 12);
      ctx.strokeRect(x + 10, rowY - 6, 12, 12);

      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(k.toUpperCase(), x + 28, rowY);

      ctx.textAlign = 'right';
      ctx.font = `500 9px ${FONT}`;
      const status = total === 0 ? '--' : alive > 0 ? 'ALIVE' : 'OUT';
      ctx.fillText(status, x + pw - 10, rowY);
      rowY += 26;
    }

    const footY = y + ph - 80;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x, footY);
    ctx.lineTo(x + pw, footY);
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText('TIME', x + 10, footY + 12);
    ctx.fillText('ENEMY LEFT', x + 10, footY + 44);

    ctx.textAlign = 'right';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(formatTime(game.time), x + pw - 10, footY + 10);

    let left = w.level.enemyQueue.length - w.spawnIndex;
    for (const e of w.enemies) if (e.alive) left++;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(String(Math.max(0, left)).padStart(2, '0'), x + pw - 10, footY + 42);
  }

  /* ============ 底部计分板 ============ */
  private drawScoreboard(game: Game): void {
    const ctx = this.ctx;
    const y = 490;
    const items = [
      { color: TANK_COLORS.player, label: 'PLAYER · SCORE', value: game.score },
      { color: TANK_COLORS.normal, label: 'NORMAL KILLS', value: game.kills.normal },
      { color: TANK_COLORS.fast, label: 'FAST KILLS', value: game.kills.fast },
      { color: TANK_COLORS.heavy, label: 'HEAVY KILLS', value: game.kills.heavy },
    ];

    ctx.textBaseline = 'top';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const x = 24 + i * 112;
      this.drawGlyph(ctx, x, y + 4, it.color);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText(String(it.value), x + 36, y - 2);
      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 8px ${FONT}`;
      ctx.fillText(it.label, x + 36, y + 26);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(`LIVES x${Math.max(0, game.lives)}`, VIEW_W - 24, y);
    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 10px ${FONT}`;
    ctx.fillText(`STAGE ${game.levelIndex + 1}/3`, VIEW_W - 24, y + 22);
  }

  private drawGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;

    ctx.fillStyle = color;
    roundRectPath(ctx, x + 9, y, 6, 10, 1.5);
    ctx.fill(); ctx.stroke();

    roundRectPath(ctx, x + 1, y + 7, 22, 22, 4);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.arc(x + 12, y + 18, 4, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  /* ============ 遮罩 ============ */
  private drawOverlay(game: Game): void {
    if (game.phase === 'playing') return;
    const ctx = this.ctx;

    ctx.fillStyle = 'rgba(251,251,248,0.88)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    let title = '';
    let sub = '';
    if (game.phase === 'menu') { title = 'TANK ARENA'; sub = 'PRESS ENTER TO START'; }
    else if (game.phase === 'paused') { title = 'PAUSED'; sub = 'PRESS P TO RESUME'; }
    else if (game.phase === 'levelClear') { title = 'STAGE CLEAR'; sub = 'PRESS ENTER FOR NEXT STAGE'; }
    else if (game.phase === 'gameOver') { title = game.won ? 'YOU WIN' : 'GAME OVER'; sub = 'PRESS ENTER TO RESTART'; }

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 12);
    ctx.font = `500 12px ${FONT}`;
    ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 26);
  }
}
