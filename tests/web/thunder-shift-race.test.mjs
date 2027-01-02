// Version 1.0.25: a home screen for racing, one button that brakes and drifts, circuits twice as long, steady edges.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, press, story, until, upTo } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const race = `(route,mode=0)=>{tick=()=>{};cfg.autoGfx=false;cfg.quality=0;cfg.traffic=false;cfg.mode=mode;cfg.route=route;cfg.sky=1;cfg.helper=0;cfg.auto=false;cfg.pedal=true;cfg.laps=1;build();launch();countTime=0;state='race'}`;
const hold = "globalThis.hold=(...ids)=>{touches.clear();ids.forEach((id,i)=>touches.set(i+1,{id,x:0,y:0,dist:0}))}";

for (const [width, height] of [[844, 390], [390, 844], [1280, 720]]) test(`home at ${width} x ${height}: RACE, no Open World, no Market laps, no chapters, and nothing overlaps`, async t => {
  const { page, run, errors } = await garage(t, { width, height }); await run("(menu('home'),0)"); await until(page, "state==='home'&&hits.some(h=>h.id==='race')");
  const H = await read(run, "hits.map(h=>[h.id,h.x-h.w/2,h.y-h.h/2,h.x+h.w/2,h.y+h.h/2])"), ids = H.map(h => h[0]);
  for (const id of ['free', 'market', 'story']) assert.ok(!ids.includes(id), id); for (const id of ['race', 'pursuit', 'outrun', 'garage', 'setup', 'bay']) assert.ok(ids.includes(id), id);
  for (const a of H) { assert.ok(a[1] >= 0 && a[2] >= 0 && a[3] <= width && a[4] <= height, a[0]); for (const b of H) if (a[0] < b[0]) assert.ok(a[3] <= b[1] + 2 || b[3] <= a[1] + 2 || a[4] <= b[2] + 2 || b[4] <= a[2] + 2, a[0] + ' over ' + b[0]); }
  // From a police run RACE goes back to the kind of race that was chosen before.
  await run("(cfg.plain=2,cfg.mode=4,cfg.route=0,build(),0)"); await press(page, run, 'race'); assert.deepEqual(await read(run, '[state,cfg.mode,market.on,!!pursuit]'), ['count', 2, false, false]);
  await run("(menu('pause'),menu('home'),menu('garage'),drawHUD(),0)"); const g = await read(run, 'hits.map(h=>h.id)'); assert.ok(g.includes('race') && !g.includes('free')); assert.deepEqual(errors, []);
});

test('a race has three buttons for the right thumb: NOS, Thunder and Drift', async t => {
  const { run, errors } = await garage(t, { width: 844, height: 390 }); await run(`((${race})(0),usingKeys=false,me.speed=20,drawHUD(),0)`);
  const ids = await read(run, 'hits.map(h=>h.id)'); assert.deepEqual(ids.filter(i => !['pause', 'cam', 'full'].includes(i)).sort(), ['boost', 'drift', 'left', 'power', 'right']); assert.deepEqual(errors, []);
});

test('Drift brakes on a straight, slides with the steering, and does not flicker between the two', async t => {
  const { run, errors } = await garage(t); await run(`((${race})(0),${hold},0)`);
  const r = await read(run, `(()=>{const go=(ids,T)=>{const o=[];hold(...ids);for(let i=0;i<T*60;i++){me.x*=.9;update(1/60);time+=1/60;o.push(me.brake?'b':me.drift?'d':'-')}return o};
    me.s=40;me.speed=50;const a=go(['drift'],.5),v=me.speed;me.speed=50;go([],.2);const b=go(['drift','right'],.8),w=me.speed,c=go(['drift'],.2);return [new Set(a).size,a[9],v,b.slice(20).every(x=>x==='d'),w,c.join('')]})()`);
  assert.equal(r[0], 1); assert.equal(r[1], 'b'); assert.ok(r[2] < 38, 'brakes ' + r[2]); assert.equal(r[3], true); assert.ok(r[4] > r[2] + 4, 'a slide costs less speed ' + r[4]); assert.match(r[5], /^[d-]+$/, 'a short gap in the steering keeps the slide');
  for (const key of ['Space', 'KeyS']) assert.deepEqual(await read(run, `(()=>{touches.clear();keys.clear();keys.add('${key}');me.speed=40;slide.on=false;const a=buttons();keys.add('KeyD');const b=buttons();keys.clear();return [a.brake,a.drift,b.brake,b.drift]})()`), [true, false, false, true], key);
  assert.deepEqual(errors, []);
});

test('in Varuna Bay the same button brakes, slides and then drives backwards', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 844, height: 390 }); await story(page, run, upTo(26));
  const r = await read(run, `(()=>{${hold};tick=()=>{};Object.assign(cfg,{traffic:false,helper:0,auto:false,pedal:true});tale.next=null;tale.m=null;state='race';usingKeys=false;const go=T=>{for(let i=0;i<T*60;i++){if(tale.hold){tale.hold=null;tale.black=0}update(1/60);time+=1/60;roam.tick(1/60);camera(1/60)}},name=()=>{drawHUD();return hits.map(h=>h.id).filter(i=>['brake','drift','boost','gas'].includes(i)).sort()};
    roam.putOn(roam.net.roads.highway,2000,1,25);hold('drift');go(.5);const a=[me.brake,me.speed];go(4);const back=me.body.u,ids=name();roam.putOn(roam.net.roads.highway,2000,1,25);me.body.back=false;hold('drift','right');go(.3);return [a,back,ids,buttons().drift,buttons().brake]})()`);
  assert.equal(r[0][0], true); assert.ok(r[0][1] < 22 && r[1] < -1.5, JSON.stringify(r)); assert.deepEqual(r[2], ['boost', 'drift', 'gas'], 'the way forward is offered'); assert.deepEqual(r.slice(3), [true, false]); assert.deepEqual(errors, []);
});

test('every circuit is far longer, stays clear of itself, and keeps the quay of Iron Harbor', { timeout: 60000 }, async t => {
  const { run, errors } = await garage(t); await run('(tick=()=>{},0)');
  const was = [1692, 2122, 2024, 2771], L = await read(run, `[0,1,2,3].map(id=>{cfg.route=id;cfg.quality=0;build();let near=1e9,bend=0,hill=0;const n=path.length;for(let i=0;i<n;i+=3){bend=max(bend,abs(path[i].k));hill=max(hill,abs(path[i].h));for(let j=i+45;j<n-45+min(0,i);j+=3)near=min(near,hypot(path[i].x-path[j].x,path[i].z-path[j].z))}
    const end=hypot(path[0].x-path[n-1].x,path[0].y-path[n-1].y,path[0].z-path[n-1].z);return {length,near,bend,hill,end,ds,quay:road(900,0).z,big:max(...sectors.map(s=>s.b.length))}})`);
  L.forEach((l, i) => { assert.ok(l.length > was[i] * 1.6, `${i}: ${l.length}`); assert.ok(l.near > 60, `${i} passes itself at ${l.near} m`); assert.ok(l.bend < .045, `${i} bend ${l.bend}`); assert.ok(l.hill < .12, `${i} hill ${l.hill}`); assert.ok(l.end < l.ds * 1.3, `${i} closes ${l.end}`); });
  assert.ok(Math.abs(L[3].quay - 512) < 12, 'quay ' + L[3].quay);
  // Goals that were set for the short circuits grow with them, and old best times are kept apart.
  assert.ok(await run('(cfg.route=0,build(),cfg.laps=1,driftGoal())') >= 2000); assert.match(await run('(cfg.mode=0,key())'), /^b0_/); assert.deepEqual(errors, []);
});

test('the pictures settle: a still scene stops flickering and a cut leaves nothing behind', { timeout: 60000 }, async t => {
  const { run, errors } = await garage(t, { width: 480, height: 270 });
  const r = await read(run, `(()=>{(${race})(0);scaleRes=.8;renderSizes();me.s=300;me.speed=0;const n=renderW*renderH*4,shot=()=>{paintWorld();const b=new Uint8Array(n);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneRT.fbo);gl.readPixels(0,0,renderW,renderH,gl.RGBA,gl.UNSIGNED_BYTE,b);return b},gap=(a,b)=>{let s=0;for(let i=0;i<n;i+=4)s+=abs(a[i]-b[i])+abs(a[i+1]-b[i+1])+abs(a[i+2]-b[i+2]);return s/(n*.75)};
    camera(0);const still=on=>{cfg.steady=on;calmEdge.ok=false;let a;for(let i=0;i<14;i++)a=shot();return a};const plain=still(false),calm=still(true),next=shot();
    // Cut to another place: nothing of the old picture may shine through.
    me.s=1200;camera(0);const cut=shot();calmEdge.n--;calmEdge.last=null;calmEdge.ok=false;const clean=shot();return [gap(plain,calm),gap(calm,next),gap(cut,clean),calmEdge.off]})()`);
  assert.ok(r[0] > .3, 'edges change ' + r); assert.ok(r[1] < 1.2, 'still ' + r); assert.ok(r[2] < .3, 'cut ' + r); assert.deepEqual(r[3], [0, 0]); assert.deepEqual(errors, []);
});
