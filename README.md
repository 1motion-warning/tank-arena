# Tank Arena

白纸黑框风格的 2D 坦克大战：保护基地，消灭全部敌人。纯 Canvas 2D，无运行时依赖，支持键盘与触屏。

## 操作

| 动作 | 键盘 | 触屏 |
|---|---|---|
| 移动 | WASD / 方向键 | 左半屏拖拽 |
| 开火 | 空格 | 右半屏按住 |
| 暂停 / 继续 | P | 暂停时点画布 |
| 确认 / 重开 | Enter | 点画布 |
| 静音 | M | — |
| 音量 - / + | [ / ] | — |

## 内容

- 3 关、3 种敌人（普通 / 快速 / 重甲 3 血）、4 个敌人同屏上限
- 砖墙四象限可破坏、钢墙、基地
- 流场寻路 AI（带权 Dijkstra，砖墙被毁自动重算）+ 撞墙开火
- 道具：护盾 8s / 双发 15s / 手雷清屏（15% 掉落，12s 过期）
- 本地最高分存档、程序化音效与 BGM

## 运行

```bash
npm install
npm run dev      # 本地开发
npm run build    # 产物在 dist/
npm test         # 34 个用例
```

## 技术栈

TypeScript（strict）· Vite · Canvas 2D · Vitest

## 文档

- `docs/SPEC.md` 玩法与数值
- `docs/ARCH.md` 架构与模块边界
- `docs/ART.md` 视觉规范
- `docs/TASKS.md` 任务看板

## License

MIT（代码）。美术全部为 Canvas 程序化绘制，无外部素材。
