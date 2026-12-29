// Seções prontas, troca de desenho, criação do site a partir do nome e visuais prontos.
export default ({ F, V, css, read, block, openSite, ok, test }) => {
  const salvar = async (p) => { await p.keyboard.press('Control+s'); await p.waitForTimeout(100); await p.waitForFunction(() => !__pastaviva.saving && document.querySelector('#bar .primary').disabled); };
  const quieto = (p) => p.waitForTimeout(350);
test('criar-site', async (p) => {
  await p.click('#criar'); await p.fill('.criador .nome', 'Bar do <Zé>'); await p.click('.cr-ramos button[value=restaurante]'); await p.locator('.cr-dois input').first().fill('(11) 91234-5678'); await p.locator('.cr-dois input').first().press('Tab');
  ok('três propostas com temas diferentes', new Set(await p.locator('.cr-legenda strong').allInnerTexts()).size === 3);
  const mini = p.frameLocator('.cr-coluna:nth-child(1) iframe'); await mini.locator('header [data-p=marca]').waitFor(); ok('o nome aparece na proposta', (await mini.locator('header [data-p=marca]').innerText()) === 'Bar do <Zé>');
  const antes = await p.locator('.cr-legenda strong').allInnerTexts(); await p.click('.outras'); ok('outras três mudam', (await p.locator('.cr-legenda strong').allInnerTexts()).join() !== antes.join());
  await p.locator('.cr-legenda button').first().click(); await p.locator('.ready #bar select').waitFor(); await F(p).locator('[data-secao^=rodape]').waitFor();
  ok('site com nove seções', (await F(p).locator('[data-secao]').count()) === 9); ok('WhatsApp vira link', (await F(p).locator('a[href="https://wa.me/5511912345678"]').count()) > 0);
  ok('página enche a área de edição', await p.evaluate(() => innerHeight - document.querySelector('#frame').getBoundingClientRect().bottom < 60));
  ok('sem sobra de atalho no HTML', await p.evaluate(() => { const t = __pastaviva.page.html(); return !/PROPRIA|\$(destaque|texto|fundo)| s="|undefined/.test(t); }));
  const largura = async (w) => { await p.click(`.devices .${w}`); await quieto(p); return F(p).locator('html').evaluate((h) => h.scrollWidth - h.clientWidth); }; ok('cabe no celular', (await largura('celular')) <= 1, String(await largura('celular')));
});
test('redesenhar', async (p) => {
  await openSite(p, {}); ok('página em branco convida', await p.locator('.convite').isVisible());
  await p.locator('.convite button', { hasText: 'Montar por seções' }).click(); await p.locator('.galeria .grupos button', { hasText: 'Produtos' }).click(); await p.locator('.galeria .cartao', { hasText: 'Índice' }).click();
  const sec = F(p).locator('[data-secao^=itens]'); await sec.waitFor(); ok('convite some', !(await p.locator('.convite').count())); ok('página ganhou um tema', await p.evaluate(() => __pastaviva.page.doc.documentElement.hasAttribute('data-tema')));
  const nome = sec.locator('[data-p=nome]').first(); await nome.dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Meu item'); await p.keyboard.press('Escape'); await quieto(p);
  const precos = await sec.locator('[data-p=preco]').allInnerTexts(), qtd = await sec.locator('[data-p=item]').count();
  for (let i = 0; i < 6; i++) { await p.click('.troca [aria-label="Próximo desenho"]'); await quieto(p); ok(`desenho ${i + 1} mantém os itens`, (await sec.locator('[data-p=item]').count()) === qtd && (await sec.locator('[data-p=nome]').first().innerText()) === 'Meu item'); }
  ok('voltou ao primeiro com os preços', (await sec.getAttribute('data-secao')).startsWith('itens/indice') && (await sec.locator('[data-p=preco]').allInnerTexts()).join() === precos.join());
  const bg = await css(sec, 'background-color'); await p.click('.tons [aria-label="Fundo: texto"]'); await quieto(p); ok('cor da seção muda', (await css(sec, 'background-color')) !== bg);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(500); ok('desfaz a cor', (await css(sec, 'background-color')) === bg);
  await salvar(p); const h = await read(p, 'index.html'), c = await read(p, 'pastaviva/estilos.css'), usados = new Set([...h.matchAll(/data-e="(\w+)"/g)].map((m) => m[1])), noCss = new Set([...c.matchAll(/data-e="(\w+)"/g)].map((m) => m[1]));
  ok('estilos dos desenhos antigos não ficam no arquivo', [...noCss].filter((x) => !usados.has(x)).length < 25, String([...noCss].filter((x) => !usados.has(x)).length));
});
test('foto-na-secao', async (p) => {
  await openSite(p, { 'index.html': '<!DOCTYPE html><html><head><title>Loja</title></head><body style="background:#fff;color:#222;font-family:Georgia"><header><b>Loja da Lia</b><nav><a href="#a">Um</a><a href="#b">Dois</a></nav></header><section id="serv"><h2>Serviços</h2><p>Tudo feito aqui.</p><div><div><h3>Corte</h3><p>Rápido</p></div><div><h3>Costura</h3><p>Sob medida</p></div></div></section></body></html>', 'img/b.png': '' });
  await F(p).locator('#serv h2').click(); await p.click('text=Trocar o desenho da seção'); await p.locator('.galeria .cartao', { hasText: 'Cardápio' }).click(); const sec = F(p).locator('#serv[data-secao^=itens]'); await sec.waitFor(); await quieto(p);
  ok('seção de outro site mantém o conteúdo', (await sec.locator('[data-p=nome]').allInnerTexts()).join() === 'Corte,Costura' && (await sec.locator('[data-p=titulo]').innerText()) === 'Serviços');
  ok('sem tema, segue a letra e o fundo do site', /Georgia/.test(await css(sec.locator('[data-p=titulo]'), 'font-family')) && (await css(sec, 'background-color')) === 'rgb(255, 255, 255)', await css(sec.locator('[data-p=titulo]'), 'font-family'));
  await p.evaluate(() => { const s = __pastaviva; s.page.doc.querySelector('[data-p=item]').insertAdjacentHTML('beforeend', '<div data-p="figura"><img src="img/b.png" alt="Minha foto"></div>'); return s.testar.renderFrame(); });
  await F(p).locator('#serv h2').click(); await p.click('.qual'); await p.locator('.galeria .cartao', { hasText: 'Mosaico' }).click(); await F(p).locator('#serv[data-secao^="itens/mosaico"]').waitFor(); ok('a foto vai junto', (await F(p).locator('#serv [data-p=item]:first-child img[alt="Minha foto"]').count()) === 1);
  await p.locator('.troca [aria-label="Desenho anterior"]').click(); await quieto(p); await p.locator('.troca [aria-label="Próximo desenho"]').click(); await quieto(p); ok('a foto volta depois de um desenho sem fotos', (await F(p).locator('#serv img[alt="Minha foto"]').count()) === 1);
});
test('visuais-prontos', async (p) => {
  await openSite(p, { 'index.html': '<!DOCTYPE html><html><head><title>X</title><style>#alta{height:100vh;background:#dde}#pe{height:50vh}</style></head><body style="margin:0"><section id="alta"><h1>Ola mundo</h1><img src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27200%27 height=%27200%27%3E%3Crect width=%27200%27 height=%27200%27 fill=%27teal%27/%3E%3C/svg%3E" alt="Foto" width="200" height="200"></section><section id="pe"><p>fim</p></section></body></html>' });
  ok('site com 100vh próprio continua com uma tela', await p.evaluate(() => { const q = document.querySelector('#frame'), v = q.contentDocument.querySelector('#alta').offsetHeight; return v > 500 && v <= q.contentWindow.innerHeight + 1; }));
  const h1 = F(p).locator('h1'), foto = F(p).locator('#alta img'), usa = async (n) => { await p.locator('.visual-grade button', { hasText: n }).click(); await quieto(p); };
  await h1.click(); await usa('Bloco 3D'); ok('letra ganha relevo', (await css(h1, 'text-shadow')).split('rgb').length > 6);
  await usa('Contorno'); ok('trocar de visual limpa o anterior', (await css(h1, 'text-shadow')) === 'none' && (await css(h1, '-webkit-text-fill-color')) === 'rgba(0, 0, 0, 0)');
  ok('o escolhido fica marcado', (await p.locator('.visual-grade [aria-pressed=true]').innerText()).includes('Contorno'));
  await p.keyboard.press('Control+z'); await p.waitForTimeout(500); ok('um desfazer volta um visual', (await css(h1, 'text-shadow')) !== 'none');
  await h1.click(); await usa('Normal'); ok('normal tira tudo', (await css(h1, 'text-shadow')) === 'none');
  const antes = await css(h1, 'font-family'); await p.click('.fonte-escolha'); const lista = p.locator('.fontes'); await lista.locator('input').fill('bowlby'); await lista.locator('button:visible').hover(); ok('fonte é provada na página', /Bowlby/.test(await css(h1, 'font-family')));
  await p.keyboard.press('Escape'); ok('Esc devolve a fonte', (await css(h1, 'font-family')) === antes && !(await lista.count()));
  await p.click('.fonte-escolha'); await lista.locator('input').fill('bowlby'); await lista.locator('button:visible').click(); await quieto(p); ok('fonte escolhida fica', /Bowlby/.test(await css(h1, 'font-family')));
  await foto.click({ position: { x: 60, y: 104 } }); await quieto(p); await usa('Círculo'); ok('foto recortada', /circle/.test(await css(foto, 'clip-path'))); await p.locator('.visuais summary', { hasText: 'Tratamento' }).click(); await usa('Preto e branco'); ok('tratamento soma com o recorte', /grayscale/.test(await css(foto, 'filter')) && /circle/.test(await css(foto, 'clip-path')));
  await salvar(p); const h = await read(p, 'index.html'), c = await read(p, 'pastaviva/estilos.css'); ok('grava a fonte e o recorte, sem sobras do editor', /family=Bowlby/.test(h) && /clip-path/.test(c) && !/--pv-vh|__pastaviva/.test(h + c) && /100vh/.test(h));
});
};
