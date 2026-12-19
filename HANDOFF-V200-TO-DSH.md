# HANDOFF-V200-TO-DSH（v2.0.0 发布打包 · 验收交接）

## 一、文件清单
1. 新建 `docs/CHANGELOG.md`（dsh 出文原样保存，v2.0.0 九节变更）
2. 重写 `README.md`（简介 / 运行 / 单人+双人按键表 / 移动端 / 功能 / 目录结构 / 已知限制）
3. 更新 `docs/TASKS.md`：46 个任务行状态统一「完成」（原 27 处待复核/待开工收口）+ 末尾 v2.0.0 发布行
4. 重建 `试玩版-坦克大战.html` 并复制为 `单文件试玩版-坦克大战.html`（70,315 B）
5. 新建 `tank-arena-v2.0.0.zip`（61,612 B，8 条目）
6. 新建 `tests/manual-v200.mjs`（13 项冒烟脚本）

## 二、3 行摘要
① 三份发布文档落地：CHANGELOG 九节完整、README 补齐双人/移动端/已知限制、TASKS 全部标完成并加发布行；② 三条验证全绿（20 文件 102/102），单文件试玩版重建，zip 含 dist/ + 单文件 + README + docs 四篇；③ 13 项冒烟 13/13 PASS，zip SHA256=F0238D615F5A91A67AA93171B80C867F75001C5D15EAEC8F1A3157B41A924878。

## 三、三条输出
- typecheck：0 错
- test：20 文件 102/102 全绿（vitest 3.2.7，1.21s）
- build：通过，34 modules，dist/assets/index-CsFCzsF-.js 69.66 kB / gzip 23.19 kB

## 四、13 项冒烟勾选
☑ 01 npm test 20 文件 102/102
☑ 02 主页 6 按钮，CONTINUE 灰（`continue-/solo+/upgrade+/coop+/board+/about+`）
☑ 03 SOLO 选关：仅 STAGE 01 可用，02–06 挂锁；ENDLESS/DAILY 按钮在
☑ 04 第 1 关通关：levelClear→playing，CLEARED、STAGE 02 解锁、MEDAL raw=10 入账
☑ 05 第 6 关通关：won=true、gameOver、YOU WIN 结算
☑ 06 ENDLESS / DAILY 从选关页进入可开局
☑ 07 6 角色 R 技能：gale 4.0 / bastion 11.0 / eye 9.0 / zeus 11.0 / sapper 5.9 / froze 14.0 s，冷却环+技能槽无报错
☑ 08 地形六项：草丛远处隐身无小眼睛、2 格内小眼睛、沼泽 ×0.6、岩浆 20 伤/1s CD、木箱两发 30 破碎、断桥阻挡
☑ 09 5 套主题 × 6 关：beach/swamp/desert/ruins/volcano/volcano，stage 行显示主题名
☑ 10 UPGRADE：5000 MEDAL 花 360 升到 Lv2，冷却 4.0→2.6 s
☑ 11 LEADERBOARD：今日榜/最高榜各 5 行，saveMeta→loadMeta 刷新后仍在
☑ 12 COOP：双人开局、P2 重生不扣命（3→3）带护盾、Shift 技能 cd2=13.98 而 cd1=0
☑ 13 移动端 coarse：摇杆 + FIRE + 技能槽可点，touch-action:none，无报错

## 五、zip 信息
- 文件：`tank-arena-v2.0.0.zip`
- 大小：61,612 字节
- SHA256：`F0238D615F5A91A67AA93171B80C867F75001C5D15EAEC8F1A3157B41A924878`
- 条目（8）：`dist/index.html`、`dist/assets/index-CsFCzsF-.js`、`README.md`、`docs/CHANGELOG.md`、`docs/TASKS.md`、`docs/DESIGN-v2.md`、`docs/ART.md`、`单文件试玩版-坦克大战.html`

## 六、未解决问题 / 需定夺
1. **git push --tags 未执行**：远端 `origin` 已配置（github.com/1motion-warning/tank-arena.git），但按本项目「线上只在明确说更新线上时发布」约定未推送。tag `v2.0.0` 已在本地建好，是否 push 请明确指令。
2. **线上未发布**：按约定等你明确说「更新线上」才发布上线检查清单与部署。
3. TASKS.md 无 T-039 条目（实际止于 T-038b / T-037），发布行已注明；你要求的「T-001~T-039 全部完成」按现有 46 行全部收口。
4. `package.json` version 仍为 1.0.0（清单未要求改 version），如需同步到 2.0.0 请给指令。
5. 已知限制已写入 README（双人仅同屏、敌人主瞄 P1、ABOUT 占位、playerLevel 遗留、best 双写），本单未改产品代码。
6. zip 内中文文件名在 Git Bash 的 unzip 显示为乱码，但 Python zipfile 校验为正确 Unicode `单文件试玩版-坦克大战.html`，Windows 资源管理器正常。

v2.0.0 本地发布包齐备，等你定夺 push / 上线。
