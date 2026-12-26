import { mediaInfo, videoPattern } from './media-info.js';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdtemp, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as wait } from 'node:timers/promises';

const repo = process.env.GITHUB_REPOSITORY;
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 32 * 1024 ** 2 });
const files = execFileSync('git', ['ls-files','-z'], {encoding:'utf8'}).split('\0')
  .filter(f => videoPattern.test(f));
const tags = new Map();
const temp = await mkdtemp(join(tmpdir(), 'archive-media-'));
try {
  for (const file of files) {
    const { name, digest, tag, masterBytes } = await mediaInfo(file);
    if (!tags.has(tag)) {
      const releases = gh('release','list','--limit','1000','--json','tagName','--jq','.[].tagName').split('\n');
      if (!releases.includes(tag)) {
        gh('release','create',tag,'--target',process.env.GITHUB_SHA,'--latest=false',
          '--title','Density List · Archive media ' + tag.split('-v').pop(),'--notes','Original videos for the archive player, named by SHA-256.');
      }
      const id = gh('api','repos/'+repo+'/releases/tags/'+tag,'--jq','.id').trim();
      tags.set(tag, () => JSON.parse(gh('api','--paginate','--slurp','repos/'+repo+'/releases/'+id+'/assets?per_page=100')).flat());
    }
    const list = tags.get(tag);
    list.items ??= list();
    let asset = list.items.find(a => a.name === name);
    if (masterBytes && asset?.state !== 'uploaded') throw Error('Upload the full master first: '+name);
    // Only remove incomplete uploads from an interrupted earlier run.
    if (asset?.state === 'starter' && Date.now() - Date.parse(asset.created_at) > 900000) {
      const endpoint = 'repos/'+repo+'/releases/assets/'+asset.id;
      const current = JSON.parse(gh('api',endpoint));
      if (current.state === 'starter' && current.name === name) {
        gh('api','--method','DELETE',endpoint);
        asset = undefined;
      } else asset = current;
    }
    if (asset?.state !== 'uploaded') {
      const path = join(temp,name);
      await copyFile(file,path);
      for (let tries=0; tries<3 && asset?.state !== 'uploaded'; tries++) {
        try { if (!asset) gh('release','upload',tag,path); else await wait(5000); }
        catch (error) { console.warn('Upload interrupted for '+file); await wait(5000); }
        list.items = list();
        asset = list.items.find(a => a.name === name);
      }
      await rm(path);
    }
    const size = masterBytes ?? (await stat(file)).size;
    if (asset?.state !== 'uploaded' || asset.size !== size || asset.digest !== 'sha256:'+digest)
      throw Error('Release checksum mismatch: '+file);
    for (let attempt = 1; ; attempt++) {
      try {
        const response = await fetch(asset.browser_download_url+'?download=1',{headers:{Range:'bytes=1024-1087'},signal:AbortSignal.timeout(45000)});
        if (response.status !== 206 || response.headers.get('content-range') !== 'bytes 1024-1087/'+size) {
          await response.body?.cancel();
          throw Error('Range request failed: '+file+' ('+response.status+')');
        }
        if ((await response.arrayBuffer()).byteLength !== 64) throw Error('Incomplete range: '+file);
        break;
      } catch (error) {
        if (attempt >= 3) throw error;
        await wait(3000 * attempt);
      }
    }
    console.log(file, size, 'SHA-256 and seek OK');
  }
} finally {
  await rm(temp,{recursive:true,force:true});
}
