import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { championFor } from '../src/data/versionRanking.js';
import { validateChallengeSubmission, validatePublishedReel } from './challenge-submission.js';

const author = { name: 'Example', credit: 'Example', profiles: { github: 'https://github.com/example' } };
const title = { zh: '测试', en: 'Test' };
const note = { t: 0, slug: title, text: title };

async function fixture(t) {
  const folder = await mkdtemp(join(tmpdir(), 'density-test-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const put = (file, data) => writeFile(join(folder, file), typeof data === 'string' ? data : JSON.stringify(data));
  await put('prompt.txt', 'Example');
  return { folder, put };
}

test('三文件踢馆可用，头像和独立片源须与说明一致', async t => {
  const { folder, put } = await fixture(t);
  await put('experience.html', '<canvas></canvas>');
  const entry = { author, model: 'Example' };
  await put('entry.json', entry);
  assert.deepEqual(await validateChallengeSubmission(folder), []);
  await put('entry.json', { ...entry, author: { ...author, avatar: 'avatar.jpg' } });
  await put('video.mp4', '');
  const messages = (await validateChallengeSubmission(folder)).join();
  for (const message of ['author.avatar', 'video.mp4', 'notes']) assert.ok(messages.includes(message));
});

test('纯视频磁带允许省略 HTML，检查模型、翻译和分段顺序', async t => {
  const { folder, put } = await fixture(t);
  const data = { published: true, title, author, notes: [note], metadata: { model: 'Example' } };
  await put('video.webm', 'fixture');
  await put('reel.json', data);
  assert.deepEqual(await validatePublishedReel(folder), []);
  await put('reel.json', { ...data, metadata: {}, notes: [note, { ...note, text: { zh: '测试' } }] });
  const messages = (await validatePublishedReel(folder)).join();
  for (const message of ['metadata.model', 'zh', '递增']) assert.ok(messages.includes(message));
});

test('无票及并列最高时保留维护者选择，严格领先时换擂主', () => {
  const versions = ['original', 'a', 'b'].map(version => ({ version }));
  const reel = { version: 'a', versions };
  assert.equal(championFor(reel, {}).version, 'a');
  assert.equal(championFor(reel, { original: 2, a: 2 }).version, 'a');
  assert.equal(championFor(reel, { original: 1, a: 2, b: 3 }).version, 'b');
});

test('仅场景和视频的磁带须明确声明，不能误收提示词', async t => {
  const { folder, put } = await fixture(t);
  const data = { published: true, title, author, metadata: { model: 'Example' }, mediaOnly: true };
  await put('video.mp4', 'fixture');
  await put('reel.json', data);
  assert.match((await validatePublishedReel(folder)).join(), /不应包含 prompt/);
  await rm(join(folder, 'prompt.txt'));
  assert.match((await validatePublishedReel(folder)).join(), /需要 experience/);
  await put('experience.html', '<canvas></canvas>');
  assert.deepEqual(await validatePublishedReel(folder), []);
  await put('reel.json', { ...data, mediaOnly: false });
  const errors = (await validatePublishedReel(folder)).join();
  assert.match(errors, /缺少 prompt/);
  assert.match(errors, /notes/);
});
