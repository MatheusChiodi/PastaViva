// Atalhos de velocidade da edição: o que é trocado aos pedaços precisa dar o mesmo resultado que refazer tudo.
export default ({ F, css, openSite, setRow, read, ok, test }) => {
  const pagina = `<!DOCTYPE html><html><head></head><body>
<section id="a"><h1>Um</h1><p id="p1">Primeiro</p><p id="p2">Segundo</p></section>
<section id="b"><h2>Dois</h2><img src="x.png" alt=""></section>
</body></html>`;
  // O CSS e o corpo que estão na tela, comparados com os que nasceriam do zero.
  const confere = (p) => p.evaluate(async () => {
    const d = document.querySelector('#frame').contentDocument, s = d.getElementById('__pastaviva_css'), t = d.implementation.createHTMLDocument(''), n = document.createElement('style'); n.media = 'not all'; n.textContent = __pastaviva.styles.text(); document.head.append(n);
    const regras = (x) => [...x.sheet.cssRules].map((r) => r.cssText).join('\n'), igual = regras(s) === regras(n); n.remove();
    const texto = (b) => [...b.querySelectorAll('*')].map((e) => e.localName + '#' + e.id + '.' + (e.getAttribute('data-e') || '') + ':' + [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.data.trim()).join('|')).join('\n');
    return [igual, texto(d.body) === texto(__pastaviva.page.doc.body)];
  });
  test('troca aos pedaços', async (p) => {
    await openSite(p, { 'index.html': pagina }); const certo = async (n) => { await p.waitForTimeout(250); const r = await confere(p); ok(`${n}: igual a refazer tudo`, r[0] && r[1], r.join()); };
    await F(p).locator('h2').evaluate((e) => { e.ownerDocument.defaultView.marca = e; });
    await F(p).locator('#p1').click(); await setRow(p, 'Texto', 'Tamanho', '30'); await certo('primeiro estilo'); await setRow(p, 'Texto', 'Tamanho', '41'); ok('tamanho mudou', (await css(F(p).locator('#p1'), 'font-size')) === '41px'); await certo('estilo mudado');
    await F(p).locator('h1').click(); await setRow(p, 'Texto', 'Tamanho', '60'); await p.keyboard.press('Control+Alt+3'); await p.locator('#bar button[title*="elular"],#bar button[aria-label*="elular"]').first().click().catch(() => {}); await setRow(p, 'Texto', 'Tamanho', '22'); await certo('estilo do celular'); await setRow(p, 'Texto', 'Tamanho', '24'); await certo('estilo do celular mudado');
    await F(p).locator('#p1').click(); await p.keyboard.press('Control+d'); await certo('duplicar'); ok('duplicou', (await F(p).locator('#a p').count()) === 3); ok('o resto da página não foi refeito', await F(p).locator('h2').evaluate((e) => e.ownerDocument.defaultView.marca === e));
    await p.locator('#tools [aria-label="Mover para baixo"]').click().catch(() => {}); await certo('mover'); await F(p).locator('#p2').click(); await p.keyboard.press('Delete'); await certo('remover');
    await p.keyboard.press('Control+z'); await certo('desfazer'); ok('desfez', (await F(p).locator('#p2').count()) === 1); await F(p).locator('#p2').click(); await p.keyboard.press('Control+d'); await certo('duplicar depois de desfazer');
    await F(p).locator('#p2, #p2 ~ p').last().dblclick(); await p.keyboard.type('Novo texto'); await F(p).locator('h1').click(); await certo('texto digitado');
    await p.keyboard.press('Control+s'); await p.waitForTimeout(700); ok('gravou o formato rápido', (await read(p, 'pastaviva/estilos.css')).includes(':not(#e#e)'));
  });
  test('mudança durante o carregamento', async (p) => {
    await openSite(p, { 'index.html': pagina });
    const r = await p.evaluate(async () => {
      const m = __pastaviva, f = document.querySelector('#frame'), muda = (t) => { m.page.doc.querySelector('h1').textContent = t; }, saida = [];
      // A mudança chega depois que o quadro começou a carregar: imediatamente ou um pouco depois.
      for (const espera of [0, 2, 5, 10]) {
        const comecou = new Promise((ok) => new MutationObserver((_, o) => { o.disconnect(); ok(); }).observe(f, { attributeFilter: ['srcdoc'] })), fim = m.testar.renderFrame(); await comecou; if (espera) await new Promise((ok) => setTimeout(ok, espera));
        muda('t' + espera); await m.testar.refresh(); await fim; saida.push(f.contentDocument.querySelector('h1')?.textContent === 't' + espera);
      }
      return saida;
    });
    ok('nada se perde nem dá erro', r.every(Boolean), r.join());
  });
  test('estilos no formato antigo', async (p) => {
    await openSite(p, { 'index.html': '<!DOCTYPE html><html><head><link rel="stylesheet" href="pastaviva/estilos.css"></head><body><h1 id="t" data-e="abc123">Oi</h1></body></html>', 'pastaviva/estilos.css': ':is([data-e="abc123"], #e#e) { color: rgb(1, 2, 3); }\n:is([data-e="abc123"], #e#e):hover { opacity: 0.5; }\n:is([data-e="abc123"], #e#e#e)[data-variante="x"] { color: rgb(9, 9, 9); }\n@media (max-width: 640px) {\n:is([data-e="abc123"], #e#e) { color: rgb(4, 5, 6); }\n}\n' });
    const r = await p.evaluate(() => [...__pastaviva.styles.rules.entries()]); ok('lê o formato antigo inteiro', JSON.stringify(r) === JSON.stringify([['abc123', { pc: { color: 'rgb(1, 2, 3)' }, hover: { opacity: '0.5' }, celular: { color: 'rgb(4, 5, 6)' } }], ['abc123|x||', { pc: { color: 'rgb(9, 9, 9)' } }]]), JSON.stringify(r)); ok('e mostra', (await css(F(p).locator('#t'), 'color')) === 'rgb(1, 2, 3)');
  });
};
