// Plays dist/ThunderShift.apk on the connected phone or emulator: node android.mjs
// Needs a test build (THUNDER_DEBUG=1 ../build.sh android), adb and Node 22.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, renameSync } from 'node:fs';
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
function run(code, wait = 20000) {
  return new Promise(done => {
    const mine = ++id, timer = setTimeout(() => done(null), wait);
    socket.addEventListener('message', function hear(e) {
      const m = JSON.parse(e.data);
      if (m.id !== mine) return;
      socket.removeEventListener('message', hear); clearTimeout(timer);
      done(m.result?.result?.value ?? null);
    });
    socket.send(JSON.stringify({ id: mine, method: 'Runtime.evaluate', params: { expression: code, returnByValue: true } }));
  });
}
// The page describes its own state in the help text that screen readers use.
const state = () => run(`(()=>{const at=id=>document.getElementById(id);
  return !at('error').hidden?'error: '+at('error').textContent:!at('loading').hidden?'loading':at('help').textContent.slice(0,40)})()`);
async function reach(start, what, seconds = 180) {
  const until = Date.now() + seconds * 1000;
  let now = null, before;
  while (Date.now() < until) {
    now = await state();
    if (now !== before) say(`page: ${now ?? 'busy'}`);
    before = now;
    if (now?.startsWith(start)) return say(`ok: ${what}`);
    if (now?.startsWith('error')) break;
    await sleep(2000);
  }
  await shot('failed');
  console.log(quiet(() => adb('logcat', '-d')).split('\n').filter(l => /chromium|SLOW|OpenGL|GLES|EGL|ANR in|FATAL/.test(l)).slice(-60).join('\n'));
  throw new Error(`FAILED: ${what}; the page says: ${now}`);
}
// Prints every graphics call that keeps the page waiting for more than half a second.
const watchGraphics = `for(const k of Object.getOwnPropertyNames(WebGLRenderingContext.prototype)){
  const d=Object.getOwnPropertyDescriptor(WebGLRenderingContext.prototype,k);if(typeof d.value!=='function')continue;
  WebGLRenderingContext.prototype[k]=function(...a){const t=performance.now(),r=d.value.apply(this,a),ms=performance.now()-t;
    if(ms>500)console.log('SLOW '+k+' '+Math.round(ms)+' ms at '+Math.round(performance.now()/1000)+' s');return r}}`;
async function open(what) {
  adb('shell', 'am', 'start', '-n', `${app}/.MainActivity`);
  for (let i = 0; !await connect(); i++) { assert.ok(i < 40, 'the app shows no page'); await sleep(1500); }
  if (process.env.WATCH_GRAPHICS) {
    socket.send(JSON.stringify({ id: ++id, method: 'Page.enable' }));
    socket.send(JSON.stringify({ id: ++id, method: 'Page.addScriptToEvaluateOnNewDocument', params: { source: watchGraphics } }));
    socket.send(JSON.stringify({ id: ++id, method: 'Page.reload' }));
    await sleep(3000);
  }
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

await open('the game starts');
say(await run("[navigator.userAgent,innerWidth,innerHeight,devicePixelRatio,localStorage.getItem('apextide.offline.4').match(/\"gfx\":{[^}]*}/)].join(' | ')"));
await shot('home');

await tap(.087, .89); // PURSUIT
await reach('A or D', 'a tap starts a race');
await sleep(8000);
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
