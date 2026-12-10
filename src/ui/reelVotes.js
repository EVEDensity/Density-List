import { voteApi, votingAvailable } from './voteApi.js';

export const voteChanges = new EventTarget();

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

export async function winningVersion(reel) {
  if (reel.versions.length < 2 || !votingAvailable) return reel;
  try {
    const { counts } = await readReelVotes(reel);
    return championFor(reel, counts);
  } catch {
    return reel;
  }
}

export async function castVote(reel, version) {
  const data = await voteApi('?' + new URLSearchParams({ reel: reel.id, version }), 'POST');
  voteChanges.dispatchEvent(new CustomEvent('change', { detail: { id: reel.id, counts: data.counts } }));
  return data;
}
