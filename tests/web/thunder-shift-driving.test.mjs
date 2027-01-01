// Car bodies, driving help and the story captions, checked in the real page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage } from './thunder-shift-page.mjs';

const still = '(tick=()=>{},0)';
const start = `(()=>{if(pending){pending.fn();pending=null}launch();if(pending){pending.fn();pending=null}state='race';countTime=0})()`;
const drive = n => `(()=>{let worst=0,hits=0;for(let i=0;i<${n}&&state==='race';i++){time+=1/30;update(1/30);worst=Math.max(worst,Math.abs(me.x))}return {worst,boosted:me.boost,s:me.s,state,won}})()`;

test('every body is closed, finite and round at the corners', async t => {
  const { run } = await garage(t);
  await run(still);
  const all = await run(`cars.map((c,id)=>{const b=makeCar(c.body,cfg.spec[id],true),[Z,X]=carSize(c.body);let bad=0,unit=0,corner=0,nose=0;
    for(let i=0;i<b.length;i+=10){for(let k=0;k<10;k++)if(!Number.isFinite(b[i+k]))bad++;
     const l=Math.hypot(b[i+3],b[i+4],b[i+5]);if(Math.abs(l-1)>.02)unit++;
     if(b[i+9]===1&&b[i+1]>.3&&b[i+1]<.6){if(Math.abs(b[i])>X*.86)corner=Math.max(corner,b[i+2]);if(Math.abs(b[i])<.1)nose=Math.max(nose,b[i+2])}}
    return {name:c.name,bad,unit:unit/(b.length/10),sweep:nose-corner}})`);
  assert.equal(new Set(all.map(c => c.name)).size, 28);
  for (const c of all) {
    assert.equal(c.bad, 0, c.name);
    assert.ok(c.unit < 0.002, `${c.name}: ${c.unit} of normals are not unit length`);
    assert.ok(c.sweep > 0.15, `${c.name}: the corner sits only ${c.sweep} m behind the nose`);
  }
});

test('a save from the six-car version keeps its cars and gains the new ones', async t => {
  const init = `if(!localStorage.getItem('apextide.offline.4'))localStorage.setItem('apextide.offline.4',JSON.stringify({car:2,funds:1234,ironHarbor:1,hdBuild:2,
    spec:Array.from({length:6},()=>({paint:7,rims:2,stripe:0,wing:1,parts:[2,1,0]}))}))`;
  const { run, errors } = await garage(t, { init });
  assert.deepEqual(await run('[cfg.car,cfg.funds,cfg.spec.length,cfg.spec[5].paint,cfg.spec[27].parts.length]'), [2, 1234, 28, 7, 3]);
  await run(still);
  await run('(cfg.car=27,chooseVehicle(),camera(.03),paintWorld())');
  assert.deepEqual(errors, []);
});

test('easy driving holds the road by itself but leaves nitro to the player', async t => {
  const { run } = await garage(t);
  await run(still);
  assert.equal(await run('cfg.helper'), 1);
  await run('(cfg.mode=1,cfg.route=0,cfg.laps=1,cfg.sky=1,0)');
  await run('launch()');
  await run(start);
  const result = await run(drive(900));
  assert.ok(result.worst < 7, 'stays off the barriers: ' + result.worst);
  assert.ok(result.s > 1000);
  assert.equal(result.boosted, false);
  assert.equal(await run('me.chassis.loss'), 0);
});

test('the player always overrides the help, and it can be turned off', async t => {
  const { run } = await garage(t);
  await run(still);
  await run('(cfg.mode=1,cfg.route=0,cfg.laps=1,0)');
  await run('launch()');
  await run(start);
  const hold = "{axis:0,gas:false,brake:false,drift:false,boost:false}";
  assert.equal(await run(`(me.speed=40,autoDrive({...${hold},axis:1},1/30).axis)`), 1);
  assert.equal(await run(`autoDrive({...${hold},brake:true},1/30).brake`), true);
  assert.equal(await run(`autoDrive({...${hold},boost:true},1/30).boost`), true);
  assert.deepEqual(await run("[1,2,3].map(()=>(menu('helper'),cfg.helper))"), [2, 0, 1]);
});

test('help hangs back while tailing and finishes the chapter', async t => {
  const { run } = await garage(t);
  await run(still);
  await run('playChapter(4)');
  await run(start);
  assert.equal(await run('mission.type'), 'tail');
  const result = await run(drive(1500));
  assert.equal(result.won, true);
  assert.ok(await run('mission.maxSpot<.5'));
});

for (const [name, width, height] of [['landscape', 844, 390], ['portrait', 390, 844]]) {
  test('story captions stay small and off the road, ' + name, async t => {
    const { run } = await garage(t, { width, height });
    await run(still);
    await run('playChapter(0)');
    await run(start);
    await run(drive(30));
    // Measure the longest message in the campaign.
    const box = await run(`(()=>{const all=Array.from({length:12},(_,i)=>chapter(i).radio).flat().sort((a,b)=>b[2].length-a[2].length)[0];
      comms={who:all[1],text:all[2],t:3,age:1};camera(.03);const f=drawComms,old=rect,seen=[];rect=(...a)=>{seen.push(a);return old(...a)};
      let inside=[];drawComms=(...a)=>{seen.length=0;f(...a);inside=seen[0]};drawHUD();rect=old;drawComms=f;return inside.slice(0,4)})()`);
    const [x, y, w, h] = box;
    assert.ok(w <= width * 0.57 && h <= 100, box.join());
    // Clear of the car, which sits in the middle, and of the steering buttons below.
    if (name === 'landscape') assert.ok(x + w < width * 0.36, box.join());
    else assert.ok(y + h < height * 0.38, box.join());
    const button = await run("(()=>{const h=hits.find(h=>h.id==='left');return h.y-h.h/2})()");
    assert.ok(y + h < button, box.join());
  });
}

test('no rock, wall, low branch or street furniture stands in the road on any map', async t => {
  const { run } = await garage(t);
  await run('(tick=()=>{},0)');
  // Every corner and edge middle between 0.35 and 2.6 m above the road, against the centre line.
  const hits = await run(`[0,1,2,3].map(id=>{cfg.route=id;build();const cells=new Map(),first=road(0,0),near=[];
    for(let s=0;s<6000;s+=2){const q=road(s,0);if(s>400&&Math.hypot(q.x-first.x,q.z-first.z)<3)break;const k=(q.x>>4)+','+(q.z>>4);(cells.get(k)||cells.set(k,[]).get(k)).push([q.x,q.y,q.z,s])}
    let n=0,where=0;for(const {b,near:side} of sectors)for(let i=0;i<b.length;i+=30){const m=b[i+9];if(!(side||m>8.5&&m<9.5||m===18||m===8))continue;
      for(const w of [[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5]]){const [x,y,z]=[0,1,2].map(k=>b[i+k]*w[0]+b[i+10+k]*w[1]+b[i+20+k]*w[2]);let d=99,h=0,at=0;
        for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const t of cells.get(((x>>4)+a)+','+((z>>4)+c))||[]){const e=Math.hypot(t[0]-x,t[2]-z);if(e<d&&Math.abs(y-t[1])<9){d=e;h=y-t[1];at=t[3]}}
        if(d<8.4&&h>.35&&h<2.6){n++;where=at}}}
    return n?id+': '+n+' near '+where+' m':''}).join('')`);
  assert.equal(hits, '');
});

test('every map has roadside life, drawn only when it is close enough to see', async t => {
  const { run } = await garage(t);
  await run('(tick=()=>{},0)');
  const maps = await run(`[0,1,2,3].map(id=>{cfg.route=id;cfg.quality=0;build();me.s=600;camera(.02);paintWorld();
    const side=sectors.filter(s=>s.near),seen=side.filter(s=>s.gap<92);
    return {id,pieces:side.length,far:side.filter(s=>s.gap>=92&&visible.includes(s)).length,close:seen.filter(s=>visible.includes(s)).length,
      triangles:side.reduce((n,s)=>n+s.b.length/30,0)|0}})`);
  for (const m of maps) {
    assert.ok(m.pieces >= 20, JSON.stringify(m));
    assert.ok(m.triangles > 9000, JSON.stringify(m));
    assert.ok(m.close >= 1, JSON.stringify(m));
    assert.equal(m.far, 0, JSON.stringify(m));
  }
});
