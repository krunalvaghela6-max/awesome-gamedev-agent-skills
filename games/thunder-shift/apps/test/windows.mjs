// Starts dist/ThunderShift.exe on Windows and checks it from inside: node windows.mjs
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const env = { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9333 --enable-unsafe-swiftshader' };
const sleep = ms => new Promise(done => setTimeout(done, ms));
const powershell = code => execFileSync('powershell', ['-NoProfile', '-Command', code], { encoding: 'utf8' }).trim();
// Saves a picture of the screen, and prints a small copy so that the log alone tells what happened.
const shot = name => console.log(`PICTURE ${name} ` + powershell(`Add-Type -A System.Windows.Forms,System.Drawing;$b=[Windows.Forms.SystemInformation]::VirtualScreen;
$i=New-Object Drawing.Bitmap $b.Width,$b.Height;[Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size);$i.Save('${dist}${name}.png');
$s=New-Object Drawing.Bitmap $i,([int](640)),([int](640*$b.Height/$b.Width));$m=New-Object IO.MemoryStream;$s.Save($m,[Drawing.Imaging.ImageFormat]::Jpeg);[Convert]::ToBase64String($m.ToArray())`));

async function start() {
  const app = spawn(dist + 'ThunderShift.exe', { env });
  app.gone = new Promise(done => app.on('exit', done));
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await sleep(1000);
    try { page = (await (await fetch('http://127.0.0.1:9333/json/list')).json()).find(p => p.type === 'page' && p.url.startsWith('https://thundershift')); } catch {}
  }
  if (!page) {
    shot('failed');
    console.log(powershell("Get-Process | ? {$_.Name -match 'webview|Thunder'} | select Name,Id,MainWindowTitle | ft -auto | out-string; Get-ItemProperty 'HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdate\\Clients\\*' | select name,pv | ft | out-string"));
    console.log(await fetch('http://127.0.0.1:9333/json/list').then(r => r.text(), String));
    throw new Error('the game page never opened; exit code ' + app.exitCode);
  }
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(done => socket.addEventListener('open', done));
  let id = 0;
  const run = code => new Promise((done, fail) => {
    const mine = ++id;
    socket.addEventListener('message', function hear(e) {
      const m = JSON.parse(e.data);
      if (m.id !== mine) return;
      socket.removeEventListener('message', hear);
      m.result?.exceptionDetails ? fail(new Error(JSON.stringify(m.result.exceptionDetails))) : done(m.result?.result?.value);
    });
    socket.send(JSON.stringify({ id: mine, method: 'Runtime.evaluate', params: { expression: code, returnByValue: true } }));
  });
  for (let i = 0; i < 90 && !await run("document.getElementById('loading')?.hidden"); i++) await sleep(1000);
  assert.equal(await run("document.getElementById('loading').hidden&&document.getElementById('error').hidden"), true, 'the game is running');
  return { app, run };
}
const close = async app => {
  powershell(`(Get-Process -Id ${app.pid}).CloseMainWindow()`);
  await Promise.race([app.gone, sleep(15000).then(() => { throw new Error('the window did not close'); })]);
  await sleep(3000);
};

let { app, run } = await start();
console.log(await run('[navigator.userAgent,innerWidth,innerHeight,screen.width,screen.height,devicePixelRatio].join()'));
await sleep(3000);
shot('home');
assert.equal(await run('ThunderShell.isFull()'), false);
const small = await run('[innerWidth,innerHeight].join()');
await run("dispatchEvent(new KeyboardEvent('keydown',{code:'F11',bubbles:true}))");
await sleep(3000);
assert.equal(await run('innerWidth===screen.width&&innerHeight===screen.height'), true, 'fullscreen covers the screen');
shot('fullscreen');
await run('ThunderShell.toggleFull()');
await sleep(2000);
assert.equal(await run('[innerWidth,innerHeight].join()'), small, 'the window returns to its size');
console.log('fullscreen ok');

const second = spawn(dist + 'ThunderShift.exe', { env });
await Promise.race([new Promise(done => second.on('exit', done)), sleep(10000).then(() => { throw new Error('a second start opened a second game'); })]);
console.log('second start ok');

await run("localStorage.setItem('kept','yes')");
await close(app);
({ app, run } = await start());
assert.equal(await run("localStorage.getItem('kept')"), 'yes', 'the save survives a restart');
assert.ok(await run("Object.keys(localStorage).some(k=>k.startsWith('apextide'))"));
await close(app);
console.log('save ok');
