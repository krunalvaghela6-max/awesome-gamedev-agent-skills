// The finer car: driver, lamp covers and paint that keeps its colour in full sun.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage } from './thunder-shift-page.mjs';

const still = '(tick=()=>{},0)';

test('every car carries a driver under its roof and clear covers over the headlamps', async t => {
  const { run } = await garage(t);
  await run(still);
  const all = await run(`cars.map((c,id)=>{const b=makeCar(c.body,cfg.spec[id],true),pale=rgb(0xe8ebee);let head=0,above=0,roof=0,side=0,cover=0;
    for(let i=0;i<b.length;i+=10)if(b[i+9]===1&&Math.abs(b[i])<.05)roof=Math.max(roof,b[i+1]);
    for(let i=0;i<b.length;i+=10){if(Math.abs(b[i+9]-2.25)<.01&&b[i+2]>1.5)cover++;
     if(b[i+9]===1&&pale.every((v,k)=>Math.abs(v-b[i+6+k])<1e-4)&&Math.abs(b[i])>.2&&Math.abs(b[i])<.55&&Math.abs(b[i+2])<1){head++;side+=Math.sign(b[i]);if(b[i+1]>roof+.02)above++}}
    return {name:c.name,head,above,side:Math.abs(side)===head,cover}})`);
  for (const c of all) {
    assert.ok(c.head > 300, `${c.name}: no helmet (${c.head})`);
    assert.equal(c.above, 0, `${c.name}: the helmet pokes through the roof`);
    assert.ok(c.side, `${c.name}: there must be one driver, on one side`);
    assert.ok(c.cover > 300, `${c.name}: no lamp cover (${c.cover})`);
  }
});

test('lamp covers are drawn in the glass pass, not as solid parts', async t => {
  const { run, errors } = await garage(t);
  await run(still);
  for (const car of [0, 4, 5, 9]) {
    const n = await run(`(()=>{cfg.car=${car};chooseVehicle();camera(.03);paintWorld();const f=b=>{let n=0;for(let i=9;i<b.length;i+=10)if(b[i]>=2&&b[i]<2.5)n++;return n};
      return [f(homeCar.b),homeCar.panes.b.length/10-f(homeCar.panes.b),gl.getError()]})()`);
    assert.deepEqual(n, [0, 0, 0], 'car ' + car);
  }
  assert.deepEqual(errors, []);
});

test('orange paint stays orange in full sun', async t => {
  const { run } = await garage(t);
  await run(still);
  const white = await run(`(()=>{cfg.autoGfx=false;cfg.quality=1;cfg.car=0;cfg.spec[0].paint=0;cfg.spec[0].stripe=0;chooseVehicle();state='photo';photoSet=0;photoControls=false;renderSizes();photoHeight=.12;frameZoom=1.3;orbit=2.2;
    for(let i=0;i<2;i++){camera(.03);paintWorld()}
    const c=document.createElement('canvas');c.width=400;c.height=Math.round(400*view.height/view.width);const x=c.getContext('2d');x.drawImage(view,0,0,c.width,c.height);
    const d=x.getImageData(0,0,c.width,c.height).data;let w=0;for(let i=0;i<d.length;i+=4)if(Math.min(d[i],d[i+1],d[i+2])>222)w++;return w/(d.length/4)})()`);
  assert.ok(white < 0.02, `${(white * 100).toFixed(1)}% of the picture is burnt out to white`);
});

test('lamps, vents and pipes sit on the body, in the full and the light copy', async t => {
  const { run } = await garage(t);
  await run(still);
  const all = await run(`cars.map((c,id)=>{const o={name:c.name};for(const lite of [false,true]){quickModel=lite;const b=makeCar(c.body,cfg.spec[id],true);quickModel=false;
    let end=0,edge=0,out=0,low=0,tail=0;for(let i=0;i<b.length;i+=10)if(b[i+9]===1){end=Math.min(end,b[i+2]);edge=Math.max(edge,Math.abs(b[i]))}
    for(let i=0;i<b.length;i+=10){const x=Math.abs(b[i]),y=b[i+1],z=b[i+2],m=b[i+9];if(m>=19)continue;
     if(z<end-.17||z<-1.9&&y<.8&&x>edge+.02)out++;if(z<end+.03&&y<.12)low++;if(m===12&&z<-1.7)tail++}
    o[lite?'lite':'full']=[out,low];o.tail=tail}return o})`);
  for (const c of all) {
    assert.deepEqual([c.full, c.lite], [[0, 0], [0, 0]], c.name + ': a part sticks out behind, beside or below the tail');
    assert.ok(c.tail > 0, c.name + ': no tail lamps');
  }
});
