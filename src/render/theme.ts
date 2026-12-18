/** 视觉主题：白纸 + 黑描边 + 扁平色（参考海报式计分板） */
export const INK = '#111111';
export const INK_SOFT = '#555555';
export const PAPER = '#fbfbf8';
export const WHITE = '#ffffff';

export const TANK_COLORS = {
  player: '#3f9a58',
  normal: '#e0402f',
  fast: '#2f6fd0',
  heavy: '#8a4fd0',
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
