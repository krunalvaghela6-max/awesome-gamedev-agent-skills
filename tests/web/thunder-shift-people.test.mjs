// Version 1.0.27: real people. Fifteen faces, a page to choose the driver, and the same people in the story.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage, until, press } from './thunder-shift-page.mjs';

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
