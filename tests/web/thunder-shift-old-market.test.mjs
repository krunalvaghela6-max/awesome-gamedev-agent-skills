// Old Market: a closed loop of narrow streets with its own light, shader and reflections.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

const enter = async (page, run) => {
  await run("menu('home')");
  await until(page, "state==='home'&&hits.some(h=>h.id==='market')");
  await press(page, run, 'market');
  await until(page, "market.on&&!market.busy&&market.page==='cars'&&hits.some(h=>h.id==='launch')");
  await run('(tick=()=>{},0)');
  await press(page, run, 'launch');
  assert.equal(await run('state'), 'race');
};
const saved = "JSON.parse(localStorage.getItem(saveName)||'{}')";
const choice = 'JSON.stringify([cfg.route,cfg.sky,cfg.mode,cfg.laps,cfg.car,cfg.cam])';

test('the home button opens the street and it draws without errors', async t => {
  const { page, run, errors } = await garage(t);
  await enter(page, run);
  const made = await run(`({pieces:Object.keys(market.tiles).length,places:lap.length,lamps:market.posts.filter(l=>l.k===1).length,
    whole:Object.values(market.tiles).every(o=>o.pieces.length&&o.pieces.every(p=>p.buf&&p.bytes>0)),long:length})`);
  assert.equal(made.pieces, 20, 'twenty different stretches of street');
  assert.equal(made.places, 60);
  assert.ok(made.lamps >= 30, made.lamps + ' street lamps');
  assert.ok(made.whole);
  assert.equal(Math.round(made.long), 2100, 'a lap of 2.1 km');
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
  const light = `(blank=>{cfg.autoGfx=false;cfg.quality=0;scaleRes=1;renderSizes();marketPut(24);time=9;camera(1);
    const draw=marketDraw;if(blank)marketDraw=b=>{if(!reflecting)draw(b)};paintWorld();marketDraw=draw;
    const w=renderW,h=renderH>>2,px=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneRT.fbo);
    const half=gl.getError()||0;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,h>>1,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
    let s=0;for(let i=0;i<px.length;i+=4)s+=px[i]+px[i+1]+px[i+2];return s/(w*h)})`;
  assert.equal(await run('(renderSizes(),canMirror)'), true);
  const full = await run(light + '(false)'), dull = await run(light + '(true)');
  assert.ok(full > dull + 1, `${full} with reflections, ${dull} without`);
});

test('the loop closes on itself and stays two narrow lanes wide', async t => {
  const { page, run, errors } = await garage(t);
  await enter(page, run);
  const seam = await run(`[0,.7,3].map(d=>{const a=road(length+d,1),b=road(d,1);return Math.max(abs(a.x-b.x),abs(a.z-b.z),abs(sin(a.a-b.a)))})`);
  for (const gap of seam) assert.ok(gap < 1e-6, 'seam ' + gap);
  // No two parts of the loop come near each other, so no house can stand in another street.
  const near = await run(`(()=>{let least=1e9;for(let i=0;i<path.length;i+=6)for(let j=i+6;j<path.length;j+=6){const d=min(j-i,path.length-j+i)*ds;if(d>90)least=min(least,hypot(path[i].x-path[j].x,path[i].z-path[j].z))}return least})()`);
  assert.ok(near > 40, 'nearest other street ' + near + ' m');
  assert.ok(await run('lane<4&&max(...path.map(p=>abs(p.k)))<.03'));
  assert.deepEqual(errors, []);
});

test('leaving brings back every choice and the street is never saved', async t => {
  const { page, run, errors } = await garage(t);
  await run("(cfg.route=1,cfg.sky=0,cfg.mode=0,cfg.car=3,cfg.own=[3],cfg.cam=0,build(),chooseVehicle(),save())");
  const before = await run(choice), spec = await run('JSON.stringify(cfg.spec)');
  await enter(page, run);
  await run('save()');
  assert.deepEqual(await run(`[${saved}.route,${saved}.mode,${saved}.car]`), [1, 0, 3]);
  await run("menu('pause')");
  assert.equal(await run('state'), 'pause');
  await run("menu('launch')");
  assert.deepEqual(await run('[state,market.on,round(me.s)]'), ['race', true, -13]);
  await run("(menu('pause'),menu('home'))");
  assert.deepEqual(await run('[state,market.on,route]'), ['home', false, 1]);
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
