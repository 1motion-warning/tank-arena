/** 最高分持久化：localStorage 读写，node / 隐私模式下安全降级。 */
import type { Game } from '../game/game';
import type { GameMode, MetaSave, RoleId } from '../types';
import { SKILL_LV_MAX, SKILL_UPGRADE_COST, DOUBLE_LV_MAX, DOUBLE_UPGRADE_COST, SHIELD_LV_MAX, SHIELD_UPGRADE_COST, CAMPAIGN_LEVELS } from '../game/rules';

export const BEST_STORAGE_KEY = 'tank-arena.best.v1';

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/** 读取历史最高分；无存储、无记录或数据损坏时返回 0。 */
export function loadBest(): number {
  const s = storage();
  if (!s) return 0;
  try {
    const raw = s.getItem(BEST_STORAGE_KEY);
    if (raw === null) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

/** 写入最高分；仅存非负整数，写入失败静默忽略。 */
export function saveBest(v: number): void {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(BEST_STORAGE_KEY, String(Math.max(0, Math.floor(v))));
  } catch {
    // 隐私模式 / 配额满：静默失败，不影响游戏
  }
}

/**
 * 给 Game 挂上最高分持久化：构造时载入历史最高分，
 * 之后每次击杀（tank:destroyed，dsh 的计分处理器先执行）若破纪录即写盘。
 * 返回卸载函数。
 */
export function attachBestPersistence(game: Game): () => void {
  game.best = loadBest();
  let lastSaved = game.best;
  return game.bus.on('tank:destroyed', () => {
    if (game.best > lastSaved) {
      saveBest(game.best);
      lastSaved = game.best;
    }
  });
}

/* ============ 存档 v3（T-036） ============ */

export const META_KEY = 'tank-arena.save.v3';
const TOP_N = 5;

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

export function freshMeta(): MetaSave {
  return {
    version: 3,
    best: 0,
    started: false,
    lastRole: 'gale',
    lastMode: 'campaign',
    lastLevel: 0,
    unlocked: 0,
    cleared: [],
    board: { today: { date: todayKey(), scores: [] }, allTime: [] },
    medal: 0,
    skillLv: { gale: 1, bastion: 1, eye: 1, zeus: 1, sapper: 1, froze: 1 },
    dailyDone: '',
    doubleLv: 1,
    shieldLv: 1,
  };
}

export function loadMeta(): MetaSave {
  const s = storage();
  if (!s) return freshMeta();
  try {
    const raw = s.getItem(META_KEY);
    if (!raw) {
      const m = freshMeta();
      m.best = loadBest();
      return m;
    }
    const p = JSON.parse(raw) as Partial<MetaSave>;
    const m = freshMeta();
    if (typeof p.best === 'number') m.best = Math.max(0, Math.floor(p.best));
    if (typeof p.started === 'boolean') m.started = p.started;
    if (p.lastRole) m.lastRole = p.lastRole as RoleId;
    if (p.lastMode) m.lastMode = p.lastMode as GameMode;
    if (typeof p.lastLevel === 'number') m.lastLevel = Math.max(0, Math.floor(p.lastLevel));
    if (typeof p.unlocked === 'number') m.unlocked = Math.max(0, Math.floor(p.unlocked));
    if (Array.isArray(p.cleared)) m.cleared = p.cleared.filter(n => typeof n === 'number');
    if (typeof p.medal === 'number') m.medal = Math.max(0, Math.floor(p.medal));
    if (p.skillLv) {
      for (const k of Object.keys(m.skillLv) as RoleId[]) {
        const v = (p.skillLv as Record<string, number>)[k];
        if (typeof v === 'number') m.skillLv[k] = Math.max(1, Math.min(SKILL_LV_MAX, Math.floor(v)));
      }
    }
    if (typeof p.dailyDone === 'string') m.dailyDone = p.dailyDone;
    if (typeof p.doubleLv === 'number') m.doubleLv = Math.max(1, Math.min(DOUBLE_LV_MAX, Math.floor(p.doubleLv)));
    if (typeof p.shieldLv === 'number') m.shieldLv = Math.max(1, Math.min(SHIELD_LV_MAX, Math.floor(p.shieldLv)));
    if (p.board) {
      if (Array.isArray(p.board.allTime)) {
        m.board.allTime = p.board.allTime.filter(n => typeof n === 'number').sort((a, b) => b - a).slice(0, TOP_N);
      }
      const t = p.board.today;
      if (t && t.date === todayKey() && Array.isArray(t.scores)) {
        m.board.today = { date: t.date, scores: t.scores.filter(n => typeof n === 'number').sort((a, b) => b - a).slice(0, TOP_N) };
      }
    }
    return m;
  } catch {
    return freshMeta();
  }
}

export function saveMeta(m: MetaSave): void {
  const s = storage();
  if (!s) return;
  try { s.setItem(META_KEY, JSON.stringify(m)); } catch { /* ignore */ }
}

export function markCleared(m: MetaSave, level: number): void {
  if (!m.cleared.includes(level)) m.cleared.push(level);
  if (level + 1 > m.unlocked) m.unlocked = Math.min(CAMPAIGN_LEVELS - 1, level + 1);
}

export function submitScore(m: MetaSave, score: number, _mode: GameMode, _level: number): void {
  const v = Math.max(0, Math.floor(score));
  if (v > m.best) m.best = v;
  const key = todayKey();
  if (m.board.today.date !== key) m.board.today = { date: key, scores: [] };
  if (v > 0) {
    m.board.today.scores.push(v);
    m.board.today.scores.sort((a, b) => b - a);
    m.board.today.scores = m.board.today.scores.slice(0, TOP_N);
    m.board.allTime.push(v);
    m.board.allTime.sort((a, b) => b - a);
    m.board.allTime = m.board.allTime.slice(0, TOP_N);
  }
}

export function getSkillLv(m: MetaSave, role: RoleId): number {
  return Math.max(1, Math.min(SKILL_LV_MAX, m.skillLv[role] ?? 1));
}

/** 升下一级的花费；已满级返回 0 */
export function skillUpgradeCost(m: MetaSave, role: RoleId): number {
  const lv = getSkillLv(m, role);
  if (lv >= SKILL_LV_MAX) return 0;
  return SKILL_UPGRADE_COST[lv - 1];
}

export function tryUpgradeSkill(m: MetaSave, role: RoleId): boolean {
  const lv = getSkillLv(m, role);
  if (lv >= SKILL_LV_MAX) return false;
  const cost = SKILL_UPGRADE_COST[lv - 1];
  if (m.medal < cost) return false;
  m.medal -= cost;
  m.skillLv[role] = lv + 1;
  return true;
}

export function getDoubleLv(m: MetaSave): number {
  return Math.max(1, Math.min(DOUBLE_LV_MAX, m.doubleLv ?? 1));
}
export function doubleUpgradeCost(m: MetaSave): number {
  const lv = getDoubleLv(m);
  if (lv >= DOUBLE_LV_MAX) return 0;
  return DOUBLE_UPGRADE_COST[lv - 1];
}
export function tryUpgradeDouble(m: MetaSave): boolean {
  const lv = getDoubleLv(m);
  if (lv >= DOUBLE_LV_MAX) return false;
  const cost = DOUBLE_UPGRADE_COST[lv - 1];
  if (m.medal < cost) return false;
  m.medal -= cost;
  m.doubleLv = lv + 1;
  return true;
}

export function getShieldLv(m: MetaSave): number {
  return Math.max(1, Math.min(SHIELD_LV_MAX, m.shieldLv ?? 1));
}
export function shieldUpgradeCost(m: MetaSave): number {
  const lv = getShieldLv(m);
  if (lv >= SHIELD_LV_MAX) return 0;
  return SHIELD_UPGRADE_COST[lv - 1];
}
export function tryUpgradeShield(m: MetaSave): boolean {
  const lv = getShieldLv(m);
  if (lv >= SHIELD_LV_MAX) return false;
  const cost = SHIELD_UPGRADE_COST[lv - 1];
  if (m.medal < cost) return false;
  m.medal -= cost;
  m.shieldLv = lv + 1;
  return true;
}
