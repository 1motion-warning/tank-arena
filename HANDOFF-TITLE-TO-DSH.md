# HANDOFF-TITLE-TO-DSH（首页标题替换）

按用户要求，仅改主页标题文案，不涉及玩法/存档/逻辑。

## 改动
- `src/render/renderer.ts`：主页三处「坦克大战」统一替换为小写 `tank-arena`：顶部版本行、大标题、副标题。
- 菜单 6 项中文、角色/技能中文映射、其他界面与测试断言均未改。

## 验证
- typecheck 0 错；test 20 文件 102/102 全绿；build 通过（70.03 kB / gzip 23.56 kB）。
- 桌面与手机预览截图正常，标题无溢出/乱码；13 项发布冒烟 13/13 PASS。

## 交付物
- `单文件试玩版-坦克大战.html` 与 `tank-arena-v2.0.0.zip` 已重建，zip SHA256 `EDFD4B3F200BC63DFDDD53F53E1CA2D4D88D1F464310F2660384550551A4338A`。

## 待定
- 线上未更新；GitHub Pages push 仍受出口代理 502 阻塞，待可用网络通道。
