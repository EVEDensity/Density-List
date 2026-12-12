export function promptIdea(handle) {
  if (typeof handle !== 'string' || !/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null;
  return { name: `@${handle}`, url: `https://x.com/${handle}` };
}
