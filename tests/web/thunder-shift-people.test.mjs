// Version 1.0.28: they speak, blink and look at each other; people in the street; drivers in the cars.
// Version 1.0.27: real people. Fifteen faces, a page to choose the driver, and the same people in the story.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { garage, until, press, story } from './thunder-shift-page.mjs';
import { page as pageFile } from '../../games/thunder-shift/scripts/pack-story.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const ids = n => Array.from({ length: n }, (_, i) => 'm' + String(i).padStart(2, '0'));

test('people: all fifteen unpack to a standing body of the right size, near and far', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 200 });
  await run(`(tick=()=>{},globalThis.sizes={},(async()=>{for(const id of people.order){const d=await people.want(id);sizes[id]=[false,true].map(l=>{const c=people.corners(d,l),w=people.skin(c,people.poses.stand,new Float32Array(c.n*10));let a=9,b=-9,s=0,bad=0,ix=0;for(let i=0;i<w.length;i+=10){a=Math.min(a,w[i+1]);b=Math.max(b,w[i+1]);s=Math.max(s,Math.abs(w[i]));for(let k=0;k<10;k++)if(!Number.isFinite(w[i+k]))bad++}for(const i of c.idx)ix=Math.max(ix,i);return {low:a,high:b,wide:s,bad,n:c.n,fits:ix<c.n,tris:c.idx.length/3}})}globalThis.sized=true})(),0)`);
  await until(page, 'globalThis.sized');
  const s = await read(run, 'sizes'); assert.equal(Object.keys(s).length, 15);
  for (const [id, both] of Object.entries(s)) {
    for (const q of both) {
      assert.equal(q.bad, 0, id); assert.ok(q.fits, id); assert.ok(Math.abs(q.low) < .06, `${id} ${q.low}`);
      assert.ok(q.high > 1.5 && q.high < 2.1, `${id} ${q.high}`); assert.ok(q.wide > .2 && q.wide < .6, `${id} ${q.wide}`);
    }
    assert.ok(both[1].n < both[0].n * .6 && both[1].tris < 22000, `${id} ${both[1].n} ${both[1].tris}`);
  }
  assert.deepEqual(errors, []);
});

test('people: a driver is chosen from home, kept, and stands beside the car', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 640, height: 360 });
  await run("(cfg.tale={done:[]},menu('home'),0)"); await until(page, "state==='home'&&hits.some(h=>h.id==='driver')");
  await press(page, run, 'driver'); await until(page, "state==='driver'&&people.show.id==='veer'&&hits.some(h=>h.id==='pickDriver')");
  await press(page, run, 'whoNext'); await until(page, "people.show.id==='pip'"); await press(page, run, 'pickDriver');
  assert.equal(await run('people.mine()'), 'pip'); await press(page, run, 'back'); await until(page, "state==='home'");
  assert.ok(await run('people.shown()')); assert.equal(await run("JSON.parse(JSON.stringify(cfg)).driver"), 'pip'); assert.deepEqual(errors, []);
});

test('people: rivals open with their mission and the secret one is not listed before', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 200 });
  const at = n => read(run, `(cfg.tale={done:${JSON.stringify(ids(n))}},people.list().map(c=>[c.id,people.isOpen(c)]))`);
  const a = Object.fromEntries(await at(0)), b = Object.fromEntries(await at(12)), z = Object.fromEntries(await at(26));
  assert.deepEqual(Object.keys(a).filter(k => a[k]).sort(), ['bash', 'biscuit', 'dsouza', 'neon', 'pip', 'veer']);
  assert.ok(!('tara' in a) && !('tara' in b) && z.tara); assert.ok(b.hammer && b.duchess && !b.zero); assert.ok(Object.values(z).every(Boolean)); assert.equal(Object.keys(z).length, 15);
  // Somebody who is still closed cannot be chosen, and a saved choice that is closed falls back to Veer.
  await run("(cfg.tale={done:[]},cfg.driver='zero',menu('driver'),people.show.pick='zero',0)"); await until(page, "hits.some(h=>h.id==='whoNext')");
  assert.ok(!await run("hits.some(h=>h.id==='pickDriver')")); await run("(menu('pickDriver'),0)"); assert.equal(await run('people.mine()'), 'veer');
  assert.deepEqual(errors, []);
});

test('people: whoever speaks moves the lips, eyes blink, the others look at the speaker', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180 });
  await run("(tick=()=>{},globalThis.pair=()=>{const o=[['bash',0,0,0],['veer',1.2,1.2,-90]].map(([who,X,Z,a])=>({who,X,Z,y:0,a:a*PI/180,mesh:people.mesh(who,'stand')}));return o},globalThis.two=pair(),0)"); await until(page, 'two.every(c=>c.mesh.buf)');
  const o = await read(run, `(()=>{cam={...cam,x:0,y:1.5,z:-3,a:0};const jaw=[],mute=[],shut=[];for(let i=0;i<900;i++){time+=1/30;const open=i<600?(sin(i*.9)>0?.9:0):0;const say=i<600?{who:'bash',open}:null;people.live(two,say);const b=two[0].life,v=two[1].life;if(!b||!v)continue;if(i<600)jaw.push(b.jaw);if(i>640)jaw.still=max(jaw.still||0,b.jaw);mute.push(v.jaw);const p=people.manner(two[1],two,say,0);shut.push(p.face[0])}return {open:max(...jaw),shut:min(...jaw.slice(50)),still:jaw.still,mute:max(...mute),blink:max(...shut),calm:shut.filter(v=>v<.05).length/shut.length,turn:two[1].life.yaw}})()`);
  assert.ok(o.open > .6 && o.shut < .35, 'the mouth opens and closes'); assert.ok(o.still < .05 && o.mute === 0, 'and rests when nobody speaks'); assert.ok(o.blink > .6 && o.calm > .8, `blinking ${o.blink} ${o.calm}`); assert.ok(Math.abs(o.turn) > 15, `a look at the speaker ${o.turn}`);
  // Teeth and a dark hollow are behind the lips of everyone, in both copies.
  assert.ok(await run("(async()=>{for(const id of ['veer','duchess']){const d=await people.want(id);for(const l of [false,true]){const c=people.corners(d,l);if(!(c.n>d[l?'lite':'full'].n+100))return false}}return true})()"));
  assert.deepEqual(errors, []);
});

const PLAY = n => `(async()=>{for(let i=0;i<${n}*60;i++){if(i%90===0)await new Promise(f=>setTimeout(f,6));const dt=1/60;time+=dt;update(dt,{axis:0});crew.ready();tale.tick(dt);if(tale.hold&&i%6===0){camera(dt);roam.stream()}if(i%20===0&&tale.scene)shotsSeen.add(tale.scene.name+tale.scene.i);if(tale.voices?.now)linesSaid.add(tale.voices.now.id);if(OVER())break}return true})()`;
test('five missions open with a picture without words, and a second try goes straight to the wheel', { timeout: 150000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180 }); await story(page, run, ids(2));
  const data = JSON.parse(readFileSync(pageFile, 'utf8').match(/<script type="application\/json" id="story">([\s\S]*?)<\/script>/)[1]), M = Object.fromEntries(data.missions.map(m => [m.id, m]));
  for (const id of ['m02', 'm03', 'm05', 'm10', 'm14']) { const c = M[id].scenes[M[id].before]; assert.ok(c.shots.every(q => !q.lines.length && q.seconds > 2 && q.seconds < 6), id); assert.ok(c.shots.reduce((a, q) => a + q.seconds, 0) < 9, `${id} is short`); }
  for (const [id, who, lines] of [['m06', ['tick', 'tock', 'veer'], 2], ['m09', ['duchess', 'veer'], 1], ['m15', ['professor', 'veer'], 3], ['m20', ['badge', 'veer'], 2]]) { const c = M[id].scenes[M[id].after.scenes[0]]; assert.deepEqual([...new Set(c.people.map(p => p.who))].sort(), who, id); assert.equal(c.shots.flatMap(q => q.lines).length, lines, id); }
  assert.deepEqual(M.m04.scenes.m04_key.people.map(p => p.who), ['veer', 'biscuit']);
  await run("(tick=()=>{},globalThis.shotsSeen=new Set,globalThis.linesSaid=new Set,globalThis.OVER=()=>!tale.scene&&tale.phase!=='before',tale.next='m03',marketStart(),state='race',0)");
  assert.equal(await run('tale.phase'), 'before'); await run(PLAY(40)); assert.deepEqual(await read(run, '[...shotsSeen]'), ['rain_lesson0']); assert.deepEqual(await read(run, '[...linesSaid]'), []); assert.deepEqual(await read(run, "[tale.m.id,tale.scene,tale.phase]"), ['m03', null, 'grid']);
  await run("(tale.next='m03',marketStart(),state='race',0)"); assert.equal(await run('tale.phase'), 'grid'); assert.deepEqual(errors, []);
});

test('people stand in the street and drivers sit in the cars, but not both at once', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180 }); await run("(cfg.quality=1,cfg.autoGfx=false,cfg.traffic=false,0)"); await story(page, run, ids(5));
  await run("(tick=()=>{},state='race',roam.putOn(roam.net.roads.loop,60,1),tale.hold=null,globalThis.look_=()=>{time+=.4;camera(1/60);roam.stream();paintWorld()},0)");
  await until(page, "(camera(1/60),roam.stream(),!roam.wantedLeft())"); await until(page, "(look_(),units.some(u=>u.driver&&u.driver.street))");
  const o = await read(run, "{street:units.filter(u=>u.driver?.street).length,listed:crew.list.some(c=>c.street),wheel:people.atWheel(),seat:people.seat.get(bodyID())?.length}");
  assert.ok(o.street > 0 && o.street <= 8, `${o.street} near`); assert.ok(!o.listed, 'nobody of them is in the way of the cars'); assert.equal(o.wheel, 'veer'); assert.equal(o.seat, 3);
  await until(page, "(look_(),units.some(u=>u.o.pose==='drive'))");
  await run("(tale.next='m04',marketStart(),tale.stage_('m04_key'),0)"); assert.equal(await run('people.atWheel()'), null, 'he has stepped out'); assert.ok(await run("crew.list.filter(c=>c.id==='biscuit').every(c=>people.sitting(c)===null)")); assert.deepEqual(errors, []);
});
