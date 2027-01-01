// Version 1.0.19: clear lanes at the toll plaza, and a finished front on every car.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { garage } from './thunder-shift-page.mjs';

test('toll plaza: no post stands in a lane, before or behind the booths', { timeout: 60000 }, async t => {
  const { run } = await garage(t);
  const kit = await run('roam.helper()');
  const code = `const {parentPort}=require('worker_threads');let onmessage;const postMessage=m=>parentPort.postMessage(m);\n${kit}\ncityKit.city();
    const {tiles,makeTile,spot,TOLL}=cityKit,found=new Set(),kinds={posts:0};
    for(const t of tiles){if(t.kind!=='road'||t.r.id!=='highway'||t.b<TOLL-45||t.a>TOLL+45)continue;const P=spot(t.r,TOLL),o=makeTile(t);
     for(const p of o.pieces){const F=new Float32Array(p.I.buffer);for(let k=0;k<p.idx.length;k+=3)for(let A=0;A<=12;A++)for(let B=0;A+B<=12;B++){
      const w=[A/12,B/12,(12-A-B)/12],q=[0,1,2].map(c=>w.reduce((s,f,j)=>s+f*F[p.idx[k+j]*9+c],0)),x=t.x+q[0]-P.x,y=t.y+q[1]-P.y,z=t.z+q[2]-P.z,X=Math.abs(x*P.c-z*P.s),S=x*P.s+z*P.c;
      if(Math.abs(S)>24||y<.6||y>4.2)continue;if([3.75,9.15,14.55,19.95].some(l=>Math.abs(X-l)<1.75))found.add(X.toFixed(1)+' at '+S.toFixed(0));else if(X<25)kinds.posts++}}}
    postMessage({found:[...found],posts:kinds.posts})`;
  const o = await new Promise((good, fail) => { const w = new Worker(code, { eval: true }); w.once('message', m => { good(m); w.terminate(); }); w.once('error', fail); });
  assert.ok(o.posts > 200, 'the booths and posts are there ' + o.posts);
  assert.deepEqual(o.found.slice(0, 8), [], 'something stands in a lane');
});

test('every car has a finished front: lamps that sweep back, a number plate, a closed nose', { timeout: 60000 }, async t => {
  const { run, errors } = await garage(t, { width: 320, height: 200 });
  const all = await run(`(tick=()=>{},cars.map((c,id)=>{const b=makeCar(c.body,cfg.spec[id],true),[Z]=carSize(c.body);let lo=9,hi=-9,ink=0,inkL=9,inkR=-9,white=0,far=0,off=0;const near=(i,c)=>c.every((v,k)=>Math.abs(v-b[i+6+k])<1e-4),INK=rgb(0x0d0f13),WHITE=rgb(0xe4e5df);
    for(let i=0;i<b.length;i+=10){const [x,y,z]=[b[i],b[i+1],b[i+2]];if(z<1.4)continue;
     if(Math.abs(b[i+9]-2.25)<.01&&Math.abs(x)>.25){lo=Math.min(lo,z);hi=Math.max(hi,z)}
     if(Math.abs(x)<.24&&z>Z&&b[i+9]===4){if(near(i,INK)){ink++;inkL=Math.min(inkL,x);inkR=Math.max(inkR,x)}if(near(i,WHITE)){white++;far=Math.max(far,z)}}}
    return {name:c.name,sweep:hi-lo,ink,wide:inkR-inkL,white}}))`);
  assert.equal(all.length, 28);
  for (const c of all) {
    assert.ok(c.sweep > .12, `${c.name}: lamps are flat plates (${c.sweep.toFixed(3)})`);
    assert.ok(c.white >= 30 && c.ink > 200 && c.wide > .25, `${c.name}: no number plate in front ${JSON.stringify(c)}`);
  }
  assert.deepEqual(errors, []);
});
