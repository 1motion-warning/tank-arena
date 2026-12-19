/** 视觉主题：白纸 + 黑描边 + 扁平色（参考海报式计分板） */
import type { SkillId } from '../types';

export const INK = '#111111';
export const INK_SOFT = '#555555';
export const PAPER = '#fbfbf8';
export const WHITE = '#ffffff';

export const TANK_COLORS = {
  player: '#3f9a58',
  normal: '#e0402f',
  fast: '#2f6fd0',
  heavy: '#8a4fd0',
  turret: '#6b7280',
  sniper: '#e08a2f',
  bomber: '#b0302a',
} as const;

export const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace';

export const VIEW_W = 640;
export const VIEW_H = 560;

/** 战场：逻辑 208×208，屏幕按 2 倍放大 = 416×416 */
export const FIELD_X = 24;
export const FIELD_Y = 48;
export const SCALE = 2;

/** 右侧 TANKS 面板 */
export const PANEL = { x: 464, y: 48, w: 152, h: 416 } as const;

/** 可调风格参数：改视觉先改这里，再同步 docs/ART.md */
export const STYLE = {
  outline: 1.5,        // 全局描边（屏幕 px）
  tankHalf: 13,        // 车身半宽（13 → 26×26）
  bodyRadius: 5,       // 车身边角圆度
  barrelLen: 13,       // 炮管长度
  barrelWidth: 7,      // 炮管宽度
  turretRadius: 4.5,   // 白色炮塔半径
  nameFont: 9,         // 坦克头顶名字字号
  nameGap: 5,          // 名字/护盾与车身的间距
  fieldBorder: 3,      // 战场外框粗细
  panelBorder: 1.5,    // 面板边框粗细
  overlayAlpha: 0.88,  // 暂停/过关/结算遮罩透明度
} as const;

/** 移动端暂停按钮命中区（coarse pointer 时绘制在面板下半部） */
export const PAUSE_BTN = { x: PANEL.x + 10, y: PANEL.y + 252, w: PANEL.w - 20, h: 40 } as const;

export function isCoarsePointer(): boolean {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
}

/** 移动端面板底部 4 个技能格命中区 */
export const SKILL_TILES: Array<{ id: SkillId; x: number; y: number; w: number; h: number }> = [
  { id: 'dash',      x: PANEL.x + 10,  y: PANEL.y + 356, w: 30, h: 24 },
  { id: 'mine',      x: PANEL.x + 44,  y: PANEL.y + 356, w: 30, h: 24 },
  { id: 'artillery', x: PANEL.x + 78,  y: PANEL.y + 356, w: 30, h: 24 },
  { id: 'slow',      x: PANEL.x + 112, y: PANEL.y + 356, w: 30, h: 24 },
];

/** 应用版本（菜单右下角显示，升级时只改这一处） */
export const APP_VERSION = 'v1.2.0';
