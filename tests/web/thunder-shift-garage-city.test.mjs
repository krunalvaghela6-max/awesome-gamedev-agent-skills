// Version 1.0.18: garage cars in the open world, four direction buttons, reverse, a blow that can be seen, no heavy work while driving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const LIVE = "roam.on&&tale.on&&!market.busy&&state==='race'&&!!wild.lots";
const HANDS = `tick=()=>{};tale.hold=null;tale.black=0;tale.fade=null;
  globalThis.go=(T,hands={},each)=>{for(let i=0;i<T*60&&state==='race';i++){update(1/60,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},hands));time+=1/60;roam.tick(1/60);if(each&&each())return i/60}return T};0`;
const SAVE = { done: ['m00', 'm01', 'm02'], clock: 190, car: 'silver', left: true, money: 340 };
// Every car is owned here (which mission opens which car: thunder-shift-opens.test.mjs).
// Out of the garage with the car at place `car`, which 1.0.25 no longer offers as a button; the cars still fit the city.
const out = async (t, car, { size = {}, parts = null, quality = 0 } = {}) => {
  const o = await garage(t, { width: 640, height: 360, ...size });
  await o.run(`(cfg.autoGfx=false,cfg.quality=${quality},cfg.traffic=false,cfg.helper=0,cfg.auto=false,cfg.tale=${JSON.stringify(SAVE)},cfg.own=cars.map((c,i)=>i),menu('garage'),cfg.car=${car ? car - 1 : 27},menu('carNext'),${parts ? `cfg.spec[cfg.car].parts=${JSON.stringify(parts)},` : ''}0)`);
  await until(o.page, "state==='garage'"); await o.run("(menu('free'),0)"); await until(o.page, LIVE); await o.run(`(()=>{${HANDS}})()`);
  return o;
};

test('the car of the garage drives in the open world, and the story keeps its own cars', { timeout: 60000 }, async t => {
  const { run, errors } = await out(t, 12);
  assert.deepEqual(await read(run, '[storyCar().id,storyCar().name,bodyID(),tale.save.car,tale.save.done.length]'), ['g12', 'SURYA F6', 17, 'g12', 3]);
  await run('(go(4,{gas:true}),0)'); assert.ok(await run('me.speed*3.6>90'), 'pulls away');
  // The list of cars has pages; the last garage car is on the last one.
  await run("(menu('storyCars'),drawHUD(),0)"); for (let i = 0; i < 6 && !await run("hits.some(h=>h.id==='pick'+storyCars.findIndex(c=>c.id==='g27'))"); i++) await run("(menu('leafNext'),drawHUD(),0)");
  await run("(menu('pick'+storyCars.findIndex(c=>c.id==='g27')),0)"); assert.equal(await run('storyCar().id'), 'g27');
  await run("(menu('home'),0)"); assert.deepEqual(await read(run, '[cfg.car,cfg.tale.car,cfg.tale.done]'), [27, 'g27', SAVE.done]); assert.deepEqual(errors, []);
});

for (const part of [0, 1, 2, 3]) test(`all twenty-eight: part ${part + 1} drives, stops, backs up and turns in the city`, { timeout: 60000 }, async t => {
  const { run, errors } = await out(t, part * 7);
  const bodies = new Set();
  for (let i = part * 7; i < part * 7 + 7; i++) {
    const r = await read(run, `(()=>{market.car=storyCars.findIndex(c=>c.id==='g${i}');chooseVehicle();roam.putOn(roam.net.roads.highway,6000,-1,0);const q=[bodyID(),storyCar().top];go(5,{gas:true});q.push(me.speed*3.6);go(4,{brake:true},()=>me.speed<.3);q.push(me.speed);go(3,{brake:true});q.push(me.body.u*3.6);go(2,{gas:true});q.push(me.body.u);roam.putOn(roam.net.roads.highway,6000,-1,6);let a=me.a;go(3,{axis:-1,gas:true},()=>abs(me.a-a)>1);const l=a-me.a;roam.putOn(roam.net.roads.highway,6000,-1,6);a=me.a;go(3,{axis:1,gas:true},()=>abs(me.a-a)>1);q.push(max(l,me.a-a));return q})()`);
    const [body, top, fast, still, back, on, turn] = r, say = `g${i} ${r}`;
    bodies.add(body); assert.ok(top > 250 && top < 450, say); assert.ok(fast > 100, say); assert.ok(still < 1, say); assert.ok(back < -20 && back > -45, say); assert.ok(on > 2, say); assert.ok(turn > .5, say);
  }
  assert.equal(bodies.size, 7); assert.deepEqual(errors, []);
});

for (const [name, size] of [['upright', { width: 390, height: 844 }], ['sideways', { width: 740, height: 360 }]]) test(`controls fit: ${name}, Boost beside Drift, left beside right, no gas button`, { timeout: 60000 }, async t => {
  const { run, errors } = await out(t, 13, { size });
  await run('(usingKeys=false,go(.2),camera(1/60),me.speed=20,drawHUD(),0)'); const H = Object.fromEntries((await read(run, 'hits.map(h=>[h.id,[h.x,h.y,h.w,h.h]])')));
  assert.equal(H.gas, undefined); const { left: l, right: r, boost: g, drift: b } = H; assert.equal(H.brake, undefined); for (const q of [l, r, g, b]) { assert.ok(q, JSON.stringify(Object.keys(H))); assert.ok(Math.min(q[2], q[3]) >= 44 && q[0] - q[2] / 2 >= 0 && q[0] + q[2] / 2 <= size.width && q[1] + q[3] / 2 <= size.height, String(q)); }
  assert.ok(l[0] < r[0] && r[0] < size.width / 2 && Math.abs(l[1] - r[1]) < 2); assert.ok(g[0] > size.width / 2 && Math.abs(g[1] - b[1]) < 2 && g[0] + g[2] / 2 <= b[0] - b[2] / 2 + 3); assert.deepEqual(errors, []);
});

test('the blow on the bridge can be seen: cab, car and wall in one slow picture from outside', { timeout: 100000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 480, height: 270 });
  await run(`(cfg.autoGfx=false,cfg.quality=0,cfg.helper=1,cfg.auto=true,cfg.tale=null,tale.open(),0)`); await until(page, `${LIVE}&&!!tale.m`); await run(`(()=>{${HANDS}})()`);
  for (let i = 0; i < 40 && await run("fall.phase!=='slam'"); i++) await run("(()=>{for(let i=0;i<300&&fall.phase!=='slam';i++){time+=1/60;update(1/60,{axis:0,gas:false,brake:false,boost:me.nitro>50});roam.tick(1/60)}return 0})()");
  const r = await read(run, `(()=>{const c=crew.list.find(c=>c.scenery&&c.q.kind==='lorry'),seen=(X,Y,Z)=>{const [x,y,z,w]=project(X,Y,Z);return z>.5&&x>0&&x<W&&y>0&&y<H},s=me.s;let n=0,both=0;const nose=6.13,x=c.X+sin(c.a)*nose,z=c.Z+cos(c.a)*nose,gap=hypot(x-me.X,z-me.Z);for(;fall.phase==='slam'&&n<300;n++){time+=1/60;update(1/60,{axis:0});roam.tick(1/60);camera(1/60);if(seen(me.X,c.y+.6,me.Z)&&seen(c.X+sin(c.a)*nose,c.y+1.5,c.Z+cos(c.a)*nose))both++}
    return {n,both,gap,bits:crew.list.filter(c=>c.scenery).length,next:fall.phase}})()`);
  assert.ok(r.n > 60 && r.n < 130, JSON.stringify(r)); assert.ok(r.both > r.n * .8, JSON.stringify(r)); assert.ok(r.gap < 4.5, JSON.stringify(r)); assert.ok(r.bits > 5, JSON.stringify(r)); assert.equal(r.next, 'over'); assert.deepEqual(errors, []);
});

test('no heavy work while driving: close-up cars stand ready, shade is baked in slices, leafing in the garage is light', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180 });
  // Leafing: a light car at once, the full one when the finger rests.
  const r = await read(run, "(()=>{cfg.autoGfx=false;menu('garage');menu('carNext');const q=[!!homeCar.early,homeCar.b.length];menu('carNext');q.push(!!homeCar.early);return q})()"); assert.equal(r[0] && r[2], true);
  await until(page, '!homeCar.early&&!!homeCar.panes'); assert.ok(await run(`homeCar.b.length>${r[1]}*2`)); await until(page, '!!homeCar.shade');
  await run(`(cfg.quality=0,cfg.tale=${JSON.stringify(SAVE)},menu('home'),menu('free'),0)`); await until(page, LIVE); await run(`(()=>{${HANDS}})()`);
  const q = await read(run, "[...bay.data().traffic.cars.map(q=>({base:'hatch',kind:'car',...q})),law.spec('patrol'),law.spec('interceptor')].map(q=>{const o=crew.stored(q);return !!(o&&o.shade)})"); assert.ok(q.length > 4 && q.every(Boolean), String(q));
  // A body never seen before: several pictures until its shade is there, and never more than one job.
  const w = await read(run, "(()=>{const c=crew.add('odd',{base:'hatch',kind:'car',body:3,colour:'#335577'},me.s+9,2,{scenery:true,still:true});crew.ready();let n=0;while(!c.mesh.shade&&n<2000){paintWorld();n++}return n})()"); assert.ok(w > 5 && w < 2000, String(w)); assert.deepEqual(errors, []);
});
