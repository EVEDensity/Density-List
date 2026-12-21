import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { copyFile, mkdtemp, rm, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as wait } from 'node:timers/promises';

const repo = process.env.GITHUB_REPOSITORY;
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 32 * 1024 ** 2 });
const files = execFileSync('git', ['ls-files','-z'], {encoding:'utf8'}).split('\0')
  .filter(f => /^(?:reels\/\d+|challenges\/\d+\/[a-z0-9-]+)\/video\.(mp4|webm)$/.test(f));
const tags = new Map();
const temp = await mkdtemp(join(tmpdir(), 'archive-media-'));
try {
  for (const file of files) {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    const digest = hash.digest('hex');
    const name = digest + extname(file);
    const index = 1 + Math.floor(Number(file.split('/')[1]) / 100);
    const tag = 'archive-media-v' + index;
    if (!tags.has(tag)) {
      const releases = gh('release','list','--limit','1000','--json','tagName','--jq','.[].tagName').split('\n');
      if (!releases.includes(tag)) {
        gh('release','create',tag,'--target',process.env.GITHUB_SHA,'--latest=false',
          '--title','Density List · Archive media ' + index,'--notes','Original videos for the archive player, named by SHA-256.');
      }
      const id = gh('api','repos/'+repo+'/releases/tags/'+tag,'--jq','.id').trim();
      tags.set(tag, () => JSON.parse(gh('api','--paginate','--slurp','repos/'+repo+'/releases/'+id+'/assets?per_page=100')).flat());
    }
    const list = tags.get(tag);
    list.items ??= list();
    let asset = list.items.find(a => a.name === name);
    if (!asset) {
      const path = join(temp,name);
      await copyFile(file,path);
      for (let tries=0; tries<3 && !asset; tries++) {
        try { gh('release','upload',tag,path); }
        catch (error) { console.warn('Upload interrupted for '+file); await wait(5000); }
        list.items = list();
        asset = list.items.find(a => a.name === name);
      }
      await rm(path);
    }
    const size = (await stat(file)).size;
    if (asset?.state !== 'uploaded' || asset.size !== size || asset.digest !== 'sha256:'+digest)
      throw Error('Release checksum mismatch: '+file);
    const response = await fetch(asset.browser_download_url,{headers:{Range:'bytes=1024-1087'},signal:AbortSignal.timeout(45000)});
    if (response.status !== 206 || response.headers.get('content-range') !== 'bytes 1024-1087/'+size)
      throw Error('Range request failed: '+file+' ('+response.status+')');
    await response.arrayBuffer();
    console.log(file, size, 'SHA-256 and seek OK');
  }
} finally {
  await rm(temp,{recursive:true,force:true});
}
