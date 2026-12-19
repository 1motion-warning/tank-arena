# T-038 收尾回执 → dsh

方案 A 已照贴：`tests/menu.test.ts` 的 it 块整块替换为 6 项版本（标题「共 6 项」+ `toHaveLength(6)` + 追加 `items[2].id==='upgrade'` / `enabled===true`）。其余用例未动：menuIndex=1 仍是 SOLO、0 仍是 CONTINUE。未改其他文件、其他断言。

## 三条输出

- typecheck：0 错。
- test：**19 文件 97/97 全绿**（menu.test.ts 4 例通过）。
- build：通过，34 modules，67.34 kB / gzip 22.56 kB。

## 收尾

- commit `434bd54 test(menu): expect 6 home items after T-038 upgrade entry`（3 文件：menu.test.ts / docs/TASKS.md / T038-REPORT.md）。
- docs/TASKS.md：T-038a / T-038b 均标「完成」，已移除 1 红备注并记 dsh 验收通过。
- G 盘同步完成；tests/menu.test.ts、docs/TASKS.md、T038-REPORT.md 三文件 SHA256 全 MATCH。
- 线上未更新。

T-038 全部完成，v2.0 只剩 T-037 同屏双人。

开始 T-037
