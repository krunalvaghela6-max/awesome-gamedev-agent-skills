// What the Android and Windows apps (games/thunder-shift/apps) rely on in the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { garage } from './thunder-shift-page.mjs';

const app = `(()=>{let full=true;window.saved=[];window.ThunderShell={isFull:()=>full,toggleFull(){full=!full},
  savePhoto(name,data){saved.push([name,atob(data).slice(1,4)])}}})()`;

test('the app switches fullscreen and stores photos itself', async t => {
  const { page, run, errors } = await garage(t, { init: app });
  assert.deepEqual(await run('[isFullScreen(),(toggleScreen(),isFullScreen()),(toggleScreen(),isFullScreen())]'), [true, false, true]);
  await run("menu('photo')");
  await run("menu('savePhoto')");
  await page.waitForFunction(() => !document.getElementById('capture').hidden);
  await page.click('#download');
  await page.waitForFunction(() => window.saved.length);
  const [[name, kind]] = await page.evaluate(() => window.saved);
  assert.match(name, /^Thunder-Shift-.+\.png$/);
  assert.equal(kind, 'PNG');
  assert.deepEqual(errors, []);
});

test("the phone's back button steps back and leaves the app only from home", async t => {
  const { page, run, errors } = await garage(t);
  const back = () => page.evaluate(() => window.thunderBack());
  assert.equal(await back(), true);
  assert.equal(await run('state'), 'home');
  assert.equal(await back(), false);
  await run("(menu('garage'),menu('photo'),menu('savePhoto'))");
  await page.waitForFunction(() => !document.getElementById('capture').hidden);
  assert.equal(await back(), true);
  assert.equal(await run("shotURL===''&&state==='photo'"), true, 'the first press closes the picture');
  await run("(menu('back'),launch(),state='race',0)");
  assert.equal(await back(), true);
  assert.equal(await run('state'), 'pause');
  assert.deepEqual(errors, []);
});

test('in a browser the photo stays an ordinary download', async t => {
  const { page, run } = await garage(t);
  await run("(menu('photo'),menu('savePhoto'))");
  await page.waitForFunction(() => !document.getElementById('capture').hidden);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
  assert.match(download.suggestedFilename(), /^Thunder-Shift-.+\.png$/);
});

test('the page avoids what the browser of a 2020 phone cannot read', () => {
  // An old Android WebView (83) stops at the first unknown operator and stays on the loading screen.
  const source = readFileSync(new URL('../../games/thunder-shift/index.html', import.meta.url), 'utf8');
  for (const late of [/\?\?=/, /\|\|=/, /&&=/, /\.at\(/, /\.replaceAll\(/, /structuredClone/, /Object\.hasOwn/, /[;{]inset:/])
    assert.doesNotMatch(source, late);
});

test('the title is drawn once per screen size, not in every frame', async t => {
  const { page, run, errors } = await garage(t);
  await run("(menu('home'),window.drawn=0,drawTitle=(real=>(...a)=>{window.drawn++;real(...a)})(drawTitle),titleKey='',dirty=true,0)");
  await page.waitForFunction(() => window.drawn > 0);
  await run('(()=>{for(let i=0;i<5;i++)drawHUD()})()');
  assert.equal(await run('window.drawn'), 1);
  // Both words are there: white THUNDER above, turquoise SHIFT below.
  const words = await run(`(()=>{const d=titleArt.getContext('2d').getImageData(0,0,titleArt.width,titleArt.height).data;let white=0,blue=0;
    for(let i=0;i<d.length;i+=4)if(d[i+3]>250){if(d[i]>200&&d[i+2]>200)white++;else if(d[i]<120&&d[i+1]>200)blue++}return [white,blue]})()`);
  assert.ok(words[0] > 300 && words[1] > 300, words.join());
  await page.setViewportSize({ width: 390, height: 700 });
  await page.waitForFunction(() => window.drawn === 2);
  assert.deepEqual(errors, []);
});

// Android's browser sometimes hands over a canvas on which nothing drawn ever shows, without an error.
// Every pixel of it reads as fully transparent. Changing the size brings a new one.
const deadCanvas = revives => `(()=>{window.canvasLog={dead:true,sizes:0,looks:0};
  const size=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width'),read=gl.readPixels.bind(gl);
  Object.defineProperty(view,'width',{configurable:true,get(){return size.get.call(view)},set(v){canvasLog.sizes++;if(${revives})canvasLog.dead=false;size.set.call(view,v)}});
  gl.readPixels=(...a)=>{canvasLog.looks++;read(...a);if(canvasLog.dead&&!gl.getParameter(gl.FRAMEBUFFER_BINDING))a[6].fill(0)};
  tick=()=>{};return 0})()`;
// Twenty seconds at 60 frames a second, without the drawing itself.
const twentySeconds = `(()=>{const clock=performance.now,draw=fullScreen;let now=1000;performance.now=()=>now;fullScreen=()=>{};
  for(let i=0;i<1200;i++){now+=16.7;showPicture()}performance.now=clock;fullScreen=draw})()`;

test('a dead canvas is replaced before anyone sees it', async t => {
  const { run, errors } = await garage(t);
  await run(deadCanvas(true));
  await run('(watchCanvas(),paintWorld(),0)');
  assert.equal(await run('canvasLog.dead'), false);
  assert.ok(await run('view.width===renderW&&view.height===renderH'));
  // The picture is on the new canvas in the same frame.
  assert.ok(await run('(()=>{watchCanvas();paintWorld();const d=new Uint8Array(4);gl.readPixels(renderW>>1,renderH>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,d);return d[0]+d[1]+d[2]>0})()'));
  assert.deepEqual(errors, []);
});

test('a live canvas is left alone and seldom looked at', async t => {
  const { run } = await garage(t);
  await run(deadCanvas(true));
  await run('(Object.assign(canvasLog,{dead:false,sizes:0,looks:0}),watchCanvas(),0)');
  await run(twentySeconds);
  assert.equal(await run('canvasLog.sizes'), 0);
  const looks = await run('canvasLog.looks');
  assert.ok(looks >= 8 && looks <= 14, 'looked ' + looks + ' times');
});

test('a browser that never shows an opaque pixel does not keep resizing', async t => {
  const { run } = await garage(t);
  await run(deadCanvas(false));
  await run('(watchCanvas(),0)');
  await run(twentySeconds);
  const sizes = await run('canvasLog.sizes');
  assert.ok(sizes > 0 && sizes <= 120, 'resized ' + sizes + ' times');
});
