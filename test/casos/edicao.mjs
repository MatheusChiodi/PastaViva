// Edição do dia a dia: busca, seleção, estilos, guias, arquivos, histórico e segurança ao salvar.
const page = (body, head = '') => `<!DOCTYPE html><html><head><title>T</title><meta charset="utf-8"><style>body{margin:0;font:16px sans-serif}${head}</style></head><body>${body}</body></html>`;
const three = page('<h1>Um</h1><p id="p1">Primeiro</p><p id="p2">Segundo</p><section><h2>Dentro</h2><p id="p3">Terceiro</p></section>');
export default ({ F, css, read, openSite, ok, test, shots, site }) => {
const key = async (p, k, ms = 250) => { await p.keyboard.press(k); await p.waitForTimeout(ms); };
const kids = (p, s = 'body') => F(p).locator(s).evaluate((b) => [...b.children].map((c) => c.id || c.localName).join());
const names = (p, dir) => p.evaluate(async (dir) => { try { let d = disk.dir; for (const x of dir.split('/')) d = await d.getDirectoryHandle(x); const o = []; for await (const k of d.keys()) o.push(k); return o; } catch { return []; } }, dir);
const palette = async (p, text) => { await key(p, 'Control+k'); await p.locator('.palette input').fill(text); await p.waitForTimeout(80); };
const saved = async (p) => { await p.keyboard.press('Control+s'); await p.waitForFunction(() => !__pastaviva.saving && document.querySelector('#bar .primary').disabled); };

test('busca', async (p) => {
  await openSite(p, { 'index.html': three, 'sobre.html': page('<h1>Sobre nós</h1>') });
  await F(p).locator('h1').click(); await palette(p, 'tamanho 40'); await p.screenshot({ path: `${shots}/busca.png` });
  ok('sugere aplicar o tamanho', (await p.locator('.pal-row').first().innerText()).includes('40px'), await p.locator('.pal-list').innerText());
  await key(p, 'Enter'); ok('aplica pelo teclado', (await css(F(p).locator('h1'), 'font-size')) === '40px');
  await palette(p, 'fundo azul'); await key(p, 'Enter'); ok('entende nome de cor', (await css(F(p).locator('h1'), 'background-color')) === 'rgb(37, 99, 235)');
  await palette(p, 'terceiro'); await key(p, 'Enter'); ok('encontra elemento pelo texto', (await p.evaluate(() => __pastaviva.sel.id)) === 'p3');
  await palette(p, 'opacidade'); await key(p, 'Enter'); ok('leva ao campo do painel', await p.evaluate(() => document.activeElement.closest('.srow')?.innerText.includes('Opacidade')));
  await F(p).locator('h1').click(); await palette(p, 'sobre'); await p.locator('.pal-row', { hasText: 'sobre.html' }).first().click(); await F(p).locator('text=Sobre nós').waitFor(); ok('abre página', true);
  await key(p, 'Control+k'); await key(p, 'Escape'); ok('Esc fecha', (await p.locator('.palette').count()) === 0);
  ok('reabre na hora', await p.evaluate(() => { const k = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); k(); document.querySelector('.palette').close(); k(); return !!document.querySelector('.palette[open]'); })); await key(p, 'Escape');
  await key(p, '?'); ok('lista os atalhos', await p.locator('.keys').isVisible()); await p.screenshot({ path: `${shots}/atalhos.png` });
});

test('selecao', async (p) => {
  await openSite(p, { 'index.html': three }); const P = (id) => F(p).locator('#' + id);
  await P('p1').click(); await P('p2').click({ modifiers: ['Shift'] }); ok('Shift soma', (await p.locator('.multi strong').innerText()).startsWith('2 '));
  ok('contorna os outros', (await p.locator('.multi-boxes > div').count()) === 1);
  await palette(p, 'cor vermelho'); await key(p, 'Enter'); ok('estilo vale para todos', (await css(P('p1'), 'color')) === 'rgb(217, 45, 32)' && (await css(P('p2'), 'color')) === 'rgb(217, 45, 32)');
  await key(p, 'Control+z', 400); ok('um desfazer volta todos', (await css(P('p1'), 'color')) === (await css(P('p3'), 'color')) && (await css(P('p2'), 'color')) === (await css(P('p3'), 'color')));
  await P('p1').click(); await P('p2').click({ modifiers: ['Control'] }); await key(p, 'Alt+ArrowUp'); ok('movem juntos', (await kids(p)) === 'p1,p2,h1,section', await kids(p));
  await key(p, 'Control+g'); ok('juntar em caixa', (await kids(p)) === 'div,h1,section' && (await kids(p, 'body > div')) === 'p1,p2', await kids(p));
  await key(p, 'Control+Shift+g'); ok('desfazer a caixa', (await kids(p)) === 'p1,p2,h1,section');
  await key(p, 'Control+d'); ok('duplicar vários', (await F(p).locator('body > p').count()) === 4);
  await key(p, 'Delete'); ok('remover vários', (await F(p).locator('body > p').count()) === 2);
  await F(p).locator('h2').click(); await key(p, 'ArrowDown'); ok('setas andam pelos elementos', (await p.evaluate(() => __pastaviva.sel.id)) === 'p3');
  await key(p, 'ArrowLeft'); ok('seta esquerda sai', (await p.evaluate(() => __pastaviva.sel.localName)) === 'section');
});

test('area', async (p) => {
  await openSite(p, { 'index.html': page('<main style="padding:60px"><p id="a" style="width:200px">A</p><p id="b" style="width:200px">B</p><p id="c" style="width:200px">C</p></main>') });
  const a = await F(p).locator('#a').boundingBox(), b = await F(p).locator('#b').boundingBox();
  await p.mouse.move(a.x - 20, a.y - 6); await p.mouse.down(); await p.mouse.move(a.x + 80, b.y, { steps: 4 }); await p.mouse.move(b.x + b.width + 20, b.y + b.height + 4, { steps: 4 }); await p.screenshot({ path: `${shots}/area.png` }); await p.mouse.up(); await p.waitForTimeout(150);
  ok('seleciona por área', (await p.evaluate(() => __pastaviva.multi.map((x) => x.id).join())) === 'a,b', await p.evaluate(() => __pastaviva.multi.map((x) => x.id).join()));
});

test('estilos', async (p) => {
  await openSite(p, { 'index.html': page('<a class="b" id="a" href="#">Um</a><a id="b" href="#">Dois</a>', '.b{background:rgb(10,20,30);color:rgb(250,250,250);border-radius:9px;padding:12px 20px}') });
  const A = F(p).locator('#a'), B = F(p).locator('#b');
  await A.click(); await p.click('.devices .celular'); await palette(p, 'opacidade 50'); await key(p, 'Enter'); await p.click('.devices .pc');
  await A.click(); await key(p, 'Control+Alt+c'); await B.click(); await key(p, 'Control+Alt+v');
  ok('cola o que vem do CSS do site', (await css(B, 'background-color')) === 'rgb(10, 20, 30)' && (await css(B, 'padding-left')) === '20px' && (await css(B, 'border-radius')) === '9px' && (await css(B, 'color')) === 'rgb(250, 250, 250)');
  ok('no PC segue opaco', (await css(B, 'opacity')) === '1'); await p.click('.devices .celular'); await p.waitForTimeout(100); ok('cola também o do celular', (await css(B, 'opacity')) === '0.5');
  await B.click(); await palette(p, 'limpar o estilo'); await key(p, 'Enter'); ok('limpa', (await css(B, 'opacity')) === '1');
});

test('camadas', async (p) => {
  await openSite(p, { 'index.html': three }); await p.click('#left >> text=Camadas'); const L = (t) => p.locator('.layer', { hasText: t });
  await L('Primeiro').locator('.name').dblclick(); await p.locator('.layer input').fill('Chamada'); await key(p, 'Enter'); ok('renomeia', (await L('Chamada').count()) === 1);
  await L('Chamada').hover(); await L('Chamada').locator('[title^=Travar]').click(); await p.waitForTimeout(150); await F(p).locator('#p1').click(); ok('travado não é selecionado', (await p.evaluate(() => __pastaviva.sel?.localName)) === 'body', await p.evaluate(() => [__pastaviva.sel?.outerHTML, __pastaviva.page.doc.body.innerHTML].join()));
  await L('Segundo').hover(); await L('Segundo').locator('[title^=Esconder]').click(); await p.waitForTimeout(150); ok('esconde', (await css(F(p).locator('#p2'), 'display')) === 'none');
  await p.click('.devices .celular'); await p.waitForTimeout(150); await L('Segundo').locator('[title^=Mostrar]').click(); await p.waitForTimeout(150); ok('mostra só no celular', (await css(F(p).locator('#p2'), 'display')) === 'block'); await p.click('.devices .pc'); await p.waitForTimeout(100); ok('continua escondido no PC', (await css(F(p).locator('#p2'), 'display')) === 'none');
  await L('Seção').locator('.name').click(); await key(p, 'Control+k'); await key(p, 'Escape'); await p.locator('.layer[tabindex="0"]').focus(); await key(p, 'ArrowRight'); await key(p, 'ArrowRight'); ok('teclado abre e entra', (await p.evaluate(() => __pastaviva.sel.localName)) === 'h2');
  await p.screenshot({ path: `${shots}/camadas.png` });
  await p.locator('[aria-label="Buscar camada"]').fill('terceiro'); ok('busca', (await p.locator('.layer').count()) === 1);
});

test('guias', async (p) => {
  await openSite(p, { 'index.html': page('<div id="pai" style="position:relative;height:500px"><div id="a" style="position:absolute;left:100px;top:50px;width:200px;height:80px;background:#ddd"></div><div id="b" style="position:absolute;left:420px;top:220px;width:120px;height:80px;background:#aaa"></div></div>') });
  const b = await F(p).locator('#b').boundingBox(), k = await p.evaluate(() => __pastaviva.scale), at = [b.x + 20 * k, b.y + 20 * k];
  await p.mouse.move(...at); await p.mouse.down(); await p.mouse.move(at[0] - 100 * k, at[1], { steps: 4 }); await p.mouse.move(at[0] - 317 * k, at[1] + 40 * k, { steps: 6 });
  ok('mostra a guia', (await p.locator('.guides > div').count()) > 0); await p.screenshot({ path: `${shots}/guias.png` }); await p.mouse.up(); await p.waitForTimeout(150);
  ok('encaixa na borda do vizinho', (await css(F(p).locator('#b'), 'left')) === '100px', await css(F(p).locator('#b'), 'left')); ok('some ao soltar', (await p.locator('.guides > div').count()) === 0);
  await key(p, 'Shift+ArrowRight'); ok('setas movem', (await css(F(p).locator('#b'), 'left')) === '110px', await css(F(p).locator('#b'), 'left'));
  await p.keyboard.down('Alt'); const a = await F(p).locator('#a').boundingBox(); await p.mouse.move(a.x + 30, a.y + 10); await p.mouse.move(a.x + 34, a.y + 12); await p.waitForTimeout(60); ok('Alt mede a distância', (await p.locator('.guides b').count()) > 0); await p.screenshot({ path: `${shots}/medidas.png` }); await p.keyboard.up('Alt');
  const g = await p.locator('#sel [data-d=e]').boundingBox(); await p.mouse.move(g.x + 5, g.y + 5); await p.mouse.down(); await p.mouse.move(g.x + 5 + 77 * k, g.y + 5, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(100);
  ok('esticar iguala a largura do vizinho', (await css(F(p).locator('#b'), 'width')) === '200px' || (await css(F(p).locator('#b'), 'width')) === '190px', await css(F(p).locator('#b'), 'width'));
});

test('arquivos', async (p) => {
  await openSite(p, { ...site, 'css/site.css': site['css/site.css'], 'extra.html': '<title>Extra</title><p style="background:url(img/a.png)">x</p><a href="sub/dois.html?x=1#fim">d</a><img srcset="img/a.png 1x, img/a.png 2x">' });
  await p.click('#left >> text=Arquivos'); await p.waitForTimeout(200); await p.screenshot({ path: `${shots}/arquivos.png` });
  const ask = async (sel, v) => { await sel.click(); await p.locator('dialog input').fill(v); await p.locator('dialog .primary').click(); await p.waitForTimeout(400); };
  const file = (t) => p.locator('.file', { has: p.locator(`span:text-is("${t}")`) }); await file('sub/dois.html').hover(); await ask(file('sub/dois.html').locator('[title=Renomear]'), 'produtos/lista');
  ok('link corrigido na página aberta', (await F(p).locator('a').getAttribute('href')) === 'produtos/lista.html');
  await p.locator('.thumbs button').click(); await p.locator('dialog >> text=Renomear').click(); await p.waitForTimeout(150); await p.locator('dialog input').fill('fotos/capa'); await p.locator('dialog .primary').click(); await p.waitForTimeout(500);
  ok('imagem segue aparecendo', await F(p).locator('img').evaluate((i) => i.naturalWidth === 1));
  ok('nada muda no disco antes de salvar', (await read(p, 'sub/dois.html')) === site['sub/dois.html'] && (await read(p, 'produtos/lista.html')) === null);
  await saved(p); const extra = await read(p, 'extra.html');
  ok('links, fundos e srcset corrigidos', extra.includes('href="produtos/lista.html?x=1#fim"') && extra.includes('url(fotos/capa.png)') && extra.includes('fotos/capa.png 1x, fotos/capa.png 2x'), extra);
  ok('CSS corrigido', (await read(p, 'css/site.css')).includes('url(../fotos/capa.png)'), await read(p, 'css/site.css')); ok('link de volta corrigido', (await read(p, 'produtos/lista.html')).includes('href="../index.html"'));
  ok('antigos saíram', (await read(p, 'sub/dois.html')) === null && (await read(p, 'img/a.png')) === null);
  await file('extra.html').hover(); await file('extra.html').locator('[title="Duplicar página"]').click(); await p.waitForTimeout(400); ok('duplica página', (await p.locator('#bar select').inputValue()) === 'extra-2.html');
  await file('extra-2.html').locator('[title=Apagar]').click(); await p.locator('dialog .primary').click(); await p.waitForTimeout(400); ok('apagar leva ao início', (await p.locator('#bar select').inputValue()) === 'index.html');
  await file('extra.html').hover(); await file('extra.html').locator('[title=Apagar]').click(); await p.locator('dialog .primary').click(); await p.waitForTimeout(200); ok('só apaga ao salvar', (await read(p, 'extra.html')) !== null); await saved(p); ok('apagou', (await read(p, 'extra.html')) === null);
  await p.locator('[title="Arquivos apagados"]').click(); await p.locator('.vitem', { hasText: 'extra.html' }).locator('[title="Trazer de volta"]').click(); await p.waitForTimeout(300); await saved(p); ok('volta da lixeira', (await read(p, 'extra.html')) === extra);
});

test('otimizar', async (p) => {
  await openSite(p, { 'index.html': page('<img src="foto.png">') });
  await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 2600; c.height = 1300; const x = c.getContext('2d'); const d = x.createImageData(2600, 1300); for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : 90 + ((i / 10400) % 80) + Math.random() * 14; x.putImageData(d, 0, 0); await disk.write('foto.png', await new Promise((r) => c.toBlob(r))); dispatchEvent(new Event('focus')); });
  await p.waitForTimeout(500); await p.click('#left >> text=Arquivos'); await p.click('text=Otimizar imagens'); await F(p).locator('img[src]').waitFor(); await p.waitForFunction(() => __pastaviva.folder.has('foto.webp')); await p.waitForTimeout(500);
  ok('troca na página', await F(p).locator('img').evaluate((i) => i.naturalWidth === 2000)); await saved(p); ok('gravou', (await read(p, 'index.html')).includes('foto.webp') && (await read(p, 'foto.png')) === null);
  ok('original na lixeira', (await names(p, 'pastaviva/versoes')).some((n) => n.startsWith('lixeira-')));
});

test('historico', async (p) => {
  await openSite(p, { 'index.html': three, 'outra.html': page('<h1>Outra</h1>') });
  await F(p).locator('h1').click(); await palette(p, 'tamanho 90'); await key(p, 'Enter'); await saved(p);
  await F(p).locator('#p2').click(); await key(p, 'Delete'); await saved(p); ok('removido no disco', !(await read(p, 'index.html')).includes('Segundo'));
  await key(p, 'Control+h', 900); ok('lista as versões', (await p.locator('.vlist .vitem').count()) === 3, await p.locator('.vlist').innerText()); await p.screenshot({ path: `${shots}/historico.png` });
  await p.locator('.vlist .vitem').nth(1).click(); await p.waitForTimeout(500); ok('mostra a versão', (await p.frameLocator('.cmp iframe >> nth=0').locator('#p2').count()) === 1 && (await p.frameLocator('.cmp iframe >> nth=1').locator('#p2').count()) === 0); await p.screenshot({ path: `${shots}/historico-comparar.png` });
  await p.click('text=Voltar para esta versão'); await F(p).locator('#p2').waitFor(); ok('voltou com o estilo', (await css(F(p).locator('h1'), 'font-size')) === '90px'); await saved(p); ok('gravou a volta', (await read(p, 'index.html')).includes('Segundo'));
  await key(p, 'Control+h', 700); await p.locator('.vlist .vitem').last().click(); await p.waitForTimeout(500); await p.click('text=Voltar para esta versão'); await p.waitForTimeout(500); ok('volta ao original', (await css(F(p).locator('h1'), 'font-size')) === '32px'); await saved(p);
  ok('versões fora do ZIP e da lista', !(await p.evaluate(() => __pastaviva.folder.list().some((x) => x.includes('versoes')))));
  await F(p).locator('h1').click(); await palette(p, 'cor azul'); await key(p, 'Enter'); await F(p).locator('#p1').click(); await key(p, 'Delete'); await key(p, 'Control+h', 500); await p.click('.history >> text=Agora há pouco'); await p.waitForTimeout(600);
  const steps = await p.locator('.vlist').innerText(); ok('descreve os passos', steps.includes('Mudou cor do texto em Título 1') && steps.includes('Ao abrir a página') && steps.includes('Removeu Texto'), steps); await p.screenshot({ path: `${shots}/historico-passos.png` });
  await p.locator('.vlist .vitem', { hasText: 'Mudou cor' }).click(); await p.waitForTimeout(400); await p.click('text=Voltar para este ponto'); await F(p).locator('#p1').waitFor(); ok('volta a um passo', (await css(F(p).locator('h1'), 'color')) === 'rgb(37, 99, 235)');
  await key(p, 'Control+y', 500); ok('refazer segue funcionando', (await F(p).locator('#p1').count()) === 0);
});

test('seguranca', async (p) => {
  await openSite(p, { 'index.html': three, 'outra.html': page('<h1>Outra</h1>') });
  await F(p).locator('#p1').click(); await key(p, 'Delete');
  await p.evaluate(() => disk.write('index.html', '<h1>Feito fora</h1>')); await p.keyboard.press('Control+s'); await p.locator('dialog .primary').click(); await p.waitForTimeout(700);
  const versions = await p.evaluate(async () => { const i = JSON.parse(await disk.read('pastaviva/versoes/indice.json')); return Promise.all(i.versoes.map((v) => disk.read('pastaviva/versoes/' + v.arquivos['index.html']))); });
  ok('o que foi feito fora ficou guardado', versions.some((t) => t === '<h1>Feito fora</h1>'), JSON.stringify(versions));
  // Falha no meio da gravação: o arquivo antigo continua inteiro e a mudança continua no editor.
  const before = await read(p, 'index.html'); await F(p).locator('#p2').click(); await key(p, 'Delete');
  await p.evaluate(() => { const real = FileSystemFileHandle.prototype.createWritable; window.undoFail = () => { FileSystemFileHandle.prototype.createWritable = real; }; FileSystemFileHandle.prototype.createWritable = async function (...a) { if (this.name === 'index.html') throw new Error('disco cheio'); return real.apply(this, a); }; });
  await p.keyboard.press('Control+s'); await p.waitForTimeout(700); ok('avisa a falha', (await p.locator('#toast').innerText()).includes('index.html')); ok('arquivo antigo inteiro', (await read(p, 'index.html')) === before); ok('continua como não salvo', !(await p.locator('#bar .primary').isDisabled()));
  await p.evaluate(() => undoFail()); await saved(p); ok('grava na segunda tentativa', !(await read(p, 'index.html')).includes('Segundo'));
  // Apagado por outro programa enquanto estava aberto.
  await p.evaluate(() => disk.dir.removeEntry('index.html')); await F(p).locator('h2').click(); await key(p, 'Delete'); await saved(p); ok('recria arquivo apagado por fora', (await read(p, 'index.html'))?.includes('Terceiro'));
  // Aba fechada sem salvar.
  await F(p).locator('h1').click(); await palette(p, 'tamanho 77'); await key(p, 'Enter'); await p.waitForTimeout(1300); p.on('dialog', (d) => d.accept()); await p.reload();
  await p.evaluate(async () => { const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('loja'); window.showDirectoryPicker = async () => dir; }); await p.click('#open'); await p.locator('dialog >> text=Recuperar').last().click(); await p.waitForSelector('.ready #bar select'); await F(p).locator('h1').waitFor(); await p.waitForTimeout(300);
  ok('recupera o que não foi salvo', (await css(F(p).locator('h1'), 'font-size')) === '77px'); ok('fica como não salvo', !(await p.locator('#bar .primary').isDisabled()));
});
test('adotar-pasta', async (p) => {
  // Um site começado sem pasta é salvo em uma pasta que já tinha outro site: nada do antigo se perde.
  await p.evaluate(async () => { const root = await navigator.storage.getDirectory(), dir = await root.getDirectoryHandle('antiga', { create: true }); window.disk = { dir, async h(q, c) { const a = q.split('/'); let d = dir; for (const x of a.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: c }); return d.getFileHandle(a.at(-1), { create: c }); }, async read(q) { try { return await (await (await this.h(q)).getFile()).text(); } catch { return null; } } }; for (const [q, t] of [['index.html', '<h1>Site antigo</h1>'], ['pastaviva/originais/index.html', 'original antigo'], ['pastaviva/estilos.css', '/* estilos antigos */']]) { const w = await (await disk.h(q, true)).createWritable(); await w.write(t); await w.close(); } window.showDirectoryPicker = async () => dir; });
  await p.click('#example'); await p.waitForSelector('.ready #bar select', { timeout: 20000 }); await F(p).locator('h1').waitFor(); await p.keyboard.press('Control+s'); await p.locator('dialog .primary').click(); await p.waitForFunction(() => !__pastaviva.saving && __pastaviva.folder.handle && document.querySelector('#bar .primary').disabled, null, { timeout: 20000 });
  const old = await p.evaluate(async () => { const i = JSON.parse(await disk.read('pastaviva/versoes/indice.json')); return Promise.all(i.versoes.flatMap((v) => Object.values(v.arquivos)).map((x) => disk.read('pastaviva/versoes/' + x))); });
  ok('gravou o site novo', (await read(p, 'index.html')).includes('data-scene')); ok('página antiga guardada', old.includes('<h1>Site antigo</h1>')); ok('estilos antigos guardados', old.includes('/* estilos antigos */')); ok('original antigo intacto', (await read(p, 'pastaviva/originais/index.html')) === 'original antigo');
}, { pesado: true });
};
