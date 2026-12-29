// As funcionalidades usadas juntas, de ponta a ponta, e o que não pode se perder ao salvar.
export default ({ test, ok, openSite, F, read, block, PNG }) => {
  const salvar = async (p) => { await p.keyboard.press('Control+s'); await p.waitForTimeout(100); await p.waitForFunction(() => !__pastaviva.saving && document.querySelector('#bar .primary').disabled); };
  const col = (extra = {}) => JSON.stringify({ pastaviva: 'colecao', nome: 'Produtos', singular: 'produto', pagina: 'produtos/_modelo.html', campos: [{ id: 'nome', nome: 'Nome', tipo: 'texto' }, { id: 'preco', nome: 'Preço', tipo: 'moeda' }], itens: [{ id: 'a', nome: 'Vaso azul', preco: 50, endereco: 'vaso-azul' }, { id: 'b', nome: 'Prato fundo', preco: 30, endereco: 'prato-fundo' }], ...extra });
  const loja = (extra = {}) => ({
    'index.html': '<!DOCTYPE html><html lang="pt-BR"><head><title>Ateliê</title></head><body><h1>Ateliê</h1><a href="catalogo.html">Ver tudo</a></body></html>',
    'catalogo.html': `<!DOCTYPE html><html lang="pt-BR"><head><title>Catálogo</title></head><body><h1>Catálogo</h1><div data-lista='{"colecao":"produtos"}'><article data-produto="" data-liga='{"data-produto":"@id"}'><h3 data-p="nome" data-liga='{"texto":"nome"}'>Exemplo</h3><b data-p="preco" data-liga='{"texto":"preco"}'>R$ 1,00</b><a data-liga='{"href":"@pagina"}'>Ver</a><button data-comprar>Comprar</button></article></div></body></html>`,
    'produtos/_modelo.html': `<!DOCTYPE html><html lang="pt-BR" data-modelo="produtos"><head><title data-liga='{"texto":"nome"}'>x</title></head><body><h1 data-liga='{"texto":"nome"}'>x</h1></body></html>`,
    'dados/produtos.json': col(), ...extra });
  const itens = (t) => t.replace(/<template[\s\S]*?<\/template>/g, '').split('data-item=').length - 1;
  const mexe = async (p) => { await F(p).locator('h1').first().click(); await p.keyboard.press('Control+d'); await p.waitForTimeout(150); };

  test('juntas: lista continua cheia com a loja ligada', async (p) => {
    await openSite(p, loja()); await mexe(p); await salvar(p);
    const c = await read(p, 'catalogo.html'); ok('itens no arquivo', itens(c) === 2, c); ok('Google recebe os produtos de verdade', c.includes('"name":"Vaso azul"') && c.includes('"name":"Prato fundo"') && !c.includes('"name":"Exemplo"'), c);
    await p.locator('#bar select').first().selectOption('catalogo.html'); await F(p).locator('article').nth(1).waitFor(); await mexe(p); await salvar(p); const d = await read(p, 'catalogo.html'); ok('itens com a página aberta', itens(d) === 2, d);
  });
  test('juntas: lista traduzida', async (p) => {
    await openSite(p, loja({ 'pastaviva/site.json': '{"idiomas":["en"],"endereco":"https://a.com"}', 'pastaviva/idiomas/en.json': '{"Vaso azul":"Blue vase","Ver":"See"}' })); await mexe(p); await salvar(p);
    const c = await read(p, 'en/catalogo.html') || ''; ok('itens na tradução', itens(c) === 2, c); ok('texto do item traduzido', c.includes('Blue vase</h3>'), c); ok('link no mesmo idioma', c.includes('href="produtos/vaso-azul.html"') && !c.includes('../produtos'), c);
    ok('página do item traduzida', (await read(p, 'en/produtos/vaso-azul.html') || '').includes('<h1>Blue vase</h1>'));
    await mexe(p); await salvar(p); ok('continua na segunda gravação', itens(await read(p, 'en/catalogo.html')) === 2 && (await read(p, 'en/catalogo.html')).includes('Blue vase</h3>')); ok('nada sobrando para salvar', await p.evaluate(() => !__pastaviva.folder.dirty().length && !__pastaviva.folder.gone.size));
  });
  test('juntas: lista vai cheia para o ar', async (p) => {
    const tem = new Map(); let deploy; const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type,x-vercel-digest,accept', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
    await p.route('https://api.vercel.com/**', (r) => {
      const q = r.request(), c = new URL(q.url()).pathname, vai = (s, o) => r.fulfill({ status: s, headers: cors, body: JSON.stringify(o) }); if (q.method() === 'OPTIONS') return vai(200, {});
      if (c === '/v2/user') return vai(200, { user: { username: 'ana' } }); if (c === '/v2/teams') return vai(200, { teams: [] }); if (c === '/v11/projects') return vai(200, { id: 'p', name: 'x' }); if (c.endsWith('/domains')) return vai(200, { domains: [{ name: 'x.vercel.app', verified: true }] });
      if (c === '/v2/files') { tem.set(q.headers()['x-vercel-digest'], q.postDataBuffer() || Buffer.alloc(0)); return vai(200, {}); }
      if (c === '/v13/deployments') { const d = q.postDataJSON(), missing = d.files.map((f) => f.sha).filter((x) => !tem.has(x)); if (missing.length) return vai(400, { error: { code: 'missing_files', message: 'm', missing } }); deploy = d; return vai(200, { id: 'd', readyState: 'READY' }); }
      return c === '/v13/deployments/d' ? vai(200, { id: 'd', readyState: 'READY' }) : vai(404, {});
    });
    await openSite(p, loja()); await p.click('#bar .publica'); await p.locator('.lugar', { hasText: 'Vercel' }).click(); await p.locator('.lancar input[type=password]').fill('k'); await p.keyboard.press('Enter'); await p.locator('.lancar').getByText('Publicar agora').click(); await p.locator('.noar .acoes').waitFor({ timeout: 20000 });
    const t = tem.get(deploy.files.find((f) => f.file === 'catalogo.html').sha).toString(); ok('itens publicados', itens(t) === 2, t);
  });
  test('juntas: colar em página de outra pasta', async (p) => {
    await openSite(p, { 'index.html': '<h1>Oi</h1><div style="padding:40px"><img src="img/a.png"><a href="contato.html">c</a></div>', 'contato.html': '<p>c</p>', 'sub/dois.html': '<h1>Dois</h1>', 'css/site.css': 'body{margin:0}' }); await F(p).locator('div').click({ position: { x: 8, y: 8 } }); await p.keyboard.press('Control+c'); await p.locator('#bar select').first().selectOption('sub/dois.html'); await F(p).locator('h1').click(); await p.keyboard.press('Control+v'); await p.waitForTimeout(400);
    ok('imagem colada aparece', await F(p).locator('img').evaluate((i) => i.naturalWidth === 1)); await salvar(p); ok('endereço certo', (await read(p, 'sub/dois.html')).includes('src="../img/a.png"') && (await read(p, 'sub/dois.html')).includes('href="../contato.html"'), await read(p, 'sub/dois.html'));
  });
  // Windows e Mac não diferenciam maiúsculas em nomes de arquivo.
  const semCaixa = (p) => p.evaluate(() => {
    const P = FileSystemDirectoryHandle.prototype, acha = async (d, n) => { for await (const k of d.keys()) if (k.toLowerCase() === n.toLowerCase()) return k; return n; };
    for (const m of ['getFileHandle', 'getDirectoryHandle', 'removeEntry']) { const f = P[m]; P[m] = async function (n, o) { return f.call(this, await acha(this, n), o); }; }
  });
  test('juntas: renomear só a caixa das letras não apaga', async (p) => {
    await openSite(p, { 'index.html': '<h1>Oi</h1><img src="Foto.svg"><a href="Sobre.html">s</a>', 'Sobre.html': '<h1>Sobre a loja</h1>', 'Foto.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>', 'Dado.bin': 'conteudo' }); await semCaixa(p);
    await p.click('#left >> role=tab[name="Arquivos"]');
    for (const [de, para] of [['Sobre.html', 'sobre'], ['Dado.bin', 'dado']]) { await p.locator('.file', { hasText: de }).locator('[title=Renomear]').click(); await p.locator('dialog input').fill(para); await p.locator('dialog .primary').click(); await p.waitForTimeout(400); }
    await salvar(p); ok('página continua no disco', (await read(p, 'sobre.html') || '').includes('Sobre a loja')); ok('arquivo continua no disco', (await read(p, 'dado.bin')) === 'conteudo', await read(p, 'dado.bin'));
    ok('link aponta para o nome novo', (await read(p, 'index.html')).includes('href="sobre.html"'));
  });
  test('juntas: enviar imagem com nome parecido não troca a antiga', async (p) => {
    await openSite(p, { 'index.html': '<h1>Oi</h1><img src="imagens/Foto.PNG">', 'imagens/Foto.PNG': 'antiga' }); await semCaixa(p);
    await block(p, 'Imagem').click(); const c = p.waitForEvent('filechooser'); await p.locator('dialog button', { hasText: 'Enviar do computador' }).click(); await (await c).setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') }); await p.waitForTimeout(400); await salvar(p);
    ok('imagem antiga intacta', (await read(p, 'imagens/Foto.PNG')) === 'antiga');
  });
  test('juntas: pastas de mesmo nome não perdem o rascunho', async (p) => {
    await openSite(p); await F(p).locator('p').dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Trabalho sem salvar'); await p.keyboard.press('Escape'); await p.waitForTimeout(1200);
    const abre = async (fora) => { await p.evaluate(() => { __pastaviva.dirtyPage = false; }); await p.reload(); await p.evaluate(async (fora) => { const r = await navigator.storage.getDirectory(), d = fora ? await (await r.getDirectoryHandle('outra', { create: true })).getDirectoryHandle('loja', { create: true }) : await r.getDirectoryHandle('loja'); window.showDirectoryPicker = async () => d; }, fora); await p.click('#open'); };
    await p.evaluate(() => { window.onbeforeunload = null; }); p.on('dialog', (d) => d.accept());
    await abre(true); await p.waitForSelector('.ready #bar select'); await p.waitForTimeout(1200); await abre(false);
    const b = p.locator('dialog button', { hasText: 'Recuperar' }); await b.waitFor(); await b.click(); await F(p).locator('text=Trabalho sem salvar').waitFor(); ok('recuperou', true);
  });
  test('juntas: mudança feita enquanto grava não se perde', async (p) => {
    await openSite(p); await p.evaluate(() => { const f = FileSystemWritableFileStream.prototype.write; FileSystemWritableFileStream.prototype.write = async function (d) { await f.call(this, d); const s = __pastaviva.folder; if (d === s.textNow('index.html') && !window.feito) { window.feito = 1; s.setText('index.html', d.replace('Um texto', 'Texto novo')); } }; });
    await F(p).locator('h1').click(); await p.keyboard.press('Control+d'); await p.waitForTimeout(100); await p.keyboard.press('Control+s');
    await p.waitForFunction(() => window.feito && !__pastaviva.saving);
    const mem = await p.evaluate(() => __pastaviva.folder.textNow('index.html').includes('Texto novo')), sujo = await p.evaluate(() => __pastaviva.folder.dirty().includes('index.html')), disco = (await read(p, 'index.html')).includes('Texto novo'); ok('continua como não salvo', mem && (disco || sujo), JSON.stringify({ mem, sujo, disco }));
  });
  test('juntas: renomear conserta ícone, formulário e lógica', async (p) => {
    await openSite(p, { 'index.html': `<!DOCTYPE html><html data-imagem="img/capa.svg"><head><title>A</title></head><body><h1>Oi</h1><form data-form='{"destino":"nada","depois":"pagina","pagina":"obrigado.html"}'><input name="a"></form><button data-logica='[{"quando":"clique","faz":[{"faz":"pagina","valor":"obrigado.html?de=site&x=1"},{"faz":"recado","valor":"obrigado.html"}]}]'>ir</button></body></html>`, 'obrigado.html': '<h1>Obrigado</h1>', 'img/capa.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>', 'pastaviva/site.json': '{"icone":"img/capa.svg","imagem":"img/capa.svg","cookies":{"politica":"obrigado.html"}}' });
    await p.click('#left >> role=tab[name="Arquivos"]'); await p.locator('.file', { hasText: 'obrigado.html' }).locator('[title=Renomear]').click(); await p.locator('dialog input').fill('valeu'); await p.locator('dialog .primary').click(); await p.waitForTimeout(400);
    ok('imagem do site conta como usada', (await p.locator('.thumbs em').count()) === 0);
    await p.locator('.thumbs button').click(); await p.locator('dialog button', { hasText: 'Renomear' }).click(); await p.locator('dialog input').fill('img/nova'); await p.locator('dialog .primary').click(); await p.waitForTimeout(400); await salvar(p);
    const h = await read(p, 'index.html'), s = JSON.parse(await read(p, 'pastaviva/site.json')); ok('formulário', /data-form="[^"]*valeu\.html/.test(h), h); ok('lógica', /data-logica="[^"]*valeu\.html\?de=site&amp;x=1/.test(h) && /recado&quot;,&quot;valor&quot;:&quot;obrigado/.test(h), h); ok('imagem da página', h.includes('data-imagem="img/nova.svg"'), h); ok('ícone, imagem e política', s.icone === 'img/nova.svg' && s.imagem === 'img/nova.svg' && s.cookies.politica === 'valeu.html', JSON.stringify(s));
  });
  test('juntas: salvar logo depois de mudar um dado', async (p) => {
    await openSite(p, loja()); await mexe(p); await salvar(p); await p.click('#left >> role=tab[name="Dados"]'); await p.locator('.colec-nome').click(); await p.locator('.mtabela [data-l="0"][data-c="0"]').dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Vaso verde'); await p.keyboard.press('Enter'); await p.locator('dialog.mesa [title=Fechar]').click(); await p.keyboard.press('Control+s'); await p.waitForTimeout(1500);
    ok('gravou', (await read(p, 'catalogo.html')).includes('Vaso verde')); ok('nada fica por salvar', await p.evaluate(() => !__pastaviva.folder.dirty().length && !__pastaviva.folder.gone.size), JSON.stringify(await p.evaluate(() => [__pastaviva.folder.dirty(), [...__pastaviva.folder.gone.keys()]])));
  });
  const css = (l, k) => l.evaluate((e, k) => e.ownerDocument.defaultView.getComputedStyle(e).getPropertyValue(k), k);
  const COMP = `<a data-e="aa" data-comp="cc" data-nome="Etiqueta" data-variante="claro" href="#"><b data-e="bb">Um</b></a>`;
  const ESTILO = (v) => `:is([data-e="aa"], #e#e) { color: ${v[0]}; }\n:is([data-e="aa"], #e#e#e)[data-variante="claro"] { color: ${v[1]}; background-image: url("../img/a.png"); }\n:is([data-e="aa"], #e#e#e)[data-variante="claro"] [data-e="bb"] { letter-spacing: ${v[2]}; }\n`;
  test('juntas: bloco guardado leva variantes e estados', async (p) => {
    await openSite(p, { 'index.html': `<!DOCTYPE html><html><head></head><body><h1>Oi</h1><section>${COMP}${COMP.replace('>Um', '>Dois')}</section></body></html>`, 'pastaviva/estilos.css': ESTILO(['red', 'rgb(0, 0, 255)', '3px']), 'css/site.css': '/**/' });
    await F(p).locator('a b').first().click(); for (let i = 0; i < 2; i++) await p.locator('#tools [title="Selecionar o que está em volta"]').click();
    await p.locator('#tools [title="Guardar nos meus blocos"]').click(); await p.locator('dialog input').fill('Dupla'); await p.click('dialog >> text=Guardar bloco'); await p.waitForSelector('.meu');
    await p.evaluate(() => { __pastaviva.dirtyPage = __pastaviva.dirtyStyles = false; }); await p.reload(); await openSite(p, { 'index.html': '<!DOCTYPE html><html><head></head><body><main><h1>Outro</h1></main></body></html>' });
    await p.locator('.meu > button').first().click(); const a = F(p).locator('a'); await a.nth(1).waitFor(); await p.waitForTimeout(300);
    ok('variante', (await css(a.first(), 'color')) === 'rgb(0, 0, 255)', await css(a.first(), 'color')); ok('dentro da variante', (await css(a.nth(1).locator('b'), 'letter-spacing')) === '3px'); ok('imagem da variante', /^url\("blob:/.test(await css(a.first(), 'background-image')), await css(a.first(), 'background-image'));
    await salvar(p); const h = await read(p, 'index.html'), ids = [...h.matchAll(/<a [^>]*data-e="(\w+)"/g)].map((m) => m[1]); ok('cópias continuam iguais entre si', ids.length === 2 && ids[0] === ids[1] && !/data-n=|data-estados/.test(h), h); ok('imagem veio junto', (await read(p, 'img/a.png')) != null);
  });
  test('juntas: voltar uma página traz variantes e estados', async (p) => {
    await openSite(p, { 'index.html': `<!DOCTYPE html><html><head></head><body><h1>Oi</h1>${COMP}</body></html>`, 'dois.html': '<h1>Dois</h1>', 'pastaviva/estilos.css': ESTILO(['red', 'rgb(0, 0, 255)', '3px']) }); await mexe(p); await salvar(p);
    await p.evaluate(() => { const s = __pastaviva; s.styles.put('aa|claro||', 'pc', 'color', 'rgb(9, 9, 9)'); s.styles.put('aa|escuro||', 'pc', 'color', 'pink'); s.dirtyStyles = true; }); await mexe(p); await salvar(p);
    await p.keyboard.press('Control+h'); await p.locator('.vlist .vitem').last().click(); await p.click('dialog.history >> text=Voltar só esta página'); await p.waitForTimeout(800);
    ok('estilo da variante voltou', (await css(F(p).locator('a'), 'color')) === 'rgb(0, 0, 255)', await css(F(p).locator('a'), 'color')); ok('variante criada depois saiu', await p.evaluate(() => !__pastaviva.styles.rules.has('aa|escuro||')));
  });
  test('juntas: vídeo da pasta toca em Visualizar', async (p) => {
    await openSite(p, { 'index.html': '<!DOCTYPE html><html><head></head><body><h1>Oi</h1><div data-ui="video" data-video="videos/a.mp4" style="width:300px;height:200px"><button data-parte="tocar">Tocar</button></div></body></html>', 'videos/a.mp4': 'x' });
    await p.locator('#bar').getByText('Visualizar').click(); const v = p.frameLocator('iframe[srcdoc]:visible'); await v.locator('[data-montado] [data-parte=tocar]').waitFor(); await p.waitForTimeout(400); /* a prévia muda de lugar ao abrir, e o clique cairia fora */ await v.locator('[data-montado] [data-parte=tocar]').click(); const s = await v.locator('video').getAttribute('src'); ok('endereço que abre', /^(data:video|blob:)/.test(s), s);
  });
  test('juntas: todos os blocos, salvar e reabrir', async (p) => {
    await openSite(p, { 'index.html': '<!DOCTYPE html><html><head></head><body><main></main></body></html>' }); const b = p.locator('.blocks button:not([hidden])'), n = await b.count(); let postos = 0; const fora = [];
    for (let i = 0; i < n; i++) {
      const nome = (await b.nth(i).textContent()).trim(); if (/^(Imagem|Vídeo|Modelo|Foto)/.test(nome) || !(await b.nth(i).isVisible())) { fora.push(nome); continue; }
      await p.evaluate(() => { __pastaviva.sel = null; }); const antes = await p.evaluate(() => __pastaviva.page.doc.querySelectorAll('main *').length); await b.nth(i).click(); await p.waitForTimeout(120);
      if (await p.locator('dialog[open]').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(100); }
      (await p.evaluate(() => __pastaviva.page.doc.querySelectorAll('main *').length)) > antes ? postos++ : fora.push(nome);
    }
    ok('muitos blocos', postos > 20, `${postos} de ${n}; fora: ${fora}`); await salvar(p); const h = await read(p, 'index.html'), c = await read(p, 'pastaviva/estilos.css');
    const r = await p.evaluate(() => { const s = __pastaviva, ids = [...s.page.doc.querySelectorAll('[data-e]')].map((e) => e.getAttribute('data-e')); return { rep: ids.filter((x, i) => ids.indexOf(x) !== i && !s.page.doc.querySelector(`[data-comp] [data-e="${x}"],[data-comp][data-e="${x}"]`)).length, css: s.styles.constructor.parse(s.styles.text()).text() === s.styles.text() }; }); ok('sem estilo repetido e CSS relido igual', !r.rep && r.css, JSON.stringify(r));
    await p.reload(); await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('loja'); window.showDirectoryPicker = async () => d; window.disk = { async read(c) { let o = d; const l = c.split('/'); for (const x of l.slice(0, -1)) o = await o.getDirectoryHandle(x); return (await (await o.getFileHandle(l.at(-1))).getFile()).text(); } }; }); await p.click('#open'); await p.waitForSelector('.ready #bar select'); await p.waitForTimeout(1500); ok('abrir não muda nada', await p.evaluate(() => !__pastaviva.dirtyPage && !__pastaviva.dirtyStyles && !__pastaviva.folder.dirty().length));
    await F(p).locator('main > *').first().click({ position: { x: 3, y: 3 } }); await p.keyboard.press('Control+d'); await p.waitForTimeout(200); await p.keyboard.press('Control+z'); await p.waitForTimeout(300); await p.keyboard.press('Control+s'); await p.waitForTimeout(1200);
    const h2 = await read(p, 'index.html'), c2 = await read(p, 'pastaviva/estilos.css'), k = [...h].findIndex((x, i) => x !== h2[i]); ok('página idêntica ao reabrir e desfazer', h === h2, `${h.slice(k - 60, k + 120)} <> ${h2.slice(k - 60, k + 120)}`); ok('estilos iguais', c === c2);
  }, { pesado: true });
};
