import { describe, expect, it } from 'vitest';
import { dirFromDrag, inRect } from '../src/core/input';

describe('dirFromDrag', () => {
  it('死区内返回 null', () => {
    expect(dirFromDrag(5, -5)).toBeNull();
  });

  it('四个方向正确', () => {
    expect(dirFromDrag(20, 5)).toBe(1);
    expect(dirFromDrag(-20, 5)).toBe(3);
    expect(dirFromDrag(5, 20)).toBe(2);
    expect(dirFromDrag(5, -20)).toBe(0);
  });

  it('对角线取主轴', () => {
    expect(dirFromDrag(30, 10)).toBe(1);
    expect(dirFromDrag(10, -30)).toBe(0);
  });

  it('inRect：命中与未命中', () => {
    const r = { x: 10, y: 20, w: 100, h: 40 };
    expect(inRect(r, 10, 20)).toBe(true);
    expect(inRect(r, 109, 59)).toBe(true);
    expect(inRect(r, 9, 20)).toBe(false);
    expect(inRect(r, 110, 20)).toBe(false);
    expect(inRect(r, 50, 60)).toBe(false);
  });
});
