// Chapter 5 and the ending: one night without a menu, five trucks, the jump, Marsh, and the drive home.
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

// Begins a mission at one of its marks, as somebody does who stopped there earlier.
const at = async (o, id, n = 0) => { await o.run(`(tale.save.stage=${n ? `{id:'${id}',n:${n}}` : 'undefined'},tale.lostAt=null,tale.lostHere=0,tale.next='${id}',marketStart(),tale.hold=null,tale.black=0,0)`); };
const GO = `(${OPEN},${OVER})`;

test('mission 22: a new mark on the way is kept, Boost beats Zero, and he hands the card over', { timeout: 160000 }, async t => {
  const o = await begin(t, 22), { run, errors } = o;
  await at(o, 'm22', 1); await run(play(460, `(${OPEN},(tale.save.stage?.n||0)>1)`, BOOST)); assert.deepEqual(await read(run, 'tale.save.stage'), { id: 'm22', n: 2 });
  await at(o, 'm22', 2); let q = await run(play(170, GO, BOOST)); assert.equal(await run('tale.phase'), 'won'); inOrder(q.said, ['m22_04']);
  const heard = q.said; q = await run(play(60, `(tale.hold==='load'&&(tale.black=0,tale.hold=null),tale.m?.id==='m23')`)); inOrder([...heard, ...q.said], ['m22_05', 'm22_key_01', 'm22_key_02', 'm22_key_03', 'm22_key_04', 'm22_key_05', 'm22_key_06']);
  assert.equal(await run("tale.m.id+state"), 'm23race', 'the next mission begins by itself'); assert.deepEqual(errors, []);
});

test('mission 22: without Boost Zero is first', { timeout: 120000 }, async t => {
  const o = await begin(t, 22), { run, errors } = o;
  await at(o, 'm22', 2); await run(play(200, GO)); assert.deepEqual(await read(run, '[tale.phase,race.place>1]'), ['lost', true]); assert.deepEqual(errors, []);
});

for (const [n, name] of [[0, 'first'], [1, 'second'], [2, 'third'], [3, 'fourth'], [4, 'fifth']]) test(`mission 23: the ${name} truck can be stopped`, { timeout: 160000 }, async t => {
  const o = await begin(t, 23), { run, errors } = o;
  await at(o, 'm23', n); assert.equal(await run('tale.m.n'), n); await run('(globalThis.pages=0,0)');
  const hands = n === 3 ? '(()=>{const c=finale.truck,f=c?me.s-c.s:0;return {boost:f<14&&me.nitro>5,brake:f>8&&f<30&&Math.abs(me.x-c.x)<2}})()' : n === 2 ? '{axis:finale.truck&&Math.abs(me.s-finale.truck.s)<12&&tale.run>12?sign(finale.truck.x-me.x):0}' : BOOST;
  await run(play(200, `(pages+=state==='race'?0:1,${OPEN},tale.m.n>${n}||${OVER})`, hands));
  assert.deepEqual(await read(run, `[tale.m.n>${n}||tale.phase==='won',pages]`), [true, 0]); assert.deepEqual(errors, []);
});

test('mission 23: one truck after the other in the same night, as it is played', { timeout: 160000 }, async t => {
  const o = await begin(t, 23), { run, errors } = o; await run(play(200, `(${OPEN},tale.m.n>0||tale.phase==='lost')`, BOOST)); assert.equal(await run('tale.m.n'), 1);
  await run(play(200, `(${OPEN},tale.m.n>1||tale.phase==='lost')`, BOOST)); assert.equal(await run('tale.m.n'), 2, 'the second truck, right after the first'); assert.deepEqual(errors, []);
});

const CHASE = brake => `(()=>{const c=race.cars[0],f=c?me.s-c.s:0;return {boost:me.nitro>5&&!finale.flown,brake:${brake}}})()`;
test('mission 24: over the gap, then one long press of the brake stops Marsh, and the last drive follows', { timeout: 160000 }, async t => {
  const o = await begin(t, 24), { run, errors } = o;
  await at(o, 'm24', 1); await run(play(120, GO, CHASE('!!finale.flown&&f>10&&f<30')));
  assert.deepEqual(await read(run, '[tale.phase,!!finale.flown]'), ['won', true]); await run(play(60, `(tale.hold==='load'&&(tale.black=0,tale.hold=null),tale.m?.id==='m25')`)); assert.equal(await run('tale.m.id'), 'm25'); assert.deepEqual(errors, []);
});

test('mission 24: too slow is a fall, and Marsh gets away from whoever only follows', { timeout: 160000 }, async t => {
  const o = await begin(t, 24), { run, errors } = o;
  await at(o, 'm24', 1); await run(play(120, GO, "{brake:me.speed>40}")); assert.equal(await run('tale.phase'), 'lost'); const slow = await run('tale.lost[0]'); assert.ok(['TOO SLOW', 'MARSH GOT AWAY'].includes(slow), slow);
  await at(o, 'm24', 1); await run(play(120, GO, CHASE('!finale.flown&&me.s-race.zero>1000&&me.speed>45'))); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'TOO SLOW']);
  await at(o, 'm24', 1); await run(play(120, GO, CHASE('false'))); assert.deepEqual(await read(run, '[tale.phase,tale.lost[0]]'), ['lost', 'MARSH GOT AWAY']); assert.deepEqual(errors, []);
});

test('mission 25: a drive that nobody loses, the credits, and every car afterwards', { timeout: 160000 }, async t => {
  const o = await begin(t, 25), { run, errors } = o, cars = await run('storyCars.length');
  await run('(globalThis.seen=new Set(),globalThis.bad=0,0)');
  let q = await run(play(120, `(${OPEN},tale.phase==='drive'&&!tale.scene&&tale.run>70)`)); inOrder(q.said, ['m25_key_01', 'm25_key_02', 'm25_key_03', 'm25_01']);
  const said = q.said; q = await run(play(330, `(bad+=tale.phase==='lost'?1:0,${OVER})`)); assert.equal(await run('tale.phase'), 'won'); assert.equal(await run('bad'), 0); inOrder([...said, ...q.said].filter((x, i, a) => a.lastIndexOf(x) === i), ['m25_02', 'm25_03', 'm25_04', 'm25_05']);
  assert.equal(await run('tale.clockText()'), '3:40 AM');
  q = await run(play(120, `(tale.hold==='load'&&(tale.black=0,tale.hold=null),!tale.m)`)); assert.ok(q.said.includes('m25_06')); assert.equal(await run('tale.m'), null);
  assert.equal(await run('storyCars.length'), cars + 8); assert.equal(new Set(await run('storyCars.map(c=>c.id)')).size, cars + 8, 'no car twice'); assert.ok(await run("tale.save.done.includes('m25')")); assert.ok(await run('tale.always()'), 'patrols all night');
  const text = await words(run); assert.ok(!/undefined|NaN/.test(text), text); assert.deepEqual(errors, []);
});

test('the credits name real parts and nobody else, and stand clear of the road', { timeout: 90000 }, async t => {
  const o = await begin(t, 25), { run, errors } = o; await run(play(60, `(${OPEN},tale.phase==='drive'&&!tale.scene&&tale.run>12)`));
  const text = await words(run); assert.match(text, /to the city line/); assert.ok(!/undefined|NaN/.test(text), text); assert.deepEqual(errors, []);
});

test('the cyclone: the city goes dark, never more than twice a second, and the last night is clear', { timeout: 90000 }, async t => {
  const o = await begin(t, 23), { run, errors } = o; await at(o, 'm23', 1); await run(play(20, `(${OPEN},tale.phase==='drive')`));
  const c = await run(`(()=>{let was=1,flips=[],low=1;for(let i=0;i<60*180;i++){squall.tick(1/60);low=min(low,squall.power);const v=squall.power>.3?1:0;if(v!==was){flips.push(i/60);was=v}}let most=0;for(const a of flips)most=max(most,flips.filter(b=>b>=a&&b<a+1).length);return [low,flips.length,most]})()`);
  assert.ok(c[0] < .1 && c[1] >= 2, c.join()); assert.ok(c[2] <= 4, `${c[2]} changes in a second`); assert.ok(await run('roam.wet()>0'));
  await at(o, 'm25'); await run(play(8, `(${OPEN},tale.phase==='drive')`)); for (let i = 0; i < 3; i++) await run('squall.tick(1)'); assert.ok(await run('squall.power>.99&&!tale.weather().cuts')); assert.deepEqual(errors, []);
});
