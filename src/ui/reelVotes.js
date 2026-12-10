import { voteApi, votingAvailable } from './voteApi.js';

export const voteChanges = new EventTarget();

const cache = new Map();
const inflight = new Map();

export function rankVersions(versions, counts) {
  return [...versions].sort((a, b) => (counts[b.version] ?? 0) - (counts[a.version] ?? 0));
}

export function championFor(reel, counts) {
  const [leader] = rankVersions(reel.versions, counts);
  return (counts[leader.version] ?? 0) > (counts[reel.version] ?? 0) ? leader : reel;
}

export function readReelVotes(reel) {
  return voteApi('?' + new URLSearchParams({ reel: reel.id }));
}

function votable(reel) {
  return Boolean(votingAvailable && reel?.versions?.length > 1);
}

export function voteReady(reel) {
  return !votable(reel) || cache.has(reel.id);
}

export function votePayload(id) {
  return cache.get(id) || null;
}

export function cachedChampion(reel) {
  if (!votable(reel)) return reel;
  if (!cache.has(reel.id)) return null;
  const data = cache.get(reel.id);
  return data?.counts ? championFor(reel, data.counts) : reel;
}

function publish(id, counts) {
  voteChanges.dispatchEvent(new CustomEvent('change', { detail: { id, counts } }));
}

export function loadReelVotes(reel, { refresh = false } = {}) {
  if (!votable(reel)) return Promise.resolve(null);
  if (!refresh && cache.has(reel.id)) return Promise.resolve(cache.get(reel.id));
  const current = inflight.get(reel.id);
  if (current) return current;
  const job = readReelVotes(reel).then((data) => {
    cache.set(reel.id, data);
    publish(reel.id, data.counts);
    return data;
  }).catch(() => {
    if (!cache.has(reel.id)) {
      cache.set(reel.id, null);
      publish(reel.id, null);
    }
    return cache.get(reel.id) ?? null;
  }).finally(() => {
    if (inflight.get(reel.id) === job) inflight.delete(reel.id);
  });
  inflight.set(reel.id, job);
  return job;
}

export function prefetchVotes(archive) {
  return Promise.all(archive.map((reel) => loadReelVotes(reel)));
}

export async function winningVersion(reel) {
  const known = cachedChampion(reel);
  if (known) return known;
  await loadReelVotes(reel);
  return cachedChampion(reel) ?? reel;
}

export async function castVote(reel, version) {
  const data = await voteApi('?' + new URLSearchParams({ reel: reel.id, version }), 'POST');
  cache.set(reel.id, data);
  publish(reel.id, data.counts);
  return data;
}
