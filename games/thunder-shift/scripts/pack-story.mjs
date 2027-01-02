// Packs ../data and ../audio/voice into ../index.html, so that the game stays one file: node pack-story.mjs
// Run it after changing a mission, a line, a place or a voice file. With --check it only says whether the page is up to date.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = p => fileURLToPath(new URL(p, import.meta.url));
const json = p => JSON.parse(readFileSync(here('../data/' + p), 'utf8'));

// Length of an mp3 file, frame by frame. Works for any bit rate.
export function seconds(b) {
  let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0, t = 0;
  while (i + 4 < b.length) {
    if (b[i] !== 255 || (b[i + 1] & 224) !== 224) { i++; continue; }
    const v = b[i + 1] >> 3 & 3, r = b[i + 2] >> 4, s = b[i + 2] >> 2 & 3, one = v === 3;
    const rate = [44100, 48000, 32000][s] / (one ? 1 : v === 2 ? 2 : 4);
    const kbit = (one ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[r];
    if (!kbit || !rate) { i++; continue; }
    t += (one ? 1152 : 576) / rate; i += Math.floor((one ? 144000 : 72000) * kbit / rate) + (b[i + 2] >> 1 & 1);
  }
  return t;
}

export function build() {
  const { cast, lines } = json('voice.json'), { places, districts, chapters, credits, drivers, police, bay, runs, unlocks, people } = json('world.json'), voices = {}, missing = [];
  const missions = readdirSync(here('../data/missions')).filter(f => f.endsWith('.json')).sort().map(f => json('missions/' + f));
  const spoken = lines.map(({ id, speaker, text, effect }) => {
    const f = here(`../audio/voice/${id}.mp3`);
    if (!existsSync(f)) { missing.push(id); return { id, speaker, text, effect, seconds: 1 + text.length * .06 }; }
    const b = readFileSync(f); voices[id] = b.toString('base64');
    return { id, speaker, text, effect, seconds: +seconds(b).toFixed(2) };
  });
  const names = Object.fromEntries(Object.entries(cast).map(([k, v]) => [k, v.name]));
  const safe = o => JSON.stringify(o).replace(/<\//g, '<\\/');
  return { missing, story: safe({ places, districts, chapters, credits, drivers, police, bay, runs, unlocks, people, cast: names, missions, lines: spoken }), voices: safe(voices) };
}

export const page = here('../index.html');
export function inserted(html, { story, voices }) {
  for (const [id, text] of [['story', story], ['voices', voices]]) {
    const open = `<script type="application/json" id="${id}">`, a = html.indexOf(open), b = html.indexOf('</script>', a);
    if (a < 0) throw new Error(`the page has no place for "${id}"`);
    html = html.slice(0, a + open.length) + text + html.slice(b);
  }
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const made = build(), old = readFileSync(page, 'utf8'), now = inserted(old, made);
  if (made.missing.length) { console.error('voice files missing: ' + made.missing.join(', ')); process.exit(1); }
  if (process.argv.includes('--check')) { console.log(old === now ? 'the page is up to date' : 'the page is out of date: run node pack-story.mjs'); process.exit(old === now ? 0 : 1); }
  writeFileSync(page, now); console.log(`packed ${(made.story.length / 1e3).toFixed(0)} kB of story and ${(made.voices.length / 1e6).toFixed(2)} MB of voices; page ${(Buffer.byteLength(now) / 1e6).toFixed(2)} MB`);
}
