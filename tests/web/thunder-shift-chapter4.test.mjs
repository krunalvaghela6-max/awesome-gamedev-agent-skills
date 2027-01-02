// Chapter 4: a food van, the car under the cover, one inspector, sirens for one car only, and who Static is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, story, mission, upTo } from './thunder-shift-page.mjs';

// The same steps as the game, without pictures: seconds of play, the driver's hands, and when to stop.
const play = (seconds, stop = 'false', hands = '{}') => `(()=>{const said=[];let was='',t=0;const dt=1/60;while(t<${seconds}){t+=dt;time+=dt;if(state==='race'){for(let i=0;i<2;i++)update(dt/2,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},${hands}));crew.ready();tale.learn(dt);tale.tick(dt)}const n=tale.voices.now;if(n&&n.id!==was)said.push(was=n.id);if(${stop})break}return {t,said}})()`;
const OVER = "tale.phase==='won'||tale.phase==='lost'", BOOST = '{boost:me.nitro>60||me.boost&&me.nitro>5}';
const words = run => run("(()=>{const old=g.fillText,all=[];g.fillText=(s,...a)=>{all.push(s);old.call(g,s,...a)};drawHUD();delete g.fillText;return all.join('|')})()");
const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const begin = async (t, n) => { const o = await garage(t, { width: 320, height: 180 }), id = 'm' + String(n).padStart(2, '0'); await story(o.page, o.run, upTo(n)); await mission(o.run, id); await o.run('(tale.hold=null,tale.black=0,0)'); o.again = async (lost = 0) => { await o.run(`(tale.lostAt='${id}',tale.lostHere=${lost},tale.next='${id}',marketStart(),0)`); await mission(o.run, id); await o.run('(tale.hold=null,tale.black=0,0)'); }; return o; };
const inOrder = (said, ids) => { let k = -1; for (const i of ids) { const n = said.indexOf(i); assert.ok(n > k, `${i} in ${said.join()}`); k = n; } };

const OPEN = `((tale.hold==='load'||tale.hold==='card')&&(tale.black=0,tale.hold=null),false)`;

const SHUT = '(tale.hold=null,tale.black=0,0)';
// Everything a scene does to the ear, in order: sounds, and the lines as they begin.
const EAR = "(()=>{globalThis.ear=[];if(!globalThis.play0){globalThis.play0=foley.play;foley.play=n=>{ear.push(n);play0(n)}}return 0})()";

test('mission 17: the slowest car wins, and the beaten ones cheer', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 17);
  assert.equal(await run('tale.scene.name'), 'van_keys'); let o = await run(play(40, `(${OPEN},race.phase==='run')`)); inOrder(o.said, ['m17_01', 'm17_02', 'm17_03']); assert.equal(await run('storyCar().id'), 'van');
  assert.deepEqual(await read(run, '[race.cars.length,race.crowd.length]'), [4, 6]); o = await run(play(170, OVER, BOOST)); assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m17_04']); assert.ok(await run('race.cheered')); assert.ok(await run('me.speed*3.6<160'));
  o = await run(play(9, 'tale.scene')); assert.equal(await run('tale.scene.name'), 'finish_line'); await run(SHUT); o = await run(play(1)); assert.ok(await run('!tale.awake()'), 'engine off'); assert.equal(await run('crew.list.filter(c=>c.cheer&&!c.gone).length'), 6); o = await run(play(40, '!tale.scene')); inOrder(o.said, ['m17_05', 'm17_06']);
  await again(); await run(play(190, `(${OPEN},${OVER})`)); assert.deepEqual(await read(run, '[tale.phase,race.place>1]'), ['lost', true], 'nobody wins this one without a hand on Boost');
  assert.deepEqual(errors, []);
});

test('mission 18: the cloth comes off, nothing plays until the engine starts, nobody else drives', { timeout: 120000 }, async t => {
  const { run, errors } = await begin(t, 18);
  assert.equal(await run('tale.scene.name'), 'under_the_cover'); await run(play(6)); await run(EAR);
  // Before it moves, the cloth lies over all of the car: no part of the body looks through.
  assert.equal(await run(`(()=>{const v=tale.sheet.sheet.v,k=(x,z)=>round(x/.12)+','+round(z/.12),top=new Map();for(let i=0;i<v.length;i+=10){const q=k(v[i],v[i+2]);top.set(q,max(top.get(q)||0,v[i+1]))}let bad=0;for(const b of [homeCar.b,homeCar.panes&&homeCar.panes.b||[]])for(let i=0;i<b.length;i+=10){const y=top.get(k(b[i],b[i+2]));if(y!==undefined&&b[i+1]>y+.03)bad++}return bad})()`), 0);
  assert.deepEqual(await read(run, '[tale.awake(),song.want()]'), [false, null]); let o = await run(play(45, 'tale.awake()')); inOrder(['m18_01', ...o.said], ['m18_01', 'm18_02', 'm18_03', 'm18_04']); assert.ok(await run('tale.sheet.sheet.at===1'), 'the cloth is off');
  assert.deepEqual((await run('ear')).filter((x, i, a) => x !== a[i - 1]), ['cloth', 'key', 'gravel', 'car_door', 'start']); await run(play(.5)); assert.deepEqual(await read(run, '[song.want().k,market.lights,tale.sky().dawn]'), ['piano', true, .8]);
  await run(play(20, `(${OPEN},tale.phase==='drive'&&!tale.hold&&!tale.scene)`)); assert.deepEqual(await read(run, '[tale.sky().dawn,dawn.now()[1],crew.list.length,law.units.length,!!tale.m.limit,song.want().k]'), [1, 1, 0, 0, false, 'piano']);
  await run(play(120, OVER)); assert.equal(await run('tale.phase'), 'won'); assert.deepEqual(errors, []);
});

test('mission 19: one inspector for four minutes, and she stays close', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 19);
  await run('(globalThis.most=0,globalThis.far=0,0)'); let o = await run(play(300, `(most=max(most,law.units.length),far+=law.units.length&&hypot(law.units[0].X-me.X,law.units[0].Z-me.Z)<90?1:0,${OVER})`)); assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m19_01', 'm19_02']);
  assert.equal(await run('most'), 1, 'she comes alone'); assert.ok(await run('far>60*140'), `${await run('far/60')} seconds within 90 m`); assert.ok(await run('tale.run>=240'));
  await run(play(9, 'tale.scene')); assert.equal(await run('tale.scene.name'), 'siren_off'); await run(SHUT); await run(play(2)); assert.equal(await run('crew.list.filter(c=>c.siren).length'), 1); o = await run(play(40, '!tale.scene')); inOrder(o.said, ['m19_03', 'm19_04', 'm19_05']);
  await again(); await run(play(60, `(${OPEN},${OVER})`, '{brake:true}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'ARRESTED']); assert.deepEqual(errors, []);
});

test('mission 20: three police cars, all of them after the grey car', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 20);
  // Traffic of three police cars is never twice the same. Like a player, this driver has three tries, each a little easier.
  let o, k = 0;
  do {
    if (k) { await again(k); await run(play(20, `(${OPEN},race.phase==='run')`)); }
    o = await run(play(40, 'tale.run>19')); if (!k) inOrder(o.said, ['m20_01']); assert.equal(await run('law.units.length'), 0); await run('(globalThis.most=0,globalThis.shut=0,0)');
    o = await run(play(230, `(most=max(most,law.units.length),shut+=law.blocks.length,${OVER})`, BOOST)); assert.deepEqual(await read(run, '[most,shut]'), [3, 0]);
  } while (await run("tale.phase!=='won'") && ++k < 3);
  assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m20_02']); assert.ok(o.said.includes('m20_03'));
  o = await run(play(60, '!tale.m')); inOrder(o.said, ['m20_04', 'm20_05']);
  // A patrol car that holds the player at a crawl gives way: for three seconds it moves, not he.
  await again(1); await run(play(60, `(${OPEN},law.units.length>0)`));
  const shove = ease => read(run, `(()=>{const c=law.units[0],X=me.X,Z=me.Z,q=[c.X,c.Z];law.ease=${ease};me.body.u=me.body.v=me.body.r=0;c.a=me.a;c.X=X+cos(me.a)*1.6;c.Z=Z-sin(me.a)*1.6;const w=[c.X,c.Z];c.body.u=0;c.body.v=-3;crew.contact(me,c);const o=[hypot(me.X-X,me.Z-Z)>.01,hypot(c.X-w[0],c.Z-w[1])>.01];me.X=X;me.Z=Z;me.body.u=me.body.v=me.body.r=0;[c.X,c.Z]=q;c.body.v=0;law.ease=0;return o})()`);
  assert.deepEqual(await shove(0), [true, true]); assert.deepEqual(await shove(3), [false, true]);
  // Badge does not wait: whoever takes it slowly is second, or stopped by the police.
  await again(); await run(play(240, `(${OPEN},${OVER})`, '{brake:me.speed>30}')); assert.equal(await run('tale.phase'), 'lost'); assert.deepEqual(errors, []);
});

test('mission 21: to the lighthouse in time, or not', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 21);
  let o = await run(play(180, OVER)); assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m21_01', 'm21_02', 'm21_03', 'm21_04', 'm21_05']); assert.ok(await run('tale.run<135'));
  await again(); await run(play(200, `(${OPEN},${OVER})`, '{brake:tale.run>8}')); assert.equal(await run('tale.phase'), 'lost'); assert.ok(['TIME IS UP', 'WRECKED'].includes(await run('tale.lost[0]'))); assert.deepEqual(errors, []);
});

test('who Static is can be heard with closed eyes', { timeout: 120000 }, async t => {
  const { run, errors } = await begin(t, 21);
  await run(EAR); await run(`(tale.phase='won',tale.list=[],tale.stage_('m21_key'),${SHUT})`); await run('(globalThis.names=[],globalThis.hiss=[],0)');
  const watch = "(()=>{const S=tale.scene,q=S&&S.c.shots[S.i],v=tale.voices.now;if(q){const w=q.bed?.hiss,k=Math.min(1,S.t/tale.span(q));hiss.push(Array.isArray(w)?w[0]+(w[1]-w[0])*k:w||0)}if(v&&v.t>=0&&!ear.includes(v.id))ear.push(v.id);if(v&&v.id==='m21_key_01'&&names[names.length-1]!==tale.nameOf(v))names.push(tale.nameOf(v));return !S})()";
  await run(play(70, watch)); const ear = await run('ear'), only = ear.filter((x, i) => x !== ear[i - 1]);
  assert.deepEqual(only, ['car_door', 'gravel', 'wave', 'gravel', 'iron_door', 'stair', 'plank', 'm21_key_01', 'radio_off', 'm21_key_02', 'chair', 'stick', 'drag', 'stick', 'm21_key_03', 'm21_key_04', 'm21_key_05']);
  assert.equal(ear.filter(x => x === 'stair').length, 22); assert.deepEqual(await run('names'), ['Static', 'Tara'], 'the words on the screen do not tell it first');
  // The radio grows louder on every step, and is gone when the voice is in the room.
  const h = await run('hiss'), top = h.indexOf(Math.max(...h)); assert.ok(h.slice(1, top).every((x, i) => x >= h[i] - 1e-9)); assert.equal(h[h.length - 1], 0);
  // The disguise itself: four semitones lower, not a sample longer, not much quieter.
  const p = await read(run, "(()=>{if(!ac)audio();const r=ac.sampleRate,b=ac.createBuffer(1,r,r),d=b.getChannelData(0);for(let i=0;i<r;i++)d[i]=.5*Math.sin(i/r*Math.PI*2*220);const s=foley.shifted(b,2**(-4/12)),x=s.getChannelData(0);let n=0,e=0;const a=floor(r*.2),z=floor(r*.8);for(let i=a;i<z;i++){if(x[i-1]<0&&x[i]>=0)n++;e+=x[i]*x[i]}return [s.length===b.length,n/.6,Math.sqrt(e/(z-a))]})()");
  assert.ok(p[0]); assert.ok(Math.abs(p[1] - 174.6) < 4, `${p[1]} Hz`); assert.ok(p[2] > .28 && p[2] < .4, `${p[2]}`); assert.deepEqual(errors, []);
});

test('the flood: water holds the wheels, dawn belongs to chapter 4 only', { timeout: 120000 }, async t => {
  const { run, errors } = await begin(t, 21);
  const drag = "(()=>{let a=0;const X=me.X,Z=me.Z;for(let x=-60;x<60;x+=1.5)for(let z=-60;z<60;z+=1.5){const c={u:40};dawn.wade(c,X+x,Z+z,1);a=Math.max(a,40-c.u)}return a})()";
  const most = await run(drag); assert.ok(most > .6 && most < 1.6, `${most} m/s in a second`); assert.deepEqual(await read(run, 'dawn.now()'), [.45, 1]); assert.equal(await run('roam.wet()'), 0, 'the rain has stopped');
  await run(`(tale.next='m13',marketStart(),${SHUT})`); await run(play(1)); assert.deepEqual(await read(run, 'dawn.now()'), [0, 0]); assert.equal(await run(drag), 0); assert.deepEqual(errors, []);
});
