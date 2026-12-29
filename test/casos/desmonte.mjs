// Página desmontada em folhas, abertura do exemplo, galeria de movimentos e organização dos painéis.
export default ({ test, ok, openSite, F, V, css, block, read, setRow, shots }) => {
  const PAGE = '<!DOCTYPE html><html><head></head><body style="margin:0;background:#fff"><main><section style="height:500px;background:#dde"><h1 style="margin:0;padding:80px 0 0 80px;width:500px">Título</h1><p style="margin:20px 80px;width:300px">Um texto</p></section><section style="height:900px;background:#edd"><h2 style="margin:0">Fim</h2></section></main></body></html>';
  test('desmontar', async (p) => {
    await openSite(p, { 'index.html': PAGE }); await F(p).locator('h2').click(); await p.keyboard.press('d'); await p.waitForTimeout(1300);
    const n = () => p.locator('.folha3d').count(); ok('uma folha por elemento visível, mais o fundo', (await n()) === 6, String(await n()));
    const z = await p.evaluate(() => [...document.querySelectorAll('.folha3d')].map((x) => +(x.style.transform.match(/translateZ\(([-\d.]+)/)?.[1] || 0))); ok('o que cobre fica mais alto', z[1] > z[0] && z[2] > z[1], z.join());
    const t = p.locator('.folha3d', { hasText: 'Título' }), b = await t.boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(150);
    ok('clicar em uma folha seleciona o elemento', (await p.evaluate(() => __pastaviva.sel?.localName)) === 'h1' && (await t.getAttribute('class')).includes('marcada'), await p.evaluate(([x, y]) => __pastaviva.sel?.localName + ' ' + document.elementFromPoint(x, y)?.outerHTML.slice(0, 200), [b.x + b.width / 2, b.y + b.height / 2]));
    await setRow(p, 'Texto', 'Tamanho', '70'); await p.waitForTimeout(400); ok('a folha acompanha o estilo', (await css(p.locator('.folha3d h1'), 'font-size')) === '70px');
    const antes = await p.locator('.mundo').getAttribute('style'), q = await p.locator('#desmonte').boundingBox(); await p.mouse.move(q.x + 60, q.y + 300); await p.mouse.down(); await p.mouse.move(q.x + 160, q.y + 330, { steps: 4 }); await p.mouse.up(); ok('arrastar gira', (await p.locator('.mundo').getAttribute('style')) !== antes);
    await p.screenshot({ path: `${shots}/desmonte.png` }); await p.locator('#desmonte').focus(); await p.keyboard.press('Escape'); await p.waitForTimeout(1000); ok('Esc monta de volta', (await p.locator('#desmonte').isHidden()) && (await css(p.locator('#frame'), 'opacity')) === '1');
    ok('nada da vista vai para o site', !(await F(p).locator('html').innerHTML()).includes('folha3d'));
  }, { pesado: true });
  test('abertura', async (p) => {
    await p.click('#example'); await p.waitForSelector('body.montando', { timeout: 20000 }); ok('o exemplo chega em folhas', (await p.locator('.folha3d').count()) > 10);
    await p.mouse.click(700, 400); await p.waitForSelector('.passeio'); ok('um clique pula a abertura', await p.locator('#desmonte').isHidden());
    await p.locator('.passeio > button').nth(2).click(); await p.waitForTimeout(2500); ok('o tema troca', (await F(p).locator('html').getAttribute('data-tema')) != null);
    ok('as cenas 3D continuam desenhando', await p.evaluate(() => { const c = [...document.querySelector('#frame').contentDocument.querySelectorAll('canvas')]; return c.length > 0 && c.every((x) => !x.getContext('webgl2').isContextLost()); }));
    await p.locator('.passeio [title=Fechar]').click(); ok('o passeio fecha', (await p.locator('.passeio').count()) === 0);
  }, { pesado: true });
  test('galeria', async (p) => {
    await openSite(p, { 'index.html': PAGE }); await F(p).locator('h1').click(); await p.click('#right >> text=Animação'); const a = p.locator('.amostra[value=crescer]');
    await a.hover(); await p.waitForTimeout(150); ok('o elemento ensaia com o mouse em cima', (await css(F(p).locator('h1'), 'scale')) !== 'none', await css(F(p).locator('h1'), 'scale'));
    await p.mouse.move(700, 500); await p.waitForTimeout(150); ok('e volta como estava', (await css(F(p).locator('h1'), 'scale')) === 'none' && (await F(p).locator('h1').getAttribute('data-motion')) === null);
    await p.click('.jeitos >> text=Com a rolagem'); await p.locator('.amostra[value=paralaxe]').click(); await p.waitForTimeout(200); const m = JSON.parse(await F(p).locator('h1').getAttribute('data-motion')); ok('clicar aplica', m.length === 1 && m[0].on === 'scroll' && m[0].range === 'passagem', JSON.stringify(m));
  });
  test('organizacao', async (p) => {
    await openSite(p, { 'index.html': PAGE }); await p.fill('[aria-label="Buscar bloco"]', 'botao'); ok('busca de blocos ignora acento', (await p.locator('.blocks .grid button:visible').count()) === 1); await p.fill('[aria-label="Buscar bloco"]', '');
    ok('seções prontas têm miniatura', (await block(p, 'Abertura').locator('iframe').count()) === 1);
    await F(p).locator('h1').click(); const nome = p.locator('[data-prop="font-size"] .esfrega'), b = await nome.boundingBox(); await p.mouse.move(b.x + 10, b.y + 8); await p.mouse.down(); await p.mouse.move(b.x + 40, b.y + 8, { steps: 5 }); await p.mouse.up(); ok('arrastar o nome muda o número', (await css(F(p).locator('h1'), 'font-size')) === '62px', await css(F(p).locator('h1'), 'font-size'));
    const pad = p.locator('[data-prop="padding-left"] input'); await pad.fill('33'); await pad.press('Tab'); ok('caixa de espaço', (await css(F(p).locator('h1'), 'padding-left')) === '33px'); await p.locator('.modelo-caixa').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${shots}/organizacao.png` });
    await p.locator('.chip', { hasText: 'Mouse em cima' }).click(); await setRow(p, 'Texto', 'Cor', '#ff0000'); await p.keyboard.press('Control+s'); await p.waitForTimeout(500); ok('mouse em cima vira :hover no arquivo', /:hover[^}]*color: ?#ff0000/.test(await read(p, 'pastaviva/estilos.css')), await read(p, 'pastaviva/estilos.css')); await p.locator('.chip', { hasText: 'Normal' }).click();
    const w = (await p.locator('#stage').boundingBox()).width; await p.click('[title="Esconder o painel"]'); ok('esconder o painel dá espaço', (await p.locator('#stage').boundingBox()).width > w + 200); await p.click('#left >> text=Camadas'); ok('uma aba traz o painel de volta', await p.locator('.layer').first().isVisible());
  });
  test('montar-em-3d', async (p) => {
    await openSite(p, { 'index.html': PAGE.replace('<section style="height:900px', `<div style="height:700px"></div><section id="m" data-fx='[{"type":"montar","amount":160}]' style="height:900px`) });
    await p.click('text=Visualizar'); const h = V(p).locator('#m h2'); await h.waitFor(); await V(p).locator('#m').evaluate((e) => scrollTo(0, e.offsetTop - innerHeight + 200)); await p.waitForTimeout(900); ok('no meio do caminho está em folhas', (await css(h, 'transform')).startsWith('matrix3d'), await css(h, 'transform'));
    await V(p).locator('#m').evaluate((e) => scrollTo(0, e.offsetTop)); await p.waitForTimeout(1800); ok('no fim fica plano', (await css(h, 'transform')) === 'none', await css(h, 'transform'));
  });
};
