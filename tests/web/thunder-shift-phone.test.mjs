// Speed work: skipping unseen geometry must not change the picture, and Auto graphics must settle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage } from './thunder-shift-page.mjs';

const still = '(tick=()=>{},0)';
// The step aside that smooths edges is off here: it alone moves 2 % of the pixels between two equal pictures.
const race = (route, sky) => `(()=>{cfg.autoGfx=false;cfg.quality=1;cfg.mode=1;cfg.route=${route};cfg.sky=${sky};cfg.blur=false;cfg.steady=false;build(true);renderSizes();
  launch();if(pending){pending.fn();pending=null}state='race';countTime=0;for(let i=0;i<30;i++)update(1/30)})()`;

for (const [route, sky] of [[0, 0], [1, 1], [2, 2], [3, 0]]) {
  test(`skipping unseen geometry leaves the picture alone, route ${route}`, async t => {
    const { run, errors } = await garage(t, { width: 480, height: 270 });
    await run(still);
    await run(race(route, sky));
    for (const at of [0.1, 0.45, 0.8]) {
      const r = await run(`(()=>{me.s=${at}*length;update(.001);for(let i=0;i<20;i++)camera(.05);
        const keep=inSight,shot=()=>{coatKey='';rearTurn=0;paintWorld();const b=new Uint8Array(renderW*renderH*4);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneRT.fbo);gl.readPixels(0,0,renderW,renderH,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return b};
        shot();let kept=0,all=0;inSight=(...a)=>{const v=keep(...a);all++;kept+=v;return v};const a=shot();
        inSight=()=>true;const b=shot();inSight=keep;
        let off=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)off++;
        return {off:off/(a.length/4),kept:kept/all}})()`);
      assert.ok(r.off < 0.0005, `${at}: ${(r.off * 100).toFixed(3)}% of pixels differ`);
      assert.ok(r.kept < 0.95, `${at}: skipped only ${1 - r.kept}`);
    }
    assert.deepEqual(errors, []);
  });
}

test('auto graphics steps down on a slow phone, up on a fast one, and respects a 30 Hz screen', async t => {
  const { run } = await garage(t);
  await run(still);
  const feed = (cost, frames) => run(`(()=>{const cost=${cost};for(let i=0;i<${frames};i++)pacing(cost(pace.step));return pace.step})()`);
  const begin = () => run('(cfg.autoGfx=true,cfg.gfx={on:"test",step:5,ceil:5},pace.top=5,gfxStart(),pace.step)');
  assert.equal(await begin(), 5);
  assert.equal(await feed('s=>1/60', 2000), 5);
  await begin();
  assert.equal(await feed('s=>.007+.005*s', 2000), 2);
  assert.deepEqual(await run('[cfg.quality,scaleRes]'), [0, 0.8]);
  await begin();
  assert.equal(await feed('s=>.11', 27), 0, 'a very slow phone is relieved within seconds');
  await begin();
  assert.equal(await feed('s=>1/30', 3000), 5, 'a capped screen keeps its detail');
  await run('(cfg.gfx={on:"test",step:2,ceil:2},gfxStart())');
  assert.equal(await feed('s=>1/60', 3000), 3, 'climbs one step per race');
  assert.equal(await run('(pace.sum=0,pace.n=0,pacing(2),pace.n)'), 0);
});

test('the graphics setting cycles through Auto and three fixed levels', async t => {
  const { run } = await garage(t);
  await run(still);
  assert.equal(await run('cfg.autoGfx'), true);
  assert.deepEqual(await run("[1,2,3,4].map(()=>(menu('details'),cfg.autoGfx?'auto':cfg.quality))"), [0, 1, 2, 'auto']);
});

test('shadows and reflections use the light copy, dents included', async t => {
  const { run } = await garage(t);
  await run(still);
  const r = await run('[homeCar.b.length,homeCar.lite.b.length]');
  assert.ok(r[1] < r[0] * 0.15, r.join());
  await run(race(3, 0));
  await run('(me.chassis.hits.push({side:1,end:1,along:true,crush:1}),me.chassis.revision=1,camera(.03),paintWorld())');
  // The dent is spread over the next pictures: about a hundred at most.
  await run('(()=>{for(let i=0;i<100&&homeCar.lite.damageRevision!==1;i++)prepare()})()');
  assert.equal(await run('homeCar.lite.damageRevision'), 1);
});

test('the first start picks a level that fits the device', async t => {
  const { run } = await garage(t);
  await run(still);
  // Milliseconds per frame at each step, relative to the lowest one, as measured on one machine.
  const pick = (ms, from, top, goal) => run(`(()=>{const w=[1,1.4,1.9,2.5,5.4,7.6,10.3,16],seen=[];const s=pickStep(i=>(seen.push(i),${ms}*w[i]),${from},${top},${goal});return [s,seen.length]})()`);
  const cases = [['gaming PC', .3, 5, 7, 8.5, 7], ['plain laptop', 1.4, 5, 7, 8.5, 4], ['old laptop', 3.2, 5, 7, 8.5, 3],
    ['new phone', .5, 4, 6, 7, 6], ['mid phone', 1.1, 4, 6, 7, 4], ['weak phone', 4, 4, 5, 7, 1], ['very weak phone', 40, 4, 3, 7, 0]];
  for (const [name, ms, from, top, goal, want] of cases) {
    const [step, tries] = await pick(ms, from, top, goal);
    assert.equal(step, want, name);
    assert.ok(tries <= 5, `${name}: ${tries} tries`);
  }
});

test('a new device is measured once, then remembered', async t => {
  // An older save with a fixed level is switched to Auto one time.
  const init = `if(!localStorage.getItem('apextide.offline.4'))localStorage.setItem('apextide.offline.4',JSON.stringify({autoGfx:false,quality:2,hdBuild:2,ironHarbor:1}))`;
  const { page, run, errors } = await garage(t, { init, measured: true });
  const first = await run('[cfg.autoGfx,cfg.gfx.on===gfxDevice(),cfg.gfx.step===pace.step]');
  assert.deepEqual(first, [true, true, true]);
  assert.equal(await run("JSON.parse(localStorage.getItem('apextide.offline.4')).gfx.on===gfxDevice()"), true);
  await run("(cfg.gfx.step=2,cfg.gfx.ceil=2,save())");
  await page.reload();
  await page.waitForFunction(() => document.getElementById('loading').hidden);
  assert.deepEqual(await run('[cfg.gfx.step,pace.step,cfg.quality,scaleRes]'), [2, 2, 0, 0.8]);
  // The save moved to another machine: measure again.
  await run("(cfg.gfx.on='another computer',cfg.gfx.ceil=2,save())");
  await page.reload();
  await page.waitForFunction(() => document.getElementById('loading').hidden);
  assert.deepEqual(await run('[cfg.gfx.on===gfxDevice(),cfg.gfx.ceil===pace.top]'), [true, true]);
  assert.deepEqual(errors, []);
});

test('story scenes adapt too, and the lowest level rests the costly light', async t => {
  const { run, errors } = await garage(t);
  await run('(window.realTick=tick,0)');
  await run(still);
  await run('(()=>{playChapter(1);if(pending){pending.fn();pending=null}})()');
  assert.equal(await run('state'), 'scene');
  await run(`(()=>{const realTick=window.realTick;cfg.autoGfx=true;gfxStep(pace.top);last=0;let now=1000;for(let i=0;i<60;i++){now+=110;const keep=paintWorld;paintWorld=()=>{};try{realTick(now)}finally{paintWorld=keep}}})()`);
  assert.equal(await run('pace.step'), 0);
  assert.deepEqual(await run('[lean(),lightEnabled(),cfg.gi,cfg.bloom]'), [true, false, true, true]);
  await run('(camera(.03),paintWorld())');
  await run('gfxStep(3)');
  assert.deepEqual(await run('[lean(),lightEnabled()]'), [false, true]);
  assert.deepEqual(errors, []);
});

test('a dry road at noon saves the mirror pass, a wet one keeps it', async t => {
  const { run } = await garage(t);
  await run(still);
  const passes = await run(`[0,1,2].map(sky=>{cfg.autoGfx=false;cfg.sky=sky;cfg.quality=1;renderSizes();cfg.mode=0;launch();state='race';countTime=0;let n=0;const real=mesh;
    mesh=function(...a){if(reflecting)n++;return real.apply(this,a)};time+=1;camera(.03);paintWorld();mesh=real;return n>0})`);
  assert.deepEqual(passes, [true, false, true]);
});

test('a phone screen of 90 calls settles on an even 45 before the picture gives', async t => {
  const { run } = await garage(t, { touch: true, width: 844, height: 390 });
  await run(still);
  assert.equal(await run('handheld'), true);
  const begin = () => run("(cfg.autoGfx=true,cfg.gfx={on:'test',step:4,ceil:5},pace.top=5,pace.T=1/90,pace.skip=1,gfxStart(),pace.step)");
  const feed = (cost, n = 1500) => run(`(()=>{const cost=${cost};for(let i=0;i<${n};i++)pacing(Math.ceil(cost(pace.step)*90/every()-.01)*every()/90);return [pace.step,pace.half]})()`);
  await begin();
  assert.deepEqual(await feed('s=>.008'), [5, 0], 'a quick phone keeps every call');
  await begin();
  assert.deepEqual(await feed('s=>.016'), [4, 1], 'the picture stays as it was');
  assert.equal(await run('(gfxStart(),pace.half)'), 1, 'the next drive starts calm');
  assert.deepEqual(await feed('s=>.016+.003*s'), [2, 1], 'then the picture gives until the rhythm is even');
  assert.deepEqual(await run('(pace.T=1/60,gfxStart(),[pace.half,every()])'), [0, 1], 'another screen starts afresh');
});

test('the instrument sheet shrinks with the graphics step while driving, and only then', async t => {
  const { run } = await garage(t, { touch: true, width: 844, height: 390 });
  await run(still);
  await run("(cfg.autoGfx=true,cfg.route=0,build(true),launch(),pending&&(pending.fn(),pending=null),state='race',0)");
  const wide = s => run(`(gfxStep(${s}),drawHUD(),[pad.width,g.getTransform().a*W])`);
  await run('(pace.top=5,0)');
  for (const [step, cap] of [[0, 1280], [1, 1280], [2, 1450], [4, 1700]]) {
    const [w, drawn] = await wide(step);
    assert.ok(w <= cap && w > cap * 0.98 || w === Math.round(844 * Math.max(1, await run('px'))), `step ${step}: ${w}`);
    assert.ok(Math.abs(drawn - w) < 2, 'the drawing fills the sheet');
  }
  await run("(gfxStep(0),drawHUD(),0)");
  assert.ok(await run("(state='pause',drawHUD(),pad.width)") > 1600, 'menus stay sharp');
});

test('the unpacked pictures leave memory and come back when the card forgets them', async t => {
  const { run, page, errors } = await garage(t);
  assert.equal(await run('soft'), false);
  assert.ok(await run('Object.values(mats).every(m=>m.bytes===null)'));
  await run("(window.__lose=gl.getExtension('WEBGL_lose_context'),__lose.loseContext(),0)");
  await page.waitForFunction(() => window.probe('soft&&!unpacking'));
  assert.ok(await run('Object.values(mats).every(m=>m.bytes.length===m.w*m.h*4)'));
  await run('(drawHUD(),paintWorld(),0)');
  await run('(__lose.restoreContext(),0)');
  await page.waitForFunction(() => window.probe('!soft&&!unpacking&&!!texBank.asphalt'));
  assert.ok(await run('Object.values(mats).every(m=>m.bytes===null)'));
  assert.equal(await run('(time+=1,camera(.03),paintWorld(),gl.getError())'), 0);
  assert.deepEqual(errors, []);
});
