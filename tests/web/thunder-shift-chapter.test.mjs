// The prologue and chapter 1: the accident, races, gates, police, scenes and music.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press, story, mission, upTo, go } from './thunder-shift-page.mjs';

// The same steps as the game, without pictures: seconds of play, the driver's hands, and when to stop.
const play = (seconds, stop = 'false', hands = '{}') => `(()=>{const said=[];let was='',t=0;const dt=1/60;while(t<${seconds}){t+=dt;time+=dt;for(let i=0;i<2;i++)update(dt/2,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},${hands}));crew.ready();tale.learn(dt);tale.tick(dt);const n=tale.voices.now;if(n&&n.id!==was)said.push(was=n.id);if(${stop})break}return {t,said}})()`;
const BOOST = '{boost:me.nitro>60||me.boost&&me.nitro>5}';
const words = run => run("(()=>{const old=g.fillText,all=[];g.fillText=(s,...a)=>{all.push(s);old.call(g,s,...a)};drawHUD();delete g.fillText;return all.join('|')})()");
// The card with the mission's name goes when the streets are there.
const ready = async run => { for (let i = 0; i < 200 && (await run('!!tale.hold||tale.black>0')); i++) { await run(play(.3)); await new Promise(f => setTimeout(f, 20)); } };
const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));

test('the prologue: Tara, the bridge, the truck, the title, two years later the message', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run);
  assert.deepEqual(await read(run, '[tale.m.id,storyCar().id,tale.clockText(),race.cars.map(c=>c.id)]'), ['m00', 'monsoon', '3:21 AM', ['zero']]);
  let o = await run(play(70, "fall.phase==='swerve'")); assert.deepEqual(o.said, ['m00_01', 'm00_02', 'm00_key_01', 'm00_key_02', 'm00_key_03', 'm00_key_04', 'm00_03']); assert.ok(o.t > 35 && o.t < 60, `${o.t} s`);
  assert.deepEqual(await read(run, '[fall.held(),abs(race.cars.find(c=>c.id==="zero").s-me.s)<140,song.want()]'), [true, true, null], 'nobody steers and the music stops');
  // The truck is never touched: Tara gets past it. Whoever looks can see it.
  const near = await run(`(()=>{let d=99;const c=crew.list.find(c=>c.scenery&&c.q.kind==='lorry');for(let i=0;i<900&&fall.phase!=='slam';i++){time+=1/60;update(1/60,{axis:0});tale.tick(1/60);d=min(d,crew.contact(me,c)>0?0:1)}return [d,fall.phase]})()`);
  assert.deepEqual(near, [1, 'slam']);
  o = await run(play(8, "fall.phase==='drop'&&fall.t>1")); assert.ok(await run('me.fly&&me.fly.y<23.5'), 'the car falls'); assert.ok(await run('(camera(1/60),cam.y<4)'), 'seen from the water');
  await run(play(12, "fall.phase==='dark'&&fall.t>5.4")); assert.equal(await run('tale.covered()'), true); let seen = await words(run); assert.ok(seen.includes('THUNDER SHIFT'), seen);
  assert.deepEqual(await read(run, '[cfg.tale.done,cfg.tale.car]'), [['m00'], 'hatch'], 'saved, and Monsoon is gone');
  for (let i = 0; i < 40 && !(await run("tale.scene?.name==='message'&&!tale.hold")); i++) await run(play(.5));
  o = await run(play(4.4)); assert.deepEqual(o.said, ['m00_04']); seen = await words(run); assert.ok(/They lied|Come home/.test(seen), seen);
  for (let i = 0; i < 60 && !(await run("tale.m.id==='m01'")); i++) await run(play(.5));
  assert.deepEqual(await read(run, '[tale.m.id,storyCar().id,me.fly]'), ['m01', 'hatch', null]);
  assert.deepEqual(errors, []);
});

test('the whole race: grid, countdown, places, laps, a lost race and an easier second try', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run, upTo(2)); await mission(run, 'm02');
  await ready(run);
  assert.deepEqual(await read(run, '[race.phase,race.cars.length,race.held(),me.speed]'), ['grid', 5, true, 0]);
  await run(play(12, "race.phase==='count'&&race.count===2")); let seen = await words(run); assert.ok(seen.split('|').includes('2'), seen);
  await run(play(4, "race.phase==='run'")); seen = await words(run); assert.ok(seen.includes('GO') && seen.includes('of 6     Lap 1 of 2'), seen);
  assert.deepEqual(await read(run, '[song.want().k,song.want().more]'), ['race', 0]);
  await run(play(200, 'race.lap===1')); seen = await words(run); assert.ok(seen.includes('Lap 2 of 2'), seen); assert.equal(await run('song.want().more'), 2, 'the music grows on the last lap');
  // Nobody touches the boost: not among the first three. The panel says why.
  await run(play(200, "tale.phase!=='drive'")); assert.equal(await run('tale.phase'), 'lost'); seen = await words(run); assert.ok(/OF 6/.test(seen) && seen.includes('Finish in the top three') && seen.includes('Hold Boost'), seen);
  assert.deepEqual(await read(run, 'cfg.tale.done'), ['m00', 'm01']);
  await press(page, run, 'launch'); assert.deepEqual(await read(run, '[state,tale.m.id,tale.lostHere,race.phase]'), ['race', 'm02', 1, 'grid']);
  await run('(tale.hold=null,0)'); await run(play(260, "tale.phase==='won'||tale.phase==='lost'", BOOST)); assert.equal(await run('tale.phase'), 'won'); assert.ok(await run('race.place<=3'));
  assert.deepEqual(await read(run, 'cfg.tale.done'), ['m00', 'm01', 'm02']); assert.deepEqual(errors, []);
});

test('the others are real cars: they keep off each other and off the houses', { timeout: 90000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run, upTo(2)); await mission(run, 'm02'); await run('(tale.hold=null,0)'); await run(play(16, "race.phase==='run'"));
  const r = await run(`(()=>{let wall=0,touch=0,n=0,slow=0;const dt=1/60;for(let k=0;k<60*70;k++){time+=dt;for(let i=0;i<2;i++)update(dt/2,{axis:0,boost:false});crew.ready();tale.tick(dt);if(k%6||k<600)continue;for(const c of race.cars){n++;const e=roam.lineAt(c.s);if(c.x>e.q+.3||c.x<-e.l-.3)wall++;if(c.speed<3)slow++;for(const o of race.cars)if(o!==c&&crew.contact(c,o)>0)touch++}}return [n,wall,touch,slow]})()`);
  assert.ok(r[0] > 2500); assert.ok(r[1] / r[0] < .01, `off the road ${r}`); assert.ok(r[2] / r[0] < .02, `touching ${r}`); assert.equal(r[3], 0, `standing still ${r}`);
  assert.deepEqual(errors, []);
});

test('twelve gates against the clock', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run, upTo(3)); await mission(run, 'm03'); await run('(tale.hold=null,0)');
  const o = await run(play(220, "tale.phase==='won'||tale.phase==='lost'")); assert.deepEqual(await read(run, '[tale.phase,race.gate]'), ['won', 12]); assert.ok(['m03_01', 'm03_02', 'm03_03', 'm03_04'].every(i => o.said.includes(i)), o.said.join());
  assert.deepEqual(errors, []);
});

test('the twins change places at the cranes, and the silver coupe is the reward', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run, upTo(6)); await mission(run, 'm06'); await run('(tale.hold=null,0)');
  // Behind them at first: they change places under one crane after the other. Then past them on the straights.
  const first = await run(play(60, "race.swaps>=2")); assert.ok(await run('race.swaps>=2'), 'the twins change places');
  const o = await run(play(230, "tale.scene&&tale.scene.name==='silver_coupe'||tale.phase==='lost'", BOOST)); assert.equal(await run('tale.phase'), 'won'); o.said.unshift(...first.said);
  const told = o.said.filter(i => i.startsWith('m06')); assert.deepEqual(told.slice(0, 3), ['m06_01', 'm06_02', 'm06_03']); assert.deepEqual(told.slice(-2), ['m06_06', 'm06_07'], 'the twins say their last words in a scene of their own, before the reward');
  // The reward: the silver coupe stands before the garage.
  assert.deepEqual(await read(run, '[tale.scene.name,storyCar().id,cfg.tale.car]'), ['silver_coupe', 'silver', 'silver']);
  assert.deepEqual(errors, []);
});

test('police: they see, chase, lose and stop the player', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run, upTo(5)); await mission(run, 'm05'); await ready(run);
  await run(play(25)); assert.deepEqual(await read(run, '[law.chase,law.units.length>0,song.want().k]'), [true, true, 'chase']); let seen = await words(run); assert.ok(/They see you|Hidden|Police on the way/.test(seen), seen);
  // Out of sight for ten seconds after three minutes: free.
  await run('(tale.run=181,roam.putOn(roam.net.roads.sealink,800,1,20),market.lights=false,0)'); await run(play(40, "tale.phase==='won'")); assert.equal(await run('tale.phase'), 'won');
  // Standing still beside them: arrested.
  await run('(tale.next="m05",marketStart(),0)'); await mission(run, 'm05'); await ready(run); await run(play(3)); const o = await run(play(60, "tale.phase==='lost'", '{brake:true}')); assert.equal(await run('tale.phase'), 'lost', `after ${o.t} s`); seen = await words(run); assert.ok(seen.includes('ARRESTED'), seen); assert.ok(!seen.includes('Back on the road'), 'being held is not being stuck');
  assert.deepEqual(errors, []);
});

test('scenes move in the running game, with the cars where the story wants them', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180 });
  await run('(globalThis.realTick=tick,0)'); await story(page, run, upTo(4)); await mission(run, 'm04'); await run(play(1));
  await run("(tale.hold=null,tale.stage_('m04_key'),0)"); assert.deepEqual(await read(run, "[crew.list.filter(c=>!c.who).map(c=>c.id),round(hypot(me.X-crew.list[0].X,me.Z-crew.list[0].Z)*10)/10,market.lights,crew.list.filter(c=>c.who).map(c=>c.who)]"), [['biscuit', 'meal'], 5.9, false, ['veer', 'biscuit']], 'two bonnets, dinner between them, and the two who eat it');
  // The page's own loop, not the test's.
  await run('(tick=realTick,requestAnimationFrame(tick),0)'); await until(page, 'tale.scene&&!tale.hold&&tale.scene.t>.4'); const a = await read(run, '[cam.x,cam.y,cam.z,tale.scene.t]'); await until(page, `tale.scene.t>${a[3]}+1.5`); const b = await read(run, '[cam.x,cam.y,cam.z]');
  assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) > .02, `the camera moves: ${a} ${b}`); await run('(tick=()=>{},0)');
  await until(page, 'true'); assert.deepEqual(errors, []);
});

test('the band: every note has a sound, races grow and a chase gets faster', { timeout: 60000 }, async t => {
  const { run, errors } = await garage(t);
  const r = JSON.parse(await run(`(()=>{const names=new Set(Object.keys(song.recipes)),R=rgen(1),bad=[],count=w=>{let n=0;for(let b=0;b<8;b++)for(let s=0;s<16;s++)for(const [i,g,semi] of song.row(w,b,s)){n++;if(!names.has(i)||!(g>0&&g<=1)||!Number.isInteger(semi))bad.push([w,i,g,semi])}return n/8*song.speedOf(w)/240};
    for(const [k,f] of Object.entries(song.recipes)){const x=song.finish(f(R));let m=0;for(const v of x){if(!isFinite(v))bad.push(k);m=max(m,abs(v))}if(m<.5||m>1||abs(x[x.length-1])>.02)bad.push([k,m])}
    return JSON.stringify({bad,race:[-1,0,1,2].map(more=>count({k:'race',more})),chase:[1,2,3,4,5].map(heat=>count({k:'chase',heat})),lost:count({k:'chase',heat:5,quiet:true}),theme:count({k:'theme',more:0})})})()`));
  assert.deepEqual(r.bad, []); const up = a => a.every((v, i) => !i || v > a[i - 1]); assert.ok(up(r.race), r.race.join()); assert.ok(up(r.chase), r.chase.join()); assert.ok(r.lost < r.chase[0]); assert.ok(r.theme > r.race[1]);
  assert.deepEqual(errors, []);
});
