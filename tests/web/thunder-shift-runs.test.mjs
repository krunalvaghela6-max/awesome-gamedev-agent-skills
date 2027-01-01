// Version 1.0.17: PURSUIT and OUTRUN are played on the open roads of Varuna Bay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const LIVE = "roam.on&&tale.on&&!market.busy&&state==='race'&&!!wild.lots";
const HANDS = `tick=()=>{};globalThis.past=()=>{tale.hold=null;tale.black=0;tale.fade=null};past();
  globalThis.go=(T,each,hands={})=>{for(let i=0;i<T*60&&state==='race';i++){update(1/60,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},hands));time+=1/60;roam.tick(1/60);if(each&&each())return i/60}return T};0`;
// Every district is open unless a test brings its own save (what opens when: thunder-shift-opens.test.mjs).
const ALL = { done: Array.from({ length: 26 }, (_, i) => 'm' + String(i).padStart(2, '0')), clock: 190, car: 'silver', left: true };
// From the home screen, by its own button.
const start = async (t, id, { save = ALL, run: n = 0, hard = 0, size = {} } = {}) => {
  const o = await garage(t, { width: 480, height: 270, ...size });
  await o.run(`(cfg.autoGfx=false,cfg.traffic=false,cfg.difficulty=${hard},cfg.run=${n},cfg.mode=${id === 'outrun' ? 4 : 5},cfg.tale=${JSON.stringify(save)},menu('home'),0)`);
  await until(o.page, "state==='home'&&hits.some(h=>h.id==='outrun')"); await press(o.page, o.run, id); await until(o.page, LIVE); await o.run(`(()=>{${HANDS}})()`);
  return o;
};
const quiet = "spree.data().cars.forEach(c=>c.fill(0)),law.units.slice().forEach(law.drop)";

test('PURSUIT and OUTRUN on the home screen open the city, and the story stays as it was', { timeout: 60000 }, async t => {
  const save = { done: ['m00', 'm01', 'm02'], clock: 190, car: 'silver', left: true, money: 340 };
  const { run, errors } = await start(t, 'pursuit', { save });
  assert.deepEqual(await read(run, '[spree.mode,spree.phase,tale.m,roam.way.goal.name,storyCar().id]'), ['pursuit', 'count', null, 'East toll plaza', 'silver']);
  await run('(go(12,null,{boost:true}),0)'); assert.equal(await run('spree.phase'), 'run'); assert.ok(await run('law.chase&&wild.free&&me.speed>5'));
  await run("(menu('pause'),0)"); assert.ok(await run("tale.pauseList().flat(2).includes('START AGAIN')"));
  await run("(menu('home'),0)"); const s = await read(run, '[state,spree.mode,market.on,cfg.tale.done,cfg.tale.clock,cfg.tale.money,law.units.length,cfg.mode]');
  assert.deepEqual(s, ['home', null, false, save.done, 190, 340, 0, 4]);
  await run("(menu('outrun'),0)"); await until({ waitForFunction: async (f, c) => { for (let i = 0; i < 200 && !await run(c); i++) await new Promise(r => setTimeout(r, 100)); assert.ok(await run(c)); } }, LIVE);
  assert.deepEqual(await read(run, '[spree.mode,roam.way.goal.name]'), ['outrun', 'Checkpoint 1']); assert.deepEqual(errors, []);
});

test('Setup chooses the run, and still has the closed circuits', { timeout: 60000 }, async t => {
  const { run, errors } = await garage(t);
  await run(`(cfg.tale=${JSON.stringify(ALL)},0)`); await run("(cfg.mode=4,cfg.route=3,cfg.run=0,menu('home'),menu('setup'),drawHUD(),0)"); assert.ok(await run('spree.city()'));
  const names = []; for (let i = 0; i < 6; i++) { names.push(await run('spree.course().name')); await run("(menu('run'),drawHUD(),0)"); } assert.equal(new Set(names).size, 6); assert.equal(await run('spree.course().name'), names[0]);
  const seen = []; for (let i = 0; i < 5; i++) { await run("(menu('course'),drawHUD(),0)"); seen.push(await run("spree.city()?'city':cfg.route")); } assert.deepEqual(seen, [0, 1, 2, 3, 'city']);
  await run("(menu('course'),menu('launch'),0)"); assert.deepEqual(await read(run, '[state,market.on,!!pursuit,spree.mode]'), ['count', false, true, null]); assert.deepEqual(errors, []);
});

test('every exit can be reached, and a driver who follows the way escapes in time', { timeout: 100000 }, async t => {
  const { run, errors } = await start(t, 'pursuit', { run: 4 });
  const L = await read(run, "spree.data().pursuit.list.map(q=>{const [a,b]=[1,-1].map(d=>roam.cost(roam.net.roads[q.from.road],q.from.at,d*q.from.dir,{r:q.to.road,s:q.to.at}));return [q.id,a<=b?a:-1,q.to.at>0&&q.to.at<roam.net.roads[q.to.road].len]})");
  for (const [id, c, there] of L) assert.ok(c > 1500 && c < 5000 && there, `${id}: ${c} m`);
  await run(`(${quiet},0)`); await run('(go(190),0)');
  const r = await read(run, '[spree.phase,spree.title,spree.won,spree.left>0,cfg.highs[spree.key()],spree.pay,tale.save.money,state,market.page,cfg.escapes]');
  assert.deepEqual(r.slice(0, 4), ['done', 'ESCAPED', true, true], JSON.stringify(await read(run, '[spree.t,spree.left,roam.under.r.id,roam.under.s]')));
  assert.ok(r[4] > 20 && r[5] >= 250 && r[6] === r[5]); assert.deepEqual(r.slice(7), ['pause', 'lost', 1]);
  await run('(drawHUD(),0)'); assert.ok(await run("hits.some(h=>h.id==='runNext')")); await run("(menu('runNext'),past(),0)"); assert.deepEqual(await read(run, '[cfg.run,spree.phase,state,roam.way.goal.name]'), [5, 'count', 'race', 'Freight Highway']); assert.deepEqual(errors, []);
});

test('time runs out, standing still is an arrest, and trying again starts afresh', { timeout: 60000 }, async t => {
  const { run, errors } = await start(t, 'pursuit', { hard: 2 });
  await run('(go(4),spree.left=.5,go(2),0)'); assert.deepEqual(await read(run, '[spree.title,spree.won,spree.pay,tale.save.money,cfg.highs[spree.key()]||0]'), ['TIME UP', false, 0, 0, 0]);
  await run("(menu('launch'),past(),go(4),0)"); assert.deepEqual(await read(run, '[spree.phase,spree.downs,law.chase]'), ['run', 0, true]); assert.ok(await run('spree.left>60'));
  // A patrol car beside a car that does not move.
  await run("(()=>{for(let i=0;i<600&&state==='race';i++){me.speed=0;if(me.body)me.body.u=me.body.v=0;const c=law.units[0];if(c){c.X=me.X+4;c.Z=me.Z+4;c.body.u=0}update(1/60,{axis:0,gas:false,brake:true,boost:false,drift:false});time+=1/60;roam.tick(1/60)}return 0})()");
  assert.deepEqual(await read(run, '[spree.title,state,market.page]'), ['ARRESTED', 'pause', 'lost']); assert.deepEqual(errors, []);
});

test('OUTRUN: checkpoints are near enough, give time and points, and never run out', { timeout: 60000 }, async t => {
  const { run, errors } = await start(t, 'outrun', { hard: 1 }); await run(`(cfg.auto=false,go(3.2),${quiet},0)`);
  const L = await read(run, "(()=>{const out=[];for(let i=0;i<25;i++){const g=spree.goal,r=roam.net.roads[g.r];roam.putOn(r,g.s,i%2?1:-1,15);const was=spree.left,n=spree.gates,w=spree.way;go(.1);out.push([n,spree.gates,w,was,spree.left,spree.goal.r+spree.goal.s,spree.score,spree.way])}return out})()");
  const cap = await run('spree.data().outrun.cap[1]');
  for (const [n, m, way, was, left, , , next] of L) { assert.equal(m, n + 1); assert.ok(way > 250 && way < 1700, `way ${way}`); assert.ok(left >= was - .2 && left <= Math.max(cap, next / 18 + 5) + .1, `${was} to ${left}`); }
  for (let i = 4; i < L.length; i++) assert.equal(new Set(L.slice(i - 4, i).map(q => q[5])).size, 4, 'no checkpoint twice in a row'); assert.ok(L.at(-1)[6] >= 25 * 250);
  // From every checkpoint, in both directions, with a full memory: the next one is close enough for the clock.
  const far = await read(run, "(()=>{const G=spree.data().outrun.gates,out=[];for(const [road,at] of G)for(const d of [1,-1]){const r=roam.net.roads[road];spree.goal={name:'x',r:road,s:at,x:0};roam.putOn(r,at,d,15);const was=spree.left=1;go(.1);out.push([road+' '+at+' '+d,spree.way,spree.left,spree.goal.r+spree.goal.s!==road+at])}return out})()");
  for (const [id, way, left, other] of far) assert.ok(other && way < 1700 && left >= way / 24, `${id}: ${way} m in ${left} s`);
  await run('(spree.left=.2,go(1),0)'); assert.deepEqual(await read(run, '[spree.title,spree.personal,cfg.highs[spree.key()]===round(spree.score)]'), ['TIME UP', true, true]); assert.deepEqual(errors, []);
});

test('a patrol car is wrecked by a hard hit with Boost, and another one takes its place', { timeout: 60000 }, async t => {
  const { run, errors } = await start(t, 'outrun', { hard: 2 }); await run('(go(14),0)'); assert.ok(await run('law.units.length>0'));
  const hit = "(()=>{const c=law.units[0];c.X=me.X+sin(me.a)*7;c.Z=me.Z+cos(me.a)*7;c.a=me.a;c.body.u=2;me.boost=true;me.nitro=90;if(me.body)me.body.u=32;go(.6,()=>spree.downs,{boost:true});return [spree.downs,c.hp,c.siren]})()";
  const a = await read(run, `[${hit},${hit}]`); assert.ok(a[1][0] >= 1, JSON.stringify(a)); assert.ok(await run('spree.wrecks.length>0&&spree.score>=400&&!spree.wrecks[0].siren&&!law.units.includes(spree.wrecks[0])'));
  await run('(go(8,()=>law.units.length>1,{boost:true}),0)'); assert.ok(await run('law.units.length>0')); assert.deepEqual(errors, []);
});

test('the map shows the exit; a mark does not replace it, and afterwards the city is free again', { timeout: 60000 }, async t => {
  const { run, errors } = await start(t, 'pursuit', { save: { ...ALL, done: ALL.done.slice(0, 6), car: 'hatch' } });
  await run("(go(4),market.map=true,drawHUD(),atlas.mark(W*.3,H*.4),atlas.press('dist2'),atlas.press('mapClear'),drawHUD(),market.map=false,0)"); assert.equal(await run('roam.way.goal.name'), 'East toll plaza');
  assert.equal(await run("bay.near"), null); await run("(menu('pause'),menu('taleLeave'),past(),go(2),0)");
  assert.deepEqual(await read(run, '[spree.mode,tale.m,state,wild.free,law.chase,tale.upcoming().id]'), [null, null, 'race', true, false, 'm06']);
  await run("(atlas.press('dist2'),0)"); assert.equal(await run('roam.way.goal.name'), 'Sunset Bay');
  // And from inside the city: the page with the street races has both.
  await run("(menu('pause'),menu('bayRaces'),drawHUD(),0)"); assert.ok(await run("hits.some(h=>h.id==='runPursuit')&&hits.some(h=>h.id==='runOutrun')")); await run("(menu('runOutrun'),go(1.2),past(),0)"); assert.deepEqual(await read(run, '[spree.mode,spree.phase]'), ['outrun', 'count']); assert.deepEqual(errors, []);
});

for (const [name, size] of [['upright', { width: 390, height: 844 }], ['sideways', { width: 640, height: 320 }], ['large', { width: 1280, height: 720 }]]) test('the pages of the two modes fit a screen ' + name, { timeout: 60000 }, async t => {
  const { run, errors } = await start(t, 'pursuit', { size }); const fit = async (id, least) => { const B = await read(run, "(drawHUD(),hits.map(h=>[h.id,h.x-h.w/2,h.y-h.h/2,h.x+h.w/2,h.y+h.h/2]))"); assert.ok(B.length >= least, id); for (const [i, a, b, c, d] of B) assert.ok(a > -2 && b > -2 && c < size.width + 2 && d < size.height + 2, `${id} ${i} ${[a, b, c, d]}`); for (const p of B) for (const q of B) if (p[0] < q[0]) assert.ok(Math.min(p[3], q[3]) - Math.max(p[1], q[1]) < 3 || Math.min(p[4], q[4]) - Math.max(p[2], q[2]) < 3, `${id}: ${p[0]} over ${q[0]}`); };
  await run('(go(4),0)'); await run("(menu('pause'),0)"); await fit('pause', 6); await run("(menu('pause'),0)");
  await run('(spree.left=.1,go(1),0)'); await fit('lost', 4); await run("(menu('launch'),past(),go(4),(()=>{const g=spree.goal;roam.putOn(roam.net.roads[g.r],g.s,1,5)})(),go(.5),0)"); assert.equal(await run('spree.title'), 'ESCAPED'); await fit('won', 4);
  await run("(menu('home'),menu('setup'),0)"); await fit('setup', 6); assert.deepEqual(errors, []);
});
