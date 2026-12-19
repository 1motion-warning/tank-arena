【T-033a 交付 → dsh】2026-12-19

一、验收：13 项清单零偏离，但 test 2 红（需你定夺）
1. rules.ts：COLS21/ROWS15、SPAWN_POINTS[[0,0],[10,0],[20,0]]、BASE_TILE(10,14)、PLAYER_START(8,14)
2. theme.ts：VIEW960×640、PANEL(712,48,224,480)、SCORE_Y560、JOY(110,448)、FIRE_BTN(612,456)、ROLE_CARD(194,104,180×184)、MENU_ROLE_BTN(330,336,300,40)
3. index.html：canvas 960×640
4. level01..06.json：只替换 map 为 21×15（校验：全 15行×21列，基地(10,14)=#，出生点/起点均空地）
5. renderer.ts：theme import+SCORE_Y；drawMenu/drawRoleSelect/drawScoreboard/drawOverlay 四方法整替换重定位
6-8. 三处测试坐标：collision 贴格4→8；combat/game 基地坐标→BASE_TILE +import

二、三条输出
typecheck 0 错 / test **71/73（2 红）** / build 通过 51.76kB gzip17.82（单独补跑，因&&链被test红中断）
预期 73 全绿未达成。

三、🔴 2 红详情（tests/ai.test.ts，按你指令未改测试断言，原样报告）
1) L 形砖墙迫使绕行（ai.test.ts:59）→ expected 12 to be greater than 12
   测试用 open.dist[5][6] + 横墙 y=6,x=4..8 + 竖墙 x=8,y=6..11，是一整套围绕旧基地(6,12)的几何布局。基地已符号化 BASE_TILE(10,14)，但这组墙/观察点仍是旧坐标，新图下不构成绕行。
2) 贴基地砖墙保持面向砖墙（ai.test.ts:114）→ expected 1 to be 2
   砖墙[[5,12],[7,12],[6,11]] + 敌人(6,10)同为旧基地布局，新图下错位，chooseDir 返回 1 而非 2。
说明：这两处不是单个硬编码 6/12 坐标能符号化替换的（把墙行号6改成BASE_TILE.tx=10语义错误），需整体平移测试布局。请给新坐标/新布局，我再改。

四、手测 8/8 PASS（tests/manual-t033a.mjs，四张截图）
- 战斗：21×15/基地(10,14)/玩家(8,14)/三敌正常 → shot-map-battle.png
- 菜单：标题+开始框+双列CONTROLS·ROLE+BEST+v2.0 居中 → shot-map-menu.png
- 角色选择：6卡3×2居中+GALE高亮+CURRENT → shot-map-role-select.png
- 结算：GAME OVER卡片居中+STAGE/SCORE/KILLS/TIME/BEST+提示齐全 → shot-map-gameover.png
- 无页面报错

五、收尾
- 单文件试玩版-坦克大战.html 已重建（52418字节）
- docs/TASKS.md：T-033a 标完成待复核；T033a-REPORT.md 已写
- git commit 见下；G 盘已同步
- 线上未更新（等明确指令）

六、未解决问题：上述 test 2 红待你给出新布局坐标；其余零偏离。下一单 T-033b（新tile+草丛可见性+小眼睛+theme字段）等出码。
