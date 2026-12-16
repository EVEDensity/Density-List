const { chromium } = require('playwright-core');
const state = require('../docs/champion-readout.json');
const { execFileSync } = require('node:child_process');
const sha = execFileSync('git', ['rev-parse','HEAD'], {encoding:'utf8'}).trim();
async function main() {
  const entries = Object.entries(state);
  for (const [id, row] of entries) {
    if (!row.asset) throw Error('Missing video attachment for ' + id + '. Check README_UPLOAD_TOKEN and upload logs.');
  }
  if (!entries.length) throw Error('No reels');
  const browser = await chromium.launch({channel: process.platform === 'win32' ? 'msedge' : 'chrome',
    ...(process.env.TEST_PROXY ? {proxy:{server:process.env.TEST_PROXY}} : {})});
  try {
    for (const file of ['README.md','README.en.md']) {
      const page = await browser.newPage();
      const url = 'https://github.com/' + process.env.GITHUB_REPOSITORY + '/blob/' + sha + '/' + file;
      await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
      await page.waitForFunction(n=>document.querySelectorAll('video').length >= n,entries.length,{timeout:45000});
      for (const [id,row] of entries) {
        const uuid = row.asset.split('/').pop();
        // GitHub may replace the initial video while hydrating the README.
        await page.waitForFunction(key=>{
          const v = Array.from(document.querySelectorAll('video')).find(el=>el.src.includes(key));
          if (!v || v.error) return false;
          if (v.videoWidth && v.currentTime > 0.25 && !v.paused) {
            v.pause();
            return true;
          }
          if (v.paused) {
            v.scrollIntoView({block:'center'});
            v.muted = true;
            v.play().catch(()=>{});
          }
          return false;
        },uuid,{timeout:60000,polling:250});
        console.log(file, id, 'playback OK');
      }
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e.message.split('\n')[0]);process.exitCode=1;});
