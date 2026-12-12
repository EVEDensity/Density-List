// Run submitted HTML in a separate browser, without access to the checkout or the network.
const { execFileSync } = require('node:child_process');
const { readFileSync, lstatSync } = require('node:fs');
const { chromium } = require('playwright-core');

const base = process.env.BASE;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
const changed = base && !/^0+$/.test(base)
  ? git('diff', '--name-only', '--diff-filter=ACMR', '-z', base, 'HEAD', '--')
  : git('ls-files', '-z');
const scenes = changed.filter(file => /^(reels\/\d+|challenges\/\d+\/[a-z0-9-]+)\/experience\.html$/.test(file));

async function check(browser, html) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 }, serviceWorkers: 'block' });
  const url = 'http://localhost/experience.html';
  try {
    await page.context().route('**/*', route => route.request().url() === url
      ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: html,
        headers: { 'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; worker-src blob:" } })
      : route.abort());
    await page.addInitScript(() => {
      delete Navigator.prototype.gpu;
      let count = 0;
      const contexts = new Set();
      const proto = WebGL2RenderingContext.prototype;
      for (const key of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
        const draw = proto[key];
        proto[key] = function (...args) {
          const result = draw.apply(this, args);
          contexts.add(this);
          count++;
          return result;
        };
      }
      window.renderedDraws = () => {
        for (const gl of contexts) {
          if (gl.canvas.isConnected && gl.canvas.clientWidth && !gl.isContextLost()) return count;
        }
        return 0;
      };
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !navigator.gpu && window.renderedDraws() > 0, null, { timeout: 90000 });
    const start = await page.evaluate(() => window.renderedDraws());
    await page.mouse.move(310, 170);
    await page.mouse.down();
    await page.mouse.move(370, 198, { steps: 3 });
    await page.mouse.up();
    await page.waitForFunction(first => window.renderedDraws() > first, start, { timeout: 45000 });
  } finally {
    await page.close();
  }
}

async function main() {
  const browser = await chromium.launch({
    channel: process.platform === 'win32' ? 'msedge' : 'chrome',
    chromiumSandbox: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    for (const file of scenes) {
      if (!lstatSync(file).isFile()) throw Error('Expected regular file ' + file);
      const html = readFileSync(file, 'utf8');
      if (!/navigator\s*\.\s*gpu|requestAdapter\s*\(/.test(html)) continue;
      console.log('Testing', file);
      await check(browser, html);
      console.log('WebGL 2 draw calls detected before and after drag');
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
