// Serve Thunder Shift to a real browser and give tests a way into its private scope.
import { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const file = new URL('../../games/thunder-shift/index.html', import.meta.url);
const marker = '/*RUN*/';
const source = readFileSync(file, 'utf8');
assert.equal(source.split(marker).length, 2, 'the page needs one start marker');
// Expose the page's private scope to the test, in the served copy only.
const body = source.replace(marker, 'window.probe=code=>eval(code);\n' + marker);

let browser;
before(async () => {
  browser = await chromium.launch({
    channel: process.env.PLAYTEST_CHANNEL,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
});
after(() => browser?.close());

export async function garage(t, { width = 640, height = 360, init, measured = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' || (m.type() === 'warning' && !/ReadPixels/.test(m.text()))) errors.push(m.text());
  });
  if (init) await page.addInitScript(init);
  await page.route('http://game.test/', route => route.fulfill({ contentType: 'text/html', body }));
  await page.goto('http://game.test/');
  await page.waitForFunction(() => document.getElementById('loading').hidden);
  const run = code => page.evaluate(c => window.probe(c), code);
  // The first start times this machine. Tests need the same graphics level everywhere instead.
  if (!measured) await run('(cfg.gfx=null,pace.step=pace.top,scaleRes=1)');
  await run("(cfg.quality=0,renderSizes(),menu('garage'))");
  await page.waitForFunction(() => window.probe("hits.length>0&&state==='garage'"));
  return { page, run, errors };
}
export const until = (page, code) => page.waitForFunction(c => window.probe(c), code);
export async function press(page, run, id) {
  const spot = await run(`hits.find(h=>h.id===${JSON.stringify(id)})`);
  assert.ok(spot, id + ' is on screen');
  await page.mouse.click(spot.x, spot.y);
}
