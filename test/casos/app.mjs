// O editor no celular: cara de aplicativo, toque, sites guardados no aparelho e abertura sem internet.
export default ({ test, ok, browser, url, shots }) => {
  const celular = async (fn, extra = {}) => {
    const c = await browser.newContext({ viewport: { width: 412, height: 839 }, hasTouch: true, isMobile: true, ...extra }), p = await c.newPage(), erros = []; p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => erros.push(e.message)); await p.addInitScript(() => { window.__semAbertura = true; });
    const cdp = await c.newCDPSession(p), dedo = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    try { await p.goto(url); await fn(p, { c, dedo, F: p.frameLocator('#frame'), S: (f) => p.evaluate(f) }); } finally { await c.close(); }
    ok('sem erros na página', !erros.length, erros.join(' | '));
  };
  const modelo = async (p, i = 0) => { await p.locator('.folha').nth(i).tap(); await p.locator('dialog.previa .primary').tap(); await p.locator('#app-pe.nav').waitFor(); await p.waitForTimeout(700); };
  const aba = (p, t) => p.locator('#app-pe button', { hasText: t });

  test('app-editar', () => celular(async (p, { F, S, dedo }) => {
    await modelo(p); ok('a página ocupa a largura do celular', (await S(() => __pastaviva.width === innerWidth && __pastaviva.scale === 1 && __pastaviva.device === 'celular')));
    ok('sem barra do computador', !(await p.locator('#bar').isVisible()));
    const h1 = F.locator('h1').first(); await h1.tap(); await p.waitForTimeout(500); ok('primeiro toque escolhe', await S(() => __pastaviva.sel?.localName === 'h1' && !__pastaviva.editing));
    await h1.tap(); await p.waitForTimeout(300); ok('segundo toque escreve', await S(() => !!__pastaviva.editing));
    await p.keyboard.type('Oi'); await p.locator('.app-escrita .primary').tap(); await p.waitForTimeout(300); ok('texto mudou', (await h1.textContent()).includes('Oi'));
    const regra = () => S(() => __pastaviva.styles.rules.get(__pastaviva.sel.dataset.e));
    await p.locator('.faixa button', { hasText: 'Tamanho' }).tap(); await p.locator('.regua .ib').last().tap(); let r = await regra(); ok('tamanho vale só no celular', /px/.test(r.celular?.['font-size']) && !/^\d+px$/.test(r.pc?.['font-size'] || ''), JSON.stringify(r));
    await p.locator('.faixa button', { hasText: 'Cor' }).first().tap(); await p.locator('.bolas button').last().tap(); r = await regra(); ok('cor vale em todas as telas', r.pc?.color === '#e93d82' && !r.celular?.color && (await S(() => __pastaviva.device)) === 'celular', JSON.stringify(r));
    await p.locator('.dono [aria-label="Soltar seleção"]').tap(); ok('sem seleção, voltam as abas', await p.locator('#app-pe.nav').isVisible());
    const a = F.locator('a', { hasText: 'Ver todas' }), b = await a.boundingBox(), x = b.x + 40, y = b.y + 20;
    await dedo('touchStart', [[x, y]]); await p.waitForTimeout(600); await dedo('touchMove', [[x, y - 80]]); await dedo('touchMove', [[x, y - 150]]); await p.waitForTimeout(150); await dedo('touchEnd', []); await p.waitForTimeout(400);
    ok('segurar e arrastar muda de lugar', await S(() => __pastaviva.sel.previousElementSibling?.localName === 'h1' && !__pastaviva.dragging));
    await dedo('touchStart', [[150, 300], [250, 400]]); for (let i = 1; i < 7; i++) await dedo('touchMove', [[150 - i * 10, 300 - i * 10], [250 + i * 10, 400 + i * 10]]); await dedo('touchEnd', []); ok('pinça aproxima', (await S(() => __pastaviva.scale)) > 1.5);
  }));

  test('app-folhas', () => celular(async (p, { S }) => {
    await modelo(p, 1); await aba(p, 'Adicionar').tap(); await p.locator('#folha.on').waitFor(); await p.waitForTimeout(450);
    const n = await S(() => __pastaviva.page.doc.querySelectorAll('h2').length); await p.locator('#left .blocks button', { hasText: 'Título' }).first().tap(); await p.waitForTimeout(500);
    ok('bloco entra pela folha', (await S(() => __pastaviva.page.doc.querySelectorAll('h2').length)) > n);
    await p.locator('.alca .ib').tap(); await p.waitForTimeout(400); ok('folha fecha', !(await p.locator('#folha').isVisible())); await S(() => document.querySelector('.dono .ib')?.click());
    await aba(p, 'Mais').tap(); await p.locator('.app-publicar').waitFor(); await p.waitForTimeout(400); await p.screenshot({ path: `${shots}/app-mais.png` });
    await p.locator('.folha-nos button', { hasText: 'Revisão' }).tap(); await p.locator('#review.na-folha .rev').first().waitFor(); await p.waitForTimeout(400); await p.locator('.alca .ib').tap(); await p.waitForTimeout(300); ok('revisão abre e fecha', await S(() => !document.body.classList.contains('revisando')));
    // De celular para computador, os painéis voltam ao lugar.
    await p.setViewportSize({ width: 1300, height: 800 }); await p.waitForTimeout(400); ok('no computador volta a tela normal', (await p.locator('#bar').isVisible()) && (await p.locator('#app > #left').isVisible()) && (await p.locator('#app > #right').isVisible()) && !(await p.locator('#app-pe').isVisible()));
  }));

  test('app-sites', () => celular(async (p, { S }) => {
    await modelo(p, 1); await p.locator('.salva').tap(); await p.waitForFunction(() => __pastaviva.folder.handle && !__pastaviva.saving); ok('salva sem pedir pasta', await S(() => __pastaviva.folder.interno === true));
    await p.locator('.app-casa').tap(); await p.locator('.site').waitFor(); ok('site aparece na tela inicial', (await p.locator('.site strong').textContent()) === 'azulejo');
    await p.reload(); await p.locator('.abre-site').tap(); await p.locator('#app-pe.nav').waitFor(); ok('site reabre depois de fechar o app', await S(() => __pastaviva.page.doc.body.textContent.includes('Tasca')));
    await p.locator('.app-casa').tap(); await p.locator('.site>.ib').tap(); await p.locator('dialog .primary').tap(); await p.waitForTimeout(800); ok('apagar tira da lista', !(await p.locator('.site').count()));
  }));

  test('app-sem-internet', () => celular(async (p, { c }) => {
    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => (await caches.match('/')) && (await caches.match('/icones/512.png')));
    const m = await p.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json()); ok('manifesto pede tela própria', m.display === 'standalone' && m.icons.length === 3);
    await p.reload(); await c.setOffline(true); await p.reload(); await p.locator('.folha').first().waitFor(); ok('abre sem internet', await p.locator('#casa').isVisible()); await c.setOffline(false);
  }));
};
