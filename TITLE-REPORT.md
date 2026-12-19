# 首页标题变更报告（tank-arena）

## 改动
- `src/render/renderer.ts`：主页三处「坦克大战」统一替换为小写 `tank-arena`
  - 顶部版本行：`tank-arena · v2.0`
  - 大标题：`tank-arena`
  - 副标题：`2D tank-arena · Canvas 版`
- 其余菜单文案、角色/技能中文映射、其他界面、测试断言均未改动。

## 验证
- typecheck：0 错
- test：20 文件 102/102 全绿
- build：通过，34 modules，70.03 kB / gzip 23.56 kB
- 手测截图：`shot-live-home.png`（桌面首页）、`shot-live-mobile.png`（手机摇杆），见文件卡片
- 13 项发布冒烟：13/13 PASS（`tests/manual-v200.mjs`）

## 交付物
- 单文件试玩版重建：`单文件试玩版-坦克大战.html`
- 发布包重建：`tank-arena-v2.0.0.zip`，62,332 B，SHA256 `EDFD4B3F200BC63DFDDD53F53E1CA2D4D88D1F464310F2660384550551A4338A`

## 未解决
- 线上未更新（沿用既有约定：只在明确指令下发布）
- GitHub Pages push 仍受出口代理 502 阻塞，详见 `HANDOFF-LIVE-V200-TO-DSH.md`
