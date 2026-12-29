// Linha do tempo, gravação de movimento e efeitos.
export default ({ test, ok, openSite, F, V, css, block, read, shots }) => {
  const PAGE = '<!DOCTYPE html><html><head></head><body style="margin:0"><main><section style="height:900px"><h1 style="margin:200px 0 0 100px;width:400px">Título</h1><p>Eram 1.250 pessoas</p></section><section style="height:1500px"></section></main></body></html>';
  const motion = (p, sel) => F(p).locator(sel).evaluate((e) => JSON.parse(e.getAttribute('data-motion')));
  test('linha', async (p) => {
    await openSite(p, { 'index.html': PAGE }); await F(p).locator('h1').click(); await p.keyboard.press('t');
    ok('abre com T', await p.locator('#linha').isVisible());
    const ruler = p.locator('#linha .regua'), rb = await ruler.boundingBox(), at = (k) => p.mouse.click(rb.x + rb.width * k, rb.y + 12);
    await p.locator('#linha .gravar').click(); await at(0.998);
    const b = await F(p).locator('h1').boundingBox(), k = b.width / 400;
    await p.mouse.move(b.x + 40, b.y + 10); await p.mouse.down(); await p.mouse.move(b.x + 80, b.y + 20, { steps: 4 }); await p.mouse.move(b.x + 140, b.y + 60, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(150);
    let m = await motion(p, 'h1'); const last = m[0].frames.at(-1), first = m[0].frames[0];
    ok('arrastar grava X e Y no quadro da agulha', m[0].on === 'scroll' && last.at === 100 && Math.abs(+last.x - 100 / k) < 3 && Math.abs(+last.y - 50 / k) < 3 && +first.x === 0, JSON.stringify(m));
    await at(0.5); ok('a agulha mostra o meio do caminho', Math.abs(parseFloat(await css(F(p).locator('h1'), 'translate')) - 50 / k) < 3, await css(F(p).locator('h1'), 'translate'));
    const op = p.locator('#linha .valores label', { hasText: 'Opacidade' }).locator('input'); await op.fill('0,2'); await op.press('Tab'); await p.waitForTimeout(100);
    m = await motion(p, 'h1'); ok('campo cria quadro no meio', m[0].frames.length === 3 && m[0].frames[1].o === 0.2 && m[0].frames[0].o === 1, JSON.stringify(m));
    await p.screenshot({ path: `${shots}/linha.png` });
    const q = await p.locator('#linha .quadro').nth(1).boundingBox(); await p.mouse.move(q.x + 5, q.y + 5); await p.mouse.down(); await p.mouse.move(q.x + 5 + rb.width * 0.2, q.y + 5, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(100);
    m = await motion(p, 'h1'); ok('arrastar o quadro muda o ponto', Math.abs(m[0].frames[1].at - 70) < 3, JSON.stringify(m[0].frames.map((f) => f.at)));
    const r = await p.locator('#linha .barra .r').boundingBox(); await p.mouse.move(r.x + 8, r.y + 9); await p.mouse.down(); await p.mouse.move(r.x + 8 - rb.width * 0.4, r.y + 9, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(100);
    ok('arrastar a borda muda o trecho', Math.abs((await motion(p, 'h1'))[0].to - 60) < 3, JSON.stringify(await motion(p, 'h1')));
    for (let i = 0; i < 4; i++) { await p.keyboard.press('Control+z'); await p.waitForTimeout(350); }
    ok('desfazer volta ao começo', (await F(p).locator('h1').getAttribute('data-motion')) === null);
    await p.keyboard.press('t'); ok('fecha e solta a pose', (await p.locator('#linha').isHidden()) && (await css(F(p).locator('h1'), 'translate')) === 'none');
  });
  test('linha-cena', async (p) => {
    await openSite(p, {}); await block(p, 'Cena presa').click(); await p.waitForTimeout(300); await p.keyboard.press('t'); await p.waitForTimeout(200);
    ok('uma faixa por texto', (await p.locator('#linha .barra').count()) === 3);
    const rb = await p.locator('#linha .regua').boundingBox(); await p.mouse.click(rb.x + rb.width * 0.5, rb.y + 12);
    ok('no meio só o segundo texto aparece', (await F(p).locator('[data-motion]').evaluateAll((l) => l.map((e) => Math.round(getComputedStyle(e).opacity)).join())) === '0,1,0');
    ok('controle flutuante acompanha a agulha', Math.abs(+(await p.locator('#tools input[type=range]').inputValue()) - 50) < 2);
    await p.screenshot({ path: `${shots}/linha-cena.png` });
  });
  test('efeitos', async (p) => {
    await openSite(p, { 'index.html': PAGE }); const fx = (n) => p.locator('.fx button', { hasText: n }).click();
    await F(p).locator('h1').click(); await p.click('#right >> text=Animação'); await fx('Inclinar com o mouse'); await p.waitForTimeout(200);
    await F(p).locator('p').click(); await fx('Contar número'); await p.waitForTimeout(200);
    await p.keyboard.press('Control+s'); await p.waitForTimeout(500); const html = await read(p, 'index.html'); await p.screenshot({ path: `${shots}/fx.png` }); ok('gravou os efeitos e o motor', html.includes('contar') && html.includes('inclinar') && html.includes('pastaviva/motor.js'), html);
    await p.click('text=Visualizar'); await V(p).locator('p').waitFor(); await p.waitForTimeout(500); const mid = await V(p).locator('p').innerText(); await p.waitForTimeout(1900);
    ok('número conta e termina igual', mid !== 'Eram 1.250 pessoas' && (await V(p).locator('p').innerText()) === 'Eram 1.250 pessoas', mid);
    await V(p).locator('h1').hover({ position: { x: 20, y: 5 } }); await p.waitForTimeout(300); ok('inclina com o mouse', (await css(V(p).locator('h1'), 'transform')).startsWith('matrix3d'), await V(p).locator('h1').evaluate((e) => e.outerHTML));
  });
  test('efeitos-todos', async (p) => {
    const all = { ima: 40, luz: 300, embaralhar: 300, letreiro: 80, empilhar: '', fundo: '', desenhar: '', rastro: 20 };
    const body = Object.entries(all).map(([k, a]) => `<section id="${k}" data-fx='[{"type":"${k}","amount":"${a}","color":"#ff0000"}]' style="min-height:300px">${k === 'embaralhar' ? 'Decifrar isto' : k === 'desenhar' ? '<svg width="100" height="100"><path d="M0 0L90 90" stroke="red"/></svg>' : '<div style="height:200px">um</div><div style="height:200px"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">dois</div>'}</section>`).join('');
    await openSite(p, { 'index.html': `<!DOCTYPE html><html><head></head><body>${body}<div style="height:1200px"></div></body></html>` });
    await p.click('text=Visualizar'); await V(p).locator('#ima').waitFor(); await p.waitForTimeout(900);
    ok('letreiro repete o conteúdo', (await V(p).locator('#letreiro > span > span').count()) > 2);
    await V(p).locator('#embaralhar').scrollIntoViewIfNeeded(); await p.waitForTimeout(900); ok('letras terminam certas', (await V(p).locator('#embaralhar').innerText()) === 'Decifrar isto');
    await V(p).locator('#luz').hover({ position: { x: 50, y: 50 } }); for (let i = 0; i < 12 && (await css(V(p).locator('#luz > span'), 'opacity')) !== '1'; i++) await p.waitForTimeout(250); ok('luz acende', (await css(V(p).locator('#luz > span'), 'opacity')) === '1');
    await V(p).locator('#fundo').evaluate((e) => e.scrollIntoView({ block: 'center' })); for (let i = 0; i < 30 && (await css(V(p).locator('body'), 'background-color')) !== 'rgb(255, 0, 0)'; i++) await p.waitForTimeout(200); ok('fundo da página troca', (await css(V(p).locator('body'), 'background-color')) === 'rgb(255, 0, 0)', await css(V(p).locator('body'), 'background-color'));
  });
};
