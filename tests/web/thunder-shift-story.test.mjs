// The story engine: mission files, voices, subtitles, the clock of the night, saving, and the missions of the first chapter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { garage, until, press, story, mission, upTo, go } from './thunder-shift-page.mjs';
import { build, inserted, page as pageFile, seconds } from '../../games/thunder-shift/scripts/pack-story.mjs';

const root = p => fileURLToPath(new URL('../../games/thunder-shift/' + p, import.meta.url));
const json = p => JSON.parse(readFileSync(root(p), 'utf8'));
const plan = readFileSync(root('THUNDER_SHIFT.md'), 'utf8');
const voice = json('data/voice.json'), world = json('data/world.json');
const missions = readdirSync(root('data/missions')).sort().map(f => json('data/missions/' + f));

test('every line of the plan has its words and its voice file', () => {
  const said = [...plan.matchAll(/^\| ((?:m\d\d|gen|note)_[a-z0-9_]+) \|(.*)\|\s*$/gm)].map(m => [m[1], m[2]]);
  assert.ok(said.length > 150, `lines found in the plan: ${said.length}`);
  const byId = new Map(voice.lines.map(l => [l.id, l]));
  const plain = s => s.replace(/\*/g, '');
  for (const [id, rest] of said) assert.ok(byId.has(id) && plain(rest).includes(byId.get(id).text), `${id}: ${byId.get(id)?.text}`);
  assert.equal(byId.size, voice.lines.length, 'no id twice');
  for (const l of voice.lines) {
    assert.ok(voice.cast[l.speaker], `${l.id} has a speaker`);
    assert.ok(['', 'radio', 'static', 'room'].includes(l.effect), l.effect);
    const f = root(`audio/voice/${l.id}.mp3`); assert.ok(existsSync(f), `${l.id}.mp3 exists`);
    const s = seconds(readFileSync(f)); assert.ok(s > .35 && s < 2 + l.text.length * .13, `${l.id} lasts ${s.toFixed(2)} s`);
  }
});

test('the 26 mission files are complete and fit together', () => {
  assert.deepEqual(missions.map(m => m.id), Array.from({ length: 26 }, (_, i) => 'm' + String(i).padStart(2, '0')));
  const lines = new Set(voice.lines.map(l => l.id)), used = new Set(), places = new Set(world.places.map(p => p.id));
  const words = new Set(['start', 'grid', 'countdown', 'time', 'progress', 'left', 'left_metres', 'after', 'gate', 'corner', 'hairpin', 'junction', 'player_overtakes', 'too_close', 'score', 'clock', 'win', 'finish', 'after_race', 'scene', 'cutscene', 'event']);
  for (const m of missions) {
    assert.ok(plan.includes(m.name), `${m.id}: ${m.name} is a name from the plan`);
    assert.match(m.clock, /^0[2-5]:[0-5]\d$/); assert.ok(world.chapters.some(c => c.id === m.chapter));
    assert.ok(['blue_hatchback', 'silver_coupe', 'delivery_van', 'monsoon'].includes(m.playerCar)); assert.ok(m.objective && m.type && m.win);
    for (const v of m.voice) {
      assert.ok(lines.has(v.id), `${m.id}: ${v.id} is a line`); assert.ok(words.has(v.on), `${m.id}: ${v.on}`); assert.ok(!used.has(v.id), `${v.id} is said once`); used.add(v.id);
      if (v.on === 'after') assert.ok(m.voice.some(o => o.id === v.line), `${v.id} waits for a line of its own mission`);
    }
    // Static is a stranger until mission 2 and nobody says who it is before mission 21.
    const at = Number(m.id.slice(1)), who = m.voice.map(v => voice.lines.find(l => l.id === v.id).speaker);
    if (at < 2 && at > 0) assert.ok(!who.includes('static'), `${m.id} keeps the secret`);
    if (m.ready) {
      if (m.type === 'timed_drive') assert.ok(places.has(m.route[0]) && places.has(m.route[m.route.length - 1]));
      else for (const part of m.stages || [m]) { assert.ok(part.course || part.from, `${m.id} ${part.name} has a line to drive or a place to begin`); if (part.say) assert.ok(part.say.every(i => m.voice.some(v => v.id === i)), `${m.id} ${part.name}: its lines`); }
      for (const s of m.after.scenes || []) {
        const c = m.scenes[s], spots = [q => [q.from, q.look], q => [...q.path, ...q.looks]], said = m.voice.filter(v => v.scene === s).map(v => v.id), lines = c.shots.flatMap(q => q.lines.map(l => l.id)); assert.deepEqual(lines, said, `${s}: its lines, in order`);
        if (c.still) assert.ok(voice.lines.some(l => l.id === c.message)); else assert.ok(c.shots.every(q => q.drawn === 'room' ? c.room && q.seconds > 0 : (typeof q.place === 'object' ? /^[a-z_]+$/.test(q.place.road) && q.place.at > 0 : places.has(q.place) || q.place === 'lamp_room') && spots[q.path ? 1 : 0](q).every(p => p.length === 3 && p.every(Number.isFinite)) && q.lens > 0));
      }
      for (const id of m.rivals || []) assert.ok(world.drivers[id], `${id} can drive`);
    }
    for (const u of m.after.unlocks) assert.ok(missions.some(o => o.id === u));
  }
  assert.deepEqual([...lines].filter(i => /^m\d/.test(i) && !used.has(i)), [], 'every mission line has its moment');
});

test('the page holds exactly what the data files say', () => {
  const html = readFileSync(pageFile, 'utf8'), made = build();
  assert.deepEqual(made.missing, []); assert.ok(html === inserted(html, made), 'run node scripts/pack-story.mjs');
  assert.ok(Buffer.byteLength(html) < 40e6, 'small enough for a phone');
});

test('mission 1 plays from start to end, is saved, and the drive goes on where the scene stops', { timeout: 150000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run, upTo(1)); await mission(run, 'm01');
  const first = JSON.parse(await run("JSON.stringify({m:tale.m.id,clock:tale.clockText(),car:storyCar().id,hold:tale.hold,rain:roam.wet(),left:round(tale.long)})"));
  assert.deepEqual([first.m, first.clock, first.car, first.hold], ['m01', '2:45 AM', 'hatch', 'card']); assert.ok(first.rain < .7 && first.left > 4700 && first.left < 5200);
  const o = await run(go("!tale.m&&!tale.hold&&!tale.fade&&tale.black===0", 80000));
  assert.equal(o.why, '', JSON.stringify(o)); assert.deepEqual(o.said, ['m01_01', 'm01_02', 'm01_03', 'm01_04', 'm01_05']); assert.ok(o.km > 4.6 && o.km < 5.4, `${o.km} km`);
  const end = JSON.parse(await run("JSON.stringify({done:cfg.tale.done,road:roam.under.r.id,clock:tale.clock,next:tale.upcoming().id,state,stored:JSON.parse(localStorage.getItem(saveName)).tale,cam:hypot(cam.x-me.X,cam.z-me.Z)})"));
  assert.deepEqual(end.done, ['m00', 'm01']); assert.equal(end.road, 'board'); assert.equal(end.next, 'm02'); assert.equal(end.state, 'race'); assert.ok(end.clock > 166 && end.clock < 180); assert.deepEqual(end.stored.done, ['m00', 'm01']); assert.ok(end.cam < 9, 'the camera is behind the car again');
  // Home and back: the city car, the hour and the place are the same.
  await run("menu('home')"); assert.deepEqual(JSON.parse(await run("JSON.stringify([state,tale.on,roam.on,tale.label()])")), ['home', false, false, 'CONTINUE']);
  await run("tale.open()"); await until(page, "roam.on&&!market.busy&&state==='race'");
  const again = JSON.parse(await run("JSON.stringify({m:tale.m,road:roam.under.r?.id||roam.lineAt(me.s).r.id,clock:tale.clock,car:storyCar().id})")); assert.equal(again.m, null); assert.equal(again.road, 'board'); assert.ok(Math.abs(again.clock - end.clock) < .5); assert.equal(again.car, 'hatch');
  assert.deepEqual(errors, []);
});

test('the clock runs out, trying again, leaving, and the light that starts a mission', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run, upTo(1)); await mission(run, 'm01');
  await run(go("!tale.hold")); await run("(tale.run=224.9,tale.clock=180-.1/15,0)"); await run(go("state==='pause'", 6000));
  assert.deepEqual(JSON.parse(await run("JSON.stringify([state,tale.phase,tale.clockText(),cfg.tale&&cfg.tale.done||[]])")), ['pause', 'lost', '3:00 AM', ['m00']]);
  await run('drawHUD()'); await press(page, run, 'launch'); assert.deepEqual(JSON.parse(await run("JSON.stringify([state,tale.m.id,tale.run,tale.clockText()])")), ['race', 'm01', 0, '2:45 AM']);
  await run(go("!tale.hold")); await run('(pause(),drawHUD())'); await press(page, run, 'taleLeave');
  const free = JSON.parse(await run("JSON.stringify([state,tale.m,tale.upcoming().id,cfg.tale.left])")); assert.deepEqual(free, ['race', null, 'm01', true]);
  // Drive away from the light and into it again.
  await run("(roam.putOn(roam.net.roads.highway,roam.goalAt(tale.facts().place.toll_plaza).s+110,-1,14),tale.inside=false,0)"); const o = await run(go("tale.m", 20000)); assert.equal(o.why, ''); assert.equal(await run('tale.m.id'), 'm01');
  assert.deepEqual(errors, []);
});

test('scenes can be skipped, words and voices can be switched off, a paused line goes on', { timeout: 120000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 844, height: 390 });
  await story(page, run, upTo(1)); await mission(run, 'm01'); await run(go("tale.voices.now&&tale.voices.now.t>.8"));
  const words = () => run("(()=>{const old=g.fillText,all=[];g.fillText=(s,...a)=>{all.push(s);old.call(g,s,...a)};drawHUD();delete g.fillText;return all.join('|')})()");
  let seen = await words(); assert.ok(seen.includes('Veer') && seen.includes('potholes'), seen); assert.ok(seen.includes("to Bash’s garage"));
  await run('(cfg.subs=false,0)'); seen = await words(); assert.ok(!seen.includes('potholes')); await run('(cfg.subs=true,0)');
  // Pause: the line waits and is finished afterwards.
  const time = await run('tale.voices.now.t'); await run('(pause(),roam.tick(.05),roam.tick(.05),0)'); assert.equal(await run('tale.voices.now.t'), time); assert.equal(await run('!!tale.voices.now.src'), false); await run('(pause(),0)');
  // The words never cover the middle of the road.
  const box = JSON.parse(await run("(()=>{const old=type,out=[];const f=g.fillText;let y=0;g.fillText=function(s,...a){const m=g.getTransform();if(/potholes/.test(s))y=m.f/m.a;f.call(g,s,...a)};drawHUD();delete g.fillText;return JSON.stringify([y,H])})()")); assert.ok(box[0] > 0 && box[0] < box[1] * .2, JSON.stringify(box));
  // To the garage at once, then skip both scenes.
  await run("(roam.putOn(roam.net.roads.garage,roam.net.roads.garage.len-70,1,12),tale.voices.queue.length=0,0)"); let o = await run(go("tale.scene&&!tale.hold&&tale.scene.whole>.6", 25000)); assert.equal(o.why, ''); assert.deepEqual(JSON.parse(await run('JSON.stringify(cfg.tale.done)')), ['m00', 'm01'], 'saved before the scenes');
  await run('drawHUD()'); assert.ok(await run("hits.some(h=>h.id==='taleSkip')&&!hits.some(h=>h.id==='boost')")); await press(page, run, 'taleSkip'); o = await run(go("tale.scene?.name==='board'&&!tale.hold&&tale.scene.whole>.6", 25000)); assert.equal(o.why, ''); assert.equal(await run('tale.key("Enter")'), true);
  o = await run(go("!tale.m&&!tale.hold", 25000)); assert.equal(o.why, ''); assert.equal(await run('roam.under.r.id'), 'board');
  assert.deepEqual(errors, []);
});

test('the night: 2:30 to 4:30 and again, one siren at 3:40, a quieter city after 3:00', { timeout: 90000 }, async t => {
  const { page, run, errors } = await garage(t);
  await story(page, run, { done: ['m01'], clock: 179.9, car: 'silver', at: { r: 'neon', s: 700, d: 1 } });
  const at = JSON.parse(await run("JSON.stringify([tale.m,storyCar().id,roam.lineAt(me.s).r.id,tale.clockText(),tale.late()])")); assert.deepEqual(at, [null, 'silver', 'neon', '2:59 AM', false]);
  await run(go('!tale.hold')); const r = JSON.parse(await run(`(()=>{const o=[];const step=n=>{for(let i=0;i<n;i++)roam.tick(.1)};const c=tale.clock;step(150);o.push(round((tale.clock-c)*10)/10,tale.late(),tale.shift(),tale.sirens||0);tale.clock=219.95;step(20);o.push(tale.clockText(),tale.sirens,tale.shift());tale.clock=269.95;step(20);o.push(tale.clockText(),tale.late(),tale.sirens);return JSON.stringify(o)})()`));
  assert.deepEqual(r, [1, true, true, 0, '3:40 AM', 1, false, '2:30 AM', false, 1]);
  // A damaged save is no reason to stop.
  await run("menu('home')"); await run("(cfg.tale={done:'x',clock:'late',car:7,at:{r:'moon',s:-4}},0)"); await run('tale.open()'); await until(page, "roam.on&&!market.busy&&state==='race'"); assert.equal(await run('tale.m.id'), 'm00');
  // Free driving without the story is as it was.
  await run("menu('home')"); await run('roam.open()'); await until(page, "roam.on&&!market.busy&&state==='race'"); assert.deepEqual(JSON.parse(await run("JSON.stringify([tale.on,roam.wet(),nightClock()])")), [false, 1, '3:40 AM']);
  assert.deepEqual(errors, []);
});
