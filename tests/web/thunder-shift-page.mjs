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

export async function garage(t, { width = 640, height = 360, init, measured = false, help = true, touch = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...(touch && { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }) });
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
  // Since 1.0.15 the player drives alone. Most tests drive with the help that Setup offers.
  if (help) await run('(cfg.helper=1,cfg.auto=true)');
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
// The story opens from the home button; from then on the test moves time itself.
export const story = async (page, run, save) => {
  await run(`(cfg.autoGfx=false,cfg.quality=0,cfg.tale=${JSON.stringify(save || null)},menu('home'))`);
  await until(page, "state==='home'&&hits.some(h=>h.id==='bay')"); await press(page, run, 'bay');
  await until(page, "roam.on&&tale.on&&!market.busy&&state==='race'"); await run('(tick=()=>{},0)');
};
// A mission starts at once, without driving into its light. A picture without
// words before it is skipped with the player's own button; scenes in which somebody speaks are played.
const wordless = ['m02', 'm03', 'm05', 'm10', 'm14'];
export const mission = async (run, id) => {
  assert.equal(await run(`(tale.m&&tale.m.id==='${id}'?0:(tale.next='${id}',marketStart()),state='race',tale.m.id)`), id);
  if (!wordless.includes(id)) return;
  for (let i = 0; i < 20 && await run("tale.phase==='before'"); i++) await run("(()=>{if(tale.hold)tale.hold=null,tale.black=0;for(let i=0;i<15;i++)tale.tick(.05);if(tale.phase==='before')menu('taleSkip');return 0})()");
  assert.notEqual(await run('tale.phase'), 'before');
};
export const upTo = n => ({ done: Array.from({ length: n }, (_, i) => 'm' + String(i).padStart(2, '0')) });
export const go = (cond, limit = 50000, each = '') => `(async()=>{const o={said:[],km:0,seconds:0,late:0},start=performance.now();let x=me.X,z=me.Z,was='';o.why='too slow';
  while(performance.now()-start<${limit}){for(let i=0;i<3;i++){update(1/60);time+=1/60}ttl=max(0,ttl-.05);if(!ttl)toast='';o.seconds+=.05;camera(1/20);roam.tick(1/20);${each};
    if(!tale.scene&&!tale.hold)o.km+=hypot(me.X-x,me.Z-z)/1000;x=me.X;z=me.Z;const n=tale.voices.now;if(n&&n.id!==was){was=n.id;o.said.push(n.id)}
    if(${cond}){o.why='';break}await new Promise(f=>setTimeout(f,6))}o.clock=tale.clock;return o})()`;
