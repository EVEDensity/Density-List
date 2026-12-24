import { readdir, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';

export const reelIdPattern = /^(0[1-9]|[1-9]\d+)$/;
export const versionPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const requiredFiles = ['experience.html', 'prompt.txt', 'entry.json'];
export const submissionFiles = new Set([
  ...requiredFiles,
  'video.mp4',
  'video.webm',
  'avatar.png',
  'avatar.jpg',
  'avatar.webp',
]);

const isText = value => typeof value === 'string' && value.trim().length > 0;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

async function validateDetails(folder, entries, data, challenge, problems) {
  const videos = ['video.mp4', 'video.webm'].filter(file => entries.has(file));
  if (videos.length > 1) problems.push('只保留一份演示视频');
  for (const name of videos) {
    if (entries.get(name).isFile() && !(await lstat(path.join(folder, name))).size) problems.push(name + ' 为空');
  }
  const avatar = data.author?.avatar;
  if (avatar != null) {
    const valid = isText(avatar) && (challenge
      ? /^avatar\.(png|jpg|webp)$/.test(avatar) && entries.has(avatar)
      : /^\/[\w.-]+\.(png|jpg|webp)$/.test(avatar));
    const file = valid && (challenge ? path.join(folder, avatar) : new URL('../public' + avatar, import.meta.url));
    const info = file ? await lstat(file).catch(() => null) : null;
    if (!info?.isFile() || !info.size) problems.push('author.avatar 须指向存在且非空的本地头像');
  }
  const bilingual = value => isText(value?.zh) && isText(value?.en);
  const { fps, gate } = data.metadata ?? {};
  if (fps != null && (!Number.isFinite(fps) || fps <= 0)) problems.push('metadata.fps 必须为正数');
  if (gate != null && !isText(gate)) problems.push('metadata.gate 必须为非空文本');
  if (data.displayName != null && !bilingual(data.displayName)) problems.push('displayName 须含 zh 和 en');
  if (challenge && data.metadata?.model != null && data.metadata.model !== data.model) {
    problems.push('metadata.model 与 model 不一致');
  }
  const notes = data.notes;
  if (videos.length && !notes?.length && (challenge || data.mediaOnly !== true)) problems.push('视频需配套至少一条分段注记 notes');
  if (notes == null) return;
  if (!Array.isArray(notes)) {
    problems.push('notes 必须是数组');
    return;
  }
  let previous = -1;
  for (const [index, note] of notes.entries()) {
    if (!Number.isFinite(note?.t) || note.t < 0 || note.t <= previous) {
      problems.push('notes[' + index + '].t 必须为非负秒数且严格递增');
    } else previous = note.t;
    if (!bilingual(note?.slug) || !bilingual(note?.text)) {
      problems.push('notes[' + index + '] 的 slug 和 text 都须含 zh 和 en');
    }
  }
}

export async function validateChallengeSubmission(folder) {
  const entries = new Map((await readdir(folder, { withFileTypes: true })).map(entry => [entry.name, entry]));
  const problems = [];

  for (const file of requiredFiles) {
    const entry = entries.get(file);
    if (!entry) problems.push(`缺少 ${file}`);
    else if (!entry.isFile()) problems.push(`${file} 必须是普通文件`);
  }
  for (const file of ['video.mp4', 'video.webm']) {
    if (entries.has(file) && !entries.get(file).isFile()) {
      problems.push(`${file} 必须是普通文件`);
    }
  }

  const read = file => readFile(path.join(folder, file), 'utf8');
  for (const file of ['experience.html', 'prompt.txt']) {
    if (entries.get(file)?.isFile() && !isText(await read(file))) problems.push(`${file} 为空`);
  }

  if (!entries.get('entry.json')?.isFile()) return problems;
  const json = await read('entry.json');
  let entry;
  try {
    entry = JSON.parse(json);
  } catch {
    return [...problems, 'entry.json 的 JSON 格式无效'];
  }
  if (!isObject(entry)) return [...problems, 'entry.json 必须是一个 JSON 对象'];

  for (const [field, value] of [
    ['model', entry.model],
    ['author.name', entry.author?.name],
    ['author.credit', entry.author?.credit],
  ]) {
    if (!isText(value)) problems.push(`entry.json 的 ${field} 必须填写非空文本`);
  }
  const github = entry.author?.profiles?.github;
  if (typeof github !== 'string' || !/^https:\/\/github\.com\/[a-z\d][a-z\d-]{0,38}\/?$/i.test(github)) {
    problems.push('entry.json 的 author.profiles.github 须填写完整的 GitHub 个人主页 URL');
  }
  await validateDetails(folder, entries, entry, true, problems);
  return problems;
}

const reelFiles = new Set(['reel.json', 'prompt.txt', 'experience.html', 'video.mp4', 'video.webm', 'featured.json']);

export function isAllowedReelFile(name) {
  return reelFiles.has(name);
}

export async function validatePublishedReel(folder) {
  const entries = new Map((await readdir(folder, { withFileTypes: true })).map(entry => [entry.name, entry]));
  const problems = [];
  for (const [name, entry] of entries) {
    if (!entry.isFile()) problems.push(`${name} 必须是普通文件`);
    else if (!reelFiles.has(name)) problems.push(`${name} 不是新磁带允许的文件`);
  }
  if (!entries.get('reel.json')?.isFile()) problems.push('缺少 reel.json');
  const hasVideo = entries.has('video.mp4') || entries.has('video.webm');
  if (!hasVideo) problems.push('缺少 video.mp4 或 video.webm');
  const read = file => readFile(path.join(folder, file), 'utf8');
  if (entries.get('prompt.txt')?.isFile() && !isText(await read('prompt.txt'))) problems.push('prompt.txt 为空');
  if (entries.get('experience.html')?.isFile() && !isText(await read('experience.html'))) problems.push('experience.html 为空');
  if (!entries.get('reel.json')?.isFile()) return problems;
  let manifest;
  try {
    manifest = JSON.parse(await read('reel.json'));
  } catch {
    return [...problems, 'reel.json 的 JSON 格式无效'];
  }
  if (!isObject(manifest)) return [...problems, 'reel.json 必须是一个 JSON 对象'];
  if (manifest.mediaOnly === true) {
    if (!entries.get('experience.html')?.isFile()) problems.push('mediaOnly 需要 experience.html');
    if (entries.has('prompt.txt')) problems.push('mediaOnly 不应包含 prompt.txt');
  } else if (!entries.get('prompt.txt')?.isFile()) problems.push('缺少 prompt.txt');
  if (manifest.published !== true) problems.push('reel.json 的 published 必须为 true');
  if (!isText(manifest.title?.zh) || !isText(manifest.title?.en)) {
    problems.push('reel.json 的 title.zh 和 title.en 都必须填写');
  }
  for (const [field, value] of [
    ['metadata.model', manifest.metadata?.model],
    ['author.name', manifest.author?.name],
    ['author.credit', manifest.author?.credit],
  ]) {
    if (!isText(value)) problems.push(`reel.json 的 ${field} 必须填写非空文本`);
  }
  const github = manifest.author?.profiles?.github;
  if (typeof github !== 'string' || !/^https:\/\/github\.com\/[a-z\d][a-z\d-]{0,38}\/?$/i.test(github)) {
    problems.push('reel.json 的 author.profiles.github 须填写完整的 GitHub 个人主页 URL');
  }
  await validateDetails(folder, entries, manifest, false, problems);
  return problems;
}
