// Version 1.0.16: all maps lie in one world, and the large map leads the player through it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const city = async (t, size = { width: 320, height: 180 }, options = {}) => {
  const o = await garage(t, { ...size, ...options });
  await o.run("(cfg.autoGfx=false,cfg.quality=0,cfg.tale={done:opens.data().missions.map(m=>m.id),clock:185,car:'silver',left:true},tale.open(true),0)");
  await until(o.page, "roam.on&&tale.on&&!market.busy&&state==='race'&&!!wild.lots");
  await o.run(`(()=>{tick=()=>{};tale.hold=null;tale.black=0;tale.fade=null;tale.clock=185;law.quiet=true;
    globalThis.go=(T,each,hands={})=>{for(let i=0;i<T*60;i++){update(1/60,Object.assign({axis:0,gas:true,brake:false,boost:false,drift:false},hands));time+=1/60;roam.tick(1/60);if(each&&each())return i/60}return T};return 0})()`);
  return o;
};
// A driver who sees nothing but the line of the map: aims at a spot on it, slows down before each turn it names, presses keys only.
const FOLLOW = `globalThis.follow=T=>{let turns=new Set,hits=0,far=0;for(let i=0;i<T*60;i++){
  if(i%6===0){const r=atlas.route();if(!r)return {t:i/60,turns:turns.size,far};const gone=me.s-r.from,next=r.turns.find(t=>t.at-gone>-14);if(next&&next.at-gone<60)turns.add(next.name);
   let k=0,best=1e12;for(let j=0;j<min(r.pts.length,60);j++){const d=hypot(r.pts[j][0]-me.X,r.pts[j][1]-me.Z);if(d<best){best=d;k=j}}far=max(far,best);const look=7+me.speed*.5;let L=0;while(k<r.pts.length-1&&L<look){L+=hypot(r.pts[k+1][0]-r.pts[k][0],r.pts[k+1][1]-r.pts[k][1]);k++}
   const p=r.pts[k],d=delta(me.a,atan2(p[0]-me.X,p[1]-me.Z)),D=next?max(0,next.at-gone-12):900;let v=sqrt(8*8+2*4.5*D);v=min(v,34,abs(d)>.25?11:99);
   keys.clear();if(d>.04)keys.add('KeyD');if(d<-.04)keys.add('KeyA');if(me.speed<v)keys.add('KeyW');else if(me.speed>v+2)keys.add('KeyS')}
  update(1/60);time+=1/60;roam.tick(1/60)}return {t:T,left:true,turns:turns.size,far,road:roam.under.r.id,at:[me.X,me.Z,me.speed]}}`;

test('the four race tracks are districts of the same world, joined to its roads', { timeout: 60000 }, async t => {
  const { run, errors } = await city(t);
  const o = await read(run, `['sunset','copper','port','iron'].map(id=>{const r=roam.net.roads[id];let steep=0,low=9,high=-9,k=0;for(let s=0;s<r.len;s+=4){const p=roam.spot(r,s);steep=max(steep,abs(p.h));low=min(low,p.y);high=max(high,p.y);k=max(k,cityKit.inland(p.x,p.z)<20?1:0)}return {id,name:r.name,closed:r.closed,len:r.len,doors:r.nodes.length,steep,low,high,wet:k}})`);
  assert.deepEqual(o.map(r => r.name), ['Sunset Bay', 'Copper Pass', 'Neon Port', 'Iron Harbor']);
  for (const r of o) { assert.ok(r.closed && r.len > 1500 && r.doors >= 2, `${r.id} ${r.len} ${r.doors}`); assert.ok(r.steep < .14 && r.low > -.3 && r.high > 1, `${r.id} slope ${r.steep} from ${r.low} to ${r.high}`); assert.equal(r.wet, 0); }
  // Every road leads to every other one.
  const lost = await read(run, "(()=>{const R=Object.values(roam.net.roads),out=[];for(const a of R)for(const b of R)if(a!==b&&min(roam.cost(a,a.len/2,1,{r:b.id,s:b.len/2}),roam.cost(a,a.len/2,-1,{r:b.id,s:b.len/2}))>1e8)out.push(a.id+' '+b.id);return out})()");
  assert.deepEqual(lost, []);
  // Heights meet at every junction, and no two roads lie on top of each other away from one.
  assert.ok(await run("roam.net.nodes.every(n=>n.arms.every(a=>abs(roam.spot(a.r,a.s).y-n.y)<.6))"), 'heights at junctions');
  const over = await read(run, "(()=>{const R=Object.values(roam.net.roads),out=[];for(const r of R)if(r.extra)for(let s=0;s<r.len;s+=8){const p=roam.spot(r,s);if(r.nodes.some(o=>min(abs(o.s-s),r.closed?r.len-abs(o.s-s):9e9)<o.r+30))continue;for(const q of R)if(q!==r&&q.p.some((o,i)=>i%4===0&&hypot(o.x-p.x,o.z-p.z)<q.half+r.half+6))out.push(r.id+' '+round(s)+' '+q.id)}return out})()");
  assert.deepEqual(over, []); assert.deepEqual(errors, []);
});

test('in a mission nobody is led over the new roads', { timeout: 60000 }, async t => {
  const { run, errors } = await city(t);
  const cost = await read(run, "(()=>{const R=roam.net.roads,c=()=>min(...[1,-1].map(d=>roam.cost(R.neon,900,d,{r:'highway',s:3800}))),free=c();tale.m={};const m=c();tale.m=null;return [free,m]})()");
  assert.ok(cost[0] < cost[1] - 300, cost.join()); assert.deepEqual(errors, []);
});

for (const [goal, from] of [['dist2', 'highway'], ['dist3', 'neon'], ['dist4', 'ring'], ['dist5', 'dock'], ['dist0', 'copper']]) test(`whoever follows the line arrives: ${goal} from ${from}`, { timeout: 110000 }, async t => {
  const { run, errors } = await city(t);
  await run(`(cfg.auto=false,cfg.traffic=false,roam.putOn(roam.net.roads['${from}'],roam.net.roads['${from}'].len*.4,1,12),atlas.press('${goal}'),${FOLLOW},0)`);
  const r = await read(run, '(()=>{const r=atlas.route();return {name:roam.way.goal.name,done:r.done,len:r.len}})()'), o = await read(run, 'follow(420)');
  assert.equal(r.done, true); assert.ok(!o.left, `${r.name}, ${r.len} m: ${JSON.stringify(o)}`); assert.ok(o.turns >= 1, `no turns: ${JSON.stringify([r, o])}`); assert.ok(r.len / o.t > 7, 'without detours: ' + r.len / o.t); assert.deepEqual(errors, []);
});

for (const [name, size] of [['upright', { width: 390, height: 844 }], ['sideways', { width: 844, height: 390 }], ['on a small phone', { width: 640, height: 320 }]]) test('the large map moves, grows, and its buttons lie apart: ' + name, { timeout: 60000 }, async t => {
  const { page, run, errors } = await city(t, size); const draw = () => run('(drawHUD(),0)');
  await run('(market.map=true,drawHUD(),0)'); const a = await read(run, '[atlas.cx,atlas.cz,atlas.k]');
  const v = page.viewportSize(), x = v.width * .4, y = v.height * .55;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 40, y - 30, { steps: 4 }); await page.mouse.up();
  await run('(atlas.press("mapIn"),atlas.press("mapIn"),drawHUD(),0)'); const b = await read(run, '[atlas.cx,atlas.cz,atlas.k,roam.way.goal]');
  assert.ok(b[0] !== a[0] && b[2] > a[2] * 2 && b[3] === null, 'a drag is no mark: ' + b);
  await page.mouse.move(x, y); const under = await read(run, `atlas.at(${x},${y})`); await page.mouse.wheel(0, 200); const kept = await read(run, `atlas.at(${x},${y})`); assert.ok(Math.hypot(under[0] - kept[0], under[1] - kept[1]) < 2, 'the spot below the pointer stays');
  // Two fingers.
  const k0 = await run('atlas.k'); await run(`(()=>{const e=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,type:'pointerup'});atlas.down(e(71,100,150),'bigmap');atlas.down(e(72,200,150),'bigmap');atlas.move(e(72,300,150));atlas.up(e(71,100,150));atlas.up(e(72,300,150));return 0})()`); assert.ok(await run('atlas.k') > k0 * 1.5, 'pinch'); assert.equal(await run('roam.way.goal'), null);
  await run("(atlas.press('dist5'),drawHUD(),0)"); const B = await read(run, "hits.filter(h=>/^map[A-Z]/.test(h.id)).map(h=>[h.id,h.x-h.w/2,h.y-h.h/2,h.x+h.w/2,h.y+h.h/2])");
  assert.equal(B.length, 6); for (const q of B) assert.ok(q[1] >= 0 && q[2] >= 0 && q[3] <= v.width + 1 && q[4] <= v.height + 1, q.join()); for (const p of B) for (const q of B) if (p !== q) assert.ok(p[3] <= q[1] + 1 || q[3] <= p[1] + 1 || p[4] <= q[2] + 1 || q[4] <= p[2] + 1, p + ' over ' + q);
  // The drive waits while the map is open; afterwards the next turn is on the screen.
  const wait = await read(run, "(()=>{me.body.u=20;const s=me.s;return [s,atlas.tick(1/60),me.s]})()"); assert.ok(wait[1] && wait[0] === wait[2]);
  await press(page, run, 'mapGo'); await draw(); const card = await read(run, 'atlas.card'); assert.ok(card && card[0] >= 0 && card[0] + card[2] <= v.width, String(card));
  assert.equal(await read(run, "hits.filter(h=>h.id!=='bigmap'&&h.x-h.w/2<atlas.card[0]+atlas.card[2]&&h.x+h.w/2>atlas.card[0]&&h.y-h.h/2<atlas.card[1]+atlas.card[3]&&h.y+h.h/2>atlas.card[1]).length"), 0, 'nothing below the card'); assert.deepEqual(errors, []);
});
