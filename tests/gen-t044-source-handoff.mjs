/**
 * 生成 T-044 出码前置「4 段现有代码原文」回贴文档。
 * 直接从源文件按行号抽取，零手抄；生成后逐段校验与源文件逐字一致。
 */
import { readFileSync, writeFileSync } from 'node:fs';

const root = 'C:/Users/王誉霖/projects/tank-arena';
const read = (f) => readFileSync(`${root}/${f}`, 'utf8').replace(/\r\n/g, '\n');
const seg = (f, a, b) => read(f).split('\n').slice(a - 1, b).join('\n');

const ai = read('src/game/systems/ai.ts').trimEnd();
const loadLevel = seg('src/game/game.ts', 309, 356);
const isLevelClear = seg('src/game/game.ts', 460, 462);
const drawPanel = seg('src/render/renderer.ts', 1086, 1125);
const drawTank = seg('src/render/renderer.ts', 838, 867);

const out = [];
out.push('# T-044 出码前置：4 段现有代码原文（只贴不改）→ dsh');
out.push('');
out.push('> 按 dsh 指令回贴，未作任何改动。行号基于当前 main（commit c4c8592）。');
out.push('');
out.push('## 1. `src/game/systems/ai.ts` 全文');
out.push('');
out.push('```ts');
out.push(ai);
out.push('```');
out.push('');
out.push('## 2. `src/game/game.ts` — `loadLevel()`（L309–356）');
out.push('');
out.push('```ts');
out.push(loadLevel);
out.push('```');
out.push('');
out.push('## 3. `src/game/game.ts` — `isLevelClear()`（L460–462）');
out.push('');
out.push('```ts');
out.push(isLevelClear);
out.push('```');
out.push('');
out.push('## 4. `src/render/renderer.ts` — `drawPanel` 前 40 行（L1086–1125）');
out.push('');
out.push('```ts');
out.push(drawPanel);
out.push('```');
out.push('');
out.push('## 5. `src/render/renderer.ts` — `drawTank` 开头 30 行（L838–867）');
out.push('');
out.push('```ts');
out.push(drawTank);
out.push('```');
out.push('');

const doc = out.join('\n');
const path = `${root}/HANDOFF-T044-SOURCE-4SEG-TO-DSH.md`;
writeFileSync(path, doc, 'utf-8');

// 逐段校验：文档内每段 === 源文件对应行
const checks = [
  ['ai.ts 全文', ai, doc.includes(ai)],
  ['loadLevel', loadLevel, doc.includes(loadLevel)],
  ['isLevelClear', isLevelClear, doc.includes(isLevelClear)],
  ['drawPanel 40 行', drawPanel, doc.includes(drawPanel)],
  ['drawTank 30 行', drawTank, doc.includes(drawTank)],
];
for (const [name, , ok] of checks) console.log(`${name}: ${ok ? 'MATCH' : 'MISMATCH'}`);
console.log(`docChars=${doc.length}`);
console.log(`path=${path}`);
