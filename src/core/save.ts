/** 最高分持久化：localStorage 读写，node / 隐私模式下安全降级。 */
import type { Game } from '../game/game';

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
