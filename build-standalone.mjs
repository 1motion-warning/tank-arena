import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const dist = resolve(root, 'dist');
const htmlPath = resolve(dist, 'index.html');

let html = readFileSync(htmlPath, 'utf-8');

const jsFiles = readdirSync(resolve(dist, 'assets')).filter((f) => f.endsWith('.js'));
if (jsFiles.length !== 1) {
  console.error(`期望 dist/assets 下恰好 1 个 js 文件，实际 ${jsFiles.length} 个。请先运行 npm run build。`);
  process.exit(1);
}
const js = readFileSync(resolve(dist, 'assets', jsFiles[0]), 'utf-8');

const scriptTagRe = /<script\s+type="module"[^>]*src="[^"]*"[^>]*>\s*<\/script>/;
if (!scriptTagRe.test(html)) {
  console.error('未找到外链 module script 标签，请检查 dist/index.html。');
  process.exit(1);
}
html = html.replace(scriptTagRe, `<script type="module">\n${js}\n</script>`);

const outFile = resolve(root, '试玩版-坦克大战.html');
writeFileSync(outFile, html, 'utf-8');
console.log(`已生成双击即玩单文件: ${outFile}`);
