import type { BossKind, EnemyType, RoleId, SkillId, Tank } from '../types';
import type { Game } from '../game/game';
import type { World } from '../game/world';
import {
  DIRS, FIELD_H, FIELD_W, ROLES, ROLE_IDS, SKILLS, TILE, skillCd, SKILL_LV_MAX,
  SHIELD_LV_MAX, DOUBLE_LV_MAX, doubleShotTime, shieldPickupTime,
  BOSS_KINDS, BOSS_NAMES,
  TILE_BASE, TILE_BRICK, TILE_GRASS, TILE_STEEL, TILE_WATER,
  TILE_SWAMP, TILE_LAVA, TILE_BRIDGE, TILE_BRIDGE_BROKEN, TILE_ROCK, TILE_CRATE,
} from '../game/rules';
import {
  FIELD_X, FIELD_Y, FIRE_BTN, FONT, INK, INK_SOFT, JOY, PAUSE_BTN, PANEL, PAPER, SCALE, ROLE_CARD, SCORE_Y, SKILL_TILE, STYLE,
  APP_VERSION, TANK_COLORS, VIEW_H, VIEW_W, WHITE, isCoarsePointer, THEME_PALETTE, THEME_NAMES,
  MENU_ITEM, LEVEL_CARD, LEVEL_EXTRA_BTN, ROLE_ACCENT,
} from './theme';
import { touchUi } from '../core/input';
import { isHiddenFrom, nearHidden } from '../game/systems/visibility';
import { getSkillLv, skillUpgradeCost, getShieldLv, shieldUpgradeCost, getDoubleLv, doubleUpgradeCost } from '../core/save';

const KIND_LIST: EnemyType[] = ['normal', 'fast', 'heavy'];
const FIELD_SX = FIELD_W * SCALE;

/** 主页中文名（仅用于 drawMenu；其他界面沿用英文定义） */
const MENU_ROLE_CN: Record<RoleId, { name: string; alias: string }> = {
  gale:    { name: '疾风',   alias: '天王星' },
  bastion: { name: '堡垒',   alias: '独眼巨人' },
  eye:     { name: '天眼',   alias: '林叩斯' },
  zeus:    { name: '宙斯',   alias: '' },
  sapper:  { name: '工兵',   alias: '赫拉克勒斯' },
  froze:   { name: '冰霜',   alias: '喀俄涅' },
};
const MENU_SKILL_CN: Record<SkillId, string> = {
  dash: '冲刺', shield: '护盾', pierce: '穿透', artillery: '炮击', mine: '地雷', slow: '减速',
};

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
  private camX = 0;
  private camY = 0;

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

    if (game.phase === 'menu') { this.drawMenu(game); return; }
    if (game.phase === 'roleSelect') { this.drawRoleSelect(game); return; }
    if (game.phase === 'levelSelect') { this.drawLevelSelect(game); return; }
    if (game.phase === 'upgrade') { this.drawUpgrade(game); return; }
    if (game.phase === 'board') { this.drawBoard(game); return; }
    if (game.phase === 'about') { this.drawAbout(); return; }

    this.drawHeader(game);
    if (game.world) {
      this.drawField(game.world);
      this.drawPanel(game, game.world);
      this.drawBossBar(ctx, game.world);
    }
    if (game.phase === 'playing' && isCoarsePointer()) {
      this.drawTouchUi(ctx);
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

    center('tank-arena  ·  v2.0', 42, `600 10px ${FONT}`, INK_SOFT);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(380, 58);
    ctx.lineTo(580, 58);
    ctx.stroke();

    center('tank-arena', 130, `700 52px ${FONT}`, INK);
    center('2D tank-arena  ·  Canvas 版', 176, `500 10px ${FONT}`, INK_SOFT);

    const items = game.menuItems();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const y = MENU_ITEM.y0 + i * (MENU_ITEM.h + MENU_ITEM.gap);
      const selected = i === game.menuIndex;

      ctx.fillStyle = selected && it.enabled ? INK : PAPER;
      ctx.fillRect(MENU_ITEM.x, y, MENU_ITEM.w, MENU_ITEM.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.strokeRect(MENU_ITEM.x, y, MENU_ITEM.w, MENU_ITEM.h);

      ctx.fillStyle = !it.enabled ? INK_SOFT : selected ? PAPER : INK;
      ctx.font = `700 14px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.label, MENU_ITEM.x + MENU_ITEM.w / 2, y + MENU_ITEM.h / 2 + 1);
    }

    const roleDef = ROLES[game.role];
    const roleCn = MENU_ROLE_CN[game.role];
    const alias = roleCn.alias ? ` · ${roleCn.alias}` : '';
    center(`角色  ${roleCn.name}${alias}    R  ${MENU_SKILL_CN[roleDef.skill]}`, 512, `600 10px ${FONT}`, INK_SOFT);
    center('↑↓  选择  ·  Enter 确认  ·  C 换角色  ·  Esc 返回', 536, `500 9px ${FONT}`, INK_SOFT);
    center(`最高分  ${String(game.meta.best).padStart(5, '0')}`, 576, `700 13px ${FONT}`, INK);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  private drawRoleSelect(game: Game): void {
    const ctx = this.ctx;

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('SELECT ROLE', VIEW_W / 2, 52);

    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 10px ${FONT}`;
    ctx.fillText('← / →  MOVE      ENTER  CONFIRM      R  SKILL', VIEW_W / 2, 80);

    for (let i = 0; i < ROLE_IDS.length; i++) {
      const id = ROLE_IDS[i];
      const def = ROLES[id];
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = ROLE_CARD.x0 + col * (ROLE_CARD.w + ROLE_CARD.gap);
      const y = ROLE_CARD.y0 + row * (ROLE_CARD.h + ROLE_CARD.rowGap);
      const selected = i === game.roleCursor;
      const current = id === game.role;

      ctx.fillStyle = PAPER;
      ctx.fillRect(x, y, ROLE_CARD.w, ROLE_CARD.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.strokeRect(x, y, ROLE_CARD.w, ROLE_CARD.h);

      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 17px ${FONT}`;
      ctx.fillText(def.name, x + 12, y + 12);

      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 9px ${FONT}`;
      ctx.fillText(def.alias || '—', x + 12, y + 36);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 56);
      ctx.lineTo(x + ROLE_CARD.w - 12, y + 56);
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`R  ${SKILLS[def.skill].name}`, x + 12, y + 68);
      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 9px ${FONT}`;
      ctx.fillText(`CD ${SKILLS[def.skill].cd}s`, x + 12, y + 90);
      ctx.fillText(def.passive, x + 12, y + 110);

      if (current) {
        ctx.fillStyle = INK;
        ctx.font = `700 9px ${FONT}`;
        ctx.fillText('CURRENT', x + 12, y + ROLE_CARD.h - 24);
      }
      if (selected) {
        ctx.fillStyle = TANK_COLORS.player;
        ctx.fillRect(x + ROLE_CARD.w - 28, y + ROLE_CARD.h - 28, 16, 16);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + ROLE_CARD.w - 28, y + ROLE_CARD.h - 28, 16, 16);
      }
    }

    const def = ROLES[ROLE_IDS[game.roleCursor]];
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(
      `${def.name}${def.alias ? ' — ' + def.alias : ''}   ·   SKILL ${SKILLS[def.skill].name}`,
      VIEW_W / 2, 548,
    );
    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 10px ${FONT}`;
    ctx.fillText('ENTER 确认   ·   ESC 返回', VIEW_W / 2, 574);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  private drawLevelSelect(game: Game): void {
    const ctx = this.ctx;

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText('STAGE SELECT', VIEW_W / 2, 44);

    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 9px ${FONT}`;
    ctx.fillText('← → ↑ ↓  MOVE      ENTER  PLAY      ESC  BACK', VIEW_W / 2, 70);

    const CH_NAMES = ['BEACH', 'SWAMP', 'DESERT', 'RUINS', 'VOLCANO'];

    for (let i = 0; i < game.stageCount; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = LEVEL_CARD.x0 + col * (LEVEL_CARD.w + LEVEL_CARD.gap);
      const y = LEVEL_CARD.y0 + row * (LEVEL_CARD.h + LEVEL_CARD.rowGap);
      const selected = i === game.levelCursor;
      const locked = i > game.meta.unlocked;
      const cleared = game.meta.cleared.includes(i);

      ctx.fillStyle = locked ? '#e8e8e4' : PAPER;
      ctx.fillRect(x, y, LEVEL_CARD.w, LEVEL_CARD.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.strokeRect(x, y, LEVEL_CARD.w, LEVEL_CARD.h);

      ctx.fillStyle = locked ? INK_SOFT : INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(`STAGE ${String(i + 1).padStart(2, '0')}`, x + 10, y + 8);

      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 8px ${FONT}`;
      ctx.fillText(THEME_NAMES[game.levelTheme(i)], x + 10, y + 26);

      if (locked) {
        const lx = x + LEVEL_CARD.w / 2;
        const ly = y + 62;
        ctx.strokeStyle = INK_SOFT;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(lx, ly - 7, 7, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = INK_SOFT;
        ctx.fillRect(lx - 10, ly - 7, 20, 15);
      } else if (cleared) {
        ctx.fillStyle = TANK_COLORS.player;
        ctx.font = `700 9px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('CLEARED', x + LEVEL_CARD.w / 2, y + LEVEL_CARD.h - 18);
      }
    }

    for (let r = 0; r < 5; r++) {
      const y = LEVEL_CARD.y0 + r * (LEVEL_CARD.h + LEVEL_CARD.rowGap);
      ctx.fillStyle = INK;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(`CH ${r + 1}`, LEVEL_CARD.x0 - 16, y + 26);
      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 8px ${FONT}`;
      ctx.fillText(CH_NAMES[r], LEVEL_CARD.x0 - 16, y + 46);
    }

    const btns: Array<[string, { x: number; y: number; w: number; h: number }]> = [
      ['ENDLESS', LEVEL_EXTRA_BTN.endless],
      ['DAILY', LEVEL_EXTRA_BTN.daily],
    ];
    for (const [label, b] of btns) {
      ctx.fillStyle = PAPER;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = INK;
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  private drawBoard(game: Game): void {
    const ctx = this.ctx;

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('LEADERBOARD', VIEW_W / 2, 52);

    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 10px ${FONT}`;
    ctx.fillText('ENTER / ESC  BACK', VIEW_W / 2, 82);

    const drawList = (title: string, scores: number[], x: number): void => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, 120, 380, 320);

      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(title, x + 16, 136);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 12, 164);
      ctx.lineTo(x + 368, 164);
      ctx.stroke();

      for (let i = 0; i < 5; i++) {
        const y = 186 + i * 44;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.fillStyle = INK_SOFT;
        ctx.font = `700 12px ${FONT}`;
        ctx.fillText(`#${i + 1}`, x + 16, y);

        ctx.fillStyle = i < scores.length ? INK : INK_SOFT;
        ctx.font = `700 18px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(i < scores.length ? String(scores[i]).padStart(5, '0') : '-----', x + 364, y - 2);
      }
    };

    drawList('TODAY', game.meta.board.today.scores, 90);
    drawList('ALL TIME', game.meta.board.allTime, 490);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  private drawAbout(): void {
    const ctx = this.ctx;

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('ABOUT', VIEW_W / 2, 64);

    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 12px ${FONT}`;
    const lines = [
      'TANK ARENA  ·  v2.0',
      'A 2D tank battle built with TypeScript + Canvas.',
      '',
      'CURRENCY  SCRAP = in-run scrap (upgrade tank) · MEDAL = permanent medals (upgrade skills)',
      'MODES    CAMPAIGN  ·  ENDLESS  ·  DAILY',
      'ROLES    GALE · BASTION · THE EYE · ZEUS · SAPPER · FROZE',
      '',
      'CONTROLS  WASD/Arrows move · Space fire · R skill · P pause',
      '          Barrel follows move direction',
      'TOUCH     Joystick (left) · FIRE (right)',
      '',
      '（关于我们的内容待补充）',
    ];
    let y = 130;
    for (const ln of lines) {
      ctx.fillText(ln, VIEW_W / 2, y);
      y += 28;
    }

    ctx.fillStyle = INK;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('ENTER / ESC  BACK', VIEW_W / 2, 520);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  private drawUpgrade(game: Game): void {
    const ctx = this.ctx;

    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('UPGRADE', 120, 44);

    ctx.textAlign = 'right';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(`MEDAL  ${String(game.meta.medal).padStart(5, '0')}`, 840, 44);

    ctx.fillStyle = INK_SOFT;
    ctx.font = `500 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('↑↓  SELECT   ·   ENTER  UPGRADE   ·   ESC  BACK', VIEW_W / 2, 70);

    const rowH = 50;
    const step = 62;
    const y0 = 88;

    for (let i = 0; i < ROLE_IDS.length + 2; i++) {
      const x = 120;
      const w = 720;
      const y = y0 + i * step;
      const selected = i === game.upgradeCursor;

      let title = '';
      let sub = '';
      let skillText = '';
      let stat = '';
      let lv = 1;
      let maxLv = SKILL_LV_MAX;
      let cost = 0;

      if (i < ROLE_IDS.length) {
        const id = ROLE_IDS[i];
        const def = ROLES[id];
        title = def.name;
        sub = def.alias || '—';
        skillText = `R  ${SKILLS[def.skill].name}`;
        lv = getSkillLv(game.meta, id);
        cost = skillUpgradeCost(game.meta, id);
        stat = `CD ${skillCd(def.skill, lv, id).toFixed(1)}s`;
      } else if (i === ROLE_IDS.length) {
        title = 'PICKUP · SHIELD';
        sub = '通用道具（无敌）';
        skillText = '无敌时长';
        lv = getShieldLv(game.meta);
        maxLv = SHIELD_LV_MAX;
        cost = shieldUpgradeCost(game.meta);
        stat = `${shieldPickupTime(lv).toFixed(2)}s → ${shieldPickupTime(Math.min(SHIELD_LV_MAX, lv + 1)).toFixed(2)}s`;
      } else {
        title = 'PICKUP · DOUBLE';
        sub = '通用道具（双发）';
        skillText = '双发时长';
        lv = getDoubleLv(game.meta);
        maxLv = DOUBLE_LV_MAX;
        cost = doubleUpgradeCost(game.meta);
        stat = `${doubleShotTime(lv).toFixed(2)}s → ${doubleShotTime(Math.min(DOUBLE_LV_MAX, lv + 1)).toFixed(2)}s`;
      }

      const affordable = lv < maxLv && game.meta.medal >= cost;

      ctx.fillStyle = selected ? '#f1f1ec' : PAPER;
      ctx.fillRect(x, y, w, rowH);
      ctx.strokeStyle = INK;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.strokeRect(x, y, w, rowH);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = INK;
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(title, x + 16, y + 7);
      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 9px ${FONT}`;
      ctx.fillText(sub, x + 16, y + 28);

      ctx.fillStyle = INK;
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(skillText, x + 250, y + 17);
      ctx.fillStyle = INK_SOFT;
      ctx.font = `500 9px ${FONT}`;
      ctx.fillText(stat, x + 250, y + 32);

      const pipW = maxLv === SKILL_LV_MAX ? 18 : 22;
      for (let k = 0; k < maxLv; k++) {
        const px = x + 470 + k * pipW;
        ctx.fillStyle = k < lv ? TANK_COLORS.player : PAPER;
        ctx.fillRect(px, y + 17, 15, 15);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.strokeRect(px, y + 17, 15, 15);
      }

      ctx.textAlign = 'right';
      ctx.font = `700 13px ${FONT}`;
      ctx.fillStyle = lv >= maxLv ? INK_SOFT : affordable ? INK : INK_SOFT;
      ctx.fillText(lv >= maxLv ? 'MAX' : String(cost), x + w - 16, y + 11);
      ctx.font = `500 8px ${FONT}`;
      ctx.fillStyle = INK_SOFT;
      ctx.fillText(lv >= maxLv ? '' : 'MEDAL', x + w - 16, y + 30);
    }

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
    const tname = game.world ? THEME_NAMES[game.world.theme] : '';
    let stage: string;
    if (!game.world) stage = 'SEASON 01  SMALL MAP  STAGE --';
    else if (game.mode === 'endless') stage = `ENDLESS  WAVE ${String(game.levelIndex + 1).padStart(2, '0')}  ·  ${tname}`;
    else if (game.mode === 'daily') stage = `DAILY ${game.dailyKey}  ·  STAGE ${String(game.levelIndex + 1).padStart(2, '0')}  ·  ${tname}`;
    else stage = `SEASON 01  ·  ${tname}  ·  STAGE ${String(game.levelIndex + 1).padStart(2, '0')}`;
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
    const pal = THEME_PALETTE[w.theme];

    this.camX = w.camX;
    this.camY = w.camY;

    ctx.fillStyle = pal.field;
    ctx.fillRect(FIELD_X, FIELD_Y, fw, fh);

    const sx = w.shake > 0.3 ? (Math.random() - 0.5) * w.shake * 2 : 0;
    const sy = w.shake > 0.3 ? (Math.random() - 0.5) * w.shake * 2 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.rect(FIELD_X, FIELD_Y, fw, fh);
    ctx.clip();
    ctx.translate(
      FIELD_X - Math.round(w.camX * S) + Math.round(sx),
      FIELD_Y - Math.round(w.camY * S) + Math.round(sy),
    );

    this.drawWalls(ctx, w);

    for (const wn of w.warns) {
      ctx.strokeStyle = TANK_COLORS.normal;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(wn.x * S, wn.y * S, wn.r * S, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const e of w.enemies) {
      if (!e.alive) continue;
      if (e.hidden) continue;
      const hiddenP1 = isHiddenFrom(w, w.player, e);
      const hiddenP2 = w.player2 ? isHiddenFrom(w, w.player2, e) : true;
      if (hiddenP1 && hiddenP2) continue;
      this.drawTank(ctx, e);
    }
    if (w.player.alive) this.drawTank(ctx, w.player);
    if (w.player2 && w.player2.alive) this.drawTank(ctx, w.player2, 'P2');

    for (const e of w.enemies) {
      if (!e.alive || !e.hidden) continue;
      const px = (e.x + 8) * S;
      const py = (e.y + 8) * S;
      ctx.strokeStyle = INK_SOFT;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(px, py, 10, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    this.drawPowerups(ctx, w);

    // 地雷（补回：黑实心 + 红圈）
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

    this.drawBushes(ctx, w);

    for (const e of w.enemies) {
      if (!e.alive) continue;
      const near = nearHidden(w, w.player, e) || (w.player2 ? nearHidden(w, w.player2, e) : false);
      if (!near) continue;
      const ex = (e.x + 8) * S;
      const ey = (e.y + 8) * S - 18;
      ctx.fillStyle = WHITE;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex, ey, 2, 0, Math.PI * 2);
      ctx.fill();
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
    const pal = THEME_PALETTE[w.theme];

    for (let y = 0; y < w.rows; y++) {
      for (let x = 0; x < w.cols; x++) {
        const g = w.grid[y][x];
        if (g === TILE_GRASS) continue;
        const px = x * TILE * S;
        const py = y * TILE * S;
        const t = TILE * S;
        const h = t / 2;

        if (g === TILE_BRICK) {
          const m = w.brickMask[y][x];
          ctx.fillStyle = pal.brick;
          if (m & 1) ctx.fillRect(px, py, h, h);
          if (m & 2) ctx.fillRect(px + h, py, h, h);
          if (m & 4) ctx.fillRect(px, py + h, h, h);
          if (m & 8) ctx.fillRect(px + h, py + h, h, h);
        } else if (g === TILE_STEEL) {
          ctx.fillStyle = pal.steel;
          ctx.fillRect(px, py, t, t);
          ctx.strokeStyle = PAPER;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 4, py + 4, t - 8, t - 8);
        } else if (g === TILE_WATER) {
          ctx.strokeStyle = pal.water;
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
        } else if (g === TILE_SWAMP) {
          ctx.fillStyle = pal.swamp;
          ctx.fillRect(px, py, t, t);
          ctx.fillStyle = pal.swampDot;
          for (let i = 0; i < 3; i++) ctx.fillRect(px + 4 + i * 9, py + 6 + (i % 2) * 10, 6, 2);
        } else if (g === TILE_LAVA) {
          ctx.fillStyle = pal.lava;
          ctx.fillRect(px, py, t, t);
          ctx.strokeStyle = pal.lavaWave;
          ctx.lineWidth = 2;
          for (let i = 0; i < 2; i++) {
            const yy = py + 8 + i * 14;
            ctx.beginPath();
            ctx.moveTo(px + 2, yy);
            ctx.quadraticCurveTo(px + t / 4, yy - 4, px + t / 2, yy);
            ctx.quadraticCurveTo(px + (t * 3) / 4, yy + 4, px + t - 2, yy);
            ctx.stroke();
          }
        } else if (g === TILE_BRIDGE) {
          ctx.fillStyle = pal.bridge;
          ctx.fillRect(px, py, t, t);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(px + 4 + i * 11, py);
            ctx.lineTo(px + 4 + i * 11, py + t);
            ctx.stroke();
          }
        } else if (g === TILE_BRIDGE_BROKEN) {
          ctx.fillStyle = WHITE;
          ctx.fillRect(px, py, t, t);
          ctx.strokeStyle = INK_SOFT;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(px + 2, py + 2, t - 4, t - 4);
          ctx.setLineDash([]);
        } else if (g === TILE_ROCK) {
          ctx.fillStyle = pal.rock;
          ctx.fillRect(px, py, t, t);
          ctx.fillStyle = pal.rockLight;
          ctx.fillRect(px + 5, py + 5, 8, 6);
        } else if (g === TILE_CRATE) {
          ctx.fillStyle = pal.crate;
          ctx.fillRect(px, py, t, t);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 1, py + 1, t - 2, t - 2);
          ctx.beginPath();
          ctx.moveTo(px + 2, py + 2);
          ctx.lineTo(px + t - 2, py + t - 2);
          ctx.moveTo(px + t - 2, py + 2);
          ctx.lineTo(px + 2, py + t - 2);
          ctx.stroke();
        }
      }
    }
  }

  private drawBushes(ctx: CanvasRenderingContext2D, w: World): void {
    const S = SCALE;
    ctx.fillStyle = THEME_PALETTE[w.theme].bush;
    for (let y = 0; y < w.rows; y++) {
      for (let x = 0; x < w.cols; x++) {
        if (w.grid[y][x] !== TILE_GRASS) continue;
        const px = x * TILE * S;
        const py = y * TILE * S;
        for (let i = 0; i < 6; i++) {
          ctx.fillRect(px + 3 + (i % 2) * 12, py + 4 + Math.floor(i / 2) * 9, 4, 4);
        }
      }
    }
  }

  private drawPowerups(ctx: CanvasRenderingContext2D, w: World): void {
    const S = SCALE;
    for (const p of w.powerups) {
      if (p.ttl < 3 && Math.floor(p.ttl * 8) % 2 === 0) continue;
      const x = p.x * S;
      const y = p.y * S;
      const t = 16 * S;

      let color: string = TANK_COLORS.normal;
      if (p.type === 'shield') color = TANK_COLORS.fast;
      else if (p.type === 'doubleShot') color = TANK_COLORS.player;
      else if (p.type === 'heal') color = '#d94a6a';
      else if (p.type === 'scrap') color = '#c9a227';
      else if (p.type === 'power') color = '#8a4fd0';
      else if (p.type === 'rush') color = '#e08a2f';

      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
      roundRectPath(ctx, x, y, t, t, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = WHITE;
      if (p.type === 'heal') {
        ctx.fillRect(x + t / 2 - 2, y + 6, 4, t - 12);
        ctx.fillRect(x + 6, y + t / 2 - 2, t - 12, 4);
      } else if (p.type === 'scrap') {
        const c = x + t / 2;
        const m = y + t / 2;
        ctx.fillRect(c - 2, m - 10, 4, 6);
        ctx.fillRect(c - 2, m + 4, 4, 6);
        ctx.fillRect(c - 10, m - 2, 6, 4);
        ctx.fillRect(c + 4, m - 2, 6, 4);
        ctx.beginPath();
        ctx.arc(c, m, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(c, m, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'power') {
        const c = x + t / 2;
        const m = y + t / 2;
        ctx.beginPath();
        ctx.moveTo(c + 2, y + 5);
        ctx.lineTo(c - 4, m + 1);
        ctx.lineTo(c, m + 1);
        ctx.lineTo(c - 2, y + t - 5);
        ctx.lineTo(c + 5, m - 2);
        ctx.lineTo(c + 1, m - 2);
        ctx.closePath();
        ctx.fill();
      } else if (p.type === 'rush') {
        ctx.font = `700 20px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('»', x + t / 2, y + t / 2 + 1);
      } else {
        const glyph = p.type === 'shield' ? 'S' : p.type === 'doubleShot' ? 'D' : 'G';
        ctx.font = `700 20px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glyph, x + t / 2, y + t / 2 + 1);
      }
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  private drawTank(ctx: CanvasRenderingContext2D, t: Tank, nameOverride?: string): void {
    const S = SCALE;
    const cx = (t.x + 8) * S;
    const cy = (t.y + 8) * S;
    const half = STYLE.tankHalf;
    const body = TANK_COLORS[t.kind] ?? TANK_COLORS.player;
    const role: RoleId = t.role ?? 'gale';
    const accent = t.team === 'player' ? ROLE_ACCENT[role] : body;
    const DIR4: ReadonlyArray<readonly [number, number]> = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const [dx, dy] = DIR4[t.dir];

    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = STYLE.outline;

    const isBoss = BOSS_KINDS.includes(t.kind as BossKind);
    if (isBoss) {
      ctx.translate(cx, cy);
      ctx.scale(1.8, 1.8);
      ctx.translate(-cx, -cy);
    }

    /* ---- 炮管 ---- */
    const bl = STYLE.barrelLen
      + (t.kind === 'turret' ? 6 : t.kind === 'sniper' ? 4 : 0)
      + (t.team === 'player' ? (role === 'eye' ? 4 : role === 'zeus' ? 2 : role === 'sapper' ? -2 : 0) : 0);
    const bw = Math.max(3, STYLE.barrelWidth
      + (t.kind === 'heavy' ? 2 : t.kind === 'fast' || t.kind === 'sniper' ? -1 : 0)
      + (t.team === 'player' ? (role === 'bastion' || role === 'zeus' ? 2 : role === 'gale' || role === 'eye' || role === 'froze' ? -1 : 0) : 0));
    ctx.fillStyle = body;
    const aimed = typeof t.aim === 'number' && (t.team === 'player' || t.kind === 'turret' || t.kind === 'coastalGun');
    if (aimed) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t.aim as number);
      roundRectPath(ctx, 0, -bw / 2, bl + 2, bw, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (dx !== 0) {
      const bx = dx > 0 ? cx + half - 4 : cx - half - bl + 4;
      roundRectPath(ctx, bx, cy - bw / 2, bl, bw, 2);
      ctx.fill(); ctx.stroke();
    } else {
      const by = dy > 0 ? cy + half - 4 : cy - half - bl + 4;
      roundRectPath(ctx, cx - bw / 2, by, bw, bl, 2);
      ctx.fill(); ctx.stroke();
    }

    /* ---- 车体：玩家按角色区分，敌人保持统一 ---- */
    ctx.fillStyle = body;

    if (t.team === 'player' && role === 'gale') {
      ctx.beginPath();
      ctx.moveTo(cx - half, cy);
      ctx.lineTo(cx - half + 7, cy - half + 3);
      ctx.lineTo(cx + half - 7, cy - half + 3);
      ctx.lineTo(cx + half, cy);
      ctx.lineTo(cx + half - 7, cy + half - 3);
      ctx.lineTo(cx - half + 7, cy + half - 3);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - half + 5, cy - 4);
      ctx.lineTo(cx - half + 12, cy - 4);
      ctx.moveTo(cx - half + 5, cy + 4);
      ctx.lineTo(cx - half + 12, cy + 4);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
    } else if (t.team === 'player' && role === 'bastion') {
      const h = half + 2;
      ctx.beginPath();
      ctx.moveTo(cx - h + 6, cy - h);
      ctx.lineTo(cx + h - 6, cy - h);
      ctx.lineTo(cx + h, cy - h + 6);
      ctx.lineTo(cx + h, cy + h - 6);
      ctx.lineTo(cx + h - 6, cy + h);
      ctx.lineTo(cx - h + 6, cy + h);
      ctx.lineTo(cx - h, cy + h - 6);
      ctx.lineTo(cx - h, cy - h + 6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - h + 7, cy - h + 7, (h - 7) * 2, (h - 7) * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
      ctx.fillStyle = PAPER;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        ctx.beginPath();
        ctx.arc(cx + sx * (h - 4), cy + sy * (h - 4), 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (t.team === 'player' && role === 'eye') {
      roundRectPath(ctx, cx - half + 2, cy - half + 5, half * 2 - 4, half * 2 - 10, 3);
      ctx.fill(); ctx.stroke();
      // 单眼炮塔
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (t.team === 'player' && role === 'zeus') {
      roundRectPath(ctx, cx - half, cy - half, half * 2, half * 2, 3);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy - 8);
      ctx.lineTo(cx + 3, cy - 2);
      ctx.lineTo(cx - 2, cy - 2);
      ctx.lineTo(cx + 3, cy + 8);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
      ctx.fillStyle = PAPER;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + sx * (half - 3), cy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (t.team === 'player' && role === 'sapper') {
      roundRectPath(ctx, cx - half, cy - half + 2, half * 2, half * 2 - 4, 2);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 6);
      ctx.lineTo(cx + 6, cy + 6);
      ctx.moveTo(cx + 6, cy - 6);
      ctx.lineTo(cx - 6, cy + 6);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - half + 3, cy + half - 9, 8, 6);
      ctx.lineWidth = STYLE.outline;
    } else if (t.team === 'player' && role === 'froze') {
      ctx.beginPath();
      ctx.moveTo(cx - half + 6, cy - half);
      ctx.lineTo(cx + half - 6, cy - half);
      ctx.lineTo(cx + half, cy);
      ctx.lineTo(cx + half - 6, cy + half);
      ctx.lineTo(cx - half + 6, cy + half);
      ctx.lineTo(cx - half, cy);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(a) * 8, cy - Math.sin(a) * 8);
        ctx.lineTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
    } else {
      // 敌人：统一圆角方车体（原样，保留 STYLE.bodyRadius）
      roundRectPath(ctx, cx - half, cy - half, half * 2, half * 2, STYLE.bodyRadius);
      ctx.fill(); ctx.stroke();
    }

    /* ---- 炮塔（THE EYE 已用眼睛代替） ---- */
    if (!(t.team === 'player' && role === 'eye')) {
      const tr = t.team === 'player'
        ? (role === 'bastion' ? STYLE.turretRadius + 2 : role === 'sapper' ? STYLE.turretRadius - 1 : STYLE.turretRadius)
        : STYLE.turretRadius;
      ctx.beginPath();
      ctx.arc(cx, cy, tr, 0, Math.PI * 2);
      ctx.fillStyle = PAPER;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, cy, tr * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    /* ---- 血条（保留原有：血不满才画、车体下方） ---- */
    if (t.hp < t.maxHp) {
      const hpW = 24;
      const hpH = 3;
      const hpX = cx - hpW / 2;
      const hpY = cy + half + 3;
      const ratio = Math.max(0, Math.min(1, t.hp / Math.max(1, t.maxHp)));
      ctx.fillStyle = WHITE;
      ctx.fillRect(hpX, hpY, hpW, hpH);
      ctx.fillStyle = t.team === 'player' ? TANK_COLORS.player : body;
      ctx.fillRect(hpX, hpY, hpW * ratio, hpH);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.strokeRect(hpX, hpY, hpW, hpH);
      ctx.lineWidth = STYLE.outline;
    }

    /* ---- 护盾环（保留原有虚线样式） ---- */
    if (t.shield > 0) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, half + STYLE.nameGap, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = STYLE.outline;
    }

    /* ---- BASTION HP 护盾：蓝色实线环（不足 30% 闪烁） ---- */
    if ((t.shieldHp ?? 0) > 0) {
      const ratio = (t.shieldMax ?? 0) > 0 ? (t.shieldHp ?? 0) / (t.shieldMax ?? 1) : 1;
      const blink = ratio < 0.3 && Math.floor(Date.now() / 120) % 2 === 0;
      if (!blink) {
        ctx.strokeStyle = TANK_COLORS.fast;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, half + STYLE.nameGap + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = STYLE.outline;
      }
    }

    /* ---- 头顶名字（保留原有左右收边 + 顶部放不下时改到下方） ---- */
    const label = nameOverride ?? (t.team === 'player' ? 'YOU' : t.kind.toUpperCase());
    ctx.fillStyle = INK;
    ctx.font = `600 ${STYLE.nameFont}px ${FONT}`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width;
    const viewX = this.camX * S;
    const viewY = this.camY * S;
    const lx = Math.max(viewX + tw / 2 + 3, Math.min(viewX + FIELD_SX - tw / 2 - 3, cx));
    const ly = cy - half - STYLE.nameGap;
    if (ly - STYLE.nameFont < viewY + 2) {
      ctx.textBaseline = 'top';
      ctx.fillText(label, lx, cy + half + 4);
    } else {
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, lx, ly);
    }

    ctx.restore();
  }

  /* ============ 右侧面板 ============ */
  private drawBossBar(ctx: CanvasRenderingContext2D, w: World): void {
    if (!w.bossId) return;
    const boss = w.enemies.find(e => e.id === w.bossId && e.alive);
    if (!boss) return;
    const x = FIELD_X + 12;
    const y = FIELD_Y + 12;
    const bw = FIELD_W * SCALE - 24;
    const bh = 14;

    ctx.fillStyle = PAPER;
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, bw, bh);
    const ratio = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));
    ctx.fillStyle = TANK_COLORS.normal;
    ctx.fillRect(x + 2, y + 2, (bw - 4) * ratio, bh - 4);

    if ((boss.armorMax ?? 0) > 0) {
      const ar = Math.max(0, Math.min(1, (boss.armor ?? 0) / Math.max(1, boss.armorMax ?? 1)));
      ctx.fillStyle = TANK_COLORS.turret;
      ctx.fillRect(x + 2, y + bh - 5, (bw - 4) * ar, 3);
    }

    ctx.fillStyle = INK;
    ctx.font = `700 10px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(BOSS_NAMES[boss.kind as BossKind] ?? boss.kind.toUpperCase(), x + 2, y - 3);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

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
        ['R', 'SKILL'],
        ['C', 'ROLE'],
        ['P', 'PAUSE'],
        ['M', 'MUTE'],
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
    const buffs: string[] = [];
    if (w.player.shield > 0) buffs.push(`SHIELD ${w.player.shield.toFixed(1)}s`);
    if (w.doubleShot > 0) buffs.push(`DOUBLE SHOT ${w.doubleShot.toFixed(1)}s`);
    if (w.powerTimer > 0) buffs.push(`POWER ${w.powerTimer.toFixed(1)}s`);
    if (w.rushTimer > 0) buffs.push(`RUSH ${w.rushTimer.toFixed(1)}s`);
    if (w.player.shieldT && w.player.shieldT > 0) {
      buffs.push(`SHIELD ${w.player.shieldT.toFixed(1)}s·${Math.ceil(w.player.shieldHp ?? 0)}HP`);
    }
    let by = y + 384;
    ctx.fillStyle = INK;
    ctx.font = `600 9px ${FONT}`;
    for (const buff of buffs) {
      const sp = buff.indexOf(' ');
      ctx.textAlign = 'left';
      ctx.fillText(buff.slice(0, sp), x + 10, by);
      ctx.textAlign = 'right';
      ctx.fillText(buff.slice(sp + 1), x + pw - 10, by);
      by += 16;
    }

    this.drawSkills(ctx, w);

    ctx.textAlign = 'left';
  }

  /* ============ 底部计分板 ============ */
  private drawScoreboard(game: Game): void {
    const ctx = this.ctx;
    const y = SCORE_Y;
    const items = [
      { color: TANK_COLORS.player, label: 'PLAYER · SCORE', value: game.score },
      { color: TANK_COLORS.normal, label: 'NORMAL KILLS', value: game.kills.normal },
      { color: TANK_COLORS.fast, label: 'FAST KILLS', value: game.kills.fast },
      { color: TANK_COLORS.heavy, label: 'HEAVY KILLS', value: game.kills.heavy },
    ];

    ctx.textBaseline = 'top';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const x = 24 + i * 160;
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

  private drawSkills(ctx: CanvasRenderingContext2D, w: World): void {
    const t = SKILL_TILE;
    const def = SKILLS[w.skillId];
    const cdMax = Math.max(0.001, skillCd(w.skillId, w.skillLv, w.role));
    const cd = w.skillCd;
    const ready = cd <= 0;
    const active =
      (w.skillId === 'dash' && w.dashTimer > 0) ||
      (w.skillId === 'slow' && w.slowTimer > 0) ||
      (w.skillId === 'shield' && w.player.shield > 0);

    ctx.fillStyle = active ? TANK_COLORS.player : PAPER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, t.x, t.y, t.w, t.h, 4);
    ctx.fill();
    ctx.stroke();

    if (!ready) {
      const ratio = 1 - cd / cdMax;
      ctx.fillStyle = 'rgba(17,17,17,0.12)';
      ctx.fillRect(t.x + 2, t.y + t.h - 4, (t.w - 4) * ratio, 2);
    }

    ctx.fillStyle = ready ? INK : INK_SOFT;
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.glyph, t.x + 8, t.y + t.h / 2);

    ctx.fillStyle = INK;
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText(def.name, t.x + 24, t.y + t.h / 2);

    ctx.textAlign = 'right';
    ctx.font = `700 10px ${FONT}`;
    ctx.fillStyle = ready ? INK : INK_SOFT;
    ctx.fillText(ready ? 'R' : `${cd.toFixed(1)}s`, t.x + t.w - 8, t.y + t.h / 2);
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

  /** 移动端虚拟摇杆 + 开火按钮（T-032） */
  private drawTouchUi(ctx: CanvasRenderingContext2D): void {
    const jx = touchUi.active ? touchUi.anchorX : JOY.cx;
    const jy = touchUi.active ? touchUi.anchorY : JOY.cy;

    ctx.beginPath();
    ctx.arc(jx, jy, JOY.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(17,17,17,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(17,17,17,0.30)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const kx = jx + touchUi.dx * JOY.r;
    const ky = jy + touchUi.dy * JOY.r;
    ctx.beginPath();
    ctx.arc(kx, ky, JOY.knob, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(17,17,17,0.32)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(17,17,17,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(FIRE_BTN.cx, FIRE_BTN.cy, FIRE_BTN.r, 0, Math.PI * 2);
    ctx.fillStyle = touchUi.fire ? 'rgba(17,17,17,0.30)' : 'rgba(17,17,17,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(17,17,17,0.40)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = `700 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FIRE', FIRE_BTN.cx, FIRE_BTN.cy);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  /* ============ 结算 / 暂停 / 过关 遮罩（T-018 改版） ============ */
  private drawOverlay(game: Game): void {
    if (game.phase === 'playing') return;

    let title = '';
    let hint = '';
    if (game.phase === 'paused') { title = 'PAUSED'; hint = isCoarsePointer() ? 'TAP TO RESUME' : 'PRESS P TO RESUME'; }
    else if (game.phase === 'levelClear') { title = 'STAGE CLEAR'; hint = isCoarsePointer() ? 'TAP FOR NEXT STAGE' : 'PRESS ENTER FOR NEXT STAGE'; }
    else if (game.phase === 'gameOver') { title = game.won ? 'YOU WIN' : 'GAME OVER'; hint = isCoarsePointer() ? 'TAP TO RESTART' : 'PRESS ENTER TO RESTART'; }
    else return;

    const ctx = this.ctx;
    ctx.fillStyle = `rgba(251, 251, 248, ${STYLE.overlayAlpha})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const cw = 460;
    const ch = 340;
    const cx = (VIEW_W - cw) / 2;
    const cy = (VIEW_H - ch) / 2 - 10;

    ctx.fillStyle = PAPER;
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(title, VIEW_W / 2, cy + 56);

    const divider = (dy: number): void => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + 24, dy);
      ctx.lineTo(cx + cw - 24, dy);
      ctx.stroke();
    };
    divider(cy + 92);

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
    let ry = cy + 122;
    for (const [label, value] of rows) {
      ctx.textAlign = 'left';
      ctx.fillStyle = INK_SOFT;
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(label, cx + 28, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = INK;
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(value, cx + cw - 28, ry);
      ry += 34;
    }

    divider(cy + 288);

    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(hint, VIEW_W / 2, cy + 316);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}
