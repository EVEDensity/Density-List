import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { replaceMarked, writeBoards } from './readme-boards.js';
import { promptIdea } from '../src/data/promptIdea.js';

const idPattern = /^(0[1-9]|[1-9]\d+)$/;
const versionPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const statePath = new URL('../docs/champion-readout.json', import.meta.url);
const pages = [
  { file: new URL('../README.md', import.meta.url), lang: 'zh' },
  { file: new URL('../README.en.md', import.meta.url), lang: 'en' },
];

const readJson = async url => JSON.parse(await readFile(url, 'utf8'));
const exists = url => access(url).then(() => true, () => false);

function rankVersions(versions, counts) {
  return [...versions].sort((a, b) => (counts[b.version] ?? 0) - (counts[a.version] ?? 0));
}

function championFor(original, versions, counts) {
  const [leader] = rankVersions(versions, counts);
  return (counts[leader.version] ?? 0) > (counts[original.version] ?? 0) ? leader : original;
}

async function probe(file) {
  const args = ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-show_entries', 'format=duration', '-of', 'json', fileURLToPath(file)];
  const stdout = await new Promise(resolve => {
    const child = spawn('ffprobe', args, { stdio: ['ignore', 'pipe', 'ignore'] });
    let out = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.on('close', code => resolve(code === 0 ? out : ''));
    child.on('error', () => resolve(''));
  });
  if (!stdout) return {};
  const data = JSON.parse(stdout);
  const stream = data.streams?.[0] ?? {};
  const [num, den] = String(stream.r_frame_rate || '').split('/').map(Number);
  const fps = den ? Math.round(num / den) : undefined;
  const height = Number(stream.height);
  return {
    seconds: Number.isFinite(Number(data.format?.duration)) ? Math.round(Number(data.format.duration)) : undefined,
    fps,
    gate: height ? `${height}p` : undefined,
  };
}

async function loadReel(id) {
  const reelUrl = new URL(`../reels/${id}/reel.json`, import.meta.url);
  const manifest = await readJson(reelUrl);
  if (manifest.published !== true) return null;
  const videoName = await exists(new URL(`../reels/${id}/video.mp4`, import.meta.url)) ? 'video.mp4' : 'video.webm';
  const original = {
    version: 'original',
    reelTitle: manifest.title,
    author: manifest.author,
    promptIdea: promptIdea(manifest.promptIdeaX),
    model: manifest.metadata?.model,
    fps: manifest.metadata?.fps,
    gate: manifest.metadata?.gate,
    videoPath: `reels/${id}/${videoName}`,
    promptPath: `reels/${id}/prompt.txt`,
  };
  const versions = [original];
  const root = new URL(`../challenges/${id}/`, import.meta.url);
  for (const version of await readdir(root).catch(error => error.code === 'ENOENT' ? [] : Promise.reject(error))) {
    if (!versionPattern.test(version) || version === 'original') continue;
    const folder = new URL(`${version}/`, root);
    const entryUrl = new URL('entry.json', folder);
    const experienceUrl = new URL('experience.html', folder);
    const promptUrl = new URL('prompt.txt', folder);
    if (!await exists(entryUrl) || !await exists(experienceUrl) || !await exists(promptUrl)) continue;
    const entry = await readJson(entryUrl);
    const video = await exists(new URL('video.mp4', folder)) ? 'video.mp4'
      : await exists(new URL('video.webm', folder)) ? 'video.webm' : null;
    versions.push({
      version,
      reelTitle: manifest.title,
      displayName: entry.displayName,
      author: entry.author,
      promptIdea: promptIdea(entry.promptIdeaX),
      model: entry.model || entry.metadata?.model,
      fps: entry.metadata?.fps,
      gate: entry.metadata?.gate,
      videoPath: video ? `challenges/${id}/${version}/${video}` : original.videoPath,
      promptPath: `challenges/${id}/${version}/prompt.txt`,
    });
  }
  return { id, original, versions };
}

async function voteCounts(id, versions) {
  const endpoint = new URL('/api/votes/', process.env.VOTING_URL);
  endpoint.searchParams.set('reel', id);
  const response = await fetch(endpoint);
  const data = await response.json();
  if (!response.ok) return Object.fromEntries(versions.map(item => [item.version, 0]));
  return data.counts ?? {};
}

async function upload(id, version, file) {
  const endpoint = new URL('https://uploads.github.com/user-attachments/assets');
  endpoint.searchParams.set('name', `${id}-${version}.mp4`);
  endpoint.searchParams.set('content_type', 'video/mp4');
  endpoint.searchParams.set('repository_id', process.env.REPOSITORY_ID);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      'Content-Type': 'video/mp4',
      Accept: 'application/json',
    },
    body: await readFile(file),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.url) throw new Error(`Video upload failed (${response.status})`);
  return data.url;
}

function credit(author) {
  const href = author?.profiles?.github;
  return href ? `[${author.name}](${href})` : author?.name;
}

function render(lang, id, champion, asset) {
  const zh = lang === 'zh';
  const title = champion.displayName?.[lang] || champion.reelTitle?.[lang] || champion.reelTitle?.en;
  const picture = [
    champion.seconds ? (zh ? `${champion.seconds} 秒` : `${champion.seconds} seconds`) : '',
    champion.gate && champion.fps ? (zh ? `${champion.gate} / ${champion.fps} fps` : `${champion.gate} at ${champion.fps} fps`) : champion.gate,
    champion.model,
    credit(champion.author),
  ].filter(Boolean).join(' · ');
  const original = champion.version === 'original';
  const videoLabel = zh ? (original ? '原片 MP4' : '演示 MP4') : (original ? 'Original MP4' : 'Demo MP4');
  const promptLabel = zh ? (original ? '原始提示词' : '提示词') : (original ? 'Original prompt' : 'Prompt');
  const idea = champion.promptIdea;
  const ideaLink = idea && `[${idea.name}](${idea.url})`;
  return [
    `### ${id} · ${title}`,
    '',
    picture,
    '',
    ...(idea ? [zh ? `提示词思路由 ${ideaLink} 老师提供。` : `Prompt idea by ${ideaLink}.`, ''] : []),
    asset,
    '',
    `[${videoLabel}](${champion.videoPath}) · [${promptLabel}](${champion.promptPath})`,
    '',
  ].join('\n');
}

function table(cells) {
  const rows = [];
  for (let index = 0; index < cells.length; index += 2) {
    const pair = cells.slice(index, index + 2).map(cell => `<td width="50%" valign="top">\n\n${cell.trim()}\n\n</td>`);
    rows.push(`<tr>\n${pair.join('\n')}\n</tr>`);
  }
  return `<table>\n${rows.join('\n')}\n</table>`;
}

function replaceBoard(text, body) {
  const start = '<!-- champions -->';
  const end = '<!-- /champions -->';
  const pattern = new RegExp(`${start}[\\s\\S]*?${end}`);
  if (!pattern.test(text)) throw new Error(`Missing ${start}`);
  return text.replace(pattern, `${start}\n${body.trim()}\n${end}`);
}

const previous = await readJson(statePath).catch(() => ({}));
const next = {};
const rendered = { zh: [], en: [] };
const published = [];
let changed = false;
const reels = (await readdir(new URL('../reels/', import.meta.url))).filter(name => idPattern.test(name)).sort();

for (const reel of reels) {
  const loaded = await loadReel(reel);
  if (!loaded) continue;
  const counts = loaded.versions.length > 1 ? await voteCounts(reel, loaded.versions) : {};
  const champion = championFor(loaded.original, loaded.versions, counts);
  published.push({ ...loaded, champion });
  const media = await probe(new URL(`../${champion.videoPath}`, import.meta.url));
  Object.assign(champion, {
    seconds: media.seconds,
    fps: media.fps || champion.fps,
    gate: media.gate || champion.gate,
  });
  const saved = previous[reel];
  const asset = saved?.version === champion.version && saved.asset
    ? saved.asset
    : await upload(reel, champion.version, fileURLToPath(new URL(`../${champion.videoPath}`, import.meta.url)));
  if (saved?.version !== champion.version || saved?.asset !== asset) changed = true;
  next[reel] = { version: champion.version, asset };
  for (const page of pages) rendered[page.lang].push(render(page.lang, reel, champion, asset));
}

const boards = await writeBoards(published);

for (const page of pages) {
  const source = await readFile(page.file, 'utf8');
  const withChampions = replaceBoard(source, table(rendered[page.lang]));
  const withLeaderboard = replaceMarked(withChampions, 'leaderboard', boards.leaderboard[page.lang]);
  await writeFile(page.file, replaceMarked(withLeaderboard, 'thanks', boards.thanks[page.lang]));
}

if (changed) await writeFile(statePath, `${JSON.stringify(next, null, 2)}\n`);
console.log(changed ? 'Champion readout updated.' : 'Champion readout unchanged.');
