import { readdir, readFile, access, mkdir, writeFile } from 'node:fs/promises';

const idPattern = /^(0[1-9]|[1-9]\d+)$/;
const versionPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const list = async path => readdir(new URL(path, import.meta.url)).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});

const catalog = {};
for (const reel of await list('../reels/')) {
  if (!idPattern.test(reel) || (await readJson('../reels/' + reel + '/reel.json')).published !== true) continue;
  const versions = ['original'];
  for (const version of await list('../challenges/' + reel)) {
    if (version === 'original' || !versionPattern.test(version)) continue;
    const folder = '../challenges/' + reel + '/' + version + '/';
    const files = await Promise.allSettled(
      ['entry.json','experience.html','prompt.txt'].map(name => access(new URL(folder + name, import.meta.url))),
    );
    if (files.every(file => file.status === 'fulfilled')) versions.push(version);
  }
  if (versions.length > 1) catalog[reel] = versions;
}

const output = new URL('../worker/.generated/', import.meta.url);
await mkdir(output, {recursive:true});
await writeFile(new URL('catalog.js', output), 'export default ' + JSON.stringify(catalog) + ';\n');
