// Chapter 2: the truck without lights, the climb, the duel in the fog, three cars that ram, the drag race. Each can be won and lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, story, mission, upTo } from './thunder-shift-page.mjs';

// The same steps as the game, without pictures: seconds of play, the driver's hands, and when to stop.
const play = (seconds, stop = 'false', hands = '{}') => `(()=>{const said=[];let was='',t=0;const dt=1/60;while(t<${seconds}){t+=dt;time+=dt;if(state==='race'){for(let i=0;i<2;i++)update(dt/2,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},${hands}));crew.ready();tale.learn(dt);tale.tick(dt)}const n=tale.voices.now;if(n&&n.id!==was)said.push(was=n.id);if(${stop})break}return {t,said}})()`;
const OVER = "tale.phase==='won'||tale.phase==='lost'", BOOST = '{boost:me.nitro>60||me.boost&&me.nitro>5}', GEAR = '{drift:me.body.revs>.90&&me.body.revs<.97,boost:me.speed>9&&me.nitro>1}';
const words = run => run("(()=>{const old=g.fillText,all=[];g.fillText=(s,...a)=>{all.push(s);old.call(g,s,...a)};drawHUD();delete g.fillText;return all.join('|')})()");
const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const begin = async (t, n) => { const o = await garage(t, { width: 320, height: 180 }), id = 'm' + String(n).padStart(2, '0'); await story(o.page, o.run, upTo(n)); await mission(o.run, id); await o.run('(tale.hold=null,tale.black=0,0)'); o.again = async (lost = 0) => { await o.run(`(tale.lostAt='${id}',tale.lostHere=${lost},tale.next='${id}',marketStart(),0)`); await mission(o.run, id); await o.run('(tale.hold=null,tale.black=0,0)'); }; return o; };
const inOrder = (said, ids) => { let k = -1; for (const i of ids) { const n = said.indexOf(i); assert.ok(n > k, `${i} in ${said.join()}`); k = n; } };

test('mission 7: behind the truck to the empty checkpoint; too near and too far both lose', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 7);
  assert.deepEqual(await read(run, '[storyCar().id,night.truck.lights,night.truck.q.kind]'), ['silver', 0, 'lorry'], 'a truck without lights');
  await run(play(30, 'night.go')); assert.ok(await run('night.gapNow()>25&&night.gapNow()<80'), 'the start is a fair distance'); await run(play(8)); assert.ok((await words(run)).includes('behind the truck'));
  let o = await run(play(240, OVER, '{brake:night.gapNow()<34,boost:night.gapNow()>66}')); assert.equal(await run('tale.phase'), 'won', `${o.t} s`); assert.equal(await run('law.units.length'), 0, 'no police at the checkpoint');
  await run(play(9, 'tale.scene')); assert.equal(await run('tale.scene.name'), 'empty_post');
  await again(); assert.deepEqual(JSON.parse(await run(play(.8)).then(() => run('JSON.stringify([race.phase,race.go(),race.phase])'))), ['grid', true, 'run'], 'skipping the talk starts without three, two, one');
  await again(); await run(play(80, OVER, '{boost:true,gas:true}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'SEEN']); assert.ok((await words(run)).includes('SEEN'));
  await again(); o = await run(play(80, OVER, '{brake:night.go}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'LOST']);
  assert.deepEqual(errors, []);
});

test('mission 8: to the summit in three minutes, and Duchess with her tea', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 8);
  const o = await run(play(220, OVER, BOOST)); assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m08_01', 'm08_02']); assert.ok(await run('tale.run<180&&me.speed>0&&roam.under.s>3900'), 'at the top');
  await run(play(9, 'tale.scene')); assert.deepEqual(await read(run, '[tale.scene.name,crew.list.map(c=>c.id)]'), ['summit', ['duchess', 'who:duchess']]);
  // Whoever stops on the way does not get there in time.
  await again(); await run(play(230, OVER, '{brake:race.progress()>900}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0],tale.run>=180]'), ['lost', 'TIME IS UP', true]);
  assert.deepEqual(errors, []);
});

test('mission 9: downhill in the fog against Duchess', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 9);
  assert.ok(await run('tale.fog()>2'), 'thick fog'); const o = await run(play(230, OVER, '{boost:abs(curve(me.s+me.speed*1.2))<.004&&(me.nitro>30||me.boost&&me.nitro>4)}'));
  assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m09_01', 'm09_02']); assert.ok(o.said.includes('m09_03'), o.said.join()); const end = await run(play(45, '!tale.m')); assert.ok(end.said.includes('m09_04'), end.said.join());
  await again(); await run(play(320, OVER, '{brake:time%6<2.2}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', '2ND OF 2']);
  assert.deepEqual(errors, []);
});

test('mission 10: three cars ram; the car arrives or is wrecked', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 10);
  const o = await run(play(180, OVER)); assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m10_02', 'm10_03']); assert.ok(o.said.includes('m10_01'), o.said.join()); assert.ok(await run('night.hits>1&&night.body<.9&&night.body>0'), 'they reach the car'); assert.equal(await run('song.want()'), null);
  const end = await run(play(6)); assert.ok(end.said.includes('m10_04'), end.said.join());
  await again(); await run(play(20)); assert.equal(await run('song.want().k'), 'chase'); await run(play(200, OVER, '{brake:time%6<2.6}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0],night.body]'), ['lost', 'WRECKED', 0]);
  assert.deepEqual(errors, []);
});

test('mission 11: best of three from a standing start, then what the trucks carry', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 11);
  // First run by hand off the lever, then well shifted: one each, and the last one decides.
  let o = await run(play(60, 'night.run===2')); assert.deepEqual(await read(run, '[night.mine,night.his]'), [0, 1]); inOrder(o.said, ['m11_01', 'm11_02']);
  await run('(tale.hold=null,tale.black=0,0)'); o = await run(play(60, 'night.run===3', GEAR)); assert.deepEqual(await read(run, '[night.mine,night.his,night.good>0]'), [1, 1, false]); await run('(tale.hold=null,tale.black=0,0)');
  o = await run(play(60, OVER, GEAR)); assert.equal(await run('tale.phase'), 'won'); assert.ok(o.said.includes('m11_03'), o.said.join()); assert.ok(await run('night.good>2'), 'clean changes of gear are counted');
  o = await run(play(14, 'tale.scene')); assert.ok(o.said.includes('m11_04'), o.said.join()); assert.deepEqual(await read(run, '[tale.scene.name,cfg.tale.done.includes("m11")]'), ['m11_key', true]);
  await run('(tale.hold=null,tale.black=0,0)'); o = await run(play(70, '!tale.scene')); assert.deepEqual(o.said, [1, 2, 3, 4, 5, 6].map(i => 'm11_key_0' + i));
  await again(); await run(play(130, `((tale.hold==='load')&&(tale.black=0,tale.hold=null),${OVER})`)); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0],night.his]'), ['lost', 'HAMMER WINS', 2]);
  assert.deepEqual(errors, []);
});
