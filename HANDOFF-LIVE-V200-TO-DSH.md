# HANDOFF-LIVE-V200-TO-DSH（v2.0.0 上线 · 阻塞交接）

## 一、结论：上线未完成，卡在网络出口（非代码问题）
本环境出口代理 `http://127.0.0.1:55227` 对 `github.com` 的 CONNECT 返回 **502**：
- `git ls-remote origin HEAD` → `CONNECT tunnel failed, response 502`
- `GIT_TERMINAL_PROMPT=0 git push origin HEAD` → 同样 502，退出码 128
- `curl -I https://github.com/1motion-warning/tank-arena` → 502；`api.github.com` → 403 rate limit
- `gh` CLI 未安装；`git credential.helper=manager` 存在但无法在沙箱内核实凭证

因此 **push / Actions / 线上 URL / C 表 10 项线上验证 / 线上截图** 全部无法执行。我已把本地能做的全部做完，未把任何假 URL 写进文档（E 节留待实际上线后执行）。

## 二、A 表上线前检查（本地全过）
| # | 检查 | 结果 |
|---|---|---|
| 1 | git status 干净 / git describe --tags | ✅ 干净、v2.0.0（改动前的 HEAD 即 524ef3b） |
| 2 | package.json version | ✅ 已改为 `"2.0.0"` |
| 3 | vite.config.ts base | ✅ 原已是 `base:'./'`，本单补齐 `build:{outDir:'dist',assetsDir:'assets'}` |
| 4 | 构建与 dist 资源路径 | ✅ typecheck 0 错 / test 20 文件 102/102 / build 通过；`dist/index.html` 为 `src="./assets/index-CsFCzsF-.js"` |
| 5 | 无外链资源 | ✅ dist/index.html 仅 1 个相对 JS，无图片/音频外链 |

## 三、本地已提交（未推送）
- `604ccfc ci(deploy): GitHub Pages workflow + relative base`（3 文件：package.json / vite.config.ts / .github/workflows/deploy.yml）
- deploy.yml 已按清单 B 完整版补齐：`workflow_dispatch`、`cache: npm`、`npm ci`、`typecheck`、`test`、`configure-pages@v5`（原文件缺这些）
- 上一个提交 `524ef3b docs(release): v2.0.0 changelog + tasks + readme`，本地 tag `v2.0.0` 指向它
- G 盘同步完成，3 个部署配置 SHA256 全 MATCH

## 四、C 表 10 项：无法执行（线上不可达）
☐ 01 线上 200 + 主页 6 按钮　☐ 02 Network 仅 HTML+JS 200　☐ 03 Console 0 报错　☐ 04 第 1 关 CLEARED/解锁/MEDAL　☐ 05 刷新后榜单仍在　☐ 06 UPGRADE 冷却变短　☐ 07 COOP 双人　☐ 08 移动端无横向滚动　☐ 09 `?mode=endless` 直达　☐ 10 Ctrl+F5 资源正常
全部改为在本地构建产物上做了等价预检：13 项冒烟 13/13 PASS（见 HANDOFF-V200-TO-DSH.md）、无页面报错、相对资源路径正确。

**两处截图为「本地预览」，不是线上截图**：`shot-live-home.png`（6 按钮、CONTINUE·NO SAVE 灰、标题 v2.0）、`shot-live-mobile.png`（摇杆 + FIRE + 技能槽 + PAUSE，无横向滚动）。上线后需重新抓线上截图。

## 五、请你在能访问 GitHub 的环境续跑（完整命令）
```bash
cd C:/Users/王誉霖/projects/tank-arena
git push origin HEAD && git push --tags      # 604ccfc 触发 Actions；tag v2.0.0 一并推
# Settings → Pages → Build and deployment → Source = GitHub Actions（只需一次）
# 等 Actions 1–2 分钟跑完，打开 https://1motion-warning.github.io/tank-arena/
# 然后按 C 表 10 项逐条复核，抓桌面首页与手机摇杆两张线上截图
```
Actions 失败回滚：Settings → Environments → github-pages → Deployments → 选上次成功部署 → Rollback；或 `git revert <坏提交> && git push`。

## 六、上线成功后再执行 E 节（本单未做，避免写假 URL）
1. README.md 顶部加：`线上试玩: https://1motion-warning.github.io/tank-arena/`
2. docs/CHANGELOG.md v2.0.0 段追加：`上线: 2026-12-19 · <URL>`
3. docs/TASKS.md 末尾加：`v2.0.0 上线 — <URL>`
4. `git add -A && git commit -m "docs(release): add live URL" && git push`

## 七、未解决问题汇总
1. **网络 502 是本单唯一硬阻塞**：需你提供可用代理 / 在有网环境执行 push，或确认是否改用 WorkBuddy 内置发布（会得到不同 URL，不等同于你指定的 GitHub Pages 地址）。
2. 本地 commit `604ccfc` 已生成，工作区干净；线上 URL 与部署时间暂无法记录。
3. GitHub Pages Source 是否为 GitHub Actions 无法从本环境核实，需你在仓库 Settings 确认一次。
4. 线上地址尚未写入 README/CHANGELOG/TASKS（按清单 E 节，等实际上线后写）。

你要是能提供可用网络通道，我立刻续跑 push → Actions → C 表 10 项 → E 节写入 → 线上截图。
