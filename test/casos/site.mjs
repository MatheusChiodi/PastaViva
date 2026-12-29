// Publicação, buscadores, idiomas, loja e métricas. Os serviços de hospedagem são imitados, conferindo cada arquivo recebido.
import { createHash } from 'node:crypto';
export default ({ test, ok, openSite, F, V, read, block, shots, createServer, browser }) => {
  const sha = (b) => createHash('sha1').update(b).digest('hex');
  const site = {
    'index.html': '<!DOCTYPE html><html lang="pt-BR"><head><title>Padaria Aurora em Curitiba</title><meta name="description" content="Pão de fermentação natural, assado de madrugada, no bairro Água Verde em Curitiba."></head><body><nav data-idiomas><a href="#">Português</a></nav><h1>Pão quente às <b>seis</b></h1><img src="fotos/pao.png" alt="Pão na mesa"><a href="sobre.html">Sobre nós</a></body></html>',
    'sobre.html': '<!DOCTYPE html><html lang="pt-BR"><head><title>Sobre a Padaria Aurora</title></head><body><h1>Sobre nós</h1><a href="index.html">Início</a></body></html>',
    '.env': 'SEGREDO=1', 'package.json': '{}',
  };
  const aba = async (p, n) => { if (!(await p.locator('.lancar').count())) await p.click('#bar .publica'); await p.locator('.lancar-abas button', { hasText: n }).click(); await p.waitForTimeout(250); };
  const campo = (p, n) => p.locator('.lancar label.field', { hasText: n }).locator('input,textarea,select').first();
  const poe = async (p, n, v) => { const i = campo(p, n); await i.fill(v); await i.press('Tab'); await p.waitForTimeout(200); };
  const servir = async (p) => { // o site salvo, em um servidor de verdade
    const s = createServer(async (q, r) => { let c = decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'; const t = await read(p, c).catch(() => null); r.statusCode = t == null ? 404 : 200; r.setHeader('content-type', c.endsWith('.js') ? 'text/javascript' : c.endsWith('.css') ? 'text/css' : 'text/html'); r.end(t || ''); }).listen(0);
    return [s, `http://localhost:${s.address().port}/`];
  };

  test('buscadores', async (p) => {
    await openSite(p, site); await aba(p, 'Google'); await poe(p, 'Endereço', 'padaria.com.br'); await poe(p, 'Nome do site', 'Aurora');
    await p.locator('.lancar').getByText('Criar com o visual da página').click(); await p.locator('.modelos-link img').first().waitFor(); await p.locator('.modelos-link button').first().click(); await p.waitForTimeout(300);
    ok('mostra a imagem no cartão', (await p.locator('.zap img').count()) === 1); await p.locator('.lancar-corpo').evaluate((e) => { e.scrollTop = 0; }); await p.screenshot({ path: `${shots}/mundo-busca.png` });
    await p.locator('.lancar').getByText('Criar com a inicial').click(); await p.waitForTimeout(300);
    await p.keyboard.press('Escape'); await p.keyboard.press('Control+s'); await p.waitForTimeout(900);
    const h = await read(p, 'index.html'), s = await read(p, 'sobre.html'), m = await read(p, 'sitemap.xml');
    ok('marcas completas', ['og:title" content="Padaria Aurora em Curitiba"', 'og:image" content="https://padaria.com.br/imagens/link-index.jpg"', 'rel="canonical" href="https://padaria.com.br/"', 'twitter:card', 'og:site_name" content="Aurora"', 'imagens/icone.png'].every((x) => h.includes(x)), h);
    ok('outra página recebe a imagem do site', s.includes('og:image" content="https://padaria.com.br/imagens/link-index.jpg"') && s.includes('href="https://padaria.com.br/sobre.html"'), s);
    ok('sitemap e robots', m.includes('<loc>https://padaria.com.br/</loc>') && m.includes('sobre.html') && (await read(p, 'robots.txt')).includes('Sitemap: https://padaria.com.br/sitemap.xml'), m);
    await aba(p, 'Google'); await poe(p, 'Título', 'Padaria Aurora: pão de verdade'); await p.keyboard.press('Escape'); await p.keyboard.press('Control+s'); await p.waitForTimeout(700);
    const h2 = await read(p, 'index.html'); ok('gravar de novo não repete marcas', h2.split('og:title').length === 2 && h2.includes('og:title" content="Padaria Aurora: pão de verdade"') && h2.split('data-pv').length === h.split('data-pv').length, h2);
    await p.evaluate(() => { __pastaviva.dirtyPage = false; }); await p.waitForTimeout(100); await p.keyboard.press('Control+s'); await p.waitForTimeout(500); ok('sem mudança não há o que gravar', (await p.evaluate(() => __pastaviva.folder.dirty().length)) === 0);
  });

  test('quem não usa não é mexido', async (p) => {
    await openSite(p, site); await F(p).locator('h1').click(); await p.keyboard.press('Control+d'); await p.keyboard.press('Control+s'); await p.waitForTimeout(600);
    ok('outra página intacta', (await read(p, 'sobre.html')) === site['sobre.html']); ok('sem arquivos a mais', (await read(p, 'sitemap.xml')) === null && (await read(p, 'pastaviva/site.json')) === null && !(await read(p, 'index.html')).includes('og:title'));
  });

  test('idiomas', async (p) => {
    await p.addInitScript(() => { window.Translator = { availability: async () => 'available', create: async () => ({ translate: async (t) => `[en] ${t}`, destroy() {} }) }; }); await p.reload();
    await openSite(p, site); await aba(p, 'Idiomas'); await p.locator('.soma select').selectOption('en'); await p.locator('.lancar button', { hasText: /Traduzir \d+ textos/ }).click(); await p.locator('.lancar').getByText('Tudo traduzido.').waitFor();
    await p.screenshot({ path: `${shots}/mundo-idiomas.png` });
    await p.locator('.lancar button', { hasText: 'Abrir a página em' }).click(); await F(p).locator('html[lang=en]').waitFor({ state: 'attached' }); const h1 = F(p).locator('h1');
    ok('página traduzida', (await h1.innerText()) === '[en] Pão quente às [en] seis', await h1.innerText()); ok('imagem vem da pasta de cima', (await read(p, 'x')) === null && (await p.evaluate(() => __pastaviva.folder.textNow('en/index.html'))).includes('src="../fotos/pao.png"'));
    await h1.locator('b').dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Hot bread at six'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await F(p).locator('a[href="sobre.html"]').dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('About us'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.evaluate(() => 0); await p.keyboard.press('Control+s'); await p.waitForTimeout(900);
    const en = await read(p, 'en/index.html'), pt = await read(p, 'index.html');
    ok('link fica no mesmo idioma', en.includes('href="sobre.html"') && !!(await read(p, 'en/sobre.html')), en);
    ok('seletor de idiomas nas duas', pt.includes('href="en/index.html"') && en.includes('href="../index.html"') && en.includes('English'), pt);
  });
  test('texto mudado na tradução fica', async (p) => {
    await openSite(p, { ...site, 'pastaviva/site.json': '{"idiomas":["en"],"endereco":"https://a.com"}', 'pastaviva/idiomas/en.json': '{"Sobre nós":"About"}' });
    await F(p).locator('h1').click(); await p.keyboard.press('Control+d'); await p.keyboard.press('Control+z'); await p.waitForTimeout(300); await p.keyboard.press('Control+s'); await p.waitForTimeout(800);
    ok('hreflang nas duas línguas', (await read(p, 'index.html')).includes('hreflang="en" href="https://a.com/en/"') && (await read(p, 'en/sobre.html')).includes('hreflang="x-default" href="https://a.com/sobre.html"'));
    await p.locator('#bar select').first().selectOption('en/sobre.html'); await F(p).locator('text=About').waitFor(); await F(p).locator('h1').dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Our story'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.keyboard.press('Control+s'); await p.waitForTimeout(900);
    ok('entrou no dicionário', (await read(p, 'pastaviva/idiomas/en.json')).includes('"Sobre nós": "Our story"'), await read(p, 'pastaviva/idiomas/en.json')); ok('e na página', (await read(p, 'en/sobre.html')).includes('<h1>Our story</h1>'), await read(p, 'en/sobre.html'));
  });

  test('loja', async (p) => {
    await openSite(p, {}); await block(p, 'Vitrine').click(); await p.waitForTimeout(400); await F(p).locator('[data-p=nome]').first().click(); await p.click('#right >> text=Conteúdo');
    const c = (n) => p.locator('#right label.field', { hasText: n }).locator('input').first(); await c('Nome').fill('Pão de queijo'); await c('Nome').press('Tab'); await p.waitForTimeout(200); await c('Preço').fill('1250,5'); await c('Preço').press('Tab'); await p.waitForTimeout(200); await c('Opções para escolher').fill('Pequeno, Grande +10'); await c('Opções para escolher').press('Tab'); await p.waitForTimeout(300);
    ok('preço formatado', (await F(p).locator('[data-p=preco]').first().innerText()) === 'R$ 1.250,50', await F(p).locator('[data-p=preco]').first().innerText());
    await p.click('text=Configurar a loja'); await poe(p, 'WhatsApp', '(41) 99876-5432'); await poe(p, 'Chave Pix', '41998765432'); await poe(p, 'Nome de quem recebe', 'Aurora Pães'); await poe(p, 'Cidade', 'Curitiba'); await poe(p, 'Taxa de entrega', '12'); await poe(p, 'Grátis a partir de', '2000');
    await p.locator('.lancar').getByText('Novo cupom').click(); await p.locator('.lancar .linha input').first().fill('PRIMEIRA'); await p.locator('.lancar .linha input').first().press('Tab'); await p.waitForTimeout(200); await p.screenshot({ path: `${shots}/mundo-loja.png` });
    await p.locator('.lancar').getByText('Testar a compra').click(); await V(p).locator('[data-comprar]').nth(1).waitFor(); await V(p).locator('[data-comprar]').nth(1).click(); await V(p).locator('pastaviva-pedido dialog h2').waitFor(); ok('loja roda na visualização', true); await p.keyboard.press('Escape'); await p.click('text=Voltar a editar');
    await p.keyboard.press('Control+s'); await p.waitForTimeout(900); const [s, u] = await servir(p), ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), w = await ctx.newPage(), erros = []; w.on('pageerror', (e) => erros.push(e.message)); w.setDefaultTimeout(6000);
    await w.addInitScript(() => { window.abertos = []; window.open = (x) => { window.abertos.push(x); }; }); await w.goto(u);
    await w.locator('[data-comprar]').first().click(); ok('pede para escolher a opção', (await w.locator('pastaviva-pedido li').count()) === 0);
    await w.locator('select[data-p=opcoes]').selectOption({ index: 2 }); ok('preço acompanha a opção', /1\.260,50/.test(await w.locator('[data-p=preco]').first().innerText())); await w.locator('[data-comprar]').first().click();
    const g = w.locator('pastaviva-pedido'); ok('total com entrega', /1\.272,50/.test(await g.locator('#total').innerText()), await g.locator('#total').innerText()); await w.screenshot({ path: `${shots}/loja-celular.png` });
    await g.getByLabel('Aumentar: Pão de queijo').click(); ok('entrega grátis acima do valor', /2\.521,00/.test(await g.locator('#total').innerText()), await g.locator('#total').innerText());
    await g.getByLabel('Cupom').fill('primeira'); await g.getByText('Aplicar').click(); ok('cupom de 10%', /2\.268,90/.test(await g.locator('#total').innerText()), await g.locator('#total').innerText());
    await g.getByLabel('Seu nome').fill('Bia'); await g.getByLabel('Endereço de entrega').fill('Rua A, 10'); await g.getByText('Enviar pedido pelo WhatsApp').click();
    const z = decodeURIComponent((await w.evaluate(() => abertos[0])) || ''); ok('pedido escrito no WhatsApp', z.startsWith('https://wa.me/5541998765432?text=') && z.includes('2x Pão de queijo (Grande)') && z.includes('Rua A, 10') && /2\.268,90/.test(z), z);
    await g.getByText('Pagar com Pix').click(); const cod = await g.locator('code').innerText(); ok('Pix com valor e chave', cod.startsWith('000201') && cod.includes('0114+5541998765432') && cod.includes('54072268.90') && cod.includes('5911Aurora Paes') && /6304[0-9A-F]{4}$/.test(cod), cod); await w.screenshot({ path: `${shots}/loja-pix.png` });
    await w.reload(); ok('pedido continua depois de recarregar', /\(2\)/.test(await g.locator('.f').innerText())); ok('dados do produto para o Google', (await w.locator('script[type="application/ld+json"]').innerText()).includes('"price":"1250.50"')); ok('loja sem erros', !erros.length, erros.join()); await ctx.close(); s.close();
  });
  test('loja com coleção', async (p) => {
    await openSite(p, { 'index.html': '<!DOCTYPE html><html lang="pt-BR"><head><title>Ateliê</title></head><body><main><h1>Oi</h1></main></body></html>' });
    await p.click('#left >> role=tab[name="Dados"]'); await p.locator('.prontas button', { hasText: 'Produtos' }).click(); await p.locator('.colec').waitFor(); await p.waitForTimeout(700);
    const salva = async () => { await p.keyboard.press('Control+s'); await p.waitForFunction(() => document.querySelector('#bar .primary').disabled); await p.waitForTimeout(500); }; await salva();
    const d = JSON.parse(await read(p, 'dados/produtos.json')), [a, b] = d.itens; a.opcoes = 'P, M, G +10,50'; b.esgotado = true;
    await p.evaluate((t) => __pastaviva.folder.setText('dados/produtos.json', t), JSON.stringify(d)); await salva(); await p.evaluate(() => disk.write('dados/produtos.json', __pastaviva.folder.textNow('dados/produtos.json'))); await p.reload();
    await p.evaluate(async () => { const r = await navigator.storage.getDirectory(), dir = await r.getDirectoryHandle('loja'); window.disk = { dir, async read(f) { let x = dir; const l = f.split('/'); for (const y of l.slice(0, -1)) x = await x.getDirectoryHandle(y); return (await (await x.getFileHandle(l.at(-1))).getFile()).text(); } }; window.showDirectoryPicker = async () => dir; });
    await p.click('#open'); await p.waitForSelector('.ready #bar select'); await p.waitForTimeout(500); await F(p).locator('h1').first().dblclick(); await p.keyboard.type(' '); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await salva();
    const pag = `produtos/${a.endereco}.html`, h = await read(p, pag);
    ok('página do produto tem botão, opções e motor da loja', h.includes('data-comprar') && h.includes('data-opcoes="P, M, G +10,50"') && h.includes('pastaviva/loja.js') && !h.includes('data-liga'), h.slice(0, 2500)); ok('Google recebe o produto', h.includes('"@type":"Product"'), h.slice(0, 1500));
    await F(p).locator('h1').first().dblclick(); await p.keyboard.type('x'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const m0 = await p.evaluate((f) => __pastaviva.folder.files.get(f).mtime, pag); await p.waitForTimeout(50); await salva(); ok('página que não mudou não é gravada de novo', (await p.evaluate((f) => __pastaviva.folder.files.get(f).mtime, pag)) === m0);
    const [s, u] = await servir(p), w = await browser.newPage(); w.setDefaultTimeout(6000); await w.goto(u + pag); await w.locator('select[data-p=opcoes]').first().selectOption({ index: 3 }); await w.locator('[data-comprar]').first().click();
    ok('compra com a opção escolhida', /139,50/.test(await w.locator('pastaviva-pedido #total').innerText()), await w.locator('pastaviva-pedido #total').innerText()); await w.goto(u + 'catalogo.html'); await w.waitForTimeout(400); await w.screenshot({ path: `${shots}/loja-colecao.png` });
    ok('esgotado não vende', (await w.locator('[data-comprar][aria-disabled=true]').count()) === 1); await w.close(); s.close();
  });
  test('pix e preços', async (p) => {
    const { crc16, lerChave } = await import('../../src/site/pix.js'), { lerPreco } = await import('../../src/site/preco.js');
    ok('CRC do padrão', crc16('123456789') === '29B1'); ok('tipos de chave', lerChave('529.982.247-25')[1] === 'CPF' && lerChave('11987654321')[0] === '+5511987654321' && lerChave('A@b.com')[0] === 'a@b.com' && lerChave('11.222.333/0001-81')[1] === 'CNPJ' && lerChave('oi')[0] === '');
    ok('preços', [['R$ 1.249,90', 1249.9], ['$1,249.90', 1249.9], ['1.249', 1249], ['49', 49], ['49,9', 49.9], ['grátis', null]].every(([t, v]) => lerPreco(t) === v)); await p.waitForTimeout(1);
  });

  test('cookies', async (p) => {
    await openSite(p, site); await aba(p, 'Visitas'); await poe(p, 'Google Analytics', 'errado'); ok('recusa código errado', (await p.locator('#toast').innerText()).includes('formato')); await poe(p, 'Google Analytics', 'g-abc1234567'); await p.keyboard.press('Escape'); await p.keyboard.press('Control+s'); await p.waitForTimeout(800);
    const [s, u] = await servir(p), ctx = await browser.newContext(), w = await ctx.newPage(), idas = []; await ctx.route(/googletagmanager/, (r) => { idas.push(r.request().url()); r.fulfill({ body: '', contentType: 'text/javascript' }); }); await w.addInitScript(() => { window.pvTeste = 1; }); await w.goto(u); const a = w.locator('pastaviva-cookies');
    await a.getByText('Recusar').waitFor(); await w.screenshot({ path: `${shots}/cookies.png` }); await a.getByText('Recusar').click(); await w.reload(); await w.waitForTimeout(300); ok('recusou: nada carrega e não pergunta de novo', !idas.length && !(await a.count()));
    await w.evaluate(() => localStorage.clear()); await w.reload(); await a.getByText('Aceitar').click(); await w.waitForTimeout(300); ok('aceitou: mede', idas.length === 1 && idas[0].includes('G-ABC1234567'), idas.join()); await ctx.close(); s.close();
  });

  /* ---------- publicar ---------- */
  const foto = (p) => p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1800; c.height = 1200; const g = c.getContext('2d'), d = g.createImageData(1800, 1200); for (let i = 0; i < d.data.length; i += 4) { const x = (i / 4) % 1800, y = i / 7200; d.data[i] = x / 8 + Math.random() * 14; d.data[i + 1] = y / 6; d.data[i + 2] = 90; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); await disk.write('fotos/pao.png', await new Promise((ok) => c.toBlob(ok, 'image/png'))); });
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
  const imita = (p, host, fn) => p.route(`https://${host}/**`, async (r) => { const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-headers': 'authorization,content-type,x-vercel-digest,accept' } }); const u = new URL(q.url()), x = (await fn(q.method(), u.pathname, q, u)) || [404, {}]; return r.fulfill({ status: x[0], headers: cors, body: JSON.stringify(x[1]) }); });
  const entra = async (p, nome, chave = 'chave-de-teste') => { await p.click('#bar .publica'); await p.locator('.lugar', { hasText: nome }).click(); await p.locator('.lancar input[type=password]').fill(chave); await p.locator('.lancar button', { hasText: 'Conectar' }).click(); await p.locator('.lancar').getByText('Publicar agora').waitFor(); };

  test('publicar na Vercel', async (p) => {
    const tem = new Map(); let deploy, projeto = false, vezes = 0;
    await imita(p, 'api.vercel.com', (m, c, q) => {
      if (q.headers().authorization !== 'Bearer chave-de-teste') return [403, { error: { message: 'Not authorized', invalidToken: true } }];
      if (c === '/v2/user') return [200, { user: { username: 'ana' } }]; if (c === '/v2/teams') return [200, { teams: [] }];
      if (m === 'GET' && c.startsWith('/v9/projects/') && !c.endsWith('/domains')) return projeto ? [200, { id: 'prj_1', name: 'aurora' }] : [404, {}]; if (m === 'POST' && c === '/v11/projects') { projeto = true; return [200, { id: 'prj_1', name: q.postDataJSON().name }]; }
      if (c.endsWith('/domains')) return [200, { domains: [{ name: 'aurora-ana.vercel.app', verified: true }] }];
      if (c === '/v2/files') { const b = q.postDataBuffer() || Buffer.alloc(0), d = q.headers()['x-vercel-digest']; if (sha(b) !== d) return [400, { error: { message: 'digest errado' } }]; tem.set(d, b); return [200, {}]; }
      if (m === 'POST' && c === '/v13/deployments') { vezes++; const d = q.postDataJSON(), missing = d.files.map((f) => f.sha).filter((x) => !tem.has(x)); if (missing.length) return [400, { error: { code: 'missing_files', message: 'Missing files', missing } }]; deploy = d; return [200, { id: 'dpl_1', readyState: 'QUEUED' }]; }
      return c === '/v13/deployments/dpl_1' ? [200, { id: 'dpl_1', readyState: 'READY' }] : null;
    });
    await openSite(p, { ...site, 'velho/pagina.html': '<h1>velha</h1>', 'pastaviva/site.json': '{"redirecionar":[{"de":"/antigo","para":"/sobre.html"}]}' }); await foto(p); await p.evaluate(() => dispatchEvent(new Event('focus'))); await p.waitForTimeout(500);
    await p.click('#bar .publica'); await p.screenshot({ path: `${shots}/mundo-publicar.png` }); await p.locator('.lugar', { hasText: 'Vercel' }).click(); await p.locator('.lancar input[type=password]').fill('ruim'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); ok('chave errada é explicada', (await p.locator('.lancar .erro').innerText()).includes('chave não foi aceita'));
    await p.locator('.lancar input[type=password]').fill('chave-de-teste'); await p.keyboard.press('Enter'); await p.locator('.nomeia input').fill('Aurora'); await p.screenshot({ path: `${shots}/mundo-chave.png` }); await p.locator('.lancar').getByText('Publicar agora').click(); await p.locator('.noar').waitFor({ timeout: 20000 }); await p.locator('.noar .acoes').waitFor({ timeout: 20000 }); await p.waitForTimeout(300); await p.screenshot({ path: `${shots}/mundo-no-ar.png` });
    const nomes = deploy.files.map((f) => f.file), le = (n) => tem.get(deploy.files.find((f) => f.file === n)?.sha)?.toString() || '';
    ok('endereço certo', (await p.locator('.noar .grande').innerText()) === 'aurora-ana.vercel.app'); ok('não envia segredos nem arquivos do editor', !nomes.some((n) => /\.env|package\.json|versoes|originais|site\.json$/.test(n)), nomes.join());
    ok('página já sai com o endereço', le('index.html').includes('rel="canonical" href="https://aurora-ana.vercel.app/"') && nomes.includes('sitemap.xml'), le('index.html')); ok('imagem leve em vários tamanhos', /srcset="pastaviva\/img\/fotos-pao-480\.webp 480w, .*1800w"/.test(le('index.html')) && nomes.includes('pastaviva/img/fotos-pao-960.webp'), le('index.html'));
    ok('redirecionamento', JSON.parse(le('vercel.json')).redirects[0].destination === '/sobre.html'); ok('sem construir nada', deploy.projectSettings.framework === null && deploy.target === 'production');
    ok('chave não vai para a pasta', !(await p.evaluate(async () => { let t = ''; for (const [n] of __pastaviva.folder.files) t += (await disk.read(n)) || ''; return t; })).includes('chave-de-teste')); ok('pasta fica com as imagens originais', (await read(p, 'index.html')).includes('src="fotos/pao.png"') && !(await read(p, 'index.html')).includes('srcset')); ok('lembra onde publicou', (await read(p, 'pastaviva/site.json')).includes('"provedor": "vercel"'));
    const n = tem.size, v = vezes; await p.locator('.noar').getByText('Publicar mudanças').click(); await p.waitForFunction(() => document.querySelector('.andando')); await p.locator('.noar .acoes').waitFor({ timeout: 20000 }); ok('segunda vez não reenvia o que já está lá', tem.size - n <= 2 && vezes > v, `${tem.size - n}`);
    await p.keyboard.press('Escape'); await p.evaluate(() => { __pastaviva.folder.setAside('velho/pagina.html'); }); await p.click('#bar .publica'); await p.locator('.avisos', { hasText: 'velho/pagina.html' }).waitFor(); ok('avisa de página que sumiu', true);
  });
  test('publicar na Netlify', async (p) => {
    const tem = new Map(); let mani, existe = null;
    await imita(p, 'api.netlify.com', (m, c, q) => { c = c.replace('/api/v1', '');
      if (c === '/user') return [200, { full_name: 'Ana' }]; if (m === 'GET' && c === '/sites') return [200, existe ? [existe] : []]; if (m === 'POST' && c === '/sites') return [201, (existe = { id: 's1', name: q.postDataJSON().name, ssl_url: `https://${q.postDataJSON().name}.netlify.app`, admin_url: 'https://app.netlify.com/sites/x' })];
      if (c === '/sites/s1/deploys') { mani = q.postDataJSON().files; return [200, { id: 'd1', state: 'preparing' }]; }
      if (m === 'PUT') { const n = decodeURIComponent(c.replace('/deploys/d1/files', '')), b = q.postDataBuffer() || Buffer.alloc(0); if (mani[n] !== sha(b)) return [422, { message: 'sha errado ' + n }]; tem.set(sha(b), b); return [200, {}]; }
      const falta = [...new Set(Object.values(mani))].filter((x) => !tem.has(x)); return [200, { id: 'd1', state: falta.length ? 'prepared' : 'ready', required: falta }];
    });
    await openSite(p, { ...site, 'pastaviva/site.json': '{"redirecionar":[{"de":"antigo","para":"index.html"}]}' }); await entra(p, 'Netlify'); await p.locator('.nomeia input').fill('padaria-aurora'); await p.locator('.lancar').getByText('Publicar agora').click(); await p.locator('.noar .acoes').waitFor({ timeout: 20000 });
    ok('no ar na Netlify', (await p.locator('.noar .grande').innerText()) === 'padaria-aurora.netlify.app'); ok('tudo enviado', Object.values(mani).every((x) => tem.has(x)) && !!mani['/index.html'] && !mani['/.env']); ok('redirecionamento', tem.get(mani['/_redirects']).toString().includes('/antigo / 301!'));
  });
  test('publicar no GitHub', async (p) => {
    const blobs = new Map(); let arvore, commit, ramo = null, pages = false, criado = null;
    await imita(p, 'api.github.com', (m, c, q) => {
      const b = () => q.postDataJSON(), R = '/repos/ana/aurora'; if (c === '/user') return [200, { login: 'ana' }]; if (c === '/user/repos') { criado = b(); return [201, { full_name: 'ana/aurora', name: 'aurora', owner: { login: 'ana' } }]; } if (!criado) return [404, { message: 'Not Found' }];
      if (c === R) return [200, { full_name: 'ana/aurora', name: 'aurora', owner: { login: 'ana' } }]; if (c === `${R}/git/ref/heads/gh-pages`) return ramo ? [200, { object: { sha: ramo } }] : [404, {}];
      if (c === `${R}/git/blobs`) { const d = Buffer.from(b().content, 'base64'), s = sha(Buffer.concat([Buffer.from(`blob ${d.length}\0`), d])); blobs.set(s, d); return [201, { sha: s }]; }
      if (m === 'POST' && c === `${R}/git/trees`) { arvore = b().tree; return arvore.every((x) => blobs.has(x.sha)) ? [201, { sha: 't1' }] : [422, { message: 'blob que não existe' }]; } if (m === 'POST' && c === `${R}/git/commits`) { commit = b(); return [201, { sha: 'c1' }]; }
      if (c === `${R}/git/refs`) { ramo = b().sha; return [201, {}]; } if (c === `${R}/pages`) { if (m === 'POST') { pages = b(); return [201, {}]; } return pages ? [200, { html_url: 'https://ana.github.io/aurora/' }] : [404, {}]; } return c.endsWith('/builds/latest') ? [200, { commit: 'c1', status: 'built' }] : null;
    });
    await openSite(p, { ...site, '404.html': '<!DOCTYPE html><html><head><title>Ops</title></head><body><h1>Ops</h1></body></html>', 'pastaviva/site.json': '{"redirecionar":[{"de":"/antigo","para":"/sobre.html"}]}' }); await entra(p, 'GitHub'); await p.locator('.nomeia input').fill('aurora'); await p.locator('.lancar').getByText('Publicar agora').click(); await p.locator('.noar .acoes').waitFor({ timeout: 25000 });
    const le = (n) => blobs.get(arvore.find((x) => x.path === n)?.sha)?.toString() || ''; ok('no ar no GitHub Pages', (await p.locator('.noar .grande').innerText()) === 'ana.github.io/aurora'); ok('ramo próprio, sem tocar no principal', pages.source.branch === 'gh-pages' && commit.parents.length === 0 && ramo === 'c1');
    ok('desvio por página', le('antigo/index.html').includes('url=https://ana.github.io/aurora/sobre.html'), le('antigo/index.html')); ok('página de erro sabe onde o site começa', le('404.html').includes('<base href="/aurora/">'), le('404.html')); ok('não envia segredos', !arvore.some((x) => x.path === '.env'));
  });
};
