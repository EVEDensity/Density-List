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
        const player = page.locator('video[src*="' + uuid + '"]');
        await player.scrollIntoViewIfNeeded({timeout:12000});
        await player.evaluate(v=>{v.muted=true;v.play().catch(()=>{});});
        await page.waitForFunction(key=>Array.from(document.querySelectorAll('video')).some(v=>
          v.src.includes(key) && v.videoWidth && v.currentTime > 0.25 && !v.error),uuid,{timeout:40000});
        await player.evaluate(v=>v.pause());
        console.log(file, id, 'playback OK');
      }
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e.message.split('\n')[0]);process.exitCode=1;});
