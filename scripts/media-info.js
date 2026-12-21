import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { extname } from 'node:path';

export const videoPattern = /^(?:reels\/\d+|challenges\/\d+\/[a-z0-9-]+)\/video\.(mp4|webm)$/;

export async function mediaInfo(file) {
  if (!videoPattern.test(file)) throw Error('Invalid video path: ' + file);
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const digest = hash.digest('hex');
  const name = digest + extname(file);
  const tag = 'archive-media-v' + (1 + Math.floor(Number(file.split('/')[1]) / 100));
  return { tag, name, digest };
}
