# HANDOFF-V201-TO-DSH（v2.0.1 交接）

## 一、v2.0.1 代码
- 清单已原样落地：`rules.ts`（SKILL_LV_MAX=8、7 档花费）、`theme.ts`（+ROLE_ACCENT）、`renderer.ts`（import + drawUpgrade 8 格 + drawTank 六角色造型）、`economy.test.ts`（8 级用例）、`CHANGELOG.md`（v2.0.1 段）、`TASKS.md`（完成行）；未改其他产品代码与测试断言。
- 三条验证：typecheck 0 错 / test 20 文件 102/102 / build 通过（73.03 kB gzip 24.27）。手测 7 张截图 + 1 张回归截图，均无报错。

## 二、drawTank diff（按你要求贴回，未自行删改）
现有版本有、你给的新版缺失的视觉元素，已保留在替换后的实现里：
1. 血条：现有「血不满才画」、车体下方 24×3、无白底墨框；新版「活着就画」、上方 32×4 带框。保留现有。
2. 护盾环：现有虚线 `setLineDash([3,3])`、半径 `half + STYLE.nameGap`、墨黑；新版实线蓝色、半径 `half+5`。保留现有。
3. 名字：现有左右收边 clamp + 顶部放不下改画下方；新版无。保留现有。另新版 `ctx.font = STYLE.nameFont` 赋的是数字 9（非法 CSS font），保留现有 `600 ${STYLE.nameFont}px ${FONT}`。
4. 敌人车身圆角：现有 `STYLE.bodyRadius`(5)，新版写死 4。保留 5，敌人造型完全不变。
5. 受击闪白 / LV 文本：现有 drawTank 中没有，无需保留。

## 三、ART-ROLES 文档任务
- `docs/ART-ROLES.md` 已新建（引用包装里的「代码块」标记已还原为 markdown 围栏，不是文档正文）；`docs/ART.md` 末尾已加「玩家六角色造型见 docs/ART-ROLES.md」。
- 单独提交 `0c8477b docs(art): add ART-ROLES reference sheet for 6 player roles`；npm test 仍 102/102。

## 四、待定
- 线上未更新，push 仍受出口代理 502 阻塞。
- package.json version 仍 2.0.0、zip 未重打（清单未要求）。
- 参考图未到，收到后按 ART-ROLES 逐项核对 T-012 收口。
