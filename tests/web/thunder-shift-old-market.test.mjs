// Old Market: one bent street that repeats, with its own light, shader and reflections.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

const enter = async (page, run) => {
  await run("menu('home')");
  await until(page, "state==='home'&&hits.some(h=>h.id==='market')");
  await press(page, run, 'market');
  await until(page, "market.on&&!market.busy&&state==='race'");
  await run('(tick=()=>{},0)');
};
const saved = "JSON.parse(localStorage.getItem(saveName)||'{}')";
const choice = 'JSON.stringify([cfg.route,cfg.sky,cfg.mode,cfg.laps,cfg.car,cfg.cam])';

test('the home button opens the street and it draws without errors', async t => {
  const { page, run, errors } = await garage(t);
  await enter(page, run);
  const made = await run(`({pieces:sectors.length,designs:houses.length,lamps:bulbs.filter(l=>l.R===30).length,
    whole:sectors.every(o=>o.mixBuf&&o.buf&&o.parts[0]>0&&o.parts[0]<=o.parts[1]&&o.parts[2]===o.b.length/10),long:length})`);
  assert.equal(made.pieces, 20);
  assert.ok(made.designs >= 12, 'at least twelve building designs');
  assert.equal(made.lamps, 9, 'a street lamp every 35 metres');
  assert.ok(made.whole);
  assert.ok(made.long > 300 && made.long < 330, made.long + ' m');
  for (const level of [0, 1, 2]) for (const cam of [0, 1, 2]) {
    const err = await run(`(()=>{cfg.autoGfx=false;cfg.quality=${level};scaleRes=.4;renderSizes();cfg.cam=${cam};while(gl.getError());time+=.02;camera(.02);paintWorld();drawHUD();return gl.getError()})()`);
    assert.equal(err, 0, `level ${level}, camera ${cam}`);
  }
  assert.deepEqual(errors, []);
});

test('the road lies wet and mirrors the lamps, even on the fastest level', async t => {
  const { page, run } = await garage(t);
  await enter(page, run);
  // Compare the road with and without what the mirror holds.
  const light = `(blank=>{cfg.autoGfx=false;cfg.quality=0;scaleRes=1;renderSizes();me.s=24;me.speed=0;time=9;camera(1);
    const draw=marketDraw;if(blank)marketDraw=b=>{if(!reflecting)draw(b)};paintWorld();marketDraw=draw;
    const w=renderW,h=renderH>>2,px=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneRT.fbo);
    const half=gl.getError()||0;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,h>>1,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
    let s=0;for(let i=0;i<px.length;i+=4)s+=px[i]+px[i+1]+px[i+2];return s/(w*h)})`;
  assert.equal(await run('(renderSizes(),canMirror)'), true);
  const full = await run(light + '(false)'), dull = await run(light + '(true)');
  assert.ok(full > dull + 1, `${full} with reflections, ${dull} without`);
});

test('the street joins its own start and drives on for ever', async t => {
  const { page, run, errors } = await garage(t);
  await enter(page, run);
  const seam = await run(`[0,.7,3].map(d=>{const a=road(length+d,1),b=road(d,1);return Math.max(abs(a.x-b.x),abs(a.z-b.z-lapZ),abs(sin(a.a-b.a)))})`);
  for (const gap of seam) assert.ok(gap < 1e-6, 'seam ' + gap);
  const out = await run(`(()=>{let wide=0,jump=0,last=null;const hand=buttons();
    for(let i=0;i<60*20;i++){update(1/60,hand);time+=1/60;wide=max(wide,abs(me.x));const q=road(me.s,me.x);if(last)jump=max(jump,abs(hypot(q.x-last.x,q.z-last.z)-me.speed/60));last=q}
    return {laps:me.s/length,wide,jump,state,loss:me.chassis?.loss||0}})()`);
  assert.ok(out.laps > 3, out.laps + ' lengths');
  assert.ok(out.wide < 2.2, 'auto drive stays on the road: ' + out.wide);
  assert.ok(out.jump < 0.1, 'no jump at the seam: ' + out.jump);
  assert.equal(out.state, 'race');
  // A wandering hand touches the kerb but never stops the car, breaks it or reaches a wall.
  const wild = await run(`(()=>{let wide=0,slow=0;for(let i=0;i<60*12;i++){update(1/60,{...buttons(),axis:sin(i/50)});time+=1/60;wide=max(wide,abs(me.x));if(i>90&&me.speed<8)slow++}return {wide,slow,loss:me.chassis?.loss||0}})()`);
  assert.ok(wild.wide < 2.6 && wild.slow === 0, JSON.stringify(wild));
  assert.ok(wild.loss < 0.2, 'little damage: ' + wild.loss);
  assert.deepEqual(errors, []);
});

test('leaving brings back every choice and the street is never saved', async t => {
  const { page, run, errors } = await garage(t);
  await run("(cfg.route=1,cfg.sky=0,cfg.mode=0,cfg.car=3,cfg.cam=0,build(),chooseVehicle(),save())");
  const before = await run(choice), spec = await run('JSON.stringify(cfg.spec)');
  await enter(page, run);
  await run('save()');
  assert.deepEqual(await run(`[${saved}.route,${saved}.mode,${saved}.car]`), [1, 0, 3]);
  await run("menu('pause')");
  assert.equal(await run('state'), 'pause');
  await run("menu('launch')");
  assert.deepEqual(await run('[state,market.on,round(me.s)]'), ['race', true, 6]);
  await run("(menu('pause'),menu('home'))");
  assert.deepEqual(await run('[state,market.on,route,lapZ]'), ['home', false, 1, 0]);
  assert.equal(await run(choice), before);
  assert.equal(await run('JSON.stringify(cfg.spec)'), spec);
  assert.equal(await run("(launch(),state='race',countTime=0,time+=1,camera(.03),paintWorld(),gl.getError())"), 0);
  assert.deepEqual(errors, []);
});

test('losing the graphics chip leads home instead of crashing', async t => {
  const { page, run } = await garage(t);
  await enter(page, run);
  await run("(window.__lose=gl.getExtension('WEBGL_lose_context'),__lose.loseContext(),0)");
  await until(page, "soft&&!market.on&&state==='home'");
  assert.notEqual(await run('cfg.route'), 4);
  await run("menu('market')");
  assert.equal(await run('market.on'), false, 'without WebGL the street stays closed');
});
