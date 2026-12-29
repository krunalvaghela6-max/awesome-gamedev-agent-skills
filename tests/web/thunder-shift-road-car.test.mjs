// The car on the road must be the car in the showcase: same materials, everywhere it is driven or shown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until } from './thunder-shift-page.mjs';

// Count which program draws the player's car, then draw one frame on demand.
const setup = `(tick=()=>{},window.log=[],carMesh=(f=>(p,o,glass)=>{if(o.o===homeCar&&!reflecting)log.push(glass?'glass':'body');return f(p,o,glass)})(carMesh))`;
const frame = `(()=>{if(pending){pending.fn();pending=null}log.length=0;while(gl.getError());camera(.03);paintWorld();return {log:[...log],err:gl.getError(),state}})()`;
const race = `(launch(),state='race',countTime=0,[...Array(40)].forEach(()=>update(1/30)),0)`;
const whole = { log: ['body', 'glass'], err: 0 };

test('showcase and road compile the same material text', async t => {
  const { run } = await garage(t);
  assert.ok(await run('carSkinGL.length>4000&&showFS.includes(carSkinGL)&&roadCarFS.includes(carSkinGL)'));
  assert.ok(await run('showFS.includes(carToolGL)&&roadCarFS.includes(carToolGL)'));
});

test('home, garage, race, story and result all draw the showcase car', async t => {
  const { run, errors } = await garage(t);
  await run(setup);
  assert.deepEqual(await run(frame), { ...whole, state: 'garage' });
  await run("menu('home')");
  assert.deepEqual(await run(frame), { ...whole, state: 'home' });
  for (const sky of [0, 1, 2]) {
    await run(`(cfg.sky=${sky},cfg.cam=0)`);
    await run(race);
    assert.deepEqual(await run(frame), { ...whole, state: 'race' }, 'sky ' + sky);
  }
  await run('playChapter(1)');
  assert.deepEqual(await run(frame), { ...whole, state: 'scene' });
  assert.deepEqual(errors, []);
});

for (const half of [0, 1]) test('every car model is lit evenly on both sides, part ' + (half + 1), async t => {
  const { run } = await garage(t);
  await run(setup);
  assert.equal(await run('cars.length'), 12);
  for (let car = half * 6; car < half * 6 + 6; car++) {
    await run(`(cfg.car=${car},chooseVehicle())`);
    assert.equal((await run(frame)).err, 0);
    // Half of each body has inward normals. Left and right must still bake to the same openness.
    const [left, right] = await run(`(()=>{const b=homeCar.b,s=homeCar.open,sum=[0,0],n=[0,0];
     for(let i=0;i<b.length;i+=10){if(b[i+9]!==1||Math.abs(b[i])<.05)continue;const k=b[i]<0?0:1;sum[k]+=s[i/10];n[k]++}
     if(s.length*10!==b.length)throw Error('wrong bake');return [sum[0]/n[0],sum[1]/n[1]]})()`);
    assert.ok(left > 0.4 && left < 1, `car ${car}: ${left}`);
    assert.ok(Math.abs(left - right) < 0.06, `car ${car}: ${left} and ${right}`);
  }
});

test('a crushed car keeps the finish and the next race starts clean', async t => {
  const { run, errors } = await garage(t);
  await run(setup);
  await run(race);
  await run(frame);
  await run('impact(30,true,1)');
  assert.ok(await run('me.chassis.revision>0'));
  assert.deepEqual(await run(frame), { ...whole, state: 'race' });
  await run('launch()');
  await run(frame);
  assert.equal(await run('homeCar.clean||null'), null);
  assert.deepEqual(errors, []);
});

test('a device that cannot compile the car shader still plays', async t => {
  const { run } = await garage(t);
  await run(setup);
  await run('(carProg=null,0)');
  await run(race);
  assert.deepEqual(await run(frame), { log: [], err: 0, state: 'race' });
});

test('the finish returns after the graphics context is lost', async t => {
  const { page, run } = await garage(t);
  await run("(window.lost=gl.getExtension('WEBGL_lose_context'),lost.loseContext())");
  await until(page, 'soft');
  await run('lost.restoreContext()');
  await until(page, '!soft&&!!carProg');
  await run(setup);
  assert.deepEqual(await run(frame), { ...whole, state: 'garage' });
  assert.ok(await run('!!homeCar.shade'));
});
