// The last phase: money, upgrades, six street races, eight phones, traffic, and the pages for all of that on small screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, story, upTo } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
// Free driving after n missions, without pictures. sim(seconds, stop, hands) drives; go(road, at) puts the car somewhere.
const free = async (t, n, size = { width: 320, height: 180 }) => {
  const o = await garage(t, size); await story(o.page, o.run, upTo(n));
  await o.run(`(()=>{tick=()=>{};tale.next=null;tale.m=null;state='race';globalThis.sim=(T,stop,hands)=>{const dt=1/60;let t=0;while(t<T){t+=dt;time+=dt;if(tale.hold){tale.hold=null;tale.black=0}if(state==='race'){for(let i=0;i<2;i++)update(dt/2,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},hands?hands():{}));crew.ready();tale.learn(dt);tale.tick(dt)}if(stop&&stop())break}return t};globalThis.go=(r,s,d=1)=>{roam.putOn(roam.net.roads[r],s,d);tale.news=null};globalThis.race_=i=>bay.data().races.list[i];return 0})()`);
  await o.run("(tale.save.left=true,tale.next=null,marketStart(),tale.hold=null,tale.black=0,tale.clock=160,0)"); return o;
};

test('money: a mission pays once, an arrest costs a part of it, and a damaged save starts at nothing', { timeout: 90000 }, async t => {
  const { run, errors } = await free(t, 6);
  assert.deepEqual(await read(run, "[tale.save.money,bay.paid({id:'m03',chapter:1}),bay.paid({id:'m00',chapter:0}),tale.save.money]"), [0, 320, 0, 320]);
  assert.deepEqual(await read(run, '(tale.save.money=5000,[bay.fine(),tale.save.money])'), [500, 4500]); assert.deepEqual(await read(run, '(tale.save.money=60,[bay.fine(),tale.save.money])'), [60, 0]);
  assert.deepEqual(await read(run, "(tale.save.money=1000,tale.arrest(),sim(3),[tale.save.money,tale.m==null])"), [900, true]);
  assert.deepEqual(await read(run, "bay.clean({},{money:-5,up:{engine:9,tyres:'2',boost:2},notes:['note_03','x',7],races:{s1:1,s2:7,zz:1}})"), { money: 0, up: { engine: 0, tyres: 0, brakes: 0, boost: 2 }, notes: ['note_03'], races: { s1: 1 } });
  assert.deepEqual(await read(run, 'bay.clean({},null)'), { money: 0, up: { engine: 0, tyres: 0, brakes: 0, boost: 0 }, notes: [], races: {} });
  await run("(tale.save.money=777,tale.save.notes=['note_01'],tale.press('taleNew'),tale.press('taleNew'),0)"); assert.deepEqual(await read(run, '[tale.save.done.length,tale.save.money,tale.save.notes.length]'), [0, 777, 1], 'the story from the start keeps what was earned');
  assert.deepEqual(errors, []);
});

test('upgrades: three levels of four parts, on every car of the player and on nobody else', { timeout: 90000 }, async t => {
  const { run, errors } = await free(t, 6); const base = await read(run, 'storyCars.map(c=>[c.power,c.mu[0],c.brakes])');
  await run('(tale.save.money=1000,bay.buy(0),0)'); assert.deepEqual(await read(run, '[tale.save.up.engine,tale.save.money,cfg.tale.up.engine]'), [1, 200, 1]); await run('(bay.buy(0),0)'); assert.equal(await run('tale.save.up.engine'), 1, 'not without money');
  await run('(tale.save.money=99999,[0,1,2,3].forEach(i=>{for(let k=0;k<5;k++)bay.buy(i)}),0)'); assert.deepEqual(await read(run, 'tale.save.up'), { engine: 3, tyres: 3, brakes: 3, boost: 3 }); assert.equal(await run('tale.save.money'), 99999 - 24400 + 800);
  const cars = await read(run, '[0,1,2,3].map(i=>{market.car=i;const c=storyCar();return [c.id===storyCars[i].id,c.power/storyCars[i].power,c.mu[0]/storyCars[i].mu[0],c.brakes/storyCars[i].brakes]})');
  for (const c of cars) { assert.equal(c[0], true); assert.ok(Math.abs(c[1] - 1.18) < 1e-6 && Math.abs(c[2] - 1.09) < 1e-6 && Math.abs(c[3] - 1.25) < 1e-6, c.join()); }
  assert.deepEqual(await read(run, 'storyCars.slice(0,4).map(c=>[c.power,c.mu[0],c.brakes])'), base.slice(0, 4), 'the others start from the plain cars');
  // On the road it is faster and the bottle lasts longer.
  const dash = async up => { await run(`(tale.save.up={engine:${up},tyres:${up},brakes:${up},boost:${up}},cfg.traffic=false,market.car=2,go('highway',1000),me.nitro=100,sim(4,null,()=>({gas:true,boost:true})),0)`); return read(run, '[me.speed,me.nitro]'); };
  const a = await dash(0), b = await dash(3); assert.ok(b[0] > a[0] * 1.04, `${a[0]} ${b[0]}`); assert.ok(b[1] > a[1] + 15, `${a[1]} ${b[1]}`);
  assert.deepEqual(errors, []);
});

test('eight phones: each is found from the road, the last one only after mission 21, and can be heard again', { timeout: 120000 }, async t => {
  const { run, errors } = await free(t, 21); await run('(cfg.traffic=false,0)');
  const ids = await read(run, 'bay.data().notes.map(n=>n.id)'); assert.equal(ids.length, 8);
  for (let i = 0; i < 8; i++) {
    await run(`(()=>{const n=bay.data().notes[${i}];law.end();go(n.road,max(4,n.at-34));sim(12,()=>tale.save.notes.includes(n.id));return 0})()`);
    assert.equal(await run(`tale.save.notes.includes('${ids[i]}')`), i < 7, ids[i]); if (i < 7) assert.equal(await run('tale.voices.now?.id||tale.voices.queue[0]?.id'), ids[i]); await run('(tale.quiet(),0)');
  }
  await run("(tale.save.done.push('m21'),go('breakwater',1642),sim(12,()=>tale.save.notes.length>7),0)"); assert.equal(await run('tale.save.notes.length'), 8); assert.deepEqual(await read(run, 'cfg.tale.notes'), ids);
  await run("(tale.quiet(),sim(1),state='race',pause(),tale.press('bayNotes'),tale.press('bayPlay2'),tale.tick(.05),0)"); assert.deepEqual(await read(run, '[state,market.page,tale.voices.now.id]'), ['pause', 'bayNotes', 'note_03']);
  await run("(tale.press('bayBack'),0)"); assert.deepEqual(await read(run, '[state,market.page,!!tale.voices.now]'), ['pause', null, false]); assert.deepEqual(errors, []);
});

test('street races: one per zone, any car, double prizes and no police only during the shift', { timeout: 120000 }, async t => {
  const { run, errors } = await free(t, 6);
  assert.deepEqual(await read(run, 'bay.data().races.list.map(r=>r.zone)'), ['Old Market', 'Harbour', 'Freight Highway', 'Cloud Pass', 'Neon Mile', 'Sea Link']);
  assert.deepEqual(await read(run, '[tale.clock=160,!!bay.entry(race_(1)).hunt,bay.doubled(),tale.clock=190,!!bay.entry(race_(1)).hunt,bay.doubled(),tale.clock=230,!!bay.entry(race_(1)).hunt]'), [160, true, false, 190, false, true, 230, true]);
  assert.deepEqual(await read(run, '[1,2,3,4].map(p=>bay.prize(race_(1),p,true))'), [1200, 600, 300, 0]);
  // Drive to the light, press the key, race, win money.
  await run("(cfg.traffic=false,tale.choose(storyCars.findIndex(c=>c.id==='silver')),market.car=tale.car(),tale.clock=190,tale.save.money=0,go('breakwater',1600),me.speed=0,sim(.2),0)"); assert.equal(await run('bay.near.id'), 's2');
  await run("(keyDown({code:'Enter',preventDefault(){}}),sim(3,()=>!!tale.m),sim(.1),0)"); assert.deepEqual(await read(run, '[tale.m.id,race.cars.length,storyCar().id,race.cars[0].P.id]'), ['s2', 3, 'silver', 'silver']);
  await run("(sim(260,()=>!tale.m||tale.phase==='lost',()=>({boost:me.nitro>60||me.boost&&me.nitro>5})),0)"); assert.notEqual(await run('tale.phase'), 'lost'); await run('(sim(3),0)');
  const s = await read(run, '[tale.save.money,tale.save.races.s2,tale.save.done.length,tale.save.car,cfg.tale.money]'); assert.ok([1200, 600, 300].includes(s[0]) && s[0] === s[4], s.join()); assert.ok(s[1] >= 1 && s[1] <= 3); assert.equal(s[2], 7 - 1, 'the story has not moved'); assert.equal(s[3], 'silver');
  // Before three the police come after a while.
  await run("(tale.clock=152,law.end(),bay.enter(race_(0)),sim(4,()=>!!tale.m),0)"); await run("(sim(60,()=>law.chase&&law.units.length>0,()=>({boost:me.nitro>50})),0)"); assert.ok(await run('law.chase&&!!tale.m.street')); assert.deepEqual(errors, []);
});

test('street races: closed before mission 2, and whoever comes last gets nothing but may try again', { timeout: 120000 }, async t => {
  const { run, errors } = await free(t, 2); await run("(cfg.traffic=false,go('loop',900),sim(.3),0)"); assert.deepEqual(await read(run, '[bay.open(),bay.near]'), [false, null]);
  await run("(tale.save.done.push('m02'),tale.clock=190,bay.enter(race_(1)),sim(3,()=>!!tale.m),sim(420,()=>tale.phase==='lost'||!tale.m,()=>({brake:me.speed>9})),0)"); assert.deepEqual(await read(run, '[tale.phase,market.page,tale.save.money]'), ['lost', 'lost', 0]);
  await run("(menu('launch'),sim(1),0)"); assert.deepEqual(await read(run, '[tale.m.id,race.phase]'), ['s2', 'grid']); await run("(menu('taleLeave'),sim(1),0)"); assert.deepEqual(await read(run, '[tale.m,storyCar().id,roam.under.r.id]'), [null, 'hatch', 'breakwater']); assert.deepEqual(errors, []);
});

test('traffic: twenty cars and more round the player, few on the pass, none in missions or in the cyclone', { timeout: 120000 }, async t => {
  const { run, errors } = await free(t, 6); await run("(tale.black=1,go('neon',500),sim(8),0)");
  const n = await read(run, '[bay.cars.length,bay.data().traffic.count[cfg.quality],bay.cars.filter(c=>c.v>4).length,bay.cars.filter(c=>hypot(c.X-me.X,c.Z-me.Z)<560).length]'); assert.ok(n[0] >= n[1] - 4 && n[1] >= 20 && n[1] <= 40, n.join()); assert.ok(n[2] > n[0] * .7, 'they drive'); assert.equal(n[3], n[0], 'and stay near');
  // Every one of them is on a road and none stands in another.
  assert.ok(await run('bay.cars.every(c=>roam.outside(c.X,c.Z)<.3)')); await run("(sim(30),0)"); assert.ok(await run('bay.cars.every(c=>roam.outside(c.X,c.Z)<.3)'));
  // Easy driving behind a slow car neither hits it nor stays there.
  const hits = await run('market.hits||0'); await run("(go('loop',300),sim(70),0)"); assert.ok(await run('market.hits||0') - hits < 3, 'easy driving gets through'); 
  // A car that is hit stands still.
  await run('(()=>{const c=bay.cars[0];c.bump=time;sim(4);globalThis.hit_=c;return 0})()'); assert.ok(await run('hit_.loose&&hit_.speed<1||hit_.gone'));
  await run("(cfg.traffic=false,sim(1),0)"); assert.equal(await run('bay.wanted()'), 0); await run("(cfg.traffic=true,go('pass',2500),sim(.1),0)"); assert.equal(await run('bay.wanted()'), 8);
  await run("(bay.enter(race_(5)),sim(3,()=>!!tale.m),sim(6),0)"); assert.equal(await run('bay.cars.filter(c=>crew.list.includes(c)).length'), 0);
  await run("(menu('taleLeave'),tale.save.done=tale.facts().missions.slice(0,23).map(m=>m.id),sim(.1),0)"); assert.equal(await run('bay.wanted()'), 0, 'nobody drives in the cyclone'); assert.deepEqual(errors, []);
});

for (const [name, size] of [['upright', { width: 360, height: 740 }], ['sideways', { width: 740, height: 360 }], ['large', { width: 1366, height: 768 }]]) test(`the new pages fit a screen ${name}, and nothing lies on something else`, { timeout: 90000 }, async t => {
  const { run, errors } = await free(t, 6, size); await run("(tale.save.money=2100,tale.save.notes=['note_01','note_04'],0)");
  for (const page of ['', 'bayParts', 'bayRaces', 'bayNotes']) {
    await run(`(state='race',pause(),market.page=${page ? `'${page}'` : 'null'},drawHUD(),0)`); const h = await read(run, 'hits.map(h=>[h.id,h.x-h.w/2,h.y-h.h/2,h.x+h.w/2,h.y+h.h/2])'); assert.ok(h.length > 1, page);
    for (const [id, a, b, c, d] of h) { assert.ok(a >= -1 && b >= -1 && c <= size.width + 1 && d <= size.height + 1, `${page} ${id} ${[a, b, c, d]}`); assert.ok(d - b >= 34 && c - a >= 44, `${page} ${id} is large enough to touch: ${c - a} x ${d - b}`); }
    for (let i = 0; i < h.length; i++) for (let j = 0; j < i; j++) { const x = Math.min(h[i][3], h[j][3]) - Math.max(h[i][1], h[j][1]), y = Math.min(h[i][4], h[j][4]) - Math.max(h[i][2], h[j][2]); assert.ok(x < 12 || y < 8, `${page}: ${h[i][0]} on ${h[j][0]}, ${x.toFixed()} x ${y.toFixed()}`); }
    const text = await run("(()=>{const old=g.fillText,all=[];g.fillText=(s,...a)=>{all.push(s);old.call(g,s,...a)};drawHUD();delete g.fillText;return all.join('|')})()"); assert.ok(!/undefined|NaN/.test(text), text);
  }
  assert.deepEqual(errors, []);
});

test('a gamepad drives, starts a race with one button and walks through the pause menu', { timeout: 90000 }, async t => {
  const { run, errors } = await free(t, 6); await run("(()=>{globalThis.P={connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({value:0}))};navigator.getGamepads=()=>[P];cfg.traffic=false;tale.clock=190;go('breakwater',1600);sim(.2);pollPad();return 0})()");
  assert.ok(await run('!!padIn')); await run('(P.axes[0]=1,P.buttons[7].value=1,pollPad(),0)'); assert.deepEqual(await read(run, '[buttons().axis,buttons().gas]'), [1, true]); await run('(P.axes[0]=0,P.buttons[7].value=0,pollPad(),0)');
  await run('(P.buttons[9].value=1,pollPad(),P.buttons[9].value=0,pollPad(),0)'); assert.equal(await run('state'), 'pause'); await run('(P.buttons[9].value=1,pollPad(),P.buttons[9].value=0,pollPad(),0)'); assert.equal(await run('state'), 'race');
  await run('(sim(.1),P.buttons[3].value=1,pollPad(),P.buttons[3].value=0,pollPad(),sim(3,()=>!!tale.m),0)'); assert.equal(await run('tale.m?.id'), 's2'); assert.deepEqual(errors, []);
});
