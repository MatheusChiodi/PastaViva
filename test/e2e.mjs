// Testa o editor em um Chromium real, com uma pasta de verdade do navegador (OPFS) no lugar da escolhida pelo usuário.
import { chromium } from 'playwright-core';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createServer } from 'node:http';
import { readFile, mkdir, readdir } from 'node:fs/promises';
const shots = process.env.SHOTS || 'out'; await mkdir(shots, { recursive: true });
// A versão em partes, igual à que vai ao ar. ARQUIVO=1 testa a de um arquivo só.
const inicio = process.env.ARQUIVO ? '/pastaviva.html' : '/index.html', TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript', css: 'text/css', woff2: 'font/woff2', wasm: 'application/wasm', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png' };
const server = createServer(async (q, r) => {
  const c = decodeURIComponent(q.url.split('?')[0]), f = c === '/' || !/\.\w+$/.test(c) ? inicio : c;
  try { const b = await readFile(new URL('../dist' + f, import.meta.url)); r.setHeader('content-type', TIPOS[f.split('.').at(-1)] || 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }).catch(() => chromium.launch({ executablePath: '/usr/bin/google-chrome' }));
let failed = 0; const only = process.env.ONLY, tests = [], heavy = [], log = new AsyncLocalStorage();
const say = (...a) => log.getStore().push(a.join(' '));
const ok = (n, c, x = '') => { if (!c) failed++; say(c ? 'ok  ' : 'FALHOU', n, c ? '' : x); };
/** Registra um teste. Cada um recebe uma página nova e falha se houver erro no console. Use { pesado: true } quando houver cena 3D grande: esses rodam um por vez. */
const test = (name, fn, { pesado } = {}) => { if (!only || name.includes(only)) (pesado ? heavy : tests).push([name, fn]); };
async function run([name, fn]) {
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } }), errs = []; page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load|Blocked script execution|Content Security Policy/.test(m.text())) errs.push(m.text()); });
  say('#', name); if (name !== 'abertura') await page.addInitScript(() => { window.__semAbertura = true; });
  try { await page.goto(url); await fn(page); } catch (e) { ok(name, false, e.message.slice(0, 600)); await page.screenshot({ path: `${shots}/erro-${name}.png` }).catch(() => {}); }
  ok('sem erros no console', !errs.length, errs.join(' | ').slice(0, 800)); await page.close();
}
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const site = { 'index.html': '<!DOCTYPE html><html><head><title>Loja</title><link rel="stylesheet" href="css/site.css"></head><body><header id="topo"><h1 class="t" style="color: red">Olá <b>mundo</b></h1></header><img src="img/a.png" alt="ponto"><p>Um texto</p><a href="sub/dois.html">dois</a><script src="app.js"></script></body></html>', 'css/site.css': '#topo h1{font-size:50px;background:url(../img/a.png)}', 'app.js': 'document.body.insertAdjacentHTML("beforeend","<i id=js>rodou</i>");fetch("dados.json").then(r=>r.json()).then(d=>{document.getElementById("js").textContent=d.v})', 'dados.json': '{"v":"dados"}', 'sub/dois.html': '<h1>Dois</h1><a href="../index.html">volta</a>' };
async function openSite(page, files = site) {
  await page.evaluate(async ([files, PNG]) => {
    const root = await navigator.storage.getDirectory(); for await (const k of root.keys()) await root.removeEntry(k, { recursive: true });
    const dir = await root.getDirectoryHandle('loja', { create: true });
    window.disk = { dir, async h(p, c) { const a = p.split('/'); let d = dir; for (const x of a.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: c }); return d.getFileHandle(a.at(-1), { create: c }); }, async write(p, t) { const w = await (await this.h(p, true)).createWritable(); await w.write(t); await w.close(); }, async read(p) { try { return await (await (await this.h(p)).getFile()).text(); } catch { return null; } } };
    for (const [p, t] of Object.entries(files)) await disk.write(p, t);
    if (files['css/site.css']) await disk.write('img/a.png', Uint8Array.from(atob(PNG), (c) => c.charCodeAt(0)));
    window.showDirectoryPicker = async () => dir;
  }, [files, PNG]);
  await page.click('#open'); const volta = page.locator('dialog button', { hasText: 'Descartar' }); await page.locator('.ready #bar select').first().or(volta).first().waitFor(); if (await volta.count()) await volta.click(); await page.waitForSelector('.ready #bar select'); await page.waitForTimeout(400);
}
const block = (p, n) => p.locator(`.blocks button:has(span:text-is("${n}"))`);
const parte = process.env.PARTE?.split('/').map(Number);
const F = (p) => p.frameLocator('#frame'), V = (p) => p.frameLocator('#view');
const css = (loc, prop) => loc.evaluate((e, k) => getComputedStyle(e).getPropertyValue(k), prop);
const row = (p, label, sec) => p.locator('#right details', { has: p.locator('summary', { hasText: new RegExp(`^${sec}$`) }) }).locator('.srow', { has: p.locator(`span:text-is("${label}")`) });
const setRow = async (p, sec, label, v) => { const i = row(p, label, sec).locator('input[type=text]'); await i.fill(v); await i.press('Tab'); await p.waitForTimeout(80); };
const read = (p, f) => p.evaluate((f) => disk.read(f), f);


const kit = { F, V, css, row, setRow, read, block, openSite, ok, test, site, PNG, shots, url, browser, createServer, readFile, mkdir };
for (const f of (await readdir(new URL('casos/', import.meta.url))).sort()) (await import(`./casos/${f}`)).default(kit);
if (parte) for (const l of [tests, heavy]) l.splice(0, l.length, ...l.filter((_, i) => i % parte[1] === parte[0] - 1));
const drain = async (list) => { while (list.length) { const t = list.shift(), lines = []; await log.run(lines, () => run(t)); console.log(lines.join('\n')); } };
await Promise.all([drain(tests), drain(tests), drain(tests)]);
await drain(heavy);
await browser.close(); server.close(); console.log(failed ? `${failed} falha(s)` : 'Tudo certo'); process.exit(failed ? 1 : 0);
