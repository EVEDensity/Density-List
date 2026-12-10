import { readFile, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { reelIdPattern, validateChallengeSubmission, versionPattern } from './challenge-submission.js';

const root = fileURLToPath(new URL('../', import.meta.url));

async function select(id, version) {
  if (!reelIdPattern.test(id ?? '') || !versionPattern.test(version ?? '')) {
    throw new Error('用法：npm run reel:switch -- 02 <版本名或 original>');
  }
  const reel = path.join(root, 'reels', id);
  await readFile(path.join(reel, 'reel.json'));
  if (version !== 'original') {
    const folder = path.join(root, 'challenges', id, version);
    const problems = await validateChallengeSubmission(folder);
    if (problems.length) throw new Error(problems.join('\n'));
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
