# ART — 视觉规范 v1（白纸 + 黑描边 + 扁平色）

版本 v1.0 · 2026-12-18 · 与 src/render/theme.ts 同步维护

## 1. 色板
PAPER #fbfbf8 / WHITE #ffffff / INK #111111 / INK_SOFT #555555
PLAYER #3f9a58 / NORMAL #e0402f / FAST #2f6fd0 / HEAVY #8a4fd0

## 2. 字体
FONT = ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace
标题 700 / 正文 500–600 / 坦克名字 600 9px

## 3. 版式（640×560，逻辑坐标）
- 顶部 y=28：TANK ARENA（700 22px）| SEASON 01 SMALL MAP STAGE XX（600 10px）| 计时（700 16px）
- 战场 x=24 y=48 416×416（逻辑 208×208 ×2），黑色 3px 外框
- 面板 x=464 y=48 152×416：TANKS 列表 / 分隔线 / TIME / ENEMY LEFT
- 计分板 y=490：PLAYER SCORE + NORMAL / FAST / HEAVY KILLS；右侧 LIVES xN / STAGE n/3

## 4. 元素
砖=黑块按 4 象限缺角；钢=黑块+白内框 2px；水=蓝波浪 2px；草=绿点；
基地=黑框 2px+黑点；坦克=圆角方 26×26+白圆炮塔 r4.5+同色炮管+头顶名 9px；
子弹/粒子=黑点 r2.2 / r1.7；护盾=黑虚线圆；遮罩=rgba(251,251,248,0.88)

## 5. 禁止
渐变 / 阴影 / 发光 / 写实贴图 / 第三方品牌名

## 6. 变更规则
改色板或字号，必须同时改 src/render/theme.ts 与本文件，并在任务卡里注明。

## 7. 风格参数
数值集中在 src/render/theme.ts 的 STYLE 对象（outline / tankHalf / bodyRadius / barrelLen / barrelWidth / turretRadius / nameFont / nameGap / fieldBorder / panelBorder / overlayAlpha）。改风格先改 STYLE，再同步本文件。

## 8. 菜单 / 结算卡片（v1.2）
- 菜单：顶栏小字 + 分隔线(200..440, y58) + 标题 700 52px(y160) + 副标(y202) + 开始框(200,240,240×40,2px)
  + 左列 CONTROLS(150..306, y312 起 5 行, 行距 20) + 右列 SKILLS(360..516, y312 起 4 行, 行距 20)
  + BEST(y486) + 版本号(y526, src/render/theme.ts 的 APP_VERSION)
- 结算卡片：居中 420×320 @(110,118)，2px 黑边；标题 700 28px；分隔线(y+84, y+262)；
  5 行数据（STAGE/SCORE/KILLS(六类 N/F/H/T/S/B)/TIME/BEST，行距 30）；底部分隔线 + 提示行(y+292)
- 触屏(coarse pointer)提示用 TAP TO …，桌面用 PRESS …；endless 时 STAGE 行显示 WAVE n
- 注：本节坐标为 drawMenu / drawOverlay 内硬编码，参考图到来临时按 STYLE 数字微调（T-012）。
- 玩家六角色造型见 docs/ART-ROLES.md
