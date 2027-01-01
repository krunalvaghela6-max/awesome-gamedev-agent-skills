// Version 1.0.15: the player drives by hand, leaves the road anywhere there is land, and sets a mark on the map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const roam = async (t, size = { width: 320, height: 180 }, save = "{done:opens.data().missions.map(m=>m.id),clock:185,car:'silver',left:true}") => {
  const o = await garage(t, { ...size, help: false });
  await o.run(`(cfg.autoGfx=false,cfg.quality=0,cfg.tale=${save},menu('home'))`);
  await until(o.page, "state==='home'&&hits.some(h=>h.id==='free')"); await press(o.page, o.run, 'free');
  await until(o.page, "roam.on&&tale.on&&!market.busy&&state==='race'&&!!wild.lots");
  await o.run(`(()=>{tick=()=>{};tale.hold=null;tale.black=0;tale.fade=null;tale.clock=185;
    // put: the car x metres beside a road, turned from its direction. go: time passes, W is held unless told otherwise.
    globalThis.put=(id,s,x,turn=0,v=8)=>{const r=roam.net.roads[id],p=roam.spot(r,s,x);roam.putOn(r,s,1);me.X=p.x;me.Z=p.z;me.a=p.a+turn;place2(me);me.body.u=v;roam.tick(1/60)};
    globalThis.go=(T,each,gas=true)=>{keys.clear();if(gas)keys.add('KeyW');for(let i=0;i<T*60;i++){update(1/60);time+=1/60;camera(1/60);roam.tick(1/60);if(each&&each())break}keys.clear()};return 0})()`);
  return o;
};

test('nothing drives by itself: no steering help, no gas, also for a player with an older save', { timeout: 90000 }, async t => {
  const { page, run, errors } = await roam(t);
  assert.deepEqual(await read(run, '[cfg.helper,cfg.auto]'), [0, false]);
  assert.deepEqual(await read(run, "(put('neon',400,3,0,0),go(3,null,false),[me.speed<.5,hypot(me.X-roam.spot(roam.net.roads.neon,400,3).x,me.Z-roam.spot(roam.net.roads.neon,400,3).z)<2])"), [true, true]);
  assert.ok(await run("(go(3),me.speed)") > 10, 'gas moves the car');
  // An older save had the help on: it is switched off once, and stays on when the player asks for it again.
  await run("(()=>{const o=JSON.parse(localStorage.getItem(saveName));o.helper=1;o.auto=true;delete o.handOn;save=()=>{};localStorage.setItem(saveName,JSON.stringify(o));return 0})()");
  await page.reload(); await page.waitForFunction(() => window.probe);
  assert.deepEqual(await read(run, '[cfg.helper,cfg.auto]'), [0, false]);
  await run("(menu('helper'),menu('auto'),save(),0)"); await page.reload(); await page.waitForFunction(() => window.probe);
  assert.deepEqual(await read(run, '[cfg.helper,cfg.auto]'), [1, true]); assert.deepEqual(errors, []);
});

test('the car leaves the road, stands on the ground there, and is not put back', { timeout: 120000 }, async t => {
  const { run, errors } = await roam(t);
  // Ring Road and the docks are built up on both sides.
  for (const id of ['mill', 'iron', 'copper', 'highway']) {
    // The first opening of the rail with free land beside the road, on either side, away from junctions.
    const o = await read(run, `(()=>{const r=roam.net.roads['${id}'];let s,q=0;wild.free=true;for(const g of [1,-1])for(let u=60;u<r.len-60&&!q;u+=3)if(r.nodes.every(n=>abs(n.s-u)>60)&&[...Array(13)].every((_,i)=>{const p=roam.spot(r,u+i*1.2,g*(r.half+i*2));return wild.stand(p.x,p.z)})&&[...Array(8)].every((_,i)=>!cityKit.railed(r,u+i*1.5,g))){s=u;q=g}if(!q)return {far:-1};put('${id}',s,q*(r.half-1),q*1.03);let said='',far=0,gap=0,off=0;const old=notify;notify=a=>{said+=a;return old(a)};go(4,()=>{off+=wild.off?1:0;far=max(far,wild.edge);if(wild.off)gap=max(gap,abs(me.fly.y-wild.ground(me.X,me.Z)))});notify=old;return {said,far,gap,off}})()`);
    assert.ok(o.far > 8 && o.off > 60, `${id}: far from the road ${o.far}`); assert.ok(o.gap < .45, `${id}: on the ground ${o.gap}`); assert.ok(!o.said.includes('Back'), o.said);
  }
  assert.deepEqual(errors, []);
});

test('houses, water and the rail of the highway stop the car; the rail has openings', { timeout: 90000 }, async t => {
  const { run, errors } = await roam(t);
  const wall = await read(run, `(()=>{const o=wild.lots.find(l=>{const x=l[0]+l[5]*(l[3]+9),z=l[1]+l[4]*(l[3]+9);wild.free=true;return Math.abs(l[0])<900&&wild.stand(x,z)&&wild.field(x,z)<-4&&wild.edge!==null&&roam.outside(x,z,null,true)>6}),a=Math.atan2(o[5],o[4]);
    put('neon',400,0);me.X=o[0]+o[5]*(o[3]+9);me.Z=o[1]+o[4]*(o[3]+9);me.a=a+Math.PI;me.body.u=14;roam.restart(me,wild.nearest(me.X,me.Z).r,wild.nearest(me.X,me.Z).s);wild.tick(1/60);let deep=-9;go(2.5,()=>{const dx=me.X-o[0],dz=me.Z-o[1];deep=max(deep,min(o[2]-abs(dx*o[4]-dz*o[5]),o[3]-abs(dz*o[4]+dx*o[5])))});return {deep}})()`);
  assert.ok(wall.deep > -3.2 && wall.deep < -.5, 'the nose touches the wall, the car stays outside: ' + wall.deep);
  const sea = await read(run, "(()=>{const r=roam.net.roads.neon;let s=900;while([...Array(9)].some((_,i)=>cityKit.railed(r,s-8+i*2,1)))s+=2;put('neon',s,8,Math.PI/2,16);let least=99;go(3,()=>{least=min(least,cityKit.inland(me.X,me.Z))});return least})()");
  assert.ok(sea > 2 && sea < 14, 'stopped at the sea wall: ' + sea);
  const rail = await read(run, "(()=>{const r=roam.net.roads.highway,l=[];for(let s=1500;s<3000;s+=2)l.push(cityKit.railed(r,s,1)?1:0);return [l.filter(Boolean).length/l.length,l.join('').split('1').filter(q=>q.length>9).length]})()");
  assert.ok(rail[0] > .75 && rail[0] < .95 && rail[1] >= 5, 'rail and openings: ' + rail);
  const hit = await read(run, "(()=>{const r=roam.net.roads.highway;let s=1500;while(!cityKit.railed(r,s,1)||!cityKit.railed(r,s+40,1))s+=2;put('highway',s,8,.5,15);let far=-9;go(1.5,()=>{far=max(far,wild.edge)});return far})()");
  assert.ok(hit < 1.3, 'held by the rail: ' + hit); assert.deepEqual(errors, []);
});

test('in a mission the course keeps its borders', { timeout: 90000 }, async t => {
  const { run, errors } = await roam(t);
  await run("(tale.next='m02',marketStart(),state='race',tale.hold=null,tale.black=0,tale.fade=null,0)");
  assert.deepEqual(await read(run, "(wild.tick(1/60),[tale.m.id,wild.free,wild.off,me.fly||null])"), ['m02', false, false, null]);
  assert.equal(await run("[...Array(400)].every((_,i)=>{const p=roam.spot(roam.net.roads.ring,200+i,-9-i%7);return wild.field(p.x,p.z)===roam.solidAt(p.x,p.z)})"), true); assert.deepEqual(errors, []);
});

for (const [name, size] of [['upright', { width: 390, height: 844 }], ['sideways', { width: 844, height: 390 }]]) {
  test('any spot on the map can be the goal, ' + name, { timeout: 90000 }, async t => {
    const { page, run, errors } = await roam(t, size); const show = "(market.map=true,drawHUD(),0)";
    await run(show); await press(page, run, 'mapClose'); assert.equal(await run('market.map'), false);
    // One touch sets the mark and shows the way; DRIVE closes the map.
    await run(show); const at = await read(run, "(atlas.cx=0,atlas.cz=600,atlas.k=.2,drawHUD(),atlas.uv(-60,640))"); await page.mouse.click(...at);
    const g = await read(run, '({...roam.way.goal,map:market.map})'); assert.equal(g.name, 'Your mark'); assert.equal(g.map, true); assert.ok(Math.hypot(g.X + 60, g.Z - 640) < 8, `${g.X} ${g.Z}`);
    const r = await read(run, '(()=>{const r=atlas.route();return [r.done,r.len,r.pts.length,r.turns.every(t=>t.name)]})()'); assert.ok(r[0] && r[1] > 200 && r[2] > 10 && r[3], r.join());
    await run('(drawHUD(),0)'); await press(page, run, 'mapGo'); assert.equal(await run('market.map'), false);
    // In the water it moves to the closest road. A second touch on the mark takes it away.
    await run(show); const low = await read(run, "(roam.setGoal(null),atlas.cx=300,atlas.cz=-1200,atlas.k=.2,drawHUD(),atlas.uv(400,-1300))"); await page.mouse.click(...low);
    const s = await read(run, '(()=>{const g=roam.way.goal;return [g.name,roam.outside(g.X,g.Z,null,true)<=0]})()'); assert.deepEqual(s, ['Your mark', true]);
    const same = await read(run, '(()=>{const g=roam.way.goal;atlas.cx=g.X;atlas.cz=g.Z;drawHUD();return atlas.uv(g.X,g.Z)})()'); await page.mouse.click(...same); assert.equal(await run('roam.way.goal'), null); assert.deepEqual(errors, []);
  });
}

test('driving at random over the whole map: never in the water, never inside a house, never without a place', { timeout: 120000 }, async t => {
  const { run, errors } = await roam(t);
  const o = JSON.parse(await run(`(async()=>{let R=4711;const rnd=()=>(R=(R*16807)%2147483647)/2147483647,o={off:0,deep:-9,sea:99,step:0,bad:0,rail:0},N=Object.keys(roam.net.roads);
    for(let k=0;k<26;k++){const r=roam.net.roads[N[k%N.length]];roam.putOn(r,20+rnd()*(r.len-40),rnd()<.5?1:-1);me.body.u=12;let y=null,hold=0;keys.clear();keys.add('KeyW');
     for(let i=0;i<540;i++){if(--hold<0){hold=15+rnd()*50;const a=floor(rnd()*3)-1;keys.delete('KeyA');keys.delete('KeyD');if(a)keys.add(a<0?'KeyA':'KeyD')}const x=me.X,z=me.Z;update(1/60);time+=1/60;camera(1/60);roam.tick(1/60);
      if(![me.X,me.Z,me.a,me.speed,cam.x,cam.y,cam.z].every(isFinite)){o.bad++;break}if(!wild.off){y=null;continue}o.off++;{const n=wild.nearest(me.X,me.Z),f=wild.field(me.X,me.Z);if(wild.edge>0&&wild.edge<1.2&&[-1,1].some(q=>cityKit.railed(n.r,n.s,q))){if(f>.45)o.rail++}else o.deep=max(o.deep,f)}o.sea=min(o.sea,cityKit.inland(me.X,me.Z));if(y!==null&&hypot(me.X-x,me.Z-z)<2)o.step=max(o.step,abs(wild.y-y));y=wild.y}
     await new Promise(f=>setTimeout(f,1))}return JSON.stringify(o)})()`));
  assert.equal(o.bad, 0); assert.ok(o.off > 1500, 'off the road: ' + o.off); assert.ok(o.deep < .5, 'inside a wall: ' + o.deep); assert.ok(o.rail < 12, 'frames on a rail: ' + o.rail); assert.ok(o.sea > 1.5, 'at sea: ' + o.sea); assert.ok(o.step < .30, 'a jump of the ground: ' + o.step); assert.deepEqual(errors, []);
});

test('police far from every road: patrols come and a chase begins, and nothing breaks', { timeout: 90000 }, async t => {
  const { run, errors } = await roam(t);
  const o = await read(run, `(()=>{wild.free=true;let P=null;const r=roam.net.roads.copper;for(let s=60;s<r.len-60&&!P;s+=3)for(const q of [1,-1]){const p=roam.spot(r,s,q*(r.half+26));if(!P&&wild.stand(p.x,p.z)&&wild.nearest(p.x,p.z).d>28)P=p}
    put('copper',300,0);me.X=P.x;me.Z=P.z;me.body.u=0;roam.tick(1/60);const far=wild.edge;let n=0;for(let i=0;i<4;i++){law.end();for(let k=0;k<25&&!law.units.length;k++)go(1,null,false);n+=law.units.length}law.start();go(6,null,false);return {far,n,chase:law.chase,units:law.units.length}})()`);
  assert.ok(o.far > 15 && o.n > 0, JSON.stringify(o)); assert.deepEqual(errors, []);
});
