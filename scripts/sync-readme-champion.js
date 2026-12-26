import { mediaInfo } from './media-info.js';
import { championFor } from '../src/data/versionRanking.js';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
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

async function probe(file) {
  const args = ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-show_entries', 'format=duration', '-of', 'json', typeof file === 'string' ? file : fileURLToPath(file)];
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
    musicCredit: await exists(new URL(`../docs/music/${id}.md`, import.meta.url)) ? `docs/music/${id}.md` : null,
    reelTitle: manifest.title,
    author: manifest.author,
    promptIdea: promptIdea(manifest.promptIdeaX),
    model: manifest.metadata?.model,
    fps: manifest.metadata?.fps,
    gate: manifest.metadata?.gate,
    videoPath: `reels/${id}/${videoName}`,
    promptPath: manifest.mediaOnly === true ? null : `reels/${id}/prompt.txt`,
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
      fps: video ? entry.metadata?.fps : original.fps,
      gate: entry.metadata?.gate,
      videoPath: video ? `challenges/${id}/${version}/${video}` : original.videoPath,
      promptPath: `challenges/${id}/${version}/prompt.txt`,
    });
  }
  const selection = new URL('featured.json', reelUrl);
  const selected = await exists(selection) ? (await readJson(selection)).version : 'original';
  const featured = versions.find(item => item.version === selected);
  if (!featured) throw new Error('Unknown featured version for ' + id);
  return { id, original, versions, featured };
}

async function voteCounts(id, versions) {
  const endpoint = new URL('/api/votes/', process.env.VOTING_URL);
  endpoint.searchParams.set('reel', id);
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(15000) });
  const data = await response.json();
  if (!response.ok || !versions.every(({ version }) => {
    const votes = data?.counts?.[version];
    return Number.isSafeInteger(votes) && votes >= 0;
  })) throw new Error('Missing or invalid vote data for ' + id + ' (HTTP ' + response.status + ')');
  return data.counts;
}

async function upload(id, version, file) {
  // Keep inline previews small. The repository link still points to the full film.
  const duration = (await probe(file)).seconds;
  if (!duration) throw Error('Cannot determine video duration');
  const rate = Math.min(2400, Math.floor(70000 / (duration + 1)) - 112);
  if (rate < 200) throw Error('Film too long for automatic preview');
  const preview = process.env.RUNNER_TEMP + '/preview-' + id + '.mp4';
  execFileSync('ffmpeg', ['-nostdin','-loglevel','error','-y','-i',file,
    '-vf','fps=30,scale=min(1280\\,iw):-2','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p',
    '-b:v',rate+'k','-maxrate',rate+'k','-bufsize',rate*2+'k','-c:a','aac','-b:a','96k',
    '-movflags','+faststart',preview]);
  file = preview;
  const endpoint = new URL('https://uploads.github.com/user-attachments/assets');
  const ext = file.endsWith('.webm') ? 'webm' : 'mp4';
  endpoint.searchParams.set('name', id + '-' + version + '.' + ext);
  endpoint.searchParams.set('content_type', 'video/' + ext);
  endpoint.searchParams.set('repository_id', process.env.REPOSITORY_ID);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      'Content-Type': 'video/' + ext,
      Accept: 'application/json',
    },
    redirect: 'error',
    body: await readFile(file),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !/^https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]{36}$/i.test(data.url)) throw new Error(`Video upload failed (${response.status})`);
  console.log('Uploaded preview', id, version);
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
  const originalFilm = champion.videoPath.startsWith('reels/');
  const type = champion.videoPath.endsWith('.webm') ? 'WebM' : 'MP4';
  const videoLabel = (zh ? (originalFilm ? '原片' : '演示') : (originalFilm ? 'Original' : 'Demo')) + ' ' + type;
  const promptLabel = zh ? (original ? '原始提示词' : '提示词') : (original ? 'Original prompt' : 'Prompt');
  const idea = champion.promptIdea;
  const ideaLink = idea && `[${idea.name}](${idea.url})`;
  return [
    `### ${id} · ${title}`,
    '',
    picture,
    '',
    ...(idea ? [zh ? `提示词思路由 ${ideaLink} 老师提供。` : `Prompt idea by ${ideaLink}.`, ''] : []),
    ...(asset ? [asset, ''] : []),
    ...(champion.musicCredit ? [`[${zh ? '配乐署名与许可' : 'Music credit and license'}](${champion.musicCredit})`, ''] : []),
    `[${videoLabel}](${champion.masterUrl ?? champion.videoPath})` + (champion.promptPath ? ` · [${promptLabel}](${champion.promptPath})` : ''),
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
  const saved = previous[reel];
  let champion = loaded.featured;
  if (loaded.versions.length > 1) {
    try {
      const counts = await voteCounts(reel, loaded.versions);
      champion = championFor({ ...loaded.featured, versions: loaded.versions }, counts);
    } catch {
      champion = loaded.versions.find(item => item.version === saved?.version) ?? loaded.featured;
      console.warn('::warning::Check voting service and catalog for reel ' + reel + '. Retaining ' + champion.version);
    }
  }
  published.push({ ...loaded, champion });
  const media = await probe(new URL(`../${champion.videoPath}`, import.meta.url));
  Object.assign(champion, {
    seconds: media.seconds,
    fps: champion.fps || media.fps,
    gate: media.gate || champion.gate,
  });
  // The attachment service may reject workflow tokens. The repository film
  // and prompt links should remain available even when embedding fails.
  const { digest, masterBytes, tag, name } = await mediaInfo(champion.videoPath);
  if (masterBytes) {
    const repo = process.env.GITHUB_REPOSITORY || 'EVEDensity/Density-List';
    champion.masterUrl = `https://github.com/${repo}/releases/download/${tag}/${name}`;
  }
  const reusable = saved?.version === champion.version && (!saved.digest || saved.digest === digest);
  let asset = reusable ? saved.asset : undefined;
  if (!asset && process.env.GITHUB_TOKEN && process.env.REPOSITORY_ID) {
    try {
      asset = await upload(reel, champion.version, fileURLToPath(new URL(`../${champion.videoPath}`, import.meta.url)));
    } catch (error) {
      asset = null;
      console.warn('::warning::No inline attachment for reel ' + reel + '. Using the repository video link and retrying next sync. ' + error.message);
    }
  }
  asset ??= null;
  if (saved?.version !== champion.version || saved?.asset !== asset || saved?.digest !== digest) changed = true;
  next[reel] = { version: champion.version, asset, digest };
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
