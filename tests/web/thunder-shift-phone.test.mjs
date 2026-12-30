// Speed work: skipping unseen geometry must not change the picture, and Auto graphics must settle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage } from './thunder-shift-page.mjs';

const still = '(tick=()=>{},0)';
const race = (route, sky) => `(()=>{cfg.autoGfx=false;cfg.quality=1;cfg.mode=1;cfg.route=${route};cfg.sky=${sky};cfg.blur=false;build(true);renderSizes();
  launch();if(pending){pending.fn();pending=null}state='race';countTime=0;for(let i=0;i<30;i++)update(1/30)})()`;

for (const [route, sky] of [[0, 0], [1, 1], [2, 2], [3, 0]]) {
  test(`skipping unseen geometry leaves the picture alone, route ${route}`, async t => {
    const { run, errors } = await garage(t, { width: 480, height: 270 });
    await run(still);
    await run(race(route, sky));
    for (const at of [0.1, 0.45, 0.8]) {
      const r = await run(`(()=>{me.s=${at}*length;update(.001);for(let i=0;i<20;i++)camera(.05);
        const keep=inSight,shot=()=>{coatKey='';rearTurn=0;paintWorld();const b=new Uint8Array(renderW*renderH*4);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneRT.fbo);gl.readPixels(0,0,renderW,renderH,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return b};
        shot();let kept=0,all=0;inSight=(...a)=>{const v=keep(...a);all++;kept+=v;return v};const a=shot();
        inSight=()=>true;const b=shot();inSight=keep;
        let off=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)off++;
        return {off:off/(a.length/4),kept:kept/all}})()`);
      assert.ok(r.off < 0.0005, `${at}: ${(r.off * 100).toFixed(3)}% of pixels differ`);
      assert.ok(r.kept < 0.95, `${at}: skipped only ${1 - r.kept}`);
    }
    assert.deepEqual(errors, []);
  });
}

test('auto graphics steps down on a slow phone, up on a fast one, and respects a 30 Hz screen', async t => {
  const { run } = await garage(t);
  await run(still);
  const feed = (cost, frames) => run(`(()=>{const cost=${cost};for(let i=0;i<${frames};i++)pacing(cost(pace.step));return pace.step})()`);
  const begin = () => run('(cfg.autoGfx=true,cfg.autoStep=undefined,pace.top=4,gfxStart(),pace.step)');
  assert.equal(await begin(), 4);
  assert.equal(await feed('s=>1/60', 2000), 4);
  await begin();
  assert.equal(await feed('s=>.012+.005*s', 2000), 1);
  assert.deepEqual(await run('[cfg.quality,scaleRes]'), [0, 0.8]);
  await begin();
  assert.equal(await feed('s=>.11', 27), 0, 'a very slow phone is relieved within seconds');
  await begin();
  assert.equal(await feed('s=>1/30', 3000), 4, 'a capped screen keeps its detail');
  await run('(cfg.autoStep=1,gfxStart())');
  assert.equal(await feed('s=>1/60', 3000), 2, 'climbs one step per race');
  assert.equal(await run('(pace.sum=0,pace.n=0,pacing(2),pace.n)'), 0);
});

test('the graphics setting cycles through Auto and three fixed levels', async t => {
  const { run } = await garage(t);
  await run(still);
  assert.equal(await run('cfg.autoGfx'), true);
  assert.deepEqual(await run("[1,2,3,4].map(()=>(menu('details'),cfg.autoGfx?'auto':cfg.quality))"), [0, 1, 2, 'auto']);
});

test('shadows and reflections use the light copy, dents included', async t => {
  const { run } = await garage(t);
  await run(still);
  const r = await run('[homeCar.b.length,homeCar.lite.b.length]');
  assert.ok(r[1] < r[0] * 0.15, r.join());
  await run(race(3, 0));
  await run('(me.chassis.hits.push({side:1,end:1,along:true,crush:1}),me.chassis.revision=1,camera(.03),paintWorld())');
  assert.equal(await run('homeCar.lite.damageRevision'), 1);
});
