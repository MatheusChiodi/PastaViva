export default ({ test, ok, openSite, F, css, read, block, setRow, row }) => {
  const loja = {
    'index.html': '<!DOCTYPE html><html><head><title>Loja</title><link rel="stylesheet" href="css/site.css"></head><body><header><h1>Loja da Ana</h1></header><main><p class="aviso">Aberta hoje</p><a class="btn" href="#">Comprar</a></main></body></html>',
    'sobre.html': '<!DOCTYPE html><html><head><title>Sobre</title><link rel="stylesheet" href="css/site.css"></head><body><main><h1>Sobre</h1></main></body></html>',
    'css/site.css': ':root{--marca:#c02030}\nbody{background:#fffdf5;color:#222;font-family:Arial, sans-serif}\nh1{font-family:Georgia, serif;color:var(--marca)}\n.btn{background:#c02030;color:#fff;padding:9px}',
  };
  const abrirTema = (p) => p.click('#left >> role=tab[name="Tema"]');
  test('tema em site que já existe', async (p) => {
    await openSite(p, loja); await abrirTema(p);
    await p.click('[title="Usar o tema Prancha"]'); await p.waitForTimeout(700);
    const corpo = F(p).locator('body'), btn = F(p).locator('.btn');
    ok('fundo segue o tema', (await css(corpo, 'background-color')) === 'rgb(23, 70, 162)', await css(corpo, 'background-color'));
    ok('botão usa o destaque e o texto dele', (await css(btn, 'background-color')) === 'rgb(255, 225, 77)' && (await css(btn, 'color')) === 'rgb(18, 48, 110)', await css(btn, 'color'));
    ok('título usa a fonte do tema', (await css(F(p).locator('h1'), 'font-family')).includes('Saira'));
    await p.click('[title="Usar o tema Azulejo"]'); await p.waitForTimeout(400); ok('troca de uma vez', (await css(corpo, 'background-color')) === 'rgb(248, 251, 254)');
    await p.keyboard.press('Control+s'); await p.waitForTimeout(700);
    const c = await read(p, 'css/site.css'), sobre = await read(p, 'sobre.html'), st = await read(p, 'pastaviva/estilos.css');
    ok('guarda a cor antiga como reserva', c.includes('var(--tema-fundo, #fffdf5)') && c.includes('var(--tema-destaque, #c02030)'), c);
    ok('outras páginas recebem o tema', sobre.includes('pastaviva/estilos.css') && sobre.includes('data-tema'), sobre);
    ok('fontes no começo do CSS', st.replace(/\/\*[\s\S]*?\*\//, '').trim().startsWith('@import url("https://fonts.googleapis.com'), st.slice(0, 300));
    ok('original guardado', (await read(p, 'pastaviva/originais/css/site.css')) === loja['css/site.css']);
    await p.locator('.painel-tema').getByText('Tirar o tema').click(); await p.waitForTimeout(700);
    ok('tirar devolve o visual de antes', (await css(corpo, 'background-color')) === 'rgb(255, 253, 245)' && (await css(btn, 'background-color')) === 'rgb(192, 32, 48)');
    await p.keyboard.press('Control+z'); await p.waitForTimeout(600); ok('desfazer traz o tema de volta', (await css(corpo, 'background-color')) === 'rgb(248, 251, 254)');
  });
  test('tema ajustes', async (p) => {
    await openSite(p, {}); await block(p, 'Produtos e serviços').click(); await F(p).locator('[data-secao]').waitFor(); await abrirTema(p); await p.click('[title="Usar o tema Crachá"]'); await p.waitForTimeout(500);
    const h2 = F(p).locator('h2'), cart = F(p).locator('[data-p=item]').first();
    ok('bloco pronto segue o tema', (await css(cart, 'border-radius')) === '20px' && (await css(h2, 'font-family')).includes('Bricolage'));
    await p.locator('.desliza', { hasText: 'Cantos' }).locator('input').fill('40'); await p.waitForTimeout(250); ok('cantos mudam na hora', (await css(cart, 'border-radius')) === '40px');
    await p.locator('.papel', { hasText: 'Fundo' }).locator('input').fill('#101010'); await p.waitForTimeout(250); ok('avisa quando fica difícil de ler', (await p.locator('.papel .selo.ruim').count()) > 0);
    for (let i = 0; i < 12; i++) { await p.getByRole('button', { name: 'Sortear' }).click(); await p.waitForTimeout(60); const r = await p.locator('.papel .selo.ruim').count(); if (r) { ok('sorteio legível', false, `${i}: ${await p.locator('.papeis').innerText()}`); break; } } ok('sorteio sempre legível', true);
    const foto = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 90; c.height = 60; const g = c.getContext('2d'); g.fillStyle = '#f2d9b0'; g.fillRect(0, 0, 90, 60); g.fillStyle = '#1d3b5a'; g.fillRect(0, 0, 30, 60); g.fillStyle = '#d2452e'; g.fillRect(60, 20, 20, 20); return c.toDataURL().split(',')[1]; });
    const c = p.waitForEvent('filechooser'); await p.getByText('Tirar de uma foto').click(); await (await c).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(foto, 'base64') }); await p.waitForSelector('.da-foto'); ok('foto vira tema legível', (await p.locator('.da-foto i').count()) >= 3 && !(await p.locator('.papel .selo.ruim').count()));
    await F(p).locator('h2').click(); await p.click('#right >> text=Estilo'); await row(p, 'Cor', 'Texto').locator('.cores-tema button').nth(5).click(); await p.waitForTimeout(150);
    ok('cor do tema em um elemento', (await css(h2, 'color')) === (await F(p).locator('html').evaluate((e) => { const d = e.ownerDocument.createElement('i'); d.style.color = 'var(--tema-destaque)'; e.append(d); const v = getComputedStyle(d).color; d.remove(); return v; })));
    await p.keyboard.press('Control+s'); await p.waitForTimeout(500); await p.evaluate(() => location.reload()); await p.waitForTimeout(300);
  });
  test('modelos', async (p) => {
    await p.locator('.folha').first().waitFor(); ok('nove modelos na tela inicial', (await p.locator('.folha').count()) === 9);
    await p.locator('.folha').first().click({ position: { x: 120, y: 22 } }); await p.locator('.previa').getByText('Usar este modelo').click(); await p.waitForSelector('.ready #bar select'); await p.waitForTimeout(600);
    await p.click('#left >> role=tab[name="Tema"]'); await p.click('[title="Usar o tema Sonora"]'); await p.waitForTimeout(500); ok('título cabe em fonte larga', await F(p).locator('h1').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right < innerWidth * 0.6));
    await p.click('button.juntar'); await p.waitForTimeout(1500); ok('três telas usam o tema trocado', await p.evaluate(() => [...document.querySelectorAll('#stage iframe')].filter((f) => f.contentDocument?.querySelector('h1')).map((f) => f.contentWindow.getComputedStyle(f.contentDocument.body).backgroundColor).every((c, i, l) => l.length >= 3 && c === 'rgb(243, 166, 255)')));
    await p.click('button.juntar'); await p.waitForTimeout(300); await p.click('#left >> role=tab[name="Tema"]'); await p.click('[title="Usar o tema Cartaz"]'); await p.waitForTimeout(300); await p.click('#left >> role=tab[name="Adicionar"]');
    ok('modelo aberto para editar', (await F(p).locator('h1').innerText()).startsWith('Tomate'));
    await F(p).locator('h1').click(); await setRow(p, 'Texto', 'Tamanho', '61'); ok('modelo é editável', (await css(F(p).locator('h1'), 'font-size')) === '61px');
    await p.evaluate(async () => { const r = await navigator.storage.getDirectory(), d = await r.getDirectoryHandle('nova', { create: true }); window.nova = d; window.showDirectoryPicker = async () => d; });
    await p.click('text=Salvar em pasta'); await p.waitForTimeout(700);
    ok('grava em uma pasta nova', await p.evaluate(async () => (await (await (await nova.getFileHandle('index.html')).getFile()).text()).includes('Mercadinho')));
    await p.click('#left >> text=Página nova com um modelo'); await p.locator('.cartao', { hasText: 'Cordel' }).click(); await p.locator('.previa').getByText('Usar este modelo').click(); await p.click('text=Manter o tema do site'); await p.waitForTimeout(700);
    ok('modelo segue o tema do site', (await css(F(p).locator('body'), 'background-color')) === 'rgb(255, 212, 0)' && (await p.locator('#bar select').inputValue()) === 'cordel.html');
  });
  test('todos os modelos abrem', async (p) => {
    for (const n of ['Azulejo', 'Prancha', 'Preamar', 'Vitrola', 'Crachá', 'Cordel']) {
      await p.locator('.folha', { hasText: n }).click({ position: { x: 120, y: 22 } }); await p.waitForFunction(() => document.querySelector('.previa iframe')?.srcdoc?.length > 1000); const f = p.frameLocator('.previa iframe'); await f.locator('h1').waitFor(); await p.waitForTimeout(500);
      const r = await f.locator('html').evaluate((e) => ({ sobra: e.scrollWidth - innerWidth, solto: /\$[a-z]|undefined|NaN/.test(e.querySelector('body').innerHTML + [...e.ownerDocument.querySelectorAll('style')].map((s) => s.textContent).join('')) }));
      ok(`${n} sem rolagem de lado e sem marca solta`, r.sobra <= 0 && !r.solto, JSON.stringify(r)); await p.locator('.previa [title=Fechar]').click();
    }
  });
  test('meus blocos', async (p) => {
    await openSite(p, { 'index.html': '<!DOCTYPE html><html><head></head><body><header><a href="sobre.html">Marca</a></header><main><section><h2>Oferta</h2></section></main></body></html>', 'sub/dois.html': '<!DOCTYPE html><html><head></head><body><main><p>Dois</p></main></body></html>' });
    await F(p).locator('h2').click(); await p.click('#right >> text=Estilo'); await setRow(p, 'Texto', 'Tamanho', '55'); await p.locator('#tools [title="Selecionar o que está em volta"]').click();
    await p.locator('#tools [title="Guardar nos meus blocos"]').click(); await p.locator('dialog input').fill('Minha oferta'); await p.click('dialog >> text=Guardar bloco'); await p.waitForSelector('.meu');
    await p.locator('.meu > button').first().click(); await p.waitForTimeout(400); ok('bloco guardado volta com estilo', (await F(p).locator('h2').count()) === 2 && (await css(F(p).locator('h2').last(), 'font-size')) === '55px');
    await F(p).locator('header a').click(); await p.locator('#tools [title="Selecionar o que está em volta"]').click(); await p.click('#right >> text=Conteúdo'); await p.click('text=Usar em todas as páginas'); await p.waitForTimeout(500);
    await p.keyboard.press('Control+s'); await p.waitForTimeout(600); ok('menu foi para a outra página, com endereço certo', (await read(p, 'sub/dois.html')).includes('href="../sobre.html"'), await read(p, 'sub/dois.html'));
    await F(p).locator('header a').dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Marca nova'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('Control+s'); await p.waitForTimeout(600);
    ok('mudança chega à outra página', (await read(p, 'sub/dois.html')).includes('Marca nova'), await read(p, 'sub/dois.html'));
    await p.reload(); await openSite(p, {}); await p.waitForSelector('.meu'); await p.locator('.meu > button').first().click(); await p.waitForTimeout(400); ok('serve em outro site', (await css(F(p).locator('h2'), 'font-size')) === '55px');
  });
};
