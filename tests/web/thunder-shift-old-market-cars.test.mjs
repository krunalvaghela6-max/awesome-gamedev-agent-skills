// Old Market, Phase 2: four story cars with their own numbers, handling, voices, screens and best laps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

const enter = async (page, run, car = 0) => {
  await run(`(marketOpen(${car}),0)`);
  await until(page, "market.on&&!market.busy&&state==='race'");
  await run('(tick=()=>{},0)');
};
// Drive with fixed steps; nothing is drawn.
const drive = (code, frames, dt = '1/60') => `for(let i=0;i<${frames};i++){${code};update(${dt});time+=${dt}}`;

test('every car reaches the numbers of the plan', async t => {
  const { run } = await garage(t);
  const table = await run(`storyCars.map(P=>{const c=freshCar(),o={gas:1,brake:0,hand:false,boost:false,grip:1,slip:P.slip},dt=1/240;let t=0,h=0;
    while(t<P.sprint*8+20){c.steer=clamp(-c.r*.5+c.v*.02,-.2,.2);carStep(c,P,o,dt);t+=dt;if(!h&&c.u>=100/3.6)h=t}
    return {id:P.id,h,top:c.u*3.6,drive:P.drive,kg:P.m}})`);
  const plan = { monsoon: [3.1, 330], silver: [5.2, 255], hatch: [8.5, 185], van: [12.5, 150] };
  for (const c of table) {
    const [sprint, top] = plan[c.id];
    assert.ok(Math.abs(c.h / sprint - 1) < 0.04, `${c.id} 0 to 100 in ${c.h}`);
    assert.ok(Math.abs(c.top / top - 1) < 0.03, `${c.id} top speed ${c.top}`);
  }
  assert.deepEqual(table.map(c => c.drive), ['All wheels', 'Rear wheels', 'Front wheels', 'Rear wheels']);
});

test('easy driving takes each car round a clean lap at its own pace', async t => {
  const { page, run, errors } = await garage(t);
  await enter(page, run);
  const laps = await run(`storyCars.map((P,i)=>{market.car=i;chooseVehicle();marketStart();market.hits=0;let lean=0,n=0,wide=0;while(!market.last&&n++<60*130){update(1/60);time+=1/60;lean=max(lean,abs(me.sway[0]));wide=max(wide,abs(me.x))}return {t:market.last,hits:market.hits,lean:lean*57.3,wide}})`);
  const [monsoon, silver, hatch, van] = laps;
  for (const l of laps) { assert.equal(l.hits, 0, 'no wall was touched'); assert.ok(l.wide < 2.6, 'stays on the road ' + l.wide); }
  assert.ok(monsoon.t > 50 && monsoon.t + 3 < silver.t && silver.t + 3 < hatch.t && hatch.t + 3 < van.t && van.t < 100, laps.map(l => l.t).join(' '));
  assert.ok(monsoon.lean < silver.lean && silver.lean < hatch.lean && hatch.lean * 1.4 < van.lean, 'the van leans most: ' + laps.map(l => l.lean).join(' '));
  assert.deepEqual(errors, []);
});

test('the four cars answer the same wheel in different ways', async t => {
  const { page, run } = await garage(t);
  await enter(page, run);
  // Full gas and full lock on open ground, no help and no walls.
  const turn = await run(`storyCars.map(P=>{const c=freshCar(),dt=1/240;c.u=14;c.w=c.w.map(()=>c.u/P.R);c.gear=1;let slide=0;
    for(let i=0;i<240*2.2;i++){c.steer=.20;carStep(c,P,{gas:1,brake:0,hand:false,boost:false,grip:1,slip:.5},dt);slide=max(slide,abs(atan2(c.v,max(3,c.u))))}return {slide,f:c.slipF,r:c.slipR}})`);
  const [monsoon, silver, hatch] = turn;
  assert.ok(silver.slide > 0.6, 'the silver coupe steps out: ' + silver.slide);
  assert.ok(hatch.slide < 0.3, 'the hatchback pushes wide instead: ' + hatch.slide);
  assert.ok(monsoon.slide < silver.slide, 'the Monsoon is planted');
});

test('walls hurt but never strand a car, at any frame rate', async t => {
  const { page, run, errors } = await garage(t);
  await enter(page, run, 1);
  for (const dt of ['1/60', '1/24']) {
    const out = await run(`(()=>{cfg.helper=0;cfg.assist=false;marketStart();let wide=0,bad=0;
      for(let i=0;i<20/(${dt});i++){keys.clear();keys.add('KeyW');keys.add(sin(i*${dt}*1.7)>0?'KeyD':'KeyA');if(i%97<30)keys.add('Space');update(${dt});time+=${dt};wide=max(wide,abs(me.x));if(!isFinite(me.X+me.Z+me.a+me.speed))bad++}
      keys.clear();cfg.helper=1;const s=me.s;for(let i=0;i<16/(${dt});i++){update(${dt});time+=${dt}}return {wide,bad,far:me.s-s,loss:me.chassis?.loss||0,state}})()`);
    assert.equal(out.bad, 0);
    assert.ok(out.wide < 3.4, 'inside the kerbs ' + out.wide);
    assert.ok(out.far > 180, `drives on afterwards, ${out.far} m at ${dt}`);
    assert.equal(out.state, 'race');
  }
  assert.deepEqual(errors, []);
});

test('the car screen changes the car, and every car keeps its own best lap', async t => {
  const { page, run, errors } = await garage(t);
  const garageCar = await run('JSON.stringify([cfg.car,cfg.spec])');
  await run("menu('home')");
  await run("(menu('market'),0)"); // no button on the home screen since 1.0.25
  await until(page, "market.on&&!market.busy&&market.page==='cars'&&hits.some(h=>h.id==='pick3')");
  for (const [i, body] of [[1, 13], [2, 12], [3, 14], [0, 6]]) {
    await press(page, run, 'pick' + i);
    await until(page, `market.car===${i}`);
    assert.deepEqual(await run('[bodyID(),homeCar!==null]'), [body, true]);
  }
  await press(page, run, 'pick2');
  await press(page, run, 'launch');
  await run('(tick=()=>{},0)');
  await run(`(()=>{market.lapNo=0;market.lapFrom=elapsed-80.5;marketPut(length-2,-1.62,20);${drive('', 20)}})()`);
  await run("(menu('pause'),drawHUD(),0)");
  const lines = await run("hits.map(h=>h.id).filter(id=>id!=='fullscreen')");
  for (const id of ['pause', 'launch', 'storyCars', 'options', 'home']) assert.ok(lines.includes(id), id + ' in ' + lines);
  await run("menu('home')");
  const kept = JSON.parse(await run('localStorage.getItem(saveName)'));
  assert.ok(Math.abs(kept.oldMarket.hatch - 80.7) < 0.3, 'best lap ' + JSON.stringify(kept.oldMarket));
  assert.equal(kept.oldMarket.monsoon, undefined);
  assert.equal(kept.storyCar, 2);
  assert.equal(await run('JSON.stringify([cfg.car,cfg.spec])'), garageCar);
  assert.deepEqual(errors, []);
});

test('the keys of the plan work here and the old ones stay as they were', async t => {
  const { page, run, errors } = await garage(t);
  await enter(page, run);
  const key = async k => { await page.keyboard.press(k); };
  await key('m'); assert.equal(await run('!!market.map&&cfg.sound'), true);
  await run('drawHUD()');
  await key('m'); assert.equal(await run('!!market.map'), false);
  await key('l'); assert.equal(await run('market.lights'), 0);
  await key('l'); assert.equal(await run('market.lights'), 1);
  const views = [];
  for (let i = 0; i < 5; i++) { await key('c'); views.push(await run('(camera(.02),cfg.cam)')); }
  assert.deepEqual(views, [1, 2, 3, 4, 0]);
  await run(`(marketPut(300,-1.62,25),me.nitro=100,0)`);
  await page.keyboard.down('Shift');
  await run(`(()=>{${drive('', 30)}})()`);
  assert.ok(await run('me.boost&&me.nitro<100'));
  await page.keyboard.up('Shift');
  await page.keyboard.down('Space'); await page.keyboard.down('KeyD');
  await run(`(()=>{${drive('', 12)}})()`);
  assert.equal(await run('me.drift'), true, 'handbrake');
  await page.keyboard.up('Space'); await page.keyboard.up('KeyD');
  await key('Escape'); assert.equal(await run('state'), 'pause');
  await run("menu('home')");
  const before = await run('cfg.sound');
  await key('m'); assert.equal(await run('cfg.sound'), !before, 'M is the sound key again');
  assert.deepEqual(errors, []);
});

test('the camera never leaves the street and opens up with speed', async t => {
  const { page, run } = await garage(t);
  await enter(page, run);
  const out = await run(`(()=>{let far=0,near=9;for(const view of [0,1,2,3,4]){cfg.cam=view;marketPut(-13);${drive("{const q=road(me.s,0);let s=me.s;for(let k=0;k<3;k++){const w=road(s,0);s+=(cam.x-w.x)*w.s+(cam.z-w.z)*w.c}const w=road(s,0);far=max(far,abs((cam.x-w.x)*w.c-(cam.z-w.z)*w.s));near=min(near,cam.y)}", 60 * 14)}}
    const angle=v=>{cfg.cam=0;marketPut(300,-1.62,v);for(let i=0;i<200;i++)camera(1/60);return 2*atan((A<1?A**.635:1)/cam.f)*57.3};return {far,near,slow:angle(0),fast:angle(330/3.6)}})()`);
  assert.ok(out.far < 5, 'widest ' + out.far + ' m from the middle');
  assert.ok(out.near > 0.7);
  assert.ok(Math.abs(out.slow - 62) < 1.5 && Math.abs(out.fast - 78) < 1.5, JSON.stringify(out));
});

test('each engine has its own voice, loops without a click and is quiet elsewhere', async t => {
  const { page, run, errors } = await garage(t);
  const loops = await run(`Object.entries(voices).map(([id,V])=>V.at.flatMap((rpm,i)=>[1,0].map(open=>{const y=engineLoop(V,rpm,open,24000,31+i*7+open),n=y.length;let step=0,e=0,cross=0;for(let k=1;k<n;k++){step=max(step,abs(y[k]-y[k-1]));e+=y[k]*y[k]}
    const amp=f=>{let a=0,b=0;for(let k=0;k<n;k++){a+=y[k]*cos(T*f*k/24000);b+=y[k]*sin(T*f*k/24000)}return hypot(a,b)/n*2},base=n/24000,cycle=rpm/120;let sum=0,mid=0;for(let h=1;h*cycle<5000&&h<220;h++){const m=amp(h*cycle)**2;sum+=m;mid+=m*h*cycle}
    return {id,rpm,open,seam:abs(y[0]-y[n-1])/step,rms:sqrt(e/n),bright:mid/sum}})))`);
  const mean = {};
  for (const [i, list] of loops.entries()) for (const l of list) {
    assert.ok(l.seam <= 1.01, `${l.id} ${l.rpm}: a click at the seam`);
    assert.ok(l.rms > 0.01 && l.rms < 0.35, `${l.id} ${l.rpm}: level ${l.rms}`);
    mean[l.id] = (mean[l.id] || 0) + l.bright / list.length;
  }
  for (const list of loops) for (let k = 0; k < 8; k += 2) assert.ok(list[k].rms > list[k + 1].rms, 'gas is louder than lift-off');
  const tones = Object.values(mean).sort((a, b) => a - b);
  for (let k = 1; k < tones.length; k++) assert.ok(tones[k] / tones[k - 1] > 1.1, 'the cars sound alike: ' + JSON.stringify(mean));
  assert.ok(mean.van < mean.monsoon && mean.monsoon < mean.silver && mean.silver < mean.hatch, 'deep van, small thin hatchback');
  await enter(page, run, 1);
  await run('(cfg.sound=true,unlock(),engine(),0)');
  await until(page, 'tones.silver?.ready');
  assert.deepEqual(await run('(engine(),[!!street,street.id,street.loops.length])'), [true, 'silver', 8]);
  await run("(menu('home'),engine(),0)");
  assert.equal(await run('street'), null, 'the street falls silent on the way home');
  assert.deepEqual(errors, []);
});
