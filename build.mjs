// Gera duas versões do editor: dist/index.html, em partes que o navegador guarda e baixa conforme o uso (é a que vai ao ar),
// e dist/pastaviva.html, inteira em um arquivo só, para baixar e abrir do computador.
import { build } from 'esbuild';
import { join, extname } from 'node:path';
import opentype from 'opentype.js';
import wawoff2 from 'wawoff2';
import { readFile, writeFile, mkdir, readdir, copyFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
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
const define = { 'import.meta.url': '"https://pastaviva.invalid/"' }, codigoLetras = safe('window.PastaVivaLetras=' + JSON.stringify(letras)); safe(motor); safe(motor3d);
const marca = await readFile('src/marca.svg', 'utf8').then((t) => t.trim()), casca = await readFile('src/index.html', 'utf8');
const pagina = (partes) => casca.replace(/\{\{(\w+)\}\}/g, (_, k) => ({ marca, icone: encodeURIComponent(marca), motor, ...partes })[k]);
await rm('dist/a', { recursive: true, force: true }); await mkdir('dist/a', { recursive: true });

// Em um arquivo só. As partes grandes ficam como texto e só viram código quando são usadas.
const app = await run('src/main.js', { define });
const html = pagina({ estilo: `<style>${text(app, '.css')}</style>`, codigo: `<script type="text/plain" id="rt-letras">${codigoLetras}</script>\n<script type="text/plain" id="rt-motor3d">${motor3d}</script>\n<script>${text(app, '.js').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script>` });
await writeFile('dist/pastaviva.html', html);

// Em partes. O nome de cada arquivo muda com o conteúdo, então o navegador pode guardá-lo para sempre.
const web = await build({ entryPoints: ['src/main.js'], bundle: true, splitting: true, minify: true, metafile: true, format: 'esm', target: 'es2022', charset: 'utf8', legalComments: 'none', outdir: 'dist/a', entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]', assetNames: '[name]-[hash]', plugins: [plugin], loader: { '.woff2': 'file' }, define });
const solto = async (nome, t) => { const f = `a/${nome}-${createHash('sha256').update(t).digest('hex').slice(0, 8)}.js`; await writeFile('dist/' + f, t); return '/' + f; };
const url3d = await solto('motor-3d', motor3d), urlLetras = await solto('letras-3d', codigoLetras);
const saidas = web.metafile.outputs, [entrada, dados] = Object.entries(saidas).find(([, o]) => o.entryPoint === 'src/main.js'), end = (f) => '/' + f.replace(/^dist\//, '');
const junto = new Set(); (function anda(f) { for (const i of saidas[f].imports) if (i.kind === 'import-statement' && !junto.has(i.path)) { junto.add(i.path); anda(i.path); } })(entrada);
const fonte = Object.keys(saidas).find((f) => f.endsWith('.woff2'));
const depois = [url3d, urlLetras, ...Object.keys(saidas).filter((f) => f.endsWith('.js') && f !== entrada && !junto.has(f)).map(end)];
const aberta = pagina({
  estilo: `<link rel="preload" as="font" type="font/woff2" href="${end(fonte)}" crossorigin>\n${[...junto].map((f) => `<link rel="modulepreload" href="${end(f)}">\n`).join('')}<script type="module" src="${end(entrada)}"></script>\n<link rel="stylesheet" href="${end(dados.cssBundle)}">`,
  codigo: `<script type="text/plain" id="rt-letras" data-src="${urlLetras}"></script>\n<script type="text/plain" id="rt-motor3d" data-src="${url3d}"></script>\n<script>window.__pedacos = ${JSON.stringify(depois.map((f) => f.slice(3)))}</script>`,
});
await writeFile('dist/index.html', aberta);
// Recorte automático de fundo: fica fora do editor e só é baixado quando a pessoa usa.
await mkdir('dist/recorte', { recursive: true });
const ort = 'node_modules/onnxruntime-web/dist/';
for (const [a, b] of [[ort + 'ort.wasm.min.mjs', 'ort.mjs'], [ort + 'ort-wasm-simd-threaded.mjs'], [ort + 'ort-wasm-simd-threaded.wasm'], ['recursos/u2netp.onnx'], ['recursos/LEIAME.txt']]) await copyFile(a, 'dist/recorte/' + (b || a.split('/').pop()));
// Aplicativo instalável: ícones, manifesto e o que abre sem internet.
await mkdir('dist/icones', { recursive: true });
for (const f of await readdir('recursos/icones')) await copyFile('recursos/icones/' + f, 'dist/icones/' + f);
await copyFile('recursos/app.webmanifest', 'dist/app.webmanifest');
await writeFile('dist/sw.js', (await readFile('recursos/sw.js', 'utf8')).replace('{{versao}}', createHash('sha256').update(aberta).digest('hex').slice(0, 10)));
const kb = (l) => (l.reduce((a, f) => a + saidas[f].bytes, 0) / 1e3).toFixed(0);
console.log(`dist/index.html abre com ${kb([entrada, ...junto])} KB de código e ${kb([dados.cssBundle])} KB de estilo; dist/pastaviva.html ${(html.length / 1e6).toFixed(2)} MB, ${Object.keys(icons).length} ícones`);
