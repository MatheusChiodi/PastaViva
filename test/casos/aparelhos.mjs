// PC, tablet e celular juntos, e a revisão que corrige.
export default ({ F, V, css, setRow, read, block, openSite, ok, test, shots }) => {
  const T = (p, d) => p.frameLocator(`.tela[data-d=${d}] iframe`);
  const scroll = (l) => l.locator('html').evaluate(() => Math.round(scrollY));
  const secs = Array.from({ length: 6 }, (_, i) => `<section id="s${i}"><h2>Parte ${i}</h2><div class="g"><p>${'Um texto qualquer que ocupa espaço. '.repeat(8)}</p><p>${'Outro texto para a coluna. '.repeat(10)}</p></div></section>`).join('');
  const longo = { 'index.html': `<!DOCTYPE html><html><head><style>body{margin:0;font-size:18px}section{padding:60px 24px}.g{display:grid;grid-template-columns:1fr 1fr;gap:20px}@media(max-width:640px){.g{grid-template-columns:1fr}}</style></head><body><main>${secs}</main></body></html>` };

  test('juntos', async (p) => {
    await openSite(p, longo); await p.click('.juntar'); await p.waitForTimeout(700);
    const w = async (d) => T(p, d).locator('html').evaluate(() => innerWidth);
    ok('três larguras de verdade', (await w('pc')) === 1440 && (await w('tablet')) === 820 && (await w('celular')) === 390, `${await w('pc')} ${await w('tablet')} ${await w('celular')}`);
    // Editar clicando no celular
    await T(p, 'celular').locator('h2').first().click(); await p.waitForTimeout(200);
    ok('clicar no celular passa a editar o celular', (await p.evaluate(() => __pastaviva.device)) === 'celular' && (await F(p).locator('html').evaluate(() => innerWidth)) === 390);
    const [a, b] = await Promise.all([p.locator('#frame').boundingBox(), p.locator('.tela[data-d=celular] .tela-area').boundingBox()]);
    ok('o editor fica em cima do celular', Math.abs(a.x - b.x) < 1.5 && Math.abs(a.y - b.y) < 1.5 && Math.abs(a.width - b.width) < 1.5 && Math.abs(a.height - b.height) < 1.5, JSON.stringify([a, b]));
    ok('seleção aparece nos outros aparelhos', (await p.locator('.tela[data-d=pc] .tela-sel').isVisible()) && (await p.locator('.tela[data-d=tablet] .tela-sel').isVisible()));
    await setRow(p, 'Texto', 'Tamanho', '20'); await p.waitForTimeout(150);
    ok('ajuste do celular só muda o celular', (await css(T(p, 'celular').locator('h2').first(), 'font-size')) === '20px' && (await css(T(p, 'pc').locator('h2').first(), 'font-size')) !== '20px');
    await p.locator('#right button', { hasText: 'Limpar 1 ajuste do celular' }).click(); await p.waitForTimeout(250);
    ok('limpa os ajustes do aparelho', (await css(T(p, 'celular').locator('h2').first(), 'font-size')) !== '20px');
    // Dois cliques em um aparelho parado abrem o texto
    await T(p, 'tablet').locator('h2').first().dblclick(); await p.waitForTimeout(200); await p.keyboard.press('Control+a'); await p.keyboard.type('Oi tablet');
    ok('digitação aparece ao vivo nos outros', (await T(p, 'pc').locator('h2').first().innerText()) === 'Oi tablet', await T(p, 'pc').locator('h2').first().innerText());
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    // Rolagem na mesma seção, partindo de qualquer aparelho
    const near = async (d) => T(p, d).locator('#s3').evaluate((e) => e.getBoundingClientRect().top / innerHeight);
    const box = await p.locator('.tela[data-d=pc] .tela-area').boundingBox(); await p.mouse.move(box.x + 80, box.y + 80);
    for (let i = 0; i < 40 && (await near('pc')) > 0.35; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(40); }
    await p.waitForTimeout(200); const at = [await near('pc'), await near('tablet'), await near('celular')];
    ok('os três param na mesma seção', at.every((x) => x > -0.35 && x < 0.75), at.join());
    ok('o aparelho em edição acompanha', Math.abs((await scroll(F(p))) - (await scroll(T(p, 'tablet')))) < 3);
    await p.mouse.wheel(0, 99999); await p.waitForTimeout(300);
    const end = async (d) => T(p, d).locator('html').evaluate((e) => Math.round(e.scrollHeight - innerHeight - scrollY)); ok('chegam juntos ao fim', [await end('pc'), await end('tablet'), await end('celular')].every((x) => Math.abs(x) < 3), [await end('pc'), await end('tablet'), await end('celular')].join());
    // Arrastar um bloco para um aparelho parado
    await p.mouse.wheel(0, -99999); await p.waitForTimeout(200); await p.click('text=Blocos e camadas');
    await p.waitForTimeout(200); await block(p, 'Botão').dragTo(p.locator('.tela[data-d=pc] .tela-area'), { targetPosition: { x: 90, y: 30 }, force: true }); await p.waitForTimeout(400);
    ok('bloco solto no PC entra nos três', (await T(p, 'pc').locator('main a').count()) === 1 && (await T(p, 'celular').locator('main a').count()) === 1);
    await p.keyboard.press('Control+z'); await p.waitForTimeout(500); ok('desfazer vale nos três', (await T(p, 'celular').locator('main a').count()) === 0);
    await p.locator('.tela[data-d=celular] select').selectOption('5'); await p.waitForTimeout(200); ok('troca o modelo', (await w('celular')) === 320);
    await p.click('text=Visualizar'); await p.waitForTimeout(500); ok('visualizar funciona com os três abertos', await V(p).locator('h2').first().isVisible()); await p.click('text=Voltar a editar'); await p.waitForTimeout(300);
    await p.click('.juntar'); await p.waitForTimeout(200); ok('volta a um aparelho só', (await p.locator('.tela').count()) === 0 && (await p.locator('#frame').isVisible()));
  });

  const ruim = `<!DOCTYPE html><html><head><style>
    body{margin:0;font:16px/1.5 sans-serif}section{padding:40px 32px}.larga{width:900px;background:#def}.colado{padding:40px 0}
    .cols{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}.mini{font-size:9px}.foto{width:1200px;height:300px}
    .corta{height:30px;overflow:hidden}#forte .preso{font-size:10px!important}.linha{white-space:nowrap}</style></head><body><main>
    <section><h1 style="font-size:90px;margin:0">Um título enorme demais para telas de celular pequenas</h1><p class="mini">Letra miúda que ninguém lê no celular.</p>
    <a href="#" class="t">Ver</a> </section>
    <section><div class="larga">Caixa com largura fixa em pixels</div><img class="foto" alt="foto" src="img/a.png"><p class="linha">${'Texto que não quebra de linha nunca '.repeat(4)}</p></section>
    <section class="colado"><p>Parágrafo encostado na beira da tela do aparelho.</p></section>
    <section><div class="cols">${'<div>Conteúdo de uma coluna com texto suficiente para apertar</div>'.repeat(4)}</div></section>
    <section><div class="corta">${'Frase que some porque a caixa é baixa. '.repeat(6)}</div><form><input name="email" style="font-size:13px"></form></section>
    <section id="forte"><p class="preso">Texto travado por uma regra do próprio site.</p></section></main></body></html>`;

  test('revisao', async (p) => {
    await openSite(p, { 'index.html': ruim, 'css/site.css': '' }); await p.click('.revisar'); await p.waitForSelector('#review .rev-tipo'); await p.waitForTimeout(500);
    const cel = await p.locator('.rev[data-d=celular]').innerText();
    for (const t of ['Vaza para fora da tela', 'Texto cortado', 'Colunas apertadas', 'Difícil de tocar', 'Texto pequeno', 'Campo que dá zoom', 'Título grande demais', 'Texto colado na borda']) ok('encontra: ' + t, cel.includes(t), cel);
    ok('não acusa toque no PC', !(await p.locator('.rev[data-d=pc]').innerText()).includes('Difícil de tocar'));
    await p.screenshot({ path: `${shots}/revisao-antes.png` });
    // Um tipo só
    await p.locator('.rev[data-d=celular] .rev-tipo', { hasText: 'Colunas apertadas' }).locator('summary button').click(); await p.waitForFunction(() => /corrigido/i.test(document.querySelector('#toast').textContent));
    await p.click('.devices .celular'); await p.waitForTimeout(200); ok('colunas viram uma no celular', (await css(F(p).locator('.cols'), 'grid-template-columns')).split(' ').length === 1);
    await p.click('.devices .pc'); await p.waitForTimeout(100); ok('PC segue com quatro', (await css(F(p).locator('.cols'), 'grid-template-columns')).split(' ').length === 4);
    // Tudo
    await p.locator('#review .primary').click(); await p.waitForFunction(() => /precisa/.test(document.querySelector('#toast').textContent), null, { timeout: 25000 }); await p.waitForTimeout(500);
    const rest = await p.locator('#review .rev-tipo summary').allInnerTexts(); ok('sobra só o que o site trava com !important', rest.length > 0 && rest.every((x) => /Texto pequeno/.test(x)), rest.join('|'));
    ok('não oferece de novo o que não resolveu', (await p.locator('#review .primary').count()) === 0 && (await p.locator('#review em', { hasText: 'Precisa de você' }).count()) === 3);
    await p.screenshot({ path: `${shots}/revisao-depois.png` });
    await p.click('.devices .celular'); await p.waitForTimeout(200); ok('nada mais vaza no celular', await F(p).locator('html').evaluate((e) => e.scrollWidth <= innerWidth), await F(p).locator('html').evaluate((e) => e.scrollWidth));
    const tap = await F(p).locator('a.t').boundingBox(); ok('link com 44 px de toque', await F(p).locator('a.t').evaluate((e) => { const r = e.getBoundingClientRect(); return r.width >= 43.5 && r.height >= 43.5; }), JSON.stringify(tap));
    // Ignorar
    await p.locator('.rev[data-d=celular] .rev-tipo summary').first().click(); await p.locator('.rev[data-d=celular] [title=Ignorar]').first().click(); await p.waitForTimeout(150); ok('ignora um problema', await p.locator('text=Mostrar 1 ignorado').isVisible());
    await p.keyboard.press('Control+s'); await p.waitForTimeout(600); const st = await read(p, 'pastaviva/estilos.css'); ok('grava as correções por aparelho', /max-width: 640px[\s\S]*grid-template-columns: minmax\(0, 1fr\)/.test(st), st);
    ok('HTML salvo limpo', !/data-eid|blob:/.test(await read(p, 'index.html')));
    // Uma correção em lote é um passo só no histórico
    await p.click('[title="Fechar revisão"]'); await p.click('[title^="Desfazer"]'); await p.waitForTimeout(600); await p.click('.devices .celular'); await p.waitForTimeout(150); ok('um Ctrl+Z desfaz o lote', await F(p).locator('html').evaluate((e) => e.scrollWidth > innerWidth));
  });

  test('barra', async (p) => {
    await openSite(p, longo);
    for (const w of [1920, 1500, 1200, 1000]) {
      await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(120);
      ok(`botões da barra não se sobrepõem em ${w} px`, await p.evaluate(() => { const r = [...document.querySelectorAll('#bar button, #bar select')].map((b) => b.getBoundingClientRect()); return r.every((a, i) => a.bottom <= 49 && a.right <= innerWidth && r.every((b, j) => i >= j || a.right <= b.left + 1 || b.right <= a.left + 1)); }));
    }
  });

  test('juntos-exemplo', async (p) => {
    await p.click('#example'); await p.waitForSelector('.ready #bar select'); await p.waitForTimeout(800); await p.click('.juntar'); await p.waitForTimeout(6000);
    ok('3D aparece nos outros aparelhos', (await T(p, 'celular').locator('canvas').count()) > 0 && (await T(p, 'tablet').locator('canvas').count()) > 0);
    await p.screenshot({ path: `${shots}/juntos-exemplo.png` });
    await p.click('.revisar'); await p.waitForTimeout(1500); await p.screenshot({ path: `${shots}/juntos-revisao.png` });
    await p.setViewportSize({ width: 1920, height: 1000 }); await p.waitForTimeout(1500); await p.screenshot({ path: `${shots}/juntos-1920.png` });
  }, { pesado: true });
};
