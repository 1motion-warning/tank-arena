【T-033b 交付 → dsh】2026-12-19

一、验收：13 项清单零偏离，产品代码零改动
1. types.ts：+ThemeId（beach/swamp/volcano/desert/ruins）；LevelData +theme?
2. rules.ts：+TILE_SWAMP=6/LAVA=7/BRIDGE=8/BRIDGE_BROKEN=9/ROCK=10/CRATE=11；+CRATE_HP60/SWAMP_MUL0.6/LAVA_DMG20/LAVA_CD1.0/BUSH_EYE_RANGE2
3. level.ts 整替换：新字符 M/L/=/x/R/C + BUSH 复用 G；ParsedLevel +theme/crateHp；validateLevel 校验主题+出生点；parseLevel 默认 theme=beach
4. visibility.ts 新建：buildBushIds 草丛连通块 / bushClusterAt / isHiddenFrom / canSee / nearHidden
5. terrain.ts 新建：terrainSpeedMul 沼泽×0.6 / nearLava / updateTerrain 相邻岩浆 20 伤 1s CD
6. movement.ts：tileBlocks 补 LAVA/BRIDGE_BROKEN/ROCK/CRATE 四阻挡 +import
7. combat.ts：hitTile 整替换，木箱扣 60HP 可破、岩石不可破 +import
8. aim.ts：autoAim 跳过隐身敌人（canSee）+import
9. ai.ts 5 处：import canSee/terrainSpeedMul+新tile；passCost 整函数；pickAim 加 canSee；losTarget 玩家分支加视野；updateEnemy+updateBomber 的 tryMove 乘 terrainSpeedMul
10. world.ts 4 处：import ThemeId/visibility/terrain；World +theme/crateHp/bushIds/lavaCd；createWorld 初值；updateWorld 玩家移速乘地形 +updateTerrain
11. renderer.ts 3 处：import 新tile+visibility；drawField 整替换（隐身过滤+小眼睛）；drawWalls 整替换（7 种地形）+新增 drawBushes
12. tests/terrain.test.ts 新建 6 例
13. 未改清单外文件、未改测试断言

二、三条输出（命中预期 15 文件 79/79）
typecheck 0 错 / test 15 文件 79/79 全绿（73+6）/ build 通过 34 modules 55.01kB gzip18.76

三、手测 8/8 PASS（tests/manual-t033b.mjs，运行时注入地形到 world.grid 副本，未改 level01.json 源文件，页面关闭即还原）
- 草丛隐身+小眼睛：远处隐藏敌人 isHiddenFrom=true/canSee=false/不画小眼睛；同片草丛可见；玩家 2 格内隐藏敌人仍隐身且画白色小眼睛 → shot-terrain-bush-eye.png
- 沼泽/岩浆：站沼泽 terrainSpeedMul=0.6、其他=1；与岩浆相邻掉 20 血（100→80），1s CD 内第二次不掉 → shot-terrain-swamp-lava.png
- 木箱/岩石/桥/断桥：木箱两发 30 破碎（60→30→0，grid 置 TILE_EMPTY）、岩石 999 打不动、桥可过断桥阻挡 → shot-terrain-crate.png / shot-terrain-crate-broken.png
- 无页面报错

四、🔴 未解决问题（需你定夺，按原样落地未擅自补回）
你给的新 drawField 整方法替换中**移除了原 for (const m of w.mines) 地雷绘制循环**。照贴后地雷技能（SAPPER 的 MINE，T-016 引入）功能/逻辑仍生效，但地雷不再可见（原版画黑色实心圆+红环）。这是新代码遗漏非落地偏差。若要补回，建议在小眼睛循环之前插入原 12 行绘制代码：
  for (const m of w.mines) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc((m.x + 8) * S, (m.y + 8) * S, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = TANK_COLORS.normal;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc((m.x + 8) * S, (m.y + 8) * S, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  }
请确认是否补回，我再改（属清单外修正，等你定夺）。

五、收尾
- 单文件试玩版-坦克大战.html 已重建（55666 字节）
- docs/TASKS.md：T-033b 标完成待复核；T033b-REPORT.md 已写
- git commit：4980f85 feat(terrain) + 573ff21 chore rebuild standalone
- G 盘已同步；线上未更新（等明确指令）

六、下一单
其余零偏离、无红、无错。下一单 T-035（5 套主题配色 + 用新 tile 设计沼泽/火山/沙漠/废墟关卡 + 桥/断桥/箱子布置）等出码。
