// Version 1.0.23: gas by itself with touch buttons and gamepad, no gas button, and a boost that pushes on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, story, upTo } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const out = async (t, size = { width: 844, height: 390 }) => {
  const o = await garage(t, size); await story(o.page, o.run, upTo(26));
  await o.run(`(()=>{tick=()=>{};Object.assign(cfg,{traffic:false,helper:0,auto:false,pedal:true});tale.next=null;tale.m=null;state='race';globalThis.put=(v=0,s=2000)=>{roam.putOn(roam.net.roads.highway,s,1,v);me.nitro=100;me.boostLock=false};globalThis.hold=(...ids)=>{touches.clear();ids.forEach((id,i)=>touches.set(i+1,{id,x:0,y:0,dist:0}))};
    globalThis.go=(T,each)=>{for(let i=0;i<T*60;i++){if(tale.hold){tale.hold=null;tale.black=0}update(1/60);time+=1/60;roam.tick(1/60);camera(1/60);if(each)each()}};usingKeys=false;touches.clear();keys.clear();put();globalThis.before=[foot.on,foot.hand,cfg.auto,cfg.helper];Object.assign(foot,{on:false,hand:false});go(.5);return 0})()`); return o;
};

test('the first touch sets the car off, it keeps going, and the brake stops it for good', { timeout: 120000 }, async t => {
  const { run, errors } = await out(t);
  assert.ok(await run('(go(3),me.speed)') < .5, 'stands until touched ' + await run('String([...before,foot.on,foot.hand])'));
  await run("(foot.hand=true,go(3),drawHUD(),0)"); assert.equal(await run('foot.waiting()'), true, 'says how to start');
  assert.ok(await run("(hold('right'),go(.3),hold(),go(3),me.speed)") > 8, 'drives on by itself');
  const slow = await read(run, "(()=>{put(20);hold('brake');const a=me.speed;go(.4);const b=me.speed;hold();go(1.2);return [a,b,me.speed]})()"); assert.ok(slow[1] < slow[0] - 2 && slow[2] > slow[1] + 2, `brakes, then gas again ${slow}`);
  assert.ok(await run("(put(8),hold('brake'),go(1.6),hold(),go(3),me.speed)") < .5, 'stays where it was stopped');
  assert.ok(await run("(hold('brake'),go(2),me.body.u)") < -2, 'and goes backwards'); assert.deepEqual(errors, []);
});

test('Boost alone drives off and pushes harder than gas in every car class', { timeout: 120000 }, async t => {
  const { run, errors } = await out(t);
  assert.ok(await run("(foot.on=false,foot.hand=false,put(),hold('boost'),go(3),me.speed)") > 14, 'from standing');
  for (const car of ['hatch', 'monsoon']) for (const from of [20, 40]) {
    const r = await read(run, `['right-none','boost'].map(id=>{market.car=storyCars.findIndex(c=>c.id==='${car}');chooseVehicle();put(${from});foot.hand=true;foot.on=true;hold(id);go(2);return me.speed-${from}})`);
    assert.ok(r[1] > r[0] + 4, `${car} from ${from}: ${r}`);
  }
  assert.deepEqual(errors, []);
});

test('no gas button while driving, Boost beside Drift, and Setup brings the button back', { timeout: 120000 }, async t => {
  const { run, errors } = await out(t);
  const ids = () => read(run, '(go(.1),drawHUD(),Object.fromEntries(hits.map(h=>[h.id,[h.x,h.y,h.w,h.h]])))');
  let H = await ids(); assert.ok(H.gas, 'a standing car is offered the way forward'); await run("(hold('right'),go(.3),hold(),go(2),0)"); H = await ids(); assert.equal(H.gas, undefined, 'and none while it drives'); assert.equal(H.brake, undefined); assert.ok(H.boost[1] === H.drift[1] && H.boost[0] + H.boost[2] / 2 <= H.drift[0] - H.drift[2] / 2 + 3 && H.boost[2] >= 44);
  await run("(menu('auto'),menu('auto'),0)"); assert.deepEqual(await read(run, '[cfg.auto,cfg.pedal]'), [false, false]); H = await ids(); assert.ok(H.gas && H.gas[1] + H.gas[3] / 2 <= H.drift[1] - H.drift[3] / 2 + 4);
  assert.ok(await run("(put(),hold('right'),go(2),me.speed)") < .5, 'then only the button gives gas');
  await run("menu('auto')"); assert.deepEqual(await read(run, '[cfg.auto,cfg.pedal]'), [false, true]); assert.deepEqual(errors, []);
});
