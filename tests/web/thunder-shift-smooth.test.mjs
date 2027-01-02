// An even rhythm: what a knock costs, how the pictures follow the screen, how graphics adapts to late ones.
import assert from 'node:assert/strict';
import test from 'node:test';
import { garage } from './thunder-shift-page.mjs';

const still = '(tick=()=>{},0)';
const race = (route, sky) => `(()=>{cfg.autoGfx=false;cfg.quality=1;cfg.mode=1;cfg.route=${route};cfg.sky=${sky};cfg.blur=false;build(true);renderSizes();
  launch();if(pending){pending.fn();pending=null}state='race';countTime=0;for(let i=0;i<30;i++)update(1/30)})()`;

test('a knock is worked into the car a little per picture, with the same dents as at once', async t => {
  const { run, errors } = await garage(t);
  await run(still);
  await run(race(0, 0));
  const r = await run(`(()=>{cfg.autoGfx=false;cfg.quality=2;state='race';camera(.03);paintWorld();cam={...cam,x:heroPose.x+2,y:heroPose.y,z:heroPose.z};const src=homeCar.w.slice(),H=(side,end,along,crush)=>({side,end,along,crush}),d={revision:0,hits:[]},sets=[[H(1,1,true,.9)],[H(1,1,true,.9),H(-1,.2,false,.7)],[H(-1,.2,false,.7),H(.3,-1,true,.5)]];
    const out=[];for(const hits of sets){d.hits=hits;d.revision++;const was=homeCar.buf;let n=0,open=0;do{bendCar(d);n++;if(homeCar.bend)open++}while(n<4000&&[homeCar,homeCar.panes,homeCar.lite,homeCar.slim].some(o=>o&&(o.bend||o.damageRevision!==d.revision)));
      const got=homeCar.w.slice(),slim=homeCar.slim.w.slice(),swap=was!==homeCar.buf,c={b:src.slice(),w:src.slice()};const keep=gl;const late=homeCar.late;
      updatePanels(c,{revision:1,hits});let m=0,moved=0;for(let i=0;i<src.length;i++){m=max(m,abs(got[i]-c.w[i]));moved=max(moved,abs(got[i]-src[i]))}out.push([m,moved,n,open,swap,late])}
    bendCar(null);let back=0;for(let i=0;i<src.length;i++)back=max(back,abs(src[i]-homeCar.w[i]));return {out,back,clean:homeCar.clean}})()`);
  for (const [off, moved, pictures, open, swap, late] of r.out) {
    assert.ok(off < 2e-3, `as at once: ${off}`);
    assert.ok(moved > .2, `a real dent: ${moved}`);
    assert.ok(pictures > 4 && pictures < 400 && open > 2, `${pictures} pictures, ${open} with the body half done`);
    assert.equal(swap, true, 'the finished body takes the place of the old one');
    assert.equal(late, false);
  }
  assert.equal(r.back, 0, 'the next race starts clean');
  assert.deepEqual(errors, []);
});

// A made-up clock. cost: milliseconds for picture n at graphics step s. Gives the gaps between the last pictures.
const clock = (hz, cost, seconds = 24, keep = false) => `(()=>{const RT=window.realTick,raf=requestAnimationFrame,P=paintWorld,D=drawHUD,U=update,cost=${cost},T=1000/${hz};let painted=0,sum=0;window.requestAnimationFrame=()=>1;paintWorld=()=>{painted++};drawHUD=()=>{};update=d=>{sum+=d};
  try{state='race';if(!${keep}){cfg.autoGfx=true;cfg.gfx={on:'t',step:3,ceil:3};pace.top=5}gfxStart();last=0;let now=5e4,n=0;const at=[];
    for(let i=0;i<${hz * seconds};i++){const was=painted;RT(now);if(painted>was){n++;at.push(now);now+=max(1,Math.ceil(cost(n,pace.step)/T-1e-6))*T}else now+=T}
    const g=at.slice(-120).map((v,i,a)=>i?v-a[i-1]:0).slice(1);return {least:min(...g),most:max(...g),step:pace.step,skip:pace.skip,half:pace.half,bad:cfg.gfx.bad,time:sum/((at[at.length-1]-at[0])/1000)}
  }finally{window.requestAnimationFrame=raf;paintWorld=P;drawHUD=D;update=U}})()`;

test('the pictures follow the rhythm of the screen', async t => {
  const { run } = await garage(t);
  await run('(window.realTick=tick,0)');
  await run(still);
  await run(race(0, 0));
  const near = (a, b) => assert.ok(Math.abs(a - b) < .1, `${a} is not ${b}`);
  for (const [hz, gap] of [[60, 1000 / 60], [90, 1000 / 90], [120, 1000 / 60], [144, 2000 / 144]]) {
    const r = await run(clock(hz, '()=>4'));
    near(r.least, gap); near(r.most, gap);
    assert.ok(Math.abs(r.time - 1) < .01, `${hz} Hz: the clock of the game runs at ${r.time}`);
    assert.equal(r.half, 0);
  }
  // A phone far too slow for its screen ends at an even, calmer rhythm of thirty or more.
  for (const hz of [60, 90]) {
    const r = await run(clock(hz, '(n,s)=>s?40:n%3?9:25', 40));
    assert.equal(r.step, 0); near(r.least, r.most); assert.ok(r.most < 34 && r.half > 0, JSON.stringify(r));
  }
});

test('now and then a late picture brings the graphics down a step, and a step that failed twice stays away', async t => {
  const { run } = await garage(t);
  await run('(window.realTick=tick,0)');
  await run(still);
  await run(race(0, 0));
  // Every tenth picture is late at step 3 and above: the mean alone never showed it.
  const dear = '(n,s)=>s>2&&n%10===0?20:8';
  assert.equal((await run(clock(60, dear))).step, 2);
  const r = await run(clock(60, dear, 24, true));
  assert.deepEqual([r.step, r.bad], [2, 3]);
  await run(clock(60, dear, 24, true));
  await run('(cfg.gfx.ceil=2,gfxStart(),0)');
  assert.deepEqual(await run('[cfg.gfx.fails>1,pace.limit]'), [true, 2]);
  // One in forty is no reason to take anything away.
  assert.equal((await run(clock(60, '(n,s)=>n%40?8:20'))).step >= 3, true);
});
