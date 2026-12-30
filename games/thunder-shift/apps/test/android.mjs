// Plays dist/ThunderShift.apk on the connected phone or emulator: node android.mjs
// Needs a test build (THUNDER_DEBUG=1 ../build.sh android), adb and Node 22.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const app = 'com.thundershift.game';
const began = Date.now();
const say = text => console.log(`[${Math.round((Date.now() - began) / 1000)}s] ${text}`);
const sleep = ms => new Promise(done => setTimeout(done, ms));
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', timeout: 90000, maxBuffer: 1 << 26 });
const quiet = f => { try { return f(); } catch { return ''; } };

// Saves a picture of the screen, and prints a small copy so that the log alone tells what happened.
// An emulator without a graphics chip is too busy to photograph itself, so it is asked from outside.
async function shot(name) {
  const folder = mkdtempSync(tmpdir() + '/shot-');
  quiet(() => adb('emu', 'screenrecord', 'screenshot', folder));
  await sleep(2000);
  const [file] = readdirSync(folder);
  if (!file) return say(`no picture of ${name}`);
  renameSync(`${folder}/${file}`, `${dist}${name}.png`);
  const small = quiet(() => execFileSync('convert', [`${dist}${name}.png`, '-rotate', '-90<', '-resize', '800x800', '-quality', '70', 'jpg:-']));
  if (small) console.log(`PICTURE ${name} ${small.toString('base64')}`);
}

// Runs code in the page. Null while the page is busy or not there yet.
let socket, id = 0;
async function connect() {
  const pid = quiet(() => adb('shell', 'pidof', app)).trim();
  if (!pid) return false;
  adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${pid}`);
  try {
    const [page] = await (await fetch('http://127.0.0.1:9222/json/list', { signal: AbortSignal.timeout(5000) })).json();
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
    return true;
  } catch { return false; }
}
function run(code, wait = 15000) {
  return new Promise(done => {
    const mine = ++id, timer = setTimeout(() => done(null), wait);
    if (socket.readyState !== WebSocket.OPEN) return;
    socket.addEventListener('message', function hear(e) {
      const m = JSON.parse(e.data);
      if (m.id !== mine) return;
      socket.removeEventListener('message', hear); clearTimeout(timer);
      done(m.result?.result?.value ?? null);
    });
    socket.send(JSON.stringify({ id: mine, method: 'Runtime.evaluate', params: { expression: code, returnByValue: true, awaitPromise: true } }));
  });
}
// The page describes its own state in the help text that screen readers use.
const state = () => run(`(()=>{const at=id=>document.getElementById(id);
  return !at('error').hidden?'error: '+at('error').textContent:!at('loading').hidden?'loading':at('help').textContent.slice(0,40)})()`);
// The buttons lie on a canvas of their own, so they can look fine above a world that is black.
// Copies the world's canvas right after the game has drawn it and measures how bright it is.
const world = () => run(`new Promise(done=>{
  const from=document.getElementById('world'),gl=from.getContext('webgl'),to=document.createElement('canvas'),end=performance.now()+12000;
  to.width=40;to.height=20;const pen=to.getContext('2d',{willReadFrequently:true});let light=0,frames=0;
  (function look(){
    pen.drawImage(from,0,0,40,20);const d=pen.getImageData(0,0,40,20).data;let sum=0;
    for(let i=0;i<d.length;i+=4)sum+=d[i]+d[i+1]+d[i+2];
    light=Math.max(light,Math.round(sum/2400));frames++;
    if(light>25||performance.now()>end)done({light,frames,hidden:from.hidden,size:from.width+'x'+from.height,lost:gl&&gl.isContextLost(),error:gl&&gl.getError()});
    else requestAnimationFrame(look)
  })()})`, 40000);
async function reach(start, what, seconds = 180) {
  const until = Date.now() + seconds * 1000;
  let now = null, before;
  while (Date.now() < until) {
    now = await state();
    // On a very busy emulator the connection can break while the game runs on.
    if (now === null) { try { socket.close(); } catch {} await connect(); now = await state(); }
    if (now !== before) say(`page: ${now ?? 'busy'}`);
    before = now;
    if (now?.startsWith(start)) return say(`ok: ${what}`);
    if (now?.startsWith('error')) break;
    await sleep(2000);
  }
  await shot('failed');
  console.log(quiet(() => adb('logcat', '-d')).split('\n').filter(l => /chromium|OpenGL|GLES|EGL|ANR in|FATAL/.test(l)).slice(-60).join('\n'));
  throw new Error(`FAILED: ${what}; the page says: ${now}`);
}
async function open(what) {
  adb('shell', 'am', 'start', '-n', `${app}/.MainActivity`);
  for (let i = 0; !await connect(); i++) { assert.ok(i < 40, 'the app shows no page'); await sleep(1500); }
  await reach('Thunder Shift', what);
}
// A tap on a place of the page, given in parts of its width and height.
async function tap(x, y) {
  const [w, h, ratio] = await run('[innerWidth,innerHeight,devicePixelRatio]');
  const [sw, sh] = adb('shell', 'wm', 'size').match(/(\d+)x(\d+)\s*$/).slice(1).map(Number).sort((a, b) => b - a);
  adb('shell', 'input', 'tap', String(Math.round(sw - w * ratio + x * w * ratio)), String(Math.round(sh - h * ratio + y * h * ratio)));
}
const inFront = () => /ResumedActivity.*com\.thundershift/.test(adb('shell', 'dumpsys', 'activity', 'activities'));

// A smaller screen, because the emulator draws without a graphics chip.
adb('shell', 'wm', 'size', '540x1170');
adb('shell', 'wm', 'density', '210');
adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed');
adb('install', '-r', dist + 'ThunderShift.apk');
adb('logcat', '-c');

if (process.env.ROUNDS) for (let i = 1; i <= process.env.ROUNDS; i++) {
  await open('round ' + i);
  say(`HOME ${i} ` + JSON.stringify(await world()) + ' cured ' + await run('JSON.stringify(cured)'));
  await tap(.087, .89);
  await reach('A or D', 'race ' + i);
  await sleep(6000);
  say(`ROUND ${i} ` + JSON.stringify(await world()) + ' cured ' + await run('JSON.stringify(cured)'));
  await sleep(14000);
  say(`LATER ${i} ` + JSON.stringify(await world()) + ' cured ' + await run('JSON.stringify(cured)'));
  adb('shell', 'am', 'force-stop', app);
}
if (process.env.ROUNDS) process.exit(0);
await open('the game starts');
say(await run("[navigator.userAgent,innerWidth,innerHeight,devicePixelRatio,localStorage.getItem('apextide.offline.4').match(/\"gfx\":{[^}]*}/)].join(' | ')"));
say('world ' + JSON.stringify(await world()));
if (process.env.STARTS) for (let i = 1; i <= process.env.STARTS; i++) {
  adb('shell', 'am', 'force-stop', app);
  await open('start ' + i);
  say(`world ${i} ` + JSON.stringify(await world()));
}
await sleep(5000);
await shot('home');
await sleep(10000);
await shot('home2');

await tap(.087, .89); // PURSUIT
await reach('A or D', 'a tap starts a race');
say('world ' + JSON.stringify(await world()));
await sleep(12000);
say('world ' + JSON.stringify(await world()));
if (process.env.LOOK) say(await run(`probe(${JSON.stringify(readFileSync(new URL('look.js', import.meta.url), 'utf8'))})`, 60000));
await shot('race');
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
await reach('pause', 'the back button pauses the race');
await shot('pause');

adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
await sleep(4000);
adb('shell', 'am', 'start', '-n', `${app}/.MainActivity`);
await sleep(4000);
await reach('pause', 'the race is still there after leaving the app');

await run("ThunderShell.savePhoto('Thunder-Shift-Test.png','iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')");
await sleep(3000);
assert.match(adb('shell', 'content', 'query', '--uri', 'content://media/external/images/media', '--projection', '_display_name:relative_path'), /Thunder-Shift-Test\.png, relative_path=Pictures\/Thunder Shift/);
say('ok: a photo lands in the gallery');

adb('shell', 'am', 'force-stop', app);
await open('the game starts again');
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
for (let i = 0; inFront(); i++) { assert.ok(i < 15, 'back on the home screen closes the game'); await sleep(2000); }
say('ok: back on the home screen closes the game');
process.exit(0);
