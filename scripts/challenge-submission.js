import { readdir, readFile } from 'node:fs/promises';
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
  const hasVideo = entries.has('video.mp4') || entries.has('video.webm');
  const localized = value => isText(value) || (isObject(value) && (isText(value.zh) || isText(value.en)));
  const notes = entry.notes;
  const noteOk = note => isObject(note) && Number.isFinite(note.t) && note.t >= 0 && localized(note.slug) && localized(note.text);
  const validNotes = Array.isArray(notes) && notes.every(noteOk);
  if (notes != null && !validNotes) {
    problems.push('entry.json 的 notes 每段都要有 t（秒）、slug 和 text，后两项可写中英文');
  }
  if (hasVideo && (!validNotes || notes.length === 0)) {
    problems.push('带了演示视频时，entry.json 必须写至少一条分段注记，否则放映面板不会显示分段');
  }

  return problems;
}
