// Lowers the game's JavaScript and CSS so the WebView shipped with Android 10 can run it.
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const [src, out, modules] = process.argv.slice(2);
const {transformSync} = createRequire(modules + '/')('esbuild');
let html = readFileSync(src, 'utf8');
const lower = (code, loader) => transformSync(code, {loader, target: 'chrome74', charset: 'utf8', legalComments: 'none', minifyWhitespace: true, minifySyntax: true}).code.replace(/<\/script/gi, '<\\/script');
html = html.replace(/(<style>)([\s\S]*?)(<\/style>)/g, (_, a, css, b) => a + lower(css.replace(/100dvh/g, '100vh'), 'css') + b);
// The ad bridge has to exist before the game script runs.
html = html.replace('<script>', () => '<script>' + readFileSync(new URL('portal.js', import.meta.url), 'utf8') + '</script>\n<script>');
let scripts = 0;
html = html.replace(/(<script>)([\s\S]*?)(<\/script>)/g, (_, a, js, b) => { scripts++; return a + lower(js, 'js') + b; });
if (!scripts) throw Error('No script found in ' + src);
const polyfill = "<script>if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{configurable:true,writable:true,value:function(i){i=Math.trunc(i)||0;return this[i<0?i+this.length:i]}})</script>";
html = html.replace('<head>', '<head>' + polyfill);
writeFileSync(out, html);
