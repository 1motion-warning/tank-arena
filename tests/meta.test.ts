import { describe, expect, it } from 'vitest';
import { freshMeta, markCleared, submitScore, todayKey } from '../src/core/save';

describe('meta save v3 (T-036)', () => {
  it('freshMeta 默认值', () => {
    const m = freshMeta();
    expect(m.version).toBe(3);
    expect(m.best).toBe(0);
    expect(m.started).toBe(false);
    expect(m.unlocked).toBe(0);
    expect(m.cleared).toEqual([]);
    expect(m.board.allTime).toEqual([]);
    expect(m.board.today.date).toBe(todayKey());
  });

  it('markCleared：通关解锁下一关，重复不重复记录，上限 19', () => {
    const m = freshMeta();
    markCleared(m, 0);
    expect(m.cleared).toEqual([0]);
    expect(m.unlocked).toBe(1);
    markCleared(m, 0);
    expect(m.cleared).toEqual([0]);
    markCleared(m, 5);
    expect(m.unlocked).toBe(6);
    markCleared(m, 19);
    expect(m.unlocked).toBe(19);
  });

  it('submitScore：更新 best 并写入今日榜与最高榜', () => {
    const m = freshMeta();
    submitScore(m, 120, 'campaign', 0);
    submitScore(m, 300, 'campaign', 1);
    expect(m.best).toBe(300);
    expect(m.board.allTime[0]).toBe(300);
    expect(m.board.today.scores[0]).toBe(300);
  });

  it('榜单只保留前 5 且降序', () => {
    const m = freshMeta();
    for (const s of [50, 10, 90, 30, 70, 20, 60]) submitScore(m, s, 'campaign', 0);
    expect(m.board.allTime).toEqual([90, 70, 60, 50, 30]);
    expect(m.board.today.scores).toEqual([90, 70, 60, 50, 30]);
  });

  it('跨天：今日榜重置', () => {
    const m = freshMeta();
    submitScore(m, 100, 'campaign', 0);
    m.board.today.date = '20000101';
    submitScore(m, 200, 'campaign', 0);
    expect(m.board.today.date).toBe(todayKey());
    expect(m.board.today.scores).toEqual([200]);
    expect(m.board.allTime).toEqual([200, 100]);
  });
});
