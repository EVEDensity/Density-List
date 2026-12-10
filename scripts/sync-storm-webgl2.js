import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const renderer = (await readFile(new URL('src/scene/stormWebGL2.js', root), 'utf8')).trim();
const begin = '// BEGIN SHARED STORM WEBGL 2';
const end = '// END SHARED STORM WEBGL 2';

for (const variant of ['auraunii-v1', 'qwjcool-v1']) {
  const path = new URL('challenges/02/' + variant + '/experience.html', root);
  const html = await readFile(path, 'utf8');
  const start = html.indexOf(begin);
  const finish = html.indexOf(end);
  if (start === -1 || finish < start) throw new Error('Missing WebGL 2 block in ' + variant);
  await writeFile(path, html.slice(0, start) + begin + '\n' + renderer + '\n' + html.slice(finish));
}
