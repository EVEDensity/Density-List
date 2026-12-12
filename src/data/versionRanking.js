export function rankVersions(versions, counts) {
  return [...versions].sort((a, b) => (counts[b.version] ?? 0) - (counts[a.version] ?? 0));
}

export function championFor(reel, counts) {
  const [leader] = rankVersions(reel.versions, counts);
  return (counts[leader.version] ?? 0) > (counts[reel.version] ?? 0) ? leader : reel;
}
