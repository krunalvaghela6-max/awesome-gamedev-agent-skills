// Drive the Thunder Shift showcase in the real page, including the ways a film gets interrupted.
import test, { before, after } from 'node:test';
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

async function garage(t, { width = 640, height = 360, init } = {}) {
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
  await run("(cfg.quality=0,renderSizes(),menu('garage'))");
  await page.waitForFunction(() => window.probe("hits.length>0&&state==='garage'"));
  return { page, run, errors };
}
const until = (page, code) => page.waitForFunction(c => window.probe(c), code);
async function press(page, run, id) {
  const spot = await run(`hits.find(h=>h.id===${JSON.stringify(id)})`);
  assert.ok(spot, id + ' is on screen');
  await page.mouse.click(spot.x, spot.y);
}
// Hold the frame loop so each test chooses the moment that is drawn.
const freeze = 'tick=()=>{}';
const draw = at => `(()=>{show.t=${at};camera(0);paintWorld();drawHUD();const p=new Uint8Array(renderW*renderH*4);
 gl.readPixels(0,0,renderW,renderH,gl.RGBA,gl.UNSIGNED_BYTE,p);let h=0,lit=0;
 for(let i=0;i<p.length;i+=4){const v=p[i]+p[i+1]+p[i+2];h=(Math.imul(h,31)+v)|0;if(v>150)lit++}
 return {h,lit:lit/(renderW*renderH),err:gl.getError()}})()`;

test('every look in every chapter draws its own picture without errors', async t => {
  const { run, errors } = await garage(t);
  await run(freeze);
  await run('openShow()');
  assert.equal(await run('state'), 'showcase');
  assert.ok(Math.abs(await run('showEnd') - 49) < 0.05);
  const seen = new Set();
  for (const at of await run('showBeats.map(b=>b.at+b.len*.8)')) {
    const frame = await run(draw(at));
    assert.equal(frame.err, 0);
    assert.ok(frame.lit > 0.03, `something is lit at ${at}`);
    seen.add(frame.h);
  }
  assert.equal(await run('showChapters.length'), 11);
  assert.equal(seen.size, await run('showBeats.length'));
  // The code panel must point at a real line of the running shader.
  assert.deepEqual(await run('showChapters.filter(c=>!c.lines[c.line].s.includes(c.code)).map(c=>c.id)'), []);
  assert.deepEqual(errors, []);
});

test('all six cars open, and the polygon count is the real one', async t => {
  const { run, errors } = await garage(t);
  await run(freeze);
  for (let car = 0; car < 6; car++) {
    await run(`(cfg.car=${car},chooseVehicle(),openShow())`);
    assert.equal(await run('show.tris'), await run('makeCar(cfg.car,cfg.spec[cfg.car],true).length/30'));
    assert.equal((await run(draw(20))).err, 0);
    await run('closeShow()');
  }
  assert.deepEqual(errors, []);
});

test('buttons, keys and gestures work, and leaving restores the garage', async t => {
  const { page, run, errors } = await garage(t);
  await run('orbit=.4');
  const saved = await run('JSON.stringify(cfg)');
  await press(page, run, 'showcase');
  await until(page, "state==='showcase'&&hits.length>0");
  await page.keyboard.press('Space');
  assert.equal(await run('show.paused'), true);
  const step = () => run('showStep(show.t)');
  await run('showSeek(3)');
  await page.keyboard.press('ArrowRight');
  assert.equal(await step(), 4);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await step(), 3);

  // Pointer events are sent directly so slow test rendering cannot stretch the timing.
  const swipe = (path, ms) => run(`(()=>{const now=performance.now.bind(performance);let shift=0;performance.now=()=>now()+shift;
   const e=(x,y,type)=>({pointerId:7,pointerType:'touch',button:0,clientX:x,clientY:y,type,preventDefault(){}});const p=${JSON.stringify(path)};
   down(e(...p[0],'pointerdown'));for(const q of p.slice(1))motion(e(...q,'pointermove'));shift=${ms};up(e(...p[p.length-1],'pointerup'));delete performance.now;
   return {yaw:show.yaw,paused:show.paused,step:showStep(show.t)}})()`);
  assert.deepEqual(await swipe([[400, 150], [330, 151], [260, 152]], 90), { yaw: 0, paused: true, step: 4 });
  const orbit = await swipe([[400, 150], [330, 151], [260, 152]], 900);
  assert.equal(orbit.step, 4);
  assert.ok(Math.abs(orbit.yaw) > 0.5 && orbit.paused);
  assert.equal((await swipe([[300, 150]], 60)).paused, false);

  await run('scaleRes=.7');
  await page.keyboard.press('Escape');
  assert.deepEqual(await run('[state,orbit,scaleRes,show]'), ['garage', 0.4, 1, null]);
  assert.equal(await run('JSON.stringify(cfg)'), saved);
  assert.deepEqual(errors, []);
});

test('the film stops at the end and replays', async t => {
  const { page, run } = await garage(t);
  await run('(openShow(),show.t=showEnd-.05)');
  await until(page, 'show.done');
  assert.equal(await run('show.t'), await run('showEnd'));
  await page.keyboard.press('Space');
  assert.ok(await run('!show.done&&!show.paused&&show.t<5'));
});

test('muting cuts sounds that are already playing', async t => {
  const { run } = await garage(t);
  await run(freeze);
  await run("(unlock(),openShow(),showSound('final'))");
  assert.equal(await run('!!showBus'), true);
  await run("menu('sound')");
  assert.deepEqual(await run('[cfg.sound,showBus]'), [false, null]);
  await run("showSound('water')");
  assert.equal(await run('showBus'), null);
});

test('losing the graphics context returns to the garage', async t => {
  const { page, run } = await garage(t);
  await run('(openShow(),window.lost=gl.getExtension("WEBGL_lose_context"),lost.loseContext())');
  await until(page, "state==='garage'&&soft");
  assert.equal(await page.locator('#error').isHidden(), true);
  await run('lost.restoreContext()');
  await until(page, '!soft');
  await run('(openShow(),show.paused=true)');
  assert.equal(await run('state'), 'showcase');
  assert.equal((await run(draw(20))).err, 0);
});

test('a drawing failure ends the film, not the game', async t => {
  const { page, run } = await garage(t);
  await run("(openShow(),paintShow=()=>{throw Error('no memory')})");
  await until(page, "state==='garage'");
  assert.equal(await run('error'), false);
  assert.equal(await page.locator('#error').isHidden(), true);
});

test('a phone in portrait sees the whole car and every control', async t => {
  const { run } = await garage(t, { width: 390, height: 844 });
  await run(freeze);
  assert.ok(await run("hits.some(h=>h.id==='showcase')"));
  await run('openShow()');
  for (const id of ['paint', 'mesh', 'maps', 'light', 'passes', 'full', 'final']) {
    const out = await run(`(()=>{const i=showChapters.findIndex(c=>c.id==='${id}');show.t=showStarts[i]+showChapters[i].len*.6;camera(0);let n=0;
     for(const x of [-1.1,1.1])for(const y of [.05,1.3])for(const z of [-2.5,2.5]){const p=project(x,y,z);if(p[0]<0||p[0]>W||p[1]<0||p[1]>H)n++}return n})()`);
    assert.equal(out, 0, id);
  }
  await run('drawHUD()');
  assert.ok(await run("hits.some(h=>h.id==='showCode')"));
  assert.deepEqual(await run('hits.filter(h=>h.x-h.w/2<-2||h.x+h.w/2>W+2||h.y+h.h/2>H).map(h=>h.id)'), []);
});

test('without WebGL the garage explains instead of opening it', async t => {
  const { page, run } = await garage(t, {
    init: () => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind === 'webgl' ? null : real.call(this, kind, ...rest); };
    },
  });
  assert.equal(await run("hits.some(h=>h.id==='showcase')"), false);
  await page.keyboard.press('KeyV');
  assert.deepEqual(await run('[state,toast]'), ['garage', 'The showcase needs WebGL graphics']);
});
