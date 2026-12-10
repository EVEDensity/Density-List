import { readFile } from 'node:fs/promises';

const begin = '// BEGIN SHARED STORM WEBGL 2';
const end = '// END SHARED STORM WEBGL 2';
const source = (await readFile(new URL('../src/scene/stormWebGL2.js', import.meta.url), 'utf8'))
  .replaceAll('\r\n', '\n')
  .trim();
const variants = ['auraunii-v1', 'qwjcool-v1'];
const problems = [];

for (const variant of variants) {
  const html = (await readFile(new URL(`../challenges/02/${variant}/experience.html`, import.meta.url), 'utf8'))
    .replaceAll('\r\n', '\n');
  const start = html.indexOf(begin);
  const finish = html.indexOf(end);
  if (start === -1 || finish < start) {
    problems.push(`${variant} 缺少共享 WebGL 2 标记`);
    continue;
  }
  const inner = html.slice(start + begin.length, finish).trim();
  if (inner !== source) problems.push(`${variant} 的画面和 src/scene/stormWebGL2.js 不一致，请运行 node scripts/sync-storm-webgl2.js`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

console.log(`${variants.length} 份投稿画面与源文件一致。`);
