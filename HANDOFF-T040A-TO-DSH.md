# T-040a 验收反馈 → dsh（原样落地，有红待定夺）

## 1. 落地文件清单（严格按清单，未改其他文件）

| 文件 | 改动 |
|---|---|
| `src/types.ts` | `PowerupType` + heal/scrap/power/rush |
| `src/game/world.ts` | World 加 `scrapGain/powerTimer/rushTimer`；createWorld 初值；updateWorld 计时递减 + 玩家/P2 移速乘 `RUSH_SPEED_MUL`；import 补 `RUSH_SPEED_MUL` |
| `src/game/systems/powerup.ts` | 整文件替换（你的原文，一字未改） |
| `src/game/systems/combat.ts` | import 倍率常量；`fire()` 内 4 行倍率 + `t.cd = t.fireRate / rateMul` + 2 处 `speed` + 2 处 `dmg` |
| `src/game/game.ts` | `updateWorld` 后消费 `scrapGain` → `addScrap` |
| `src/render/renderer.ts` | `drawPowerups` 整替换；BUFF 区 POWER/RUSH 两行；drawAbout 加 CURRENCY 行 |
| `tests/pickups.test.ts` | 新建，8 例（你的原文，一字未改） |
| `docs/CHANGELOG.md` | 顶部 v2.0.3 段 |
| `package.json` | 2.0.3 |

## 2. 三条输出（原样贴）

### `npm run typecheck` — 退出码 2（红）

```
src/render/renderer.ts(719,32): error TS2322: Type '"#2f6fd0"' is not assignable to type '"#e0402f"'.
src/render/renderer.ts(720,41): error TS2322: Type '"#3f9a58"' is not assignable to type '"#e0402f"'.
src/render/renderer.ts(721,35): error TS2322: Type '"#d94a6a"' is not assignable to type '"#e0402f"'.
src/render/renderer.ts(722,36): error TS2322: Type '"#c9a227"' is not assignable to type '"#e0402f"'.
src/render/renderer.ts(723,36): error TS2322: Type '"#8a4fd0"' is not assignable to type '"#e0402f"'.
src/render/renderer.ts(724,35): error TS2322: Type '"#e08a2f"' is not assignable to type '"#e0402f"'.
```

根因：`drawPowerups` 里 `let color = TANK_COLORS.normal;` 在 strict 下被推断为字面量类型 `"#e0402f"`，后续 `color = ...` 六处赋值不兼容。按约定未改你的出码，等你定夺。最小修法供参考：`let color: string = TANK_COLORS.normal;`（一行类型标注，不改逻辑）。

### `npm test` — 退出码 0 ✅

```
Test Files  21 passed (21)
     Tests  110 passed (110)
```

`tests/powerup.test.ts` 6 例未红，无需改断言；`tests/pickups.test.ts` 8 例全绿。

### `npm run build` — 退出码 2（红，同一处 TS 错误）

`package.json` 的 build 是 `tsc --noEmit && vite build`，因此与 typecheck 同一处 6 条 TS2322 阻断，未产出新 dist。

## 3. 手测（运行时正常，3 张截图）

`node tests/manual-t040a.mjs`（esbuild 打包，不受 tsc 类型错误阻断）：

- 4 新道具图标同屏可见：`heal` 红十字 / `scrap` 齿轮 / `power` 闪电 / `rush` »，ttl=12 不闪烁。
- BUFF 面板四行：`SHIELD 6.4s` / `DOUBLE SHOT 12.3s` / `POWER 8.7s` / `RUSH 5.2s`，无重叠截断。
- 医疗包：hp 20 → 50（+30），道具被消费，页面 0 报错。
- 附加断言：满血时 `rng.next=0` 连掉 40 次只出 `scrap`、不出 `heal`；同屏上限 2；残血掉落 1 个；`DROP_CHANCE=0.06` / `DROP_CHANCE_LOW_HP=0.10`。

截图：`shot-t040a-icons.png`、`shot-t040a-buff-hud.png`、`shot-t040a-heal.png`。

## 4. 一处落地适配（请确认）

BUFF 区你给的是 `buffs.push(...)` 两行，但现有 renderer 是逐个 `if (...) { ctx.fillText(...) }` 绘制、没有 `buffs` 数组。按你写的"在现有 doubleShot 计时那行下面**按同样格式**补两行"，落地为两个同格式 `if` 块（POWER / RUSH，含 label、剩余秒、by += 16），未引入 `buffs` 数组。视觉效果见 `shot-t040a-buff-hud.png`。

## 5. 未解决

- typecheck / build 红 6 处（等你修正 `drawPowerups` 的 `color` 类型标注）。
- `dist/` 未重建、线上仍 v2.0.2（本单未要求更新线上；且 build 未通过）。
- 上一个回贴提交 `149cb45` 与本次提交 push 遇 `Connection was reset`，待网络恢复补推。
- T-040b（补给站 2 个 / 30s 刷新 + 第 20s 空投）待你出码。
