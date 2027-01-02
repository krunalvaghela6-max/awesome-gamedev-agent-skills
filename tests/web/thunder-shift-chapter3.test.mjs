// Chapter 3: drifting for points, Neon, six cameras, a silent rival, the fire and the jump. Each mission can be won and lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, story, mission, upTo } from './thunder-shift-page.mjs';

// The same steps as the game, without pictures: seconds of play, the driver's hands, and when to stop.
const play = (seconds, stop = 'false', hands = '{}') => `(()=>{const said=[];let was='',t=0;const dt=1/60;while(t<${seconds}){t+=dt;time+=dt;if(state==='race'){for(let i=0;i<2;i++)update(dt/2,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},${hands}));crew.ready();tale.learn(dt);tale.tick(dt)}const n=tale.voices.now;if(n&&n.id!==was)said.push(was=n.id);if(${stop})break}return {t,said}})()`;
const OVER = "tale.phase==='won'||tale.phase==='lost'", BOOST = '{boost:me.nitro>60||me.boost&&me.nitro>5}', SWING = '{drift:race.phase==="run",axis:Math.sign(Math.sin(time*1.8)),boost:me.nitro>30||me.boost&&me.nitro>4}';
const words = run => run("(()=>{const old=g.fillText,all=[];g.fillText=(s,...a)=>{all.push(s);old.call(g,s,...a)};drawHUD();delete g.fillText;return all.join('|')})()");
const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const begin = async (t, n) => { const o = await garage(t, { width: 320, height: 180 }), id = 'm' + String(n).padStart(2, '0'); await story(o.page, o.run, upTo(n)); await mission(o.run, id); await o.run('(tale.hold=null,tale.black=0,0)'); o.again = async (lost = 0) => { await o.run(`(tale.lostAt='${id}',tale.lostHere=${lost},tale.next='${id}',marketStart(),0)`); await mission(o.run, id); await o.run('(tale.hold=null,tale.black=0,0)'); }; return o; };
const inOrder = (said, ids) => { let k = -1; for (const i of ids) { const n = said.indexOf(i); assert.ok(n > k, `${i} in ${said.join()}`); k = n; } };

const OPEN = `((tale.hold==='load'||tale.hold==='card')&&(tale.black=0,tale.hold=null),false)`;

test('mission 12: fifty thousand points on the bay road, and who is watching', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 12);
  let o = await run(play(170, OVER, SWING)); assert.equal(await run('tale.phase'), 'won', `${await run('tempest.score')}`); inOrder(o.said, ['m12_01', 'm12_02']); assert.ok(await run('tempest.score>=50000'));
  o = await run(play(8, 'tale.scene')); assert.equal(await run('tale.scene.name'), 'marsh_watches'); assert.ok(await run('tale.covered()'), 'a drawn room, no city behind it'); await run('(tale.hold=null,tale.black=0,0)'); o = await run(play(20, '!tale.scene')); assert.ok(o.said.includes('m12_04'), o.said.join());
  // Without a drift there are no points, however fast the car is.
  await again(); await run(play(20)); assert.ok((await words(run)).includes('of 50,000')); await run(play(170, OVER, BOOST)); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0],tempest.score]'), ['lost', 'TIME IS UP', 0]);
  assert.deepEqual(errors, []);
});

test('the drift: an angle that stays on the road, a chain that a wall breaks', { timeout: 120000 }, async t => {
  const { run, errors } = await begin(t, 12);
  await run(play(16, "race.phase==='run'")); await run(play(5)); const o = await run(`(()=>{let out=-99,side=0,low=9;for(let i=0;i<60*40;i++){time+=1/60;for(let k=0;k<2;k++)update(1/120,{axis:Math.sign(Math.sin(time*1.8)),drift:true});crew.ready();tale.tick(1/60);out=Math.max(out,roam.outside(me.X,me.Z));side=Math.max(side,abs(tempest.me.beta));if(i>120)low=Math.min(low,me.speed)}return {out,side,low,mult:tempest.mult}})()`);
  assert.ok(o.out < -.8, `${o.out} m outside`); assert.ok(o.side > .5 && o.side < .95, `angle ${o.side}`); assert.ok(o.low >= 9, `never stands: ${o.low}`); assert.ok(o.mult > 3.9);
  await run('(tempest.struck=true,0)'); await run(play(.1, 'false', '{drift:true}')); assert.ok(await run('tempest.mult<1.2')); await run(play(1.5)); assert.ok(await run('!tempest.me.on&&abs(me.body.v)<3'), 'the tyres hold again');
  assert.deepEqual(errors, []);
});

test('mission 13: three rounds with Neon, and the video from the bridge', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 13);
  let o = await run(play(260, `(${OPEN},${OVER})`, SWING)); assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m13_01', 'm13_02']); assert.ok(await run('tempest.won===2'));
  await run(play(9, 'tale.scene')); assert.equal(await run('tale.scene.name'), 'neon_video'); assert.ok(await run("roam.tiles.some(t=>t.old==='o')"), 'the bridge as it was that night'); await run('(tale.hold=null,tale.black=0,0)'); o = await run(play(45, '!tale.scene')); assert.deepEqual(o.said, [3, 4, 5, 6].map(i => 'm13_0' + i)); assert.ok(await run("!roam.tiles.some(t=>t.old==='o')"), 'and as it is now');
  await again(); await run(play(200, `(${OPEN},${OVER})`)); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'NEON WINS']);
  assert.deepEqual(errors, []);
});

test('mission 14: six cameras over two hundred, and none of them flashes', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 14);
  assert.equal(await run("crew.list.filter(c=>c.id==='eye').length"), 6);
  const o = await run(play(290, OVER, '{boost:race.gates[race.gate]-race.progress()<480}')); assert.equal(await run('tale.phase'), 'won'); inOrder(o.said, ['m14_01', 'm14_02']); assert.ok(await run('tempest.passed.length===6&&Math.min(...tempest.passed)>=200'), await run('tempest.passed.join()'));
  await again(); await run(play(290, OVER, '{brake:me.speed>45}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'TOO SLOW']);
  await again(2); assert.equal(await run('tempest.needed()'), 190, 'a little help after a loss');
  assert.deepEqual(errors, []);
});

test('mission 15: the Professor passes without a sound', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 15);
  let o = await run(play(70, 'race.t>45', BOOST)); assert.ok(await run('race.cars[0].s<me.s&&race.cars[0].mute'), 'he is not there yet'); o = await run(play(14, 'race.cars[0].s>me.s+6', BOOST)); assert.ok(await run('race.cars[0].s>me.s+6'), 'he has come past'); assert.ok(!(await run('crew.others(me).includes(race.cars[0])')), 'and touches nobody');
  o = await run(play(230, OVER, BOOST)); assert.equal(await run('tale.phase'), 'won', `${await run('race.left()')} m left`); assert.ok(await run('race.mine<tempest.time')); o = await run(play(60, '!tale.m')); inOrder(o.said, ['m15_03', 'm15_04', 'm15_05', 'm15_06']);
  await again(); await run(play(260, OVER, '{brake:time%6<1.2}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'HE WAS FASTER']); await again(3); assert.equal(await run('tempest.time'), 216);
  assert.deepEqual(errors, []);
});

test('mission 16: the talk, the fire in the mirror, the jump; the garage stays burned', { timeout: 120000 }, async t => {
  const { run, errors, again } = await begin(t, 16);
  assert.deepEqual(await read(run, '[tale.phase,tale.scene.name]'), ['before', 'bash_confesses']); let o = await run(play(40, "tale.phase!=='before'")); assert.deepEqual(o.said, [1, 2, 3, 4, 5].map(i => 'm16_key_0' + i));
  await run('(tale.hold=null,tale.black=0,0)'); await run(play(14, 'race.t>4')); assert.ok(await run('tempest.burn>1&&tempest.mirror()'), 'it burns behind the car');
  o = await run(play(120, "tempest.held()")); inOrder(o.said, ['m16_02', 'm16_03']); assert.ok(await run('tempest.held()&&night.body>0'), 'on the pier'); await run(play(12, 'tempest.leap&&tempest.leap.p==="sink"')); assert.ok(await run('me.fly.y<0'), 'into the bay'); await run(play(9, 'tale.scene')); assert.equal(await run('tale.scene.name'), 'pier');
  await run('(tale.hold=null,tale.black=0,0)'); o = await run(play(30, '!tale.m')); assert.ok(o.said.includes('m16_04'), o.said.join()); await run('(tale.hold=null,tale.black=0,0)'); await run(play(4)); assert.deepEqual(await read(run, "[cfg.tale.done.includes('m16'),storyCar().id,roam.tiles.filter(t=>t.old==='k').length,!!me.fly]"), [true, 'hatch', 1, false]);
  await again(); assert.equal(await run('tale.phase'), 'before'); assert.equal(await run("roam.tiles.filter(t=>t.old==='k').length"), 0, 'whole again when it is played again');
  await run(play(4)); await run('(tale.skip(),0)'); await run(play(3, "tale.phase==='grid'")); await run('(tale.hold=null,tale.black=0,0)'); await run(play(220, OVER, '{brake:time%6<2.6}')); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'WRECKED']);
  await again(1); assert.equal(await run('tale.phase'), 'grid', 'who tries again does not hear the talk again');
  assert.deepEqual(errors, []);
});

test('lightning: a short light, much weaker for those who asked for less motion', { timeout: 120000 }, async t => {
  const { run, errors } = await begin(t, 14); const most = `(()=>{tempest.wait=0;let m=0,n=0;for(let i=0;i<60;i++){tempest.each(1/60);m=Math.max(m,tempest.flash);n+=tempest.flash>.3}return [m,n/60]})()`;
  const [a, long] = await read(run, most); assert.ok(a > .4 && a <= 1 && long < .6, `${a} ${long}`); await run('(reduced=true,0)').catch(() => 0); if (await run('reduced')) { const [b] = await read(run, most); assert.ok(b < .23, `${b}`); }
  assert.deepEqual(errors, []);
});
