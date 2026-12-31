// Version 1.0.14: a save that survives damage, sound levels, calm motion, large subtitles, finished missions again, and three ramps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, story, upTo } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const free = async (t, n, size = { width: 320, height: 180 }) => {
  const o = await garage(t, size); await story(o.page, o.run, upTo(n));
  await o.run(`(()=>{tick=()=>{};tale.next=null;tale.m=null;state='race';globalThis.sim=(T,stop,hands)=>{const dt=1/60;let t=0;while(t<T){t+=dt;time+=dt;if(tale.hold){tale.hold=null;tale.black=0}if(state==='race'){update(dt,Object.assign({axis:0,gas:false,brake:false,boost:false,drift:false},hands?hands():{}));crew.ready();tale.learn(dt);tale.tick(dt)}if(stop&&stop())break}return t};return 0})()`);
  await o.run("(tale.save.left=true,tale.next=null,marketStart(),tale.hold=null,tale.black=0,tale.clock=160,0)"); return o;
};

test('the save: a damaged one is replaced by the spare copy, a damaged part by its default', { timeout: 90000 }, async t => {
  const { run, errors } = await garage(t, { width: 320, height: 180 });
  await run("(cfg.funds=4321,cfg.tale={done:['m00','m01'],clock:185,car:'hatch',left:true},spareAt=-1e9,save(),0)");
  assert.equal(await run('JSON.parse(localStorage.getItem(spareName)).funds'), 4321);
  const good = await run('localStorage.getItem(saveName)');
  for (const bad of ['', '{"spec":[', 'null', '[]', '{"spec":null}', good.slice(0, 200)]) {
    await run(`(localStorage.setItem(saveName,${JSON.stringify(bad)}),0)`); assert.equal(await run('readSave(saveName)'), null, 'refused: ' + bad.slice(0, 20));
  }
  assert.deepEqual(await read(run, '(q=>[q.funds,q.tale.done.length])(readSave(spareName))'), [4321, 2]);
  const parts = { ...JSON.parse(good), quality: 9, cam: 'x', volMusic: null, funds: 50, highs: [] }; parts.spec[2] = { paint: 'red' };
  await run(`(localStorage.setItem(saveName,${JSON.stringify(JSON.stringify(parts))}),0)`);
  assert.deepEqual(await read(run, "(q=>[q.funds,'quality' in q,'cam' in q,'volMusic' in q,'highs' in q,q.spec[2].parts.length,q.tale.done.length])(readSave(saveName))"), [50, false, false, false, false, 3, 2]);
  assert.deepEqual(errors, []);
});

test('the save: the page starts from the spare copy, says so, and keeps the damaged one aside', { timeout: 90000 }, async t => {
  const { page, run, errors } = await garage(t, { width: 320, height: 180 });
  await run("(cfg.funds=4321,cfg.tale={done:['m00','m01','m02'],clock:185,car:'hatch',left:true},spareAt=-1e9,save(),save=()=>{},0)");
  await run("(localStorage.setItem(saveName,'{\"spec\":[{'),0)"); await page.reload(); await page.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 60000 });
  assert.deepEqual(await read(run, '[cfg.funds,cfg.tale.done.length,rescued,localStorage.getItem(saveName+".damaged")]'), [4321, 3, true, '{"spec":[{']);
  assert.deepEqual(errors, []);
});

test('sound levels: four lines, five steps each, and every sound goes through them', { timeout: 90000 }, async t => {
  const { run, errors } = await free(t, 2);
  await run("(state='pause',menu('options'),menu('soundPage'),unlock(),0)"); assert.equal(await run('sndPage'), true);
  const seen = []; for (let i = 0; i < 5; i++) { await run("(menu('volMusic'),0)"); seen.push(await read(run, "[level('volMusic'),cfg.music]")); }
  assert.deepEqual(seen, [[.75, true], [.5, true], [.25, true], [0, false], [1, true]]);
  await run("(menu('volFx'),menu('volFx'),menu('volFx'),menu('volFx'),0)"); assert.deepEqual(await read(run, "[level('volFx'),cfg.sound]"), [0, true]);
  await run("(cfg.volVoice=.5,bus('fx'),levels(true),0)"); const g = await read(run, '[desk.all,desk.music,desk.voice,desk.fx].map(n=>n.gain.value)');
  assert.ok(Math.abs(g[0] - 1) < 1e-5 && Math.abs(g[1] - 1) < 1e-5 && Math.abs(g[2] - .5 ** 1.6) < 1e-4 && g[3] === 0, g.join());
  await run("(menu('back'),0)"); assert.deepEqual(await read(run, '[sndPage,state]'), [false, 'options']);
  // Only the desk itself may speak to the loudspeaker.
  assert.equal(await run("[...document.scripts].map(s=>s.type?'':s.textContent).join('').split('connect(ac.'+'destination)').length-1"), 1);
  assert.deepEqual(errors, []);
});

test('calm motion and subtitles: chosen in the settings, kept, and effective', { timeout: 90000 }, async t => {
  const { run, errors } = await free(t, 2);
  await run("(state='pause',menu('options'),reduced=cfg.calm=false,0)");
  const moved = () => read(run, "(()=>{state='race';fx.trauma=1;const x=cam.x,y=cam.y;juiceCamera();const d=abs(cam.x-x)+abs(cam.y-y);cam.x=x;cam.y=y;state='options';return d})()");
  assert.ok(await moved() > .001); await run("(menu('calm'),0)"); assert.equal(await moved(), 0); assert.equal(await run('JSON.parse(localStorage.getItem(saveName)).calm'), true);
  const seen = []; for (let i = 0; i < 3; i++) { await run("(menu('subs'),0)"); seen.push(await read(run, '[cfg.subs,cfg.subsBig]')); }
  assert.deepEqual(seen, [[true, true], [false, false], [true, false]]);
  assert.deepEqual(errors, []);
});

test('a finished mission again: pays nothing, moves nothing, and leads back to the same place', { timeout: 120000 }, async t => {
  const { run, errors } = await free(t, 5);
  await run("(cfg.traffic=false,tale.save.money=1234,roam.putOn(roam.net.roads.neon,500,1),tale.clock=171,sim(.3),0)");
  const kept = () => read(run, '(tale.keep(),(s=>[s.done.length,s.money,s.car,Math.round(s.clock),s.at.r,Math.round(s.at.s/40)])(cfg.tale))'), before = await kept();
  assert.equal(await run("tale.replay('m09')"), false, 'not one that is still to come');
  for (const [id, end] of [['m03', 'win'], ['m01', 'leave'], ['m00', 'win']]) {
    assert.equal(await run(`tale.replay('${id}')`), true); await run('(sim(6,()=>tale.m),0)'); assert.equal(await run('tale.m?.id'), id);
    await run('(tale.save.money+=0,sim(.5),0)'); assert.deepEqual(await kept(), before, 'on disk during ' + id);
    if (end === 'leave') await run("(tale.press('taleLeave'),0)");
    else await run("(()=>{tale.m={...tale.m,win:{},leap:null};tale.win();for(let i=0;i<60&&(tale.m||tale.scene);i++){if(tale.scene)tale.press('taleSkip');sim(1,()=>!tale.m)}return 0})()");
    await run('(sim(.5),0)'); assert.equal(await run('!!tale.m||!!tale.back'), false, id + ' is over'); assert.deepEqual(await kept(), before, 'after ' + id);
  }
  // Leaving the game in the middle keeps the story too.
  await run("(tale.replay('m04'),sim(6,()=>tale.m),menu('home'),0)"); assert.deepEqual(await read(run, '[cfg.tale.done.length,cfg.tale.money,!!tale.back]'), [5, 1234, false]);
  assert.deepEqual(errors, []);
});

test('the last missions again: the chain stops after one, and the ending leads back too', { timeout: 120000 }, async t => {
  const { run, errors } = await free(t, 26); await run('(cfg.traffic=false,sim(.3),0)');
  const kept = () => read(run, '(tale.keep(),(s=>[s.done.length,s.money,s.car,s.at.r])(cfg.tale))'), before = await kept();
  for (const id of ['m22', 'm25']) {
    assert.equal(await run(`tale.replay('${id}')`), true); await run('(sim(6,()=>tale.m),0)'); assert.equal(await run('tale.m?.id'), id);
    await run("(()=>{for(let i=0;i<9&&(tale.scene||tale.phase==='before');i++){tale.press('taleSkip');sim(1)}sim(25,()=>!race.on||race.phase==='run');tale.m={...tale.m,win:{},leap:null};tale.win();for(let i=0;i<90&&(tale.m||tale.scene);i++){if(tale.scene)tale.press('taleSkip');sim(1,()=>!tale.m)}return 0})()");
    await run('(sim(.5),0)'); assert.equal(await run('!!tale.m||!!tale.back'), false, id + ' is over'); assert.deepEqual(await kept(), before, 'after ' + id);
  }
  assert.deepEqual(errors, []);
});

test('three ramps: a jump, its length, Pip, and no ramps during a mission', { timeout: 120000 }, async t => {
  const { run, errors } = await free(t, 2); await run('(cfg.traffic=false,0)');
  const jump = (i, v) => read(run, `(()=>{const j=bay.data().ramps[${i}],P=bay.rampAt(j);roam.putOn(P.r,j.at-60,1);const q=roam.spot(P.r,j.at-60,P.off);Object.assign(me,{X:q.x,Z:q.z,a:q.a});place2(me);market.line=P.line;me.body.u=${v};tale.news=null;let up=0,air=0;sim(6,()=>{up=max(up,bay.lift());if(bay.air)air+=1/60;return tale.news});const n=tale.news?.title||'';sim(1);return [up,air,n,!!me.fly,abs(me.x)<P.r.half]})()`);
  for (const i of [0, 1, 2]) {
    const [up, air, title, fly, on] = await jump(i, 30); assert.ok(up > 2 && up < 5 && air > 1 && air < 2.2, `${i}: ${up} m, ${air} s`); assert.match(title, /^Jump {2}[3-7]\d m$/); assert.equal(fly, false); assert.equal(on, true);
  }
  assert.ok(await run('cfg.tale.jump') >= 30); assert.equal(await run("bay.clean({},{jump:-4}).money"), 0);
  await run("(tale.next='m02',marketStart(),tale.hold=null,tale.black=0,sim(1),0)"); assert.equal(await run("crew.list.some(c=>c.kind==='ramp'||c.mesh===undefined&&c.used&&c.size?.[0]===.1)"), false);
  assert.deepEqual(errors, []);
});

for (const [name, size] of [['upright', { width: 360, height: 740 }], ['sideways', { width: 740, height: 340 }], ['large', { width: 1280, height: 720 }]]) {
  test(`settings, sound levels and finished missions fit a screen ${name}`, { timeout: 90000 }, async t => {
    const { run, errors } = await free(t, 25, size);
    for (const [open, least] of [["menu('options')", 14], ["menu('soundPage')", 4], ["(menu('back'),menu('back'),state='pause',menu('bayAgain'))", 4], ["menu('bayNext')", 11]]) {
      await run(`(state==='race'&&(state='pause'),${open},hits.length=0,drawHUD(),0)`);
      const L = await read(run, 'hits.map(h=>[h.id,h.x,h.y,h.w,h.h])'), w = size.width, h = size.height; assert.ok(L.length >= least, open + ' ' + L.length);
      for (const [id, x, y, a, b] of L) assert.ok(x - a / 2 >= -1 && x + a / 2 <= w + 1 && y - b / 2 >= -1 && y + b / 2 <= h + 1, `${id} ${[x, y, a, b]}`);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) assert.ok(Math.abs(L[i][1] - L[j][1]) > (L[i][3] + L[j][3]) / 2 - 3 || Math.abs(L[i][2] - L[j][2]) > (L[i][4] + L[j][4]) / 2 - 3, `${L[i][0]} on ${L[j][0]}`);
    }
    assert.deepEqual(errors, []);
  });
}
