import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

export const videoPattern = /^(?:reels\/\d+|challenges\/\d+\/[a-z0-9-]+)\/video\.(mp4|webm)$/;

export async function mediaInfo(file) {
  if (!videoPattern.test(file)) throw Error('Invalid video path: ' + file);
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const digest = hash.digest('hex');
  // A master over Git's file limit lives in Releases. Bind it to its exact
  // fallback so replacing the local film cannot silently serve an old cut.
  if (file.startsWith('reels/')) {
    const { releaseMaster } = JSON.parse(await readFile(file.replace(/video\.\w+$/, 'reel.json'), 'utf8'));
    if (releaseMaster) {
      if (releaseMaster.backupSha256 !== digest || !/^[a-f0-9]{64}$/.test(releaseMaster.sha256)
        || !Number.isSafeInteger(releaseMaster.bytes) || releaseMaster.bytes <= 0) {
        throw Error('Check releaseMaster and local video digest for ' + file);
      }
      return { tag: releaseTag(file), name: releaseMaster.sha256 + extname(file),
        digest: releaseMaster.sha256, masterBytes: releaseMaster.bytes };
    }
  }
  const name = digest + extname(file);
  return { tag: releaseTag(file), name, digest };
}

function releaseTag(file) {
  return 'archive-media-v' + (1 + Math.floor(Number(file.split('/')[1]) / 100));
}
