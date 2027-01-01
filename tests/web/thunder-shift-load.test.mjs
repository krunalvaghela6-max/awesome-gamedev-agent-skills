// Version 1.0.22: how much one picture asks of the graphics chip. A software renderer hides this, a phone does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, story, upTo } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const drive = async (t, road, at) => {
  const o = await garage(t, { width: 844, height: 390 }); await story(o.page, o.run, upTo(8));
  await o.run(`(async()=>{tick=()=>{};cfg.autoGfx=false;cfg.quality=0;cfg.traffic=false;scaleRes=1;renderSizes();tale.next=null;tale.m=null;state='race';roam.putOn(roam.net.roads.${road},${at},1);for(let i=0;i<400;i++){roam.tick(.02);roam.stream();if(!roam.wantedLeft()&&i>5)break;await new Promise(f=>setTimeout(f,8))}tale.hold=null;tale.black=0;for(let i=0;i<8;i++){time+=.03;camera(.03);paintWorld()}return 0})()`); return o;
};

for (const [road, at, most] of [['loop', 2075, 1250000], ['highway', 2200, 1100000]]) test(`the fast setting stays light on ${road}`, { timeout: 120000 }, async t => {
  const { run, errors } = await drive(t, road, at);
  const n = await run(`(()=>{let n=0;const A=gl.drawArrays,E=gl.drawElements;gl.drawArrays=(m,a,c)=>{n+=c;A.call(gl,m,a,c)};gl.drawElements=(m,c,k,a)=>{n+=c;E.call(gl,m,c,k,a)};time+=.03;camera(.03);paintWorld();delete gl.drawArrays;delete gl.drawElements;return n})()`);
  assert.ok(n > 200000 && n < most, `${n} corners in one picture`); assert.deepEqual(errors, []);
});

test('the car is stored with shared corners and bends on them without losing its shape', { timeout: 120000 }, async t => {
  const { run, errors } = await drive(t, 'highway', 1500);
  const r = await read(run, '[homeCar.b.length/10,homeCar.w.length/10,homeCar.idx.length,homeCar.slim.count,gl.getError()]');
  assert.ok(r[1] < r[0] * 0.3 && r[2] === r[0] && r[3] < r[0] * 0.4 && r[3] > 20000, r.join()); assert.equal(r[4], 0);
  // Every corner of the list is the corner of the full body.
  assert.ok(await run('homeCar.idx.every((j,i)=>i%7||[0,1,2,3,9].every(k=>homeCar.w[j*10+k]===homeCar.b[i*10+k]))'));
  const moved = await read(run, '(()=>{const d={revision:1,hits:[{side:1,end:1,along:true,crush:1}]},a=homeCar.slim.w.slice();updatePanels(homeCar.slim,d);let m=0;a.forEach((v,i)=>m=max(m,abs(v-homeCar.slim.w[i])));updatePanels(homeCar.slim,null);let b=0;a.forEach((v,i)=>b=max(b,abs(v-homeCar.slim.w[i])));return [m,b]})()');
  assert.ok(moved[0] > 0.1, 'it bends'); assert.equal(moved[1], 0, 'and is mended'); assert.deepEqual(errors, []);
});
