import { promptIdea } from './promptIdea.js';

const RESERVED_SLOTS = 30;

const manifests = import.meta.glob('../../reels/*/reel.json', { eager: true, import: 'default' });
const selections = import.meta.glob('../../reels/*/featured.json', { eager: true, import: 'default' });
const submissions = import.meta.glob('../../challenges/*/*/entry.json', { eager: true, import: 'default' });
const submissionFiles = import.meta.glob('../../challenges/*/*/{experience.html,prompt.txt,video.mp4,video.webm,avatar.png,avatar.jpg,avatar.webp}', {
  eager: true, import: 'default', query: '?url&no-inline',
});
const videos = import.meta.glob('../../reels/*/video.{mp4,webm}', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});
const sourcePrompts = import.meta.glob('../../reels/*/prompt.txt', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});
const experiences = import.meta.glob('../../reels/*/experience.html', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export function pad(n) {
  return String(n).padStart(2, '0');
}

export const UNKNOWN_REEL = '??';

export function reelNumber(entry) {
  return entry?.published ? entry.id : UNKNOWN_REEL;
}

export function formatTimecode(seconds, fps = 24) {
  // Frame labels use a nominal integer rate even for variable-rate recordings.
  const rate = Number.isFinite(+fps) && +fps > 0 ? Math.max(1, Math.round(+fps)) : 24;
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const total = Math.floor(safe * rate + 1e-4);
  const frames = total % rate;
  const whole = Math.floor(total / rate);
  const s = whole % 60;
  const m = Math.floor(whole / 60) % 60;
  const h = Math.floor(whole / 3600);
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(frames)}`;
}

export const META_KEYS = ['lens', 'body', 'ratio', 'fps', 'gate', 'process', 'model'];

function bundledAvatar(directory, avatar) {
  if (!avatar || /^(https?:|data:|blob:)/.test(avatar)) return avatar;
  return submissionFiles[directory + avatar.replace(/^\.\//, '')] ?? avatar;
}

const reels = new Map();
for (const [path, manifest] of Object.entries(manifests)) {
  const match = path.match(/\/(0[1-9]|[1-9]\d+)\/reel\.json$/);
  if (!match) continue;
  const [, id] = match;
  const folder = path.slice(0, -'reel.json'.length);
  const original = {
    version: 'original',
    id,
    published: manifest.published === true,
    title: manifest.title,
    author: manifest.author,
    promptIdea: promptIdea(manifest.promptIdeaX),
    metadata: manifest.metadata,
    notes: [...(manifest.notes ?? [])].sort((a, b) => a.t - b.t),
    videoUrl: videos[`${folder}video.mp4`] ?? videos[`${folder}video.webm`],
    promptUrl: sourcePrompts[`${folder}prompt.txt`],
    experienceUrl: experiences[`${folder}experience.html`],
  };
  const versions = [original];
  const prefix = `../../challenges/${id}/`;
  for (const [file, submission] of Object.entries(submissions)) {
    if (!file.startsWith(prefix)) continue;
    const directory = file.slice(0, -'entry.json'.length);
    const version = directory.slice(prefix.length, -1);
    const promptUrl = submissionFiles[directory + 'prompt.txt'];
    const experienceUrl = submissionFiles[directory + 'experience.html'];
    if (version === 'original' || !promptUrl || !experienceUrl) continue;
    const videoUrl = submissionFiles[directory + 'video.mp4'] ?? submissionFiles[directory + 'video.webm'];
    versions.push({
      ...original,
      version,
      displayName: submission.displayName,
      promptIdea: promptIdea(submission.promptIdeaX),
      author: submission.author ? {
        ...submission.author,
        avatar: bundledAvatar(directory, submission.author.avatar),
      } : original.author,
      metadata: { ...(videoUrl ? {} : original.metadata), ...submission.metadata, model: submission.model },
      notes: videoUrl ? (submission.notes ?? []) : original.notes,
      videoUrl: videoUrl ?? original.videoUrl,
      promptUrl,
      experienceUrl,
    });
  }
  const selected = selections[folder + 'featured.json']?.version ?? 'original';
  const featured = versions.find(item => item.version === selected);
  if (!featured) throw new Error(`Missing submission: ${id}/${selected}`);
  reels.set(id, { ...featured, versions });
}

const ids = new Set(Array.from({ length: RESERVED_SLOTS }, (_, index) => pad(index + 1)));
for (const id of reels.keys()) ids.add(id);

export const archive = [...ids]
  .sort((a, b) => Number(a) - Number(b))
  .map((id) => reels.get(id) ?? { id, published: false, notes: [] });
