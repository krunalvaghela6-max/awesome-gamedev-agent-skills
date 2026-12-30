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
