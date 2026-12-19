/** 视觉主题：白纸 + 黑描边 + 扁平色（参考海报式计分板） */
import type { RoleId, SkillId, ThemeId } from '../types';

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
  coastalGun: '#6b7280',
  bogCroc: '#3f6b2a',
  duneWorm: '#c9a227',
  ruinMech: '#4a4a4a',
  magmaColossus: '#e0402f',
} as const;

/** 玩家六角色炮塔中心点缀色（v2.0.1） */
export const ROLE_ACCENT: Record<RoleId, string> = {
  gale: TANK_COLORS.player,
  bastion: TANK_COLORS.heavy,
  eye: TANK_COLORS.sniper,
  zeus: TANK_COLORS.fast,
  sapper: TANK_COLORS.turret,
  froze: '#5bb3c9',
};

export const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace';

export const VIEW_W = 960;
export const VIEW_H = 640;

/** 战场：逻辑 336×240，屏幕按 2 倍放大 = 672×480 */
export const FIELD_X = 24;
export const FIELD_Y = 48;
export const SCALE = 2;

/** 右侧 TANKS 面板 */
export const PANEL = { x: 712, y: 48, w: 224, h: 480 } as const;

/** 底部计分板 Y */
export const SCORE_Y = 560;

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

/** 单一技能槽（角色技能，R） */
export const SKILL_TILE = { x: PANEL.x + 10, y: PANEL.y + 356, w: PANEL.w - 20, h: 28 } as const;

/** 角色选择卡片布局（3×2） */
export const ROLE_CARD = { x0: 194, y0: 104, w: 180, h: 184, gap: 16, rowGap: 14 } as const;

/** 菜单页“角色”行命中区（触屏点击打开角色选择） */
export const MENU_ITEM = { x: 330, y0: 224, w: 300, h: 38, gap: 6 } as const;
export const MENU_ROLE_BTN = { x: 270, y: 498, w: 420, h: 30 } as const;
export const LEVEL_CARD = { x0: 126, y0: 104, w: 168, h: 80, gap: 12, rowGap: 10 } as const;
export const LEVEL_EXTRA_BTN = {
  endless: { x: 300, y: 572, w: 160, h: 40 },
  daily: { x: 500, y: 572, w: 160, h: 40 },
} as const;

export function menuItemAt(x: number, y: number): number {
  for (let i = 0; i < 6; i++) {
    const iy = MENU_ITEM.y0 + i * (MENU_ITEM.h + MENU_ITEM.gap);
    if (x >= MENU_ITEM.x && x < MENU_ITEM.x + MENU_ITEM.w && y >= iy && y < iy + MENU_ITEM.h) return i;
  }
  return -1;
}

export function levelCardAt(x: number, y: number): number {
  for (let i = 0; i < 20; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = LEVEL_CARD.x0 + col * (LEVEL_CARD.w + LEVEL_CARD.gap);
    const cy = LEVEL_CARD.y0 + row * (LEVEL_CARD.h + LEVEL_CARD.rowGap);
    if (x >= cx && x < cx + LEVEL_CARD.w && y >= cy && y < cy + LEVEL_CARD.h) return i;
  }
  return -1;
}

/** 点击坐标落在第几张角色卡（-1 = 未命中） */
export function roleIndexAt(x: number, y: number): number {
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = ROLE_CARD.x0 + col * (ROLE_CARD.w + ROLE_CARD.gap);
    const cy = ROLE_CARD.y0 + row * (ROLE_CARD.h + ROLE_CARD.rowGap);
    if (x >= cx && x <= cx + ROLE_CARD.w && y >= cy && y <= cy + ROLE_CARD.h) return i;
  }
  return -1;
}

/** 应用版本（菜单右下角显示，升级时只改这一处） */
export const APP_VERSION = 'v1.2.0';

/** 移动端虚拟摇杆（左下）与开火按钮（右下） */
export const JOY = { cx: 110, cy: 448, r: 48, knob: 20 } as const;
export const FIRE_BTN = { cx: 612, cy: 456, r: 30 } as const;

export interface ThemePalette {
  field: string;
  brick: string;
  steel: string;
  water: string;
  swamp: string;
  swampDot: string;
  lava: string;
  lavaWave: string;
  bridge: string;
  bush: string;
  rock: string;
  rockLight: string;
  crate: string;
}

export const THEME_PALETTE: Record<ThemeId, ThemePalette> = {
  beach: {
    field: '#f7efd8', brick: INK, steel: INK, water: '#2f6fd0',
    swamp: '#c9d6c0', swampDot: '#5c8a5a', lava: '#e0402f', lavaWave: WHITE,
    bridge: '#d8c9a3', bush: '#3f6b2a', rock: '#5a5a5a', rockLight: '#9a9a9a', crate: '#8b4a2f',
  },
  swamp: {
    field: '#e6efe0', brick: INK, steel: INK, water: '#3d6b52',
    swamp: '#c9d6c0', swampDot: '#5c8a5a', lava: '#e0402f', lavaWave: WHITE,
    bridge: '#b7a77a', bush: '#2f6b3a', rock: '#4f5a4a', rockLight: '#8a9a86', crate: '#7a5230',
  },
  volcano: {
    field: '#efe4e0', brick: INK, steel: INK, water: '#5a3a3a',
    swamp: '#d8c8c0', swampDot: '#8a6a5a', lava: '#e0402f', lavaWave: '#ffe9a8',
    bridge: '#9aa0a6', bush: '#6b4a2a', rock: '#3a3a3a', rockLight: '#7a7a7a', crate: '#8b4a2f',
  },
  desert: {
    field: '#f8ecc9', brick: INK, steel: INK, water: '#5aa0b0',
    swamp: '#e3d3a3', swampDot: '#b09a5a', lava: '#e0402f', lavaWave: WHITE,
    bridge: '#c8b382', bush: '#7a8a4a', rock: '#a08a5a', rockLight: '#d0b98a', crate: '#9a6a3a',
  },
  ruins: {
    field: '#ecece8', brick: INK, steel: INK, water: '#7a8a94',
    swamp: '#c8ccc8', swampDot: '#7a8a7a', lava: '#e0402f', lavaWave: WHITE,
    bridge: '#b0b0a8', bush: '#5a6b4a', rock: '#6b6b6b', rockLight: '#a0a0a0', crate: '#8b4a2f',
  },
};

export const THEME_NAMES: Record<ThemeId, string> = {
  beach: 'NORMANDY BEACH',
  swamp: 'SWAMP',
  volcano: 'VOLCANO',
  desert: 'DESERT VALLEY',
  ruins: 'RUINS TOWN',
};
