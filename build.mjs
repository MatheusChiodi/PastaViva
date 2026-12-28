// Gera dist/pastaviva.html: o editor inteiro em um arquivo só.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
const code = (await Promise.all((await readdir('src', { recursive: true })).filter((f) => f.endsWith('.js')).map((f) => readFile('src/' + f, 'utf8')))).join('\n');
const names = new Set([...code.matchAll(/'([a-z][a-z0-9-]*)'/g)].map((m) => m[1]));
const icons = {};
for (const n of names) try { icons[n] = (await readFile(`node_modules/lucide-static/icons/${n}.svg`, 'utf8')).replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim(); } catch { /* não é ícone */ }
const plugin = { name: 'pastaviva', setup(b) {
  b.onResolve({ filter: /^virtual:icons$/ }, () => ({ path: 'icons', namespace: 'v' }));
  b.onLoad({ filter: /.*/, namespace: 'v' }, () => ({ contents: JSON.stringify(icons), loader: 'json' }));
  b.onResolve({ filter: /^archivo\.woff2$/ }, () => ({ path: process.cwd() + '/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2' }));
} };
const run = async (entry, extra = {}) => (await build({ entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'none', outdir: 'out', plugins: [plugin], loader: { '.woff2': 'dataurl' }, ...extra })).outputFiles;
const text = (files, ext) => files.find((f) => f.path.endsWith(ext)).text.trim();
const motor = text(await run('src/motor.js'), '.js');
const motor3d = '/* three.js, licença MIT, threejs.org */\n' + text(await run('src/motor3d.js'), '.js');
const app = await run('src/main.js');
const safe = (s) => { if (/<\/script|<!--/i.test(s)) throw new Error('script com texto que fecha a tag'); return s; };
const html = (await readFile('src/index.html', 'utf8')).replace(/\{\{(\w+)\}\}/g, (_, k) => ({ css: text(app, '.css'), motor: safe(motor), motor3d: safe(motor3d), app: text(app, '.js').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--') })[k]);
await mkdir('dist', { recursive: true }); await writeFile('dist/pastaviva.html', html);
console.log(`dist/pastaviva.html ${(html.length / 1e6).toFixed(2)} MB, ${Object.keys(icons).length} ícones`);
