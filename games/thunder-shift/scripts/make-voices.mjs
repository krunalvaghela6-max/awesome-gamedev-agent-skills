// Writes every voice file that is missing: node make-voices.mjs [id ...]
// Reads ../data/voice.json, speaks each line with Kokoro on this computer and saves ../audio/voice/<id>.mp3.
// To replace a line, put a better recording there under the same name; it is never overwritten unless its id is given.
// Needs `npm install` in this folder and ffmpeg. KOKORO_MODELS may name a folder that already holds the model.
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { KokoroTTS } from 'kokoro-js';
import { env } from '@huggingface/transformers';

const here = p => fileURLToPath(new URL(p, import.meta.url));
const { cast, lines } = JSON.parse(readFileSync(here('../data/voice.json'), 'utf8'));
const asked = process.argv.slice(2).filter(a => !a.includes('/'));
// "2/4" makes the second of four equal parts, so that several can run side by side.
const [part, parts] = (process.argv.find(a => /^\d+\/\d+$/.test(a)) || '1/1').split('/').map(Number);
const file = id => here(`../audio/voice/${id}.mp3`);
const list = lines.filter((l, i) => i % parts === part - 1 && (asked.length ? asked.includes(l.id) : !existsSync(file(l.id))));
mkdirSync(here('../audio/voice'), { recursive: true });
if (process.env.KOKORO_MODELS) { env.localModelPath = process.env.KOKORO_MODELS; env.allowRemoteModels = false; }

const LOWER = 2 ** (-4 / 12); // Static's disguise: four semitones down
// Cut the silence at both ends and bring every line to the same loudness.
function finish(x, rate) {
  const block = Math.round(rate * .01), level = [];
  for (let i = 0; i + block <= x.length; i += block) { let s = 0; for (let j = 0; j < block; j++) s += x[i + j] ** 2; level.push(Math.sqrt(s / block)); }
  const top = Math.max(...level), loud = level.map(v => v > top * .012);
  const a = Math.max(0, (loud.indexOf(true) - 5) * block), b = Math.min(x.length, (loud.lastIndexOf(true) + 12) * block), y = x.slice(a, b);
  const voiced = level.filter(v => v > top * .12), rms = Math.sqrt(voiced.reduce((s, v) => s + v * v, 0) / voiced.length);
  let peak = 0; for (const v of y) peak = Math.max(peak, Math.abs(v));
  const gain = Math.min(.13 / rms, .92 / peak), fade = Math.round(rate * .012);
  return y.map((v, i) => v * gain * Math.min(1, i / fade, (y.length - 1 - i) / fade));
}

if (list.length) {
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  for (const l of list) {
    const c = cast[l.speaker], disguised = l.effect === 'static', speed = (l.speed || c.speed) / (disguised ? LOWER : 1);
    const { audio, sampling_rate: rate } = await tts.generate(l.say || l.text, { voice: l.voice || c.voice, speed });
    const pcm = finish(audio, rate);
    const filter = disguised ? ['-af', `asetrate=${Math.round(rate * LOWER)},aresample=${rate}:filter_size=64`] : [];
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', rate, '-ac', 1, '-i', 'pipe:0', ...filter, '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', file(l.id)].map(String), { input: Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength) });
    if (r.status) throw new Error(l.id + ': ' + r.stderr);
    console.log(l.id, (pcm.length / rate / (disguised ? LOWER : 1)).toFixed(2) + ' s');
  }
}
const missing = lines.filter(l => !existsSync(file(l.id)));
console.log(missing.length ? `${missing.length} still missing` : `all ${lines.length} voice files exist`);
