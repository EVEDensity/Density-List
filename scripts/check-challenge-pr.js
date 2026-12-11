import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isAllowedReelFile, reelIdPattern, submissionFiles, validateChallengeSubmission, validatePublishedReel, versionPattern } from './challenge-submission.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

async function check(base) {
  if (!base) throw new Error('用法：npm run challenge:check -- <基准提交或分支>');
  const baseCommit = git('rev-parse', '--verify', '--end-of-options', `${base}^{commit}`).trim();
  const changes = git('diff', '--name-status', '--no-renames', '-z', baseCommit, 'HEAD', '--', 'challenges/').split('\0');
  const folders = new Map();
  const problems = [];

  for (let i = 0; i + 1 < changes.length; i += 2) {
    const [status, file] = changes.slice(i, i + 2);
    if (file === 'challenges/README.md') continue;
    const [, reel, version, name, ...extra] = file.split('/');
    const validPath = reelIdPattern.test(reel ?? '') && versionPattern.test(version ?? '') &&
      version !== 'original' && extra.length === 0 && submissionFiles.has(name);
    if (!validPath) {
      if (status !== 'D') problems.push(`${file}：请按 challenges/<磁带编号>/<版本名>/ 放置投稿文件`);
      continue;
    }
    folders.set(`challenges/${reel}/${version}`, reel);
  }

  let count = 0;
  for (const [folder, reel] of folders) {
    const absolute = path.join(root, folder);
    if (!existsSync(absolute)) continue; // An intentional removal of the whole version.
    count++;
    const manifestPath = path.join(root, 'reels', reel, 'reel.json');
    const manifest = await readFile(manifestPath, 'utf8').then(JSON.parse).catch(() => null);
    if (manifest?.published !== true) problems.push(`${folder}：磁带 ${reel} 未发布或缺少有效的 reel.json`);
    try {
      const issues = await validateChallengeSubmission(absolute);
      problems.push(...issues.map(issue => `${folder}：${issue}`));
    } catch (error) {
      problems.push(`${folder}：无法读取投稿目录（${error.code ?? error.message}）`);
    }
  }

  const existed = file => {
    try {
      execFileSync('git', ['cat-file', '-e', `${baseCommit}:${file}`], { cwd: root, stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  };
  const reelChanges = git('diff', '--name-status', '--no-renames', '-z', baseCommit, 'HEAD', '--', 'reels/').split('\0');
  const newReels = new Set();
  const seenReels = new Set();
  for (let i = 0; i + 1 < reelChanges.length; i += 2) {
    const [status, file] = reelChanges.slice(i, i + 2);
    const [, reel, name, ...extra] = file.split('/');
    const validPath = file.startsWith('reels/') && reelIdPattern.test(reel ?? '') && extra.length === 0 && isAllowedReelFile(name);
    if (!validPath) {
      if (status !== 'D' && file) problems.push(`${file}：新磁带只接受 reel.json、prompt.txt、experience.html 和视频`);
      continue;
    }
    if (seenReels.has(reel)) continue;
    seenReels.add(reel);
    if (!existed(`reels/${reel}/reel.json`)) newReels.add(reel);
  }
  for (const reel of newReels) {
    const folder = path.join(root, 'reels', reel);
    if (!existsSync(folder)) continue;
    count++;
    try {
      const issues = await validatePublishedReel(folder);
      problems.push(...issues.map(issue => `reels/${reel}：${issue}`));
    } catch (error) {
      problems.push(`reels/${reel}：无法读取磁带目录（${error.code ?? error.message}）`);
    }
  }

  if (problems.length) throw new Error(problems.join('\n'));
  console.log(count ? `${count} 个投稿版本的文件检查通过。` : '本次变更没有需要检查的投稿版本。');
}

check(process.argv[2]).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
