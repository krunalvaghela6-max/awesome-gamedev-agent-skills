// Version 1.0.20: the story opens cars and districts; roads have rails and dividers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const LIVE = "roam.on&&tale.on&&!market.busy&&state==='race'&&!!wild.lots&&!tale.hold&&tale.black<.05";
const ids = n => Array.from({ length: n }, (_, i) => 'm' + String(i).padStart(2, '0'));
const HANDS = `tick=()=>{};globalThis.go=(T,hands={},each)=>{for(let i=0;i<T*60&&state==='race';i++){update(1/60,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},hands));time+=1/60;tale.tick(1/60);roam.tick(1/60);if(each&&each())return i/60}return T};0`;
const city = async (t, n, size = { width: 640, height: 360 }) => {
  const o = await garage(t, size);
  await o.run(`(cfg.autoGfx=false,cfg.quality=0,cfg.traffic=false,cfg.helper=0,cfg.auto=false,cfg.tale=${JSON.stringify({ done: ids(n), clock: 190, car: 'silver', left: true })},menu('free'),0)`);
  await until(o.page, LIVE); await o.run(`(()=>{${HANDS}})()`);
  return o;
};

test('a new story has four cars and the middle of the city; the finished one has everything', { timeout: 120000 }, async t => {
  const { run, errors } = await garage(t, { width: 320, height: 200 });
  const at = n => read(run, `(cfg.tale={done:${JSON.stringify(ids(n))}},{cars:cars.filter((c,i)=>opens.car(i)).map(c=>c.name),shut:opens.areas().filter(a=>opens.closed(a.roads[0])).map(a=>a.name)})`);
  const a = await at(0), z = await at(26);
  assert.deepEqual(a.cars.sort(), ['Agni RX', 'Pavan S3', 'Raijin S', 'Tempest V8']); assert.equal(a.shut.length, 7);
  assert.equal(z.cars.length, 28); assert.deepEqual(z.shut, []);
  // Something new after nearly every mission, and nothing named in the data is missing from the game.
  let empty = 0; for (const id of ids(26)) { const g = await read(run, `opens.gained('${id}')`); if (!g.cars.length && !g.areas.length) empty++; }
  assert.ok(empty <= 2, String(empty)); assert.ok(await run('Object.keys(opens.data().unlocks.cars).every(n=>cars.some(c=>c.name===n))'));
  assert.deepEqual(errors, []);
});

test('every mission can be reached over the roads that are open by then', { timeout: 120000 }, async t => {
  const { run, errors } = await city(t, 2);
  const list = await read(run, `tale.facts().missions.map((m,i)=>{tale.save.done=tale.facts().missions.slice(0,i).map(q=>q.id);const o=tale.lightOf(m);return [m.id,!!opens.behind(o.r,o.s),roam.cost(roam.net.roads.loop,900,1,{r:o.r,s:o.s,x:0})]})`);
  for (const [id, behind, way] of list) { assert.equal(behind, false, id + ' starts behind a barrier'); assert.ok(way < 2e4, id + ' has no way'); }
  // The same for the street races on offer and the mark for a way.
  assert.ok(await run(`(()=>{for(let i=2;i<=26;i++){tale.save.done=opens.data().missions.slice(0,i).map(q=>q.id);for(const r of ['loop','highway','breakwater'])if(opens.closed(r))return false}return true})()`));
  assert.deepEqual(errors, []);
});

test('a closed district: the barrier stops the car and says why; finished, the road is free', { timeout: 120000 }, async t => {
  const { run, errors } = await city(t, 3);
  await run(`(roam.putOn(roam.net.roads.bay,300,1),go(16,{gas:true},()=>{globalThis.said=toast.includes('closed')?toast:globalThis.said;return false}),0)`);
  const at = await read(run, `{in:opens.depth(me.X,me.Z,wild.roadsNear(me.X,me.Z),wild.strip),guest:opens.guest,said:globalThis.said,things:opens.things.length}`);
  assert.ok(at.in < .8 && !at.guest, JSON.stringify(at)); assert.match(at.said, /Neon Mile is closed\.\s+Finish mission 3/); assert.ok(at.things > 3);
  // No way leads through it, a mark behind it is refused, one in front is not.
  assert.ok(await run("roam.cost(roam.net.roads.loop,900,1,{r:'ring',s:400,x:0})") > 1e8);
  await run("(tale.save.done.push('m03'),opens.tick(1),roam.putOn(roam.net.roads.neon,5,1),go(9,{gas:true}),0)");
  assert.ok(await run("me.speed*3.6") > 60, 'the road is free'); assert.ok(await run("roam.cost(roam.net.roads.loop,900,1,{r:'ring',s:400,x:0})") < 2e4);
  assert.deepEqual(errors, []);
});

test('garage, list of cars and circuits: what is closed shows its mission and cannot be taken', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 640, height: 360 });
  await run("(cfg.tale={done:['m00'],clock:185,car:'silver',left:true},menu('garage'),cfg.car=5,menu('carNext'),menu('carNext'),0)"); assert.equal(await run('cfg.car'), 7);
  await until(page, "hits.some(h=>h.id==='race')"); await press(page, run, 'race'); assert.equal(await run('state'), 'garage'); assert.match(await run('toast'), /Finish mission 17/);
  await run("(menu('launch'),0)"); assert.equal(await run('state'), 'garage');
  await run("(menu('home'),0)"); assert.ok(await run('opens.car(cfg.car)'), 'an open car stands outside');
  await run("(cfg.mode=0,cfg.route=3,menu('launch'),0)"); assert.equal(await run('cfg.route'), 0);
  // Setup leads round from the city over the open circuits and back.
  const seen = []; await run("(cfg.tale={done:[],clock:180,car:'silver'},cfg.mode=4,cfg.city=true,menu('home'),menu('setup'),0)"); for (let i = 0; i < 4; i++) { await run("(menu('course'),0)"); seen.push(await run("spree.city()?'city':cfg.route")); } assert.deepEqual(seen, [0, 'city', 0, 'city']);
  assert.deepEqual(errors, []);
  const b = await city(t, 3); assert.equal(await b.run('storyCar().id'), 'g5'); await b.run("(menu('storyCars'),menu('pick'+storyCars.findIndex(c=>c.id==='g7')),0)"); assert.equal(await b.run('storyCar().id'), 'g5');
  await b.run("(menu('pick'+storyCars.findIndex(c=>c.id==='g10')),0)"); assert.equal(await b.run('storyCar().id'), 'g10'); assert.deepEqual(b.errors, []);
});

test('after a mission the message names the new car and the new area', { timeout: 120000 }, async t => {
  const { run, errors } = await city(t, 3);
  assert.deepEqual(await read(run, "opens.gained('m02')"), { cars: ['Bhairav GT'], areas: ['Sunset Bay'] });
  const words = await read(run, `(()=>{tale.news={title:'Test',text:'x',t:3,got:opens.gained('m02')};const out=[],old=g.fillText;g.fillText=function(s){out.push(String(s));return old.apply(this,arguments)};try{drawHUD()}finally{g.fillText=old}return out})()`);
  assert.ok(words.some(w => w.includes('Sunset Bay is open now')), words.join('|')); assert.ok(words.some(w => w.includes('Bhairav GT'))); assert.deepEqual(errors, []);
});

test('an older save keeps the car it was driving', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 200 });
  await run("(cfg.car=7,cfg.spec=cfg.spec.slice(0,18),cfg.tale={done:['m00','m01'],clock:185,car:'g16',left:true},delete cfg.own,spareAt=-1e9,save(),save=()=>{},0)");
  await page.reload(); await page.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 60000 });
  assert.deepEqual(await read(run, '[cfg.car,cfg.own,opens.car(7),opens.car(16),opens.car(3),cfg.spec.length]'), [7, [7, 16], true, true, false, 28]); assert.deepEqual(errors, []);
});

test('rails and dividers stand beside the roads, close the outside of bends, and stop a car', { timeout: 120000 }, async t => {
  const { run, errors } = await city(t, 26);
  const q = await read(run, `(()=>{const out={};for(const id of ['neon','ring','highway','sunset','copper','port','iron']){const r=roam.net.roads[id];out[id]=[r.middle||0]}return out})()`);
  for (const [id, [middle]] of Object.entries(q)) assert.ok(middle > .3 || id === 'neon' || id === 'highway' , id + ' has a divider ' + middle);
  // A car that is steered at the divider of the ring again and again stays on its side, but for the openings.
  const worst = await read(run, `(()=>{const r=roam.net.roads.ring,bars=r.bars||[];let n=0,all=0;const where=()=>{const l=wild.roadsNear(me.X,me.Z).get(r);return l?sign(wild.strip(r,l,me.X,me.Z).X):0};
    for(const [u,v] of bars.filter(b=>b[1]-b[0]> 40).slice(0,40)){roam.putOn(r,(u+v)/2-12,1);const side=where();me.a-=side*.2*(globalThis.turn||1);const X0=Math.abs(wild.strip(r,wild.roadsNear(me.X,me.Z).get(r),me.X,me.Z).X);go(1.5,{gas:true});all++;if(where()!==side)n++}return {n,all}})()`);
  assert.ok(worst.all > 1 && worst.n === 0, 'through the divider: ' + JSON.stringify(worst)); assert.deepEqual(errors, []);
});
