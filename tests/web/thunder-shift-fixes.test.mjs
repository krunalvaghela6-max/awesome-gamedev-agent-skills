// Version 1.0.27: the map stays where it is put, the rain does not crackle, the dividers are really there, Bash and Pip wait at home.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { garage, until } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const ids = n => Array.from({ length: n }, (_, i) => 'm' + String(i).padStart(2, '0'));
const drive = async (t, v, done) => {
  const o = await garage(t, v);
  await o.run(`(cfg.auto=false,cfg.traffic=false,cfg.tale={done:${JSON.stringify(ids(done))},clock:190,car:'silver',left:true},tale.open(true),0)`);
  await until(o.page, "roam.on&&!market.busy&&state==='race'&&!tale.hold&&!tale.scene");
  return o;
};

for (const v of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) test(`map: stands still by itself and can be dragged anywhere, ${v.width} by ${v.height}`, { timeout: 120000 }, async t => {
  const { page, run, errors } = await drive(t, v, 26);
  // The automatic gas is on while the map opens.
  await run("(cfg.pedal=true,foot.hand=true,foot.on=true,me.speed=20,me.body.u=20,market.map=true,drawHUD(),0)"); assert.ok(await run("buttons().gas"));
  const a = await read(run, '[atlas.cx,atlas.cz,atlas.k]'); await run('(()=>{for(let i=0;i<300;i++)atlas.tick(1/60);drawHUD();return 0})()');
  assert.deepEqual(await read(run, '[atlas.cx,atlas.cz,atlas.k]'), a, 'five seconds later it is where it was');
  // A finger pulls it: the place under the finger goes with it, in every direction and at every size.
  const drag = async (dx, dy) => { const x = v.width / 2 - dx / 2, y = v.height / 2 - dy / 2, p = await read(run, `atlas.at(${x},${y})`);
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2); await page.mouse.move(x + dx, y + dy);
    const q = await read(run, `atlas.at(${x + dx},${y + dy})`), off = Math.hypot(p[0] - q[0], p[1] - q[1]) * await run('atlas.k'); await page.mouse.up(); return off; };
  for (let size = 0; size < 3; size++) {
    for (const [dx, dy] of [[120, 0], [-120, 0], [0, 120], [0, -120]]) assert.ok(await drag(dx, dy) < 3, `size ${size}, ${dx} ${dy}`);
    await run("(atlas.press('mapIn'),drawHUD(),0)");
  }
  const b = await read(run, '[atlas.cx,atlas.cz]'); await run('(()=>{for(let i=0;i<300;i++)atlas.tick(1/60);return 0})()');
  assert.deepEqual(await read(run, '[atlas.cx,atlas.cz]'), b, 'and it stays where it was let go'); assert.deepEqual(errors, []);
});

test('rain: a soft even sound without single hard knocks, and the loop has no seam', { timeout: 120000 }, async t => {
  const { run, errors } = await drive(t, { width: 320, height: 200 }, 9);
  const r = await read(run, "(()=>{unlock();engine();const d=street.fall.getChannelData(0);let p=0,q=0,s=0,m=0;for(const x of d){p=Math.max(p,Math.abs(x));s+=x*x}s/=d.length;let step=0;for(let i=1;i<d.length;i++)step=Math.max(step,Math.abs(d[i]-d[i-1]));for(const x of d)q+=x**4;return {peak:p/Math.sqrt(s),kurt:q/d.length/s/s,seam:Math.abs(d[0]-d[d.length-1]),step,sec:d.length/ac.sampleRate}})()");
  assert.ok(r.kurt < 4, `knocks ${r.kurt}`); assert.ok(r.peak < 7, `peak ${r.peak}`); assert.ok(r.seam <= r.step, 'seam'); assert.ok(r.sec >= 3); assert.deepEqual(errors, []);
});

test('garage: Bash and Pip wait at the garage until it burns', { timeout: 120000 }, async t => {
  const { page, run, errors } = await drive(t, { width: 480, height: 270 }, 4);
  await run("(roam.putOn(roam.net.roads.garage,roam.net.roads.garage.len-60,1),0)");
  await until(page, "crew.list.some(c=>c.id==='who:bash')&&crew.list.some(c=>c.id==='who:pip')");
  await run("(tale.save.done=JSON.parse('" + JSON.stringify(ids(25)) + "'),crew.clear(),0)"); await page.waitForTimeout(1500);
  assert.equal(await run("crew.list.filter(c=>/^who:/.test(c.id)).length"), 0);
  assert.deepEqual(errors, []);
});

test('city: wherever the middle of a road is solid, a divider can be seen', { timeout: 120000 }, async t => {
  const { run } = await garage(t, { width: 320, height: 200 }), kit = await run('roam.helper()');
  const code = k => `const {parentPort}=require('worker_threads');let onmessage;const postMessage=m=>parentPort.postMessage(m);\n${kit}\ncityKit.city();
    const {tiles,makeTile,spot}=cityKit,bad=[];let n=0;
    tiles.filter(t=>t.kind==='road'&&t.r.bars&&t.r.bars.some(([u,v])=>v>t.a&&u<t.b)).forEach((t,i)=>{if(i%8!==${k})return;const seen=new Set(),o=makeTile(t),P=[];for(let s=t.a;s<=t.b;s+=.5)P.push([s,spot(t.r,s)]);
     for(const p of o.pieces){const F=new Float32Array(p.I.buffer);for(let q=0;q<p.idx.length;q+=3){const v=[0,1,2].map(j=>[0,1,2].map(c=>F[p.idx[q+j]*9+c]+[t.x,t.y,t.z][c])),L=Math.max(...[0,1,2].map(j=>Math.hypot(v[j][0]-v[(j+1)%3][0],v[j][2]-v[(j+1)%3][2]))),E=Math.min(12,1+Math.ceil(L/.8));if(E>11&&L>14)continue;
      // Only what comes near the middle line is looked at closely.
      const [cx,cy,cz]=[0,1,2].map(c=>(v[0][c]+v[1][c]+v[2][c])/3);let near=1e9,at=0;for(const [,g] of P){const d=(cx-g.x)**2+(cz-g.z)**2;if(d<near){near=d;at=g.y}}if(Math.sqrt(near)>L+2.5||Math.max(...v.map(q=>q[1]))<at-2||Math.min(...v.map(q=>q[1]))>at+3.2)continue;
      for(let A=0;A<=E;A++)for(let B=0;A+B<=E;B++){const w=[A/E,B/E,(E-A-B)/E],[x,y,z]=[0,1,2].map(c=>w[0]*v[0][c]+w[1]*v[1][c]+w[2]*v[2][c]);const e=P.find(([,g])=>Math.abs((x-g.x)*g.s+(z-g.z)*g.c)<.3&&Math.hypot(x-g.x,z-g.z)<2.2);if(!e)continue;const g=e[1],X=Math.abs((x-g.x)*g.c-(z-g.z)*g.s),h=y-g.y;if(X<t.r.middle+.15&&h>.12&&h<1.2)seen.add(Math.floor(e[0]))}}}
     for(let s=Math.ceil(t.a)+2;s<t.b-2;s++)if(t.r.bars.some(([u,v])=>s>u+2&&s<v-2)){n++;if(!seen.has(s))bad.push(t.r.id+' '+s)}});
    postMessage({n,bad})`;
  const parts = await Promise.all([0, 1, 2, 3].map(k => new Promise((good, fail) => { const w = new Worker(code(k), { eval: true }); w.once('message', m => { good(m); w.terminate(); }); w.once('error', fail); })));
  const n = parts.reduce((s, p) => s + p.n, 0), bad = parts.flatMap(p => p.bad); assert.ok(n > 300, String(n));
  assert.ok(bad.length < n * .01, `${bad.length} of ${n}: ${bad.slice(0, 12).join(', ')}`);
});
