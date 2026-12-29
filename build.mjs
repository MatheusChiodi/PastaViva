// Gera dist/pastaviva.html: o editor inteiro em um arquivo só.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { join, extname } from 'node:path';
import opentype from 'opentype.js';
import wawoff2 from 'wawoff2';
import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';
const code = (await Promise.all((await readdir('src', { recursive: true })).filter((f) => f.endsWith('.js')).map((f) => readFile('src/' + f, 'utf8')))).join('');
const names = new Set([...code.matchAll(/'([a-z][a-z0-9-]*)'/g)].map((m) => m[1]));
// Letras do texto 3D, no formato que o three.js lê. Vão em um arquivo à parte, só com as fontes usadas no site.
async function letters(path) {
  const otf = opentype.parse(Uint8Array.from(await wawoff2.decompress(await readFile(`node_modules/@fontsource/${path}-normal.woff2`))).buffer), glyphs = {}, r = (v) => Math.round((v * 1000) / otf.unitsPerEm);
  for (const ch of [...Array.from({ length: 224 }, (_, i) => String.fromCharCode(i + 32)), ...'–—“”‘’•…€']) {
    const g = otf.charToGlyph(ch), c = ch.charCodeAt(0); if ((c > 126 && c < 161) || !g?.index) continue;
    const o = g.path.commands.map((k) => ({ M: () => `m ${r(k.x)} ${r(k.y)}`, L: () => `l ${r(k.x)} ${r(k.y)}`, Q: () => `q ${r(k.x)} ${r(k.y)} ${r(k.x1)} ${r(k.y1)}`, C: () => `b ${r(k.x)} ${r(k.y)} ${r(k.x1)} ${r(k.y1)} ${r(k.x2)} ${r(k.y2)}`, Z: () => '' })[k.type]()).filter(Boolean).join(' ');
    glyphs[ch] = { ha: r(g.advanceWidth), o };
  }
  return { glyphs, familyName: path, ascender: r(otf.ascender), descender: r(otf.descender), underlinePosition: -100, underlineThickness: 50, boundingBox: { xMin: 0, xMax: 1000, yMin: r(otf.descender), yMax: r(otf.ascender) }, resolution: 1000 };
}
const FONTS3D = { forte: 'archivo-black/files/archivo-black-latin-400', classica: 'playfair-display/files/playfair-display-latin-800', redonda: 'fredoka/files/fredoka-latin-600', maquina: 'space-mono/files/space-mono-latin-700' };
const letras = Object.fromEntries(await Promise.all(Object.entries(FONTS3D).map(async ([k, f]) => [k, await letters(f)])));
const icons = {};
for (const n of names) try { icons[n] = (await readFile(`node_modules/lucide-static/icons/${n}.svg`, 'utf8')).replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim(); } catch { /* não é ícone */ }
const plugin = { name: 'pastaviva', setup(b) {
  // No editor, three.js já foi carregado pelo motor 3D, então os controles usam o mesmo.
  if (b.initialOptions.entryPoints[0] === 'src/main.js') {
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'g' }));
    b.onLoad({ filter: /.*/, namespace: 'g' }, () => ({ contents: 'module.exports = window.THREE', loader: 'js' }));
  }
  // Leitor de modelos comprimidos com Draco: só no editor, que os converte ao importar.
  b.onResolve({ filter: /^virtual:draco$/ }, () => ({ path: 'draco', namespace: 'd' }));
  b.onLoad({ filter: /.*/, namespace: 'd' }, async () => { const at = 'node_modules/three/examples/jsm/libs/draco/gltf/draco_'; return { contents: JSON.stringify({ js: await readFile(at + 'wasm_wrapper.js', 'utf8'), wasm: (await readFile(at + 'decoder.wasm')).toString('base64') }), loader: 'json' }; });
  b.onResolve({ filter: /^virtual:icons$/ }, () => ({ path: 'icons', namespace: 'v' }));
  b.onLoad({ filter: /.*/, namespace: 'v' }, () => ({ contents: JSON.stringify(icons), loader: 'json' }));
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
const app = await run('src/main.js', { define: { 'import.meta.url': '"https://pastaviva.invalid/"' } });
const marca = await readFile('src/marca.svg', 'utf8').then((t) => t.trim());
const html = (await readFile('src/index.html', 'utf8')).replace(/\{\{(\w+)\}\}/g, (_, k) => ({ marca, icone: encodeURIComponent(marca), css: text(app, '.css'), motor: safe(motor), motor3d: safe(motor3d), letras: safe('window.PastaVivaLetras=' + JSON.stringify(letras)), app: text(app, '.js').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--') })[k]);
await mkdir('dist', { recursive: true }); await writeFile('dist/pastaviva.html', html);
// Recorte automático de fundo: fica fora do editor e só é baixado quando a pessoa usa.
await mkdir('dist/recorte', { recursive: true });
const ort = 'node_modules/onnxruntime-web/dist/';
for (const [a, b] of [[ort + 'ort.wasm.min.mjs', 'ort.mjs'], [ort + 'ort-wasm-simd-threaded.mjs'], [ort + 'ort-wasm-simd-threaded.wasm'], ['recursos/u2netp.onnx'], ['recursos/LEIAME.txt']]) await copyFile(a, 'dist/recorte/' + (b || a.split('/').pop()));
// Aplicativo instalável: ícones, manifesto e o que abre sem internet.
await mkdir('dist/icones', { recursive: true });
for (const f of await readdir('recursos/icones')) await copyFile('recursos/icones/' + f, 'dist/icones/' + f);
await copyFile('recursos/app.webmanifest', 'dist/app.webmanifest');
await writeFile('dist/sw.js', (await readFile('recursos/sw.js', 'utf8')).replace('{{versao}}', createHash('sha256').update(html).digest('hex').slice(0, 10)));
console.log(`dist/pastaviva.html ${(html.length / 1e6).toFixed(2)} MB, ${Object.keys(icons).length} ícones`);
