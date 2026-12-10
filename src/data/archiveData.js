const RESERVED_SLOTS = 30;

const manifests = import.meta.glob('../../reels/*/reel.json', { eager: true, import: 'default' });
const selections = import.meta.glob('../../reels/*/featured.json', { eager: true, import: 'default' });
const submissions = import.meta.glob('../../challenges/*/*/entry.json', { eager: true, import: 'default' });
const submissionFiles = import.meta.glob('../../challenges/*/*/{experience.html,prompt.txt}', {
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
  const rate = Number(fps) > 0 ? Number(fps) : 24;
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

const reels = new Map();
for (const [path, manifest] of Object.entries(manifests)) {
  const match = path.match(/\/(0[1-9]|[1-9]\d+)\/reel\.json$/);
  if (!match) continue;
  const [, id] = match;
  const folder = path.slice(0, -'reel.json'.length);
  const version = selections[`${folder}featured.json`]?.version;
  const submission = `../../challenges/${id}/${version}/`;
  const featured = version && version !== 'original' ? submissions[`${submission}entry.json`] : null;
  if (version && version !== 'original' && !featured) throw new Error(`Missing submission: ${id}/${version}`);
  reels.set(id, {
    id,
    published: manifest.published === true,
    title: manifest.title,
    author: featured ? featured.author : manifest.author,
    metadata: featured ? { ...manifest.metadata, model: featured.model } : manifest.metadata,
    notes: [...(manifest.notes ?? [])].sort((a, b) => a.t - b.t),
    videoUrl: videos[`${folder}video.mp4`] ?? videos[`${folder}video.webm`],
    promptUrl: featured ? submissionFiles[`${submission}prompt.txt`] : sourcePrompts[`${folder}prompt.txt`],
    experienceUrl: featured ? submissionFiles[`${submission}experience.html`] : experiences[`${folder}experience.html`],
  });
}

const ids = new Set(Array.from({ length: RESERVED_SLOTS }, (_, index) => pad(index + 1)));
for (const id of reels.keys()) ids.add(id);

export const archive = [...ids]
  .sort((a, b) => Number(a) - Number(b))
  .map((id) => reels.get(id) ?? { id, published: false, notes: [] });
