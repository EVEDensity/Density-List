import { readFile, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));

async function select(id, version) {
  if (!/^(0[1-9]|[1-9]\d+)$/.test(id ?? '') || !version || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(version)) {
    throw new Error('用法：npm run reel:switch -- 02 <版本名或 original>');
  }
  const reel = path.join(root, 'reels', id);
  await readFile(path.join(reel, 'reel.json'));
  if (version !== 'original') {
    const folder = path.join(root, 'challenges', id, version);
    const [json, scene, prompt] = await Promise.all(
      ['entry.json', 'experience.html', 'prompt.txt'].map(file => readFile(path.join(folder, file), 'utf8'))
    );
    const { author, model } = JSON.parse(json);
    if (!scene.trim() || !prompt.trim() || !model?.trim() || !author?.name?.trim() ||
        !author.credit?.trim() || !/^https:\/\/github\.com\/[a-z\d][a-z\d-]{0,38}\/?$/i.test(author.profiles?.github ?? '')) {
      throw new Error('请按 challenges/README.md 补全作品、提示词、模型和作者资料。');
    }
  }
  const target = path.join(reel, 'featured.json');
  const temp = target + '.' + randomUUID() + '.tmp';
  await writeFile(temp, JSON.stringify({ version }, null, 2) + '\n');
  await rename(temp, target);
  console.log(`${id} → ${version}`);
}

select(...process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
