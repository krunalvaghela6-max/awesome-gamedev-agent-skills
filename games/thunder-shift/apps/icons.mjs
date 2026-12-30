// Draws the app icons from the page's own icon: node icons.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = new URL('.', import.meta.url).pathname;
const page = readFileSync(here + '../index.html', 'utf8');
const svg = decodeURIComponent(page.match(/rel="icon" href="data:image\/svg\+xml,([^"]+)"/)[1]);
const bolt = svg.replace(/<rect[^>]*>/, '');
const browser = await chromium.launch();
async function draw(file, size, picture, share) {
  mkdirSync(file.replace(/[^/]+$/, ''), { recursive: true });
  const tab = await browser.newPage({ viewport: { width: size, height: size } });
  await tab.setContent(`<style>body{margin:0;display:grid;place-items:center;height:100vh}svg{width:${share}%;height:${share}%}</style>${picture}`);
  await tab.screenshot({ path: file, omitBackground: true });
  await tab.close();
}
for (const [name, scale] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  await draw(`${here}android/res/mipmap-${name}/icon.png`, 48 * scale, svg, 100);
  await draw(`${here}android/res/mipmap-${name}/icon_front.png`, 108 * scale, bolt, 52);
}
await draw(`${here}windows/winres/icon.png`, 256, svg, 100);
await browser.close();
