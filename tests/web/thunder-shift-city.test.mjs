// Varuna Bay: every road of the city, loaded in blocks while the car drives, without a loading screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { garage, until, press } from './thunder-shift-page.mjs';

const enter = async (page, run) => {
  // Free driving without the story. The home button opens the story: see thunder-shift-story.test.mjs.
  await run("(cfg.autoGfx=false,cfg.quality=0,menu('home'),void roam.open(),0)");
  await until(page, "roam.on&&!market.busy&&state==='race'");
  await run('(tick=()=>{},0)');
};
// Drive by itself to a story place, faster than the clock. Pieces still have to arrive in time.
const drive = (from, to, limit) => `(async()=>{
  ${from < 0 ? 'roam.start()' : `roam.jump(${from})`};roam.setGoal(${to});const g=roam.goalAt(roam.places[${to}]),G=roam.spot(roam.net.roads[g.r],g.s,0),o={km:0,seconds:0,rescues:0,edge:99,late:0,worst:0,loading:0,roads:[]};
  const say=notify;notify=(a,b)=>{if(/Back on/.test(a))o.rescues++;say(a,b)};let x=me.X,z=me.Z,run=0;const start=performance.now();
  while(performance.now()-start<${limit}){
    for(let i=0;i<3;i++){update(1/60);time+=1/60;o.seconds+=1/60}camera(1/20);roam.tick(1/20);
    o.km+=hypot(me.X-x,me.Z-z)/1000;x=me.X;z=me.Z;o.edge=min(o.edge,-max(roam.outside(x,z,roam.under),roam.midway(x,z)));
    if(!$('loading').hidden)o.loading++;const id=roam.under.r.id;if(o.roads[o.roads.length-1]!==id)o.roads.push(id);
    // A piece of road within 60 metres of the camera that is not there yet would be a hole.
    const miss=roam.tiles.filter(q=>!q.up&&hypot(q.x-cam.x,q.z-cam.z)-24<60).length;run=miss?run+1:0;o.late=max(o.late,run);o.worst=max(o.worst,miss);
    if(hypot(x-G.x,z-G.z)<26){o.there=true;break}
    await new Promise(f=>setTimeout(f,8))}
  notify=say;o.bad=roam.load.bad||0;o.made=roam.load.made;return o})()`;
const arrived = (o, name) => {
  assert.ok(o.there, `${name} reached: ${JSON.stringify(o)}`);
  assert.equal(o.rescues, 0, 'never stuck');
  assert.equal(o.loading, 0, 'no loading screen on the way');
  assert.equal(o.bad, 0, 'every piece could be built');
  assert.ok(o.edge > 0, 'the middle of the car stays on the road: ' + o.edge.toFixed(2));
};

test('the city opens at the toll plaza and draws at every level', async t => {
  const { page, run, errors } = await garage(t);
  await enter(page, run);
  const at = await run(`({road:roam.under.r.id,name:roam.name(),pieces:roam.load.live.size,far:!!roam.load.far,places:roam.places.length,
    roads:Object.values(roam.net.roads).map(r=>r.id).sort().join()})`);
  assert.equal(at.road, 'highway');
  assert.ok(at.pieces >= 5 && at.far);
  assert.equal(at.places, 12, 'twelve places of the story');
  assert.equal(at.roads, 'bay,board,breakwater,copper,copperPort,dock,garage,highway,iron,ironRing,kitchen,loop,mill,neon,pass,port,portIron,ring,sealink,sunset,sunsetBay,toCopper,toIron,toPort,toSunset');
  for (const [road, s] of [['highway', 6300], ['sealink', 900]]) for (const level of [0, 1, 2]) {
    const err = await run(`(async()=>{roam.putOn(roam.net.roads['${road}'],${s},1,20);for(let i=0;i<300;i++){roam.tick(.05);if(!roam.wantedLeft())break;await new Promise(f=>setTimeout(f,10))}
      cfg.quality=${level};scaleRes=.4;renderSizes();while(gl.getError());time+=.02;camera(.02);paintWorld();drawHUD();const e=gl.getError();cfg.quality=0;return e})()`);
    assert.equal(err, 0, `${road}, level ${level}`);
  }
  assert.deepEqual(errors, []);
});

test('all roads hang together: every place leads to every other', async t => {
  const { page, run } = await garage(t);
  await enter(page, run);
  const far = await run(`(()=>{const out=[];roam.places.forEach((a,i)=>{const g=roam.goalAt(a),r=roam.net.roads[g.r];roam.places.forEach((b,j)=>{if(i!==j)out.push([a.name+' > '+b.name,min(roam.cost(r,g.s,1,roam.goalAt(b)),roam.cost(r,g.s,-1,roam.goalAt(b)))])})});return out})()`);
  assert.equal(far.length, 132);
  for (const [way, metres] of far) assert.ok(metres < 14000, `${way}: ${metres}`);
  const long = await run('Object.fromEntries(Object.values(roam.net.roads).map(r=>[r.id,r.len]))');
  assert.equal(Math.round(long.loop), 2100);
  assert.ok(long.highway > 6200 && long.pass > 4200 && long.neon > 1700 && long.ring > 1600 && long.sealink > 2200 && long.breakwater > 1600);
});

test('from the East toll plaza to the lighthouse without a loading screen', async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180 });
  await enter(page, run);
  const o = await run(drive(-1, 6, 100000));
  arrived(o, 'the lighthouse');
  assert.ok(o.km > 7, o.km + ' km');
  assert.deepEqual(errors, []);
});

test('from the lighthouse over the mountain to the city line', async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180 });
  await enter(page, run);
  const o = await run(drive(6, 8, 130000));
  arrived(o, 'the city line');
  assert.ok(o.roads.includes('pass') && o.km > 8.5, o.km + ' km');
  assert.deepEqual(errors, []);
});

test('the middle barrier is solid and a car can turn round beside it', async t => {
  const { page, run } = await garage(t, { width: 320, height: 180 });
  await enter(page, run);
  const o = await run(`(async()=>{const out=[],R=roam.net.roads;
    // Steered across the barrier by hand, then turned round and driven against the traffic to the next junction.
    for(const [r,s,turn] of [['highway',3000,.25],['neon',500,.25],['highway',3000,PI],['sealink',900,PI]]){
      roam.putOn(R[r],s,1,14);const a=me.a,x=me.X,z=me.Z;me.a=a-turn;me.X=x;me.Z=z;me.body.u=14;let deep=-99,back=0;const say=notify;notify=(p,q)=>{if(/Back on/.test(p))back++;say(p,q)};const x0=me.X,z0=me.Z;
      for(let i=0;i<480;i++){update(1/60);time+=1/60;if(i%3===0){camera(1/20);roam.tick(1/20)}deep=max(deep,roam.midway(me.X,me.Z));if(i%60===0)await new Promise(f=>setTimeout(f,2))}
      notify=say;out.push({r,turn,deep,back,gone:hypot(me.X-x0,me.Z-z0),speed:me.speed})}
    return out})()`);
  for (const c of o) {
    assert.ok(c.deep < -.4, `${c.r}: the car's middle came ${c.deep.toFixed(2)} into the barrier`);
    assert.equal(c.back, 0, c.r + ': no rescue needed');
    assert.ok(c.gone > 60 && c.speed > 12, `${c.r}: ${c.gone.toFixed(0)} m, ${c.speed.toFixed(1)} m/s`);
  }
});

test('a car in the sea or stuck stands on a road again within two seconds', async t => {
  const { page, run } = await garage(t, { width: 320, height: 180 });
  await enter(page, run);
  const o = await run(`(async()=>{const N=roam.net.roads,out={};
    const after=async(name,put)=>{put();let t=0,back=99;for(let i=0;i<240&&back>90;i++){update(1/60);time+=1/60;t+=1/60;if(i%3===0){camera(1/20);roam.tick(1/20)}if(t>.1&&roam.outside(me.X,me.Z)<-1&&me.speed>2.5)back=t;if(i%60===0)await new Promise(f=>setTimeout(f,2))}out[name]=back};
    await after('sea beside the bridge',()=>{roam.putOn(N.sealink,900,1,30);me.X+=40;me.Z+=30});
    await after('sea at the breakwater',()=>{roam.putOn(N.breakwater,1300,1,20);me.X-=50});
    await after('behind the houses',()=>{roam.putOn(N.loop,300,1,0);const p=roam.spot(N.loop,300,30);me.X=p.x;me.Z=p.z});
    await after('against a wall',()=>{roam.putOn(N.loop,300,1,0);me.a+=PI/2});return out})()`);
  for (const [name, seconds] of Object.entries(o)) assert.ok(seconds <= 2, `${name}: ${seconds.toFixed(2)} s`);
});

test('the large map shows all places and leads to the one that is touched', async t => {
  const { page, run } = await garage(t);
  await run("(cfg.tale={done:opens.data().missions.map(m=>m.id),clock:180,car:'silver',left:true},0)"); await enter(page, run);
  await run('(roam.putOn(roam.net.roads.loop,300,1,5),market.map=true,drawHUD(),atlas.all(),drawHUD(),0)');
  assert.equal(await run("hits.filter(h=>h.id.startsWith('goal')).length"), 12);
  await press(page, run, 'goal9');
  assert.equal(await run('roam.way.goal.name'), 'Where Tara fell');
  assert.equal(await run('!!market.map'), true, 'the map stays and shows the way');
  await run('(drawHUD(),0)'); await press(page, run, 'mapGo'); assert.equal(await run('!!market.map'), false, 'the map closes');
  // The line ahead now leaves the loop towards the bridge.
  const next = await run('(roam.tick(.05),roam.way.turns.map(t=>t.list[t.i].a.r.id).join())');
  assert.match(next, /bay|dock|mill/);
});

test('without helper threads the page builds the city itself', async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180, init: 'window.Worker=undefined' });
  await enter(page, run);
  const o = await run(`(async()=>{let made=roam.load.made;for(let i=0;i<500&&roam.load.made<made+4;i++){update(1/30);time+=1/30;camera(1/30);roam.tick(1/30);await new Promise(f=>setTimeout(f,8))}return {own:roam.load.own,more:roam.load.made-made,bad:roam.load.bad||0,live:roam.load.live.size}})()`);
  assert.ok(o.own && o.live > 5);
  assert.ok(o.more >= 4, o.more + ' pieces built while driving');
  assert.equal(o.bad, 0);
  assert.deepEqual(errors.filter(e => !/Worker/.test(e)), []);
});

test('leaving the city and losing the graphics card leave nothing behind', async t => {
  const { page, run } = await garage(t, { width: 320, height: 180 });
  await enter(page, run);
  const left = await run("(menu('pause'),menu('home'),({on:roam.on,market:market.on,live:roam.load.live.size,store:roam.load.store.size,crew:roam.load.crew.length,err:gl.getError()}))");
  assert.deepEqual(left, { on: false, market: false, live: 0, store: 0, crew: 0, err: 0 });
  await run("(drawHUD(),roam.open().then(()=>0))");
  assert.equal(await run('roam.on'), true, 'it opens a second time');
  await run("(gl.getExtension('WEBGL_lose_context').loseContext(),0)");
  await until(page, 'soft');
  await until(page, '!roam.on&&!market.on');
  assert.equal(await run('roam.load.crew.length'), 0);
});

// The builder of the city as the helper threads get it, with a checker behind it: under every metre of road lies ground,
// and nothing a car could drive through stands on it.
const checker = `
const {tiles,makeTile,outside,spot,net}=cityKit;let n=0;const holes=[],ghosts=[];
for(const i of job){const t=tiles[i];n++;const o=makeTile(t),L=t.lay,c=L?L.c:1,s=L?L.s:0,ox=L?L.x:t.x,oy=L?0:t.y,oz=L?L.z:t.z,pts=[],add=(x,y,z,k)=>pts.push([x,y,z,k,0]);
 if(t.kind==='node'){const q=t.n;for(let x=-q.reach;x<q.reach;x+=1.1)for(let z=-q.reach;z<q.reach;z+=1.1)if(outside(q.x+x,q.z+z,null,true)<-.3&&q.arms.every(a=>{const p=spot(a.r,a.s);return ((q.x+x-p.x)*p.s+(q.z+z-p.z)*p.c)*a.dir<-.3}))add(q.x+x,q.y,q.z+z,q.id)}
 else for(let e=t.a+.4;e<t.b-.4;e+=1.7){const near=net.nodes.some(q=>{const p=spot(t.r,e);return hypot(q.x-p.x,q.z-p.z)<q.reach+2});if(L&&near)continue;for(let x=-t.r.half+.3;x<t.r.half;x+=1.1){const p=spot(t.r,e,x);add(p.x,p.y,p.z,t.r.id+' '+floor(e))}}
 const G=new Map();for(const p of pts){const k=floor(p[0]/2)+','+floor(p[2]/2);if(!G.has(k))G.set(k,[]);G.get(k).push(p)}
 const cells=new Map();
 for(const p of o.pieces){const F=new Float32Array(p.I.buffer),N=new Int8Array(p.I.buffer);for(let k=0;k<p.idx.length;k+=3){
  const v=[0,1,2].map(q=>{const e=p.idx[k+q]*9;return [ox+F[e]*c+F[e+2]*s,oy+F[e+1],oz+F[e+2]*c-F[e]*s]}),[a,b,d]=v;
  if(N[p.idx[k]*36+13]>60){const D=(b[2]-d[2])*(a[0]-d[0])+(d[0]-b[0])*(a[2]-d[2]);if(D)for(let X=floor(min(a[0],b[0],d[0])/2);X<=max(a[0],b[0],d[0])/2;X++)for(let Z=floor(min(a[2],b[2],d[2])/2);Z<=max(a[2],b[2],d[2])/2;Z++)for(const P of G.get(X+','+Z)||[]){
   if(P[4])continue;const l=((b[2]-d[2])*(P[0]-d[0])+(d[0]-b[0])*(P[2]-d[2]))/D,m=((d[2]-a[2])*(P[0]-d[0])+(a[0]-d[0])*(P[2]-d[2]))/D;if(l<-1e-3||m<-1e-3||l+m>1.001)continue;if(abs(l*a[1]+m*b[1]+(1-l-m)*d[1]-P[1])<.34)P[4]=1}}
  if(L)continue;const e=min(24,1+floor(max(hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),hypot(b[0]-d[0],b[1]-d[1],b[2]-d[2]),hypot(a[0]-d[0],a[1]-d[1],a[2]-d[2]))/.4));
  for(let A=0;A<=e;A++)for(let B=0;A+B<=e;B++){const l=A/e,m=B/e,w=1-l-m,x=a[0]*l+b[0]*m+d[0]*w,z=a[2]*l+b[2]*m+d[2]*w,key=floor(x*2.5)+','+floor(z*2.5);if(cells.has(key))continue;const y=a[1]*l+b[1]*m+d[1]*w,u={},f=outside(x,z,u);if(f>-.45||!u.r)continue;const h=y-spot(u.r,u.s).y;if(h<.35||h>1.6||abs(u.x)<(u.r.middle?u.r.middle+.6:0))continue;cells.set(key,u.r.id+' '+floor(u.s)+' x '+u.x.toFixed(1))}}}
 for(const p of pts)if(!p[4])holes.push(p[3]);if(cells.size>7)ghosts.push(t.kind+' '+i+': '+[...cells.values()].slice(0,3).join(' | ')+' ('+cells.size+')')}
postMessage({n,holes,ghosts})`;

test('ground under every road, and everything that stands on one is solid', async t => {
  const { run } = await garage(t);
  const kit = await run('roam.helper()');
  assert.ok(kit.length > 1e5);
  // One piece in five here; THUNDER_ALL=1 looks at the whole city. Junctions and yards always.
  const count = 480, step = process.env.THUNDER_ALL ? 1 : 5, crews = 4;
  const parts = await Promise.all([...Array(crews).keys()].map(k => new Promise((good, fail) => {
    const code = `const {parentPort}=require('worker_threads');let onmessage;const postMessage=m=>parentPort.postMessage(m);\n${kit}\ncityKit.city();
      const all=cityKit.tiles.map((t,i)=>i).filter(i=>{const t=cityKit.tiles[i];return i%${step}===0||t.kind==='node'||t.r.id!=='loop'&&t.b>t.r.len-70}),job=all.filter((_,j)=>j%${crews}===${k});${checker}`;
    const w = new Worker(code, { eval: true });
    w.once('message', m => { good(m); w.terminate(); });
    w.once('error', fail);
  })));
  const sum = key => parts.flatMap(p => p[key]);
  assert.ok(parts.reduce((a, p) => a + p.n, 0) > count / step);
  assert.deepEqual(sum('holes').slice(0, 12), [], sum('holes').length + ' places without ground');
  assert.deepEqual(sum('ghosts').slice(0, 12), [], 'things a car could drive through');
});
