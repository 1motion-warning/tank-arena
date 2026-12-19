import type { EnemyType, Tank } from '../types';
import type { Game } from '../game/game';
import type { World } from '../game/world';
import {
  COLS, DIRS, FIELD_H, FIELD_W, ROWS, SKILL_IDS, SKILLS, TILE,
  TILE_BASE, TILE_BRICK, TILE_GRASS, TILE_STEEL, TILE_WATER,
} from '../game/rules';
import {
  FIELD_X, FIELD_Y, FONT, INK, INK_SOFT, PAUSE_BTN, PANEL, PAPER, SCALE, SKILL_TILES, STYLE,
  APP_VERSION, TANK_COLORS, VIEW_H, VIEW_W, WHITE, isCoarsePointer,
} from './theme';

const KIND_LIST: EnemyType[] = ['normal', 'fast', 'heavy'];
const FIELD_SX = FIELD_W * SCALE;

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

    if (game.phase === 'menu') {
      this.drawMenu(game);
      return;
    }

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

  /* ============ 菜单页（T-018 改版） ============ */
  private drawMenu(game: Game): void {
    const ctx = this.ctx;

    const center = (t: string, y: number, font: string, color: string = INK): void => {
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t, VIEW_W / 2, y);
    };

    // 顶栏小字 + 分隔线
    center('SEASON 01  ·  SMALL MAP  ·  SINGLE PLAYER', 44, `600 10px ${FONT}`, INK_SOFT);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(200, 58);
    ctx.lineTo(440, 58);
    ctx.stroke();

    // 标题 / 副标
    center('TANK ARENA', 160, `700 52px ${FONT}`, INK);
    center('2D TANK BATTLE  ·  CANVAS EDITION', 202, `500 10px ${FONT}`, INK_SOFT);

    // 模式徽标
    if (game.mode !== 'campaign') {
      center(
        game.mode === 'endless' ? 'ENDLESS MODE' : `DAILY CHALLENGE  ${game.dailyKey}`,
        226, `700 11px ${FONT}`, INK,
      );
    }

    // 开始框
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(200, 240, 240, 40);
    center(
      isCoarsePointer() ? 'TAP TO START' : 'PRESS ENTER TO START',
      260, `700 13px ${FONT}`, INK,
    );

    // 左列 CONTROLS
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = INK;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText('CONTROLS', 150, 312);

    const controls: Array<[string, string]> = [
      ['WASD / ARROWS', 'MOVE'],
      ['SPACE', 'FIRE'],
      ['P', 'PAUSE'],
      ['M', 'MUTE'],
      ['[  ]', 'VOLUME'],
    ];
    ctx.font = `500 9px ${FONT}`;
    let cy = 336;
    for (const [key, act] of controls) {
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(key, 150, cy);
      ctx.fillStyle = INK_SOFT;
      ctx.textAlign = 'right';
      ctx.fillText(act, 306, cy);
      cy += 20;
    }

    // 右列 SKILLS
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText('SKILLS', 360, 312);

    ctx.font = `500 9px ${FONT}`;
    let sy = 336;
    for (let i = 0; i < SKILL_IDS.length; i++) {
      const id = SKILL_IDS[i];
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}  ${SKILLS[id].name}`, 360, sy);
      ctx.fillStyle = INK_SOFT;
      ctx.textAlign = 'right';
      ctx.fillText(`${SKILLS[id].cd}s`, 516, sy);
      sy += 20;
    }

    // 触屏提示
    if (isCoarsePointer()) {
      center('DRAG LEFT HALF TO MOVE   ·   HOLD RIGHT HALF TO FIRE', 440, `500 9px ${FONT}`, INK_SOFT);
    }

    // 底部 BEST + 版本
    center(`BEST  ${String(game.best).padStart(5, '0')}`, 486, `700 13px ${FONT}`, INK);
    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 8px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(APP_VERSION, 600, 526);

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
    ctx.font = `600 11px ${FONT}`;
    let stage: string;
    if (!game.world) stage = 'SEASON 01  SMALL MAP  STAGE --';
    else if (game.mode === 'endless') stage = `ENDLESS  WAVE ${String(game.levelIndex + 1).padStart(2, '0')}`;
    else if (game.mode === 'daily') stage = `DAILY ${game.dailyKey}  STAGE ${String(game.levelIndex + 1).padStart(2, '0')}`;
    else stage = `SEASON 01  SMALL MAP  STAGE ${String(game.levelIndex + 1).padStart(2, '0')}`;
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

    this.drawPowerups(ctx, w);

    for (const m of w.mines) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc((m.x + 8) * S, (m.y + 8) * S, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = TANK_COLORS.normal;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc((m.x + 8) * S, (m.y + 8) * S, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = INK;
    for (const b of w.bullets) {
      ctx.beginPath();
      ctx.arc((b.x + 2) * S, (b.y + 2) * S, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of w.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      ctx.beginPath();
      ctx.arc(p.x * S, p.y * S, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = STYLE.fieldBorder;
    ctx.strokeRect(
      FIELD_X - STYLE.fieldBorder / 2,
      FIELD_Y - STYLE.fieldBorder / 2,
      fw + STYLE.fieldBorder,
      fh + STYLE.fieldBorder,
    );
  }

  private drawWalls(ctx: CanvasRenderingContext2D, w: World): void {
    const S = SCALE;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const g = w.grid[y][x];
        if (g === TILE_GRASS) continue;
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

  private drawPowerups(ctx: CanvasRenderingContext2D, w: World): void {
    const S = SCALE;
    for (const p of w.powerups) {
      if (p.ttl < 3 && Math.floor(p.ttl * 8) % 2 === 0) continue;
      const color = p.type === 'shield' ? TANK_COLORS.fast
        : p.type === 'doubleShot' ? TANK_COLORS.player
        : TANK_COLORS.normal;
      const glyph = p.type === 'shield' ? 'S' : p.type === 'doubleShot' ? 'D' : 'G';
      const x = p.x * S;
      const y = p.y * S;
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
      roundRectPath(ctx, x, y, 16 * S, 16 * S, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = WHITE;
      ctx.font = `700 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, x + 8 * S, y + 8 * S + 1);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  private drawTank(ctx: CanvasRenderingContext2D, t: Tank): void {
    const S = SCALE;
    const cx = (t.x + 8) * S;
    const cy = (t.y + 8) * S;
    const body = t.team === 'player'
      ? TANK_COLORS.player
      : TANK_COLORS[t.kind as EnemyType];
    const half = STYLE.tankHalf;
    const [dx, dy] = DIRS[t.dir];

    ctx.strokeStyle = INK;
    ctx.lineWidth = STYLE.outline;

    // 炮管（底层）
    const bl = STYLE.barrelLen;
    const bw = STYLE.barrelWidth;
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
    roundRectPath(ctx, cx - half, cy - half, half * 2, half * 2, STYLE.bodyRadius);
    ctx.fill(); ctx.stroke();

    // 炮塔
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.arc(cx, cy, STYLE.turretRadius, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 血条（T-030）：血不满才画
    if (t.hp < t.maxHp) {
      const bw = 24;
      const bh = 3;
      const bx = cx - bw / 2;
      const by = cy + half + 3;
      const ratio = Math.max(0, Math.min(1, t.hp / Math.max(1, t.maxHp)));
      ctx.fillStyle = WHITE;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = t.team === 'player' ? TANK_COLORS.player : TANK_COLORS[t.kind as EnemyType];
      ctx.fillRect(bx, by, bw * ratio, bh);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    }

    // 护盾
    if (t.shield > 0) {
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, half + STYLE.nameGap, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 头顶名字（左右收边 + 顶部放不下时改到下方）
    const label = t.team === 'player' ? 'YOU' : t.kind.toUpperCase();
    ctx.fillStyle = INK;
    ctx.font = `600 ${STYLE.nameFont}px ${FONT}`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width;
    const lx = Math.max(tw / 2 + 3, Math.min(FIELD_SX - tw / 2 - 3, cx));
    const ly = cy - half - STYLE.nameGap;
    if (ly - STYLE.nameFont < 2) {
      ctx.textBaseline = 'top';
      ctx.fillText(label, lx, cy + half + 4);
    } else {
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, lx, ly);
    }
  }

  /* ============ 右侧面板 ============ */
  private drawPanel(game: Game, w: World): void {
    const ctx = this.ctx;
    const { x, y, w: pw, h: ph } = PANEL;

    ctx.strokeStyle = INK;
    ctx.lineWidth = STYLE.panelBorder;
    ctx.strokeRect(x, y, pw, ph);

    ctx.fillStyle = INK;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('TANKS', x + 10, y + 10);

    ctx.fillStyle = INK_SOFT;
    ctx.font = `400 8px ${FONT}`;
    ctx.fillText('win = last tank standing', x + 10, y + 30);

    const divider = (dy: number): void => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, dy);
      ctx.lineTo(x + pw, dy);
      ctx.stroke();
    };

    divider(y + 44);

    ctx.textBaseline = 'middle';
    let rowY = y + 60;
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

    divider(y + 152);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = INK;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText('TIME', x + 10, y + 166);
    ctx.fillText('ENEMY LEFT', x + 10, y + 192);

    ctx.textAlign = 'right';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(formatTime(game.time), x + pw - 10, y + 162);

    let left = w.level.enemyQueue.length - w.spawnIndex;
    for (const e of w.enemies) if (e.alive) left++;
    ctx.fillText(String(Math.max(0, left)).padStart(2, '0'), x + pw - 10, y + 190);

    divider(y + 220);

    if (isCoarsePointer()) {
      // 移动端：隐藏键盘说明，改画 PAUSE 按钮
      const b = PAUSE_BTN;
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.panelBorder;
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 4);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAUSE', b.x + b.w / 2, b.y + b.h / 2 + 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.font = `700 10px ${FONT}`;
      ctx.fillText('CONTROLS', x + 10, y + 232);

      const lines: Array<[string, string]> = [
        ['WASD / ARROWS', 'MOVE'],
        ['SPACE', 'FIRE'],
        ['P', 'PAUSE'],
        ['ENTER', 'CONFIRM'],
        ['M', 'MUTE'],
        ['[  ]', 'VOLUME'],
      ];
      ctx.font = `500 8px ${FONT}`;
      let ly = y + 254;
      for (const [key, act] of lines) {
        ctx.fillStyle = INK;
        ctx.textAlign = 'left';
        ctx.fillText(key, x + 10, ly);
        ctx.fillStyle = INK_SOFT;
        ctx.textAlign = 'right';
        ctx.fillText(act, x + pw - 10, ly);
        ly += 18;
      }
    }

    // 生效中的增益
    let by = y + 384;
    if (w.player.shield > 0) {
      ctx.fillStyle = INK;
      ctx.font = `600 9px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('SHIELD', x + 10, by);
      ctx.textAlign = 'right';
      ctx.fillText(`${w.player.shield.toFixed(1)}s`, x + pw - 10, by);
      by += 16;
    }
    if (w.doubleShot > 0) {
      ctx.fillStyle = INK;
      ctx.font = `600 9px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('DOUBLE SHOT', x + 10, by);
      ctx.textAlign = 'right';
      ctx.fillText(`${w.doubleShot.toFixed(1)}s`, x + pw - 10, by);
      by += 16;
    }

    this.drawSkills(ctx, w);

    ctx.textAlign = 'left';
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
      this.drawGlyph(ctx, x, y + 2, it.color);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText(String(it.value), x + 36, y - 2);
      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 9px ${FONT}`;
      ctx.fillText(it.label, x + 36, y + 30);
    }

    const pl = game.world?.player;
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = `700 12px ${FONT}`;
    if (pl) {
      ctx.fillText(`HP ${Math.max(0, Math.ceil(pl.hp))}/${pl.maxHp}`, VIEW_W - 24, y - 20);
      ctx.fillText(`LV ${pl.level}  ·  LIVES x${Math.max(0, game.lives)}`, VIEW_W - 24, y);
    } else {
      ctx.fillText(`LIVES x${Math.max(0, game.lives)}`, VIEW_W - 24, y);
    }
    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 10px ${FONT}`;
    const stageLbl = game.mode === 'endless'
      ? `WAVE ${game.levelIndex + 1}`
      : `STAGE ${game.levelIndex + 1}/${game.stageCount}`;
    ctx.fillText(stageLbl, VIEW_W - 24, y + 22);
    ctx.fillText(`BEST ${String(game.best).padStart(5, '0')}`, VIEW_W - 24, y + 40);
  }

  /** 技能格：冷却数字 + 生效变绿（T-016） */
  private drawSkills(ctx: CanvasRenderingContext2D, w: World): void {
    for (let i = 0; i < SKILL_TILES.length; i++) {
      const tile = SKILL_TILES[i];
      const cd = w.skillCd[tile.id];
      const active =
        (tile.id === 'dash' && w.dashTimer > 0) ||
        (tile.id === 'slow' && w.slowTimer > 0);
      const label = tile.id === 'dash' ? 'D' : tile.id === 'mine' ? 'M' : tile.id === 'artillery' ? 'A' : 'S';

      ctx.fillStyle = active ? TANK_COLORS.player : PAPER;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      roundRectPath(ctx, tile.x, tile.y, tile.w, tile.h, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cd > 0 ? INK_SOFT : INK;
      ctx.font = `700 10px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cd > 0 ? String(Math.ceil(cd)) : label, tile.x + tile.w / 2, tile.y + tile.h / 2 + 1);

      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 7px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(i + 1), tile.x + 2, tile.y + 1);
    }
  }

  private drawGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
    ctx.strokeStyle = INK;
    ctx.lineWidth = STYLE.outline;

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

  /* ============ 结算 / 暂停 / 过关 遮罩（T-018 改版） ============ */
  private drawOverlay(game: Game): void {
    if (game.phase === 'playing') return;

    let title = '';
    let hint = '';
    if (game.phase === 'paused') {
      title = 'PAUSED';
      hint = isCoarsePointer() ? 'TAP TO RESUME' : 'PRESS P TO RESUME';
    } else if (game.phase === 'levelClear') {
      title = 'STAGE CLEAR';
      hint = isCoarsePointer() ? 'TAP FOR NEXT STAGE' : 'PRESS ENTER FOR NEXT STAGE';
    } else if (game.phase === 'gameOver') {
      title = game.won ? 'YOU WIN' : 'GAME OVER';
      hint = isCoarsePointer() ? 'TAP TO RESTART' : 'PRESS ENTER TO RESTART';
    } else return;

    const ctx = this.ctx;
    ctx.fillStyle = `rgba(251, 251, 248, ${STYLE.overlayAlpha})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // 居中卡片
    const cx = 110;
    const cy = 118;
    const cw = 420;
    const ch = 320;
    ctx.fillStyle = PAPER;
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    // 标题
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText(title, VIEW_W / 2, cy + 52);

    const divider = (dy: number): void => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + 20, dy);
      ctx.lineTo(cx + cw - 20, dy);
      ctx.stroke();
    };
    divider(cy + 84);

    // 数据行
    const k = game.kills;
    const stage = game.mode === 'endless'
      ? `WAVE ${game.levelIndex + 1}`
      : `STAGE ${String(game.levelIndex + 1).padStart(2, '0')} / ${game.stageCount}`;
    const rows: Array<[string, string]> = [
      ['STAGE', stage],
      ['SCORE', String(game.score).padStart(5, '0')],
      ['KILLS', `N${k.normal} F${k.fast} H${k.heavy} T${k.turret} S${k.sniper} B${k.bomber}`],
      ['TIME', formatTime(game.time)],
      ['BEST', String(game.best).padStart(5, '0')],
    ];

    ctx.textBaseline = 'middle';
    let ry = cy + 112;
    for (const [label, value] of rows) {
      ctx.textAlign = 'left';
      ctx.fillStyle = INK_SOFT;
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(label, cx + 24, ry);

      ctx.textAlign = 'right';
      ctx.fillStyle = INK;
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(value, cx + cw - 24, ry);
      ry += 30;
    }

    divider(cy + 262);

    // 底部提示
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText(hint, VIEW_W / 2, cy + 292);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}
