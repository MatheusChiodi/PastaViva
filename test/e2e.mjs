// Testa o editor em um Chromium real, com uma pasta de verdade do navegador (OPFS) no lugar da escolhida pelo usuário.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
const shots = process.env.SHOTS || 'out'; await mkdir(shots, { recursive: true });
const app = await readFile('dist/pastaviva.html');
const server = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(app); }).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }).catch(() => chromium.launch({ executablePath: '/usr/bin/google-chrome' }));
let failed = 0; const ok = (n, c, x = '') => { if (!c) failed++; console.log(c ? 'ok  ' : 'FALHOU', n, c ? '' : x); };
const only = process.env.ONLY;
async function test(name, fn) {
  if (only && !name.includes(only)) return;
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } }); const errs = []; page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load|Blocked script execution|Content Security Policy/.test(m.text())) errs.push(m.text()); });
  console.log('#', name);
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
  await page.click('#open'); await page.waitForSelector('.ready #bar select'); await page.waitForTimeout(400);
}
const block = (p, n) => p.locator(`.blocks button:has(span:text-is("${n}"))`);
const F = (p) => p.frameLocator('#frame'), V = (p) => p.frameLocator('#view');
const css = (loc, prop) => loc.evaluate((e, k) => getComputedStyle(e).getPropertyValue(k), prop);
const row = (p, label, sec) => p.locator('#right details', { has: p.locator('summary', { hasText: new RegExp(`^${sec}$`) }) }).locator('.srow', { has: p.locator(`span:text-is("${label}")`) });
const setRow = async (p, sec, label, v) => { const i = row(p, label, sec).locator('input[type=text]'); await i.fill(v); await i.press('Tab'); await p.waitForTimeout(80); };
const read = (p, f) => p.evaluate((f) => disk.read(f), f);

await test('pasta', async (p) => {
  await openSite(p); const h1 = F(p).locator('h1');
  ok('usa o CSS da pasta', (await css(h1, 'font-size')) === '50px');
  ok('imagem da pasta aparece', await F(p).locator('img').evaluate((i) => i.naturalWidth === 1));
  ok('scripts não rodam na edição', (await F(p).locator('#js').count()) === 0);
  await h1.click({ position: { x: 5, y: 5 } }); ok('selecionou', (await p.locator('#tools').innerText()).includes('Título 1'));
  await setRow(p, 'Texto', 'Tamanho', '72'); ok('PC 72px vence #id', (await css(h1, 'font-size')) === '72px');
  await p.click('.devices .celular'); await setRow(p, 'Texto', 'Tamanho', '30'); ok('celular 30px', (await css(h1, 'font-size')) === '30px');
  await p.click('.devices .tablet'); ok('tablet herda 72px', (await css(h1, 'font-size')) === '72px');
  await setRow(p, 'Texto', 'Cor', 'rgb(0, 128, 0)'); ok('cor no tablet vence style inline', (await css(h1, 'color')) === 'rgb(0, 128, 0)');
  await p.click('.devices .pc'); ok('PC segue vermelho', (await css(h1, 'color')) === 'rgb(255, 0, 0)');
  await h1.dblclick({ position: { x: 5, y: 5 } }); await p.keyboard.press('Control+a'); await p.keyboard.type('Bom dia'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok('texto editado', (await h1.innerText()) === 'Bom dia');
  await F(p).locator('p').click(); await p.locator('#tools [title=Remover]').click(); await p.waitForTimeout(150); ok('removeu', (await F(p).locator('p').count()) === 0);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(400); ok('desfez', (await F(p).locator('p').count()) === 1);
  await F(p).locator('p').click(); await p.locator('#tools [title=Duplicar]').click(); await p.waitForTimeout(150); ok('duplicou', (await F(p).locator('p').count()) === 2);
  await p.keyboard.press('Control+s'); await p.waitForTimeout(600);
  const html = await read(p, 'index.html'), st = await read(p, 'pastaviva/estilos.css');
  ok('gravou o HTML', html.includes('Bom dia') && html.includes('pastaviva/estilos.css') && html.includes('src="img/a.png"') && !/data-eid|blob:|contenteditable/.test(html), html);
  ok('gravou os estilos', /max-width: 640px[\s\S]*font-size: 30px/.test(st), st);
  ok('guardou o original', (await read(p, 'pastaviva/originais/index.html')) === site['index.html']);
  ok('sem motor quando não usa', (await read(p, 'pastaviva/motor.js')) === null);
  await p.click('text=Visualizar'); await V(p).locator('#js').waitFor(); await p.waitForTimeout(300); ok('script e fetch rodam na visualização', (await V(p).locator('#js').innerText()) === 'dados');
  await V(p).locator('a').click(); await V(p).locator('text=Dois').waitFor(); ok('links navegam entre páginas', true);
  await p.click('text=Voltar a editar'); ok('abriu a outra página', (await p.locator('#bar select').inputValue()) === 'sub/dois.html');
  await p.evaluate(() => disk.write('sub/dois.html', '<h1>De fora</h1>')); await F(p).locator('text=De fora').waitFor({ timeout: 7000 }); ok('percebe mudança externa', true);
  await F(p).locator('h1').click(); await setRow(p, 'Texto', 'Tamanho', '20'); await p.keyboard.press('Control+s'); await p.waitForTimeout(500);
  ok('caminho relativo em subpasta', (await read(p, 'sub/dois.html')).includes('../pastaviva/estilos.css'));
  await p.reload(); ok('lembra a última pasta', await p.locator('#last').isVisible().catch(() => false) || (await p.waitForSelector('#last:not([hidden])', { timeout: 2000 }), true));
});

await test('animacao', async (p) => {
  await openSite(p, {}); ok('pasta vazia ganha index.html', (await p.locator('#bar select').inputValue()) === 'index.html');
  for (const b of ['Título', 'Forma 3D', 'Cena presa']) { await block(p, b).click(); await p.waitForTimeout(500); }
  ok('cena 3D na edição', (await F(p).locator('canvas').count()) === 1);
  await F(p).locator('h2').first().click(); await p.click('#right >> text=Animação'); await p.click('text=Ao aparecer na tela'); await p.waitForTimeout(200);
  await p.locator('.motion .field', { hasText: 'Movimento' }).locator('select').selectOption('esquerda'); await p.waitForTimeout(200);
  await p.keyboard.press('Control+s'); await p.waitForTimeout(700);
  const html = await read(p, 'index.html');
  ok('gravou animação e motores', html.includes('data-motion') && html.includes('pastaviva/motor.js') && html.includes('pastaviva/motor-3d.js') && (await read(p, 'pastaviva/motor-3d.js')).length > 3e5);
  // O site salvo, servido como site de verdade.
  const files = { '/': html, '/pastaviva/estilos.css': await read(p, 'pastaviva/estilos.css'), '/pastaviva/motor.js': await read(p, 'pastaviva/motor.js'), '/pastaviva/motor-3d.js': await read(p, 'pastaviva/motor-3d.js') };
  const s = createServer((q, r) => { r.setHeader('content-type', q.url.endsWith('.css') ? 'text/css' : q.url.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(files[q.url] || ''); }).listen(0);
  const w = await browser.newPage({ viewport: { width: 1200, height: 800 } }); const errs = []; w.on('pageerror', (e) => errs.push(e.message));
  await w.goto(`http://localhost:${s.address().port}/`); await w.waitForTimeout(1800);
  ok('site salvo tem 3D', (await w.locator('canvas').count()) === 1); ok('entrada terminou visível', (await css(w.locator('h2').first(), 'opacity')) === '1');
  const pin = await w.locator('.pastaviva-pin').evaluate((e) => ({ top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight }));
  ok('cena presa ocupa 350% da tela', pin.h === 2800, JSON.stringify(pin));
  const op = async (k) => { await w.evaluate((y) => scrollTo(0, y), pin.top + 2000 * k); await w.waitForTimeout(900); return Promise.all([0, 1, 2].map((i) => w.locator('.pastaviva-pin section > div').nth(i).evaluate((e) => +(+getComputedStyle(e).opacity).toFixed(1)))); };
  ok('texto 1, 2 e 3 trocam com a rolagem', JSON.stringify([await op(0.05), await op(0.5), await op(0.98)]) === '[[1,0,0],[0,1,0],[0,0,1]]', JSON.stringify([await op(0.05), await op(0.5), await op(0.98)]));
  ok('seção fica parada', Math.abs(await w.locator('[data-pin]').evaluate((e) => e.getBoundingClientRect().top)) < 1);
  ok('site salvo sem erros', !errs.length, errs.join()); await w.close(); s.close();
});

await test('mover', async (p) => {
  await openSite(p, { 'index.html': '<!DOCTYPE html><html><head></head><body onclick="top.HACK=1"><img src="x" onerror="top.HACK=1" hidden><h1>A</h1><p>B</p><div><span>C</span></div></body></html>' });
  const order = () => F(p).locator('body').evaluate((b) => [...b.children].map((c) => c.localName).join());
  await F(p).locator('p').click(); await p.keyboard.press('Alt+ArrowUp'); await p.waitForTimeout(200); ok('mover com teclado', (await order()) === 'img,p,h1,div', await order());
  await block(p, 'Botão').dragTo(p.locator('#frame'), { targetPosition: { x: 300, y: 5 } }); await p.waitForTimeout(400); ok('arrastar bloco', (await F(p).locator('a').count()) === 1, await order());
  await p.click('#left >> text=Camadas'); await p.locator('.layer', { hasText: 'Título 1' }).dragTo(p.locator('.layer', { hasText: 'Página' })); await p.waitForTimeout(300); ok('arrastar camada', (await order()).endsWith('h1'), await order());
  await F(p).locator('h1').click(); await p.locator('#right .vis .check', { hasText: 'Celular' }).click(); await p.waitForTimeout(150);
  ok('código da página não executa na edição', !(await p.evaluate(() => window.HACK)));
  ok('visível no PC', (await css(F(p).locator('h1'), 'display')) === 'block'); await p.click('.devices .celular'); await p.waitForTimeout(100); ok('escondido no celular', (await css(F(p).locator('h1'), 'display')) === 'none');
  await p.click('.devices .pc'); await p.locator('#right .vis .check', { hasText: 'PC' }).click(); await p.waitForTimeout(150); ok('escondido no PC', (await css(F(p).locator('h1'), 'display')) === 'none');
  await p.click('.devices .tablet'); ok('ainda visível no tablet', (await css(F(p).locator('h1'), 'display')) !== 'none', await css(F(p).locator('h1'), 'display'));
});

await test('blocos', async (p) => {
  await openSite(p, {}); await p.setViewportSize({ width: 1100, height: 640 });
  const names = await p.locator('.blocks button > span:last-child').allInnerTexts(); const skip = ['Imagem', 'Vídeo', 'Modelo .glb'], three = ['Forma 3D', 'Líquido', 'Planeta', 'Partículas', 'Ondas', '3D no scroll', 'Código three.js'];
  for (const n of names.filter((x) => !skip.includes(x) && !three.includes(x))) { const b = await F(p).locator('body *').count(); await block(p, n).click(); await p.waitForTimeout(120); ok('bloco ' + n, (await F(p).locator('body *').count()) > b); }
  const up = async (n, name, type, data) => { const c = p.waitForEvent('filechooser'); await block(p, n).click(); await (await c).setFiles({ name, mimeType: type, buffer: Buffer.from(data, 'base64') }); await p.waitForTimeout(400); };
  await up('Imagem', 'Minha Foto É.png', 'image/png', PNG); ok('imagem enviada aparece', await F(p).locator('img[alt=""]').last().evaluate((i) => i.naturalWidth === 1));
  await p.keyboard.press('Control+s'); await p.waitForTimeout(500); ok('imagem gravada na pasta', (await read(p, 'imagens/minha-foto-e.png'))?.length > 20 && (await read(p, 'index.html')).includes('src="imagens/minha-foto-e.png"'));
});
await test('cenas', async (p) => {
  await openSite(p, {}); await p.setViewportSize({ width: 900, height: 480 });
  const pixels = (fr) => fr.locator('canvas').last().evaluate(async (c) => { c.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 900)); return [c.width, c.height, !!c.getContext('webgl2') && !c.getContext('webgl2').isContextLost()]; });
  for (const n of ['Forma 3D', 'Líquido', 'Planeta', 'Partículas', 'Ondas', 'Código three.js']) {
    await block(p, n).click(); await p.waitForTimeout(300); const r = await pixels(F(p)); ok('cena ' + n, r[2] && r[0] > 100, JSON.stringify(r)); await p.locator('#stage').screenshot({ path: `${shots}/cena-${n.replace(/\W/g, '')}.png`, timeout: 25000 });
    if (n !== 'Código three.js') { await p.locator('#tools [title=Remover]').click(); await p.waitForTimeout(120); }
  }
  await p.click('text=Visualizar'); await p.waitForTimeout(2000); await p.locator('#stage').screenshot({ path: `${shots}/cena-codigo-ver.png`, timeout: 25000 });
});
await test('arquivo-local', async (p) => {
  await p.goto(new URL('../dist/pastaviva.html', import.meta.url).href); ok('Chrome permite abrir pasta a partir do arquivo', await p.evaluate(() => 'showDirectoryPicker' in window && isSecureContext));
  await p.setViewportSize({ width: 900, height: 480 }); await p.click('#example'); await p.waitForSelector('.ready #bar select'); await p.waitForTimeout(800);
  await F(p).locator('h1').click(); await p.click('#right >> text=Estilo'); await setRow(p, 'Texto', 'Tamanho', '60'); ok('edição funciona', (await css(F(p).locator('h1'), 'font-size')) === '60px');
  await block(p, 'Imagem').waitFor(); const c = p.waitForEvent('filechooser'); await block(p, 'Imagem').click(); await (await c).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') }); await p.waitForTimeout(500);
  ok('imagem aparece', await F(p).locator('img').evaluate((i) => i.naturalWidth === 1));
  await p.click('text=Visualizar'); await p.waitForTimeout(1500); ok('imagem na visualização', await V(p).locator('img').evaluate((i) => i.naturalWidth === 1)); ok('motor na visualização', (await V(p).locator('.pastaviva-pin').count()) === 2);
  await p.keyboard.press('Escape');
});

await test('embutido', async (p) => {
  const outer = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(`<iframe src="${url}" style="width:1300px;height:800px"></iframe>`); }).listen(0);
  await p.goto(`http://127.0.0.1:${outer.address().port}/`); const f = p.frameLocator('iframe').first();
  ok('explica o que fazer', (await f.locator('#support').innerText()).includes('Chrome ou no Edge')); await p.screenshot({ path: `${shots}/embutido.png` });
  const dir = `/tmp/pastaviva-site-${process.pid}`; await mkdir(dir + '/css', { recursive: true }); const { writeFile } = await import('node:fs/promises');
  await writeFile(dir + '/index.html', site['index.html']); await writeFile(dir + '/css/site.css', site['css/site.css']);
  const c = p.waitForEvent('filechooser'); await f.locator('#open').click(); await (await c).setFiles(dir);
  await f.frameLocator('#frame').locator('h1').waitFor(); ok('abre a cópia da pasta', (await css(f.frameLocator('#frame').locator('h1'), 'font-size')) === '50px'); outer.close();
});
await test('exemplo', async (p) => {
  await p.screenshot({ path: `${shots}/inicio.png` });
  await p.click('#example'); await p.waitForSelector('.ready #bar select'); await p.waitForTimeout(2500); await p.screenshot({ path: `${shots}/exemplo-pc.png` });
  await F(p).locator('h1').click(); await p.click('#right >> text=Animação'); await p.waitForTimeout(300); await p.screenshot({ path: `${shots}/exemplo-animacao.png` });
  await p.click('.devices .celular'); await p.click('#right >> text=Estilo'); await p.waitForTimeout(900); await p.screenshot({ path: `${shots}/exemplo-celular.png` });
  await p.setViewportSize({ width: 1000, height: 600 }); await p.click('.devices .pc'); await p.click('text=Visualizar'); await p.waitForTimeout(3500); await p.screenshot({ timeout: 25000, path: `${shots}/ver-1.png` });
  const f = p.frames().find((x) => x.parentFrame() && x !== p.mainFrame() && x.name() === '' && x.url().startsWith('about:srcdoc') && x !== p.frames()[1]) || p.frames().at(-1);
  const H = await f.evaluate(() => document.documentElement.scrollHeight);
  for (const [i, k] of [0.22, 0.38, 0.62, 0.78, 1].entries()) { await f.evaluate((y) => scrollTo(0, y), H * k); await p.waitForTimeout(1500); await p.screenshot({ timeout: 25000, path: `${shots}/ver-${i + 2}.png` }); }
  ok('sem rolagem horizontal', await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.click('text=Voltar a editar');
  const dl = p.waitForEvent('download'); await p.click('[title="Baixar ZIP do site"]'); const file = await (await dl).path(); const z = await readFile(file);
  ok('ZIP tem página e motores', ['index.html', 'pastaviva/motor.js', 'pastaviva/motor-3d.js', 'pastaviva/estilos.css'].every((n) => z.includes(n))); void inflateRawSync;
  if (process.env.ZIP) await (await import('node:fs/promises')).copyFile(file, process.env.ZIP);
});
await browser.close(); server.close(); console.log(failed ? `${failed} falha(s)` : 'Tudo certo'); process.exit(failed ? 1 : 0);
