// Gera dist/pastaviva.html: o editor inteiro em um arquivo só.
import { build } from 'esbuild';
import { join, extname } from 'node:path';
import opentype from 'opentype.js';
import wawoff2 from 'wawoff2';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
const code = (await Promise.all((await readdir('src', { recursive: true })).filter((f) => f.endsWith('.js')).map((f) => readFile('src/' + f, 'utf8')))).join('');
const names = new Set([...code.matchAll(/'([a-z][a-z0-9-]*)'/g)].map((m) => m[1]));
// Letras do texto 3D, no formato que o three.js lê.
const otf = opentype.parse(Uint8Array.from(await wawoff2.decompress(await readFile('node_modules/@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff2'))).buffer);
const glyphs = {};
for (let c = 32; c < 256; c++) {
  const ch = String.fromCharCode(c), g = otf.charToGlyph(ch); if (c > 126 && c < 161 || !g?.index) continue;
  const r = Math.round, o = g.path.commands.map((k) => ({ M: () => `m ${r(k.x)} ${r(k.y)}`, L: () => `l ${r(k.x)} ${r(k.y)}`, Q: () => `q ${r(k.x)} ${r(k.y)} ${r(k.x1)} ${r(k.y1)}`, C: () => `b ${r(k.x)} ${r(k.y)} ${r(k.x1)} ${r(k.y1)} ${r(k.x2)} ${r(k.y2)}`, Z: () => '' })[k.type]()).filter(Boolean).join(' ');
  glyphs[ch] = { ha: r(g.advanceWidth), o };
}
const letters = { glyphs, familyName: 'Archivo Black', ascender: otf.ascender, descender: otf.descender, underlinePosition: -100, underlineThickness: 50, boundingBox: { xMin: 0, xMax: otf.unitsPerEm, yMin: otf.descender, yMax: otf.ascender }, resolution: otf.unitsPerEm, original_font_information: {} };
const icons = {};
for (const n of names) try { icons[n] = (await readFile(`node_modules/lucide-static/icons/${n}.svg`, 'utf8')).replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim(); } catch { /* não é ícone */ }
const plugin = { name: 'pastaviva', setup(b) {
  b.onResolve({ filter: /^virtual:letras$/ }, () => ({ path: 'letras', namespace: 'v' }));
  // No editor, three.js já foi carregado pelo motor 3D, então os controles usam o mesmo.
  if (b.initialOptions.entryPoints[0] === 'src/main.js') {
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'g' }));
    b.onLoad({ filter: /.*/, namespace: 'g' }, () => ({ contents: 'module.exports = window.THREE', loader: 'js' }));
  }
  b.onResolve({ filter: /^virtual:icons$/ }, () => ({ path: 'icons', namespace: 'v' }));
  b.onLoad({ filter: /.*/, namespace: 'v' }, (a) => ({ contents: JSON.stringify(a.path === 'icons' ? icons : letters), loader: 'json' }));
  // Código que vai junto com o site publicado, já junto em um texto só.
  b.onResolve({ filter: /^site:/ }, (a) => ({ path: join(a.resolveDir, a.path.slice(5)), namespace: 'site' }));
  b.onLoad({ filter: /.*/, namespace: 'site' }, async (a) => ({ contents: safe(text(await run(a.path), extname(a.path))), loader: 'text' }));
  b.onResolve({ filter: /^archivo\.woff2$/ }, () => ({ path: process.cwd() + '/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2' }));
} };
const safe = (s) => { if (/<\/script|<!--/i.test(s)) throw new Error('script com texto que fecha a tag'); return s; };
const run = async (entry, extra = {}) => (await build({ entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'none', outdir: 'out', plugins: [plugin], loader: { '.woff2': 'dataurl' }, ...extra })).outputFiles;
const text = (files, ext) => files.find((f) => f.path.endsWith(ext)).text.trim();
const motor = text(await run('src/motor.js'), '.js');
const motor3d = '/* three.js, licença MIT, threejs.org */\n' + text(await run('src/motor3d.js'), '.js');
const app = await run('src/main.js');
const marca = await readFile('src/marca.svg', 'utf8').then((t) => t.trim());
const html = (await readFile('src/index.html', 'utf8')).replace(/\{\{(\w+)\}\}/g, (_, k) => ({ marca, icone: encodeURIComponent(marca), css: text(app, '.css'), motor: safe(motor), motor3d: safe(motor3d), app: text(app, '.js').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--') })[k]);
await mkdir('dist', { recursive: true }); await writeFile('dist/pastaviva.html', html);
console.log(`dist/pastaviva.html ${(html.length / 1e6).toFixed(2)} MB, ${Object.keys(icons).length} ícones`);
