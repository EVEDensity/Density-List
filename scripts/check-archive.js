import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  reelIdPattern, versionPattern, submissionFiles, validateChallengeSubmission, validatePublishedReel,
} from './challenge-submission.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const issues = [];
const catalog = new Map();
const media = process.argv.includes('--media');
let videos = 0, scenes = 0, challenges = 0;
const directories = async folder => (await readdir(path.join(root, folder), { withFileTypes: true }))
  .filter(item => item.isDirectory()).map(item => item.name);

async function check(folder, challenge) {
  const dir = path.join(root, folder);
  const files = await readdir(dir);
  const errors = challenge ? await validateChallengeSubmission(dir) : await validatePublishedReel(dir);
  if (challenge) {
    for (const name of files) if (!submissionFiles.has(name)) errors.push('不支持的文件 ' + name);
  }
  if (files.includes('experience.html')) scenes++;
  const video = files.find(name => /^video\.(mp4|webm)$/.test(name));
  if (video) videos++;
  if (media && video && !errors.length) {
    const manifest = JSON.parse(await readFile(path.join(dir, challenge ? 'entry.json' : 'reel.json'), 'utf8'));
    const info = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', '-show_entries',
      'stream=width,height,avg_frame_rate:format=duration', '-of', 'json', path.join(dir, video),
    ], { encoding: 'utf8' }));
    const stream = info.streams?.[0];
    const duration = Number(info.format?.duration);
    const [n, d] = (stream?.avg_frame_rate ?? '').split('/').map(Number);
    const fps = n / d;
    if (!stream?.width || !stream.height || !(duration > 0) || !Number.isFinite(fps) || !(fps > 0)) errors.push('无法读取视频参数');
    if (manifest.notes?.some(note => note.t >= duration)) errors.push('分段时间超出片长');
    const { gate, fps: declared } = manifest.metadata ?? {};
    if (gate && gate.toLowerCase() !== stream?.height + 'p') errors.push('gate 与视频高度不符');
    if (declared && Math.abs(declared - fps) > 0.1) errors.push('fps 与视频平均帧率不符');
    console.log(folder, duration.toFixed(2) + 's', stream?.width + '×' + stream?.height, fps.toFixed(2) + 'fps', (manifest.notes?.length ?? 0) + ' 段');
  }
  issues.push(...errors.map(error => folder + ' · ' + error));
  return files;
}

for (const id of await directories('reels')) {
  if (!reelIdPattern.test(id)) {
    issues.push('无效磁带目录 reels/' + id);
    continue;
  }
  const files = await check('reels/' + id, false);
  catalog.set(id, { files, versions: new Set(['original']) });
}
for (const id of await directories('challenges')) {
  if (!catalog.has(id)) issues.push('没有对应磁带 challenges/' + id);
  for (const version of await directories('challenges/' + id)) {
    const folder = 'challenges/' + id + '/' + version;
    if (!versionPattern.test(version) || version === 'original') issues.push('无效版本目录 ' + folder);
    await check(folder, true);
    catalog.get(id)?.versions.add(version);
    challenges++;
  }
}
for (const [id, { files, versions }] of catalog) {
  if (!files.includes('featured.json')) continue;
  const file = 'reels/' + id + '/featured.json';
  const selection = await readFile(path.join(root, file), 'utf8').then(JSON.parse).catch(() => null);
  if (!versions.has(selection?.version)) issues.push(file + ' 未指向有效版本');
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else {
  console.log('通过检查 · ' + catalog.size + ' 卷 · ' + challenges + ' 个踢馆版本 · ' + videos + ' 个视频 · ' + scenes + ' 个互动场景');
}
